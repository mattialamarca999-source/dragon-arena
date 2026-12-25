const { chromium } = require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  for (const [name, css] of [['tutto', ''], ['senza logo che fluttua', '.logo2 i{animation:none!important}'], ['senza respiro Gioca', '.play{animation:none!important}'], ['senza lampo Gioca', '.play::after{animation:none!important}'], ['senza respiro e lampo', '.play,.play::after{animation:none!important}']]) {
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const q = await ctx.newPage(); const s = await ctx.newCDPSession(q); await s.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await q.goto('http://localhost:8840/arena/'); await q.waitForTimeout(3500); if (css) await q.addStyleTag({ content: css }); await q.waitForTimeout(4500);
    const r = await q.evaluate(() => { const w = __DWA.home.work.slice().sort((a, b) => a - b); return [w[w.length >> 1].toFixed(1), w[Math.floor(w.length * .9)].toFixed(1)]; });
    const f = await q.evaluate(() => new Promise(res => { const ft = []; let last = 0; const f = t => { if (last) ft.push(t - last); last = t; if (ft.length < 180) requestAnimationFrame(f); else { ft.sort((a, b) => a - b); res(ft[ft.length >> 1].toFixed(1)); } }; requestAnimationFrame(f); }));
    console.log(name.padEnd(22), 'lavoro JS mediana', r[0], 'ms p90', r[1], '· fotogramma', f, 'ms'); await ctx.close(); }
  await b.close(); })();
