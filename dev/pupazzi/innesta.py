import json,re
p='/home/claude/arena-pup/src/';s=open('/home/claude/arena/src/game.js',encoding='utf-8').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
r("  const s = hPx / NGH(k); c.save(); c.translate(x, y); c.scale(flip ? -s : s, s);","  if (PUP.draw(c, k, x, y, hPx, o, flip, MODE === 'flash' ? `rgb(${FLASHC})` : null, c === g ? RES : 1)) return;\n  const s = hPx / NGH(k); c.save(); c.translate(x, y); c.scale(flip ? -s : s, s);")
r("function prepHero(k, hPx) {","function prepHero(k, hPx) {\n  if (PUP.has(k)) { PUP.prep(k, hPx, RES); return; }")
r("else { const s = h / NGH(k); l.scale(seat.fl","else if (PUP.draw(l, k, 0, 0, h * 1.12, { t: .4 }, seat.fl, null, sc)) { } else { const s = h / NGH(k); l.scale(seat.fl")
r("arm: Math.max(armOf(u.atkT), armOf(u.supT)), id: u.id };","arm: Math.max(armOf(u.atkT), armOf(u.supT)), id: u.id, u, now: t };")
r("y = Y(u.py + (u.y - u.py) * al) - (u.H.h + .22 + z) * TS;","y = Y(u.py + (u.y - u.py) * al) - (u.H.h * (PUP.has(u.k) ? 1.17 : 1) + .22 + z * (PUP.has(u.k) ? .58 : 1)) * TS;")
r("z = Math.sin(Math.PI * q) * 1.3; }\n  const ux","z = Math.sin(Math.PI * q) * (PUP.has(u.k) ? .75 : 1.3); }\n  const ux")
# lampo bianco: con i pupazzi si schiarisce con la trasparenza
s=s.replace("FLASHC = '255,255,255'; drawHero(g, u.k, ux, uy, hPx, o, u.dirX < 0);","FLASHC = '255,255,255'; const ga = g.globalAlpha; if (PUP.has(u.k)) g.globalAlpha = ga * FLASH; drawHero(g, u.k, ux, uy, hPx, o, u.dirX < 0); g.globalAlpha = ga;")
s=s.replace("FLASHC = '150,150,150'; drawHero(g, u.k, ux, uy, hPx, o, u.dirX < 0);","FLASHC = '150,150,150'; const ga = g.globalAlpha; if (PUP.has(u.k)) g.globalAlpha = ga * FLASH; drawHero(g, u.k, ux, uy, hPx, o, u.dirX < 0); g.globalAlpha = ga;")
r("      case 'shoot': if (vol > 0)","      case 'regen': if (vol > .3) M.nums.push({ x: e.x, y: e.y - 1.5, t: 0, v: '+' + e.amt, c: '#7dff8a' }); break;\n      case 'shoot': if (vol > 0)")
# ---- campo
r("  for (let r = 0; r < m.H; r++) for (let cc = 0; cc < m.W; cc++) { b.fillStyle = (r + cc) & 1 ? T.g[0] : T.g[1]; b.fillRect(cc, r, 1.01, 1.01); }",
"""  const PC = PUP.campo();
  if (PC) { b.fillStyle = PUP.trama(b, 'erba', name, 7.2); b.fillRect(-BORDER, -BORDER, W, H); b.fillStyle = T.g[0]; b.globalAlpha = .2; b.fillRect(-BORDER, -BORDER, W, H); b.globalAlpha = 1; }
  else for (let r = 0; r < m.H; r++) for (let cc = 0; cc < m.W; cc++) { b.fillStyle = (r + cc) & 1 ? T.g[0] : T.g[1]; b.fillRect(cc, r, 1.01, 1.01); }""")
r("  const trail = (pts, w) => { for","""  const mk = document.createElement('canvas'); mk.width = PC ? c.width : 1; mk.height = PC ? c.height : 1; const mq = mk.getContext('2d'); mq.setTransform(s, 0, 0, s, BORDER * s, BORDER * s);
  const macchia = (x, y, r) => { mq.beginPath(); mq.arc(x, y, r, 0, TAU); mq.fill(); };
  const trail = PC ? (pts, w) => { for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / .11); for (let k = 0; k <= n; k++) macchia(x0 + (x1 - x0) * k / n + (R() - .5) * .1, y0 + (y1 - y0) * k / n + (R() - .5) * .1, w * (.62 + R() * .22)); } } : (pts, w) => { for""")
r("  const gr0 = b.createRadialGradient(mx, my, .2, mx, my, 3.3);","""  if (PC) { for (let i = 0; i < 420; i++) { const a = R() * TAU, d = Math.sqrt(R()) * (1.7 + .22 * Math.sin(a * 3 + 1) + .14 * Math.sin(a * 7)); macchia(mx + Math.cos(a) * d * 1.2, my + Math.sin(a) * d * .85, .12 + R() * .12); }
    b.save(); b.globalAlpha = .35; b.translate(0, .06); mq.globalCompositeOperation = 'source-in'; mq.fillStyle = `rgb(${T.sh})`; mq.fillRect(-BORDER, -BORDER, W, H); b.drawImage(mk, -BORDER, -BORDER, W, H); b.restore();
    mq.fillStyle = PUP.trama(mq, 'sabbia', name, 7.2); mq.fillRect(-BORDER, -BORDER, W, H); b.drawImage(mk, -BORDER, -BORDER, W, H); }
  const gr0 = b.createRadialGradient(mx, my, .2, mx, my, 3.3);""")
