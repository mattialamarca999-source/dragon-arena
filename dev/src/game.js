/* Dragon Arena — schermate, disegni, comandi e suoni. Il motore della partita è in sim.js, i disegni dei cattivi in ng.js (gli stessi di Dragon War). */
(() => {
'use strict';
const A = window.ARENA, HE = A.HEROES, CR = window.CRESCITA, $ = id => document.getElementById(id), TAU = Math.PI * 2;
const QS = new URLSearchParams(location.search), DEMO = QS.has('demo'), FAST = QS.has('fast');

// ================= salvataggio (solo su questo telefono, con chiavi sue: Dragon War non viene toccato) =================
const SKEY = 'dwa_save', SET0 = { mus: .7, sfx: 1, vib: true, fps: false, diff: 'normale', q: 'auto', qAuto: 1, cam: 'dito', alt: 0, dist: 1, sens: 1, mira: true, tre: true };   // si parte un filo sotto la risoluzione piena: se il telefono va bene, sale da sola
function loadSave() { try { const o = JSON.parse(localStorage.getItem(SKEY) || 'null'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
const save = Object.assign({ v: 1, trophies: 0, pick: 'lupo', abil: 'cura', games: 0, wins: 0, tut: 0 }, loadSave());
const nuovaVista = !save.set || save.set.vis !== 2; save.set = Object.assign({}, SET0, save.set || {}); if (nuovaVista) { save.set.vis = 2; save.set.dist = 1; } CR.prepara(save);   // 1 gennaio: telecamera molto più lontana, la distanza riparte dal centro
if (!HE[save.pick]) save.pick = 'lupo'; if (!A.ABILITIES[save.abil]) save.abil = 'cura'; if (!A.DIFF[save.set.diff]) save.set.diff = 'normale';
const persist = () => { try { localStorage.setItem(SKEY, JSON.stringify(save)); } catch (e) {} };

// ================= suoni (gli stessi file CC0 di Dragon War) =================
const SND = { ctx: null, g: null, buf: {}, vbuf: {}, last: {}, mus: null, want: null, unlocked: false };
const SFX = ['hit1', 'hit2', 'hit3', 'hitbig', 'wall1', 'wall2', 'die', 'magic1', 'magic2', 'fire', 'coins1', 'gem', 'vroar2', 'vbeast2', 'fall'];
const MUS = { menu: 'audio/mus_menu.mp3', battle: 'audio/mus_w8.mp3' };
function sndUnlock() {
  if (SND.ctx) { if (SND.ctx.state === 'suspended') SND.ctx.resume().catch(() => {}); musicPlay(); return; }
  try { SND.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  SND.g = SND.ctx.createGain(); SND.g.gain.value = 1.4 * save.set.sfx; SND.g.connect(SND.ctx.destination);
  const load = (url, put) => fetch(url).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => SND.ctx.decodeAudioData(a)).then(put).catch(() => {});
  const Q = SFX.map(n => ['audio/' + n + '.mp3', b => { SND.buf[n] = b; }]).concat([...new Set(A.HERO_IDS.map(k => HE[k].voice || k))].map(k => ['audio/v_' + k + '.mp3', b => { SND.vbuf[k] = b; }]));
  const go = () => { const j = Q.shift(); if (j) load(j[0], j[1]).finally(() => setTimeout(go, 30)); };
  go(); go(); musicPlay();
}
for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, sndUnlock, { capture: true, passive: true });
function sfx(n, o = {}) {
  const buf = o.voice ? SND.vbuf[n] : SND.buf[n]; if (!SND.ctx || !buf || document.hidden || !save.set.sfx) return;
  const now = SND.ctx.currentTime, key = o.key || n; if (o.gap && SND.last[key] != null && now - SND.last[key] < o.gap) return; SND.last[key] = now;
  const src = SND.ctx.createBufferSource(), g = SND.ctx.createGain(); src.buffer = buf; src.playbackRate.value = (o.rate || 1) * (1 + (Math.random() - .5) * (o.vary ?? .12)); g.gain.value = o.vol ?? 1;
  src.connect(g); g.connect(SND.g); src.start();
}
function tone(seq, type = 'triangle', vol = .1) {
  if (!SND.ctx || document.hidden || !save.set.sfx) return; const t0 = SND.ctx.currentTime + .01;
  for (const [f, d, at = 0] of seq) { const o = SND.ctx.createOscillator(), g = SND.ctx.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t0 + at); g.gain.linearRampToValueAtTime(vol, t0 + at + .012); g.gain.exponentialRampToValueAtTime(.0008, t0 + at + d); o.connect(g); g.connect(SND.g); o.start(t0 + at); o.stop(t0 + at + d + .05); }
}
const UIS = { click: () => tone([[880, .05]], 'triangle', .14), back: () => tone([[660, .05], [440, .09, .05]], 'triangle', .15), go: () => tone([[523, .05], [784, .1, .045]], 'triangle', .15),
  win: () => tone([[523, .14], [523, .1, .15], [523, .1, .26], [659, .3, .37], [587, .14, .7], [659, .14, .85], [784, .7, 1]], 'square', .06),
  lose: () => tone([[392, .32], [370, .32, .32], [349, .32, .64], [330, .9, .96]], 'triangle', .11), beep: () => tone([[660, .09]], 'square', .06), gobeep: () => tone([[990, .25]], 'square', .07),
  horn: () => tone([[196, .35], [262, .6, .3]], 'sawtooth', .045), swish: () => tone([[300, .05], [180, .07, .03]], 'triangle', .07), pop: () => tone([[170, .04], [110, .06, .02]], 'square', .06), egg: () => tone([[1047, .06], [1568, .12, .05]], 'triangle', .07) };
function musicPlay() {
  const want = SND.want; if (!want || !save.set.mus || document.hidden) { if (SND.mus) SND.mus.pause(); return; }
  if (!SND.mus || SND.mus._k !== want) { if (SND.mus) SND.mus.pause(); SND.mus = new Audio(MUS[want]); SND.mus._k = want; SND.mus.loop = true; }
  SND.mus.volume = Math.min(1, .32 * save.set.mus); const p = SND.mus.play(); if (p && p.catch) p.catch(() => {});
}
function music(k) { SND.want = k; musicPlay(); }
document.addEventListener('visibilitychange', () => { musicPlay(); if (document.hidden && match && !match.paused && !match.S.over) pauseMatch(); });
const vib = ms => { if (save.set.vib && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive) && !DEMO) try { navigator.vibrate(ms); } catch (e) {} };

// ================= tela e misure =================
const TRE = !!(typeof G3 !== 'undefined' && G3.canvas && G3.pronto); if (TRE) $('cv').before(G3.canvas);
let MODO3 = false; const T3 = () => MODO3;   // in 3D o dall'alto: vale per tutta la partita
const cv = $('cv'), g = cv.getContext('2d'), hcv = $('hcv'), hg = hcv.getContext('2d');
let VW = 0, VH = 0, DPR = 1, RES = 1, TS = 40, SAFE = { t: 0, r: 0, b: 0, l: 0 };
const QLV = [1, .82, .68, .55];
const qNow = () => save.set.q === 'auto' ? QLV[Math.min(QLV.length - 1, save.set.qAuto | 0)] : save.set.q === 'alta' ? 1 : save.set.q === 'media' ? .75 : .55;
const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.appendChild(probe);
function resize() {
  VW = innerWidth; VH = innerHeight; DPR = Math.min(window.devicePixelRatio || 1, 2); RES = DPR * qNow();
  const w = Math.max(1, Math.round(VW * RES)), h = Math.max(1, Math.round(VH * RES)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const cs = getComputedStyle(probe); SAFE = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 }; SAFE.l = SAFE.r = Math.max(SAFE.l, SAFE.r);   // il foro della fotocamera sta da un lato solo: stesso margine da tutti e due, così il gioco resta al centro
  TS = Math.max(18, Math.min((VW - SAFE.l - SAFE.r) / 20.5, VH / 9.6));   // tutta la larghezza dell'arena e circa 10 righe in altezza
  layoutHud(); if (match) match.bgKey = '';
}
// a tutto schermo e in orizzontale dal primo tocco: se il gioco è aperto da Chrome sparisce la barra in alto (chi esce apposta non viene costretto: si riprova solo con «Gioca»)
const goFull = () => { try { const d = document.documentElement; if (DEMO || !matchMedia('(pointer:coarse)').matches || document.fullscreenElement || !d.requestFullscreen) return; d.requestFullscreen({ navigationUI: 'hide' }).then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }).catch(() => {}); } catch (e) {} };
addEventListener('click', function f(e) { if (e.target.closest && e.target.closest('a')) return; removeEventListener('click', f, true); goFull(); }, true);
if (window.ResizeObserver) new ResizeObserver(() => resize()).observe(probe, { box: 'border-box' });   // il margine del foro può arrivare dopo il cambio di misura
setInterval(() => { if (innerWidth !== VW || innerHeight !== VH) resize(); }, 400);   // rete di sicurezza: qualche telefono non avvisa quando la barra sparisce
addEventListener('fullscreenchange', () => setTimeout(resize, 120)); if (window.visualViewport) visualViewport.addEventListener('resize', resize);
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 120));

// ================= disegni dei cattivi (motore NG di Dragon War) =================
const NGH = k => (typeof NG_H !== 'undefined' && NG_H[k]) || 110;
function drawHero(c, k, x, y, hPx, o, flip) {          // i piedi in x,y; alto hPx pixel
  if (PUP.draw(c, k, x, y, hPx, o, flip, MODE === 'flash' ? `rgb(${FLASHC})` : null, c === g ? RES : 1)) return;
  const s = hPx / NGH(k); c.save(); c.translate(x, y); c.scale(flip ? -s : s, s); try { NG.draw(k, c, o); } catch (e) {} c.restore();
}
function armOf(t) { return t < .1 ? 1.3 : t < .28 ? 1.3 * (1 - (t - .1) / .18) : 0; }   // il colpo: subito il braccio avanti, poi torna giù
const PREP = [];                                         // disegni da preparare prima che servano (durante il 3-2-1)
function prepHero(k, hPx) {
  if (PUP.has(k)) { PUP.prep(k, hPx, RES); return; }
  for (let f = 0; f < 10; f++) PREP.push([k, hPx, { walking: true, ph: f / 10 * TAU + .01, t: 0, id: 1 }]);
  for (let f = 0; f < 12; f++) PREP.push([k, hPx, { walking: false, t: f * .2 + .01, id: 1 }]);
  for (let t = 0; t < .3; t += .02) PREP.push([k, hPx, { walking: false, arm: armOf(t), t: 0, id: 1 }]);
}
const prepCv = document.createElement('canvas'); prepCv.width = prepCv.height = 4; const prepG = prepCv.getContext('2d');
function prepRun(ms) {                                   // ne prepara finché c'è tempo, poi lascia il resto al prossimo fotogramma
  const t0 = performance.now(); let n = 0;
  while (PREP.length && performance.now() - t0 < ms) { const [k, hPx, o] = PREP.shift(); NG.sprFree(); prepG.setTransform(1, 0, 0, 1, 0, 0); drawHero(prepG, k, 2, 2, hPx * RES, o, false); n++; }
  return n;
}

// ================= schermate =================
let KEYNAV = false; addEventListener('keydown', e => { if (e.key === 'Tab' || e.key === 'Enter') KEYNAV = true; }, true); addEventListener('pointerdown', () => { KEYNAV = false; }, true);   // il fuoco sul primo tasto solo per chi usa la tastiera
const SCR = ['sHome', 'sPick', 'sShop', 'sEgg', 'sHelp', 'sSet', 'sPause', 'sEnd'];
let scrBack = 'sHome';
function show(id) { for (const s of SCR) $(s).hidden = s !== id; if (id && KEYNAV) { const f = $(id).querySelector('button'); if (f && !matchMedia('(pointer:coarse)').matches) f.focus({ preventScroll: true }); } }   // il fuoco sul primo tasto (tastiera) solo dopo che l'utente ha toccato qualcosa
function homeFill() {
  $('trofN').textContent = save.trophies;
  if (HOME.k !== save.pick) { HOME.k = save.pick; HOME.inT = 0; }   // cattivo nuovo: la scena si ricompone
  $('myName').textContent = HE[save.pick].name; $('bShop').classList.toggle('pal', CR.gratis(save)); $('bShop').setAttribute('aria-label', CR.gratis(save) ? 'Negozio, uovo gratis da aprire' : 'Negozio');
}
function goHome() { const hs = $('hscene'); hs.classList.remove('in'); void hs.offsetWidth; hs.classList.add('in'); const h = $('sHome'); h.classList.remove('leave'); h.hidden = true; void h.offsetWidth; show('sHome'); homeFill(); music('menu'); document.body.classList.remove('match', 'homeLeave'); HOME.leave = 0; HOME.inT = 0; H3.ent = calmo() ? 9 : 0; H3.via = 0; }   // le entrate animate ripartono ogni volta
$('bPlay').onclick = () => { if (HOME.leave) return; UIS.go(); HOME.leave = 1; $('sHome').classList.add('leave'); document.body.classList.add('homeLeave'); setTimeout(() => startMatch(), 260); };   // si entra nell'arena: la scena si avvicina e i tasti escono
$('heroSpot').onclick = () => { UIS.click(); pickOpen(); };
$('bPick').onclick = () => { UIS.click(); pickOpen(); };
$('bShop').onclick = () => { UIS.click(); shopOpen(); };
$('bHelp').onclick = () => { UIS.click(); show('sHelp'); };
$('bSet').onclick = () => { UIS.click(); scrBack = 'sHome'; setOpen(); };
$('helpBack').onclick = $('pickBack').onclick = $('shopBack').onclick = () => { UIS.back(); goHome(); };
$('setBack').onclick = () => { UIS.back(); if (scrBack === 'sPause') show('sPause'); else goHome(); };

// ================= la scena del menu: «il Cenacolo» — i cattivi a tavola come nell'Ultima Cena, al centro la mascotte (il drago con gli occhiali) =================
// Composizione disegnata in uno spazio di 844×390 (le misure del telefono in orizzontale); su schermi più larghi o più alti la stanza si allunga, i personaggi restano al centro.
// Un solo punto di fuga (la tempia del drago), una luce calda da sinistra più il controluce del tramonto, una tavolozza: viola e oro, drappo rosso, drago verde.
const HOME = { key: '', inT: 0, t: 0, leave: 0, seats: null, motes: [], k: '' };
const glowOf = (() => { const M = new Map(); return col => { let c = M.get(col); if (c) return c; c = document.createElement('canvas'); c.width = c.height = 64; const b = c.getContext('2d'), gr = b.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, `rgba(${col},1)`); gr.addColorStop(.35, `rgba(${col},.45)`); gr.addColorStop(1, `rgba(${col},0)`); b.fillStyle = gr; b.fillRect(0, 0, 64, 64); M.set(col, c); return c; }; })();
const CP = { muro: '#7a2fb0', muroSx: '#4a1a78', muroDx: '#5e2290', soffitto: '#2e0f5a', cassetta: '#ffb020', bordo: '#ffc83a', arazzo: '#d81e5b', arazzoOro: '#ffd35a', pavimento: '#3a1060', pav2: '#5a2090',
  cielo1: '#fff3a0', cielo2: '#ff9a1a', cielo3: '#ff3d6e', colle: '#7a1e6e', colle2: '#a8307a', tovaglia: '#fff8ea', runner: '#e8233c', righe: '#1e5bd8',
  halo: '255,190,60', rays: '255,210,90', hi: '255,236,200', shade: '60,10,110', rim: '255,170,40', egg: '200,120,255', key: '255,214,120' };
const CVP = { x: 422, y: 150 }, CBW = { x0: 256, x1: 588, y0: 40, y1: 250 };
// i posti a tavola: quattro gruppi di tre; il posto 5 (accanto al drago, quello di Giovanni) è sempre il tuo cattivo
const SEATS = [{ x: 44, f: 284, fl: 0, lean: 0 }, { x: 108, f: 302, fl: 0, lean: -.04 }, { x: 166, f: 300, fl: 1, lean: -.04 }, { x: 214, f: 302, fl: 0, lean: -.12 }, { x: 266, f: 298, fl: 0, arm: 1.3 }, { x: 318, f: 300, fl: 0, lean: .08 },
  { x: 528, f: 280, fl: 1, arm: 1.3 }, { x: 580, f: 304, fl: 1 }, { x: 632, f: 300, fl: 1, lean: .08 }, { x: 690, f: 302, fl: 1 }, { x: 742, f: 300, fl: 0, lean: -.05 }, { x: 794, f: 302, fl: 1 }];
