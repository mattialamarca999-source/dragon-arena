# mette la terza persona in game.js (partendo dalla versione coi pupazzi)
p='/home/claude/arena3/src/';s=open('/home/claude/arena-pup/src/game.js',encoding='utf-8').read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:100]); s=s.replace(a,b)
r("g = cv.getContext('2d', { alpha: false })","g = cv.getContext('2d')")
r("// ================= tela e misure =================\n","// ================= tela e misure =================\nconst TRE = !!(typeof G3 !== 'undefined' && G3.canvas && G3.pronto); if (TRE) $('cv').before(G3.canvas);\n")
r("  const [la, lb, lf] = lightAt(S.t), TA","  if (TRE && G3.on) { render3(M, dt, al, now); return; }\n  const [la, lb, lf] = lightAt(S.t), TA")
# comandi: tutto passa dalla telecamera
r("    return [mx, my];\n  }\n};","    if (TRE && G3.on && (mx || my)) { const c = Math.cos(VIS.yaw), n = Math.sin(VIS.yaw); return [mx * c - my * n, mx * n + my * c]; }\n    return [mx, my];\n  }\n};")
r("  if (e.pointerType === 'mouse') { inp.mouse.x = x; inp.mouse.y = y; if (match.count > 0) return;","  if (e.pointerType === 'mouse' && TRE && G3.on && col()) { inp.mouse.x = x; inp.mouse.y = y; inp.ptr.set(e.pointerId, { role: 'gira', x0: x, y0: y, x, y, lx: x, ly: y, t0: performance.now(), fuoco: e.button === 0 }); return; }\n  if (e.pointerType === 'mouse') { inp.mouse.x = x; inp.mouse.y = y; if (match.count > 0) return;")
r("  else if (x >= VW * .45 && ![...inp.ptr.values()].some(q => q.role === 'aim')) role = 'aim';","  else if (TRE && G3.on && col() && x >= VW * .45) { if (![...inp.ptr.values()].some(q => q.role === 'gira')) inp.ptr.set(e.pointerId, { role: 'gira', x0: x, y0: y, x, y, lx: x, ly: y, t0: performance.now(), fuoco: near(p, HUD.atk, 1.15) }); return; }\n  else if (x >= VW * .45 && ![...inp.ptr.values()].some(q => q.role === 'aim')) role = 'aim';")
r("p.x = last.clientX; p.y = last.clientY;\n}","p.x = last.clientX; p.y = last.clientY;\n  if (p.role === 'gira') { giraCon(p.x - p.lx, p.y - p.ly); p.lx = p.x; p.ly = p.y; }\n}")
r("  if (p.mouse) { const w = screenToWorld(p.x, p.y)","  if (TRE && G3.on) { if (p.mouse) return { x: Math.sin(VIS.yaw), y: -Math.cos(VIS.yaw), mag: 1 }; const dx = p.x - p.x0, dy = p.y - p.y0, L = Math.hypot(dx, dy), R = HUD.joyR, dead = 14, c = Math.cos(VIS.yaw), n = Math.sin(VIS.yaw); if (L < dead) return null; return { x: dx * c - dy * n, y: dx * n + dy * c, mag: Math.min(1, (L - dead) / (R * 1.1 - dead)) }; }\n  if (p.mouse) { const w = screenToWorld(p.x, p.y)")
r("  const shot = quick ? { auto: true } : v ?","  const shot = quick ? (TRE && G3.on ? tiro(p.role === 'sup') : { auto: true }) : v ?")
r("        const [mx, my] = inp.move(), I","        if (TRE && G3.on) fuocoTenuto();\n        const [mx, my] = inp.move(), I")
# impostazioni
r("  show('sSet');\n}\n","""  if (TRE) { $('box3').hidden = false; $('sAlt').value = save.set.alt; $('sDist').value = save.set.dist; $('sSens').value = save.set.sens; $('sMira').checked = !!save.set.mira; const pre = () => segFill($('sPre'), [['0', 'Alle spalle'], ['0.5', 'Più alta'], ['1', 'Da sopra']], String(+save.set.alt), v => { save.set.alt = +v; $('sAlt').value = v; persist(); pre(); if (match) match.still = ''; }); pre(); $('sAlt').oninput = e => { save.set.alt = +e.target.value; persist(); pre(); if (match) match.still = ''; };
    segFill($('sCam'), [['dito', 'Col dito'], ['sola', 'Gira da sola']], save.set.cam, v => { save.set.cam = v; persist(); }); }
  show('sSet');
}
$('sDist').oninput = e => { save.set.dist = +e.target.value; persist(); if (match) match.still = ''; }; $('sSens').oninput = e => { save.set.sens = +e.target.value; persist(); }; $('sMira').onchange = e => { save.set.mira = e.target.checked; persist(); };
""")
r("  match = { S, me, seed,","  VIS.yaw = 0; VIS.dy = 0; if (TRE) G3.reset();\n  match = { S, me, seed,")
if "PROVA3" not in s:
    r("function pickTeams() {","function pickTeams() {\n  if (TRE && G3.on) return [['lupo', 'lupo', 'lupo'], ['lupo', 'lupo', 'lupo']];   // PROVA3: per ora in 3D c'è solo il Lupo")
