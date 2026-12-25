const { chromium } = require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const q = await b.newPage({ viewport: { width: 400, height: 300 } }); q.on('pageerror', e => console.log('ERR', e.message));
  await q.goto('http://localhost:8840/drago_t.html'); await q.waitForFunction(() => window.done); console.log(JSON.stringify(await q.evaluate(() => window.bb))); await q.screenshot({ path: '/tmp/drago_t.png' }); await b.close(); })();