const SEAT_DEF = ['goblin', 'lupo', 'orco', 'barbablu', 'uncino', 'morgana', 'tremotino', 'mangiafuoco', 'reginacattiva', 'strega', 'dracula', 'medusa'], MY_SEAT = 5;
const homeFull = k => { const a = Math.max(screen.width, screen.height), c = Math.min(screen.width, screen.height); return a > 300 && c > 200 ? Math.max(k, Math.min(1.6, a / Math.max(844, 390 * a / c))) : k; };   // i personaggi si disegnano una volta sola, già alla misura dello schermo intero: se poi lo schermo cambia si spostano e basta
function homeGeom() { const DW = Math.max(844 * VW / Math.max(200, VW - SAFE.l * 2), 390 * VW / VH), DH = DW * VH / VW; return { DW, DH, ox: (DW - 844) / 2, oy: (DH - 390) / 2, k: VW / DW, R: Math.min(RES, 1.6), FS: Math.min(RES, 1.6) * homeFull(VW / DW) }; }
function homeSeats() { const d = SEAT_DEF.slice(), i = d.indexOf(save.pick); if (i >= 0) { d[i] = d[MY_SEAT]; } d[MY_SEAT] = save.pick; return d; }
const seatH = k => Math.max(104, Math.min(172, 150 * (HE[k].h / 1.3) ** .6));
function cQuad(b, a, c, d, e, fill) { b.fillStyle = fill; b.beginPath(); b.moveTo(...a); b.lineTo(...c); b.lineTo(...d); b.lineTo(...e); b.closePath(); b.fill(); }
function cGlow(b, x, y, r, col, a = 1, sy = 1) { b.save(); b.translate(x, y); b.scale(1, sy); const gr = b.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); b.fillStyle = gr; b.fillRect(-r, -r, 2 * r, 2 * r); b.restore(); }
function layerOf(id, G) { const c = $(id); c.width = Math.ceil(VW * G.R); c.height = Math.ceil(VH * G.R); const b = c.getContext('2d'); b.setTransform(G.R * G.k, 0, 0, G.R * G.k, G.R * G.k * G.ox, G.R * G.k * G.oy); return b; }
function homeRoom(b, G) {                                   // la stanza: parete con tre finestre, soffitto a cassettoni, arazzi, pavimento (tutto verso il punto di fuga)
  const P = CP, L = -G.ox, T = -G.oy, Rr = 844 + G.ox, B = 390 + G.oy, rnd = rngOf(11), toVP = (x, y, k) => [x + (CVP.x - x) * k, y + (CVP.y - y) * k], kBack = (CBW.x0 - L) / (CVP.x - L);
  b.fillStyle = P.muro; b.fillRect(CBW.x0, CBW.y0, CBW.x1 - CBW.x0, CBW.y1 - CBW.y0);
  const win = (x0, x1, y0, y1, arch) => { const sk = b.createLinearGradient(0, y0, 0, y1); sk.addColorStop(0, P.cielo3); sk.addColorStop(.55, P.cielo2); sk.addColorStop(1, P.cielo1); b.fillStyle = sk; b.fillRect(x0, y0, x1 - x0, y1 - y0);
    b.save(); b.beginPath(); b.rect(x0, y0, x1 - x0, y1 - y0); b.clip();
    b.fillStyle = P.colle; b.beginPath(); b.moveTo(x0, y1); for (let x = x0; x <= x1; x += 6) b.lineTo(x, y1 - 14 - 8 * Math.sin(x * .05) - 6 * Math.sin(x * .13)); b.lineTo(x1, y1); b.fill();
    b.fillStyle = P.colle2; b.beginPath(); b.moveTo(x0, y1); for (let x = x0; x <= x1; x += 6) b.lineTo(x, y1 - 6 - 4 * Math.sin(x * .08 + 1)); b.lineTo(x1, y1); b.fill();
    if (arch) { b.fillStyle = '#3a1040'; const cx = 400, cb = y1 - 18; for (const [dx, w, h] of [[-8, 6, 22], [-2, 6, 30], [4, 6, 20], [-6, 16, 12]]) b.fillRect(cx + dx, cb - h, w, h); }
    b.restore(); b.strokeStyle = P.bordo; b.lineWidth = 3; b.strokeRect(x0, y0, x1 - x0, y1 - y0); };
  win(280, 334, 108, 198); win(510, 564, 108, 198); win(368, 476, 96, 204, true);
  b.strokeStyle = P.bordo; b.lineWidth = 5; b.beginPath(); b.arc(422, 104, 66, Math.PI * 1.1, Math.PI * 1.9); b.stroke(); b.fillStyle = P.bordo; b.fillRect(358, 90, 128, 6);
  cQuad(b, [L, T], [Rr, T], [CBW.x1, CBW.y0], [CBW.x0, CBW.y0], P.soffitto);
  b.strokeStyle = P.cassetta; b.lineWidth = 2.2; for (let i = 0; i <= 10; i++) { const x = L + i / 10 * (Rr - L); b.beginPath(); b.moveTo(x, T); b.lineTo(CBW.x0 + (CBW.x1 - CBW.x0) * i / 10, CBW.y0); b.stroke(); }
  for (let j = 1; j < 7; j++) { const k = kBack * (1 - Math.pow(1 - j / 7, 1.8)), [lx, ly] = toVP(L, T, k), [rx] = toVP(Rr, T, k); b.lineWidth = 2.2 - j * .2; b.beginPath(); b.moveTo(lx, ly); b.lineTo(rx, ly); b.stroke(); }
  cQuad(b, [L, T], [CBW.x0, CBW.y0], [CBW.x0, CBW.y1], [L, B], P.muroSx); cQuad(b, [Rr, T], [CBW.x1, CBW.y0], [CBW.x1, CBW.y1], [Rr, B], P.muroDx);
  for (const side of [0, 1]) for (let i = 0; i < 4; i++) { const k0 = kBack * (.06 + i * .24), k1 = kBack * (.06 + i * .24 + .17), ex = side ? Rr : L;
    const [x0, ya] = toVP(ex, 70, k0), [, yb] = toVP(ex, 300, k0), [x1, yc] = toVP(ex, 70, k1), [, yd] = toVP(ex, 300, k1);
    cQuad(b, [x0, ya], [x1, yc], [x1, yd], [x0, yb], P.arazzo); b.strokeStyle = P.arazzoOro; b.lineWidth = 1.6; b.beginPath(); b.moveTo(x0, ya + 6); b.lineTo(x1, yc + 4); b.moveTo(x0, yb - 6); b.lineTo(x1, yd - 4); b.stroke();
    b.fillStyle = P.arazzoOro; for (let f = 0; f < 3; f++) { const t = (f + .5) / 3; b.beginPath(); b.arc(x0 + (x1 - x0) * .5, ya + (yb - ya) * t, Math.abs(x1 - x0) * .14, 0, TAU); b.fill(); } }
  cQuad(b, [L, B], [CBW.x0, CBW.y1], [CBW.x1, CBW.y1], [Rr, B], P.pavimento);
  b.strokeStyle = P.pav2; b.lineWidth = 1.5; for (let i = 0; i <= 14; i++) { const x = L + (i / 14 * 1.6 - .3) * (Rr - L); b.beginPath(); b.moveTo(x, B); b.lineTo(CBW.x0 + (CBW.x1 - CBW.x0) * i / 14, CBW.y1); b.stroke(); }
  const lk = b.createLinearGradient(L, 0, Rr, 0); lk.addColorStop(0, `rgba(${P.key},.14)`); lk.addColorStop(.5, `rgba(${P.key},0)`); lk.addColorStop(1, `rgba(${P.shade},.16)`); b.fillStyle = lk; b.fillRect(L, T, Rr - L, B - T);
  // la lunetta in alto, dove sta il nome del gioco
  b.fillStyle = P.soffitto; b.beginPath(); b.arc(422, T, 74 + G.oy * .0, 0, Math.PI); b.fill(); b.strokeStyle = '#ffd35a'; b.lineWidth = 3.5; b.stroke();
  b.fillStyle = '#3f7a32'; for (let i = 0; i < 18; i++) { const a = i / 17 * Math.PI; b.beginPath(); b.ellipse(422 + Math.cos(a) * 76, T + Math.sin(a) * 76, 7, 3.5, a + 1.2, 0, TAU); b.fill(); }
  b.fillStyle = '#e0503a'; for (let i = 1; i < 17; i += 3) { const a = i / 17 * Math.PI; b.beginPath(); b.arc(422 + Math.cos(a) * 77, T + Math.sin(a) * 77, 2.8, 0, TAU); b.fill(); }
}
function homeRays(b, G) { const P = CP; b.save(); b.globalCompositeOperation = 'lighter'; const rg = b.createRadialGradient(CVP.x, CVP.y, 20, CVP.x, CVP.y, 520); rg.addColorStop(0, `rgba(${P.rays},.55)`); rg.addColorStop(.4, `rgba(${P.rays},.18)`); rg.addColorStop(1, `rgba(${P.rays},0)`); b.fillStyle = rg; b.beginPath();
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + .1; b.moveTo(CVP.x, CVP.y); b.arc(CVP.x, CVP.y, 560, a - .075, a + .075); b.closePath(); } b.fill(); cGlow(b, CVP.x, CVP.y, 170, P.halo, .5); cGlow(b, 422, 150, 110, P.halo, .55); b.restore(); }
function homeFigure(k, seat, G, dragon) {                   // un cattivo con la luce della stanza già dentro (lato sinistro caldo, destro in ombra, controluce verso il centro)
  const P = CP, sc = G.FS, h = dragon ? 104 * 1.7 : seatH(k), pad = 30, cw = dragon ? 160 * 1.7 + pad * 2 : h * 1.9 + pad * 2, ch = h * 1.25 + pad * 2;
  const L0 = document.createElement('canvas'); L0.width = Math.ceil(cw * sc); L0.height = Math.ceil(ch * sc); const l = L0.getContext('2d'); l.scale(sc, sc);
  const fx = dragon ? 95 * 1.7 + pad : cw / 2, fy = dragon ? 104 * 1.7 + pad : h + pad;
  l.save(); l.translate(fx, fy); if (dragon) { l.scale(1.7, 1.7); NG.dragon(l, { t: .55, glasses: 1 }); } else if (PUP.draw(l, k, 0, 0, h * 1.12, { t: .4 }, seat.fl, null, sc)) { } else { const s = h / NGH(k); l.scale(seat.fl ? -s : s, s); try { NG.draw(k, l, { t: .4, id: 1, lean: seat.lean || 0, arm: seat.arm || 0 }); } catch (e) {} } l.restore();
  l.globalCompositeOperation = 'source-atop';
  const sh = l.createLinearGradient(fx - h * .45, 0, fx + h * .45, 0); sh.addColorStop(0, `rgba(${P.hi},.06)`); sh.addColorStop(.45, `rgba(${P.hi},0)`); sh.addColorStop(.55, `rgba(${P.shade},0)`); sh.addColorStop(1, `rgba(${P.shade},${dragon ? .2 : .26})`); l.fillStyle = sh; l.fillRect(0, 0, cw, ch);
  if (!dragon) { const ao = l.createLinearGradient(0, fy - h * .55, 0, fy - h * .2); ao.addColorStop(0, `rgba(${P.shade},0)`); ao.addColorStop(1, `rgba(${P.shade},.28)`); l.fillStyle = ao; l.fillRect(0, 0, cw, ch); }
  const x = dragon ? 422 - 25 * 1.7 : seat.x, dc = Math.abs(x - CVP.x) / 844, rim = l.createRadialGradient(fx + (dragon ? 20 * 1.7 : x < CVP.x ? h * .5 : -h * .5), fy - h * (dragon ? .67 : 1), 0, fx, fy - h * .7, h * .9); rim.addColorStop(0, `rgba(${P.rim},${(dragon ? .45 : .55 * (1 - dc)).toFixed(3)})`); rim.addColorStop(1, `rgba(${P.rim},0)`); l.fillStyle = rim; l.fillRect(0, 0, cw, ch);
  const F = document.createElement('canvas'); F.width = L0.width; F.height = L0.height; const f = F.getContext('2d'); f.filter = 'saturate(1.35) brightness(1.1)'; f.drawImage(L0, 0, 0);   // i cattivi più accesi dello sfondo
  return { img: F, raw: L0, fx, fy, cw, ch, x, feet: dragon ? 150 + 62 * 1.7 : seat.f, k, dragon };
}
function cropOf(c) {                                          // il rettangolo dove c'è davvero il disegno (il resto è trasparente: non serve)
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, W0 = c.width, H0 = c.height; let x0 = W0, y0 = H0, x1 = -1, y1 = -1;
  for (let y = 0; y < H0; y += 2) for (let x = 0; x < W0; x += 2) if (d[(y * W0 + x) * 4 + 3] > 6) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return [0, 0, 1, 1]; x0 = Math.max(0, x0 - 3); y0 = Math.max(0, y0 - 3); return [x0, y0, Math.min(W0, x1 + 4) - x0, Math.min(H0, y1 + 4) - y0];
}
function sheetOf(fg, G, i, cls) {                             // ogni cattivo è un foglio a sé: respira e entra con le animazioni del CSS (le muove la scheda video, niente ridisegni)
  const sc = G.FS, [cx, cy, cw, ch] = cropOf(fg.img), el = document.createElement('canvas'); el.width = cw; el.height = ch; el.getContext('2d').drawImage(fg.img, cx, cy, cw, ch, 0, 0, cw, ch);
  el.className = cls; el.setAttribute('aria-hidden', 'true'); const st = el.style, d = Math.abs(fg.x - 422) / 422;
  el.box = { l: fg.x - fg.fx + cx / sc, t: fg.feet - fg.fy + cy / sc, w: cw / sc, h: ch / sc, ox: fg.fx - cx / sc, oy: fg.fy - cy / sc };
  st.setProperty('--in', (.12 + d * .55).toFixed(2) + 's'); st.setProperty('--br', (2.6 + (i * 0.37) % 1.2).toFixed(2) + 's'); st.setProperty('--bd', (-(i * .61) % 2).toFixed(2) + 's');
  return el;
}
function homeTable(G) {                                      // la tavola con la tovaglia, il drappo rosso e sopra pane, calici e uova di drago: un'immagine sola, davanti ai cattivi
  const P = CP, sc = G.FS, y0 = 248, y1 = 264, y2 = 322, top = 236, Wd = 844, c = document.createElement('canvas'); c.width = Math.ceil(Wd * sc); c.height = Math.ceil((y2 + 8 - top) * sc); const b = c.getContext('2d'); b.scale(sc, sc); b.translate(0, -top);
  cQuad(b, [10, y1], [Wd - 10, y1], [Wd - 26, y0], [26, y0], P.tovaglia); const tg = b.createLinearGradient(0, y0, 0, y1); tg.addColorStop(0, `rgba(${P.shade},.25)`); tg.addColorStop(1, `rgba(${P.shade},0)`); b.fillStyle = tg; b.fillRect(26, y0, Wd - 52, y1 - y0);
  b.fillStyle = P.tovaglia; b.fillRect(10, y1, Wd - 20, y2 - y1);
  for (let x = 18; x < Wd - 18; x += 34) { const gr = b.createLinearGradient(x, 0, x + 34, 0); gr.addColorStop(0, 'rgba(201,188,159,0)'); gr.addColorStop(.5, 'rgba(160,146,118,.35)'); gr.addColorStop(1, 'rgba(201,188,159,0)'); b.fillStyle = gr; b.fillRect(x, y1, 34, y2 - y1); }
  b.fillStyle = P.runner; b.fillRect(10, y1 + 10, Wd - 20, 26); b.fillStyle = P.arazzoOro; b.fillRect(10, y1 + 10, Wd - 20, 3); b.fillRect(10, y1 + 33, Wd - 20, 3);
  b.fillStyle = P.righe; for (const dy of [14, 20]) b.fillRect(10, y2 - dy, Wd - 20, 2.5); for (let x = 22; x < Wd - 20; x += 16) b.fillRect(x, y2 - 11, 6, 2);
  b.fillStyle = `rgba(${P.shade},.35)`; b.fillRect(10, y2, Wd - 20, 5);
  const item = (x, kind) => { const y = y0 + 9 + (x % 7); b.fillStyle = `rgba(${P.shade},.25)`; b.beginPath(); b.ellipse(x + 4, y + 3, 11, 3, 0, 0, TAU); b.fill();
    if (kind === 'p') { b.fillStyle = '#e8e0d0'; b.beginPath(); b.ellipse(x, y, 11, 3.4, 0, 0, TAU); b.fill(); b.strokeStyle = '#9a8a70'; b.lineWidth = 1; b.stroke(); }
    if (kind === 'c') { b.fillStyle = '#e8b83a'; b.fillRect(x - 1, y - 10, 2, 10); b.beginPath(); b.moveTo(x - 5, y - 16); b.lineTo(x + 5, y - 16); b.lineTo(x + 2, y - 9); b.lineTo(x - 2, y - 9); b.fill(); b.fillRect(x - 4, y - 1, 8, 2); }
    if (kind === 'b') { b.fillStyle = '#d8903a'; b.beginPath(); b.ellipse(x, y - 3, 8, 4.5, 0, Math.PI, 0); b.fill(); b.strokeStyle = '#8a5a2a'; b.lineWidth = 1; b.stroke(); }
    if (kind === 'e') { b.fillStyle = '#6a4a2a'; b.beginPath(); b.ellipse(x, y, 12, 4, 0, 0, TAU); b.fill(); for (const dx of [-5, 5, 0]) { const ex = x + dx, ey = y - 2 - (dx === 0 ? 3 : 0), gr = b.createLinearGradient(ex - 4, ey - 10, ex + 4, ey); gr.addColorStop(0, '#f0d0ff'); gr.addColorStop(.5, '#a35ad8'); gr.addColorStop(1, '#4a1a7a'); b.fillStyle = gr; b.beginPath(); b.ellipse(ex, ey - 5, 4, 5.5, 0, 0, TAU); b.fill(); b.strokeStyle = '#1c1a24'; b.lineWidth = .8; b.stroke(); } } };
  [[52, 'p'], [74, 'c'], [108, 'b'], [140, 'p'], [172, 'e'], [204, 'c'], [236, 'p'], [268, 'b'], [300, 'p'], [336, 'c'], [380, 'p'], [422, 'e'], [464, 'p'], [508, 'c'], [544, 'p'], [576, 'b'], [608, 'p'], [640, 'e'], [672, 'c'], [704, 'p'], [736, 'b'], [770, 'p'], [794, 'c']].forEach(([x, k]) => item(x, k));
  const F = document.createElement('canvas'); F.width = c.width; F.height = c.height; const f = F.getContext('2d'); f.filter = 'saturate(1.25) contrast(1.05)'; f.drawImage(c, 0, 0);
  return { img: F, top };
}
function homePlace() {                                        // mette ogni pezzo al suo posto per lo schermo di adesso: costa quasi niente, si può fare a ogni cambio di misura
  const G = HOME.G = homeGeom(), Rl = G.R * .6, L = (140 + G.ox) * G.k, T = (40 + G.oy) * G.k, st = hcv.style, px = v => (v * G.k).toFixed(1) + 'px'; G.Rl = Rl;
  hcv.width = Math.ceil(570 * G.k * Rl); hcv.height = Math.ceil(260 * G.k * Rl);   // le luci vive: solo la loro zona e a risoluzione ridotta (sono morbide)
  st.inset = 'auto'; st.left = L.toFixed(1) + 'px'; st.top = T.toFixed(1) + 'px'; st.width = px(570); st.height = px(260); st.transformOrigin = `${(VW * .5 - L).toFixed(0)}px ${(VH * .4 - T).toFixed(0)}px`;
  const box = $('hscene'); for (const el of box.children) { const e = el.box, z = el.style; z.left = px(e.l + G.ox); z.top = px(e.t + G.oy); z.width = px(e.w); z.height = px(e.h); if (e.ox !== undefined) z.transformOrigin = px(e.ox) + ' ' + px(e.oy); }
  const me = HOME.seats[MY_SEAT], hh = seatH(me.k), hs = $('heroSpot').style, sk = $('sHome').style;
  box.style.setProperty('--mx', px(me.x + G.ox)); box.style.setProperty('--my', px(me.feet - hh * .55 + G.oy)); box.style.setProperty('--ms', px(hh));
  sk.setProperty('--k', G.k.toFixed(4)); sk.setProperty('--lx', px(422 + G.ox));
  hs.left = px(me.x + G.ox); hs.top = px(me.feet - hh + G.oy); hs.width = px(hh * .8); hs.height = px(248 - me.feet + hh);
  HOME.sz = homeSz();
}
function homeShade(src) { const c = document.createElement('canvas'), q = .25; c.width = Math.ceil(src.width * q); c.height = Math.ceil(src.height * q); const b = c.getContext('2d'); b.filter = 'brightness(0) blur(1.2px)'; b.drawImage(src, 0, 0, c.width, c.height); return c; }   // l'ombra sfumata di un personaggio: piccola e fatta una volta sola
const homeSz = () => VW + 'x' + VH + 'x' + SAFE.l;
const homeKey = () => homeSz() + '|' + RES + '|' + save.pick;
function homeFigs(G) {                                         // i personaggi e la tavola: si rifanno solo se cambia il cattivo scelto o la qualità, e solo quelli cambiati
  const names = homeSeats(), old = HOME.figs || {}, now = {}, get = (id, make) => now[id] = old[id] || make(), box = $('hscene'), fs = '|' + G.FS.toFixed(3);
  const D = get('drago' + fs, () => { const f = homeFigure('drago', null, G, true); f.el = sheetOf(f, G, 13, 'hfig hdrago'); return f; });
  const seats = SEATS.map((st, i) => get(names[i] + '|' + i + fs, () => { const f = homeFigure(names[i], st, G, false); f.el = sheetOf(f, G, i, 'hfig' + (i === MY_SEAT ? ' hme' : '')); return f; }));
  const tb = get('tavola' + fs, () => { const f = homeTable(G), t = f.img, el = document.createElement('canvas'); el.width = t.width; el.height = t.height; el.getContext('2d').drawImage(t, 0, 0); el.className = 'htab'; el.setAttribute('aria-hidden', 'true'); el.box = { l: 0, t: f.top, w: t.width / G.FS, h: t.height / G.FS }; f.el = el; return f; });
  if (Object.keys(now).some(k => !old[k])) box.replaceChildren(D.el, ...seats.map(f => f.el), tb.el);
  HOME.figs = now; HOME.seats = seats; HOME.dragon = D; HOME.table = tb; HOME.names = names;
}
function homeBuild() {                                        // personaggi (se servono), posizioni e sfondo
  if (HOME.tre) { home3Place(); HOME.key = homeKey(); return; }
  const G = homeGeom(); homeFigs(G); homePlace();
  const bg = layerOf('hbg', G); homeRoom(bg, G);
  bg.globalAlpha = .2; for (const fg of HOME.seats) { const o = fg.omb || (fg.omb = homeShade(fg.raw)); bg.drawImage(o, fg.x - fg.fx + 12, fg.feet - fg.fy + 5, fg.cw, fg.ch); } bg.globalAlpha = 1;   // ombre portate sul fondo, a destra
  { const T0 = document.createElement('canvas'), c = $('hbg'); T0.width = c.width; T0.height = c.height; T0.getContext('2d').drawImage(c, 0, 0); bg.save(); bg.setTransform(1, 0, 0, 1, 0, 0); bg.filter = 'saturate(1.25) contrast(1.1)'; bg.clearRect(0, 0, c.width, c.height); bg.drawImage(T0, 0, 0); bg.restore(); }
  homeRays(layerOf('hray', G), G);
  HOME.key = homeKey(); HOME.wait = 0;
}
// ================= la schermata iniziale: la tavolata in 3D, stessi posti della scena disegnata (SEATS, SEAT_DEF) =================
const calmo = () => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { return false; } };
const H3 = { t: 0, ent: 0, motes: [] };
// come sta seduto ognuno: mano verso il fondo/davanti, gomiti; le mani con l'oggetto stanno alzate
const POSE3 = {
  riposo: [[.40, 1.12, .40], [.40, 1.10, -.40], [-.02, 1.13, .62], [-.02, 1.12, -.62]], alza: [[.42, 1.42, .46], [.40, 1.10, -.38], [.02, 1.14, .66], [-.02, 1.12, -.62]], indica: [[.72, 1.42, .28], [.38, 1.10, -.38], [.28, 1.26, .56], [-.02, 1.12, -.62]],
  tira: [[.60, 1.36, .62], [.40, 1.10, -.38], [.24, 1.60, .70], [-.02, 1.12, -.62]], abbraccia: [[.52, 1.40, .52], [.46, 1.30, -.50], [.08, 1.20, .72], [.04, 1.16, -.70]] };
