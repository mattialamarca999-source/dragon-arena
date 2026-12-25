// foto e errori: node shot.js URL out.png [w h] [attesa ms] [cpu]
const { chromium } = require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
(async () => {
  const [url, out, w = 844, h = 390, wait = 3000, cpu = 1] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const q = await ctx.newPage(); const errs = [];
  q.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); q.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text()); });
  if (+cpu > 1) { const s = await ctx.newCDPSession(q); await s.send('Emulation.setCPUThrottlingRate', { rate: +cpu }); }
  await q.goto(url); await q.waitForTimeout(+wait); await q.screenshot({ path: out });
  console.log(JSON.stringify(await q.evaluate(() => { const M = window.__DWA && window.__DWA.match; return M ? { t: M.S.t.toFixed(1), eggs: M.S.teamEggs, fps: window.__DWA.fps(), over: M.S.over } : null; })));
  console.log(errs.join('\n') || 'nessun errore'); await b.close();
})();
