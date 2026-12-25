// Un "giocatore" semplice che usa i comandi veri (joystick + tocco veloce + super automatico): la strada dei comandi funziona in tutta la partita?
const A = require('../src/sim.js'); const ids = A.HERO_IDS; let W = 0, L = 0, D = 0, fired = 0, sups = 0, abil = 0, eggs = 0, stillT = 0;
for (let g = 0; g < 240; g++) {
  const n = ids.length, me = ids[g % n], S = A.createArena({ seed: 700 + g, teams: [[me, ids[(g + 1) % n], ids[(g + 2) % n]], [ids[(g + 3) % n], ids[(g + 4) % n], ids[(g + 5) % n]]], abil: ['cura', 'scudo', 'scatto'][g % 3] });
  const u = S.human; let lx = u.x, ly = u.y;
  while (!S.over) {
    let tx = S.m.mine.x, ty = S.m.mine.y + 1.5; let best = 1e9;
    for (const e of S.eggs) { const d = Math.hypot(e.x - u.x, e.y - u.y); if (d < best) { best = d; tx = e.x; ty = e.y; } }
    if (S.teamEggs[0] >= 10 && S.teamEggs[0] > S.teamEggs[1]) { tx = S.m.home[0].x; ty = S.m.home[0].y - 2; }
    let mx = tx - u.x, my = ty - u.y; const l = Math.hypot(mx, my); if (l > .3) { mx /= l; my /= l; } else mx = my = 0;
    if (Math.random() < .3) { const a = Math.random() * 6.28; mx += Math.cos(a) * .6; my += Math.sin(a) * .6; }
    const near = S.units.some(v => v.team === 1 && !v.dead && S.visibleTo(0, v) && Math.hypot(v.x - u.x, v.y - u.y) < u.H.atk.range);
    const inp = { mx, my, fire: near && u.ammo >= 1 ? { auto: true } : null, sup: u.sup >= 1 && near ? { auto: true } : null, abil: u.hp / u.maxHp < .4 };
    const a0 = u.ammo, s0 = u.sup, b0 = u.abilUses; S.step(inp); S.ev.length = 0;
    if (u.ammo < a0 - .5) fired++; if (s0 >= 1 && u.sup < 1) sups++; if (u.abilUses < b0) abil++;
    if (Math.round(S.t * 60) % 60 === 0) { if (!u.dead && Math.hypot(u.x - lx, u.y - ly) < .05 && (mx || my)) stillT++; lx = u.x; ly = u.y; }
  }
  eggs += u.stats.eggs; if (S.result.win === 0) W++; else if (S.result.win === 1) L++; else D++;
}
console.log(`giocatore finto (comandi veri) + 2 bot contro 3 bot: vinte ${W}, perse ${L}, pari ${D}`);
console.log(`per partita: colpi ${(fired / 240).toFixed(1)}, super ${(sups / 240).toFixed(1)}, abilità ${(abil / 240).toFixed(1)}, uova prese ${(eggs / 240).toFixed(1)}; secondi fermo contro un muro: ${stillT}`);
// ogni cattivo, guidato dai comandi veri, deve riuscire a usare attacco, super e abilità
{ const per = {}; for (const k of ids) { const S = A.createArena({ seed: 5, teams: [[k, 'lupo', 'strega'], ['gigante', 'uncino', 'goblin']], abil: 'cura' }); const u = S.human; let f = 0, s = 0;
  for (let i = 0; i < 60 * 40 && !S.over; i++) { const e = S.units.find(v => v.team === 1 && !v.dead && S.visibleTo(0, v)); const mx = e ? Math.sign(e.x - u.x) * .7 : 0, my = e ? Math.sign(e.y - u.y) * .7 : -1;
    if (i % 200 === 0) u.sup = 1; const a0 = u.ammo, s0 = u.sup; S.step({ mx, my, fire: { auto: true }, sup: u.sup >= 1 ? { auto: true } : null }); S.ev.length = 0; if (u.ammo < a0 - .5) f++; if (s0 >= 1 && u.sup < 1) s++; }
  per[k] = f + '/' + s; } console.log('colpi/super per cattivo (comandi veri, 40 s):', JSON.stringify(per)); }
