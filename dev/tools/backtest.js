// Backtest di Dragon War Arena: partite bot contro bot, tutte uguali se rifatte con lo stesso seme.
// uso: node backtest.js [partite=300] [difficoltà=normale] [sim.js]
const path = require('path');
const A = require(path.resolve(process.argv[4] || path.join(__dirname, '../src/sim.js')));
const N = +(process.argv[2] || 300), DIFF = process.argv[3] || 'normale';
const ids = A.HERO_IDS, rnd = (() => { let s = 12345; return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; })();

// 1) la mappa: ogni quadretto libero si raggiunge dalle due basi?
const m = A.buildMap('bosco'); let free = 0, reach = 0; const seen = new Uint8Array(m.W * m.H), q = [];
const sc = Math.floor(m.spawns[0][1][0]), sr = Math.floor(m.spawns[0][1][1]); q.push(sr * m.W + sc); seen[sr * m.W + sc] = 1;
while (q.length) { const i = q.pop(), c = i % m.W, r = i / m.W | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nc = c + dx, nr = r + dy, v = A.tileAt(m, nc, nr); if (v === A.WALL || v === A.WATER) continue; const j = nr * m.W + nc; if (!seen[j]) { seen[j] = 1; q.push(j); } } }
for (let i = 0; i < m.W * m.H; i++) if (m.t[i] !== A.WALL && m.t[i] !== A.WATER) { free++; if (seen[i]) reach++; }
console.log(`mappa ${m.W}x${m.H}: quadretti liberi ${free}, raggiungibili ${reach}${free === reach ? ' ✓' : ' ✗ CI SONO ZONE CHIUSE'}`);

// 2) le partite
const H = {}; for (const k of ids) H[k] = { games: 0, wins: 0, kills: 0, deaths: 0, dmg: 0, eggs: 0, heal: 0 };
const res = { 0: 0, 1: 0, '-1': 0 }, why = {}, dur = [], errs = []; let stuck = 0, stuckList = [], steps = 0; const t0 = Date.now();
for (let g = 0; g < N; g++) {
  const pick = () => { const a = ids.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, 3); };
  const teams = [pick(), pick()], S = A.createArena({ seed: (+process.argv[5] || 1000) + g, teams, human: false, diff: DIFF, allyDiff: DIFF });
  const last = new Map(); let n = 0;
  while (!S.over && n < 60 * 400) {
    S.step(null); n++; S.ev.length = 0;
    if (n % 60 === 0) for (const u of S.units) {
      if (!isFinite(u.x) || !isFinite(u.y) || !isFinite(u.hp)) { errs.push(`partita ${g}: ${u.k} posizione o vita non valida`); S.over = true; break; }
      const l = last.get(u.id);
      if (!u.dead && l && Math.hypot(u.x - l.x, u.y - l.y) < .05 && u.bot && Math.hypot(u.bot.gx - u.x, u.bot.gy - u.y) > 1.2) { l.still++; if (l.still === 6) { stuck++; if (stuckList.length < 8) stuckList.push(`partita ${g} t=${S.t.toFixed(0)}s ${u.k} (squadra ${u.team}) fermo a ${u.x.toFixed(1)},${u.y.toFixed(1)} vuole ${u.bot.gx.toFixed(1)},${u.bot.gy.toFixed(1)} [${u.bot.mode}]`); } }
      else if (l) { l.still = 0; l.x = u.x; l.y = u.y; } else last.set(u.id, { x: u.x, y: u.y, still: 0 });
    }
  }
  steps += n;
  if (!S.over) { errs.push(`partita ${g}: non finisce`); continue; }
  const r = S.result; res[r.win]++; why[r.why] = (why[r.why] || 0) + 1; dur.push(r.t);
  for (const u of S.units) { const h = H[u.k]; h.games++; if (r.win === u.team) h.wins++; h.kills += u.stats.kills; h.deaths += u.stats.deaths; h.dmg += u.stats.dmg; h.eggs += u.stats.eggs; h.heal += u.stats.heal; }
}
dur.sort((a, b) => a - b);
const ms = Date.now() - t0;
console.log(`${N} partite (${DIFF}) in ${(ms / 1000).toFixed(1)}s — ${(ms / steps * 1000).toFixed(1)} µs per passo`);
console.log(`vince squadra in basso ${res[0]}, in alto ${res[1]}, pari ${res[-1]} — come: ${JSON.stringify(why)}`);
console.log(`durata: mediana ${dur[dur.length >> 1].toFixed(0)}s, 10% ${dur[Math.floor(dur.length * .1)].toFixed(0)}s, 90% ${dur[Math.floor(dur.length * .9)].toFixed(0)}s`);
console.log('cattivo       partite  vittorie  K/partita  morti/p  danni/p  uova/p  cure/p');
for (const k of ids) { const h = H[k], g = h.games || 1; console.log(`${k.padEnd(12)} ${String(h.games).padStart(7)}  ${(h.wins / g * 100).toFixed(1).padStart(7)}%  ${(h.kills / g).toFixed(2).padStart(9)}  ${(h.deaths / g).toFixed(2).padStart(7)}  ${(h.dmg / g).toFixed(0).padStart(7)}  ${(h.eggs / g).toFixed(1).padStart(6)}  ${(h.heal / g).toFixed(0).padStart(6)}`); }
console.log(`bot fermi più di 6 s: ${stuck}`); for (const s of stuckList) console.log('  ' + s);
console.log(`errori: ${errs.length}`); for (const e of errs.slice(0, 10)) console.log('  ' + e);
