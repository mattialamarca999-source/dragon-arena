// bilanciamento automatico: si ritocca solo la vita di ogni cattivo, a giri, finché tutti vincono vicino al 50%
const { execFile } = require('child_process'); const A = require('../src/sim.js');
const N = +(process.argv[2] || 1800), IT = +(process.argv[3] || 6); const hp = {}; for (const k of A.HERO_IDS) hp[k] = A.HEROES[k].hp; const base = Object.assign({}, hp);
const run = (s0, n) => new Promise(r => execFile('node', [__dirname + '/tunew.js', JSON.stringify(hp), s0, n], { maxBuffer: 1e7 }, (e, out) => r(JSON.parse(out))));
(async () => { for (let it = 0; it < IT; it++) {
  const parts = await Promise.all([run((+process.argv[4] || 100000) * (it + 1), N / 2), run((+process.argv[4] || 100000) * (it + 1) + 50000, N / 2)]); const W = {}, G = {};
  for (const p of parts) for (const k in p.W) { W[k] = (W[k] || 0) + p.W[k]; G[k] = (G[k] || 0) + p.G[k]; }
  let worst = 0; const line = [];
  for (const k of A.HERO_IDS) { const wr = W[k] / G[k]; worst = Math.max(worst, Math.abs(wr - .5)); line.push(`${k} ${(wr * 100).toFixed(1)}`);
    hp[k] = Math.round(Math.max(base[k] * .7, Math.min(base[k] * 1.35, hp[k] * Math.max(.88, Math.min(1.12, 1 + 1.3 * (.5 - wr))))) / 50) * 50; }
  console.log(`giro ${it + 1}: peggiore ±${(worst * 100).toFixed(1)}%  |  ${line.join(', ')}`); }
  console.log('VITE ' + JSON.stringify(hp)); })();
