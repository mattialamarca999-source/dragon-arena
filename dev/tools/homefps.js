// fluidità del menu: intervalli tra i fotogrammi per 6 secondi, poi Gioca → partita → di nuovo al menu
const { chromium } = require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
(async () => { const cpu = +(process.argv[2] || 1), [w, h] = (process.argv[3] || '844x390').split('x').map(Number);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const q = await ctx.newPage(), errs = []; q.on('pageerror', e => errs.push(e.message)); const s = await ctx.newCDPSession(q); if (cpu > 1) await s.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await q.goto(process.env.BASE || 'http://localhost:8840/arena/'); await q.waitForTimeout(+(process.env.WAIT || 4000));
  const r = await q.evaluate(() => new Promise(res => { const ft = []; let last = 0; const f = t => { if (last) ft.push(t - last); last = t; if (ft.length < 360) requestAnimationFrame(f); else { ft.sort((a, b) => a - b); res({ n: ft.length, med: +ft[ft.length >> 1].toFixed(1), p90: +ft[Math.floor(ft.length * .9)].toFixed(1), p99: +ft[Math.floor(ft.length * .99)].toFixed(1), max: +ft[ft.length - 1].toFixed(1), over33: +(ft.filter(x => x > 33.4).length / ft.length * 100).toFixed(1) }); } }; requestAnimationFrame(f); }));
  console.log('menu cpu x' + cpu, JSON.stringify(r));
  await q.tap('#bPlay', { force: true }); await q.waitForTimeout(1200); const inMatch = await q.evaluate(() => !!__DWA.match && document.getElementById('sHome').hidden);
  await q.evaluate(() => { __DWA.match.S.t = 179.8; }); await q.waitForTimeout(5500); await q.tap('#bMenu', { force: true }); await q.waitForTimeout(1500);
  const back = await q.evaluate(() => !__DWA.match && !document.getElementById('sHome').hidden); await q.screenshot({ path: '/tmp/home_back.png' });
  console.log('Gioca porta in partita:', inMatch, '· Menu riporta al menu:', back); console.log(errs.length ? 'ERRORI ' + errs.join(' | ') : 'nessun errore'); await b.close(); })();
