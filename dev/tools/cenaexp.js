const { chromium } = require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const T = [['tutto', '', ''], ['senza raggi CSS', '#hray{animation:none!important}', ''], ['senza strato raggi', '#hray{display:none}', ''], ['senza vignetta', '#sHome::before{display:none}', ''], ['senza cattivi', '', '__DWA.home.seats = []'], ['senza tavola', '', '__DWA.home.table.img.width = 1'], ['senza animazioni DOM', '#sHome *,#sHome *::after{animation:none!important}', '']];
  for (const [name, css, js] of T) { const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const q = await ctx.newPage(); const s = await ctx.newCDPSession(q); await s.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await q.goto('http://localhost:8840/arena/'); await q.waitForTimeout(3500); if (css) await q.addStyleTag({ content: css }); if (js) await q.evaluate(js); await q.waitForTimeout(800);
    const r = await q.evaluate(() => new Promise(res => { const ft = []; let last = 0; const f = t => { if (last) ft.push(t - last); last = t; if (ft.length < 90) requestAnimationFrame(f); else { ft.sort((a, b) => a - b); const w = __DWA.home.work.slice(-90).sort((a, b) => a - b); res([ft[ft.length >> 1].toFixed(0), w[w.length >> 1].toFixed(1)]); } }; requestAnimationFrame(f); }));
    console.log(name.padEnd(22), 'fotogramma', r[0], 'ms · lavoro JS', r[1], 'ms'); await ctx.close(); }
  await b.close(); })();
