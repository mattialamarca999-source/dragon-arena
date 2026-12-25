// i progressi passano dal vecchio indirizzo (/Dragon-war/arena/) al nuovo (/dragon-arena/)? Il gioco parte, trova tutti i file ed è installabile?
const { chromium } = require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
(async () => { const c = await chromium.launchPersistentContext('/tmp/prof' + Date.now(), { executablePath: '/usr/bin/google-chrome', viewport: { width: 913, height: 412 }, hasTouch: true }); const p = await c.newPage(), er = [];
  p.on('pageerror', e => er.push(e.message)); p.on('response', r => { if (r.status() >= 400) er.push(r.status() + ' ' + r.url()); });
  const B = 'http://localhost:8841'; await p.goto(B + '/Dragon-war/arena/'); await p.evaluate(() => localStorage.setItem('dwa_save', JSON.stringify({ v: 1, tut: 1, pick: 'medusa', trophies: 137 }))); await p.reload(); await p.waitForTimeout(1500);
  await p.goto(B + '/dragon-arena/'); await p.waitForTimeout(2500); console.log('nuovo indirizzo: trofei', await p.textContent('#trofN'), '· cattivo', await p.textContent('#myName'));
  const s = await c.newCDPSession(p), m = await s.send('Page.getAppManifest'); console.log('manifest', JSON.parse(m.data).scope, 'errori', m.errors.length, '· installabile, problemi', JSON.stringify((await s.send('Page.getInstallabilityErrors')).installabilityErrors));
  await p.evaluate(() => document.getElementById('bPlay').click()); await p.waitForTimeout(6000); console.log('partita', await p.evaluate(() => document.body.className), '· errori', er.length ? er : 'nessuno'); await c.close(); })();
