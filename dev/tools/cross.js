const A = require('../src/sim.js'); const ids = A.HERO_IDS;
for (const d of ['facile', 'normale', 'difficile']) { const w = [0, 0, 0]; let dur = 0;
  for (let g = 0; g < 200; g++) { const sh = () => ids.slice().sort(() => Math.random() - .5).slice(0, 3);
    const S = A.createArena({ seed: 300 + g, teams: [sh(), sh()], human: false, allyDiff: 'normale', diff: d }); while (!S.over) { S.step(null); S.ev.length = 0; } w[S.result.win + 1]++; dur += S.result.t; }
  console.log(`tua squadra (normale) contro ${d}: vinte ${w[1]}, perse ${w[2]}, pari ${w[0]}, durata media ${(dur / 200).toFixed(0)}s`); }
