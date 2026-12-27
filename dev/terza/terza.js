// ================= terza persona: telecamera, mira e tutto quello che si scrive sopra il 3D =================
const VIS = { yaw: 0, q: 1, sum: 0, n: 0, giu: 0, ok: 0, x: 0, y: 0, bers: null }, col = () => save.set.cam === 'dito';   // yaw 0 = si guarda verso la base avversaria
const angD = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
function giraCon(dx) { VIS.yaw = (VIS.yaw + dx / VW * 4.2 * save.set.sens) % TAU; }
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
  if (M.cam3 !== 1) { VIS.x = px; VIS.y = py; M.cam3 = 1; } if (me.dead) { VIS.yaw += angD(0, VIS.yaw) * (1 - Math.exp(-dt * 4)); }
  const k = 1 - Math.exp(-dt * (me.air ? 9 : 18)), ox = VIS.x, oy = VIS.y; VIS.x += (px - VIS.x) * k; VIS.y += (py - VIS.y) * k; M.cam.x = VIS.x; M.cam.y = VIS.y;
  if ((!col() || DEMO) && me.moving && !me.air && !M.paused) { const d = angD(Math.atan2(me.x - me.px, -(me.y - me.py)), VIS.yaw); if (Math.hypot(me.x - me.px, me.y - me.py) > .004) VIS.yaw += Math.sin(d) * 1.9 * save.set.sens * dt * (Math.abs(d) > 2.5 ? .3 : 1); }   // gira da sola: segue la strada che fai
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
