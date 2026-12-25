// salvataggio di Dragon Arena da una versione precedente: deve restare uguale e il cattivo scelto deve sedere accanto al drago
const { chromium } = require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const ctx = await b.newContext({ viewport: { width: 844, height: 390 } }); const q = await ctx.newPage(); const errs = []; q.on('pageerror', e => errs.push(e.message));
  const old = { v: 1, trophies: 55, pick: 'medusa', abil: 'scatto', games: 9, wins: 6, tut: 1, set: { mus: 0.3, sfx: 0.5, vib: false, fps: false, diff: 'difficile', q: 'auto', qAuto: 1 } };
  await q.goto('http://localhost:8840/arena/'); await q.evaluate(o => localStorage.setItem('dwa_save', JSON.stringify(o)), old); await q.reload(); await q.waitForTimeout(2500);
  const r = await q.evaluate(() => ({ save: JSON.parse(localStorage.getItem('dwa_save')), nome: document.getElementById('myName').textContent, posto5: __DWA.home && __DWA.home.names ? __DWA.home.names[5] : '?', fogli: document.querySelectorAll('#hscene .hfig').length }));
  const same = ['trophies', 'pick', 'abil', 'games', 'wins'].every(k => r.save[k] === old[k]) && r.save.set.diff === 'difficile' && r.save.set.mus === 0.3;
  console.log('salvataggio intatto:', same, '· nome:', r.nome, '· accanto al drago:', r.posto5, '· figure:', r.fogli); console.log(errs.length ? 'ERRORI ' + errs.join(' | ') : 'nessun errore'); await b.close(); })();
