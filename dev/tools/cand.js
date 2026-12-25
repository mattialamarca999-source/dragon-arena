const { chromium } = require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const q = await b.newPage({ viewport: { width: 1600, height: 900 } });
  await q.goto('http://localhost:8840/cand.html'); await q.waitForFunction(() => window.done); await q.screenshot({ path: '/tmp/cand.png' }); await b.close(); })();
