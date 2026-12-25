const { chromium } = require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  for (const [name, css] of [['tutto', ''], ['senza raggi', '#hrays{display:none}'], ['senza raggi e vignetta', '#hrays{display:none}#sHome{background:none!important}'], ['senza tela personaggi', '#hcv{display:none}'], ['solo sfondo', '#hrays,#hcv{display:none}#sHome{display:none!important}']]) {
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const q = await ctx.newPage(); const s = await ctx.newCDPSession(q); await s.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await q.goto('http://localhost:8840/arena/'); await q.waitForTimeout(3500); if (css) await q.addStyleTag({ content: css }); await q.waitForTimeout(500);
    const r = await q.evaluate(() => new Promise(res => { const ft = []; let last = 0; const f = t => { if (last) ft.push(t - last); last = t; if (ft.length < 240) requestAnimationFrame(f); else { ft.sort((a, b) => a - b); res([ft[ft.length >> 1].toFixed(1), ft[Math.floor(ft.length * .9)].toFixed(1)]); } }; requestAnimationFrame(f); }));
    console.log(name.padEnd(24), 'mediana', r[0], 'ms  p90', r[1]); await ctx.close(); }
  await b.close(); })();
