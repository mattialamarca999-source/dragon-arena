// foto della partita: entra con Gioca e scatta dopo alcuni secondi (argomenti: file, larghezza, altezza, secondi)
const { chromium } = require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
(async () => { const [file, w, h, sec] = [process.argv[2] || '/tmp/m.png', +(process.argv[3] || 844), +(process.argv[4] || 390), +(process.argv[5] || 6)];
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const q = await ctx.newPage(); const errs = []; q.on('pageerror', e => errs.push(e.message));
  await q.goto('http://localhost:8840/arena/'); await q.evaluate(() => localStorage.setItem('dwa_save', JSON.stringify({ v: 1, tut: 1, pick: 'lupo' }))); await q.reload(); await q.waitForTimeout(2500);
  await q.click('#bPlay', { force: true }); await q.waitForTimeout(sec * 1000); await q.screenshot({ path: file });
  console.log(errs.length ? 'ERRORI ' + errs.join(' | ') : 'nessun errore'); await b.close(); })();