r("if (e.type === 'pointerup' && (p.role === 'aim'","if (p.role === 'gira' && p.fuoco && !p.fatto && match) { inp.fire = { v: tiro(false), t: performance.now() }; match.tutAim = 1; } if (e.type === 'pointerup' && (p.role === 'aim'")
r("  // tasto d'attacco: i colpi in canna","  if (TRE && G3.on) mirino(M);\n  // tasto d'attacco: i colpi in canna")
r("function roundRect(x, y, w, h, r) {",open('/home/claude/arena3/terza.js',encoding='utf-8').read()+"\nfunction roundRect(x, y, w, h, r) {")
r("window.__DWA = { DBG,","window.__DWA = { DBG, VIS,")
import re
m=re.search(r" SET0 = \{([^}]*)\}",s);assert m;s=s.replace(m.group(0)," SET0 = {"+m.group(1).rstrip()+", cam: 'dito', alt: 0, dist: 1, sens: 1, mira: true }")
# 3D oppure dall'alto con tutti i cattivi: si decide a inizio partita
s=s.replace("TRE && G3.on","T3()")
r("$('cv').before(G3.canvas);\n","$('cv').before(G3.canvas);\nlet MODO3 = false; const T3 = () => MODO3;   // in 3D (per ora solo il Lupo) o dall'alto: vale per tutta la partita\n")
r("function startMatch(opt = {}) {\n","function startMatch(opt = {}) {\n  MODO3 = !!(TRE && G3.on && save.set.tre !== false);\n")
r("mira: true }","mira: true, tre: true }")
r("    segFill($('sCam'),","    segFill($('sTre'), [['si', '3D · solo Lupo'], ['no', 'Dall\u2019alto · tutti']], save.set.tre === false ? 'no' : 'si', v => { save.set.tre = v === 'si'; persist(); $('solo3').hidden = !save.set.tre; }); $('solo3').hidden = save.set.tre === false;\n    segFill($('sCam'),")
r("  goFull();\n  inp.reset();","  if (MODO3 && save.pick !== 'lupo' && !DEMO) match.toasts.push({ txt: 'In 3D per ora c\u2019è solo il Lupo: gli altri sono in Impostazioni, «Dall\u2019alto»', col: '#ffd35a', t: 0 });\n  goFull();\n  inp.reset();")
open(p+'game.js','w',encoding='utf-8').write(s)
h=open('/home/claude/arena-pup/src/index.html',encoding='utf-8').read()
def q(a,b):
    global h
    assert h.count(a)==1,a[:80];h=h.replace(a,b)
q('<script src="game.js"></script>','<script src="g3-dati.js"></script>\n<script src="g3.js"></script>\n<script src="game.js"></script>')
q('body:not(.match) #cv{visibility:hidden}','body:not(.match) #cv,body:not(.match) #c3{visibility:hidden}\n#c3{position:fixed;inset:0;width:100%;height:100%;display:block;pointer-events:none;background:#7f9ea8}\n.set .due{display:grid;gap:10px}.set .due[hidden]{display:none}')
q('display:block;touch-action:none;background:#14210f}','display:block;touch-action:none}')
q('    <div><h3>Difficoltà dei nemici</h3>','''    <div id="box3" class="due" hidden><h3>Partita</h3><div class="seg" id="sTre" role="group" aria-label="Partita in 3D o dall'alto"></div><p class="muted" style="font-size:13px">In 3D gli altri cattivi arrivano uno alla volta. La scelta vale dalla prossima partita.</p>
      <div id="solo3" class="due"><h3>Visuale in terza persona</h3><div class="seg" id="sPre" role="group" aria-label="Visuale pronta"></div>
      <label>Altezza <input type="range" id="sAlt" min="0" max="1" step="0.02"></label><label>Distanza <input type="range" id="sDist" min="0.7" max="1.7" step="0.05"></label>
      <h3>Telecamera</h3><div class="seg" id="sCam" role="group" aria-label="Telecamera"></div><label>Velocità col dito <input type="range" id="sSens" min="0.4" max="2" step="0.1"></label><label>Mira assistita <input type="checkbox" id="sMira"></label></div></div>
    <div><h3>Difficoltà dei nemici</h3>''')
open(p+'index.html','w',encoding='utf-8').write(h);print('ok')
