/* Dragon Arena — il motore della partita (niente disegni qui: gira uguale nel telefono e nei test).
   Coordinate in quadretti: x da sinistra a destra, y dall'alto in basso. Squadra 0 (la tua) parte in basso, squadra 1 in alto. */
(function (root) {
'use strict';
const DT = 1 / 60, TAU = Math.PI * 2;
const FLOOR = 0, WALL = 1, BUSH = 2, WATER = 3;

// ---------- le arene: metà mappa (righe 0..15), l'altra metà è la stessa girata ----------
const MAPS = {
  bosco: { name: 'Bosco di Cappuccetto', half: [
    'bbbb.....#.....bbbb',
    'bbb.............bbb',
    'bb...............bb',
    '......##...##......',
    '..ww...........ww..',
    '..ww....bbb....ww..',
    '##......bbb......##',
    '...bb.........bb...',
    '...bb...###...bb...',
    '...................',
    'bb.....#...#.....bb',
    'bbb..##.....##..bbb',
    'bb....b.....b....bb',
    '......b.....b......',
    '...#...........#...',
    'bb...#.......#...bb'] }
};
function buildMap(id) {
  const M = MAPS[id], half = M.half, W = half[0].length, H = half.length * 2 - 1, t = new Uint8Array(W * H);
  const code = ch => ch === '#' ? WALL : ch === 'b' ? BUSH : ch === 'w' ? WATER : FLOOR;
  for (let r = 0; r < half.length; r++) { if (half[r].length !== W) throw new Error('riga ' + r + ' lunga ' + half[r].length);
    for (let c = 0; c < W; c++) { const v = code(half[r][c]); t[r * W + c] = v; t[(H - 1 - r) * W + (W - 1 - c)] = v; } }   // girata di mezzo giro: le due metà sono uguali per tutte e due le squadre
  return { id, name: M.name, W, H, t, mine: { x: W / 2, y: H / 2 },
    spawns: [[[W / 2 - 2, H - 1.5], [W / 2, H - 1.4], [W / 2 + 2, H - 1.5]], [[W / 2 + 2, 1.5], [W / 2, 1.4], [W / 2 - 2, 1.5]]],
    home: [{ x: W / 2, y: H - 3 }, { x: W / 2, y: 3 }] };
}
const tileAt = (m, c, r) => (c < 0 || r < 0 || c >= m.W || r >= m.H) ? WALL : m.t[r * m.W + c];
const blocksMove = v => v === WALL || v === WATER;
const blocksShot = v => v === WALL;

// ---------- i cattivi ----------
// hp: vita · spd: quadretti al secondo · ammo/reload: colpi in canna e tempo per ricaricarne uno · cd: pausa minima tra due colpi
// atk: l'attacco · sup: il super (costo = danni da fare per caricarlo) · h: altezza disegnata in quadretti · rar: rarità (solo il colore della carta: non cambia la forza)
// mine: quanta voglia ha il bot di andare a prendere le uova
const HEROES = {
  lupo:    { name: 'Lupo', role: 'Assaltatore', rar: 'comune', hp: 6400, spd: 2.85, ammo: 3, reload: .95, cd: .4, h: 1.25, mine: 1,
             atk: { type: 'melee', range: 2.2, arc: .8, dmg: 1110, what: 'claw' },
             sup: { type: 'leap', range: 5.5, r: 1.7, dmg: 1300, time: .45, cost: 4000 },
             txt: ['Graffi a corta distanza', 'Balzo sul nemico'] },
  uncino:  { name: 'Uncino', role: 'Tiratore', rar: 'comune', hp: 4150, spd: 2.4, ammo: 3, reload: 1.3, cd: .4, h: 1.35, mine: 2,
             atk: { type: 'fan', range: 8, n: 3, spread: .21, speed: 13, dmg: 430, r: .2, what: 'shot' },
             sup: { type: 'anchor', range: 8.5, speed: 16, dmg: 900, r: .3, stun: .4, cost: 3000 },
             txt: ['Pistola a ventaglio', 'Ancora che tira a sé'] },
  goblin:  { name: 'Goblin', role: 'Disturbatore', rar: 'comune', hp: 3300, spd: 2.65, ammo: 3, reload: 1.45, cd: .4, h: 1.0, mine: 5,
             atk: { type: 'lob', range: 6.5, r: .9, dmg: 480, time: .6, n: 2, spread: .55, what: 'bomb' },
             sup: { type: 'trap', range: 6, r: 1.6, dmg: 1400, root: 1.2, time: .5, arm: .4, life: 25, max: 2, cost: 3600 },
             txt: ['Bombette a coppia', 'Trappola nascosta'] },
  orco:    { name: 'Orco', role: 'Carro armato', rar: 'comune', hp: 6650, spd: 2.35, ammo: 3, reload: 1.25, cd: .5, h: 1.5, mine: 0,
             atk: { type: 'melee', range: 2.0, arc: .85, dmg: 1410, what: 'club' },
             sup: { type: 'rage', dur: 5, spd: 1.35, mult: 1.4, heal: 1200, cost: 4600 },
             txt: ['Clava', 'Furia: più veloce e più forte per 5 secondi'] },
  babajaga: { name: 'Baba Jaga', role: 'Lanciatrice', rar: 'comune', hp: 5600, spd: 2.2, ammo: 3, reload: 1.6, cd: .5, h: 1.6, mine: 2,
             atk: { type: 'lob', range: 7, r: 1.25, dmg: 980, time: .85, n: 1, what: 'pot' },
             sup: { type: 'leap', range: 6.5, r: 2.3, dmg: 1500, time: .75, cost: 4800 },
             txt: ['Pentolone lanciato', 'Casa che salta e schiaccia'] },
  tremotino: { name: 'Tremotino', role: 'Disturbatore', rar: 'comune', hp: 3200, spd: 2.95, ammo: 3, reload: 1.25, cd: .4, h: 1.0, mine: 5,
             atk: { type: 'boom', range: 6.5, speed: 13, dmg: 620, r: .25, what: 'spindle' },
             sup: { type: 'quake', r: 2.6, dmg: 1000, push: 1.3, stun: 1.0, cost: 3800 },
             txt: ['Fuso d\'oro che torna indietro', 'Pestata che stordisce'] },
  strega:  { name: 'Strega', role: 'Tiratrice', rar: 'raro', hp: 3300, spd: 2.35, ammo: 3, reload: 1.85, cd: .45, h: 1.3, mine: 3,
             atk: { type: 'lob', range: 7, r: 1.0, dmg: 890, time: .7, n: 1, what: 'potion' },
             sup: { type: 'cauldron', range: 7, r: 2.1, dps: 520, dur: 4, slow: .45, time: .6, cost: 5000 },
             txt: ['Pozione che scoppia', 'Calderone che rallenta'] },
  gigante: { name: 'Gigante', role: 'Carro armato', rar: 'raro', hp: 8450, spd: 2.25, ammo: 3, reload: 1.35, cd: .55, h: 1.75, mine: 0,
             atk: { type: 'melee', range: 1.95, arc: .85, dmg: 1750, what: 'punch' },
             sup: { type: 'quake', r: 3.2, dmg: 1400, push: 2.2, stun: .6, cost: 5200 },
             txt: ['Pugno lento e forte', 'Terremoto attorno a sé'] },
  barbablu: { name: 'Barbablù', role: 'Tiratore', rar: 'raro', hp: 4550, spd: 2.45, ammo: 3, reload: 1.3, cd: .45, h: 1.45, mine: 2,
             atk: { type: 'fan', range: 5.2, n: 5, spread: .14, speed: 14, dmg: 360, r: .2, what: 'shot' },
             sup: { type: 'cannon', range: 9, speed: 13, dmg: 2000, r: .45, push: 1.6, cost: 4400 },
             txt: ['Fucilata a 5 colpi', 'Cannonata che passa attraverso tutti'] },
  ciclope: { name: 'Ciclope', role: 'Carro armato', rar: 'raro', hp: 6600, spd: 2.15, ammo: 3, reload: 1.8, cd: .55, h: 1.7, mine: 0,
             atk: { type: 'lob', range: 7.5, r: 1.05, dmg: 1350, time: .9, n: 1, what: 'rock' },
             sup: { type: 'charge', range: 6.5, speed: 11, dmg: 1300, push: 1.8, stun: .5, cost: 4600 },
             txt: ['Masso lanciato', 'Carica che travolge'] },
  fantasma: { name: 'Fantasma', role: 'Assassino', rar: 'raro', hp: 4200, spd: 2.7, ammo: 3, reload: 1.1, cd: .4, h: 1.2, mine: 2,
             atk: { type: 'bolt', range: 6, speed: 12, dmg: 1020, r: .25, ghost: 1, what: 'wisp' },
             sup: { type: 'vanish', dur: 4, spd: 1.3, cost: 3600 },
             txt: ['Colpo che passa i muri', 'Sparizione: invisibile e più veloce'] },
  morgana: { name: 'Fata Morgana', role: 'Supporto', rar: 'epico', hp: 4050, spd: 2.4, ammo: 3, reload: 1.45, cd: .45, h: 1.3, mine: 4,
             atk: { type: 'bolt', range: 9.5, speed: 15, dmg: 1260, r: .22, what: 'bolt' },
             sup: { type: 'heal', r: 3.8, heal: 2600, cost: 4200 },
             txt: ['Raggio magico', 'Cura agli alleati vicini'] },
  mangiafuoco: { name: 'Mangiafuoco', role: 'Controllo', rar: 'epico', hp: 5100, spd: 2.3, ammo: 3, reload: 1.3, cd: .5, h: 1.55, mine: 1,
             atk: { type: 'melee', range: 3.1, arc: .28, dmg: 1070, what: 'whip' },
             sup: { type: 'yank', r: 4.2, dmg: 700, stun: .5, cost: 4800 },
             txt: ['Frusta lunga', 'Fili dei burattini: tira a sé i nemici'] },
  dracula: { name: 'Dracula', role: 'Assaltatore', rar: 'epico', hp: 5750, spd: 2.75, ammo: 3, reload: 1.0, cd: .4, h: 1.35, mine: 1,
             atk: { type: 'melee', range: 1.9, arc: .7, dmg: 1260, life: .55, what: 'bite' },
             sup: { type: 'ring', n: 10, range: 5.5, speed: 12, dmg: 520, r: .25, life: .5, cost: 4200 },
             txt: ['Morso che ridà vita', 'Pipistrelli tutto attorno'] },
  reginacattiva: { name: 'Regina Cattiva', role: 'Supporto', rar: 'epico', hp: 3100, spd: 2.4, ammo: 3, reload: 1.5, cd: .45, h: 1.35, mine: 4,
             atk: { type: 'lob', range: 7, r: .9, dmg: 500, time: .65, n: 1, poison: { dps: 220, t: 3 }, what: 'apple' },
             sup: { type: 'aura', r: 4, shield: 3.5, heal: 900, cost: 4000 },
             txt: ['Mela avvelenata', 'Specchio magico: scudo e cura agli alleati'] },
  reginanevi: { name: 'Regina delle Nevi', role: 'Tiratrice', rar: 'leggendario', hp: 2600, spd: 2.4, ammo: 3, reload: 1.4, cd: .45, h: 1.35, mine: 3,
             atk: { type: 'bolt', range: 8.5, speed: 14, dmg: 910, r: .22, slow: .25, slowT: .8, what: 'ice' },
             sup: { type: 'cauldron', what: 'blizzard', range: 7, r: 2.6, dps: 380, dur: 5, slow: .6, time: .6, cost: 4800 },
             txt: ['Ghiacciolo che rallenta', 'Bufera che gela'] },
  dragonero: { name: 'Drago Nero', role: 'Assaltatore', rar: 'leggendario', hp: 5450, spd: 2.6, ammo: 3, reload: 1.0, cd: .35, h: 1.2, mine: 1, voice: 'grifone',
             atk: { type: 'melee', range: 3.3, arc: .42, dmg: 830, what: 'flame' },
             sup: { type: 'fireball', range: 7.5, r: 2.0, dmg: 1900, time: .75, cost: 4400 },
             txt: ['Fiammata a cono', 'Palla di fuoco'] },
  medusa:  { name: 'Medusa', role: 'Cecchina', rar: 'leggendario', hp: 2800, spd: 2.35, ammo: 3, reload: 1.9, cd: .5, h: 1.3, mine: 3,
             atk: { type: 'bolt', range: 10.5, speed: 18, dmg: 1260, r: .2, pierce: 1, what: 'gaze' },
             sup: { type: 'stare', range: 6.5, arc: .5, dmg: 700, stun: 1.2, cost: 4800 },
             txt: ['Sguardo che trapassa', 'Pietrifica chi ha davanti'] }
};
const RARITY = { comune: { name: 'Comune', col: '#a8b4c0' }, raro: { name: 'Raro', col: '#4aa8ff' }, epico: { name: 'Epico', col: '#b07be0' }, leggendario: { name: 'Leggendario', col: '#ffd35a' } };
const SELF_SUP = new Set(['heal', 'quake', 'rage', 'aura', 'vanish', 'yank', 'ring']);   // super che partono da sé, senza mira
const HERO_IDS = Object.keys(HEROES);
const ABILITIES = { scudo: { name: 'Scudo', txt: 'Per 3 secondi prendi meno della metà dei danni' }, scatto: { name: 'Scatto', txt: 'Uno scatto veloce di 3 quadretti' }, cura: { name: 'Cura', txt: 'Recuperi subito 1600 di vita' } };
const ABIL_USES = 3, ABIL_CD = 5;
const DIFF = {                                          // come giocano i cattivi guidati dal computer
  facile:    { aim: .24, react: .65, think: .3,  sup: .4,  lead: .3, focus: .45, dodge: 1.3 },
  normale:   { aim: .095, react: .3, think: .16, sup: .85, lead: .8, focus: .45, dodge: 1 },
  difficile: { aim: .035, react: .12, think: .1, sup: 1,   lead: 1, focus: .8, dodge: .55 }
};
const RULES = { perLevel: .04,  eggEvery: 7, eggWin: 10, hold: 15, time: 180, respawn: 3, spawnShield: 1.5, regenWait: 3, regenRate: .1, supEvery: 60, reveal: .8, seeNear: 2.2, pick: .62 };

// ---------- numeri a caso ripetibili (le partite di prova si possono rifare uguali) ----------
function rngOf(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- strada più corta sui quadretti (A*) ----------
function pathFind(m, sx, sy, gx, gy) {
  const W = m.W, H = m.H, N = W * H; let c0 = Math.floor(sx), r0 = Math.floor(sy), c1 = Math.floor(gx), r1 = Math.floor(gy);
  if (blocksMove(tileAt(m, c1, r1))) { const f = nearestFree(m, gx, gy); if (!f) return null; c1 = Math.floor(f.x); r1 = Math.floor(f.y); }
  if (blocksMove(tileAt(m, c0, r0))) { const f = nearestFree(m, sx, sy); if (!f) return null; c0 = Math.floor(f.x); r0 = Math.floor(f.y); }
  const s = r0 * W + c0, goal = r1 * W + c1; if (s === goal) return [];
  const g = m._g || (m._g = new Float32Array(N)), from = m._from || (m._from = new Int32Array(N)), st = m._st || (m._st = new Uint8Array(N)), heap = m._heap || (m._heap = []);
  g.fill(1e9); st.fill(0); heap.length = 0; g[s] = 0; from[s] = -1;
  const h = i => { const dx = Math.abs(i % W - c1), dy = Math.abs((i / W | 0) - r1); return dx + dy + (1.414 - 2) * Math.min(dx, dy); };
  const push = (i, f) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m2 = k; if (l < heap.length && heap[l][0] < heap[m2][0]) m2 = l; if (r < heap.length && heap[r][0] < heap[m2][0]) m2 = r; if (m2 === k) break; [heap[m2], heap[k]] = [heap[k], heap[m2]]; k = m2; } } return top; };
  push(s, h(s));
  while (heap.length) {
    const [, i] = pop(); if (st[i] === 2) continue; st[i] = 2; if (i === goal) break;
    const c = i % W, r = i / W | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue;
      const nc = c + dx, nr = r + dy; if (blocksMove(tileAt(m, nc, nr))) continue;
      if (dx && dy && (blocksMove(tileAt(m, c + dx, r)) || blocksMove(tileAt(m, c, r + dy)))) continue;   // niente angoli tagliati contro i muri
      const j = nr * W + nc; if (st[j] === 2) continue; const ng = g[i] + (dx && dy ? 1.414 : 1);
      if (ng < g[j]) { g[j] = ng; from[j] = i; push(j, ng + h(j)); } }
  }
  if (st[goal] !== 2) return null;
  const out = []; for (let i = goal; i !== s; i = from[i]) out.push({ x: i % W + .5, y: (i / W | 0) + .5 }); out.reverse(); return out;
}
function nearestFree(m, x, y) {                        // il quadretto libero più vicino (a pari distanza vale il primo, ma con i decimali succede quasi mai)
  const c = Math.floor(x), r = Math.floor(y); let best = null, bd = 1e9;
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { if (blocksMove(tileAt(m, c + dx, r + dy))) continue; const px = c + dx + .5, py = r + dy + .5, d = (px - x) * (px - x) + (py - y) * (py - y); if (d < bd) { bd = d; best = { x: px, y: py }; } }
  return best;
}
// la linea tra due punti passa senza muri? (per i colpi dritti e per vedere)
function clearLine(m, x0, y0, x1, y1, moveToo) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), n = Math.ceil(L / .2);
  for (let i = 1; i < n; i++) { const t = i / n, v = tileAt(m, Math.floor(x0 + dx * t), Math.floor(y0 + dy * t)); if (moveToo ? blocksMove(v) : blocksShot(v)) return false; }
  return true;
}
// una linea "larga" quanto un cattivo: per decidere se andare dritto senza seguire i quadretti
function clearWide(m, x0, y0, x1, y1, r) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L * r, ny = dx / L * r;
  return clearLine(m, x0, y0, x1, y1, 1) && clearLine(m, x0 + nx, y0 + ny, x1 + nx, y1 + ny, 1) && clearLine(m, x0 - nx, y0 - ny, x1 - nx, y1 - ny, 1);
}

