// Prova dei comandi col dito (tocchi veri via CDP): muoversi, tocco veloce, mira trascinata, super, abilità, pausa.
const { chromium } = require('/home/claude/.npm-global/lib/node_modules/@playwright/mcp/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const q = await ctx.newPage(), errs = []; q.on('pageerror', e => errs.push(e.message)); q.on('console', m => { if (m.type() === 'error' && !/vibrate|404/.test(m.text())) errs.push(m.text()); });
  const s = await ctx.newCDPSession(q);
  const T = (type, pts) => s.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id, radiusX: 4, radiusY: 4, force: 1 })) });
  await q.goto('http://localhost:8850/'); await q.waitForTimeout(1200);
  await q.tap('#bPlay', { force: true }); await q.waitForTimeout(3600);           // 3, 2, 1
  const st = () => q.evaluate(() => { const M = __DWA.match, u = M.me; return { x: +u.x.toFixed(2), y: +u.y.toFixed(2), ammo: +u.ammo.toFixed(2), sup: +u.sup.toFixed(2), ab: u.abilUses, shots: M.S.shots.length, fx: M.S.fx.length, paused: M.paused, t: +M.S.t.toFixed(2), count: M.count }; });
  const out = [];
  let a = await st(); out.push(['inizio', a]);
  // 1) pollice sinistro: in su per 1.2 s
  await T('touchStart', [[150, 300, 1]]); for (let i = 1; i <= 8; i++) { await T('touchMove', [[150, 300 - i * 8, 1]]); await q.waitForTimeout(16); } await q.waitForTimeout(1100);
  let b1 = await st(); out.push(['su', b1, 'spostato y ' + (b1.y - a.y).toFixed(2)]);
  // 2) mentre si muove, il destro tocca veloce: colpo automatico
  await T('touchStart', [[150, 236, 1], [700, 220, 2]]); await q.waitForTimeout(60); await T('touchEnd', [[700, 220, 2]]);
  await q.waitForTimeout(150); let c = await st(); out.push(['tocco veloce', c, 'colpi in canna ' + b1.ammo + ' -> ' + c.ammo]);
  await T('touchEnd', []); await q.waitForTimeout(400);
  // 3) mira trascinata dal tasto d'attacco verso sinistra-su
  const H = await q.evaluate(() => ({ atk: __DWA.HUD.atk, sup: __DWA.HUD.sup, abl: __DWA.HUD.abl, pause: __DWA.HUD.pause }));
  let d0 = await st();
  await T('touchStart', [[H.atk.x, H.atk.y, 3]]); for (let i = 1; i <= 10; i++) { await T('touchMove', [[H.atk.x - i * 6, H.atk.y - i * 4, 3]]); await q.waitForTimeout(20); }
  const aimShown = await q.evaluate(() => [...__DWA.inp.ptr.values()].some(p => p.role === 'aim'));
  await T('touchEnd', []); await q.waitForTimeout(40); let d1 = await st(); out.push(['mira trascinata', d1, 'mirino visibile ' + aimShown + ', colpi ' + d0.ammo + ' -> ' + d1.ammo]);
  // 4) trascina e torna al centro: annullato
  await q.waitForTimeout(1500); let e0 = await st();
  await T('touchStart', [[H.atk.x, H.atk.y, 4]]); await T('touchMove', [[H.atk.x - 50, H.atk.y, 4]]); await q.waitForTimeout(300); await T('touchMove', [[H.atk.x, H.atk.y, 4]]); await q.waitForTimeout(300); await T('touchEnd', []); await q.waitForTimeout(40);
  let e1 = await st(); out.push(['annullato', e1, 'colpi ' + e0.ammo + ' -> ' + e1.ammo + ' (devono restare)']);
  // 5) super pieno (lo carico per la prova) e tocco sul tasto super
  await q.evaluate(() => { __DWA.match.me.sup = 1; }); await T('touchStart', [[H.sup.x, H.sup.y, 5]]); await q.waitForTimeout(80); await T('touchEnd', []); await q.waitForTimeout(40);
  let f1 = await st(); out.push(['super', f1, 'carica ' + f1.sup]);
  // 6) abilità (premuta mentre il Lupo è ancora in volo: deve partire appena atterra)
  await T('touchStart', [[H.abl.x, H.abl.y, 6]]); await q.waitForTimeout(60); await T('touchEnd', []); await q.waitForTimeout(40);
  let g1 = await st(); await q.waitForTimeout(600); let g2 = await st(); out.push(['abilità', 'usi subito ' + g1.ab, 'usi dopo l\'atterraggio ' + g2.ab]);
  // 7) pausa e ripresa
  await T('touchStart', [[H.pause.x, H.pause.y, 7]]); await q.waitForTimeout(60); await T('touchEnd', []); await q.waitForTimeout(300);
  let h1 = await st(); await q.screenshot({ path: '/tmp/pausa.png' }); await q.tap('#bResume'); await q.waitForTimeout(300); let h2 = await st(); out.push(['pausa', h1.paused, 'ripresa', !h2.paused, 'tempo fermo in pausa', h1.t <= h2.t]);
  // 8) foto mentre mira
  await T('touchStart', [[150, 300, 8], [H.atk.x, H.atk.y, 9]]); for (let i = 1; i <= 8; i++) { await T('touchMove', [[150 + i * 4, 300 - i * 6, 8], [H.atk.x - i * 7, H.atk.y - i * 6, 9]]); await q.waitForTimeout(20); }
  await q.screenshot({ path: '/tmp/mira.png' }); await T('touchEnd', []);
  for (const o of out) console.log(JSON.stringify(o));
  console.log(errs.length ? 'ERRORI:\n' + errs.join('\n') : 'nessun errore'); await b.close();
})();