r("b.fillStyle = gr0; b.fillRect(mx - 4, my - 4, 8, 8);","b.fillStyle = gr0; if (!PC) b.fillRect(mx - 4, my - 4, 8, 8);")
r("  for (let i = 0; i < m.W * m.H * 1.1; i++) { const x","""  if (PC) for (let i = 0; i < m.W * m.H * .26; i++) { const x = R() * m.W, y = R() * m.H, q = R(); if (Tl(Math.floor(x), Math.floor(y)) !== A.FLOOR || Math.hypot(x - mx, y - my) < 2.6 || mq.getImageData(Math.floor((x + BORDER) * s), Math.floor((y + BORDER) * s), 1, 1).data[3]) continue;
    const f = q < .1 ? 'fungo' : ['fiore10', 'fiore11', 'fiore12'][q * 97 % 3 | 0], d = q < .1 ? .5 : .24, im = PUP.pezzo(f, name); b.fillStyle = `rgba(${T.sh},.3)`; b.beginPath(); b.ellipse(x + d * .1, y + d * .36, d * .32, d * .14, 0, 0, TAU); b.fill(); b.drawImage(im, x - d / 2, y - d / 2, d, d); }
  else for (let i = 0; i < m.W * m.H * 1.1; i++) { const x""")
r("  b.fillStyle = '#7a5530'; b.beginPath(); b.ellipse(nx, ny, 1, .55, 0, 0, TAU); b.fill();","  if (PC) b.drawImage(PUP.pezzo('nido', name), nx - 1.12, ny - .82, 2.24, 1.55); else { b.fillStyle = '#7a5530'; b.beginPath(); b.ellipse(nx, ny, 1, .55, 0, 0, TAU); b.fill();")
r("ny + Math.sin(a + .5) * r0 * .55); b.stroke(); }\n","ny + Math.sin(a + .5) * r0 * .55); b.stroke(); } }\n")
r("  const tree = (x, y, r) => { b.fillStyle","  const tree = PC ? (x, y, r) => { b.fillStyle = `rgba(${T.edge},.4)`; b.beginPath(); b.arc(x + .16 + dx * .3, y + .2 + dy * .3, r, 0, TAU); b.fill(); const v = (x * 7.3 + y * 3.1) % 1, d = r * 2.3; b.drawImage(PUP.pezzo('palla', name, v < .34 ? '#8fb0a0' : v < .67 ? '#c8c890' : '#b0c8a0'), x - d / 2, y - d / 2, d, d); } : (x, y, r) => { b.fillStyle")
r("  if (kind === 'w') {                                    // blocco","""  if (PUP.campo()) {                                      // cassa di legno o cespuglio di lana, già pronti
    b.imageSmoothingQuality = 'high'; if (kind === 'w') b.drawImage(PUP.pezzo('cassa', name, ['#f2e6da', '#dcc8b4', '#e8d2b0'][(v >> 1) % 3]), 0, 0, 1.004, 1 + WH + .004);
    else { b.fillStyle = T.bu[0]; b.beginPath(); b.ellipse(.5, .85, .42, .4, 0, 0, TAU); b.fill(); b.drawImage(PUP.pezzo(v & 1 ? 'bushB' : 'bushA', name), -.1, 0, 1.2, 1 + BUSHUP + .1); }
  } else if (kind === 'w') {                                    // blocco""")
r("const eggSpr = () => spr('egg', .5, .6, b => {\n","const eggSpr = () => spr(PUP.campo() ? 'eggP' : 'egg', .5, .6, b => {\n  if (PUP.campo()) { b.fillStyle = 'rgba(0,0,0,.25)'; b.beginPath(); b.ellipse(.26, .52, .17, .06, 0, 0, TAU); b.fill(); b.imageSmoothingQuality = 'high'; b.drawImage(PUP.pezzo('uovo', 'giorno'), .01, .0, .48, .56); return; }\n")
r("window.__DWA = {","// i pupazzi sono arrivati: si rifanno la scena del menu e lo sfondo\nPUP.ready.then(() => { TILE.clear(); SPRITE.clear(); if (match) match.bgKey = ''; HOME.figs = {}; HOME.key = ''; });\nwindow.__DWA = {")
open(p+'game.js','w',encoding='utf-8').write(s)
h=open('/home/claude/arena/src/index.html',encoding='utf-8').read()
h=h.replace('<script src="game.js"></script>','<script src="pup-dati.js"></script>\n<script src="pup.js"></script>\n<script src="game.js"></script>');open(p+'index.html','w',encoding='utf-8').write(h)
# regole nuove: Super da sola in 60 s, vita a scatti, bilanciamento
z=open('/home/claude/bil/sim.js',encoding='utf-8').read();N=json.load(open('/home/claude/bil/nuovi2.json'))
for k,v in N.items():
    m=re.search(r"\n  %s:\s*\{[\s\S]*?\n             sup:"%k,z);b=m.group(0);b2=re.sub(r"hp: \d+","hp: %d"%v['hp'],b,1);b2=re.sub(r"dmg: \d+","dmg: %d"%v['dmg'],b2,1);z=z.replace(b,b2)
open(p+'sim.js','w',encoding='utf-8').write(z);print('innestato')