// ---------- la partita ----------
function createArena(o) {
  const rnd = rngOf(o.seed || 1), m = buildMap(o.map || 'bosco'), D = { 0: DIFF[o.allyDiff || 'normale'], 1: DIFF[o.diff || 'normale'] };
  const S = { m, t: 0, over: false, result: null, units: [], shots: [], areas: [], traps: [], eggs: [], fx: [], ev: [], eggT: 2.5, eggId: 0, hold: { team: -1, t: RULES.hold }, teamEggs: [0, 0], human: null, mode: 'uova', paused: false, timeLeft: RULES.time };
  let uid = 0;
  const addUnit = (team, slot, k, human, abil) => {
    const H = HEROES[k], sp = m.spawns[team][slot], lv = Math.max(1, (o.levels && o.levels[team] && o.levels[team][slot]) || 1), km = 1 + RULES.perLevel * (lv - 1);   // livello: più vita, danni e Super; velocità e gittata no
    const u = { id: ++uid, team, slot, k, H, x: sp[0], y: sp[1], px: sp[0], py: sp[1], vx: 0, vy: 0, r: .36, lv, km, hp: Math.round(H.hp * km), maxHp: Math.round(H.hp * km), ammo: H.ammo, cdT: 0, sup: 0, face: team ? Math.PI / 2 : -Math.PI / 2, dirX: team ? -1 : 1,
      abil: abil || 'cura', abilUses: ABIL_USES, abilCd: 0, eggs: 0, dead: false, respawnT: 0, invT: RULES.spawnShield, stunT: 0, rootT: 0, slowT: 0, shieldT: 0, calmT: 0, revealT: 0, inBush: false,
      hitT: 0, atkT: 9, supT: 9, ph: 0, moving: false, air: null, knock: null, pull: null, dash: null, charge: null, slowK: 0, rageT: 0, vanishT: 0, stoneT: 0, poison: null, human: !!human,
      bot: human ? null : { thinkT: rnd() * .2, path: null, pathI: 0, pathT: 0, gx: sp[0], gy: sp[1], mode: 'advance', tgt: null, seen: new Map(), strafe: rnd() < .5 ? -1 : 1, strafeT: 1 + rnd(), stuckT: 0, lx: sp[0], ly: sp[1], side: 0, sideT: 0, wantFire: 0 },
      stats: { kills: 0, deaths: 0, dmg: 0, eggs: 0, heal: 0 } };
    S.units.push(u); if (human) S.human = u; return u;
  };
  o.teams[0].forEach((k, i) => addUnit(0, i, k, i === 0 && o.human !== false, (o.abils && o.abils[0] && o.abils[0][i]) || (i === 0 && o.abil) || botAbil(k)));
  o.teams[1].forEach((k, i) => addUnit(1, i, k, false, (o.abils && o.abils[1] && o.abils[1][i]) || botAbil(k)));
  function botAbil(k) { const r = HEROES[k].role; return r === 'Carro armato' || r === 'Assaltatore' || r === 'Controllo' ? 'scatto' : r === 'Supporto' ? 'scudo' : 'cura'; }

  const emit = e => { S.ev.push(e); };
  const alive = u => !u.dead;
  const enemiesOf = u => S.units.filter(v => v.team !== u.team && !v.dead);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  // chi vede chi: nei cespugli si è invisibili, salvo chi è vicino o chi ha appena sparato o preso un colpo
  function visibleTo(team, u) {
    if (u.dead) return false; if (u.team === team || u.revealT > 0 || (!u.inBush && !(u.vanishT > 0))) return true;
    const near = u.vanishT > 0 ? 1.6 : RULES.seeNear;   // sparito (Fantasma): lo vede solo chi gli sta addosso
    for (const v of S.units) if (v.team === team && !v.dead && dist(v, u) < near) return true;
    return false;
  }
  S.visibleTo = visibleTo;

  // ---------- movimento con i muri ----------
  function moveUnit(u, dx, dy) {
    if (dx) { u.x += dx; pushOut(u); }
    if (dy) { u.y += dy; pushOut(u); }
  }
  function pushOut(u) {                               // il cerchio del cattivo esce dai muri e dall'acqua (anche dagli spigoli)
    const r = u.r, c0 = Math.floor(u.x - r), c1 = Math.floor(u.x + r), r0 = Math.floor(u.y - r), r1 = Math.floor(u.y + r);
    for (let rr = r0; rr <= r1; rr++) for (let cc = c0; cc <= c1; cc++) {
      if (!blocksMove(tileAt(m, cc, rr))) continue;
      const nx = Math.max(cc, Math.min(u.x, cc + 1)), ny = Math.max(rr, Math.min(u.y, rr + 1)), ddx = u.x - nx, ddy = u.y - ny, d = Math.hypot(ddx, ddy);
      if (d >= r) continue;
      if (d > 1e-6) { u.x += ddx / d * (r - d); u.y += ddy / d * (r - d); }
      else { const l = u.x - cc, rt = cc + 1 - u.x, t = u.y - rr, b = rr + 1 - u.y, mn = Math.min(l, rt, t, b);   // il centro è finito dentro: si esce dal lato più vicino
        if (mn === l) u.x = cc - r; else if (mn === rt) u.x = cc + 1 + r; else if (mn === t) u.y = rr - r; else u.y = rr + 1 + r; }
    }
  }
  const tileOf = u => tileAt(m, Math.floor(u.x), Math.floor(u.y));

  // ---------- danni e cure ----------
  function hurt(src, tgt, amt, kind) {
    if (tgt.dead || amt <= 0) return 0;
    if (tgt.invT > 0) return 0;
    if (src && src.rageT > 0 && kind !== 'dot') amt *= src.H.sup.mult;   // Furia dell'Orco
    if (tgt.shieldT > 0) amt *= .45;
    const base = amt; if (src) amt *= src.km;   // la Super si carica sul danno base: il livello non la fa arrivare prima
    amt = Math.round(amt); const real = Math.min(amt, tgt.hp);
    tgt.hp -= amt; tgt.hitT = .12; tgt.calmT = 0; tgt.revealT = RULES.reveal;
    if (src && src !== tgt) { src.stats.dmg += real; if (kind !== 'sup') src.sup = Math.min(1, src.sup + Math.round(base) / src.H.sup.cost); src.revealT = Math.max(src.revealT, RULES.reveal); }
    emit({ type: 'hit', x: tgt.x, y: tgt.y, amt, tgt: tgt.id, team: tgt.team, src: src ? src.id : 0, kind });
    if (tgt.hp <= 0) die(tgt, src);
    return real;
  }
  function heal(src, tgt, amt) { if (tgt.dead) return; if (src && src.km > 1) amt = Math.round(amt); const real = Math.min(amt, tgt.maxHp - tgt.hp); if (real <= 0) return; tgt.hp += real; if (src) src.stats.heal += real; emit({ type: 'heal', x: tgt.x, y: tgt.y, amt: Math.round(real), tgt: tgt.id }); }
  function die(u, killer) {
    u.dead = true; u.hp = 0; u.respawnT = RULES.respawn; u.stats.deaths++; if (killer && killer !== u) killer.stats.kills++;
    const n = u.eggs; u.eggs = 0; u.air = u.knock = u.pull = u.dash = u.charge = u.poison = null; u.rageT = u.vanishT = u.stoneT = 0;
    for (let i = 0; i < n; i++) { const a = rnd() * TAU, d = .4 + rnd() * 1.1; dropEgg(u.x, u.y, u.x + Math.cos(a) * d, u.y + Math.sin(a) * d, .45); }
    emit({ type: 'die', x: u.x, y: u.y, id: u.id, team: u.team, k: u.k, killer: killer ? killer.id : 0, eggs: n });
  }
  function respawn(u) {
    const sp = m.spawns[u.team][u.slot]; u.x = u.px = sp[0]; u.y = u.py = sp[1]; u.dead = false; u.hp = u.maxHp; u.ammo = u.H.ammo; u.invT = RULES.spawnShield; u.stunT = u.rootT = u.slowT = u.shieldT = u.rageT = u.vanishT = u.stoneT = 0; u.poison = null; u.calmT = 0;
    if (u.bot) { u.bot.path = null; u.bot.tgt = null; }
    emit({ type: 'spawn', id: u.id, x: u.x, y: u.y, team: u.team });
  }

  // ---------- uova ----------
  function dropEgg(x0, y0, x1, y1, lock) {
    let p = { x: x1, y: y1 };
    if (blocksMove(tileAt(m, Math.floor(p.x), Math.floor(p.y))) || p.x < .3 || p.y < .3 || p.x > m.W - .3 || p.y > m.H - .3) p = nearestFree(m, x1, y1) || { x: x0, y: y0 };
    S.eggs.push({ id: ++S.eggId, x: p.x, y: p.y, fx: x0, fy: y0, popT: 0, lock: lock || 0 });
  }
  function eggTick(dt) {
    S.eggT -= dt;
    if (S.eggT <= 0) { S.eggT += RULES.eggEvery; const a = rnd() * TAU, d = .9 + rnd() * 1.1; dropEgg(m.mine.x, m.mine.y, m.mine.x + Math.cos(a) * d, m.mine.y + Math.sin(a) * d * .8, .6); emit({ type: 'eggspawn', x: m.mine.x, y: m.mine.y }); }
    for (let i = S.eggs.length - 1; i >= 0; i--) {
      const e = S.eggs[i]; e.popT += dt; if (e.lock > 0) { e.lock -= dt; continue; }
      let best = null, bd = RULES.pick;
      for (const u of S.units) { if (u.dead || u.air) continue; const d = Math.hypot(u.x - e.x, u.y - e.y); if (d < bd) { bd = d; best = u; } }
      if (best) { best.eggs++; best.stats.eggs++; S.eggs.splice(i, 1); emit({ type: 'egg', x: e.x, y: e.y, id: best.id, team: best.team }); }
    }
  }
  function winTick(dt) {
    const te = S.teamEggs; te[0] = te[1] = 0; for (const u of S.units) if (!u.dead) te[u.team] += u.eggs;
    const lead = te[0] >= RULES.eggWin && te[0] > te[1] ? 0 : te[1] >= RULES.eggWin && te[1] > te[0] ? 1 : -1;
    if (lead !== S.hold.team) { S.hold.team = lead; S.hold.t = RULES.hold; if (lead >= 0) emit({ type: 'hold', team: lead }); else emit({ type: 'holdstop' }); }
    else if (lead >= 0) { S.hold.t -= dt; if (S.hold.t <= 0) return end(lead, 'uova'); }
    S.timeLeft = Math.max(0, RULES.time - S.t);
    if (S.timeLeft <= 0) return end(te[0] > te[1] ? 0 : te[1] > te[0] ? 1 : -1, 'tempo');
  }
  function end(team, why) { if (S.over) return; S.over = true; S.result = { win: team, why, t: S.t, eggs: S.teamEggs.slice() }; emit({ type: 'end', team, why }); }

  // ---------- attacchi ----------
  function aimAuto(u, range, lob) {                   // tocco veloce: il nemico visibile più vicino, con un po' di anticipo sul suo passo
    let best = null, bd = range + .4;
    for (const v of S.units) { if (v.team === u.team || v.dead || !visibleTo(u.team, v)) continue; const d = dist(u, v); if (d < bd && (lob || u.H.atk.ghost || clearLine(m, u.x, u.y, v.x, v.y))) { bd = d; best = v; } }
    if (!best) return null;
    const sp = u.H.atk.speed || (lob ? range / (u.H.atk.time || .6) : 0), t = sp ? bd / sp : 0;
    return { x: best.x + best.vx * t * .8 - u.x, y: best.y + best.vy * t * .8 - u.y, tgt: best };
  }
  function bullet(u, x, y, dx, dy, A, sup) {          // un colpo dritto: i suoi poteri (trapassa, passa i muri, torna indietro, rallenta…) viaggiano con lui
    S.shots.push({ kind: 'bullet', team: u.team, own: u.id, x, y, vx: dx * A.speed, vy: dy * A.speed, left: A.range, r: A.r, dmg: A.dmg, what: A.what || (sup ? 'bolt' : 'shot'), sup: sup ? 1 : 0,
      pierce: A.pierce || A.type === 'boom' || A.type === 'cannon' ? 1 : 0, ghost: A.ghost || 0, boom: A.type === 'boom' ? 1 : 0, slow: A.slow || 0, slowT: A.slowT || 0, push: A.push || 0, life: A.life || 0, poison: A.poison || null, hit: null });
  }
  function fire(u, ax, ay, mag) {                     // ax,ay direzione; mag 0..1 quanto lontano (per i lanci)
    if (u.dead || u.air || u.charge || u.stunT > 0 || u.cdT > 0 || u.ammo < 1) return false;
    const A = u.H.atk, L = Math.hypot(ax, ay); if (!(L > 1e-6)) return false;
    const dx = ax / L, dy = ay / L; u.ammo -= 1; u.cdT = u.H.cd; u.calmT = 0; u.atkT = 0; u.face = Math.atan2(dy, dx); if (Math.abs(dx) > .15) u.dirX = dx > 0 ? 1 : -1; u.revealT = RULES.reveal; u.vanishT = 0;   // colpire fa ricomparire
    emit({ type: 'shoot', id: u.id, k: u.k, x: u.x, y: u.y, dx, dy });
    if (A.type === 'melee') {
      let got = 0;
      for (const v of S.units) { if (v.team === u.team || v.dead) continue; const ex = v.x - u.x, ey = v.y - u.y, d = Math.hypot(ex, ey); if (d > A.range + v.r) continue;
        let da = Math.abs(Math.atan2(ey, ex) - u.face); if (da > Math.PI) da = TAU - da; if (da > A.arc + Math.atan2(v.r, Math.max(d, .01)) && d > v.r + u.r) continue;
        if (!clearLine(m, u.x, u.y, v.x, v.y)) continue; got += hurt(u, v, A.dmg, 'atk'); }
      if (A.life && got) heal(u, u, got * A.life);
      S.fx.push({ type: 'swipe', x: u.x, y: u.y, a: u.face, r: A.range, arc: A.arc, t: 0, T: A.what === 'flame' ? .3 : .22, team: u.team, k: u.k, what: A.what });
    } else if (A.type === 'lob') {
      const d = Math.max(1.2, Math.min(A.range, (mag == null ? 1 : mag) * A.range));
      for (let i = 0; i < (A.n || 1); i++) { const off = A.n > 1 ? (i - (A.n - 1) / 2) * (A.spread || .5) : 0, px = -dy * off, py = dx * off;
        S.shots.push({ kind: 'lob', team: u.team, own: u.id, sx: u.x, sy: u.y, tx: u.x + dx * d + px, ty: u.y + dy * d + py, t: 0, T: A.time * (.75 + .25 * d / A.range) + i * .06, r: A.r, dmg: A.dmg, what: A.what || 'potion', poison: A.poison || null, x: u.x, y: u.y, z: 0 }); }
    } else if (A.type === 'fan') {
      for (let i = 0; i < A.n; i++) { const a = u.face + (i - (A.n - 1) / 2) * A.spread; bullet(u, u.x + Math.cos(a) * .3, u.y + Math.sin(a) * .3, Math.cos(a), Math.sin(a), A); }
    } else bullet(u, u.x + dx * .3, u.y + dy * .3, dx, dy, A);   // bolt e boom
    return true;
  }
  function superFire(u, ax, ay, mag) {
    if (u.dead || u.air || u.charge || u.stunT > 0 || u.sup < 1) return false;
    const P = u.H.sup, L = Math.hypot(ax, ay), dx = L > 1e-6 ? ax / L : Math.cos(u.face), dy = L > 1e-6 ? ay / L : Math.sin(u.face);
    const d = P.range ? Math.max(1, Math.min(P.range, (mag == null ? 1 : mag) * P.range)) : 0;
    u.sup = 0; u.supT = 0; u.calmT = 0; u.face = Math.atan2(dy, dx); if (Math.abs(dx) > .15) u.dirX = dx > 0 ? 1 : -1;
    if (P.type !== 'vanish') { u.revealT = RULES.reveal * 1.5; u.vanishT = 0; }
    emit({ type: 'super', id: u.id, k: u.k, x: u.x, y: u.y, sup: P.type });
    const foes = r => S.units.filter(v => v.team !== u.team && !v.dead && dist(u, v) <= r + v.r);
    if (P.type === 'leap') {
      let tx = u.x + dx * d, ty = u.y + dy * d;
      if (blocksMove(tileAt(m, Math.floor(tx), Math.floor(ty))) || tx < u.r || ty < u.r || tx > m.W - u.r || ty > m.H - u.r) { let ok = false; for (let k = d; k > .5; k -= .25) { tx = u.x + dx * k; ty = u.y + dy * k; if (!blocksMove(tileAt(m, Math.floor(tx), Math.floor(ty)))) { ok = true; break; } } if (!ok) { tx = u.x; ty = u.y; } }
      u.air = { sx: u.x, sy: u.y, tx, ty, t: 0, T: P.time };
    } else if (P.type === 'quake') {
      for (const v of foes(P.r)) { const ex = v.x - u.x, ey = v.y - u.y, dd = Math.hypot(ex, ey); hurt(u, v, P.dmg, 'sup'); if (!v.dead) { const k = dd > .01 ? 1 / dd : 0; v.knock = { vx: ex * k * P.push / .25, vy: ey * k * P.push / .25, t: .25 }; v.stunT = Math.max(v.stunT, P.stun); } }
      S.fx.push({ type: 'quake', x: u.x, y: u.y, r: P.r, t: 0, T: .55, team: u.team });
    } else if (P.type === 'anchor') {
      bullet(u, u.x + dx * .3, u.y + dy * .3, dx, dy, Object.assign({ what: 'anchor' }, P), 1);
    } else if (P.type === 'cannon') {
      bullet(u, u.x + dx * .3, u.y + dy * .3, dx, dy, Object.assign({ what: 'cannon' }, P), 1);
    } else if (P.type === 'ring') {
      for (let i = 0; i < P.n; i++) { const a = u.face + i / P.n * TAU; bullet(u, u.x, u.y, Math.cos(a), Math.sin(a), Object.assign({ what: 'bat' }, P), 1); }
    } else if (P.type === 'heal') {
      for (const v of S.units) if (v.team === u.team && !v.dead && dist(u, v) <= P.r) heal(u, v, P.heal * u.km);
      S.fx.push({ type: 'healring', x: u.x, y: u.y, r: P.r, t: 0, T: .7, team: u.team });
    } else if (P.type === 'aura') {
      for (const v of S.units) if (v.team === u.team && !v.dead && dist(u, v) <= P.r) { v.shieldT = Math.max(v.shieldT, P.shield); heal(u, v, P.heal * u.km); }
      S.fx.push({ type: 'aura', x: u.x, y: u.y, r: P.r, t: 0, T: .7, team: u.team });
    } else if (P.type === 'rage') {
      u.rageT = P.dur; heal(u, u, P.heal * u.km); S.fx.push({ type: 'quake', x: u.x, y: u.y, r: 1.4, t: 0, T: .4, team: u.team });
    } else if (P.type === 'vanish') {
      u.vanishT = P.dur; u.revealT = 0; S.fx.push({ type: 'poof', x: u.x, y: u.y, t: 0, T: .5 });
    } else if (P.type === 'yank') {
      for (const v of foes(P.r)) { hurt(u, v, P.dmg, 'sup'); if (v.dead) continue; const ex = u.x - v.x, ey = u.y - v.y, dd = Math.hypot(ex, ey);
        if (dd > 1.3) v.pull = { tx: u.x - ex / dd * 1.1, ty: u.y - ey / dd * 1.1, t: Math.min(.45, (dd - 1.1) / 12) + .01 }; v.stunT = Math.max(v.stunT, P.stun + (v.pull ? v.pull.t : 0)); }
      S.fx.push({ type: 'yank', x: u.x, y: u.y, r: P.r, t: 0, T: .5, team: u.team });
    } else if (P.type === 'stare') {
      for (const v of S.units) { if (v.team === u.team || v.dead) continue; const ex = v.x - u.x, ey = v.y - u.y, dd = Math.hypot(ex, ey); if (dd > P.range + v.r) continue;
        let da = Math.abs(Math.atan2(ey, ex) - u.face); if (da > Math.PI) da = TAU - da; if (da > P.arc && dd > 1) continue; if (!clearLine(m, u.x, u.y, v.x, v.y)) continue;
        hurt(u, v, P.dmg, 'sup'); if (!v.dead) { v.stunT = Math.max(v.stunT, P.stun); v.stoneT = P.stun; } }
      S.fx.push({ type: 'stare', x: u.x, y: u.y, a: u.face, r: P.range, arc: P.arc, t: 0, T: .5, team: u.team });
    } else if (P.type === 'charge') {
      u.charge = { vx: dx * P.speed, vy: dy * P.speed, t: P.range / P.speed, hit: new Set() };
    } else if (P.type === 'cauldron' || P.type === 'trap' || P.type === 'fireball') {
      S.shots.push({ kind: 'lob', team: u.team, own: u.id, sx: u.x, sy: u.y, tx: u.x + dx * d, ty: u.y + dy * d, t: 0, T: P.time, r: P.r, dmg: P.dmg || 0, what: P.what || P.type, P, sup: 1, x: u.x, y: u.y, z: 0 });
    }
    return true;
  }
  function ability(u, mx, my) {
    if (u.dead || u.air || u.charge || u.stunT > 0 || u.abilUses <= 0 || u.abilCd > 0) return false;
    u.abilUses--; u.abilCd = ABIL_CD; emit({ type: 'abil', id: u.id, a: u.abil, x: u.x, y: u.y });
    if (u.abil === 'scudo') u.shieldT = 3;
    else if (u.abil === 'cura') heal(u, u, 1600);
    else if (u.abil === 'scatto') { let L = Math.hypot(mx || 0, my || 0), dx = mx, dy = my; if (L < .2) { dx = Math.cos(u.face); dy = Math.sin(u.face); L = 1; } u.dash = { vx: dx / L * 15, vy: dy / L * 15, t: .2 }; }
    return true;
  }
  S.fire = fire; S.superFire = superFire; S.ability = ability; S.aimAuto = aimAuto;

  // ---------- colpi in volo, aree, trappole ----------
  function hitFx(v, sh, own) {                         // quello che un colpo fa oltre al danno
    if (v.dead) return;
    if (sh.slow) { v.slowK = v.slowT > 0 ? Math.max(v.slowK, sh.slow) : sh.slow; v.slowT = Math.max(v.slowT, sh.slowT || 1); }
    if (sh.poison) v.poison = { dps: sh.poison.dps, t: sh.poison.t, tick: .5, src: sh.own };
    if (sh.push && sh.vx != null) { const L = Math.hypot(sh.vx, sh.vy) || 1; v.knock = { vx: sh.vx / L * sh.push / .25, vy: sh.vy / L * sh.push / .25, t: .25 }; v.stunT = Math.max(v.stunT, .3); }
  }
  function explode(sh, x, y) {
    const P = sh.P;
    if (sh.what === 'cauldron' || sh.what === 'blizzard') { S.areas.push({ type: sh.what, team: sh.team, own: sh.own, x, y, r: P.r, t: 0, T: P.dur, tick: 0, P }); emit({ type: 'splash', x, y, what: sh.what }); return; }
    if (sh.what === 'trap') { const mine = S.traps.filter(t => t.own === sh.own); if (mine.length >= P.max) S.traps.splice(S.traps.indexOf(mine[0]), 1);
      S.traps.push({ team: sh.team, own: sh.own, x, y, t: 0, arm: P.arm, life: P.life, P }); emit({ type: 'trapset', x, y, team: sh.team }); return; }
    const own = S.units.find(v => v.id === sh.own);
    for (const v of S.units) { if (v.team === sh.team || v.dead || v.air) continue; if (Math.hypot(v.x - x, v.y - y) <= sh.r + v.r * .6) { hurt(own, v, sh.dmg, sh.sup ? 'sup' : 'atk'); hitFx(v, sh, own); } }
    S.fx.push({ type: 'boom', x, y, r: sh.r, t: 0, T: sh.what === 'fireball' ? .5 : .35, what: sh.what, team: sh.team }); emit({ type: 'splash', x, y, what: sh.what });
  }
  function shotsTick(dt) {
    for (let i = S.shots.length - 1; i >= 0; i--) {
      const s = S.shots[i]; let gone = false;
      if (s.kind === 'lob') {
        s.t += dt; const k = Math.min(1, s.t / s.T); s.x = s.sx + (s.tx - s.sx) * k; s.y = s.sy + (s.ty - s.sy) * k; s.z = Math.sin(Math.PI * k) * (1 + .25 * Math.hypot(s.tx - s.sx, s.ty - s.sy));
        if (k >= 1) { let x = s.tx, y = s.ty; if (blocksMove(tileAt(m, Math.floor(x), Math.floor(y))) && (s.what === 'trap' || s.what === 'cauldron' || s.what === 'blizzard')) { const f = nearestFree(m, x, y); if (f) { x = f.x; y = f.y; } } explode(s, x, y); gone = true; }
      } else {
        const own = S.units.find(q => q.id === s.own);
        if (s.boom && s.back) { if (!own || own.dead) gone = true; else { const ex = own.x - s.x, ey = own.y - s.y, d = Math.hypot(ex, ey), sp = Math.hypot(s.vx, s.vy); if (d < .45) gone = true; else { s.vx = ex / d * sp; s.vy = ey / d * sp; } } }   // il fuso torna in mano
        const st = Math.hypot(s.vx, s.vy) * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.left -= st;
        const out = s.x < 0 || s.y < 0 || s.x > m.W || s.y > m.H;
        if (!gone && (out || (!s.ghost && blocksShot(tileAt(m, Math.floor(s.x), Math.floor(s.y)))))) {
          if (s.boom && !s.back && !out) { s.back = 1; s.hit = null; s.left = 99; }   // contro il muro il fuso torna indietro
          else { gone = true; S.fx.push({ type: 'spark', x: s.x - s.vx * dt * .5, y: s.y - s.vy * dt * .5, t: 0, T: .2, team: s.team }); emit({ type: 'wallhit', x: s.x, y: s.y }); }
        }
        if (!gone) {
          for (const v of S.units) { if (v.team === s.team || v.dead || v.air) continue; if (Math.hypot(v.x - s.x, v.y - s.y) > v.r + s.r) continue;
            if (s.pierce) { if (!s.hit) s.hit = new Set(); if (s.hit.has(v.id)) continue; s.hit.add(v.id); }
            const got = hurt(own, v, s.dmg, s.sup ? 'sup' : 'atk'); hitFx(v, s, own);
            if (s.life && own && !own.dead && got) heal(own, own, got * s.life);
            if (s.what === 'anchor' && !v.dead && own && !own.dead) { const ex = own.x - v.x, ey = own.y - v.y, d = Math.hypot(ex, ey); if (d > 1.3) v.pull = { tx: own.x - ex / d * 1.1, ty: own.y - ey / d * 1.1, t: Math.min(.5, (d - 1.1) / 14) + .01 }; v.stunT = Math.max(v.stunT, own.H.sup.stun + (v.pull ? v.pull.t : 0)); }
            S.fx.push({ type: 'spark', x: s.x, y: s.y, t: 0, T: .22, team: s.team, big: s.what === 'anchor' || s.what === 'cannon' });
            if (!s.pierce) { gone = true; break; } }
          if (!gone && s.left <= 0) { if (s.boom && !s.back) { s.back = 1; s.hit = null; s.left = 99; } else { gone = true; S.fx.push({ type: 'puff', x: s.x, y: s.y, t: 0, T: .18, team: s.team }); } }
        }
      }
      if (gone) S.shots.splice(i, 1);
    }
    for (let i = S.areas.length - 1; i >= 0; i--) {
      const a = S.areas[i]; a.t += dt; a.tick -= dt; const own = S.units.find(q => q.id === a.own);
      for (const v of S.units) { if (v.team === a.team || v.dead || v.air) continue; if (Math.hypot(v.x - a.x, v.y - a.y) > a.r + v.r * .5) continue; v.slowK = v.slowT > 0 ? Math.max(v.slowK, a.P.slow) : a.P.slow; v.slowT = Math.max(v.slowT, .25); if (a.tick <= 0) hurt(own, v, a.P.dps * .5, 'sup'); }
      if (a.tick <= 0) a.tick += .5;
      if (a.t >= a.T) S.areas.splice(i, 1);
    }
    for (let i = S.traps.length - 1; i >= 0; i--) {
      const tr = S.traps[i]; tr.t += dt; let boom = false;
      if (tr.t >= tr.arm) for (const v of S.units) if (v.team !== tr.team && !v.dead && !v.air && Math.hypot(v.x - tr.x, v.y - tr.y) < .85) { boom = true; break; }
      if (boom) { const P = tr.P, own = S.units.find(q => q.id === tr.own);
        for (const v of S.units) { if (v.team === tr.team || v.dead || v.air) continue; if (Math.hypot(v.x - tr.x, v.y - tr.y) <= P.r + v.r * .5) { hurt(own, v, P.dmg, 'sup'); v.rootT = Math.max(v.rootT, P.root); } }
        S.fx.push({ type: 'boom', x: tr.x, y: tr.y, r: P.r, t: 0, T: .45, what: 'trap', team: tr.team }); emit({ type: 'splash', x: tr.x, y: tr.y, what: 'trap' }); S.traps.splice(i, 1); }
      else if (tr.t > tr.life) S.traps.splice(i, 1);
    }
    for (let i = S.fx.length - 1; i >= 0; i--) { const f = S.fx[i]; f.t += dt; if (f.t >= f.T) S.fx.splice(i, 1); }
  }

  // ---------- un cattivo per un fotogramma ----------
  function unitTick(u, dt, inp) {
    u.px = u.x; u.py = u.y;
    if (u.dead) { u.respawnT -= dt; if (u.respawnT <= 0 && !S.over) respawn(u); return; }
    u.hitT = Math.max(0, u.hitT - dt); u.atkT += dt; u.supT += dt; u.invT = Math.max(0, u.invT - dt); u.stunT = Math.max(0, u.stunT - dt); u.rootT = Math.max(0, u.rootT - dt); u.slowT = Math.max(0, u.slowT - dt); u.shieldT = Math.max(0, u.shieldT - dt); u.revealT = Math.max(0, u.revealT - dt); u.abilCd = Math.max(0, u.abilCd - dt); u.cdT = Math.max(0, u.cdT - dt); u.rageT = Math.max(0, u.rageT - dt); u.vanishT = Math.max(0, u.vanishT - dt); u.stoneT = Math.max(0, u.stoneT - dt);
    if (u.poison) { const q = u.poison; q.t -= dt; q.tick -= dt; if (q.tick <= 0) { q.tick += .5; hurt(S.units.find(v => v.id === q.src), u, q.dps * .5, 'dot'); } if (q.t <= 0 || u.dead) u.poison = null; if (u.dead) return; }   // veleno della mela
    if (u.ammo < u.H.ammo) u.ammo = Math.min(u.H.ammo, u.ammo + dt / u.H.reload);
    u.calmT += dt; u.regT = Math.max(0, (u.regT || 0) - dt);
    if (u.calmT > RULES.regenWait && u.hp < u.maxHp && u.atkT > RULES.regenWait) {   // dopo 3 s senza colpire né essere colpiti la vita torna a scatti, uno al secondo, con il numero verde
      if (u.regT <= 0) { const a = Math.min(u.maxHp - u.hp, Math.round(u.maxHp * RULES.regenRate)); u.hp += a; u.regT = 1; emit({ type: 'regen', x: u.x, y: u.y, amt: Math.round(a), tgt: u.id }); }
    }
    if (u.sup < 1 && RULES.supEvery) u.sup = Math.min(1, u.sup + dt / RULES.supEvery);   // la Super sale da sola, piano: chi combatte la carica molto prima
    let mx = 0, my = 0;
    if (u.human && inp) u.act = { fire: inp.fire ? false : null, sup: inp.sup ? false : null, abil: inp.abil ? false : null };   // cosa è riuscito (il telefono riprova per un attimo quello che non è partito)
    if (u.air) { // in volo (balzo del Lupo)
      const a = u.air; a.t += dt; const k = Math.min(1, a.t / a.T); u.x = a.sx + (a.tx - a.sx) * k; u.y = a.sy + (a.ty - a.sy) * k;
      if (k >= 1) { u.air = null; pushOut(u); const P = u.H.sup; for (const v of S.units) { if (v.team === u.team || v.dead) continue; if (dist(u, v) <= P.r + v.r) hurt(u, v, P.dmg, 'sup'); } S.fx.push({ type: 'quake', x: u.x, y: u.y, r: P.r, t: 0, T: .4, team: u.team }); emit({ type: 'land', x: u.x, y: u.y }); }
    } else if (u.charge) {   // carica: avanti dritto, chi viene travolto vola via
      const c = u.charge, x0 = u.x, y0 = u.y, P = u.H.sup; c.t -= dt; moveUnit(u, c.vx * dt, c.vy * dt);
      for (const v of S.units) { if (v.team === u.team || v.dead || v.air || c.hit.has(v.id) || dist(u, v) > u.r + v.r + .35) continue; c.hit.add(v.id); hurt(u, v, P.dmg, 'sup');
        if (!v.dead) { const L = Math.hypot(c.vx, c.vy) || 1; v.knock = { vx: c.vx / L * P.push / .25, vy: c.vy / L * P.push / .25, t: .25 }; v.stunT = Math.max(v.stunT, P.stun); } }
      if (c.t <= 0 || Math.hypot(u.x - x0, u.y - y0) < Math.hypot(c.vx, c.vy) * dt * .3) { u.charge = null; S.fx.push({ type: 'quake', x: u.x, y: u.y, r: 1.2, t: 0, T: .3, team: u.team }); emit({ type: 'land', x: u.x, y: u.y }); }
    } else if (u.pull) { const p = u.pull, k = p.t > dt ? dt / p.t : 1; moveUnit(u, (p.tx - u.x) * k, (p.ty - u.y) * k); p.t -= dt; if (p.t <= 0) u.pull = null; }
    else if (u.knock) { const kn = u.knock; kn.t -= dt; moveUnit(u, kn.vx * dt, kn.vy * dt); if (kn.t <= 0) u.knock = null; }
    else if (u.dash) { const d = u.dash; d.t -= dt; moveUnit(u, d.vx * dt, d.vy * dt); if (d.t <= 0) u.dash = null; }
    else {
      if (u.bot) { const c = botTick(u, dt); mx = c.mx; my = c.my; }
      else if (inp) { mx = inp.mx || 0; my = inp.my || 0; const L = Math.hypot(mx, my); if (L > 1) { mx /= L; my /= L; }
        const R = u.act;
        if (inp.fire) { const f = inp.fire; if (f.auto) { const a = aimAuto(u, u.H.atk.range, u.H.atk.type === 'lob'); R.fire = a ? fire(u, a.x, a.y, Math.hypot(a.x, a.y) / u.H.atk.range) : fire(u, Math.cos(u.face), Math.sin(u.face), 1); } else R.fire = fire(u, f.x, f.y, f.mag); }
        if (inp.sup) { const f = inp.sup, P = u.H.sup; if (f.auto) { const a = SELF_SUP.has(P.type) ? { x: Math.cos(u.face), y: Math.sin(u.face) } : aimAuto(u, P.range || 3, P.type !== 'anchor' && P.type !== 'cannon' && P.type !== 'stare'); R.sup = a ? superFire(u, a.x, a.y, P.range ? Math.hypot(a.x, a.y) / P.range : 1) : superFire(u, Math.cos(u.face), Math.sin(u.face), 1); } else R.sup = superFire(u, f.x, f.y, f.mag); }
        if (inp.abil) R.abil = ability(u, mx, my);
      }
      if (u.stunT > 0 || u.rootT > 0) { mx = 0; my = 0; }
      const sp = u.H.spd * (u.slowT > 0 ? 1 - u.slowK : 1) * (u.rageT > 0 ? u.H.sup.spd : 1) * (u.vanishT > 0 ? u.H.sup.spd : 1);
      if (mx || my) { moveUnit(u, mx * sp * dt, my * sp * dt); if (Math.abs(mx) > .2 && u.atkT > .35) u.dirX = mx > 0 ? 1 : -1; if (u.atkT > .35 && u.supT > .35) u.face = Math.atan2(my, mx); }
    }
    u.x = Math.max(u.r, Math.min(m.W - u.r, u.x)); u.y = Math.max(u.r, Math.min(m.H - u.r, u.y));
    const mvx = (u.x - u.px) / dt, mvy = (u.y - u.py) / dt; u.vx = u.vx * .7 + mvx * .3; u.vy = u.vy * .7 + mvy * .3;
    const st = Math.hypot(u.x - u.px, u.y - u.py); u.moving = st > .004 && !u.air && !u.charge; u.ph += st * 2.6;
    u.inBush = tileOf(u) === BUSH;
  }

  // ---------- i cattivi guidati dal computer ----------
  function botTick(u, dt) {
    const B = u.bot, Dd = D[u.team]; B.thinkT -= dt; B.pathT -= dt; B.strafeT -= dt; B.sideT -= dt;
    if (B.strafeT <= 0) { B.strafe = -B.strafe; B.strafeT = (.9 + rnd() * 1.3) * Dd.dodge; }   // cambiare lato spesso = schivare meglio
    // ricordo chi vedo e da quanto (serve il tempo di reazione)
    for (const v of S.units) { if (v.team === u.team) continue; const s = B.seen.get(v.id);
      if (!v.dead && visibleTo(u.team, v)) { if (!s) B.seen.set(v.id, { t0: S.t, x: v.x, y: v.y, at: S.t }); else { if (s.t0 > S.t) s.t0 = S.t; s.x = v.x; s.y = v.y; s.at = S.t; } }
      else if (s) { if (v.dead || S.t - s.at > 3) B.seen.delete(v.id); else s.t0 = 1e9; } }   // sparito nei cespugli: quando ricompare serve di nuovo il tempo di reazione
    if (B.thinkT <= 0) { B.thinkT = Dd.think * (.8 + rnd() * .4); think(u, B); }
    // spari, super e abilità
    const T = B.tgt && !B.tgt.dead && visibleTo(u.team, B.tgt) ? B.tgt : null;
    if (T) {
      const s = B.seen.get(T.id), ready = s && S.t - s.t0 >= Dd.react, d = dist(u, T), A = u.H.atk;
      const lob = A.type === 'lob', melee = A.type === 'melee', reach = (melee ? A.range + T.r * .5 : A.range + .2);
      if (ready && d <= reach && u.ammo >= 1 && u.cdT <= 0 && (lob || A.ghost || clearLine(m, u.x, u.y, T.x, T.y))) {
        const sp = A.speed || (lob ? A.range / (A.time || .6) : 0), lt = sp ? d / sp : 0, ld = Dd.lead;
        let ax = T.x + T.vx * lt * ld - u.x, ay = T.y + T.vy * lt * ld - u.y; const err = gauss() * Dd.aim * (melee ? .5 : 1), c = Math.cos(err), sn = Math.sin(err);
        const rx = ax * c - ay * sn, ry = ax * sn + ay * c; fire(u, rx, ry, Math.hypot(rx, ry) / A.range);
      }
      if (u.sup >= 1 && ready && rnd() < Dd.sup * dt * 6) botSuper(u, T, d);
    }
    if (u.sup >= 1 && (u.H.sup.type === 'heal' || (u.H.sup.type === 'aura' && T))) { let need = u.hp / u.maxHp < .5 ? 1 : 0; for (const v of S.units) if (v.team === u.team && !v.dead && v !== u && dist(u, v) < u.H.sup.r * .9 && v.hp / v.maxHp < .55) need++; if (need) superFire(u, 0, 0, 1); }
    if (u.abilUses > 0 && u.abilCd <= 0) { const f = u.hp / u.maxHp, danger = T && dist(u, T) < (T.H.atk.range + 1);
      if (u.abil === 'cura' && f < .42) ability(u, 0, 0);
      else if (u.abil === 'scudo' && f < .6 && danger) ability(u, 0, 0);
      else if (u.abil === 'scatto' && T && u.H.atk.type === 'melee' && u.H.atk.range < 2.6 && dist(u, T) > 2.2 && dist(u, T) < 4.5 && clearWide(m, u.x, u.y, T.x, T.y, .3)) ability(u, T.x - u.x, T.y - u.y);
      else if (u.abil === 'scatto' && f < .3 && danger) ability(u, u.x - T.x, u.y - T.y); }
    // dove andare
    let gx = B.gx, gy = B.gy; const dgx = gx - u.x, dgy = gy - u.y, dg = Math.hypot(dgx, dgy);
    let mx = 0, my = 0;
    if (dg > .25) {
      if (clearWide(m, u.x, u.y, gx, gy, u.r * .95)) { mx = dgx / dg; my = dgy / dg; B.path = null; }
      else {
        if (!B.path || B.pathT <= 0 || B.pgx !== Math.floor(gx) || B.pgy !== Math.floor(gy)) { B.path = u.team ? mirrorPath(pathFind(m, m.W - u.x, m.H - u.y, m.W - gx, m.H - gy)) : pathFind(m, u.x, u.y, gx, gy); B.pathI = 0; B.pathT = .7; B.pgx = Math.floor(gx); B.pgy = Math.floor(gy); }
        if (B.path && B.path.length) {
          while (B.pathI < B.path.length - 1 && clearWide(m, u.x, u.y, B.path[B.pathI + 1].x, B.path[B.pathI + 1].y, u.r * .95)) B.pathI++;   // si salta avanti finché la via è libera: curve morbide
          const w = B.path[B.pathI], wx = w.x - u.x, wy = w.y - u.y, wd = Math.hypot(wx, wy); if (wd > .05) { mx = wx / wd; my = wy / wd; }
          if (wd < .3 && B.pathI < B.path.length - 1) B.pathI++;
        } else { mx = dgx / dg; my = dgy / dg; }
      }
      if (dg < 1) { mx *= dg; my *= dg; }
    }
    // un po' di spazio dagli alleati
    for (const v of S.units) { if (v === u || v.dead || v.team !== u.team) continue; const ex = u.x - v.x, ey = u.y - v.y, d = Math.hypot(ex, ey); if (d < .9 && d > .001) { mx += ex / d * (.9 - d) * 1.2; my += ey / d * (.9 - d) * 1.2; } }
    // bloccato? si cambia strada
    if (B.sideT > 0) { mx += B.side * -my * .9; my += B.side * mx * .9; }
    B.stuckT += dt; if (B.stuckT > .6) { const mv = Math.hypot(u.x - B.lx, u.y - B.ly); if (dg > .6 && mv < .15 && !u.stunT && !u.rootT) { B.path = null; B.pathT = 0; B.side = rnd() < .5 ? -1 : 1; B.sideT = .45; } B.stuckT = 0; B.lx = u.x; B.ly = u.y; }
    const L = Math.hypot(mx, my); if (L > 1) { mx /= L; my /= L; }
    return { mx, my };
  }
  function mirrorPath(p) {   // la squadra in alto cerca la strada sulla mappa girata: tutte e due scelgono allo stesso modo
    if (p) for (const w of p) { w.x = m.W - w.x; w.y = m.H - w.y; } return p; }
  function gauss() { let a = 0; for (let i = 0; i < 3; i++) a += rnd(); return (a - 1.5) * 2; }
  function botSuper(u, T, d) {
    const P = u.H.sup;
    if (P.type === 'leap') { if (d <= P.range && (T.hp / T.maxHp < .65 || T.eggs >= 3 || d > 2.5)) superFire(u, T.x + T.vx * .4 - u.x, T.y + T.vy * .4 - u.y, Math.min(1, d / P.range)); }
    else if (P.type === 'quake') { let n = 0; for (const v of S.units) if (v.team !== u.team && !v.dead && dist(u, v) < P.r * .85) n++; if (n) superFire(u, 0, 0, 1); }
    else if (P.type === 'anchor') { if (d <= P.range * .9 && clearLine(m, u.x, u.y, T.x, T.y)) { const lt = d / P.speed; superFire(u, T.x + T.vx * lt - u.x, T.y + T.vy * lt - u.y, 1); } }
    else if (P.type === 'cauldron' || P.type === 'fireball') { if (d <= P.range) superFire(u, T.x + T.vx * .5 - u.x, T.y + T.vy * .5 - u.y, d / P.range); }
    else if (P.type === 'cannon') { if (d <= P.range * .85 && clearLine(m, u.x, u.y, T.x, T.y)) { const lt = d / P.speed; superFire(u, T.x + T.vx * lt - u.x, T.y + T.vy * lt - u.y, 1); } }
    else if (P.type === 'stare') { if (d <= P.range * .9 && clearLine(m, u.x, u.y, T.x, T.y)) superFire(u, T.x - u.x, T.y - u.y, 1); }
    else if (P.type === 'charge') { if (d <= P.range * .9 && d > 1.2 && clearWide(m, u.x, u.y, T.x, T.y, .3)) superFire(u, T.x + T.vx * .3 - u.x, T.y + T.vy * .3 - u.y, 1); }
    else if (P.type === 'rage') { if (d < 3.5) superFire(u, 0, 0, 1); }
    else if (P.type === 'vanish') { if (d < 6.5 || u.hp / u.maxHp < .4) superFire(u, 0, 0, 1); }
    else if (P.type === 'yank' || P.type === 'ring') { const r = P.type === 'yank' ? P.r * .9 : P.range * .55; let n = 0; for (const v of S.units) if (v.team !== u.team && !v.dead && dist(u, v) < r) n++; if (n) superFire(u, 0, 0, 1); }
    else if (P.type === 'trap') { if (d <= P.range && d > 1.5) superFire(u, T.x + T.vx * .9 - u.x, T.y + T.vy * .9 - u.y, Math.min(1, d / P.range)); }
  }
  function think(u, B) {
    const te = S.teamEggs[u.team], oe = S.teamEggs[1 - u.team], home = m.home[u.team], f = u.hp / u.maxHp;
    // il bersaglio: vicino, ferito, e chi porta uova (i più bravi finiscono chi è già ferito)
    let tgt = null, best = 1e9;
    for (const v of S.units) { if (v.team === u.team || v.dead || !visibleTo(u.team, v)) continue; const d = dist(u, v); if (d > 11) continue; const sc = d * (1 - D[u.team].focus + D[u.team].focus * v.hp / v.maxHp) - Math.min(4, v.eggs) * .35; if (sc < best) { best = sc; tgt = v; } }
    if (tgt !== B.tgt) B.tgt = tgt;
    const A = u.H.atk, melee = A.type === 'melee', d = tgt ? dist(u, tgt) : 99;
    // il minatore della squadra: chi tra i bot ha più voglia di uova
    let miner = null; for (const v of S.units) if (v.team === u.team && !v.dead && v.bot && (!miner || v.H.mine > miner.H.mine)) miner = v;
    let egg = null, ed = 1e9; for (const e of S.eggs) { const dd = Math.hypot(e.x - u.x, e.y - u.y); if (dd < ed) { ed = dd; egg = e; } }
    let mode, gx, gy; const sg = u.team ? -1 : 1;   // la squadra in alto vede la mappa girata: destra e sinistra si scambiano
    if (f < .33 && tgt && d < 7 && !(melee && tgt.hp / tgt.maxHp < .3)) { mode = 'retreat'; gx = home.x + (u.slot - 1) * 2 * sg; gy = home.y; }
    else if (u.eggs >= 2 && te >= RULES.eggWin && te > oe) { mode = 'hold'; gx = home.x + (u.slot - 1) * 2.5 * sg; gy = home.y + (u.team ? 2.5 : -2.5); if (tgt && d < A.range * .9 && f > .5) { gx = (gx + tgt.x) / 2; gy = (gy + tgt.y) / 2; } }
    else if (egg && (ed < 4.5 || u === miner) && !(tgt && d < 2.2 && !melee) && (!tgt || ed < d + 1.5 || u === miner)) { mode = 'egg'; gx = egg.x; gy = egg.y; }
    else if (tgt) {
      mode = 'fight';
      const pr = melee ? (A.range > 2.6 ? A.range * .62 : .6) : A.type === 'lob' ? A.range * .78 : A.range * .72;
      let ex = u.x - tgt.x, ey = u.y - tgt.y; const L = Math.hypot(ex, ey) || 1; ex /= L; ey /= L;
      const a = B.strafe * .45, c = Math.cos(a), s = Math.sin(a), rx = ex * c - ey * s, ry = ex * s + ey * c;
      gx = tgt.x + rx * pr; gy = tgt.y + ry * pr;
      if (!melee && A.type !== 'lob' && !A.ghost && !clearLine(m, u.x, u.y, tgt.x, tgt.y)) { gx = tgt.x; gy = tgt.y; }   // dietro un muro: si gira attorno
      if (oe >= RULES.eggWin && oe > te) { gx = tgt.x; gy = tgt.y; }
    } else if (oe >= RULES.eggWin && oe > te) {   // gli altri stanno vincendo: si va a cercare chi ha le uova
      let carrier = null; for (const v of S.units) if (v.team !== u.team && !v.dead && (!carrier || v.eggs > carrier.eggs)) carrier = v;
      const s = carrier && B.seen.get(carrier.id); mode = 'hunt'; gx = s ? s.x : m.home[1 - u.team].x; gy = s ? s.y : m.home[1 - u.team].y + (u.team ? -3 : 3);
    } else {
      mode = 'advance';   // verso il centro, ognuno dalla sua parte
      const side = (u.slot - 1) * 3.2 * sg, push = te > oe + 2 ? 3.5 : 1.8;
      gx = m.mine.x + side; gy = m.mine.y + (u.team ? -push : push);
      if (egg) { gx = (gx * 2 + egg.x) / 3; gy = (gy * 2 + egg.y) / 3; }
    }
    // dove arrivare deve essere libero
    if (blocksMove(tileAt(m, Math.floor(gx), Math.floor(gy)))) { const fr = nearestFree(m, gx, gy); if (fr) { gx = fr.x; gy = fr.y; } }
    gx = Math.max(.5, Math.min(m.W - .5, gx)); gy = Math.max(.5, Math.min(m.H - .5, gy));
    B.mode = mode; B.gx = gx; B.gy = gy;
  }

  // ---------- un passo di gioco (1/60 di secondo) ----------
  S.step = function (inp) {
    if (S.over) { for (const u of S.units) { u.px = u.x; u.py = u.y; } shotsTick(DT); return; }
    S.t += DT;
    const U = S.units, n = U.length, rev = (Math.round(S.t / DT) & 1);   // un passo da una parte, uno dall'altra: nessuna squadra muove sempre per prima
    for (let i = 0; i < n; i++) { const u = U[rev ? n - 1 - i : i]; unitTick(u, DT, u.human ? inp : null); }
    shotsTick(DT); eggTick(DT); winTick(DT);
  };
  S.DT = DT;
  return S;
}

const API = { createArena, HEROES, HERO_IDS, RARITY, SELF_SUP, ABILITIES, ABIL_USES, DIFF, RULES, MAPS, buildMap, FLOOR, WALL, BUSH, WATER, tileAt, DT, pathFind, clearLine };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.ARENA = API;
})(typeof window !== 'undefined' ? window : globalThis);