const MODO3S = { goblin: 'alza', lupo: 'abbraccia', orco: 'alza', barbablu: 'alza', uncino: 'alza', morgana: 'alza', tremotino: 'alza', mangiafuoco: 'tira', reginacattiva: 'alza', strega: 'alza', dracula: 'indica', medusa: 'indica', ciclope: 'alza', gigante: 'riposo', fantasma: 'riposo', babajaga: 'riposo', dragonero: 'abbraccia', reginanevi: 'alza' };
function home3Place() {                                      // misure dei tasti e del titolo
  const k = Math.min(VW / 844, VH / 390), sk = $('sHome').style; sk.setProperty('--k', k.toFixed(4)); sk.setProperty('--lx', '50%');
  const c = hcv; c.style.cssText = 'inset:0;width:100%;height:100%'; c.width = Math.ceil(VW * .75); c.height = Math.ceil(VH * .75); H3.sz = homeSz();
}
const NIT = [2.8, 2.3, 2, 1.7];   // pixel per punto nel menu, dal telefono più veloce al più lento
function home3Tick(now, dt) {
  if (!G3.on) { HOME.tre = false; document.body.classList.remove('home3'); HOME.key = ''; homeBuild(); return; }   // scheda video persa: torna la scena disegnata
  if ($('sHome').hidden && !HOME.leave) return; if (H3.sz !== homeSz()) home3Place();
  const t = (H3.t += dt), names = homeSeats(); H3.ent += dt; if (HOME.leave) H3.via = Math.min(1, (H3.via || 0) + dt / .3); else H3.via = 0;
  const gente = SEATS.map((st, i) => {
    const k = names[i], mio = i === MY_SEAT, fondo = !mio && i % 2 === (i < 6 ? 0 : 1), z = mio ? -.42 : fondo ? -1.10 : -.62, u = 733 / (8 - z), h = seatH(k) / u, d = Math.abs(st.x - 422) / 422, q = Math.min(1, Math.max(0, (H3.ent - .10 - d * .5) / .55)), e = q <= 0 ? 0 : outBack(q), sg = st.fl ? -1 : 1;
    const x = (st.x - 422) / u * .965, M = POSE3[MODO3S[k]] || POSE3.riposo, r = Math.sin(t * .5 + i * 1.9);
    return { k, x, z, y: .10 - (1 - e) * 1.6, yaw: Math.PI / 2 - sg * (.62 + (mio ? -.10 : 0)), spe: st.fl ? 1 : 0, alto: h / 2.62, posa: G3.posa({ t: t + i * 1.7, m: M, lean: (st.lean || 0) * .5 + .03 }), testa: .12 * r + (mio ? 0 : .06 * Math.sin(t * .23 + i)), mio, h };
  });
  // il menu è quasi fermo: si disegna coi pixel veri del telefono, 30 volte al secondo. Se non ce la fa scende di un gradino, mai sotto una misura che resta nitida
  const fermo = H3.ent > 1.7 && !HOME.leave; H3.att = (H3.att || 0) + dt; const disegna = !fermo || H3.att >= .030;
  if (disegna) { const qs = save.set.q; if (qs === 'auto' && fermo && H3.ent > 3 && H3.att < .3) { H3.som = (H3.som || 0) + H3.att; if (++H3.nf >= 40 || !H3.nf) { if (H3.nf && H3.som / H3.nf > .043 && (H3.liv || 0) < NIT.length - 1) H3.liv = (H3.liv || 0) + 1; H3.som = H3.nf = 0; } } H3.att = 0;
    const lv = qs === 'alta' ? 0 : qs === 'media' ? 1 : qs === 'bassa' ? 3 : H3.liv || 0, rs = Math.min(window.devicePixelRatio || 1, NIT[lv], Math.sqrt(3.2e6 / (VW * VH))); G3.tavolata(gente, { x: .08, y: .26, z: -.92, yaw: Math.PI / 2 - .62, k: .83, guarda: .10 * Math.sin(t * .4) }, t, lv > 2 ? 2 : lv, Math.round(VW * rs), Math.round(VH * rs), VW, VH, H3.via * H3.via * 1.6); }
  // dove si tocca per cambiare cattivo: il tuo, accanto al drago
  { const m = gente[MY_SEAT], p = G3.proj(m.x, m.z, .80), c = G3.proj(m.x, m.z, m.y + m.h); if (p && c && H3.ent > 1) { const z = $('heroSpot').style, hh = p[1] - c[1]; z.left = p[0].toFixed(0) + 'px'; z.top = c[1].toFixed(0) + 'px'; z.width = (hh * .8).toFixed(0) + 'px'; z.height = hh.toFixed(0) + 'px'; } }
  // granelli di luce nel controluce
  const b = hg, W = hcv.width, k = W / VW, M = H3.motes; b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, W, hcv.height); b.globalCompositeOperation = 'lighter';
  while (M.length < 26) M.push({ x: (Math.random() - .5) * 3.4, z: -1.4 + Math.random() * 1.6, h: .9 + Math.random() * 2.2, v: .04 + Math.random() * .08, p: Math.random() * TAU, s: .5 + Math.random() });
  for (const m of M) { m.h += m.v * dt; m.p += dt; if (m.h > 3.2) m.h = .9; const p = G3.proj(m.x + Math.sin(m.p * .7) * .1, m.z, m.h); if (!p) continue; const d = p[2] * .035 * m.s * k; b.globalAlpha = .4 + .35 * Math.sin(m.p * 1.7); b.drawImage(glowOf('255,230,150'), p[0] * k - d, p[1] * k - d, d * 2, d * 2); }
  b.globalAlpha = 1; b.globalCompositeOperation = 'source-over';
}
function homeTick(now, dt) {
  if (HOME.tre) { home3Tick(now, dt); return; }
  if ($('sHome').hidden && !HOME.leave) return;
  if (!HOME.leave && HOME.key !== homeKey()) {                 // lo schermo sta cambiando misura (barra di Chrome, schermo intero, rotazione): i pezzi si spostano subito, lo sfondo si ridisegna una volta sola quando si è fermato
    if (HOME.key.split('|').slice(1).join() !== homeKey().split('|').slice(1).join()) homeBuild();
    else { if (HOME.sz !== homeSz()) { homePlace(); HOME.wait = now + 300; } else if (now > (HOME.wait || 0)) homeBuild(); }
  }
  const G = HOME.G, b = hg, t = (HOME.t += dt), sc = G.R * G.k; HOME.inT += dt;
  const s2 = G.Rl * G.k; b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, hcv.width, hcv.height); b.setTransform(s2, 0, 0, s2, -140 * s2, -40 * s2);
  { const gq = (t % 4.5) / .6; if (gq < 1 && HOME.inT > 1) { const gx = 405 + gq * 40, gy = 145; b.save(); b.globalCompositeOperation = 'lighter'; b.globalAlpha = Math.sin(gq * Math.PI); b.fillStyle = '#fff'; b.beginPath(); b.moveTo(gx, gy - 7); b.lineTo(gx + 1.6, gy - 1.6); b.lineTo(gx + 7, gy); b.lineTo(gx + 1.6, gy + 1.6); b.lineTo(gx, gy + 7); b.lineTo(gx - 1.6, gy + 1.6); b.lineTo(gx - 7, gy); b.lineTo(gx - 1.6, gy - 1.6); b.fill(); b.restore(); } }   // un lampo sugli occhiali del drago ogni tanto
  // le uova sulla tavola brillano a turno; granelli di luce nel controluce
  b.save(); b.globalCompositeOperation = 'lighter'; [172, 422, 640].forEach((x, i) => { b.globalAlpha = .45 + .3 * Math.sin(t * 2 + i * 2.1); b.drawImage(glowOf(CP.egg), x - 30, 222, 60, 60); });
  const M = HOME.motes; while (M.length < 26) M.push({ x: 300 + Math.random() * 244, y: 60 + Math.random() * 190, v: 4 + Math.random() * 7, p: Math.random() * TAU, s: 1.5 + Math.random() * 2.5 });
  for (const m of M) { m.y -= m.v * dt; m.p += dt; if (m.y < 50) { m.y = 250; m.x = 300 + Math.random() * 244; } const x = m.x + Math.sin(m.p) * 6; b.globalAlpha = .5 + .4 * Math.sin(m.p * 1.7); b.drawImage(glowOf('255,230,150'), x - m.s, m.y - m.s, m.s * 2, m.s * 2); }
  b.restore();
}
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');
const outBack = t => { const c = 1.9; t -= 1; return 1 + (c + 1) * t * t * t + c * t * t; };
// scelta del cattivo, livelli e potenziamenti
let pickK = save.pick, pickA = save.abil;
const fmtN = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'), foto = k => 'fig/' + k + '.webp', CORTO = { reginanevi: 'Regina Nevi' };
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const ico = (n, c) => { const v = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); v.setAttribute('viewBox', '0 0 24 24'); v.setAttribute('aria-hidden', 'true'); if (c) v.setAttribute('class', c); u.setAttribute('href', '#' + n); v.append(u); return v; };
const img = (k, alt = '') => { const e = el('img'); e.src = foto(k); e.alt = alt; e.decoding = 'async'; return e; };
function soldi() { for (const e of document.querySelectorAll('.nOro')) e.textContent = fmtN(save.oro); for (const e of document.querySelectorAll('.nRub')) e.textContent = fmtN(save.ru); }
function barFr(f, t, lungo) {                                        // la barretta dei frammenti: sempre con il numero scritto
  const i = f.querySelector('i'), e = f.querySelector('em'), w = lungo ? ' frammenti' : ''; f.classList.remove('si'); i.style.width = '0%';
  if (!t.mio) { i.style.width = Math.min(100, t.ha / t.serve * 100) + '%'; e.textContent = t.ha + '/' + t.serve + w; }
  else if (t.max) e.textContent = 'Massimo'; else if (t.pronto && !lungo) { f.classList.add('si'); i.style.width = '100%'; e.textContent = 'Pronto'; }
  else if (t.serve) { i.style.width = Math.min(100, t.ha / t.serve * 100) + '%'; f.classList.toggle('si', t.okFr); e.textContent = t.ha + '/' + t.serve + w; } else e.textContent = lungo ? (t.ha ? t.ha + w : 'Basta l’oro') : 'Livello ' + t.liv;
}
function pickOpen() {
  pickK = save.pick; pickA = save.abil; const box = $('cards');
  if (!box.children.length) for (const k of A.HERO_IDS.slice().sort((a, b) => CR.rar(a) - CR.rar(b))) {
    const b = el('button', 'card'); b.dataset.k = k; b.style.setProperty('--rar', A.RARITY[HE[k].rar].col);
    const im = el('div', 'im'); im.append(img(k)); const f = el('span', 'fx'); f.append(el('i'), el('em')); b.append(im, el('span', 'lv'), ico('iLuc', 'lk'), el('b', '', CORTO[k] || HE[k].name), f);
    b.onclick = () => { UIS.click(); pickK = k; pickFill(); }; box.append(b);
  }
  const ab = $('abils'); if (!ab.children.length) for (const a of Object.keys(A.ABILITIES)) { const b = document.createElement('button'); b.textContent = A.ABILITIES[a].name; b.dataset.a = a; b.onclick = () => { UIS.click(); pickA = a; pickFill(); }; ab.append(b); }
  pickFill(); show('sPick');
}
function pickFill() {
  const H = HE[pickK], T = CR.stato(save, pickK), lv = T.mio ? T.liv : 1, v = CR.valori(pickK, lv), n = T.mio && !T.max ? CR.valori(pickK, lv + 1) : null; soldi();
  for (const b of $('cards').children) { const k = b.dataset.k, t = CR.stato(save, k); b.setAttribute('aria-pressed', k === pickK ? 'true' : 'false'); b.classList.toggle('no', !t.mio); b.querySelector('.lv').textContent = t.mio ? t.liv : ''; b.querySelector('.lv').style.display = t.mio ? '' : 'none'; b.querySelector('.lk').style.display = t.mio ? 'none' : ''; barFr(b.querySelector('.fx'), t);
    b.setAttribute('aria-label', `${HE[k].name}, ${HE[k].role}, ${A.RARITY[HE[k].rar].name}, ` + (t.mio ? `livello ${t.liv}${t.pronto ? ', si può potenziare' : ''}` : `da trovare, ${t.ha} frammenti su ${t.serve}`)); }
  for (const b of $('abils').children) b.setAttribute('aria-pressed', b.dataset.a === pickA ? 'true' : 'false');
  $('pImg').src = foto(pickK); $('pName').textContent = H.name; $('pRole').textContent = H.role + ' · ' + A.RARITY[H.rar].name; $('pRole').style.color = A.RARITY[H.rar].col; $('pAtk').textContent = H.txt[0]; $('pSup').textContent = H.txt[1]; $('abTxt').textContent = 'Abilità, 3 volte: ' + A.ABILITIES[pickA].txt.charAt(0).toLowerCase() + A.ABILITIES[pickA].txt.slice(1);
  $('pLv').textContent = T.mio ? 'Livello ' + T.liv : 'Da trovare'; barFr($('pFr'), T, true);
  const box = $('pStat'); box.textContent = ''; const riga = (nome, w, u, val, piu) => { const b = el('div', 'bar'), i = el('i'); i.style.width = Math.min(100, w) + '%'; b.append(i); if (u) { const z = el('u'); z.style.left = Math.min(100, w) + '%'; z.style.width = Math.max(1.5, Math.min(100 - w, u)) + '%'; b.append(z); } const e = el('em', '', val); if (piu) { e.append(' '); e.append(el('small', '', '+' + fmtN(piu))); } box.append(el('span', '', nome), b, e); };
  const num = (nome, a, q, mx, di = '', m = 1) => riga(nome, a * m / mx * 100, q ? (q - a) * m / mx * 100 : 0, fmtN(a) + di, q ? q - a : 0);
  num('Vita', v.vita, n && n.vita, 11500); num('Danno', v.danno, n && n.danno, 2600, v.colpi > 1 ? '×' + v.colpi : '', v.colpi); if (v.sup) num('Super', v.sup, n && n.sup, 3600, v.supS ? '/s' : '', v.supS ? 3 : 1); else riga('Super', 50, 0, 'Speciale');
  riga('Velocità', (H.spd - 1.6) / 1.4 * 100, 0, H.spd >= 2.6 ? 'Veloce' : H.spd >= 2.3 ? 'Media' : 'Lenta'); riga('Gittata', H.atk.range / 10.5 * 100, 0, H.atk.range >= 7 ? 'Lunga' : H.atk.range >= 4 ? 'Media' : 'Corta');
  const up = $('pUp'), ok = $('pickOk'); up.hidden = !T.mio; up.disabled = T.mio && (T.max || !T.pronto); up.classList.toggle('pic', T.mio && !T.max && !T.pronto); up.textContent = '';
  if (T.mio) { if (T.max) up.textContent = 'Livello massimo'; else if (!T.okFr) up.textContent = T.serve - T.ha === 1 ? 'Manca 1 frammento' : `Mancano ${T.serve - T.ha} frammenti`; else if (!T.okOro) up.textContent = `Ti mancano ${fmtN(T.costo - save.oro)} oro`; else { const c = el('span'); c.append(ico('iOro'), fmtN(T.costo)); up.append('Potenzia', c); } }
  ok.disabled = !T.mio; ok.textContent = T.mio ? 'Scegli' : T.serve - T.ha === 1 ? 'Manca 1 frammento' : `Mancano ${T.serve - T.ha} frammenti`; ok.classList.toggle('pic', !T.mio); ok.style.gridColumn = T.mio ? '' : '1 / -1';
}
$('pUp').onclick = () => { if (!CR.potenzia(save, pickK)) return; persist(); UIS.win(); vib(25); const i = $('pImg'); i.classList.remove('su'); void i.offsetWidth; i.classList.add('su'); pickFill(); };
$('pickOk').onclick = () => { if (!CR.mio(save, pickK)) return; UIS.go(); save.pick = pickK; save.abil = pickA; persist(); goHome(); };

// ---------- negozio: uova e frammenti, stessi nomi e prezzi di Dragon War ----------
let shTab = 'uova', uovoN = 0;
const UCOL = { giorno: ['#f4ffe0', '#7ad86a', '#1a6a3c', '#0e4a2a'], base: ['#ffe9ff', '#a85ad8', '#3a1470', '#2a0c52'], grande: ['#e4f6ff', '#4a9af0', '#143a90', '#0c2766'], legg: ['#fffbe0', '#ffc040', '#a84a10', '#7a3008'] };
function uovoSvg(c, h) { const n = 'uv' + (++uovoN); let sc = ''; for (let y = 40, r = 0; y < 150; y += 17, r++) for (let x = r % 2 ? -2 : 9; x < 130; x += 22) sc += `<path d="M${x - 11} ${y}q11 13 22 0" fill="none" stroke="${c[3]}" stroke-width="3" opacity=".55" stroke-linecap="round"/>`;
  const d = 'M60 5C28 5 8 58 8 92c0 32 24 55 52 55s52-23 52-55C112 58 92 5 60 5z'; return `<svg viewBox="0 0 120 154" height="${h}" aria-hidden="true"><defs><radialGradient id="${n}" cx="36%" cy="26%" r="85%"><stop offset="0" stop-color="${c[0]}"/><stop offset=".35" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></radialGradient><clipPath id="${n}c"><path d="${d}"/></clipPath></defs><path d="${d}" fill="url(#${n})"/><g clip-path="url(#${n}c)">${sc}<ellipse cx="42" cy="42" rx="14" ry="22" fill="#fff" opacity=".35" transform="rotate(24 42 42)"/></g></svg>`; }
function prezzo(b, p) { b.textContent = ''; b.append(ico(p.oro ? 'iOro' : 'iRub', 'm'), fmtN(p.oro || p.ru)); }
function shopOpen() { shTab = 'uova'; shopFill(); show('sShop'); }
function shopFill() {
  soldi(); const tb = $('shTab'); if (!tb.children.length) for (const [v, t] of [['uova', 'Uova'], ['fr', 'Frammenti']]) { const b = el('button', '', t); b.dataset.v = v; b.onclick = () => { UIS.click(); shTab = v; shopFill(); }; tb.append(b); }
  for (const b of tb.children) b.setAttribute('aria-pressed', b.dataset.v === shTab ? 'true' : 'false');
  const box = $('shUova'), manca = A.HERO_IDS.some(k => !CR.mio(save, k)); box.textContent = ''; box.hidden = shTab === 'prob'; $('shTabP').hidden = shTab !== 'prob'; $('shProb').textContent = shTab === 'prob' ? 'Torna alle uova' : 'Probabilità delle uova';
  const carta = (col, fig, nome, txt, p, puo, fa, chiuso) => { const c = el('div', 'uo'), u = el('div', 'ui'), b = el('button', 'big'); c.style.setProperty('--rar', col); if (typeof fig === 'string') u.innerHTML = fig; else u.append(fig); if (chiuso) { b.textContent = chiuso; b.disabled = true; } else if (!p) { b.textContent = 'Gratis'; b.classList.add('gr'); } else prezzo(b, p); b.setAttribute('aria-label', `${nome}: ` + (chiuso || (p ? `${p.oro || p.ru} ${p.oro ? 'oro' : 'Rubini'}` : 'gratis'))); if (!chiuso && p && !puo) { b.disabled = true; } b.onclick = fa; c.append(u, el('b', '', nome), el('small', '', txt), b); box.append(c); };
  if (shTab === 'uova') {
    const U = CR.UOVA, P = CR.PREZZO, R = A.RARITY, puo = p => p.oro ? save.oro >= p.oro : save.ru >= p.ru, compra = t => () => { const o = CR.compra(save, t); if (o) { persist(); eggOpen(t, o); } };
    carta(R.comune.col, uovoSvg(UCOL.giorno, 100), 'Uovo del giorno', 'Uno gratis al giorno', null, true, () => { const o = CR.uovoGratis(save); if (o) { persist(); eggOpen('giorno', o); } }, CR.gratis(save) ? '' : 'Torna domani');
    carta(R.raro.col, uovoSvg(UCOL.base, 103), U.base.nome, U.base.txt, P.base, puo(P.base), compra('base')); carta(R.epico.col, uovoSvg(UCOL.grande, 110), U.grande.nome, U.grande.txt, P.grande, puo(P.grande), compra('grande')); carta(R.leggendario.col, uovoSvg(UCOL.legg, 115), U.legg.nome, U.legg.txt, P.legg, puo(P.legg), compra('legg'));
    const n = CR.GARANTITO - save.senza; $('shGar').textContent = !manca ? 'Hai trovato tutti e 18 i cattivi: le uova danno oro, Rubini e frammenti' : n <= 1 ? 'Il prossimo uovo ha di sicuro un cattivo nuovo' : `Un cattivo nuovo garantito entro ${n} uova`;
  } else if (shTab === 'fr') {
    for (const o of CR.bottega(save)) { const t = CR.stato(save, o.k); carta(A.RARITY[HE[o.k].rar].col, img(o.k), CORTO[o.k] || HE[o.k].name, `${o.n} frammenti · ` + (t.mio ? 'livello ' + t.liv : `${t.ha}/${t.serve}`), o, o.oro ? save.oro >= o.oro : save.ru >= o.ru, () => { const q = CR.compraFr(save, o.i); if (!q) return; persist(); if (q.nuovi.length) { eggOpen(null, q); return; } UIS.egg(); sfx('coins1'); shopFill(); }, o.preso ? 'Preso' : ''); }
    $('shGar').textContent = 'Le offerte cambiano a mezzanotte';
  } else {
    const q = $('shTabP'), U = CR.UOVA, D = CR.DENTRO; q.textContent = ''; const t = el('table'), h = el('tr'); for (const x of ['', ...CR.RO.map(k => A.RARITY[k].name)]) h.append(el('th', '', x)); const th = el('thead'); th.append(h); const b = el('tbody'); t.append(th, b);
    const riga = (n, l) => { const r = el('tr'); r.append(el('td', '', n)); for (const x of l) r.append(el('td', '', x)); b.append(r); };
    for (const k of ['base', 'grande', 'legg']) riga(U[k].nome, U[k].prob.map(x => x ? x + '%' : '—')); riga('Cosa contiene: oro', D.map(d => `${d.oro[0]}–${d.oro[1]}`)); riga('Frammenti', D.map(d => d.fr)); riga('Rubini', D.map(d => d.ru || '—')); riga('Cattivo nuovo', D.map(d => d.nuovo ? Math.round(d.nuovo * 100) + '%' : '—'));
    q.append(t, el('p', 'muted', `Uovo del giorno = Uovo di Drago. Dopo ${CR.GARANTITO - 1} uova senza un cattivo nuovo, il ${CR.GARANTITO}º lo contiene di sicuro.`)); $('shGar').textContent = '';
  }
}
$('shProb').onclick = () => { UIS.click(); shTab = shTab === 'prob' ? 'uova' : 'prob'; shopFill(); };
// l'uovo si tocca: a ogni tocco può salire di rarità, poi si apre (come in Dragon War)
const EG = { o: null, r: 0, fatto: false, t: 0 };
const ECOL = [['#f6fbff', '#a8b4c0', '#4c5866', '#37424e'], UCOL.grande, UCOL.base, UCOL.legg];
function eggOpen(tipo, o) { EG.o = o; EG.r = tipo === 'grande' ? 1 : tipo === 'legg' ? 2 : 0; EG.fatto = false; EG.t = 0; $('egP').hidden = true; $('egOk').hidden = true; $('egU').hidden = false; $('egT').textContent = 'Tocca l’uovo'; eggDraw(); show('sEgg'); UIS.egg(); if (!tipo) eggFine(); }
function eggDraw() { const c = A.RARITY[CR.RO[EG.r]]; $('sEgg').style.setProperty('--rc', c.col); $('egU').innerHTML = uovoSvg(ECOL[EG.r], 190); $('egN').textContent = c.name; }
function eggTap() {
  if (EG.fatto || !EG.o || performance.now() - EG.t < 380) return; EG.t = performance.now(); vib(18);
  if (EG.r < EG.o.rar) { EG.r++; eggDraw(); (EG.r === 3 ? UIS.win : UIS.egg)(); const u = $('egU').firstElementChild; u.classList.add('tr'); return; }
  const u = $('egU').firstElementChild; u.classList.remove('tr'); void u.getBoundingClientRect(); u.classList.add('tr'); EG.fatto = true; UIS.pop(); setTimeout(eggFine, calmo() ? 0 : 340);
}
function eggFine() {
  const o = EG.o, p = $('egP'); EG.fatto = true; p.textContent = ''; $('egU').hidden = true; $('egT').textContent = ''; let n = 0; const pz = (fig, tit, sub, col, cl) => { const d = el('div', 'pz' + (cl ? ' ' + cl : '')); if (col) d.style.setProperty('--rar', col); d.style.animationDelay = (n++ * .12) + 's'; d.append(fig, el('b', '', tit), el('small', '', sub)); p.append(d); };
  for (const k of o.nuovi) pz(img(k), HE[k].name, 'Cattivo nuovo! · ' + A.RARITY[HE[k].rar].name, A.RARITY[HE[k].rar].col, 'nv');
  if (o.oro) pz(ico('iOro'), '+' + o.oro, 'oro'); if (o.ru) pz(ico('iRub'), '+' + o.ru, 'Rubini', '#ff4a68'); for (const f of o.fr) pz(img(f.k), '+' + f.n, `frammenti di ${HE[f.k].name}`, A.RARITY[HE[f.k].rar].col);
  if (o.nuovi.length) { $('egN').textContent = o.nuovi.length > 1 ? 'Cattivi nuovi!' : 'Cattivo nuovo!'; UIS.win(); sfx('vroar2', { vol: .5 }); } else sfx('coins1'); p.hidden = false; $('egOk').hidden = false;
}
$('egU').onclick = e => { e.stopPropagation(); eggTap(); }; $('sEgg').onclick = () => eggTap();
$('egOk').onclick = e => { e.stopPropagation(); UIS.click(); EG.o = null; shopFill(); show('sShop'); };
// impostazioni
function segFill(box, list, cur, on) {
  if (!box.children.length) for (const [v, txt] of list) { const b = document.createElement('button'); b.textContent = txt; b.dataset.v = v; b.onclick = () => { UIS.click(); on(v); segFill(box, list, v, on); }; box.append(b); }
  for (const b of box.children) b.setAttribute('aria-pressed', b.dataset.v === cur ? 'true' : 'false');
}
function setOpen() {
  $('sMus').value = save.set.mus; $('sSfx').value = save.set.sfx; $('sVib').checked = !!save.set.vib; $('sFps').checked = !!save.set.fps; $('wipeBox').hidden = true;
  segFill($('sDiff'), [['facile', 'Facile'], ['normale', 'Normale'], ['difficile', 'Difficile']], save.set.diff, v => { save.set.diff = v; persist(); });
  segFill($('sQ'), [['auto', 'Auto'], ['alta', 'Alta'], ['media', 'Media'], ['bassa', 'Bassa']], save.set.q, v => { save.set.q = v; persist(); resize(); });
  if (TRE) { $('box3').hidden = false; $('sAlt').value = save.set.alt; $('sDist').value = save.set.dist; $('sSens').value = save.set.sens; $('sMira').checked = !!save.set.mira; const pre = () => segFill($('sPre'), [['0', 'Alle spalle'], ['0.5', 'Più alta'], ['1', 'Da sopra']], String(+save.set.alt), v => { save.set.alt = +v; $('sAlt').value = v; persist(); pre(); if (match) match.still = ''; }); pre(); $('sAlt').oninput = e => { save.set.alt = +e.target.value; persist(); pre(); if (match) match.still = ''; };
    segFill($('sTre'), [['si', '3D'], ['no', 'Dall’alto']], save.set.tre === false ? 'no' : 'si', v => { save.set.tre = v === 'si'; persist(); $('solo3').hidden = !save.set.tre; }); $('solo3').hidden = save.set.tre === false;
    segFill($('sCam'), [['dito', 'Col dito'], ['sola', 'Gira da sola']], save.set.cam, v => { save.set.cam = v; persist(); }); }
  show('sSet');
}
$('sDist').oninput = e => { save.set.dist = +e.target.value; persist(); if (match) match.still = ''; }; $('sSens').oninput = e => { save.set.sens = +e.target.value; persist(); }; $('sMira').onchange = e => { save.set.mira = e.target.checked; persist(); };
$('sMus').oninput = e => { save.set.mus = +e.target.value; persist(); musicPlay(); };
$('sSfx').oninput = e => { save.set.sfx = +e.target.value; persist(); if (SND.g) SND.g.gain.value = 1.4 * save.set.sfx; };
$('sSfx').onchange = () => UIS.click();
$('sVib').onchange = e => { save.set.vib = e.target.checked; persist(); vib(20); };
$('sFps').onchange = e => { save.set.fps = e.target.checked; persist(); };
$('bWipe').onclick = () => { $('wipeBox').hidden = false; $('wipeNo').focus(); };
$('wipeNo').onclick = () => { $('wipeBox').hidden = true; };
$('wipeYes').onclick = () => { try { localStorage.removeItem(SKEY); } catch (e) {} Object.assign(save, { trophies: 0, pick: 'lupo', abil: 'cura', games: 0, wins: 0, tut: 0, miei: null, liv: {}, fr: {}, oro: 0, ru: 0, senza: 0, rec: 0, trag: 0, uovoG: '', bott: null, set: Object.assign({}, SET0) }); CR.prepara(save); persist(); resize(); setOpen(); };

// ================= la partita =================
let match = null;
function pickTeams() {
  const others = A.HERO_IDS.filter(k => k !== save.pick), sh = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const al = sh(others).slice(0, 2), en = sh(A.HERO_IDS).slice(0, 3);
  return [[save.pick, al[0], al[1]], en];
}
function startMatch(opt = {}) {
  MODO3 = !!(TRE && G3.on && save.set.tre !== false);
  const teams = opt.teams || pickTeams(), seed = opt.seed || (Date.now() % 1e9);
  const lb = CR.livBot(save, teams[0][0]), levels = opt.levels || (DEMO ? null : [[CR.liv(save, teams[0][0]), lb, lb], [lb, lb, lb]]);   // i bot crescono coi trofei
  const S = A.createArena({ seed, teams, levels, human: !DEMO && opt.human !== false, abil: save.abil, diff: opt.diff || save.set.diff, allyDiff: 'normale' });
  const me = S.units[0];
  VIS.yaw = VIS.yT = VIS.yP = VIS.vY = 0; VIS.dy = 0; if (TRE) G3.reset();
  match = { S, me, seed, cam: { x: S.m.W / 2, y: me.y - 1 }, acc: 0, last: 0, count: FAST ? 0 : 3.2, paused: false, bgKey: '', bgs: {}, bgJobs: [], fx: [], nums: [], toasts: [], over: 0, endT: 0, shake: 0,
    perf: { ft: [], work: [], n: 0, t0: 0 }, tut: save.tut ? 0 : 1, tutMove: 0, tutAim: 0, labels: new Map(), deadT: 0, holdLast: -1 };
  for (const k of new Set(teams.flat())) prepHero(k, HE[k].h * TS);
  show(null); $('sHome').classList.remove('leave'); document.body.classList.remove('homeLeave'); HOME.leave = 0; document.body.classList.add('match'); music('battle'); resize();
  goFull();
  inp.reset();
  return match;
}
function pauseMatch() { if (!match || match.S.over) return; match.paused = true; scrBack = 'sPause'; show('sPause'); inp.reset(); }
$('bResume').onclick = () => { UIS.go(); show(null); match.paused = false; match.last = 0; };
$('bPSet').onclick = () => { UIS.click(); scrBack = 'sPause'; setOpen(); };
$('bQuit').onclick = () => { UIS.back(); match = null; goHome(); };
$('bAgain').onclick = () => { UIS.go(); startMatch(); };
$('bMenu').onclick = () => { UIS.back(); match = null; goHome(); };

