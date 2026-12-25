const { chromium } = require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  for (const l of ['tramonto', 'notte', 'rubino']) { const q = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 }); const errs = []; q.on('pageerror', e => errs.push(e.message));
    await q.goto('http://localhost:8840/cena.html?l=' + l); try { await q.waitForFunction(() => window.done, null, { timeout: 20000 }); } catch (e) { errs.push('timeout'); }
    await q.screenshot({ path: `/tmp/cena_${l}.png` }); console.log(l, errs.join(' | ') || 'ok'); await q.close(); }
  await b.close(); })();
