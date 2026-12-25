const A = require('../src/sim.js'); const ids = A.HERO_IDS;
const N = +process.argv[2] || 300; const tot = [{e:0,k:0,d:0,dm:0,w:0},{e:0,k:0,d:0,dm:0,w:0}]; let first=[0,0];
for (let g = 0; g < N; g++) { const t = [ids[g%6], ids[(g+1)%6], ids[(g+3)%6]];
  const S = A.createArena({ seed: (+process.argv[3]||5000) + g, teams: [t, t.slice()], human: false });
  let fe = -1; while (!S.over) { S.step(null); for (const e of S.ev) if (e.type==='egg' && fe<0) fe = e.team; S.ev.length = 0; }
  first[fe]++;
  for (const u of S.units) { const T = tot[u.team]; T.e += u.stats.eggs; T.k += u.stats.kills; T.d += u.stats.deaths; T.dm += u.stats.dmg; }
  if (S.result.win >= 0) tot[S.result.win].w++; }
console.log(JSON.stringify(tot), 'primo uovo', first);