function premiFine(o) {                                              // cosa si porta a casa: oro, frammenti, Rubini, magari un cattivo nuovo
  const b = $('endPr'); b.textContent = ''; const q = (f, t, c) => { const e = el('span', c || ''); e.append(f, t); b.append(e); }; q(ico('iOro'), '+' + o.oro); for (const f of o.fr) q(img(f.k), `+${f.n} ${HE[f.k].name}`); if (o.ru) q(ico('iRub'), '+' + o.ru); for (const k of o.nuovi) q(img(k), `Nuovo: ${HE[k].name}!`, 'nv');
}
function endMatch() {
  const S = match.S, r = S.result, me = match.me, win = r.win === 0, draw = r.win < 0;
  const d = draw ? 0 : win ? 8 : -4, before = save.trophies;
  if (!DEMO) { save.trophies = Math.max(0, save.trophies + d); save.games++; if (win) save.wins++; save.tut = 1; premiFine(CR.premi(save, win ? 1 : draw ? 0 : -1)); autoQuality(); persist(); }   // la partita guardata (prova) non conta
  const h = $('endT'); h.textContent = draw ? 'Pareggio' : win ? 'Vittoria!' : 'Sconfitta'; h.className = draw ? 'draw' : win ? 'win' : 'lose';
  $('endWhy').textContent = r.why === 'tempo' ? `Tempo scaduto · uova ${r.eggs[0]} a ${r.eggs[1]}` : (win ? 'La tua squadra ha tenuto le uova fino alla fine' : 'Gli altri hanno tenuto le uova fino alla fine');
  const dd = save.trophies - before; $('endTrof').textContent = save.trophies; const dl = $('endDl'); dl.textContent = (dd > 0 ? '+' : dd < 0 ? '−' : '±') + Math.abs(dd); dl.className = 'dl' + (dd > 0 ? ' up' : dd < 0 ? ' dn' : '');
  const tb = $('endTab'); tb.textContent = '';
  for (const u of S.units) { const tr = document.createElement('tr'); if (u === me) tr.className = 'me'; tr.style.color = u.team ? '#ffb0a8' : '';
    for (const v of [(u === me ? 'Tu · ' : '') + u.H.name + (u.team ? ' (avv.)' : ''), u.stats.eggs, u.stats.kills, Math.round(u.stats.dmg), Math.round(u.stats.heal)]) { const td = document.createElement('td'); td.textContent = v; tr.append(td); } tb.append(tr); }
  (win ? UIS.win : draw ? UIS.beep : UIS.lose)(); music(null);
  show('sEnd');
}

// ---------- qualità automatica: si decide tra una partita e l'altra, mai mentre si gioca ----------
function autoQuality() {
  if (save.set.q !== 'auto' || !match) return; const P = match.perf; if (P.ft.length < 300) return;
  const ft = P.ft.slice().sort((a, b) => a - b), med = ft[ft.length >> 1], p90 = ft[Math.floor(ft.length * .9)];
  const w = P.work.slice().sort((a, b) => a - b), wmed = w[w.length >> 1];
  if ((med > 21 || p90 > 30) && save.set.qAuto < QLV.length - 1) save.set.qAuto++;
  else if (med < 17.5 && p90 < 20 && wmed < 6 && save.set.qAuto > 0) save.set.qAuto--;
}

// ================= comandi =================
const inp = {
  ptr: new Map(), keys: new Set(), mouse: { x: 0, y: 0, on: false }, fire: null, sup: null, abil: null,
  reset() { this.ptr.clear(); this.keys.clear(); this.fire = this.sup = this.abil = null; },
  move() {
    let mx = 0, my = 0;
    for (const p of this.ptr.values()) if (p.role === 'move') { const dx = p.x - p.x0, dy = p.y - p.y0, L = Math.hypot(dx, dy), R = HUD.joyR; if (L > R * .12) { const k = Math.min(1, L / R) / L; mx = dx * k; my = dy * k; } }
    const K = this.keys; if (K.has('a') || K.has('arrowleft')) mx -= 1; if (K.has('d') || K.has('arrowright')) mx += 1; if (K.has('w') || K.has('arrowup')) my -= 1; if (K.has('s') || K.has('arrowdown')) my += 1;
    if (T3() && (mx || my)) { const c = Math.cos(VIS.yaw), n = Math.sin(VIS.yaw); return [mx * c - my * n, mx * n + my * c]; }
    return [mx, my];
  }
};
const HUD = { joyR: 60, atk: { x: 0, y: 0, r: 60 }, sup: { x: 0, y: 0, r: 44 }, abl: { x: 0, y: 0, r: 32 }, pause: { x: 0, y: 0, r: 24 }, joyHome: { x: 0, y: 0 } };
function layoutHud() {
  const R = Math.max(40, Math.min(64, VH * .13)); HUD.joyR = R * 1.05;
  HUD.atk = { x: VW - SAFE.r - R * 1.6, y: VH - SAFE.b - R * 1.45, r: R };
  HUD.sup = { x: HUD.atk.x - R * 2.05, y: HUD.atk.y + R * .15, r: R * .74 };
  HUD.abl = { x: HUD.atk.x - R * .35, y: HUD.atk.y - R * 1.85, r: R * .52 };
  HUD.pause = { x: SAFE.l + 34, y: SAFE.t + 32, r: 23 };
  HUD.joyHome = { x: SAFE.l + R * 1.9, y: VH - SAFE.b - R * 1.7 };
}
const near = (p, b, k = 1) => Math.hypot(p.x - b.x, p.y - b.y) <= b.r * k;
function screenToWorld(x, y) { const c = match.cam; return { x: (x - VW / 2) / TS + c.x, y: (y - VH / 2) / TS + c.y }; }
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  if (!match || match.paused || match.S.over) return; const x = e.clientX, y = e.clientY, p = { x, y };
  try { cv.setPointerCapture(e.pointerId); } catch (er) {}
  if (near(p, HUD.pause, 1.5)) { UIS.click(); pauseMatch(); return; }
  if (e.pointerType === 'mouse' && T3() && col()) { inp.mouse.x = x; inp.mouse.y = y; inp.ptr.set(e.pointerId, { role: 'gira', x0: x, y0: y, x, y, lx: x, ly: y, t0: performance.now(), fuoco: e.button === 0 }); return; }
  if (e.pointerType === 'mouse') { inp.mouse.x = x; inp.mouse.y = y; if (match.count > 0) return; if (e.button === 2) aimRelease({ role: 'sup', mouse: 1, x, y }); else inp.ptr.set(e.pointerId, { role: 'aim', mouse: 1, x0: x, y0: y, x, y, t0: performance.now() }); return; }
  if (near(p, HUD.abl, 1.25)) { inp.abil = { t: performance.now() }; return; }
  let role;
  if (near(p, HUD.sup, 1.3)) { if (match.me.sup < 1 || match.me.dead) return; role = 'sup'; }   // super scarico: il tasto non fa niente
  else if (x < VW * .45 && ![...inp.ptr.values()].some(q => q.role === 'move')) role = 'move';
  else if (T3() && col() && x >= VW * .45) { if (![...inp.ptr.values()].some(q => q.role === 'gira')) inp.ptr.set(e.pointerId, { role: 'gira', x0: x, y0: y, x, y, lx: x, ly: y, t0: performance.now(), fuoco: near(p, HUD.atk, 1.15) }); return; }
  else if (x >= VW * .45 && ![...inp.ptr.values()].some(q => q.role === 'aim')) role = 'aim';
  else return;
  const anchor = role === 'sup' ? HUD.sup : role === 'aim' && near(p, HUD.atk, 2.2) ? HUD.atk : null;
  inp.ptr.set(e.pointerId, { role, x0: anchor ? anchor.x : x, y0: anchor ? anchor.y : y, x, y, sx: x, sy: y, t0: performance.now() });
  if (role === 'move') match.tutMove = 1;
}, { passive: true });
cv.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') { inp.mouse.x = e.clientX; inp.mouse.y = e.clientY; }
  const p = inp.ptr.get(e.pointerId); if (!p) return;
  const ev = e.getCoalescedEvents ? e.getCoalescedEvents() : null, last = ev && ev.length ? ev[ev.length - 1] : e; p.x = last.clientX; p.y = last.clientY;
  if (p.role === 'gira') { const n = last.timeStamp || e.timeStamp; giraCon(p.x - p.lx, n - (p.tm || n - 16)); p.tm = n; p.lx = p.x; p.ly = p.y; }
}, { passive: true });
function ptrEnd(e) { const p = inp.ptr.get(e.pointerId); if (!p) return; inp.ptr.delete(e.pointerId); if (p.role === 'gira' && p.fuoco && !p.fatto && match) { inp.fire = { v: tiro(false), t: performance.now() }; match.tutAim = 1; } if (e.type === 'pointerup' && (p.role === 'aim' || p.role === 'sup')) aimRelease(p); }
cv.addEventListener('pointerup', ptrEnd, { passive: true }); cv.addEventListener('pointercancel', ptrEnd, { passive: true });
function aimVec(p) {                                       // dal dito (o dal mouse) alla direzione e alla distanza del colpo
  if (!match) return null; const me = match.me;
  if (T3()) { if (p.mouse) return { x: Math.sin(VIS.yaw), y: -Math.cos(VIS.yaw), mag: 1 }; const dx = p.x - p.x0, dy = p.y - p.y0, L = Math.hypot(dx, dy), R = HUD.joyR, dead = 14, c = Math.cos(VIS.yaw), n = Math.sin(VIS.yaw); if (L < dead) return null; return { x: dx * c - dy * n, y: dx * n + dy * c, mag: Math.min(1, (L - dead) / (R * 1.1 - dead)) }; }
  if (p.mouse) { const w = screenToWorld(p.x, p.y), dx = w.x - me.x, dy = w.y - me.y, L = Math.hypot(dx, dy), rng = p.role === 'sup' ? (me.H.sup.range || 3) : me.H.atk.range; return L > .05 ? { x: dx, y: dy, mag: Math.min(1, L / rng) } : null; }
  const dx = p.x - p.x0, dy = p.y - p.y0, L = Math.hypot(dx, dy), R = HUD.joyR, dead = 14;
  if (L < dead) return null; return { x: dx, y: dy, mag: Math.min(1, (L - dead) / (R * 1.1 - dead)) };
}
function aimRelease(p) {
  if (!match || match.S.over) return; const quick = !p.mouse && performance.now() - p.t0 < 260 && Math.hypot(p.x - (p.sx ?? p.x0), p.y - (p.sy ?? p.y0)) < 16;
  const v = quick ? null : aimVec(p);
  const shot = quick ? (T3() ? tiro(p.role === 'sup') : { auto: true }) : v ? { x: v.x, y: v.y, mag: v.mag } : null;   // trascinato e riportato al centro: annullato
  if (!shot) return;
  if (p.role === 'sup') inp.sup = { v: shot, t: performance.now() }; else inp.fire = { v: shot, t: performance.now() };
  match.tutAim = 1;
}
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (!match || $('sPause').hidden === false || !$('sSet').hidden || !$('sEnd').hidden) { return; }
  if (k === 'escape' || k === 'p') { pauseMatch(); e.preventDefault(); return; }
  if (match.S.over || match.count > 0) return;
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { inp.keys.add(k); match.tutMove = 1; e.preventDefault(); }
  if (k === 'e' && !e.repeat) aimRelease({ role: 'sup', mouse: 1, x: inp.mouse.x, y: inp.mouse.y });
  if ((k === 'q' || k === ' ' || k === 'shift') && !e.repeat) { inp.abil = { t: performance.now() }; e.preventDefault(); }
});
addEventListener('keyup', e => inp.keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => inp.keys.clear());

