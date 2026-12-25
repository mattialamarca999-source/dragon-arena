// pezzo di lavoro del bilanciamento: gioca partite con le vite date e restituisce vittorie e presenze
const A = require('../src/sim.js'); const [hpJson, s0, n] = process.argv.slice(2); const hp = JSON.parse(hpJson);
for (const k in hp) A.HEROES[k].hp = hp[k];
const ids = A.HERO_IDS, W = {}, G = {}; for (const k of ids) { W[k] = 0; G[k] = 0; }
let rs = +s0 * 7919 + 1; const rnd = () => (rs = (rs * 1103515245 + 12345) % 2147483648) / 2147483648;
for (let g = 0; g < +n; g++) { const pick = () => { const a = ids.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, 3); };
  const teams = [pick(), pick()], S = A.createArena({ seed: +s0 + g, teams, human: false }); while (!S.over) { S.step(null); S.ev.length = 0; }
  for (const u of S.units) { G[u.k]++; if (S.result.win === u.team) W[u.k]++; } }
process.stdout.write(JSON.stringify({ W, G }));
