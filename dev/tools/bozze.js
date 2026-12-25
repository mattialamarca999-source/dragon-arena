const { chromium } = require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const vs = (process.argv[2] || '1,2,3,4,5,6,7').split(',');
  for (const v of vs) { const q = await b.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 }); const errs = []; q.on('pageerror', e => errs.push(e.message));
    await q.goto('http://localhost:8840/bozze.html?v=' + v); try { await q.waitForFunction(() => window.done, null, { timeout: 15000 }); } catch (e) { errs.push('timeout'); }
    await q.screenshot({ path: `/tmp/bozza_${v}.png` }); console.log('bozza', v, errs.join(' | ') || 'ok'); await q.close(); }
  await b.close(); })();