// ================= lo sfondo: disegnato una volta, poi si copia un pezzo per fotogramma =================
const BORDER = 2, WH = .55, BUSHUP = .38;
function rngOf(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// ================= le tre luci dell'arena (bozze: ?tema=giorno | oro | notte) =================
// luce sempre da in alto a sinistra: facce di sopra chiare, ombre verso il basso a destra; i cattivi restano i più saturi della scena
const THEMES = {
  giorno: { fill: '#1d3a1c', g: ['#77b046', '#7bb54a'], dap: '255,238,165', dapA: .26, blobL: '225,250,160', blobD: '25,70,25', blobA: .2, path: '178,140,84', pathA: .34, tuft: ['rgba(40,90,30,.4)', 'rgba(195,240,125,.38)'], flowers: ['#fff3d0', '#ffd35a', '#ff9ac8', '#b8a0ff'],
    sh: '40,55,20', shA: .42, shL: .42, wTop: ['#efdcb2', '#c4aa80'], wFr: ['#9a7c58', '#5f4932'], wLine: 'rgba(70,52,34,.5)', wHi: 'rgba(255,255,255,.42)', ink: '#2a2118', moss: ['#5a8a30', '#8cc24e'],
    wa: ['#7ccbf2', '#3a8ad0', '#1f5c9e'], foam: 'rgba(255,255,255,.65)', bank: '#cdb47a', lily: '#4f9a3a',
    bu: ['#225a22', '#317d2c', '#4aa23a'], buHi: 'rgba(228,250,140,.5)', tr: ['#22431c', '#356a28', '#55903a'], trHi: 'rgba(215,240,130,.32)', edge: '20,30,8',
    grade: 'rgba(255,190,90,.12)', rays: 0, night: 0, uSh: 'rgba(40,55,20,.32)', uShX: .06 },
  oro: { fill: '#241a1e', g: ['#8cae40', '#90b344'], dap: '255,190,90', dapA: .32, blobL: '255,200,100', blobD: '50,80,30', blobA: .2, path: '190,120,64', pathA: .34, tuft: ['rgba(80,50,40,.4)', 'rgba(255,215,115,.42)'], flowers: ['#fff0c0', '#ffcf4a', '#ff8ab0', '#d0a0ff'],
    sh: '70,20,110', shA: .46, shL: .95, wTop: ['#ffd696', '#c98f5c'], wFr: ['#8c5a58', '#4a2a4a'], wLine: 'rgba(70,28,45,.5)', wHi: 'rgba(255,236,170,.6)', ink: '#2a1420', moss: ['#6a8428', '#b4c044'],
    wa: ['#ffd890', '#3f86b8', '#283f86'], foam: 'rgba(255,238,195,.75)', bank: '#dca85c', lily: '#6f9a2a',
    bu: ['#2c4420', '#4c7226', '#8ca63a'], buHi: 'rgba(255,212,105,.62)', tr: ['#22301e', '#3a5426', '#6a8a30'], trHi: 'rgba(255,195,95,.32)', edge: '50,12,60',
    grade: 'rgba(255,130,30,.3)', rays: .15, night: 0, uSh: 'rgba(70,20,110,.38)', uShX: .3 },
  notte: { fill: '#050a14', g: ['#182e33', '#1a3136'], dap: '140,180,255', dapA: .1, blobL: '100,170,200', blobD: '4,8,22', blobA: .2, path: '95,85,120', pathA: .32, tuft: ['rgba(4,14,24,.5)', 'rgba(120,205,190,.28)'], flowers: ['#bff8ff', '#9ae8ff', '#d4a8ff', '#fff3a0'],
    sh: '0,4,18', shA: .48, shL: .32, wTop: ['#6e7ea0', '#3c4664'], wFr: ['#2c3250', '#15182c'], wLine: 'rgba(10,10,30,.6)', wHi: 'rgba(190,225,255,.5)', ink: '#090a18', moss: ['#28584a', '#4c9078'],
    wa: ['#2e6496', '#173c6a', '#0b2044'], foam: 'rgba(185,232,255,.5)', bank: '#3c4c5e', lily: '#2a644a',
    bu: ['#0a221f', '#113430', '#1a504a'], buHi: 'rgba(125,235,215,.38)', tr: ['#050f14', '#0a2024', '#13363a'], trHi: 'rgba(125,220,205,.16)', edge: '0,0,12',
    grade: null, rays: 0, night: 1, uSh: 'rgba(0,4,18,.5)', uShX: .04 },
};
const TEMA = (() => { try { const q = new URLSearchParams(location.search).get('tema'); return THEMES[q] ? q : 'ciclo'; } catch (e) { return 'ciclo'; } })();
const CYCLE = [['giorno', 0], ['oro', 40], ['notte', 85]], FADE = 10;   // il ciclo della partita: quando inizia ogni luce (secondi giocati); il passaggio dura 10 secondi
function lightAt(t) {                                         // [luce di prima, luce di dopo, quanto siamo avanti nel passaggio 0..1]
  if (TEMA !== 'ciclo') return [TEMA, TEMA, 0];
  for (let i = CYCLE.length - 1; i > 0; i--) { const s0 = CYCLE[i][1]; if (t >= s0) return [CYCLE[i][0], CYCLE[i][0], 0]; if (t >= s0 - FADE) { const f = (t - s0 + FADE) / FADE; return [CYCLE[i - 1][0], CYCLE[i][0], f * f * (3 - 2 * f)]; } }
  return [CYCLE[0][0], CYCLE[0][0], 0];
}
const LIGHTS = TEMA === 'ciclo' ? CYCLE.map(c => c[0]) : [TEMA];
function buildBg(name) {                                   // lo sfondo di una luce, disegnato una volta sola
  const w0 = performance.now(), m = match.S.m, W = m.W + BORDER * 2, H = m.H + BORDER * 2, T = THEMES[name];
  let s = TS * RES; const maxPx = LIGHTS.length > 1 ? 3.6e6 : 4.4e6; if (W * H * s * s > maxPx) s = Math.sqrt(maxPx / (W * H));
  const c = (match.bgs[name] && match.bgs[name].c) || document.createElement('canvas'); c.width = Math.ceil(W * s); c.height = Math.ceil(H * s); const b = c.getContext('2d', { alpha: false });
  match.bgs[name] = { c, ms: 0 }; match.bgS = s; const R = rngOf(77);
  b.setTransform(s, 0, 0, s, 0, 0);
  b.fillStyle = T.fill; b.fillRect(0, 0, W, H);
  b.translate(BORDER, BORDER);
  const Tl = (cc, rr) => A.tileAt(m, cc, rr);
  const soft = (path, rgb, a, ppt) => { const sc = document.createElement('canvas'); sc.width = Math.ceil(W * ppt); sc.height = Math.ceil(H * ppt); const q = sc.getContext('2d'); q.setTransform(ppt, 0, 0, ppt, BORDER * ppt, BORDER * ppt); q.fillStyle = `rgb(${rgb})`; q.beginPath(); path(q); q.fill();   // ombra morbida: disegnata piccola e poi ingrandita (i bordi si sfumano da soli, va su tutti i telefoni)
    b.save(); b.globalAlpha = a; b.imageSmoothingEnabled = true; b.imageSmoothingQuality = 'high'; b.drawImage(sc, -BORDER, -BORDER, sc.width / ppt, sc.height / ppt); b.restore(); };
  const blob = (x, y, r, rgb, a) => { const gr = b.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`); b.fillStyle = gr; b.fillRect(x - r, y - r, r * 2, r * 2); };
  // 1) prato: quadretti appena accennati + macchie grandi di luce e d'ombra (sembra dipinto, non una scacchiera)
  const PC = PUP.campo();
  if (PC) { b.fillStyle = PUP.trama(b, 'erba', name, 7.2); b.fillRect(-BORDER, -BORDER, W, H); b.fillStyle = T.g[0]; b.globalAlpha = .2; b.fillRect(-BORDER, -BORDER, W, H); b.globalAlpha = 1; }
  else for (let r = 0; r < m.H; r++) for (let cc = 0; cc < m.W; cc++) { b.fillStyle = (r + cc) & 1 ? T.g[0] : T.g[1]; b.fillRect(cc, r, 1.01, 1.01); }
  for (let i = 0; i < m.W * m.H * .22; i++) { const light = R() < .5; blob(R() * m.W, R() * m.H, 1 + R() * 2.4, light ? T.blobL : T.blobD, T.blobA * (.5 + R() * .7)); }
  for (let i = 0; i < m.W * m.H * .035; i++) { const x = R() * m.W, y = R() * m.H, r = .7 + R() * 1.3; b.save(); b.translate(x, y); b.scale(1, .62); blob(0, 0, r, T.dap, T.dapA * (.6 + R() * .5)); b.restore(); }   // chiazze di luce che passano tra le foglie
  // 2) sentieri di terra battuta: dalle basi al nido (la gente ci passa sempre)
  b.lineCap = 'round'; b.lineJoin = 'round';
  const mk = document.createElement('canvas'); mk.width = PC ? c.width : 1; mk.height = PC ? c.height : 1; const mq = mk.getContext('2d'); mq.setTransform(s, 0, 0, s, BORDER * s, BORDER * s);
  const macchia = (x, y, r) => { mq.beginPath(); mq.arc(x, y, r, 0, TAU); mq.fill(); };
  const trail = PC ? (pts, w) => { for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / .11); for (let k = 0; k <= n; k++) macchia(x0 + (x1 - x0) * k / n + (R() - .5) * .1, y0 + (y1 - y0) * k / n + (R() - .5) * .1, w * (.62 + R() * .22)); } } : (pts, w) => { for (let k = 0; k < 3; k++) { b.strokeStyle = `rgba(${T.path},${(T.pathA * (k ? .55 : 1)).toFixed(3)})`; b.lineWidth = w * (1 + k * .45); b.beginPath(); pts.forEach(([x, y], i) => { const jx = (R() - .5) * .25, jy = (R() - .5) * .25; i ? b.lineTo(x + jx, y + jy) : b.moveTo(x, y); }); b.stroke(); } };
  const mx = m.mine.x, my = m.mine.y;
  for (const t of [0, 1]) { const sp = m.spawns[t][1], d = t ? 1 : -1; trail([[sp[0], sp[1]], [sp[0] - 1.2, sp[1] - d * 4], [mx - 1.6, my - d * 6.5], [mx - .6, my - d * 2.4], [mx, my]], .55); trail([[sp[0] + 1.5, sp[1] - d * 1], [sp[0] + 2.4, sp[1] - d * 6], [mx + 1.4, my - d * 3], [mx, my]], .38); }
  if (PC) { for (let i = 0; i < 420; i++) { const a = R() * TAU, d = Math.sqrt(R()) * (1.7 + .22 * Math.sin(a * 3 + 1) + .14 * Math.sin(a * 7)); macchia(mx + Math.cos(a) * d * 1.2, my + Math.sin(a) * d * .85, .12 + R() * .12); }
    b.save(); b.globalAlpha = .35; b.translate(0, .06); mq.globalCompositeOperation = 'source-in'; mq.fillStyle = `rgb(${T.sh})`; mq.fillRect(-BORDER, -BORDER, W, H); b.drawImage(mk, -BORDER, -BORDER, W, H); b.restore();
    mq.fillStyle = PUP.trama(mq, 'sabbia', name, 7.2); mq.fillRect(-BORDER, -BORDER, W, H); b.drawImage(mk, -BORDER, -BORDER, W, H); }
  const gr0 = b.createRadialGradient(mx, my, .2, mx, my, 3.3); gr0.addColorStop(0, `rgba(${T.path},.8)`); gr0.addColorStop(.6, `rgba(${T.path},.4)`); gr0.addColorStop(1, `rgba(${T.path},0)`); b.fillStyle = gr0; if (!PC) b.fillRect(mx - 4, my - 4, 8, 8);
  // basi: un cerchio colorato per squadra
  for (const [t, col] of [[0, 'rgba(74,168,255,.22)'], [1, 'rgba(255,90,74,.22)']]) { const h = m.spawns[t][1]; b.fillStyle = col; b.beginPath(); b.ellipse(h[0], h[1] - (t ? -.1 : .1), 3.3, 1.5, 0, 0, TAU); b.fill(); b.strokeStyle = col.replace('.22', '.6'); b.lineWidth = .06; b.stroke(); }
  // 3) ciuffi d'erba e fiorellini
  if (PC) for (let i = 0; i < m.W * m.H * .26; i++) { const x = R() * m.W, y = R() * m.H, q = R(); if (Tl(Math.floor(x), Math.floor(y)) !== A.FLOOR || Math.hypot(x - mx, y - my) < 2.6 || mq.getImageData(Math.floor((x + BORDER) * s), Math.floor((y + BORDER) * s), 1, 1).data[3]) continue;
    const f = q < .1 ? 'fungo' : ['fiore10', 'fiore11', 'fiore12'][q * 97 % 3 | 0], d = q < .1 ? .5 : .24, im = PUP.pezzo(f, name); b.fillStyle = `rgba(${T.sh},.3)`; b.beginPath(); b.ellipse(x + d * .1, y + d * .36, d * .32, d * .14, 0, 0, TAU); b.fill(); b.drawImage(im, x - d / 2, y - d / 2, d, d); }
  else for (let i = 0; i < m.W * m.H * 1.1; i++) { const x = R() * m.W, y = R() * m.H, v = Tl(Math.floor(x), Math.floor(y)); if (v !== A.FLOOR) continue; if (Math.hypot(x - mx, y - my) < 2.4) continue;
    if (R() < .13) { const fc = T.flowers[Math.floor(R() * 4)]; if (T.night) blob(x, y, .22, '150,240,255', .18); b.fillStyle = fc; b.beginPath(); b.arc(x, y, .045, 0, TAU); b.fill(); }
    else { b.strokeStyle = R() < .5 ? T.tuft[0] : T.tuft[1]; b.lineWidth = .035; b.beginPath(); b.moveTo(x - .06, y); b.lineTo(x - .03, y - .12); b.moveTo(x, y); b.lineTo(x + .02, y - .15); b.moveTo(x + .06, y); b.lineTo(x + .07, y - .1); b.stroke(); } }
  // 4) acqua: sponda, profondità, schiuma, ninfee e riflessi
  const isW = (cc, r) => Tl(cc, r) === A.WATER;
  b.fillStyle = T.bank; for (let r = 0; r < m.H; r++) for (let cc = 0; cc < m.W; cc++) if (isW(cc, r)) b.fillRect(cc - .09, r - .09, 1.18, 1.18);
  for (let r = 0; r < m.H; r++) for (let cc = 0; cc < m.W; cc++) { if (!isW(cc, r)) continue;
    const gw = b.createLinearGradient(cc, r, cc + .4, r + 1); gw.addColorStop(0, T.wa[1]); gw.addColorStop(1, T.wa[2]); b.fillStyle = gw; b.fillRect(cc, r, 1.01, 1.01); }
  for (let r = 0; r < m.H; r++) for (let cc = 0; cc < m.W; cc++) { if (!isW(cc, r)) continue;   // acqua bassa vicino alla riva, ombra della sponda in alto
    if (!isW(cc, r - 1)) { const q = b.createLinearGradient(0, r, 0, r + .45); q.addColorStop(0, `rgba(${T.sh},.55)`); q.addColorStop(1, `rgba(${T.sh},0)`); b.fillStyle = q; b.fillRect(cc, r, 1, .45); }
    for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0]]) if (!isW(cc + dx, r + dy)) { const x0 = dx > 0 ? cc + 1 : cc, y0 = dy > 0 ? r + 1 : r, q = dy ? b.createLinearGradient(0, y0, 0, y0 - .4) : b.createLinearGradient(x0, 0, x0 - dx * .4, 0); q.addColorStop(0, T.wa[0]); q.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = q; if (dy) b.fillRect(cc, r + .6, 1, .4); else b.fillRect(dx > 0 ? cc + .6 : cc, r, .4, 1);
      b.strokeStyle = T.foam; b.lineWidth = .05; b.beginPath(); if (dy) { b.moveTo(cc, r + .93); for (let k = 1; k <= 4; k++) b.lineTo(cc + k / 4, r + .93 + (k & 1 ? -.03 : .02)); } else { const xx = dx > 0 ? cc + .93 : cc + .07; b.moveTo(xx, r); b.lineTo(xx, r + 1); } b.stroke(); }
    b.fillStyle = T.foam; for (let k = 0; k < 2; k++) { const y = r + .25 + k * .35 + R() * .1; b.globalAlpha = .45; b.fillRect(cc + .15 + R() * .3, y, .3, .035); b.globalAlpha = 1; }
    if (R() < .3) { const lx = cc + .25 + R() * .5, ly = r + .3 + R() * .4, lr = .13 + R() * .06; b.fillStyle = T.lily; b.beginPath(); b.moveTo(lx, ly); b.arc(lx, ly, lr, .5, TAU - .1); b.closePath(); b.fill(); b.fillStyle = 'rgba(255,255,255,.18)'; b.beginPath(); b.arc(lx - lr * .3, ly - lr * .3, lr * .4, 0, TAU); b.fill(); if (R() < .4) { b.fillStyle = '#ffd0e8'; b.beginPath(); b.arc(lx + lr * .2, ly - lr * .1, .045, 0, TAU); b.fill(); } } }
  // 5) ombre portate morbide (muri e cespugli) e ombra di contatto alla base
  const dx = T.shL, dy = T.shL * .55;
  soft(q => { for (let r = 0; r < m.H; r++) for (let cc = 0; cc < m.W; cc++) { const v = Tl(cc, r);
    if (v === A.WALL) { q.moveTo(cc, r); q.lineTo(cc + 1, r); q.lineTo(cc + 1 + dx, r + dy); q.lineTo(cc + 1 + dx, r + 1 + dy); q.lineTo(cc + dx, r + 1 + dy); q.lineTo(cc, r + 1); q.closePath(); }
    else if (v === A.BUSH) { q.moveTo(cc + .55 + dx * .6 + .6, r + .85 + dy * .5); q.ellipse(cc + .55 + dx * .6, r + .85 + dy * .5, .6, .3, 0, 0, TAU); } } }, T.sh, T.shA, 8);
  soft(q => { for (let r = 0; r < m.H; r++) for (let cc = 0; cc < m.W; cc++) if (Tl(cc, r) === A.WALL) q.rect(cc - .04, r + .6, 1.08, .52); }, T.sh, .5, 10);
  // 6) il nido delle uova
  const nx = mx, ny = my; b.fillStyle = `rgba(${T.sh},.35)`; b.beginPath(); b.ellipse(nx + .1 + dx * .3, ny + .15 + dy * .3, 1.05, .55, 0, 0, TAU); b.fill();
  if (PC) b.drawImage(PUP.pezzo('nido', name), nx - 1.12, ny - .82, 2.24, 1.55); else { b.fillStyle = '#7a5530'; b.beginPath(); b.ellipse(nx, ny, 1, .55, 0, 0, TAU); b.fill(); b.fillStyle = '#4a3018'; b.beginPath(); b.ellipse(nx, ny - .03, .66, .33, 0, 0, TAU); b.fill();
  b.strokeStyle = '#a07840'; b.lineWidth = .05; for (let i = 0; i < 26; i++) { const a = R() * TAU, r0 = .62 + R() * .35; b.beginPath(); b.moveTo(nx + Math.cos(a) * r0, ny + Math.sin(a) * r0 * .55); b.lineTo(nx + Math.cos(a + .5) * r0, ny + Math.sin(a + .5) * r0 * .55); b.stroke(); } }
  // 7) di notte: funghi che brillano vicino a muri e cespugli
  if (T.night) for (let i = 0; i < 170; i++) { const cc = Math.floor(R() * m.W), r = Math.floor(R() * m.H); if (Tl(cc, r) !== A.FLOOR) continue; const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, q]) => { const v = Tl(cc + a, r + q); return v === A.WALL || v === A.BUSH; }); if (!near || R() < .45) continue;
    const x = cc + .2 + R() * .6, y = r + .3 + R() * .5, col = R() < .6 ? ['120,240,255', '#9af4ff'] : ['200,140,255', '#d8b0ff'];
    b.save(); b.globalCompositeOperation = 'lighter'; blob(x, y, 1, col[0], .22); blob(x, y, .35, col[0], .35); b.restore();
    for (let k = 0; k < 3; k++) { const fx = x + (k - 1) * .12 + R() * .05, fy = y + R() * .08, fr = .05 + R() * .04; b.fillStyle = '#e8f4ff'; b.fillRect(fx - .01, fy - fr, .02, fr); b.fillStyle = col[1]; b.beginPath(); b.ellipse(fx, fy - fr, fr, fr * .6, 0, Math.PI, TAU); b.fill(); } }
  // 8) il bosco attorno: chiome fitte e la loro ombra che entra sul bordo del campo
  b.translate(-BORDER, -BORDER);
  for (const [x0, y0, w0, h0, gx, gy] of [[BORDER, BORDER, m.W, .9, 0, 1], [BORDER, BORDER + m.H - .9, m.W, .9, 0, -1], [BORDER, BORDER, .9, m.H, 1, 0], [BORDER + m.W - .9, BORDER, .9, m.H, -1, 0]]) {
    const q = b.createLinearGradient(gx > 0 ? x0 : gx < 0 ? x0 + w0 : 0, gy > 0 ? y0 : gy < 0 ? y0 + h0 : 0, gx > 0 ? x0 + w0 : gx < 0 ? x0 : 0, gy > 0 ? y0 + h0 : gy < 0 ? y0 : 0); q.addColorStop(0, `rgba(${T.edge},.5)`); q.addColorStop(1, `rgba(${T.edge},0)`); b.fillStyle = q; b.fillRect(x0, y0, w0, h0); }
  const tree = PC ? (x, y, r) => { b.fillStyle = `rgba(${T.edge},.4)`; b.beginPath(); b.arc(x + .16 + dx * .3, y + .2 + dy * .3, r, 0, TAU); b.fill(); const v = (x * 7.3 + y * 3.1) % 1, d = r * 2.3; b.drawImage(PUP.pezzo('palla', name, v < .34 ? '#8fb0a0' : v < .67 ? '#c8c890' : '#b0c8a0'), x - d / 2, y - d / 2, d, d); } : (x, y, r) => { b.fillStyle = `rgba(${T.edge},.45)`; b.beginPath(); b.arc(x + .18 + dx * .3, y + .22 + dy * .3, r, 0, TAU); b.fill(); b.fillStyle = T.tr[0]; b.beginPath(); b.arc(x, y, r, 0, TAU); b.fill(); b.fillStyle = T.tr[1]; b.beginPath(); b.arc(x - r * .2, y - r * .22, r * .7, 0, TAU); b.fill(); b.fillStyle = T.tr[2]; b.beginPath(); b.arc(x - r * .34, y - r * .38, r * .38, 0, TAU); b.fill(); b.fillStyle = T.trHi; b.beginPath(); b.arc(x - r * .42, y - r * .48, r * .18, 0, TAU); b.fill(); };
  const trees = []; for (let i = 0; i < 300; i++) { const side = Math.floor(R() * 4); let x, y;
    if (side === 0) { x = R() * W; y = R() * BORDER; } else if (side === 1) { x = R() * W; y = H - R() * BORDER; } else if (side === 2) { x = R() * BORDER; y = R() * H; } else { x = W - R() * BORDER; y = R() * H; }
    trees.push([x, y, .55 + R() * .55]); }
  trees.sort((a, b2) => a[1] - b2[1]).forEach(t => tree(...t));
  b.strokeStyle = `rgba(${T.edge},.55)`; b.lineWidth = .08; b.strokeRect(BORDER, BORDER, m.W, m.H);
  // 9) luce della scena: all'ora d'oro raggi di sole tra gli alberi e tutto un po' più caldo
  if (T.rays) { b.save(); b.globalCompositeOperation = 'lighter'; const R2 = rngOf(5);
    for (let i = 0; i < 9; i++) { const x = -6 + i * 4.2 + R2() * 2, w = 1 + R2() * 2.2, q = b.createLinearGradient(x, 0, x + H * .55, H); q.addColorStop(0, `rgba(255,200,110,${T.rays})`); q.addColorStop(.7, `rgba(255,170,90,${(T.rays * .35).toFixed(3)})`); q.addColorStop(1, 'rgba(255,170,90,0)'); b.fillStyle = q;
      b.beginPath(); b.moveTo(x, 0); b.lineTo(x + w, 0); b.lineTo(x + w + H * .55, H); b.lineTo(x + H * .55, H); b.closePath(); b.fill(); } b.restore(); }
  if (T.grade) { b.save(); b.globalCompositeOperation = 'soft-light'; b.fillStyle = T.grade; b.fillRect(0, 0, W, H); b.restore(); }
  match.bgs[name].ms = performance.now() - w0;
}
// muri e cespugli: pochi disegni pronti, riusati per tutti i quadretti
const TILE = new Map();
function tileSprite(kind, v, name) {
  const key = kind + v + name + '|' + TS + '|' + RES; let c = TILE.get(key); if (c) return c;
  const s = TS * RES, up = kind === 'w' ? WH : BUSHUP, T = THEMES[name]; c = document.createElement('canvas'); c.width = Math.ceil(s * 1.2); c.height = Math.ceil(s * (1 + up + .1)); const b = c.getContext('2d'); b.setTransform(s, 0, 0, s, s * .1, 0);
  if (PUP.campo()) {                                      // cassa di legno o cespuglio di lana, già pronti
    b.imageSmoothingQuality = 'high'; if (kind === 'w') b.drawImage(PUP.pezzo('cassa', name, ['#f2e6da', '#dcc8b4', '#e8d2b0'][(v >> 1) % 3]), 0, 0, 1.004, 1 + WH + .004);
    else { b.fillStyle = T.bu[0]; b.beginPath(); b.ellipse(.5, .85, .42, .4, 0, 0, TAU); b.fill(); b.drawImage(PUP.pezzo(v & 1 ? 'bushB' : 'bushA', name), -.1, 0, 1.2, 1 + BUSHUP + .1); }
  } else if (kind === 'w') {                                    // blocco di pietra: faccia di sopra illuminata, faccia davanti in ombra, muschio che cola
    const front = v & 1, R = rngOf(31 + (v >> 1) * 7), hT = front ? 1 : 1 + WH;
    if (front) { const gf = b.createLinearGradient(0, 1, 0, 1 + WH); gf.addColorStop(0, T.wFr[0]); gf.addColorStop(1, T.wFr[1]); b.fillStyle = gf; b.fillRect(0, 1, 1, WH);
      const o = R() * .25; b.strokeStyle = T.wLine; b.lineWidth = .035; b.beginPath(); b.moveTo(0, 1 + WH * .5); b.lineTo(1, 1 + WH * .5); for (const x of [.2 + o, .62 + o]) { b.moveTo(x, 1); b.lineTo(x, 1 + WH * .5); } for (const x of [.42 + o * .5, .86]) { b.moveTo(x, 1 + WH * .5); b.lineTo(x, 1 + WH); } b.stroke();
      b.fillStyle = 'rgba(255,255,255,.12)'; b.fillRect(0, 1, 1, .03);
      b.fillStyle = T.moss[0]; for (let i = 0; i < 3; i++) { const x = .1 + R() * .8, l = .06 + R() * .17; b.beginPath(); b.ellipse(x, 1 + l * .45, .045 + R() * .035, l * .55, 0, 0, TAU); b.fill(); } }
    const gt = b.createLinearGradient(0, 0, .9, hT); gt.addColorStop(0, T.wTop[0]); gt.addColorStop(1, T.wTop[1]); b.fillStyle = gt; b.fillRect(0, 0, 1, hT);
    b.strokeStyle = T.wLine; b.lineWidth = .03; b.beginPath(); const sy = .36 + R() * .18, sx = .3 + R() * .35; b.moveTo(.05, sy); b.lineTo(.95, sy); b.moveTo(sx, .05); b.lineTo(sx, sy); b.moveTo(sx + .2, sy); b.lineTo(sx + .2, Math.min(hT - .05, .95)); if (!front) { b.moveTo(.05, 1.05); b.lineTo(.95, 1.05); } b.stroke();
    b.fillStyle = T.wHi; b.fillRect(0, 0, 1, .065); b.fillRect(0, 0, .065, hT);
    b.fillStyle = 'rgba(0,0,0,.2)'; b.fillRect(.935, .065, .065, hT - .065);
    b.fillStyle = T.moss[0]; const mx = .22 + R() * .5, my = .18 + R() * .45; b.beginPath(); b.ellipse(mx, my, .17 + R() * .08, .09 + R() * .05, R() * 3, 0, TAU); b.fill(); b.fillStyle = T.moss[1]; b.beginPath(); b.ellipse(mx - .04, my - .025, .08, .04, 0, 0, TAU); b.fill();
    b.strokeStyle = T.ink; b.lineWidth = .045; b.strokeRect(0, 0, 1, 1 + WH);
  } else {                                               // cespuglio: ciuffi tondi, sotto più scuri, sopra presi dalla luce
    const R = rngOf(57 + v * 13);
    b.translate(0, BUSHUP);
    const blob = (x, y, r, col) => { b.fillStyle = col; b.beginPath(); b.arc(x, y, r, 0, TAU); b.fill(); };
    const top = [];
    for (let i = 0; i < 5; i++) blob(.15 + i * .18, .8 - R() * .1, .25, T.bu[0]);
    for (let i = 0; i < 4; i++) blob(.18 + i * .22 + R() * .05, .45 - R() * .15, .27, T.bu[1]);
    for (let i = 0; i < 3; i++) { const x = .25 + i * .25 + R() * .05, y = .12 - R() * .2; top.push([x, y]); blob(x, y, .22, T.bu[2]); }
    for (const [x, y] of top) { b.fillStyle = T.buHi; b.beginPath(); b.arc(x - .07, y - .08, .1, 0, TAU); b.fill(); }
    for (let i = 0; i < 6; i++) blob(.1 + R() * .8, -.15 + R() * .5, .05, T.buHi);
    b.strokeStyle = 'rgba(0,0,0,.25)'; b.lineWidth = .035; b.beginPath(); b.moveTo(.02, .95); b.quadraticCurveTo(.5, 1.08, .98, .95); b.stroke();
  }
  TILE.set(key, c); if (TILE.size > 160) { const k0 = TILE.keys().next().value; TILE.delete(k0); }
  return c;
}
let wallVar = null;
function tileVars() {                                     // per ogni quadretto: che muro o cespuglio disegnare
  const m = match.S.m; wallVar = new Int16Array(m.W * m.H).fill(-1);
  for (let r = 0; r < m.H; r++) for (let c = 0; c < m.W; c++) { const v = A.tileAt(m, c, r), h = (c * 7 + r * 13) % 3;
    if (v === A.WALL) wallVar[r * m.W + c] = (A.tileAt(m, c, r + 1) === A.WALL ? 0 : 1) | (h << 1); else if (v === A.BUSH) wallVar[r * m.W + c] = h; }
}

// ================= disegni piccoli pronti (uova, colpi) =================
const SPRITE = new Map();
function spr(key, w, h, fn) { const k = key + '|' + Math.round(TS * RES); let c = SPRITE.get(k); if (c) return c; const s = TS * RES; c = document.createElement('canvas'); c.width = Math.ceil(w * s); c.height = Math.ceil(h * s); const b = c.getContext('2d'); b.setTransform(s, 0, 0, s, 0, 0); fn(b); SPRITE.set(k, c); return c; }
const VIG = {}, DBG = {};   // DBG: interruttori per le prove di fluidità
function vigSpr(kind, lv) {                                 // bordo dello schermo offuscato, con la sua intensità già dentro (la trasparenza a ogni fotogramma costa cara senza scheda video)
  const k = kind + cv.width + 'x' + cv.height + '|' + lv; if (VIG[kind] && VIG[kind].k === k) return VIG[kind].c; const w = 192, h = Math.max(64, Math.round(192 * VH / VW)), c0 = document.createElement('canvas'); c0.width = w; c0.height = h; const b = c0.getContext('2d');
  b.translate(w / 2, h / 2); b.scale(w / 2, h / 2); const q = b.createRadialGradient(0, 0, 0, 0, 0, 1.42), col = kind === 'notte' ? '3,6,22' : '70,18,70';
  if (kind === 'notte') { q.addColorStop(0, `rgba(${col},0)`); q.addColorStop(.56, `rgba(${col},0)`); q.addColorStop(.8, `rgba(${col},.6)`); q.addColorStop(1, `rgba(${col},.95)`); } else { q.addColorStop(0, `rgba(${col},0)`); q.addColorStop(.5, `rgba(${col},0)`); q.addColorStop(1, `rgba(${col},.75)`); }
  b.fillStyle = q; b.fillRect(-1, -1, 2, 2); const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const b2 = c.getContext('2d'); b2.imageSmoothingQuality = 'high'; b2.globalAlpha = lv; b2.drawImage(c0, 0, 0, c.width, c.height); VIG[kind] = { k, c }; return c;
}
function vigDraw(kind, a) {                                 // solo le fasce dei bordi, pixel per pixel (niente ingrandimenti a ogni fotogramma); l'intensità va a 8 gradini
  const lv = Math.round(a * 8) / 8; if (lv <= 0) return; const c = vigSpr(kind, lv), W = c.width, H = c.height, ty = Math.round(H * .22), lx = Math.round(W * .22); g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(c, 0, 0, W, ty, 0, 0, W, ty); g.drawImage(c, 0, H - ty, W, ty, 0, H - ty, W, ty); g.drawImage(c, 0, ty, lx, H - 2 * ty, 0, ty, lx, H - 2 * ty); g.drawImage(c, W - lx, ty, lx, H - 2 * ty, W - lx, ty, lx, H - 2 * ty); g.restore();
}
const poolSpr = lv => spr('pool' + lv, 2.4, 1.5, b => { b.globalAlpha = lv; b.translate(1.2, .75); b.scale(1, .62); const q = b.createRadialGradient(0, 0, 0, 0, 0, 1.2); q.addColorStop(0, 'rgba(255,200,120,.34)'); q.addColorStop(.5, 'rgba(255,170,100,.13)'); q.addColorStop(1, 'rgba(255,170,110,0)'); b.fillStyle = q; b.beginPath(); b.arc(0, 0, 1.2, 0, TAU); b.fill(); });
const glowSpr = () => spr('ffly', .44, .44, b => { const q = b.createRadialGradient(.22, .22, 0, .22, .22, .22); q.addColorStop(0, 'rgba(255,255,200,1)'); q.addColorStop(.25, 'rgba(220,255,150,.7)'); q.addColorStop(1, 'rgba(160,255,120,0)'); b.fillStyle = q; b.fillRect(0, 0, .44, .44); });
const eggSpr = () => spr(PUP.campo() ? 'eggP' : 'egg', .5, .6, b => {
  if (PUP.campo()) { b.fillStyle = 'rgba(0,0,0,.25)'; b.beginPath(); b.ellipse(.26, .52, .17, .06, 0, 0, TAU); b.fill(); b.imageSmoothingQuality = 'high'; b.drawImage(PUP.pezzo('uovo', 'giorno'), .01, .0, .48, .56); return; }
  b.fillStyle = 'rgba(0,0,0,.25)'; b.beginPath(); b.ellipse(.25, .54, .17, .05, 0, 0, TAU); b.fill();
  const gr = b.createLinearGradient(.08, .08, .42, .5); gr.addColorStop(0, '#f0d0ff'); gr.addColorStop(.45, '#a35ad8'); gr.addColorStop(1, '#4a1a7a'); b.fillStyle = gr;
  b.beginPath(); b.ellipse(.25, .32, .16, .21, 0, 0, TAU); b.fill(); b.strokeStyle = '#1c1a24'; b.lineWidth = .025; b.stroke();
  b.fillStyle = '#ffd35a'; for (const [x, y, r] of [[.2, .22, .035], [.31, .3, .03], [.22, .4, .028], [.3, .44, .02]]) { b.beginPath(); b.arc(x, y, r, 0, TAU); b.fill(); }
  b.fillStyle = 'rgba(255,255,255,.7)'; b.beginPath(); b.ellipse(.19, .2, .03, .06, -.4, 0, TAU); b.fill(); });

// ================= il ciclo =================
let lastNow = 0;
const fpsBox = { t: 0, n: 0, v: 0 };
function frame(now) {
  requestAnimationFrame(frame);
  const dt = lastNow ? Math.min(.1, (now - lastNow) / 1000) : 1 / 60; lastNow = now;
  if (!match) { const w0 = performance.now(); homeTick(now, dt); const W = HOME.work || (HOME.work = []); W.push(performance.now() - w0); if (W.length > 240) W.shift(); return; }   // lavoro del menu per fotogramma (per le prove di fluidità)
  const w0 = performance.now(), M = match, S = M.S;
  if ((M.paused || M.over) && M.still === cv.width + 'x' + cv.height) return;   // pausa o risultati: l'immagine è ferma, non si ridisegna (batteria)
  const frozen = VH > VW && VW <= 820;   // telefono in verticale: la partita aspetta che lo giri
  NG.frame();
  if (!M.paused && !frozen && !DBG.freeze) {   // DBG.freeze: la scena resta ferma ma si ridisegna (prove di fluidità ripetibili)
    if (M.count > 0) { const c0 = Math.ceil(M.count); M.count -= dt; prepRun(9); if (Math.ceil(M.count) !== c0 && M.count > 0) UIS.beep(); if (M.count <= 0) { UIS.gobeep(); prepRun(30); } }
    else if (!S.over) {
      M.acc += dt; let n = 0;
      while (M.acc >= A.DT && n < 6) {
        if (T3()) fuocoTenuto();
        const [mx, my] = inp.move(), I = { mx, my, fire: inp.fire && inp.fire.v, sup: inp.sup && inp.sup.v, abil: !!inp.abil };
        S.step(I); n++; M.acc -= A.DT; events(S);
        const ok = M.me.act || {}, tn = performance.now();   // quello che non è partito (in volo, colpi finiti) si riprova per un quarto di secondo
        for (const k of ['fire', 'sup', 'abil']) if (inp[k] && (ok[k] === true || tn - inp[k].t > (k === 'abil' ? 500 : 250) || M.me.dead)) inp[k] = null;
        if (S.over) break;
      }
      if (n === 6) M.acc = 0;
      if (PREP.length) prepRun(2);
    } else { M.endT += dt; S.step(null); events(S); M.acc = 0; if (M.endT > 1.8 && !M.over) { M.over = 1; endMatch(); } }
  }
  if (M.bgJobs.length && M.bgKey) { const n = M.bgJobs.shift(); if (!M.bgs[n] || M.bgs[n].stale) buildBg(n); }   // le luci che mancano: una per fotogramma (di solito durante il 3-2-1)
  const alpha = M.count > 0 || M.paused || frozen || S.over ? 1 : M.acc / A.DT;
  render(M, dt, alpha, now); M.still = M.paused || M.over ? cv.width + 'x' + cv.height : '';
  const work = performance.now() - w0;
  if (!M.paused && M.count <= 0 && !S.over) { const P = M.perf; P.n++; if (P.n > 90) { P.ft.push(dt * 1000); P.work.push(work); if (P.ft.length > 7200) { P.ft.shift(); P.work.shift(); } }
    if (!M.qChecked && P.ft.length >= 150) { M.qChecked = 1; const f = P.ft.slice().sort((a, b) => a - b);   // primi secondi pesanti: si abbassa subito la risoluzione, una volta sola
      if (f[75] > 24 && save.set.q === 'auto' && save.set.qAuto < QLV.length - 1) { save.set.qAuto++; persist(); resize(); P.ft.length = P.work.length = 0; for (const k of new Set(S.units.map(u => u.k))) prepHero(k, HE[k].h * TS); } } }
  fpsBox.n++; if (now - fpsBox.t > 500) { fpsBox.v = Math.round(fpsBox.n * 1000 / (now - fpsBox.t)); fpsBox.n = 0; fpsBox.t = now; }
}

// gli eventi della partita diventano suoni, numeri e scossoni
function events(S) {
  const M = match, me = M.me;
  for (const e of S.ev) {
    const far = e.x != null ? Math.hypot(e.x - M.cam.x, e.y - M.cam.y) : 0, vol = Math.max(0, 1 - far / 13);
    switch (e.type) {
      case 'hit': { const u = S.units.find(q => q.id === e.tgt); M.nums.push({ x: e.x + (Math.random() - .5) * .3, y: e.y - (u ? u.H.h : 1.2) - .2, t: 0, v: e.amt, c: e.tgt === me.id ? '#ff6a5a' : e.src === me.id ? '#fff' : u && u.team === 0 ? '#ffb0a8' : '#ffe9a8' });
        if (M.nums.length > 24) M.nums.shift();
        if (vol > 0) { if (e.amt >= 1300) sfx('hitbig', { vol: .5 * vol, gap: .08, key: 'hit' }); else sfx('hit' + (1 + Math.floor(Math.random() * 3)), { vol: .32 * vol, gap: .06, key: 'hit' }); }
        if (e.tgt === me.id) { vib(18); M.shake = Math.min(.25, M.shake + .08); } break; }
      case 'heal': M.nums.push({ x: e.x, y: e.y - 1.5, t: 0, v: '+' + e.amt, c: '#7dff8a' }); break;
      case 'regen': if (vol > .3) M.nums.push({ x: e.x, y: e.y - 1.5, t: 0, v: '+' + e.amt, c: '#7dff8a' }); break;
      case 'shoot': if (vol > 0) { const w = HE[e.k].atk.what;   // un suono per ogni tipo di colpo
        if (w === 'bolt' || w === 'gaze' || w === 'wisp') sfx('magic1', { vol: .26 * vol, gap: .05, rate: w === 'gaze' ? .8 : w === 'wisp' ? 1.3 : 1 });
        else if (w === 'potion' || w === 'apple' || w === 'ice') sfx('magic2', { vol: .22 * vol, gap: .05, rate: w === 'ice' ? 1.3 : 1 });
        else if (w === 'flame') sfx('fire', { vol: .3 * vol, gap: .08 });
        else if (w === 'shot') UIS.pop(); else if (e.id === me.id || vol > .6) UIS.swish(); } break;
      case 'super': if (vol > 0) { sfx(HE[e.k].voice || e.k, { voice: 1, vol: .9 * vol }); if (e.k === 'gigante') { sfx('vroar2', { vol: .6 * vol }); M.shake = .4; } } break;
      case 'land': M.shake = Math.max(M.shake, .25); sfx('hitbig', { vol: .5 * vol }); break;
      case 'splash': if (vol > 0) sfx(e.what === 'potion' ? 'magic2' : e.what === 'cauldron' ? 'magic2' : 'fire', { vol: (e.what === 'trap' ? .7 : .35) * vol, gap: .04, key: 'sp' }); break;
      case 'wallhit': if (vol > .4) sfx('wall' + (1 + (Math.random() * 2 | 0)), { vol: .15 * vol, gap: .1, key: 'wall' }); break;
      case 'die': { const u = S.units.find(q => q.id === e.id); M.fx.push({ type: 'poof', x: e.x, y: e.y, t: 0, T: .6 }); if (vol > 0) { sfx('die', { vol: .45 * vol }); if (u) sfx(u.H.voice || u.k, { voice: 1, vol: .6 * vol, rate: .85 }); }
        if (e.id === me.id) { vib([30, 40, 60]); toast('Ti hanno sconfitto!', '#ff8a7a'); }
        else if (e.killer === me.id) toast('Hai sconfitto ' + (u ? u.H.name : ''), '#ffd35a');
        if (e.eggs >= 3) toast((e.team ? 'Un nemico ha perso ' : e.id === me.id ? 'Hai perso ' : 'Un alleato ha perso ') + e.eggs + ' uova', e.team ? '#9fe0ff' : '#ffb0a8'); break; }
      case 'egg': if (e.id === me.id) { UIS.egg(); vib(8); } else if (vol > .3) sfx('gem', { vol: .25 * vol, gap: .1 }); M.fx.push({ type: 'eggpop', x: e.x, y: e.y, t: 0, T: .35 }); break;
      case 'eggspawn': if (vol > .2) sfx('coins1', { vol: .18 * vol, gap: .5 }); break;
      case 'hold': UIS.horn(); toast(e.team === 0 ? 'La tua squadra ha le uova: resisti!' : 'Gli avversari hanno le uova: riprendetele!', e.team === 0 ? '#9fe0ff' : '#ffb0a8'); break;
      case 'abil': if (e.id === me.id || vol > .5) tone(e.a === 'cura' ? [[660, .08], [880, .14, .07]] : e.a === 'scudo' ? [[330, .1], [440, .16, .08]] : [[520, .05], [780, .06, .03]], 'triangle', .08); break;
      case 'spawn': if (e.id === me.id) toast('Di nuovo in campo!', '#9fe0ff'); break;
    }
  }
  S.ev.length = 0;
}
function toast(txt, col) { const M = match; M.toasts.push({ txt, col, t: 0 }); if (M.toasts.length > 3) M.toasts.shift(); }

// ================= disegno di un fotogramma =================
function render(M, dt, al, now) {
  const S = M.S, m = S.m, me = M.me, t = now / 1000;
  if (T3()) { render3(M, dt, al, now); return; }
  const [la, lb, lf] = lightAt(S.t), TA = THEMES[la], TB = THEMES[lb];
  if (M.bgKey !== TS + '|' + RES) { M.bgKey = TS + '|' + RES; for (const n of LIGHTS) if (M.bgs[n]) M.bgs[n].stale = 1; M.bgJobs = LIGHTS.slice(); tileVars(); }
  for (const n of [la, lb]) if (!M.bgs[n] || M.bgs[n].stale) { buildBg(n); M.bgJobs = M.bgJobs.filter(x => x !== n); }   // quella che serve adesso subito; le altre dopo, una per fotogramma
  const wNight = (la === 'notte' ? 1 - lf : 0) + (lb === 'notte' ? lf : 0), wGold = (la === 'oro' ? 1 - lf : 0) + (lb === 'oro' ? lf : 0), TU = lf < .5 ? TA : TB, uShX = TA.uShX + (TB.uShX - TA.uShX) * lf;
  // la telecamera segue il tuo cattivo (guarda un po' avanti verso gli avversari)
  const fx = me.dead ? m.spawns[0][me.slot][0] : me.px + (me.x - me.px) * al, fy = me.dead ? m.spawns[0][me.slot][1] : me.py + (me.y - me.py) * al;
  const halfW = VW / 2 / TS, halfH = VH / 2 / TS;
  const tx = m.W + 1 <= VW / TS ? m.W / 2 : Math.max(halfW - 1, Math.min(m.W - halfW + 1, fx)), ty = Math.max(halfH - 1.4, Math.min(m.H - halfH + 1.4, fy - 1.1));
  const k = M.count > 0 ? 1 : 1 - Math.exp(-dt * 7); M.cam.x += (tx - M.cam.x) * k; M.cam.y += (ty - M.cam.y) * k;
  M.shake = Math.max(0, M.shake - dt); const sh = M.shake > 0 ? M.shake * .35 : 0;
  let cx = M.cam.x + (sh ? (Math.random() - .5) * sh : 0), cy = M.cam.y + (sh ? (Math.random() - .5) * sh : 0);
  if (M.bgS) { const q = M.bgS; cx = Math.round(cx * q) / q; cy = Math.round(cy * q) / q; }   // telecamera allineata ai pixel: lo sfondo si copia così com'è, senza ricalcolare i pixel (più veloce)
  const X = x => (x - cx) * TS + VW / 2, Y = y => (y - cy) * TS + VH / 2;
  g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true;
  // 1) sfondo: un pezzo dell'immagine pronta
  const bs = M.bgS, sx0 = (cx - halfW + BORDER) * bs, sy0 = (cy - halfH + BORDER) * bs, sw = VW / TS * bs, shh = VH / TS * bs;
  g.fillStyle = TA.fill; g.fillRect(0, 0, cv.width, cv.height);
  drawClip(lf > 0 ? mixBg(M, la, lb, lf, sy0, shh) : M.bgs[la].c, sx0, sy0, sw, shh, 0, 0, cv.width, cv.height);
  g.setTransform(RES, 0, 0, RES, 0, 0);
  const r0 = Math.max(0, Math.floor(cy - halfH - 1)), r1 = Math.min(m.H - 1, Math.ceil(cy + halfH + 2));
  // 2) a terra: nido che brilla, aree, trappole, ombre, mira
  const nx = X(m.mine.x), ny = Y(m.mine.y), pul = .5 + .5 * Math.sin(t * 3);
  g.fillStyle = `rgba(200,140,255,${(.12 + .1 * pul).toFixed(3)})`; g.beginPath(); g.ellipse(nx, ny, TS * 1.25, TS * .7, 0, 0, TAU); g.fill();
  if (!S.over) { g.strokeStyle = 'rgba(255,211,90,.85)'; g.lineWidth = Math.max(2, TS * .07); g.beginPath(); g.ellipse(nx, ny, TS * 1.1, TS * .6, 0, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - Math.max(0, S.eggT) / A.RULES.eggEvery)); g.stroke(); }
  for (const a of S.areas) { const ax = X(a.x), ay = Y(a.y), rr = a.r * TS, fade = Math.min(1, (a.T - a.t) * 2);
    const ice = a.type === 'blizzard'; g.fillStyle = ice ? `rgba(190,230,255,${(.32 * fade).toFixed(3)})` : `rgba(110,220,90,${(.28 * fade).toFixed(3)})`; g.beginPath(); g.ellipse(ax, ay, rr, rr * .72, 0, 0, TAU); g.fill();
    g.strokeStyle = a.team ? `rgba(255,90,74,${(.8 * fade).toFixed(3)})` : `rgba(74,168,255,${(.8 * fade).toFixed(3)})`; g.lineWidth = 3; g.stroke();
    g.fillStyle = ice ? `rgba(255,255,255,${(.85 * fade).toFixed(3)})` : `rgba(200,255,150,${(.7 * fade).toFixed(3)})`; for (let i = 0; i < (ice ? 12 : 7); i++) { const aa = i * 2.4 + t * 1.3, d = ((t * .6 + i * .37) % 1); g.beginPath(); g.arc(ax + Math.cos(aa) * rr * .6 * d, ay + Math.sin(aa) * rr * .4 * d - d * TS * .4, TS * .07 * (1 - d) + 1, 0, TAU); g.fill(); } }
  for (const tr of S.traps) { if (tr.team !== 0) continue; const ax = X(tr.x), ay = Y(tr.y), arm = tr.t >= tr.arm; g.globalAlpha = arm ? .85 : .5; g.fillStyle = '#5a3a1a'; g.beginPath(); g.ellipse(ax, ay, TS * .34, TS * .2, 0, 0, TAU); g.fill(); g.strokeStyle = '#d8c8a0'; g.lineWidth = 2;
    g.beginPath(); for (let i = 0; i < 8; i++) { const aa = i / 8 * TAU; g.moveTo(ax + Math.cos(aa) * TS * .14, ay + Math.sin(aa) * TS * .08); g.lineTo(ax + Math.cos(aa) * TS * .34, ay + Math.sin(aa) * TS * .2 - TS * .1); } g.stroke(); g.globalAlpha = 1; }
  for (const s of S.shots) if (s.kind === 'lob' && !(s.what === 'trap' && s.team !== 0)) { g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(X(s.x), Y(s.y), TS * .2, TS * .1, 0, 0, TAU); g.fill();   // l'ombra del lancio e dove cadrà
    if (s.team === 0 || s.what !== 'trap') { g.strokeStyle = s.team ? 'rgba(255,90,74,.5)' : 'rgba(255,255,255,.45)'; g.lineWidth = 2; g.beginPath(); g.ellipse(X(s.tx), Y(s.ty), (s.what === 'trap' ? .4 : s.r) * TS, (s.what === 'trap' ? .4 : s.r) * TS * .72, 0, 0, TAU); g.stroke(); } }
  // ombre e anelli sotto i piedi
  for (const u of S.units) { if (u.dead) continue; const vis = S.visibleTo(0, u); if (!vis) continue; const ux = X(u.px + (u.x - u.px) * al), uy = Y(u.py + (u.y - u.py) * al);
    if (wNight > 0 && !DBG.noPool) { const lv = Math.round(wNight * 8) / 8; if (lv > 0) { const lp = poolSpr(lv), k = u === me ? 1.7 : 1; g.drawImage(lp, ux - TS * 1.2 * k, uy - TS * .75 * k, TS * 2.4 * k, TS * 1.5 * k); } }   // di notte ognuno porta un po' di luce attorno a sé (tu di più)
    g.fillStyle = TU.uSh; g.beginPath(); g.ellipse(ux + TS * uShX, uy + TS * .02, TS * (.36 + uShX * .4), TS * .15, 0, 0, TAU); g.fill();
    g.strokeStyle = u === me ? '#ffd35a' : u.team ? '#ff5a4a' : '#4aa8ff'; g.lineWidth = u === me ? 3 : 2.2; g.beginPath(); g.ellipse(ux, uy, TS * .42, TS * .19, 0, 0, TAU); g.stroke(); }
  aimDraw(M, X, Y, al);
  // 3) riga per riga dall'alto: uova, cattivi, poi muri e cespugli di quella riga (così chi sta dietro un muro resta dietro)
  const rows = M.rows || (M.rows = []); for (let r = 0; r < m.H; r++) (rows[r] || (rows[r] = [])).length = 0;
  for (const u of S.units) { if (u.dead) continue; const y = u.py + (u.y - u.py) * al, r = Math.max(0, Math.min(m.H - 1, Math.floor(y))); rows[r].push(u); }
  const egg = eggSpr(), eW = egg.width / RES, eH = egg.height / RES;
  const meX = me.px + (me.x - me.px) * al, meY = me.py + (me.y - me.py) * al;
  for (let r = r0; r <= r1; r++) {
    for (const e of S.eggs) { if (Math.floor(e.y) !== r) continue; let ex = e.x, ey = e.y, z = 0; if (e.popT < .35) { const q = e.popT / .35; ex = e.fx + (e.x - e.fx) * q; ey = e.fy + (e.y - e.fy) * q; z = Math.sin(Math.PI * q) * .8; } else z = .05 * Math.sin(t * 4 + e.id);
      g.drawImage(egg, X(ex) - eW / 2, Y(ey) - eH * .9 - z * TS, eW, eH); }
    const list = rows[r]; if (list.length > 1) list.sort((a, b) => a.y - b.y);
    for (const u of list) unitDraw(M, u, X, Y, al, t);
    for (let c = 0; c < m.W; c++) { const v = wallVar[r * m.W + c]; if (v < 0) continue; const tt = A.tileAt(m, c, r);
      if (tt === A.WALL) { const sp = tileSprite('w', v, la); g.drawImage(sp, X(c) - TS * .1, Y(r) - WH * TS, sp.width / RES, sp.height / RES); if (lf > 0) { const s2 = tileSprite('w', v, lb); g.globalAlpha = lf; g.drawImage(s2, X(c) - TS * .1, Y(r) - WH * TS, s2.width / RES, s2.height / RES); g.globalAlpha = 1; } }
      else { const sp = tileSprite('b', v, la), d = Math.hypot(c + .5 - meX, r + .5 - meY), ba = !me.dead && d < 1.9 ? .45 : 1; g.globalAlpha = ba; g.drawImage(sp, X(c) - TS * .1, Y(r) - BUSHUP * TS, sp.width / RES, sp.height / RES); if (lf > 0) { const s2 = tileSprite('b', v, lb); g.globalAlpha = ba * lf; g.drawImage(s2, X(c) - TS * .1, Y(r) - BUSHUP * TS, s2.width / RES, s2.height / RES); } g.globalAlpha = 1; } }
  }
  // 4) colpi in volo ed effetti (di notte anche le lucciole)
  if (wNight > 0 && !DBG.noFly) { const fl = glowSpr(); for (let i = 0; i < 16; i++) { const wx = (i * 7.31) % m.W + Math.sin(t * .5 + i) * .8, wy = (i * 13.7) % m.H + Math.cos(t * .37 + i * 1.7) * .6, a = (.35 + .65 * Math.max(0, Math.sin(t * 1.8 + i * 2.3))) * wNight; const px = X(wx), py = Y(wy); if (px < -20 || py < -20 || px > VW + 20 || py > VH + 20) continue; g.globalAlpha = a; g.drawImage(fl, px - TS * .22, py - TS * .22, TS * .44, TS * .44); } g.globalAlpha = 1; }
  for (const s of S.shots) shotDraw(s, X, Y, t, S);
  for (const f of S.fx) fxDraw(f, X, Y);
  for (let i = M.fx.length - 1; i >= 0; i--) { const f = M.fx[i]; f.t += dt; if (f.t >= f.T) { M.fx.splice(i, 1); continue; } fxDraw(f, X, Y); }
  // di notte i bordi dello schermo si offuscano (nomi e comandi restano sopra, chiari)
  if (wNight > 0 && !DBG.noVig) vigDraw('notte', wNight);
  // 5) sopra le teste: vita, nome, uova
  for (const u of S.units) if (!u.dead && S.visibleTo(0, u)) headDraw(M, u, X, Y, al);
  // numeri dei danni
  g.textAlign = 'center'; g.font = `${Math.round(Math.max(13, TS * .38))}px "Lilita One", sans-serif`; g.lineWidth = 3; g.strokeStyle = '#1c1a24';
  for (let i = M.nums.length - 1; i >= 0; i--) { const n = M.nums[i]; n.t += dt; if (n.t > .8) { M.nums.splice(i, 1); continue; } const yy = Y(n.y) - n.t * TS * .9; g.globalAlpha = Math.min(1, (.8 - n.t) * 4); g.strokeText(n.v, X(n.x), yy); g.fillStyle = n.c; g.fillText(n.v, X(n.x), yy); }
  g.globalAlpha = 1;
  hudDraw(M, dt, t);
}
function mixBg(M, a, b, f, vy, vh) {                       // passaggio di luce: lo sfondo misto si aggiorna una striscia per fotogramma (prima quelle che vedi), non tutto ogni volta
  const A0 = M.bgs[a].c, B0 = M.bgs[b].c; let X = M.mix;
  if (!X || X.key !== a + b + M.bgKey) { if (!X) X = M.mix = { c: document.createElement('canvas') }; X.key = a + b + M.bgKey; X.c.width = A0.width; X.c.height = A0.height; X.x = X.c.getContext('2d', { alpha: false }); X.x.drawImage(A0, 0, 0); X.x.globalAlpha = f; X.x.drawImage(B0, 0, 0); X.x.globalAlpha = 1; X.i = 0; X.j = 0; X.n = 0; }
  const N = 24, h = Math.ceil(A0.height / N); X.n++;
  let i; if (X.n & 1) { const v0 = Math.max(0, Math.floor(vy / h)), v1 = Math.min(N - 1, Math.floor((vy + vh) / h)); i = v0 + (X.i++ % (v1 - v0 + 1)); } else i = X.j++ % N;
  const y = i * h, hh = Math.min(h, A0.height - y); if (hh > 0) { X.x.globalAlpha = 1; X.x.drawImage(A0, 0, y, A0.width, hh, 0, y, A0.width, hh); X.x.globalAlpha = f; X.x.drawImage(B0, 0, y, A0.width, hh, 0, y, A0.width, hh); X.x.globalAlpha = 1; }
  return X.c;
}
function drawClip(img, sx, sy, sw, sh, dx, dy, dw, dh) {     // copia solo la parte che sta dentro l'immagine (fuori resta il colore del bosco)
  const W = img.width, H = img.height; let x0 = sx, y0 = sy, x1 = sx + sw, y1 = sy + sh; if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 > W) x1 = W; if (y1 > H) y1 = H; if (x1 <= x0 || y1 <= y0) return;
  const kx = dw / sw, ky = dh / sh; g.drawImage(img, x0, y0, x1 - x0, y1 - y0, dx + (x0 - sx) * kx, dy + (y0 - sy) * ky, (x1 - x0) * kx, (y1 - y0) * ky);
}
function unitDraw(M, u, X, Y, al, t) {
  const S = M.S, me = M.me, vis = S.visibleTo(0, u); if (!vis) return;
  let x = u.px + (u.x - u.px) * al, y = u.py + (u.y - u.py) * al, z = 0;
  if (u.air) { const q = Math.min(1, u.air.t / u.air.T); z = Math.sin(Math.PI * q) * (PUP.has(u.k) ? .75 : 1.3); }
  const ux = X(x), uy = Y(y) - z * TS, hPx = u.H.h * TS;
  const ally = u.team === 0, hidden = u.inBush && u.team === 0 && u !== me, blink = u.invT > 0 && (t * 10 | 0) % 2 === 0, gone = u.vanishT > 0;
  if (u.rageT > 0) { g.fillStyle = `rgba(255,60,40,${(.22 + .1 * Math.sin(t * 12)).toFixed(3)})`; g.beginPath(); g.ellipse(ux, uy - hPx * .45, TS * .6, hPx * .6, 0, 0, TAU); g.fill(); }
  if (hidden || blink || gone) g.globalAlpha = gone ? .35 : hidden ? .6 : .5;
  const o = { t: t + u.id * .37, ph: u.ph * 1.5, walking: u.moving, arm: Math.max(armOf(u.atkT), armOf(u.supT)), id: u.id, u, now: t };
  drawHero(g, u.k, ux, uy, hPx, o, u.dirX < 0);
  if (u.stoneT > 0) { const MODE0 = MODE; MODE = 'flash'; FLASH = .7; FLASHC = '150,150,150'; const ga = g.globalAlpha; if (PUP.has(u.k)) g.globalAlpha = ga * FLASH; drawHero(g, u.k, ux, uy, hPx, o, u.dirX < 0); g.globalAlpha = ga; MODE = MODE0; FLASH = 0; }   // pietrificato da Medusa
  if (u.hitT > 0) { const MODE0 = MODE; MODE = 'flash'; FLASH = Math.min(.75, u.hitT / .12 * .75); FLASHC = '255,255,255'; const ga = g.globalAlpha; if (PUP.has(u.k)) g.globalAlpha = ga * FLASH; drawHero(g, u.k, ux, uy, hPx, o, u.dirX < 0); g.globalAlpha = ga; MODE = MODE0; FLASH = 0; }
  g.globalAlpha = 1;
  if (u.shieldT > 0) { g.strokeStyle = 'rgba(140,210,255,.85)'; g.fillStyle = 'rgba(140,210,255,.18)'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(ux, uy - hPx * .45, TS * .62, hPx * .62, 0, 0, TAU); g.fill(); g.stroke(); }
  if (u.stunT > 0 || u.rootT > 0) { g.fillStyle = u.rootT > 0 ? '#9ad06a' : '#ffd35a'; for (let i = 0; i < 3; i++) { const a = t * 5 + i * TAU / 3; g.beginPath(); g.arc(ux + Math.cos(a) * TS * .32, uy - hPx - TS * .12 + Math.sin(a) * TS * .1, Math.max(2, TS * .06), 0, TAU); g.fill(); } }
  if (u.poison) { g.fillStyle = 'rgba(120,230,80,.85)'; for (let i = 0; i < 3; i++) { const d = (t * .8 + i / 3) % 1; g.beginPath(); g.arc(ux + (i - 1) * TS * .18, uy - hPx - d * TS * .4, Math.max(2, TS * .05) * (1 - d * .5), 0, TAU); g.fill(); } }
  if (u.slowT > 0) { g.strokeStyle = 'rgba(150,240,110,.7)'; g.lineWidth = 2; g.beginPath(); g.ellipse(ux, uy, TS * .5, TS * .24, 0, 0, TAU); g.stroke(); }
}
function headDraw(M, u, X, Y, al) {
  const me = M.me, x = X(u.px + (u.x - u.px) * al), z = u.air ? Math.sin(Math.PI * Math.min(1, u.air.t / u.air.T)) * 1.3 : 0, y = Y(u.py + (u.y - u.py) * al) - (u.H.h * (PUP.has(u.k) ? 1.17 : 1) + .22 + z * (PUP.has(u.k) ? .58 : 1)) * TS;
  const w = Math.max(40, TS * 1.05), h = Math.max(6, TS * .15), f = Math.max(0, u.hp / u.maxHp);
  g.fillStyle = '#1c1a24'; g.fillRect(x - w / 2 - 2, y - 2, w + 4, h + 4);
  g.fillStyle = u === me ? '#5ad46a' : u.team ? '#ff5a4a' : '#4aa8ff'; g.fillRect(x - w / 2, y, w * f, h);
  if (u === me) { const n = u.H.ammo, sw = (w - (n - 1) * 3) / n; for (let i = 0; i < n; i++) { const fill = Math.max(0, Math.min(1, u.ammo - i)); g.fillStyle = '#3a2a1a'; g.fillRect(x - w / 2 + i * (sw + 3), y + h + 4, sw, 5); g.fillStyle = fill >= 1 ? '#ff9a2a' : '#a8682a'; g.fillRect(x - w / 2 + i * (sw + 3), y + h + 4, sw * fill, 5); } }
  // il nome (pronto in un'immagine) e le uova
  let lab = M.labels.get(u.id); if (!lab || lab.k !== TS + '|' + RES) { lab = labelOf(u === me ? 'Tu' : u.H.name, u === me ? '#ffd35a' : u.team ? '#ffb0a8' : '#bfe0ff'); lab.k = TS + '|' + RES; M.labels.set(u.id, lab); }
  g.drawImage(lab, x - lab.width / RES / 2, y - lab.height / RES - 1, lab.width / RES, lab.height / RES);
  if (u.eggs > 0) { const e = eggSpr(), ew = e.width / RES * .8, eh = e.height / RES * .8, yy = y - lab.height / RES - eh - 2; g.drawImage(e, x - ew - 2, yy, ew, eh); g.font = `${Math.round(Math.max(14, TS * .36))}px "Lilita One", sans-serif`; g.textAlign = 'left'; g.lineWidth = 3; g.strokeStyle = '#1c1a24'; g.strokeText(u.eggs, x, yy + eh * .8); g.fillStyle = '#f0d0ff'; g.fillText(u.eggs, x, yy + eh * .8); }
}
function labelOf(txt, col) {
  const fs = Math.round(Math.max(11, TS * .3)), c = document.createElement('canvas'), b = c.getContext('2d'); b.font = `${fs * RES}px "Lilita One", sans-serif`;
  const w = Math.ceil(b.measureText(txt).width + 8 * RES); c.width = w; c.height = Math.ceil(fs * 1.35 * RES); b.font = `${fs * RES}px "Lilita One", sans-serif`; b.textAlign = 'center'; b.textBaseline = 'middle';
  b.lineWidth = 3 * RES; b.strokeStyle = '#1c1a24'; b.strokeText(txt, w / 2, c.height / 2); b.fillStyle = col; b.fillText(txt, w / 2, c.height / 2); return c;
}
function shotDraw(s, X, Y, t, S) {
  const ball = (x, y, r, fill, line) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = 2; g.stroke(); } };
  if (s.kind === 'lob') {
    if (s.what === 'trap' && s.team !== 0) return;
    const x = X(s.x), y = Y(s.y) - s.z * TS, w = s.what;
    if (w === 'bomb') { ball(x, y, TS * .16, '#26222e'); ball(x + TS * .1, y - TS * .14, TS * .05 + Math.random() * 2, '#ffb34a'); }
    else if (w === 'potion') { g.save(); g.translate(x, y); g.rotate(t * 9); ball(0, TS * .05, TS * .15, '#7ee05a', '#1c1a24'); g.fillStyle = '#c8b8f0'; g.fillRect(-TS * .05, -TS * .2, TS * .1, TS * .14); g.restore(); }
    else if (w === 'cauldron') { g.fillStyle = '#2a2430'; g.beginPath(); g.ellipse(x, y, TS * .3, TS * .24, 0, 0, TAU); g.fill(); g.fillStyle = '#7ee05a'; g.beginPath(); g.ellipse(x, y - TS * .12, TS * .22, TS * .08, 0, 0, TAU); g.fill(); }
    else if (w === 'blizzard') { ball(x, y, TS * .28, 'rgba(200,235,255,.9)', '#6aa8e0'); }
    else if (w === 'fireball') { ball(x, y, TS * .4, 'rgba(255,120,40,.55)'); ball(x, y, TS * .26, '#ffb34a'); ball(x, y, TS * .13, '#fff0b0'); }
    else if (w === 'pot') { g.save(); g.translate(x, y); g.rotate(t * 7); g.fillStyle = '#3a3440'; g.beginPath(); g.ellipse(0, 0, TS * .22, TS * .17, 0, 0, TAU); g.fill(); g.fillStyle = '#9ad06a'; g.fillRect(-TS * .16, -TS * .16, TS * .32, TS * .06); g.restore(); }
    else if (w === 'apple') { ball(x, y, TS * .14, '#e0302a', '#1c1a24'); g.fillStyle = '#5ab83a'; g.fillRect(x - 1, y - TS * .22, 3, TS * .09); }
    else if (w === 'rock') { g.save(); g.translate(x, y); g.rotate(t * 5); g.fillStyle = '#8a8a90'; g.beginPath(); g.moveTo(-TS * .24, 0); g.lineTo(-TS * .1, -TS * .2); g.lineTo(TS * .18, -TS * .16); g.lineTo(TS * .25, TS * .05); g.lineTo(TS * .05, TS * .2); g.lineTo(-TS * .18, TS * .14); g.closePath(); g.fill(); g.strokeStyle = '#1c1a24'; g.lineWidth = 2; g.stroke(); g.restore(); }
    else ball(x, y, TS * .16, '#8a6a3a');
    return;
  }
  const x = X(s.x), y = Y(s.y) - TS * .55, L = Math.hypot(s.vx, s.vy) || 1, dx = s.vx / L, dy = s.vy / L, w = s.what;
  if (w === 'anchor') { const o = S.units.find(q => q.id === s.own); if (o && !o.dead) { g.strokeStyle = '#d8c8a0'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(o.x), Y(o.y) - TS * .55); g.lineTo(x, y); g.stroke(); } ball(x, y, TS * .2, '#9aa0b0', '#1c1a24'); return; }
  if (w === 'cannon') { ball(x - dx * TS * .3, y - dy * TS * .3, TS * .3, 'rgba(60,50,70,.35)'); ball(x, y, TS * .32, '#26222e', '#000'); ball(x - TS * .1, y - TS * .1, TS * .07, 'rgba(255,255,255,.4)'); return; }
  if (w === 'spindle') { g.save(); g.translate(x, y); g.rotate(t * 18); g.fillStyle = '#ffd35a'; g.fillRect(-TS * .3, -TS * .05, TS * .6, TS * .1); g.fillStyle = '#c88a2a'; g.beginPath(); g.ellipse(0, 0, TS * .12, TS * .08, 0, 0, TAU); g.fill(); g.restore(); return; }
  if (w === 'bat') { g.save(); g.translate(x, y); g.rotate(Math.atan2(dy, dx)); const f = Math.sin(t * 30) * .5 + .5; g.fillStyle = '#3a2048'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-TS * .12, -TS * (.12 + .12 * f)); g.lineTo(-TS * .05, 0); g.lineTo(-TS * .12, TS * (.12 + .12 * f)); g.closePath(); g.fill(); ball(TS * .04, 0, TS * .07, '#5a3070'); g.restore(); return; }
  const C = { bolt: ['190,120,255', '#f0d8ff', .9, .2, .13], ice: ['170,225,255', '#ffffff', .8, .16, .11], gaze: ['140,255,140', '#eaffe0', 1.3, .14, .1], wisp: ['230,230,255', '#ffffff', .9, .22, .14], shot: ['255,210,120', '#2a2430', .5, .12, .09] }[w] || ['255,210,120', '#2a2430', .5, .12, .09];
  const tail = TS * C[2], gr = g.createLinearGradient(x - dx * tail, y - dy * tail, x, y); gr.addColorStop(0, `rgba(${C[0]},0)`); gr.addColorStop(1, `rgba(${C[0]},.9)`);
  g.strokeStyle = gr; g.lineWidth = TS * C[3]; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - dx * tail, y - dy * tail); g.lineTo(x, y); g.stroke(); g.lineCap = 'butt';
  ball(x, y, TS * C[4], C[1]);
}
function fxDraw(f, X, Y) {
  const q = f.t / f.T, x = X(f.x), y = Y(f.y), a = 1 - q, tc = f.team ? '255,110,90' : '120,190,255';
  switch (f.type) {
    case 'swipe': { const sc = { flame: '255,140,40', bite: '220,40,60', whip: '200,150,90', club: '230,220,200' }[f.what] || '255,255,255'; g.fillStyle = `rgba(${sc},${((f.what === 'flame' ? .6 : .45) * a).toFixed(3)})`; g.beginPath(); g.moveTo(x, y - TS * .5); g.arc(x, y - TS * .5, f.r * TS * (.6 + .4 * q), f.a - f.arc, f.a + f.arc); g.closePath(); g.fill(); break; }
    case 'boom': { const r = f.r * TS * (.5 + .5 * q); g.fillStyle = f.what === 'potion' || f.what === 'apple' ? `rgba(130,230,90,${(.5 * a).toFixed(3)})` : f.what === 'rock' || f.what === 'pot' ? `rgba(170,150,120,${(.55 * a).toFixed(3)})` : `rgba(255,150,60,${(.55 * a).toFixed(3)})`; g.beginPath(); g.ellipse(x, y, r, r * .72, 0, 0, TAU); g.fill(); g.strokeStyle = `rgba(${tc},${a.toFixed(3)})`; g.lineWidth = 3; g.stroke(); break; }
    case 'quake': { const r = f.r * TS * q; g.strokeStyle = `rgba(160,110,60,${a.toFixed(3)})`; g.lineWidth = 6 * a + 1; g.beginPath(); g.ellipse(x, y, r, r * .72, 0, 0, TAU); g.stroke(); g.strokeStyle = `rgba(${tc},${(a * .8).toFixed(3)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, r * .8, r * .58, 0, 0, TAU); g.stroke(); break; }
    case 'aura': { const r = f.r * TS * (.4 + .6 * q); g.strokeStyle = `rgba(140,210,255,${a.toFixed(3)})`; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, r, r * .72, 0, 0, TAU); g.stroke(); g.strokeStyle = `rgba(255,211,90,${(a * .7).toFixed(3)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, r * .85, r * .6, 0, 0, TAU); g.stroke(); break; }
    case 'yank': { const r = f.r * TS * (1 - q * .8); g.strokeStyle = `rgba(230,200,160,${a.toFixed(3)})`; g.lineWidth = 2; for (let i = 0; i < 10; i++) { const aa = i / 10 * TAU; g.beginPath(); g.moveTo(x, y - TS * .6); g.lineTo(x + Math.cos(aa) * r, y + Math.sin(aa) * r * .72); g.stroke(); } break; }
    case 'stare': { g.fillStyle = `rgba(140,255,140,${(.35 * a).toFixed(3)})`; g.beginPath(); g.moveTo(x, y - TS * .6); g.arc(x, y - TS * .6, f.r * TS, f.a - f.arc, f.a + f.arc); g.closePath(); g.fill(); break; }
    case 'healring': { const r = f.r * TS * (.4 + .6 * q); g.strokeStyle = `rgba(110,255,140,${a.toFixed(3)})`; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, r, r * .72, 0, 0, TAU); g.stroke(); break; }
    case 'spark': { g.fillStyle = `rgba(255,240,180,${a.toFixed(3)})`; const r = TS * (f.big ? .35 : .2) * (.5 + q); g.beginPath(); g.arc(x, y - TS * .55, r, 0, TAU); g.fill(); break; }
    case 'puff': { g.fillStyle = `rgba(255,255,255,${(.4 * a).toFixed(3)})`; g.beginPath(); g.arc(x, y - TS * .55, TS * .15 * (1 + q), 0, TAU); g.fill(); break; }
    case 'poof': { g.fillStyle = `rgba(200,190,220,${(.6 * a).toFixed(3)})`; for (let i = 0; i < 6; i++) { const aa = i / 6 * TAU; g.beginPath(); g.arc(x + Math.cos(aa) * TS * .5 * q, y - TS * .5 + Math.sin(aa) * TS * .3 * q, TS * .22 * (1 - q * .5), 0, TAU); g.fill(); } break; }
    case 'eggpop': { g.strokeStyle = `rgba(240,200,255,${a.toFixed(3)})`; g.lineWidth = 3; g.beginPath(); g.arc(x, y - TS * .3, TS * (.2 + .4 * q), 0, TAU); g.stroke(); break; }
  }
}
// la mira: dove andrà il colpo mentre trascini
function aimDraw(M, X, Y, al) {
  const me = M.me; if (me.dead || M.S.over) return; let p = null;
  for (const q of inp.ptr.values()) if (q.role === 'aim' || q.role === 'sup') { p = q; break; }
  if (!p) return; const v = aimVec(p); if (!v) return;
  const sup = p.role === 'sup'; if (sup && me.sup < 1) return; const A0 = sup ? me.H.sup : me.H.atk, L = Math.hypot(v.x, v.y), dx = v.x / L, dy = v.y / L;
  const x0 = X(me.px + (me.x - me.px) * al), y0 = Y(me.py + (me.y - me.py) * al), col = sup ? 'rgba(255,211,90,' : 'rgba(255,255,255,';
  g.fillStyle = col + '.28)'; g.strokeStyle = col + '.75)'; g.lineWidth = 2;
  const type = A0.type;
  if (type === 'lob' || type === 'cauldron' || type === 'trap' || type === 'leap' || type === 'fireball') {
    const d = Math.max(type === 'lob' ? 1.2 : 1, v.mag * A0.range), tx = x0 + dx * d * TS, ty = y0 + dy * d * TS, r = (type === 'trap' ? A0.r * .6 : A0.r) * TS;
    g.setLineDash([6, 6]); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + tx) / 2, (y0 + ty) / 2 - d * TS * .3, tx, ty); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.ellipse(tx, ty, r, r * .72, 0, 0, TAU); g.fill(); g.stroke();
  } else if (type === 'melee' || type === 'stare' || A.SELF_SUP.has(type)) {
    const r = (type === 'ring' ? A0.range * .6 : type === 'rage' || type === 'vanish' ? 1.2 : A0.range || A0.r) * TS; g.beginPath(); if (type === 'melee' || type === 'stare') { const a = Math.atan2(dy, dx); g.moveTo(x0, y0); g.arc(x0, y0, r, a - A0.arc, a + A0.arc); g.closePath(); } else g.ellipse(x0, y0, r, r * .72, 0, 0, TAU); g.fill(); g.stroke();
  } else {
    let d = A0.range; if (!A0.ghost) for (let s = .2; s <= A0.range; s += .2) { const v2 = A.tileAt(M.S.m, Math.floor(me.x + dx * s), Math.floor(me.y + dy * s)); if (v2 === A.WALL || (type === 'charge' && v2 === A.WATER)) { d = s; break; } }
    const w = (type === 'fan' ? .9 : type === 'cannon' || type === 'charge' ? .9 : .4) * TS, nx = -dy, ny = dx, ex = x0 + dx * d * TS, ey = y0 + dy * d * TS, ww = type === 'fan' ? w * (1 + d / 4) : w;
    g.beginPath(); g.moveTo(x0 + nx * w / 2, y0 + ny * w / 2); g.lineTo(ex + nx * ww / 2, ey + ny * ww / 2); g.lineTo(ex - nx * ww / 2, ey - ny * ww / 2); g.lineTo(x0 - nx * w / 2, y0 - ny * w / 2); g.closePath(); g.fill(); g.stroke();
  }
}
// ================= comandi e punteggio disegnati sullo schermo =================
function hudDraw(M, dt, t) {
  const S = M.S, me = M.me; g.setTransform(RES, 0, 0, RES, 0, 0);
  // punteggio: uova blu · tempo · uova rosse
  const cx = VW / 2, top = SAFE.t + 8, egg = eggSpr(), ew = egg.width / RES * 1.15, eh = egg.height / RES * 1.15;
  g.fillStyle = 'rgba(20,14,36,.78)'; roundRect(cx - 150, top, 300, 46, 14); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 2; g.stroke();
  g.font = '28px "Lilita One", sans-serif'; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = '#1c1a24';
  const te = S.teamEggs, tl = Math.ceil(S.timeLeft), mm = Math.floor(tl / 60), ss = tl % 60;
  g.drawImage(egg, cx - 140, top + 23 - eh / 2, ew, eh); g.textAlign = 'left'; g.strokeText(te[0], cx - 140 + ew + 2, top + 24); g.fillStyle = '#7cc4ff'; g.fillText(te[0], cx - 140 + ew + 2, top + 24);
  g.drawImage(egg, cx + 140 - ew, top + 23 - eh / 2, ew, eh); g.textAlign = 'right'; g.strokeText(te[1], cx + 140 - ew - 2, top + 24); g.fillStyle = '#ff8a7a'; g.fillText(te[1], cx + 140 - ew - 2, top + 24);
  g.textAlign = 'center'; g.font = '22px "Lilita One", sans-serif'; const tt = mm + ':' + String(ss).padStart(2, '0'); g.strokeText(tt, cx, top + 24); g.fillStyle = tl <= 30 ? '#ffd35a' : '#f6e7c4'; g.fillText(tt, cx, top + 24);
  // il conto alla rovescia di chi tiene le uova
  if (S.hold.team >= 0 && !S.over) { const n = Math.ceil(S.hold.t), ours = S.hold.team === 0; g.font = `${Math.round(Math.min(64, VH * .12))}px "Lilita One", sans-serif`; g.lineWidth = 6; g.strokeText(n, cx, top + 92); g.fillStyle = ours ? '#7cc4ff' : '#ff8a7a'; g.fillText(n, cx, top + 92);
    g.font = '16px "Nunito", sans-serif'; g.lineWidth = 3; const msg = ours ? 'Resisti con le uova!' : 'Riprendetevi le uova!'; g.strokeText(msg, cx, top + 128); g.fillStyle = '#fff'; g.fillText(msg, cx, top + 128); }
  // messaggi
  let ty = VH * .3; g.font = '20px "Lilita One", sans-serif';
  for (let i = M.toasts.length - 1; i >= 0; i--) { const o = M.toasts[i]; o.t += dt; if (o.t > 2.2) { M.toasts.splice(i, 1); continue; } g.globalAlpha = Math.min(1, (2.2 - o.t) * 3, o.t * 8); g.lineWidth = 4; g.strokeText(o.txt, cx, ty); g.fillStyle = o.col; g.fillText(o.txt, cx, ty); ty += 28; }
  g.globalAlpha = 1;
  // pausa
  const P = HUD.pause; g.fillStyle = 'rgba(20,14,36,.75)'; g.beginPath(); g.arc(P.x, P.y, P.r, 0, TAU); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#f6e7c4'; g.fillRect(P.x - 7, P.y - 8, 5, 16); g.fillRect(P.x + 2, P.y - 8, 5, 16);
  if (save.set.fps) { g.font = '14px "Nunito", sans-serif'; g.textAlign = 'right'; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(VW - SAFE.r - 92, SAFE.t + 8, 84, 22); g.fillStyle = fpsBox.v >= 55 ? '#7dff8a' : fpsBox.v >= 40 ? '#ffd35a' : '#ff8a7a'; g.fillText(fpsBox.v + ' fps', VW - SAFE.r - 14, SAFE.t + 20); }
  if (DEMO) return;
  // joystick per muoversi
  let mv = null, am = null; for (const p of inp.ptr.values()) { if (p.role === 'move') mv = p; else if (!p.mouse) am = p; }
  const jx = mv ? mv.x0 : HUD.joyHome.x, jy = mv ? mv.y0 : HUD.joyHome.y, R = HUD.joyR;
  g.fillStyle = mv ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.07)'; g.strokeStyle = mv ? 'rgba(255,255,255,.5)' : 'rgba(255,255,255,.2)'; g.lineWidth = 2.5; g.beginPath(); g.arc(jx, jy, R, 0, TAU); g.fill(); g.stroke();
  let kx = jx, ky = jy; if (mv) { const dx = mv.x - mv.x0, dy = mv.y - mv.y0, L = Math.hypot(dx, dy), k = L > R ? R / L : 1; kx += dx * k; ky += dy * k; }
  g.fillStyle = mv ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.28)'; g.beginPath(); g.arc(kx, ky, R * .42, 0, TAU); g.fill();
  if (T3()) mirino(M);
  // tasto d'attacco: i colpi in canna come spicchi attorno
  const B = HUD.atk, aDrag = am && am.role === 'aim' ? am : null;
  const bx = aDrag ? aDrag.x0 : B.x, by = aDrag ? aDrag.y0 : B.y;
  g.fillStyle = 'rgba(255,106,42,.85)'; g.beginPath(); g.arc(bx, by, B.r * .78, 0, TAU); g.fill(); g.strokeStyle = '#1c1a24'; g.lineWidth = 3; g.stroke();
  const n = me.H.ammo, gap = .14; for (let i = 0; i < n; i++) { const a0 = -Math.PI / 2 + i * TAU / n + gap / 2, a1 = a0 + TAU / n - gap, fill = Math.max(0, Math.min(1, me.ammo - i));
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 7; g.beginPath(); g.arc(bx, by, B.r * .93, a0, a1); g.stroke(); if (fill > 0) { g.strokeStyle = fill >= 1 ? '#ffb34a' : '#c07a30'; g.lineWidth = 6; g.beginPath(); g.arc(bx, by, B.r * .93, a0, a0 + (a1 - a0) * fill); g.stroke(); } }
  if (aDrag) { const dx = aDrag.x - aDrag.x0, dy = aDrag.y - aDrag.y0, L = Math.hypot(dx, dy), k = L > R ? R / L : 1; g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(bx + dx * k, by + dy * k, B.r * .38, 0, TAU); g.fill(); }
  else { g.fillStyle = '#1c1a24'; g.font = `${Math.round(B.r * .55)}px "Lilita One", sans-serif`; g.fillText('✦', bx, by + 2); }
  // super: si riempie colpendo
  const U = HUD.sup, ready = me.sup >= 1, sDrag = am && am.role === 'sup' ? am : null;
  g.fillStyle = ready ? `rgba(255,211,90,${(.85 + .15 * Math.sin(t * 6)).toFixed(3)})` : 'rgba(60,50,80,.75)'; g.beginPath(); g.arc(U.x, U.y, U.r, 0, TAU); g.fill(); g.strokeStyle = '#1c1a24'; g.lineWidth = 3; g.stroke();
  if (!ready) { g.strokeStyle = '#ffd35a'; g.lineWidth = 5; g.beginPath(); g.arc(U.x, U.y, U.r - 4, -Math.PI / 2, -Math.PI / 2 + TAU * me.sup); g.stroke(); }
  if (sDrag) { const dx = sDrag.x - sDrag.x0, dy = sDrag.y - sDrag.y0, L = Math.hypot(dx, dy), k = L > R ? R / L : 1; g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(U.x + dx * k, U.y + dy * k, U.r * .45, 0, TAU); g.fill(); }
  else { g.fillStyle = ready ? '#1c1a24' : 'rgba(246,231,196,.6)'; g.font = `${Math.round(U.r * .5)}px "Lilita One", sans-serif`; g.fillText('SUPER', U.x, U.y + 1); }
  // abilità
  const Q = HUD.abl, can = me.abilUses > 0 && me.abilCd <= 0;
  g.fillStyle = can ? 'rgba(90,212,106,.9)' : 'rgba(60,50,80,.75)'; g.beginPath(); g.arc(Q.x, Q.y, Q.r, 0, TAU); g.fill(); g.strokeStyle = '#1c1a24'; g.lineWidth = 3; g.stroke();
  if (me.abilCd > 0 && me.abilUses > 0) { g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.moveTo(Q.x, Q.y); g.arc(Q.x, Q.y, Q.r - 2, -Math.PI / 2, -Math.PI / 2 + TAU * me.abilCd / 5); g.closePath(); g.fill(); }
  g.font = `${Math.round(Q.r * .48)}px "Lilita One", sans-serif`; g.fillStyle = can ? '#1c1a24' : 'rgba(246,231,196,.6)'; g.fillText(A.ABILITIES[me.abil].name, Q.x, Q.y - 1);
  g.font = `${Math.round(Q.r * .42)}px "Lilita One", sans-serif`; g.fillStyle = '#fff'; g.strokeStyle = '#1c1a24'; g.lineWidth = 3; g.strokeText('×' + me.abilUses, Q.x + Q.r * .75, Q.y - Q.r * .8); g.fillText('×' + me.abilUses, Q.x + Q.r * .75, Q.y - Q.r * .8);
  // sconfitto: si torna tra poco
  if (me.dead && !S.over) { g.fillStyle = 'rgba(13,10,24,.35)'; g.fillRect(0, 0, VW, VH); g.font = `${Math.round(Math.min(44, VH * .09))}px "Lilita One", sans-serif`; g.lineWidth = 5; const s = 'Torni tra ' + Math.ceil(me.respawnT); g.strokeText(s, cx, VH * .45); g.fillStyle = '#f6e7c4'; g.fillText(s, cx, VH * .45); }
  // 3, 2, 1
  if (M.count > 0) { const n2 = Math.ceil(M.count); g.font = `${Math.round(Math.min(110, VH * .22))}px "Lilita One", sans-serif`; g.lineWidth = 8; g.strokeText(n2, cx, VH * .45); g.fillStyle = '#ffd35a'; g.fillText(n2, cx, VH * .45);
    g.font = '20px "Lilita One", sans-serif'; g.lineWidth = 4; const s = 'Prendi le uova al centro e tienile!'; g.strokeText(s, cx, VH * .45 + Math.min(70, VH * .14)); g.fillStyle = '#fff'; g.fillText(s, cx, VH * .45 + Math.min(70, VH * .14)); }
  // prima partita: due suggerimenti finché non li usi
  if (M.tut && M.count <= 0 && !S.over) { g.font = '17px "Nunito", sans-serif'; g.lineWidth = 4;
    if (!M.tutMove) { const s = matchMedia('(pointer:coarse)').matches ? 'Trascina qui per muoverti' : 'W A S D per muoverti'; g.strokeText(s, HUD.joyHome.x + 40, HUD.joyHome.y - HUD.joyR - 18); g.fillStyle = '#fff'; g.fillText(s, HUD.joyHome.x + 40, HUD.joyHome.y - HUD.joyR - 18); }
    if (!M.tutAim) { const s = matchMedia('(pointer:coarse)').matches ? 'Trascina per mirare, tocca per colpire' : 'Clic per colpire, E per il super'; g.textAlign = 'right'; g.strokeText(s, B.x + B.r, B.y - B.r * 2.9); g.fillStyle = '#fff'; g.fillText(s, B.x + B.r, B.y - B.r * 2.9); g.textAlign = 'center'; } }
  g.textBaseline = 'alphabetic';
}
// ================= terza persona: telecamera, mira e tutto quello che si scrive sopra il 3D =================
const VIS = { yaw: 0, yT: 0, yP: 0, vY: 0, q: 1, sum: 0, n: 0, giu: 0, ok: 0, x: 0, y: 0, bers: null }, col = () => save.set.cam === 'dito';   // yaw 0 = si guarda verso la base avversaria
const angD = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
// il dito sposta il traguardo (VIS.yT); la telecamera ci arriva morbida e, quando stacchi, continua ancora un attimo
function giraCon(dx, ms) { const v = Math.abs(dx) / Math.max(4, ms || 16); VIS.yT += dx / VW * 4.4 * save.set.sens * (1 + Math.min(.45, v * .3)); }
function giraTick(dt) {
  let dito = null; for (const p of inp.ptr.values()) if (p.role === 'gira') dito = p; const h = Math.max(dt, .004);
  if (dito) { const v = (VIS.yT - VIS.yP) / h; VIS.vY += (v - VIS.vY) * (1 - Math.exp(-dt * 16)); if (dito.fuoco) VIS.vY *= .2; VIS.vY = Math.max(-6, Math.min(6, VIS.vY)); }
  else if (col() && Math.abs(VIS.vY) > .9) { VIS.yT += (VIS.vY - Math.sign(VIS.vY) * .9) * dt; VIS.vY *= Math.exp(-dt * 8); } else VIS.vY = 0;   // piano: si ferma dove lo lasci; veloce: scivola un attimo
  VIS.yP = VIS.yT; VIS.yaw += (VIS.yT - VIS.yaw) * (1 - Math.exp(-dt * 20));
}
function bersaglio(sup) {                                    // mira assistita: chi hai davanti e a tiro
  const M = match, S = M.S, me = M.me, P = sup ? me.H.sup : me.H.atk, R = (P.range || 3) + (P.type === 'melee' ? .7 : .4); let best = null, bs = 1e9;
  for (const u of S.units) { if (u.team === me.team || u.dead || !S.visibleTo(0, u)) continue; const dx = u.x - me.x, dy = u.y - me.y, d = Math.hypot(dx, dy); if (d > R) continue; const a = Math.abs(angD(Math.atan2(dx, -dy), VIS.yaw)); if (col() && a > .85 && d > 1.1) continue; const k = d * (1 + a * (col() ? 1.6 : .25)); if (k < bs) { bs = k; best = u; } }
  return best;
}
function tiro(sup) {
  const me = match.me, P = sup ? me.H.sup : me.H.atk, b = save.set.mira ? bersaglio(sup) : null;
  if (b) { const x = b.x + (b.vx || 0) * .12 - me.x, y = b.y + (b.vy || 0) * .12 - me.y; return { x, y, mag: Math.min(1, Math.hypot(x, y) / (P.range || 3)) }; }
  return col() ? { x: Math.sin(VIS.yaw), y: -Math.cos(VIS.yaw), mag: 1 } : { x: Math.cos(me.face), y: Math.sin(me.face), mag: 1 };
}
function fuocoTenuto() { const me = match.me; for (const p of inp.ptr.values()) if (p.role === 'gira' && p.fuoco && !inp.fire && !me.dead && !me.air && me.cdT <= 0 && me.ammo >= 1) { inp.fire = { v: tiro(false), t: performance.now() }; p.fatto = 1; match.tutAim = 1; } }
const via3 = (pts, h) => { const q = pts.map(([x, y]) => G3.proj(x, y, h)); if (q.some(a => !a)) return false; g.beginPath(); q.forEach((a, i) => i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1])); return true; };
const giroP = (x, y, r, a0 = 0, a1 = TAU, n = 30) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } return o; };
function anello(x, y, r, fill, line, lw = 3, h = .03) { if (r > .02 && via3(giroP(x, y, r), h)) { if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = lw; g.stroke(); } } }
function aim3(M, ax, ay) {                                    // la forma del colpo mentre trascini
  const me = M.me; if (me.dead || M.S.over) return; let p = null; for (const q of inp.ptr.values()) if (q.role === 'aim' || q.role === 'sup') p = q; if (!p) return; const v = aimVec(p); if (!v) return;
  const sup = p.role === 'sup'; if (sup && me.sup < 1) return; const P = sup ? me.H.sup : me.H.atk, L = Math.hypot(v.x, v.y), dx = v.x / L, dy = v.y / L, c = sup ? 'rgba(255,211,90,' : 'rgba(255,255,255,', a = Math.atan2(dy, dx), F = c + '.25)', K = c + '.85)';
  if (['lob', 'cauldron', 'trap', 'leap', 'fireball', 'blizzard'].includes(P.type)) { const d = Math.max(1, v.mag * P.range); if (via3([[ax, ay], [ax + dx * d, ay + dy * d]], .03)) { g.setLineDash([7, 7]); g.strokeStyle = K; g.lineWidth = 3; g.stroke(); g.setLineDash([]); } anello(ax + dx * d, ay + dy * d, P.r || 1, F, K); }
  else if (P.type === 'melee' || P.type === 'stare') { if (via3([[ax, ay], ...giroP(ax, ay, P.range || P.r, a - P.arc, a + P.arc, 14), [ax, ay]], .03)) { g.fillStyle = F; g.fill(); g.strokeStyle = K; g.lineWidth = 2.5; g.stroke(); } }
  else if (A.SELF_SUP.has(P.type)) anello(ax, ay, P.r || 1.5, F, K);
  else { const d = P.range || 5, w = .22, nx = -dy * w, ny = dx * w; if (via3([[ax + nx, ay + ny], [ax + dx * d + nx, ay + dy * d + ny], [ax + dx * d - nx, ay + dy * d - ny], [ax - nx, ay - ny], [ax + nx, ay + ny]], .03)) { g.fillStyle = F; g.fill(); g.strokeStyle = K; g.lineWidth = 2.5; g.stroke(); } }
}
function fx3(f) {
  const q = f.t / f.T, a = 1 - q, tc = f.team ? '255,110,90' : '120,190,255', r = f.r || 1;
  switch (f.type) {
    case 'swipe': { const sc = { flame: '255,140,40', bite: '220,40,60', whip: '200,150,90', club: '230,220,200' }[f.what] || '255,255,255', w = f.arc * (1 - q * .2), s0 = f.a - w + 2 * w * Math.max(0, q * 1.7 - .7), s1 = f.a - w + 2 * w * Math.min(1, q * 2.2 + .15);   // tre graffi in aria
      g.lineCap = 'round'; for (let k = 0; k < 3; k++) if (via3(giroP(f.x, f.y, r * (.62 + k * .16), s0, s1, 12), .45 + k * .28)) { g.strokeStyle = `rgba(${sc},${(.9 * a).toFixed(3)})`; g.lineWidth = (7 - k) * a + 1; g.stroke(); } g.lineCap = 'butt'; if (via3([[f.x, f.y], ...giroP(f.x, f.y, r, f.a - f.arc, f.a + f.arc, 14), [f.x, f.y]], .04)) { g.fillStyle = `rgba(${sc},${(.16 * a).toFixed(3)})`; g.fill(); } return; }
    case 'boom': anello(f.x, f.y, r * (.5 + .5 * q), `rgba(255,170,80,${(.45 * a).toFixed(3)})`, `rgba(${tc},${a.toFixed(3)})`); return;
    case 'quake': anello(f.x, f.y, r * q, `rgba(190,150,90,${(.30 * a).toFixed(3)})`, `rgba(230,200,140,${a.toFixed(3)})`, 7 * a + 1); anello(f.x, f.y, r * q * .75, null, `rgba(${tc},${(a * .9).toFixed(3)})`, 3); return;
    case 'aura': case 'healring': anello(f.x, f.y, r * (.4 + .6 * q), null, f.type === 'aura' ? `rgba(140,210,255,${a.toFixed(3)})` : `rgba(110,255,140,${a.toFixed(3)})`, 4); return;
    case 'yank': anello(f.x, f.y, r * (1 - q * .8), null, `rgba(230,200,160,${a.toFixed(3)})`, 3); return;
    case 'stare': if (via3([[f.x, f.y], ...giroP(f.x, f.y, r, f.a - f.arc, f.a + f.arc, 14)], .5)) { g.fillStyle = `rgba(140,255,140,${(.35 * a).toFixed(3)})`; g.fill(); } return;
  }
  con3(f.x, f.y, 0, () => 0, (X, Y) => fxDraw(f, X, Y));
}
function con3(x, y, h, su, fn, lo = 6, hi = 400) { const q = G3.proj(x, y, h); if (!q || q[0] < -200 || q[0] > VW + 200) return; const T0 = TS; TS = Math.max(lo, Math.min(hi, q[2])); try { const k = su(TS); fn(() => q[0], () => q[1] + k); } finally { TS = T0; } }
function mirino(M) {
  const me = M.me; if (me.dead || M.S.over || M.count > 0) return; const b = save.set.mira ? bersaglio(false) : null;
  if (b) { const x = b.px + (b.x - b.px) * M.al3, y = b.py + (b.y - b.py) * M.al3, q = G3.proj(x, y, .75); if (q) { const r = Math.max(16, Math.min(70, q[2] * .62)); g.strokeStyle = 'rgba(20,14,36,.7)'; for (const w of [6, 3]) { g.lineWidth = w; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(q[0], q[1], r, i * TAU / 4 + .45, i * TAU / 4 + 1.12); g.stroke(); } g.strokeStyle = '#ff5a4a'; } } }
  else if (col()) { const f = Math.min(6, (me.H.atk.range || 3) + 1.5), q = G3.proj(VIS.x + Math.sin(VIS.yaw) * f, VIS.y - Math.cos(VIS.yaw) * f, .8); if (q) { g.lineWidth = 5; g.strokeStyle = 'rgba(20,14,36,.6)'; for (let k = 0; k < 2; k++) { g.beginPath(); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(q[0] + a * 5, q[1] + c * 5); g.lineTo(q[0] + a * 13, q[1] + c * 13); } g.stroke(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; } } }
}
function render3(M, dt, al, now) {
  const S = M.S, me = M.me, t = now / 1000; M.al3 = al; M.bgJobs.length = 0;
  // qualità dal vivo: se per quasi un secondo va piano si scende di un gradino, subito
  const qs = save.set.q; if (qs !== 'auto') VIS.q = qs === 'alta' ? 0 : qs === 'media' ? 2 : 3; else if (dt < .1) { VIS.sum += dt; VIS.n++; if (VIS.n >= 45) { const m = VIS.sum / VIS.n * 1000; if (m > 21.5 && VIS.q < 3) { VIS.q++; VIS.giu = 1; VIS.ok = 0; } else if (m < 17.3 && !VIS.giu && VIS.q > 0 && ++VIS.ok >= 8) { VIS.q--; VIS.ok = 0; } VIS.sum = VIS.n = 0; } }
  const px = me.dead ? S.m.spawns[0][me.slot][0] : me.px + (me.x - me.px) * al, py = me.dead ? S.m.spawns[0][me.slot][1] : me.py + (me.y - me.py) * al;
  if (M.cam3 !== 1) { VIS.x = px; VIS.y = py; M.cam3 = 1; } if (me.dead) { VIS.yT += angD(0, VIS.yT) * (1 - Math.exp(-dt * 4)); VIS.vY = 0; VIS.yP = VIS.yT; }
  const k = 1 - Math.exp(-dt * (me.air ? 7 : 12)), ox = VIS.x, oy = VIS.y; VIS.x += (px - VIS.x) * k; VIS.y += (py - VIS.y) * k; M.cam.x = VIS.x; M.cam.y = VIS.y;
  if ((!col() || DEMO) && me.moving && !me.air && !M.paused) { const d = angD(Math.atan2(me.x - me.px, -(me.y - me.py)), VIS.yaw); if (Math.hypot(me.x - me.px, me.y - me.py) > .004) VIS.yT += Math.sin(d) * 1.9 * save.set.sens * dt * (Math.abs(d) > 2.5 ? .3 : 1); }   // gira da sola: segue la strada che fai
  giraTick(dt);
  const sh = M.shake > 0 ? M.shake * .25 : 0; M.shake = Math.max(0, M.shake - dt); const rs = Math.min(DPR, G3.scala(VIS.q));
  G3.camera({ x: VIS.x + (sh ? (Math.random() - .5) * sh : 0), y: VIS.y + (sh ? (Math.random() - .5) * sh : 0), yaw: VIS.yaw, alt: +save.set.alt, dist: +save.set.dist }, VW, VH);
  G3.disegna(S, A, rngOf, al, t, dt, lightAt(S.t), u => S.visibleTo(0, u), { u: me, x: px, y: py }, VIS.q, Math.round(VW * rs), Math.round(VH * rs));
  // quello che si scrive sopra
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(RES, 0, 0, RES, 0, 0); g.globalAlpha = 1;
  const nx = S.m.mine.x, ny = S.m.mine.y; if (!S.over && via3(giroP(nx, ny, 1.25, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - Math.max(0, S.eggT) / A.RULES.eggEvery), 32), .05)) { g.strokeStyle = 'rgba(255,211,90,.9)'; g.lineWidth = 3; g.stroke(); }
  for (const a of S.areas) { const f = Math.min(1, (a.T - a.t) * 2); anello(a.x, a.y, a.r, a.type === 'blizzard' ? `rgba(190,230,255,${.32 * f})` : `rgba(110,220,90,${.28 * f})`, a.team ? `rgba(255,90,74,${.8 * f})` : `rgba(74,168,255,${.8 * f})`); }
  for (const s of S.shots) if (s.kind === 'lob') anello(s.tx, s.ty, s.r || .4, null, s.team ? 'rgba(255,90,74,.7)' : 'rgba(255,255,255,.6)', 2);
  aim3(M, px, py);
  for (const s of S.shots) { if (s.kind === 'lob') con3(s.x, s.y, s.z, T => s.z * T, (X, Y) => shotDraw(s, X, Y, t, S)); else { const a = G3.proj(s.x, s.y, .6), b = G3.proj(s.x + s.vx * .03, s.y + s.vy * .03, .6); if (a && b) { const o = Object.create(s); o.vx = b[0] - a[0]; o.vy = b[1] - a[1]; con3(s.x, s.y, .6, T => .55 * T, (X, Y) => shotDraw(o, X, Y, t, S)); } } }
  for (const f of S.fx) fx3(f); for (let i = M.fx.length - 1; i >= 0; i--) { const f = M.fx[i]; f.t += dt; if (f.t >= f.T) M.fx.splice(i, 1); else fx3(f); }
  for (const u of S.units) if (!u.dead && u !== me && S.visibleTo(0, u)) { const z = u.air ? Math.sin(Math.PI * Math.min(1, u.air.t / u.air.T)) : 0; con3(u.px + (u.x - u.px) * al, u.py + (u.y - u.py) * al, 1.72 + z * 1.15, T => (u.H.h * (PUP.has(u.k) ? 1.17 : 1) + .22 + z * (PUP.has(u.k) ? .58 : 1)) * T, (X, Y) => headDraw(M, u, X, Y, al), 22, 40); }
  g.textAlign = 'center'; g.strokeStyle = '#1c1a24'; for (let i = M.nums.length - 1; i >= 0; i--) { const n = M.nums[i]; n.t += dt; if (n.t > .8) { M.nums.splice(i, 1); continue; } const q = G3.proj(n.x, n.y + 1.5, 1.55 + n.t * .8); if (!q) continue; g.font = `${Math.round(Math.max(16, Math.min(34, q[2] * .34)))}px "Lilita One", sans-serif`; g.lineWidth = 4; g.globalAlpha = Math.min(1, (.8 - n.t) * 4); g.strokeText(n.v, q[0], q[1]); g.fillStyle = n.c; g.fillText(n.v, q[0], q[1]); } g.globalAlpha = 1;
  // la tua vita, in basso al centro: sopra la testa coprirebbe la vista
  if (!me.dead && !DEMO) { const w = Math.min(220, VW * .26), x = VW / 2 - w / 2, y = VH - SAFE.b - 30, f = Math.max(0, me.hp / me.maxHp); g.fillStyle = '#1c1a24'; roundRect(x - 3, y - 3, w + 6, 20, 8); g.fill(); g.fillStyle = f > .35 ? '#5ad46a' : '#ff5a4a'; if (f > .02) { roundRect(x, y, w * f, 14, Math.min(6, w * f / 2)); g.fill(); } g.font = '13px "Lilita One", sans-serif'; g.lineWidth = 3; g.strokeStyle = '#1c1a24'; g.textBaseline = 'middle'; const s = Math.ceil(me.hp) + (me.eggs ? '   ·   uova ' + me.eggs : ''); g.strokeText(s, VW / 2, y + 7.5); g.fillStyle = '#fff'; g.fillText(s, VW / 2, y + 7.5); g.textBaseline = 'alphabetic'; }
  hudDraw(M, dt, t);
}

function roundRect(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

// ================= partenza =================
if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));   // per giocare anche senza connessione
// i pupazzi sono arrivati: si rifanno la scena del menu e lo sfondo
PUP.ready.then(() => { TILE.clear(); SPRITE.clear(); if (match) match.bgKey = ''; HOME.figs = {}; if (!HOME.tre) HOME.key = ''; });
window.__DWA = { DBG, VIS, H3, start: o => startMatch(o || {}), get match() { return match; }, home: HOME, save, fps: () => fpsBox.v, inp, HUD };
resize();
const ready = Promise.all([document.fonts ? document.fonts.load('20px "Lilita One"').catch(() => {}) : 0, document.fonts ? document.fonts.load('700 16px "Nunito"').catch(() => {}) : 0]);
Promise.race([ready, new Promise(r => setTimeout(r, 2500))]).then(() => {
  requestAnimationFrame(frame);
  if (DEMO) { $('cover').remove(); startMatch({ seed: +QS.get('seed') || 7, teams: QS.get('teams') ? JSON.parse(QS.get('teams')) : undefined }); return; }
  const via = () => requestAnimationFrame(() => { HOME.tre = !!(TRE && G3.on); document.body.classList.toggle('home3', HOME.tre); homeBuild(); goHome(); const c = $('cover'); c.style.opacity = '0'; setTimeout(() => c.remove(), 400); });
  if (TRE) Promise.race([G3.pronto, new Promise(r => setTimeout(r, 7000))]).then(via); else via();   // la scena del menu si prepara sotto la copertina
});
})();
