const { chromium } = require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const errs = [];
  const q = await b.newPage({ viewport: { width: 1280, height: 720 } }); q.on('pageerror', e => errs.push(e.message));
  await q.goto('http://localhost:8850/'); await q.waitForTimeout(1200); await q.keyboard.press('Tab'); await q.click('#bPlay', { force: true }); await q.waitForTimeout(3600);
  const st = () => q.evaluate(() => { const u = __DWA.match.me; return { x: +u.x.toFixed(2), y: +u.y.toFixed(2), ammo: +u.ammo.toFixed(2), ab: u.abilUses }; });
  const a = await st(); await q.keyboard.down('d'); await q.waitForTimeout(700); await q.keyboard.up('d'); const b1 = await st();
  await q.mouse.move(640, 200); await q.mouse.down(); await q.waitForTimeout(80); await q.mouse.up(); await q.waitForTimeout(80); const c = await st();
  await q.keyboard.press('q'); await q.waitForTimeout(100); const d = await st();
  await q.keyboard.press('Escape'); await q.waitForTimeout(200); const p = await q.evaluate(() => __DWA.match.paused);
  console.log(JSON.stringify({ a, destra: b1, click: c, q: d, pausaConEsc: p })); console.log(errs.join('\n') || 'nessun errore');
  // verticale sul telefono: la partita aspetta
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const q2 = await ctx.newPage();
  await q2.goto('http://localhost:8850/?demo=1'); await q2.waitForTimeout(4500); const t1 = await q2.evaluate(() => __DWA.match.S.t); await q2.waitForTimeout(1000); const t2 = await q2.evaluate(() => __DWA.match.S.t);
  await q2.screenshot({ path: '/tmp/vert.png' }); console.log('verticale: tempo fermo', t1 === t2, t1);
  await b.close(); })();
