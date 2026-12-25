const { chromium } = require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const errs = [];
  for (const [w, h, mob, tag] of [[844, 390, true, 'tel'], [1280, 720, false, 'pc']]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: mob ? 2 : 1, hasTouch: mob, isMobile: mob });
    const q = await ctx.newPage(); q.on('pageerror', e => errs.push(tag + ' ' + e.message)); q.on('console', m => { if (m.type() === 'error' && !/404|vibrate/.test(m.text())) errs.push(tag + ' ' + m.text()); });
    await q.goto('http://localhost:8850/'); await q.waitForTimeout(1500);
    await q.click('#bPick'); await q.waitForTimeout(400); await q.click('.card[data-k="strega"]'); await q.click('#abils button[data-a="scatto"]'); await q.screenshot({ path: `/tmp/s_pick_${tag}.png` });
    await q.click('#pickOk'); await q.waitForTimeout(300); await q.screenshot({ path: `/tmp/s_home_${tag}.png` });
    await q.click('#bSet'); await q.waitForTimeout(300); await q.screenshot({ path: `/tmp/s_set_${tag}.png`, fullPage: true }); await q.click('#setBack');
    await q.click('#bHelp'); await q.waitForTimeout(300); await q.screenshot({ path: `/tmp/s_help_${tag}.png` }); await q.click('#helpBack');
    await q.click('#bPlay', { force: true }); await q.waitForTimeout(1500); await q.screenshot({ path: `/tmp/s_count_${tag}.png` }); await q.waitForTimeout(2500);
    await q.evaluate(() => { const S = __DWA.match.S; S.t = 179.5; }); await q.waitForTimeout(3000); await q.screenshot({ path: `/tmp/s_end_${tag}.png` });
    const sv = await q.evaluate(() => localStorage.getItem('dwa_save')); console.log(tag, sv);
    await ctx.close();
  }
  console.log(errs.length ? 'ERRORI ' + errs.join(' | ') : 'nessun errore'); await b.close();
})();
