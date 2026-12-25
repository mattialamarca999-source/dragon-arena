// quale animazione pesa nel menu (schermo grande, CPU rallentata 4x): tutto / senza pulsare dei raggi / senza respiro dei cattivi / senza luci canvas
const { chromium } = require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const [w, h] = (process.argv[2] || '1280x720').split('x').map(Number);
  const T = [['tutto', ''], ['senza raggi che pulsano', '#hray{animation:none!important}'], ['senza respiro', '.hfig{animation:none!important}#hscene::after{animation:none!important}'], ['senza strato luci', '#hcv{display:none}'], ['tutto fermo', '#hcv{display:none}#hray,.hfig,#hscene::after,#sHome *{animation:none!important}']];
  for (const [name, css] of T) { const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const q = await ctx.newPage(); const s = await ctx.newCDPSession(q); await s.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await q.goto('http://localhost:8840/arena/'); await q.waitForTimeout(2500); if (css) await q.addStyleTag({ content: css }); await q.waitForTimeout(400);
    const r = await q.evaluate(() => new Promise(res => { const ft = []; let last = 0; const f = t => { if (last) ft.push(t - last); last = t; if (ft.length < 120) requestAnimationFrame(f); else { ft.sort((a, b) => a - b); res([ft[ft.length >> 1].toFixed(1), (100 * ft.filter(x => x > 34).length / ft.length).toFixed(0)]); } }; requestAnimationFrame(f); }));
    console.log(name.padEnd(26), 'fotogramma mediano', r[0], 'ms · lenti', r[1] + '%'); await ctx.close(); }
  await b.close(); })();
