// bozze della grafica di partita: stessa scena (stesso seme, stessi passi) con le tre luci
const { chromium } = require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
(async () => { const temi = (process.argv[2] || 'giorno,oro,notte').split(','), steps = +(process.argv[3] || 540), [w, h] = (process.argv[4] || '844x390').split('x').map(Number), up = +(process.argv[5] || 200);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  for (const tt of temi) { const [tema, at] = tt.split('@'); const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const q = await ctx.newPage(); const errs = []; q.on('pageerror', e => errs.push(e.message));
    await q.goto('http://localhost:8840/arena/' + (tema === 'ciclo' ? '' : '?tema=' + tema)); await q.evaluate(() => localStorage.setItem('dwa_save', JSON.stringify({ v: 1, tut: 1, pick: 'lupo' }))); await q.reload(); await q.waitForTimeout(1500);
    const info = await q.evaluate(([steps, up, at]) => { const M = __DWA.start({ seed: 4242, teams: [['lupo', 'strega', 'orco'], ['dracula', 'medusa', 'gigante']] }); M.paused = true; M.count = 0; const S = M.S;
      for (let i = 0; i < steps; i++) S.step(i < 50 ? { mx: 1, my: -.2 } : i < 50 + up ? { mx: 0, my: -1 } : { mx: 0, my: 0 });
      for (const u of S.units) { u.px = u.x; u.py = u.y; } if (at) S.t = +at; M.count = .0001; M.paused = false; return { me: [S.units[0].x.toFixed(1), S.units[0].y.toFixed(1)], eggs: S.eggs.length, units: S.units.map(u => u.k + ':' + u.x.toFixed(0) + ',' + u.y.toFixed(0)).join(' ') }; }, [steps, up, at]);
    await q.waitForTimeout(30); await q.evaluate(() => { const M = __DWA.match; M.paused = true; M.still = ''; }); await q.waitForTimeout(400); if (at) { await q.evaluate(at => { const M = __DWA.match; __DWA.DBG.freeze = 1; M.S.t = +at; M.paused = false; }, at); await q.waitForTimeout(900); }
    const bake = await q.evaluate(() => Object.entries(__DWA.match.bgs).map(([k, v]) => k + ' ' + v.ms.toFixed(0) + 'ms').join(', '));
    await q.screenshot({ path: `/tmp/tema_${tema}${at ? '_' + at : ''}.png` }); console.log(tt, bake, JSON.stringify(info), errs.length ? 'ERRORI ' + errs.join(' | ') : 'nessun errore'); await ctx.close(); }
  await b.close(); })();
