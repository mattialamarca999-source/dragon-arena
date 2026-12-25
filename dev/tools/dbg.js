const { chromium } = require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const q = await ctx.newPage(); q.on('console', m => console.log('LOG', m.text())); const s = await ctx.newCDPSession(q);
  const T = (type, pts) => s.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
  await q.goto('http://localhost:8840/arena/'); await q.waitForTimeout(1000); await q.tap('#bPlay', { force: true }); await q.waitForTimeout(3600);
  await q.evaluate(() => { for (const ev of ['pointerdown', 'pointerup', 'pointercancel']) document.getElementById('cv').addEventListener(ev, e => console.log(ev, e.pointerId, e.pointerType, e.clientX, e.clientY, JSON.stringify(__DWA.inp.fire), JSON.stringify(__DWA.inp.abil))); });
  await T('touchStart', [[150, 300, 1]]); for (let i = 1; i <= 8; i++) { await T('touchMove', [[150, 300 - i * 8, 1]]); await q.waitForTimeout(16); } await q.waitForTimeout(300);
  await T('touchStart', [[150, 236, 1], [700, 220, 2]]); await q.waitForTimeout(60); await T('touchEnd', [[150, 236, 1]]);
  for (let i = 0; i < 5; i++) { await q.waitForTimeout(30); console.log(await q.evaluate(() => JSON.stringify([__DWA.inp.fire, __DWA.match.me.ammo.toFixed(2), __DWA.match.me.act]))); }
  const H = await q.evaluate(() => __DWA.HUD.abl);
  await T('touchStart', [[H.x, H.y, 3]]); await q.waitForTimeout(60); await T('touchEnd', []);
  for (let i = 0; i < 3; i++) { await q.waitForTimeout(30); console.log(await q.evaluate(() => JSON.stringify([__DWA.inp.abil, __DWA.match.me.abilUses, __DWA.match.me.act]))); }
  await b.close(); })();
