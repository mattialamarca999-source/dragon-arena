// Fluidità: una partita guardata (tutti bot) con il processore rallentato; tempi dei fotogrammi e lavoro per fotogramma.
// uso: node fluid.js [cpu=4] [secondi=45] [seme=7] [larghezza=844] [altezza=390] [dpr=2]
const { chromium } = require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
(async () => {
  const [cpu = 4, secs = 45, seed = 7, w = 844, h = 390, dpr = 2] = process.argv.slice(2).map(Number);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: true, isMobile: true });
  const q = await ctx.newPage(), errs = []; q.on('pageerror', e => errs.push(e.message)); q.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text()); });
  const s = await ctx.newCDPSession(q); if (cpu > 1) await s.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await q.goto((process.env.BASE || 'http://localhost:8840/arena/') + `?demo=1&seed=${seed}` + (process.env.TEAMS ? '&teams=' + process.env.TEAMS : ''));
  await q.waitForTimeout(secs * 1000);
  const r = await q.evaluate(() => { const M = __DWA.match, P = M.perf, st = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n ? { n, med: +s[n >> 1].toFixed(1), p90: +s[Math.floor(n * .9)].toFixed(1), p99: +s[Math.floor(n * .99)].toFixed(1), max: +s[n - 1].toFixed(1), over33: +(a.filter(x => x > 33.4).length / n * 100).toFixed(1) } : null; };
    return { t: +M.S.t.toFixed(1), over: M.S.over, eggs: M.S.teamEggs, ft: st(P.ft), work: st(P.work), spr: NG.sprInfo(), res: +(document.getElementById('cv').width / innerWidth).toFixed(2) }; });
  await q.screenshot({ path: `/tmp/fluid_${cpu}.png` });
  console.log(JSON.stringify(r)); console.log(errs.length ? 'ERRORI ' + errs.join(' | ') : 'nessun errore'); await b.close();
})();
