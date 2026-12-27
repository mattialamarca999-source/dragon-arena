/* Dragon Arena: il minimo che serve al motore dei disegni di Dragon War (NG) per girare da solo. Luce di giorno fissa. */
const L = { p: 0, N: 0, S: 0, dark: 0, shadow: '#2a2140', amtC: .36, amtB: .55, rimTop: '#fff3c0', rimLava: '#ffb35a', fog: '#f4e2c4' };
let CHAR = true, MODE = 'normal', FLASH = 0, FLASHC = '255,255,255';
const NG_LIGHT = () => L, NG_MODE = () => MODE, NG_FLASH = () => `rgba(${FLASHC},${FLASH})`, NG_CHAR = () => CHAR, NG_FC = () => [FLASHC, FLASH];
let TOUCH_T = -1e9; function inputBusy() { return false; }

const NG = (() => {
let g = null;
let H = 560, WW = 1300, VW = 1300, HOR = 318, LX = 150, CX = 1130, BASE = 400, S = 1, G0 = 372, DY = 150, OY = 0, T = 0, cam = 0, RAW = 0;
const DEP = (x, z) => .78 * Math.sin(Math.PI * Math.max(0, Math.min(1, (x - LX) / (CX - LX)))) + .22 * z;
// ---------- colori ----------
const MC = new Map();
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function mix(a, b, k) { const key = a + b + k; let v = MC.get(key); if (v) return v; const A = hex(a), B = hex(b);
  v = '#' + A.map((x, i) => Math.round(x + (B[i] - x) * k).toString(16).padStart(2, '0')).join(''); if (MC.size > 8000) MC.clear(); MC.set(key, v); return v; }
const dk = (c, k = .5) => mix(c, '#1b1238', k), lt = (c, k = .4) => mix(c, '#fff3d0', k);
// ---------- forme ----------
const E = (x, y, rx, ry, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, 7); return p; };
const SP = s => new Path2D(s);
const PL = a => { const p = new Path2D(); p.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) p.lineTo(a[i], a[i + 1]); p.closePath(); return p; };
function F(p, col, glow) { if (p && p._ob && typeof col === 'string' && !glow) { g.save(); g.filter = `blur(${((col.charCodeAt(3) === 97 ? 15 : 2.6) * S).toFixed(1)}px)`; g.fillStyle = col; g.fill(p); g.restore(); return; }   // ombre larghe e sfumate, rive con il bordo morbido
  if (glow) { g.save(); g.shadowColor = glow; g.shadowBlur = 14; } g.fillStyle = col; g.fill(p); if (glow) g.restore(); }
function L(p, col, w) { g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = col; g.lineWidth = w; g.stroke(p); }
// volume: contorno pulito + colore + luce in alto a sinistra + ombra viola in basso a destra
function V(p, col, cx, cy, r, ow = 2.4) {
  if (p && p._ob && !ow) { g.save(); g.filter = `blur(${(2.6 * S).toFixed(1)}px)`; g.fillStyle = col; g.fill(p); g.restore(); return; }   // la riva dell'ostacolo: bordo morbido
  g.lineJoin = 'round'; if (ow) { g.strokeStyle = dk(col, .7); g.lineWidth = ow * 2; g.stroke(p); }
  g.fillStyle = col; g.fill(p); g.save(); g.clip(p);
  const gr = g.createRadialGradient(cx - r * .45, cy - r * .55, r * .05, cx, cy, r * 1.25);
  gr.addColorStop(0, 'rgba(255,244,214,.44)'); gr.addColorStop(.5, 'rgba(255,244,214,0)'); gr.addColorStop(1, 'rgba(27,14,60,.5)');
  g.fillStyle = gr; g.fillRect(cx - r * 2.2, cy - r * 2.2, r * 4.4, r * 4.4); g.restore();
}
function rim(p, col = 'rgba(255,196,120,.6)', w = 3) { g.save(); g.clip(p); g.translate(w * .5, w * .4); g.strokeStyle = col; g.lineWidth = w; g.stroke(p); g.restore(); }
function seg(x1, y1, x2, y2, w, col) {
  g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2);
  g.strokeStyle = dk(col, .7); g.lineWidth = w + 4.8; g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke();
  g.beginPath(); g.moveTo(x1 - w * .2, y1 - w * .2); g.lineTo(x2 - w * .2, y2 - w * .2); g.strokeStyle = 'rgba(255,244,214,.3)'; g.lineWidth = w * .38; g.stroke();
}
function leg(hx, hy, l1, l2, w, o, off, col, shoe, amp = .55) {
  const p = o.ph + off, a = o.walking ? Math.sin(p) * amp : 0, bend = o.walking ? Math.max(0, Math.cos(p)) * .8 : .04;
  const kx = hx + Math.sin(a) * l1, ky = hy + Math.cos(a) * l1, fx = kx + Math.sin(a - bend) * l2, fy = ky + Math.cos(a - bend) * l2;
  seg(hx, hy, kx, ky, w, col); seg(kx, ky, fx, fy, w * .85, col); V(E(fx + w * .4, fy, w * 1.05, w * .55), shoe, fx, fy, w);
}
function arm(sx, sy, l1, l2, w, a, b, col) {
  const ex = sx + Math.cos(a) * l1, ey = sy + Math.sin(a) * l1, hx = ex + Math.cos(a + b) * l2, hy = ey + Math.sin(a + b) * l2;
  seg(sx, sy, ex, ey, w, col); seg(ex, ey, hx, hy, w * .85, col); return [hx, hy, a + b];
}
function eye(x, y, r, col, bl, glow) { const ry = r * Math.max(.12, bl); F(E(x, y, r + 1.3, ry + 1.3), '#1b1238'); F(E(x, y, r, ry), col, glow);
  if (bl > .4) { F(E(x + r * .28, y, r * .36, ry * .62), '#1b1238'); F(E(x - r * .3, y - ry * .38, r * .26, r * .26), '#fff'); } }
const swing = a => a < 0 ? 0 : a < .45 ? Math.sin(a / .45 * Math.PI / 2) : a < .6 ? 1 - (a - .45) / .15 * 1.4 : -.4 * (1 - (a - .6) / .4);
const atHand = (h, rot, fn) => { g.save(); g.translate(h[0], h[1]); g.rotate(h[2] + Math.PI / 2 + rot); fn(); g.restore(); };
// ---------- facce: due occhi, sopracciglia e bocca che cambiano con l'umore (0 fermo, 1 marcia, 2 carica il colpo, 3 urla, 4 colpito) ----------
function eyes(o, skin, list, iris) {
  for (const [x, y, r, d] of list) {
    if (o.mood === 4) { L(SP(`M${x - d * r},${y - r * .7} L${x + d * r * .6},${y} L${x - d * r},${y + r * .7}`), '#1b1238', Math.max(1.6, r * .5)); continue; }
    const op = o.blink < .5 ? .1 : o.mood === 3 ? 1.12 : 1, ry = r * 1.12 * op, p = E(x, y, r, ry);
    L(p, '#1b1238', 2.4); F(p, '#fffdf4'); if (op < .3) continue;
    g.save(); g.clip(p); F(E(x + r * .28, y + r * .05, r * .64, r * .64), iris); F(E(x + r * .36, y + r * .05, r * .32, r * .32), '#1b1238'); F(E(x + r * .02, y - r * .34, r * .26, r * .26), '#fff');
    if (o.mood >= 1 && o.mood <= 3) { const a = y - r * (.82 - d * .3), b = y - r * (.82 + d * .3) + (o.mood === 3 ? -r * .2 : 0) + r * .2; F(PL([x - r * 1.5, y - r * 2, x + r * 1.5, y - r * 2, x + r * 1.5, b, x - r * 1.5, a]), skin); L(SP(`M${x - r * 1.5},${a} L${x + r * 1.5},${b}`), '#1b1238', 1.5); }
    g.restore();
  }
}
function brows(o, list, col, w) {
  for (const [x, y, len, d] of list) { const a = (o.mood === 4 ? -.4 : o.mood === 0 ? .12 : o.mood === 3 ? .5 : .4) * d, up = o.mood === 3 ? -1.2 : o.mood === 4 ? -1 : 0, c = Math.cos(a) * len / 2, s = Math.sin(a) * len / 2;
    L(SP(`M${x - c},${y - s + up} L${x + c},${y + s + up}`), col, w); }
}
function mouth(o, x, y, w, op = {}) {
  const ink = '#1b1238', m = o.mood;
  if (m === 3) { const h = w * .62, p = SP(`M${x - w / 2},${y - 1} Q${x},${y - 3} ${x + w / 2},${y - 1} Q${x + w / 2},${y + h} ${x},${y + h} Q${x - w / 2},${y + h} ${x - w / 2},${y - 1}Z`);
    L(p, ink, 2.4); F(p, '#5a1220'); g.save(); g.clip(p); F(E(x, y + h, w * .34, h * .42), '#f07a8a'); F(SP(`M${x - w / 2},${y - 3} L${x + w / 2},${y - 3} L${x + w / 2},${y + 1.6} L${x - w / 2},${y + 1.6}Z`), '#fffdf4'); g.restore(); }
  else if (m === 2) { const h = w * .36, p = SP(`M${x - w / 2},${y} Q${x},${y - 1.5} ${x + w / 2},${y} L${x + w / 2 - 1},${y + h} Q${x},${y + h + 1} ${x - w / 2 + 1},${y + h}Z`); L(p, ink, 2.2); F(p, '#fffdf4'); for (let i = 1; i < 4; i++) L(SP(`M${x - w / 2 + w * i / 4},${y} L${x - w / 2 + w * i / 4},${y + h}`), ink, 1); L(SP(`M${x - w / 2},${y + h / 2} L${x + w / 2},${y + h / 2}`), ink, 1); }
  else if (m === 4) L(SP(`M${x - w / 2},${y + 2} Q${x - w / 4},${y - 2} ${x},${y + 2} Q${x + w / 4},${y + 5} ${x + w / 2},${y + 1}`), ink, 1.9);
  else if (m === 1) L(SP(`M${x - w / 2},${y + 1.4} Q${x},${y - 1} ${x + w / 2},${y + 1}`), ink, 1.9);
  else { L(SP(`M${x - w / 2},${y} Q${x},${y + w * .34} ${x + w / 2},${y - 1.6}`), op.lips || ink, op.lips ? 2.4 : 1.9); if (op.fang) F(PL([x - 1, y + 1.6, x + 2.4, y + 1.4, x + .8, y + 5]), '#fffdf4'); }
}
// ---------- facce varie: occhi, sopracciglia e bocche con stili diversi per ogni personaggio ----------
const INK = '#1b1238';
function eyesX(o, skin, list, st, col = '#2a1a3a') {             // st: almond, lashes, slit, lidded, wide, beady, glow
  for (const [x, y, r, d] of list) {
    const ang = o.mood === 0 ? 0 : o.mood === 4 ? -.5 : o.mood === 3 ? .35 : .6;
    if (o.mood === 4 && st !== 'glow') { L(SP(`M${x - d * r},${y - r * .6} Q${x},${y - r * .1} ${x + d * r * .7},${y} Q${x},${y + r * .2} ${x - d * r},${y + r * .6}`), INK, Math.max(1.4, r * .42)); continue; }
    const bl = o.blink < .5;
    if (st === 'beady') { if (bl) { L(SP(`M${x - r},${y} L${x + r},${y}`), INK, 1.4); continue; } F(E(x, y, r * .7, r * .8), INK); F(E(x - r * .2, y - r * .3, r * .24, r * .24), '#fff'); continue; }
    if (st === 'glow') { const p = SP(`M${x - r},${y + d * ang * r * .3} Q${x},${y - r * (1 - ang * .5)} ${x + r},${y - d * ang * r * .3} Q${x},${y + r * .7} ${x - r},${y + d * ang * r * .3}Z`); glowB(x, y, r * 3, 'rgba(255,220,90,.55)'); F(p, bl ? 'rgba(0,0,0,0)' : col, col); if (bl) L(SP(`M${x - r},${y} L${x + r},${y}`), col, 1.2); continue; }
    const lens = (rx, ry) => SP(`M${x - rx},${y} Q${x - rx * .2},${y - ry * 1.5} ${x + rx},${y - ry * .2} Q${x + rx * .3},${y + ry * 1.1} ${x - rx},${y}Z`);
    let p; const wide = st === 'wide' ? 1.25 : 1;
    if (st === 'almond' || st === 'lashes' || st === 'slit') p = d > 0 ? lens(r * 1.15, r * .8) : SP(`M${x + r * 1.15},${y} Q${x + r * .23},${y - r * 1.2} ${x - r * 1.15},${y - r * .16} Q${x - r * .35},${y + r * .88} ${x + r * 1.15},${y}Z`);
    else p = E(x, y, r * wide, r * 1.08 * wide);
    if (bl) { L(SP(`M${x - r},${y} Q${x},${y + r * .4} ${x + r},${y}`), INK, 1.6); if (st === 'lashes') L(SP(`M${x + d * r},${y} l${d * 2.4},-2`), INK, 1.1); continue; }
    L(p, INK, 2.2); F(p, st === 'slit' ? col : '#fffdf4');
    g.save(); g.clip(p);
    if (st === 'slit') { const n = o.mood === 3 ? .1 : o.mood === 2 ? .14 : .2; F(E(x + d * r * .1, y, r * n, r * .9), INK); F(E(x - r * .35, y - r * .3, r * .22, r * .18), 'rgba(255,255,255,.8)'); }
    else if (st === 'wide') { F(E(x + d * r * .2, y, r * .34, r * .34), col); F(E(x + d * r * .22, y, r * .16, r * .16), INK); for (const a of [2.4, 3.4, 4]) L(SP(`M${x + Math.cos(a) * r * 1.2},${y + Math.sin(a) * r * 1.2} l${-Math.cos(a) * r * .5},${-Math.sin(a) * r * .5}`), 'rgba(220,40,40,.6)', .8); }
    else { const pr = st === 'lashes' ? .6 : .58; F(E(x + d * r * .22, y + r * .1, r * pr, r * pr * 1.05), col); F(E(x + d * r * .26, y + r * .1, r * .28, r * .3), INK); F(E(x - r * .1, y - r * .25, r * .22, r * .22), '#fff'); }
    const lidY = st === 'lidded' ? y - r * (o.mood === 3 ? .4 : .05) : y - r * (1.1 - (o.mood >= 1 && o.mood <= 3 ? .45 : 0));
    if (st === 'lidded' || (o.mood >= 1 && o.mood <= 3)) { const a2 = lidY - d * ang * r * .45, b2 = lidY + d * ang * r * .45; F(PL([x - r * 1.6, y - r * 2.2, x + r * 1.6, y - r * 2.2, x + r * 1.6, b2, x - r * 1.6, a2]), skin); L(SP(`M${x - r * 1.6},${a2} L${x + r * 1.6},${b2}`), INK, st === 'lidded' ? 2 : 1.4); }
    g.restore();
    if (st === 'lashes') for (let i = 0; i < 3; i++) L(SP(`M${x + d * r * (.7 + i * .22)},${y - r * (.55 - i * .2)} l${d * (2.6 + i * .4)},${-2.4 + i * .8}`), INK, 1.1);
  }
}
function browsX(o, list, col, w, st = 'arch') {                  // st: arch (curva), thick (dritta e grossa), bushy (a ciuffi)
  for (const [x, y, len, d] of list) {
    const a = (o.mood === 4 ? -.45 : o.mood === 0 ? .08 : o.mood === 3 ? .55 : .42) * d, up = o.mood === 3 ? -1.4 : o.mood === 4 ? -1.2 : 0, c = Math.cos(a) * len / 2, s = Math.sin(a) * len / 2;
    if (st === 'arch') L(SP(`M${x - c},${y - s + up + 1} Q${x},${y - len * .32 + up + (o.mood >= 1 && o.mood <= 3 ? len * .25 : 0)} ${x + c},${y + s + up + 1}`), col, w);
    else if (st === 'bushy') for (let i = 0; i < 4; i++) { const k = i / 3, px = x - c + 2 * c * k, py = y - s + 2 * s * k + up; L(SP(`M${px},${py + 1.4} l${d * 1.6},-3`), col, w); }
    else { const p = SP(`M${x - c},${y - s + up - w * .3} L${x + c},${y + s + up - w * .3} L${x + c},${y + s + up + w * .4} L${x - c},${y - s + up + w * .5}Z`); L(p, col, w * .8); F(p, col); }
  }
}
function mouthX(o, x, y, w, st = 'smile', op = {}) {            // st: smirk, grin, sharp, frown, snarl, oh, gap, pout
  const m = o.mood, ink = op.lips || INK, lw = op.lips ? 2.4 : 1.9, hw = w / 2;
  const cave = (pts, tongue = 1) => { const p = SP(pts); L(p, INK, 2.2); F(p, '#5a1220'); if (tongue) { g.save(); g.clip(p); F(E(x, y + w * .55, w * .3, w * .22), '#f07a8a'); g.restore(); } return p; };
  const zig = (x0, x1, yy, n, h, dir) => { let s = `M${x0},${yy}`; for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * (i + .5) / n, b = x0 + (x1 - x0) * (i + 1) / n; s += ` L${a},${yy + h * dir} L${b},${yy}`; } return s + 'Z'; };
  if (m === 4) { if (st === 'oh') { L(E(x, y + 1, w * .22, w * .16), INK, 1.8); return; } L(SP(`M${x - hw},${y + 1} L${x - hw * .5},${y - 1} L${x},${y + 1.4} L${x + hw * .5},${y - 1} L${x + hw},${y + 1}`), INK, 1.8); return; }
  if (m === 3) {
    if (st === 'oh') { cave(`M${x},${y - 2} Q${x + w * .4},${y - 2} ${x + w * .4},${y + w * .35} Q${x + w * .4},${y + w * .8} ${x},${y + w * .8} Q${x - w * .4},${y + w * .8} ${x - w * .4},${y + w * .35} Q${x - w * .4},${y - 2} ${x},${y - 2}Z`); return; }
    if (st === 'smirk' || st === 'snarl') { const p = cave(`M${x - hw},${y + 1} Q${x},${y - 1} ${x + hw},${y - 3} Q${x + hw * .8},${y + w * .5} ${x},${y + w * .45} Q${x - hw * .7},${y + w * .35} ${x - hw},${y + 1}Z`); g.save(); g.clip(p); F(SP(zig(x - hw, x + hw, y - 3, 4, 3, 1)), '#fffdf4'); g.restore(); return; }
    if (st === 'sharp') { const p = cave(`M${x - hw},${y} L${x + hw},${y - 1} L${x + hw * .7},${y + w * .6} L${x - hw * .7},${y + w * .6}Z`, 0); g.save(); g.clip(p); F(SP(zig(x - hw, x + hw, y - 1, 5, 4, 1)), '#fffdf4'); F(SP(zig(x - hw, x + hw, y + w * .6, 4, -3.4, 1)), '#fffdf4'); g.restore(); return; }
    if (st === 'frown') { const p = cave(`M${x - hw * .8},${y} L${x + hw * .8},${y} L${x + hw},${y + w * .65} Q${x},${y + w * .75} ${x - hw},${y + w * .65}Z`); g.save(); g.clip(p); F(SP(`M${x - hw},${y - 1} L${x + hw},${y - 1} L${x + hw},${y + 2.2} L${x - hw},${y + 2.2}Z`), '#fffdf4'); g.restore(); return; }
    if (st === 'gap') { cave(`M${x - hw},${y} Q${x},${y - 2} ${x + hw},${y} Q${x + hw},${y + w * .55} ${x},${y + w * .55} Q${x - hw},${y + w * .55} ${x - hw},${y}Z`); F(SP(`M${x - 1},${y - .6} L${x + 2.4},${y - .6} L${x + 1.6},${y + 3.4} L${x - .4},${y + 3.4}Z`), '#e8dcb0'); return; }
    if (st === 'pout') { cave(`M${x - hw * .7},${y} Q${x},${y - 1.6} ${x + hw * .7},${y} Q${x + hw * .6},${y + w * .45} ${x},${y + w * .5} Q${x - hw * .6},${y + w * .45} ${x - hw * .7},${y}Z`); if (op.lips) L(SP(`M${x - hw * .7},${y} Q${x},${y - 1.6} ${x + hw * .7},${y} Q${x + hw * .6},${y + w * .45} ${x},${y + w * .5} Q${x - hw * .6},${y + w * .45} ${x - hw * .7},${y}Z`), op.lips, 1.8); return; }
    const p = cave(`M${x - hw},${y - 1} Q${x},${y - 3} ${x + hw},${y - 1} Q${x + hw},${y + w * .62} ${x},${y + w * .62} Q${x - hw},${y + w * .62} ${x - hw},${y - 1}Z`); g.save(); g.clip(p); F(SP(`M${x - hw},${y - 3} L${x + hw},${y - 3} L${x + hw},${y + 1.6} L${x - hw},${y + 1.6}Z`), '#fffdf4'); g.restore(); return;
  }
  if (m === 2) {
    if (st === 'oh') { L(E(x, y + 1, w * .18, w * .14), INK, 1.8); return; }
    if (st === 'sharp') { const p = SP(zig(x - hw, x + hw, y, 5, 3, 1)); L(SP(`M${x - hw},${y} L${x + hw},${y}`), INK, 1.4); F(p, '#fffdf4'); L(p, INK, 1); const q = SP(zig(x - hw * .9, x + hw * .9, y + 4, 4, -3, 1)); F(q, '#fffdf4'); L(q, INK, 1); return; }
    const sm = st === 'smirk' || st === 'snarl'; const h = w * .34, p = SP(`M${x - hw},${y + (sm ? 1.4 : 0)} Q${x},${y - 1.5} ${x + hw},${y - (sm ? 1.6 : 0)} L${x + hw - 1},${y + h - (sm ? 1 : 0)} Q${x},${y + h + 1} ${x - hw + 1},${y + h + (sm ? 1 : 0)}Z`);
    L(p, INK, 2); F(p, '#fffdf4'); for (let i = 1; i < 4; i++) L(SP(`M${x - hw + w * i / 4},${y - 1} L${x - hw + w * i / 4},${y + h + 1}`), INK, .9); if (op.lips) L(p, op.lips, 1.6); return;
  }
  const walk = m === 1;
  if (st === 'smirk') { L(SP(`M${x - hw},${y + 1} Q${x},${y + 1.6} ${x + hw},${y - (walk ? 1 : 2.6)}`), ink, lw); L(SP(`M${x + hw},${y - (walk ? 1 : 2.6)} l1.2,-.6`), ink, 1.2); return; }
  if (st === 'grin') { if (walk) { L(SP(`M${x - hw},${y} Q${x},${y + 2} ${x + hw},${y}`), ink, lw); return; } const p = SP(`M${x - hw},${y - 1} Q${x},${y + 1} ${x + hw},${y - 1} Q${x + hw * .7},${y + w * .38} ${x},${y + w * .4} Q${x - hw * .7},${y + w * .38} ${x - hw},${y - 1}Z`); L(p, INK, 2); F(p, '#fffdf4'); L(SP(`M${x - hw * .9},${y + w * .16} Q${x},${y + w * .28} ${x + hw * .9},${y + w * .16}`), INK, .9); for (const k of [-.5, 0, .5]) L(SP(`M${x + hw * k},${y + .4} L${x + hw * k},${y + w * .36}`), INK, .8); return; }
  if (st === 'sharp') { const p = SP(zig(x - hw, x + hw, y, 5, 2.6, 1)); L(SP(`M${x - hw},${y} Q${x},${y + (walk ? 0 : 2)} ${x + hw},${y - 1}`), INK, 1.6); F(p, '#fffdf4'); L(p, INK, .9); return; }
  if (st === 'frown') { L(SP(`M${x - hw},${y + 2.4} Q${x},${y - (walk ? 1 : 2.4)} ${x + hw},${y + 2.4}`), ink, lw); if (!walk) L(SP(`M${x - 1},${y + 4.4} L${x + 1.6},${y + 4.4}`), INK, 1); return; }
  if (st === 'snarl') { L(SP(`M${x - hw},${y + 1} L${x},${y + 1} Q${x + hw * .5},${y - 2} ${x + hw},${y}`), ink, lw); F(PL([x + hw * .2, y, x + hw * .45, y + 3.6, x + hw * .6, y - .4]), '#fffdf4'); L(PL([x + hw * .2, y, x + hw * .45, y + 3.6, x + hw * .6, y - .4]), INK, .8); return; }
  if (st === 'oh') { const p = E(x, y + 1, w * .16, w * (walk ? .12 : .2)); L(p, INK, 1.8); F(p, '#3a1020'); return; }
  if (st === 'gap') { L(SP(`M${x - hw},${y} Q${x - hw * .4},${y + 2} ${x},${y + .6} Q${x + hw * .4},${y - 1} ${x + hw},${y + 1}`), ink, lw); F(SP(`M${x - 2.4},${y + .6} L${x},${y + .4} L${x - .8},${y + 3.6}Z`), '#e8dcb0'); F(SP(`M${x + 2},${y + .2} L${x + 4},${y - .2} L${x + 3.4},${y - 3}Z`), '#e8dcb0'); return; }
  if (st === 'pout') { const p = SP(`M${x - hw * .6},${y} Q${x - hw * .3},${y - 1.8} ${x},${y - .6} Q${x + hw * .3},${y - 1.8} ${x + hw * .6},${y} Q${x},${y + 2.6} ${x - hw * .6},${y}Z`); F(p, op.lips || '#c8304a'); L(p, INK, 1); return; }
  L(SP(`M${x - hw},${y} Q${x},${y + (walk ? 1 : w * .34)} ${x + hw},${y - 1.6}`), ink, lw);
}
const bobOf = (o, k = 3) => o.walking ? -Math.abs(Math.sin(o.ph)) * k * 1.3 : Math.sin(o.t * 5) * k * .4;

const DRAW = {
  goblin(o, v = 0) {
    const sk = '#8cc94f', cl = '#7c4a2a', red = v ? '#3f7fd0' : '#d8443a', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o), sw = Math.sin(o.ph), fl = Math.sin(o.t * 6 + o.ph) * 3;
    g.save(); g.translate(0, b); arm(-5, -40, 9, 9, 4.6, 1.7 + sw * .8 * w + u * .5, -.6, dk(sk, .28)); g.restore();
    leg(-4, -22, 11, 11, 5, o, Math.PI, dk(sk, .25), '#33261f', .75); leg(4, -22, 11, 11, 5, o, 0, sk, '#4a362a', .75);
    g.save(); g.translate(0, b); g.rotate(.06 + w * .12);
    V(SP(`M-6,-46 Q-18,${-47 + fl} -27,${-39 + fl} Q-17,${-40 + fl * .6} -7,-40Z`), red, -15, -42, 11, 2);
    V(SP('M-9,-46 Q0,-52 9,-45 L11,-22 Q0,-15 -11,-22Z'), cl, 0, -34, 18);
    L(SP('M-3,-44 L-1,-30 M3,-44 L2,-30'), dk(cl, .4), 1.2);
    F(SP('M-11,-28 L11,-28 L11,-24 L-11,-24Z'), '#33201a'); F(E(3, -26, 2.6, 2.6), '#f2c14e'); V(E(-7, -21, 4, 4.6), '#a8743e', -7, -21, 5, 1.6);
    V(SP('M-10,-47 Q0,-53 10,-46 L9,-41 Q0,-45 -9,-41Z'), red, 0, -46, 10, 2);
    g.save(); g.translate(3, -61); g.rotate(Math.sin(o.t * 2.3) * .06 - sw * .06 * w + (o.mood === 3 ? .12 : o.mood === 4 ? -.2 : 0));
    V(SP('M-10,-4 Q-30,-22 -37,-9 Q-24,-2 -11,5Z'), dk(sk, .2), -22, -8, 14);
    V(SP('M-15,-2 Q-15,-16 0,-17 Q16,-16 17,-1 Q18,11 6,15 Q-8,16 -14,8Z'), sk, 0, -2, 19);
    g.save(); g.translate(-10, -3); g.rotate(Math.sin(o.t * 3.1) * .1 - (o.mood === 4 ? .5 : 0) + (o.mood === 3 ? .25 : 0));
    V(SP('M2,-3 Q-12,-26 -25,-19 Q-14,-6 0,6Z'), sk, -10, -10, 14); F(SP('M-2,-4 Q-12,-18 -19,-16 Q-12,-7 -3,1Z'), 'rgba(240,120,110,.5)'); g.strokeStyle = '#f2c14e'; g.lineWidth = 1.8; g.beginPath(); g.arc(-15, -9, 3, 0, 7); g.stroke(); g.restore();
    V(SP('M-5,-16 Q-4,-27 5,-25 Q2,-21 6,-16Z'), '#33261f', 0, -20, 7, 1.8);
    if (v) { V(SP('M-15,-5 Q-14,-21 1,-21 Q15,-20 18,-7 Q6,-12 -15,-5Z'), '#8a5a34', 1, -12, 16); L(SP('M-12,-8 Q2,-14 16,-8'), '#5a3a20', 1.4); V(SP('M-8,-17 Q-20,-30 -24,-22 Q-16,-20 -9,-14Z'), '#e0483a', -15, -21, 8, 1.6); }
    eyes(o, sk, [[0, -4, 5.2, 1], [11.5, -4.5, 4.2, -1]], '#ffcf2a'); brows(o, [[0, -11.5, 10, 1], [11.5, -11, 8, -1]], '#2a3a1a', 2.6);
    V(SP('M6,0 Q17,-3 23,4 Q15,8 6,5Z'), lt(sk, .1), 14, 2, 9, 2); F(E(18.5, 3.6, 1.3, 1), dk(sk, .5));
    F(E(-7, 5, 3.6, 2.2), 'rgba(240,110,80,.35)'); mouthX(o, 6, 9, 13, 'grin', { fang: 1 });
    g.restore();
    if (v) { const dr = o.atk < 0 ? 0 : o.atk < .5 ? o.atk / .5 : 0, h = arm(5, -43, 9, 9, 4.6, -.25, .1, sk), px = h[0] - 4 - dr * 12, py = h[1] - 6;
      g.save(); g.translate(h[0], h[1]); seg(0, 3, 0, 12, 3, '#7a4a2a'); seg(0, 3, -5, -11, 2.6, '#7a4a2a'); seg(0, 3, 6, -11, 2.6, '#7a4a2a'); g.restore();
      L(SP(`M${h[0] - 5},${h[1] - 11} L${px},${py} L${h[0] + 6},${h[1] - 11}`), '#c08a5a', 1.6); if (dr > 0) V(E(px, py, 2.6, 2.6), '#b8b4c4', px, py, 3, 1.2);
      V(E(px - 2, py + 1, 3.4, 3.4), sk, px, py, 4, 1.4); } else {
    const h = arm(5, -43, 9, 9, 4.6, 1.0 - 1.9 * u, -.45, sk);
    atHand(h, -.8, () => { F(SP('M-4.5,-3 L4.5,-3 L4.5,-.5 L-4.5,-.5Z'), '#6a4a22'); V(SP('M-2.6,-3 Q-4.5,-15 1,-25 Q5.5,-14 2.6,-3Z'), '#e3e9f4', 0, -13, 12, 2); L(SP('M0,-5 L.6,-20'), 'rgba(120,140,180,.6)', 1); V(E(0, 1.5, 3, 3.4), '#5a3a20', 0, 1, 3, 1.6); }); }
    g.restore();
  },
  orco(o) {
    const sk = '#7fa262', lea = '#6a4228', met = '#aeb6c6', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 4), sw = Math.sin(o.ph);
    g.save(); g.translate(0, b); const hb = arm(-12, -80, 17, 16, 9, 1.8 + sw * .5 * w + u * .3, -.5, dk(sk, .3)); V(E(hb[0], hb[1], 6.5, 6.5), dk(sk, .3), hb[0], hb[1], 7, 2); g.restore();
    leg(-8, -40, 20, 20, 9.5, o, Math.PI, dk(sk, .26), '#2e2420', .55); leg(8, -40, 20, 20, 9.5, o, 0, sk, '#40302a', .55);
    g.save(); g.translate(0, b); g.rotate(.05 + w * .07 + sw * .03 * w);
    V(SP('M-25,-88 Q0,-100 26,-86 Q30,-66 17,-42 Q0,-34 -17,-42 Q-30,-66 -25,-88Z'), sk, 0, -66, 36);
    L(SP('M2,-80 Q10,-70 2,-62'), dk(sk, .35), 2); L(SP('M4,-58 Q10,-52 4,-47'), dk(sk, .35), 1.8); L(SP('M-14,-74 L-6,-70 M-13,-70 L-7,-73'), dk(sk, .45), 1.4);
    V(SP('M-19,-46 L19,-46 L21,-30 L8,-22 L0,-30 L-9,-22 L-21,-30Z'), lea, 0, -36, 22);
    F(SP('M-20,-49 L20,-49 L20,-43 L-20,-43Z'), '#2e1e16'); V(E(3, -46, 5, 5), '#efe6d2', 3, -46, 5, 1.6); F(E(1.6, -47, 1.2, 1.4), '#1b1238'); F(E(4.6, -47, 1.2, 1.4), '#1b1238');
    V(SP('M-30,-92 Q-20,-106 -4,-98 L-10,-80 Q-24,-76 -30,-92Z'), met, -17, -92, 16); V(PL([-22, -100, -19, -116, -13, -101]), '#e3e9f4', -18, -106, 8, 2);
    g.save(); g.translate(7, -105); g.rotate(Math.sin(o.t * 1.9) * .05 - sw * .05 * w + (o.mood === 3 ? .14 : o.mood === 4 ? -.2 : 0)); g.scale(1.18, 1.18);
    V(SP('M-12,-4 Q-21,-11 -23,-2 Q-17,2 -11,3Z'), dk(sk, .15), -17, -3, 6, 2); g.strokeStyle = '#f2c14e'; g.lineWidth = 1.6; g.beginPath(); g.arc(-19, 2, 2.6, 0, 7); g.stroke();
    V(SP('M-3,-17 Q0,-27 8,-24 Q5,-21 8,-17Z'), '#2a2228', 2, -21, 7, 1.8);
    V(SP('M-14,-8 Q-12,-19 2,-19 Q16,-18 17,-4 Q20,8 10,14 Q-4,17 -12,10 Q-16,2 -14,-8Z'), sk, 1, -3, 18);
    L(SP('M-9,-1 L-3,3 M-9,3 L-4,6'), '#c8443a', 1.8);
    eyes(o, sk, [[1, -7, 4, 1], [11, -7, 3.4, -1]], '#ffa62a'); brows(o, [[1, -12.6, 9.5, 1], [11, -12.4, 8, -1]], '#26301c', 3.4);
    L(SP('M-4,-14 L-1,-2'), dk(sk, .45), 1.3);
    V(SP('M-3,3 Q8,-1 18,4 Q19,14 8,15 Q-3,14 -3,3Z'), lt(sk, .12), 8, 8, 11, 1.8);
    F(E(5, 1.6, 1.2, .9), dk(sk, .55)); F(E(9.5, 1.6, 1.2, .9), dk(sk, .55));
    mouthX(o, 7.5, 7, 15, 'grin');
    for (const x of [0.5, 14.5]) V(SP(`M${x - 2.6},10 L${x},-1 L${x + 2.6},10Z`), '#fff6e0', x, 5, 5, 1.5);
    g.restore();
    const h = arm(15, -82, 17, 16, 9.5, .95 - 1.9 * u, -.4, sk);
    atHand(h, -.55, () => { V(SP('M-4,6 L-3.4,-22 Q-11,-30 -9,-46 Q0,-56 9,-46 Q11,-30 3.4,-22 L4,6Z'), '#8a5a30', 0, -30, 26);
      for (const y of [-28, -40]) F(SP(`M-9.5,${y} L9.5,${y} L9.5,${y + 4} L-9.5,${y + 4}Z`), '#5a6274');
      for (const [x, y, a] of [[-10, -36, -1.4], [10, -34, 1.4], [0, -53, 0]]) { g.save(); g.translate(x, y); g.rotate(a); V(PL([-3, 0, 0, -9, 3, 0]), '#e3e9f4', 0, -4, 6, 1.6); g.restore(); } });
    V(E(h[0], h[1], 7, 7), sk, h[0], h[1], 7, 2); F(SP('M10,-70 L20,-66 L19,-61 L9,-65Z'), '#2e1e16');
    V(E(-2, -86, 9, 8), met, -2, -86, 9, 2);
    g.restore();
  },
  strega(o) {
    const dr = '#5b2f92', dr2 = '#7a45b8', sk = '#cfe3b0', hair = '#2a1c3a', u = o.u, fl = Math.sin(o.t * 2.6) * 4 - 7;
    const sw = Math.sin(o.t * 3 + o.ph * .6) * (o.walking ? 5 : 3);
    g.save(); g.translate(0, fl); g.rotate(.04 + (o.walking ? .06 : 0) + Math.sin(o.t * 1.3) * .02);
    V(SP(`M-6,-80 Q-22,-70 ${-30 + sw},-52 Q${-36 + sw},-36 ${-26 + sw * 1.4},-26 Q-14,-46 -4,-58Z`), hair, -18, -54, 22);
    V(SP(`M-7,-78 Q2,-84 9,-77 Q10,-58 14,-40 Q22,-16 ${24 + sw * .6},4 Q12,${9 + sw * .3} 0,5 Q-12,${9 - sw * .3} ${-22 + sw * .6},3 Q-18,-20 -11,-42 Q-8,-60 -7,-78Z`), dr, 0, -36, 42);
    F(SP(`M3,-50 Q10,-24 ${14 + sw * .5},3 Q8,6 4,4 Q4,-20 -1,-44Z`), dr2); L(SP(`M-8,-24 Q-10,-8 ${-12 + sw * .5},3`), dk(dr, .3), 1.6);
    for (const [x, y] of [[-6, -14], [12, -10], [2, -28]]) F(SP(`M${x},${y - 3} L${x + 1},${y - 1} L${x + 3},${y} L${x + 1},${y + 1} L${x},${y + 3} L${x - 1},${y + 1} L${x - 3},${y} L${x - 1},${y - 1}Z`), '#f2d27a');
    F(SP('M-11,-52 Q0,-47 12,-51 L13,-46 Q0,-42 -11,-47Z'), '#f2b84a'); F(E(2, -47, 3, 3.4), '#7af0c0', '#7af0c0');
    arm(-5, -72, 11, 10, 4.2, 2.0 - u * .5, -.5 - u * .6, dk(dr, .2));
    g.save(); g.translate(3, -91); g.rotate(Math.sin(o.t * 1.7) * .05 + (o.mood === 3 ? .12 : o.mood === 4 ? -.2 : 0)); g.scale(1.2, 1.2);
    V(SP('M-8,-6 Q-11,-1 -7,3 Q-4,10 3,11 Q9,11 11,4 Q12,-3 9,-8 Q0,-12 -8,-6Z'), sk, 1, 0, 12);
    eyesX(o, sk, [[0, -2, 3.5, 1], [7.4, -2.2, 2.9, -1]], 'lashes', '#8ee03a'); brows(o, [[0, -7, 7, 1], [7.4, -7, 5.5, -1]], hair, 1.7);
    L(SP('M-3.4,-3.6 L-5.4,-5.2 M-3.6,-1.6 L-5.8,-2'), hair, 1.1);
    V(SP('M3.4,-1 Q10,2 12.5,5.4 Q8,5.6 4,3.6Z'), lt(sk, .1), 8, 3, 5, 1.6); F(E(-2.4, 3.4, 2.4, 1.5), 'rgba(190,90,170,.4)'); F(E(-4.6, 6, .9, .9), dk(sk, .45));
    mouthX(o, 4.5, 7, 7.5, 'smirk', { lips: '#a81e4a' });
    V(SP('M-9,-5 Q-13,6 -9,13 Q-6,5 -6.5,-5Z'), hair, -9, 4, 9, 1.8);
    V(SP('M-21,-5 Q0,-13 22,-6 Q24,-2 20,0 Q0,-6 -19,1 Q-24,-1 -21,-5Z'), dk(dr, .25), 0, -5, 22);
    V(SP(`M-10,-7 Q-6,-26 2,-38 Q${6 + sw * .6},-46 ${-6 + sw},-50 Q${10 + sw},-52 12,-40 Q13,-22 11,-8 Q0,-11 -10,-7Z`), dr, 1, -24, 24);
    F(SP('M-10,-9 Q0,-13 11,-10 L11.4,-15 Q0,-18 -8.6,-14Z'), '#f2b84a'); F(SP('M-1,-17.4 L4,-17.4 L4,-11.8 L-1,-11.8Z'), '#fff3d0');
    g.restore();
    const h = arm(6, -72, 11, 10, 4.4, .5 - 1.4 * u, -.3, dr);
    g.save(); g.translate(h[0], h[1]); g.rotate(.12 + u * .55 + Math.sin(o.t * 2) * .04);
    seg(0, 34, 0, -34, 3.2, '#6a4426'); const pulse = 1 + Math.sin(o.t * 5) * .12 + Math.max(0, u) * .7;
    V(SP('M-7,-36 Q-10,-48 0,-54 Q-4,-44 0,-38Z'), '#6a4426', -4, -44, 8, 1.6); V(SP('M7,-36 Q10,-48 0,-54 Q4,-44 0,-38Z'), '#6a4426', 4, -44, 8, 1.6);
    g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(0, -46, 1, 0, -46, 20 * pulse); gr.addColorStop(0, 'rgba(210,150,255,.75)'); gr.addColorStop(1, 'rgba(150,60,255,0)'); g.fillStyle = gr; g.fillRect(-36, -82, 72, 72); g.restore();
    V(E(0, -46, 5.6, 5.6), '#d9a8ff', 0, -46, 6, 1.4); F(E(-1.6, -48, 1.6, 1.6), '#fff');
    g.restore(); V(E(h[0], h[1], 3.6, 3.6), sk, h[0], h[1], 4, 1.6);
    g.restore();
  },
  cavaliere(o) {
    const ar = '#cdd6e6', ar2 = '#8e9ab4', bl = '#2f6fd6', gold = '#f2c14e', sk = '#f2c9a4', u = o.u, w = o.walking ? 1 : 0, sw = Math.sin(o.ph), pw = Math.sin(o.t * 5 + o.ph) * 4;
    leg(-5, -38, 19, 19, 7.5, o, Math.PI, dk(ar, .3), ar2, .55); leg(5, -38, 19, 19, 7.5, o, 0, ar, lt(ar2, .2), .55);
    g.save(); g.translate(0, bobOf(o)); g.rotate(.04 + w * .07 + sw * .03 * w);
    const hb = arm(-8, -74, 13, 12, 6.5, .9 - 1.9 * u, -.35, dk(ar, .25));
    atHand(hb, -.5, () => { V(SP('M-2.6,0 L-2.2,-40 L0,-47 L2.2,-40 L2.6,0Z'), '#eef3fb', 0, -22, 26, 2); L(SP('M0,-4 L0,-40'), 'rgba(120,140,180,.6)', 1); V(SP('M-9,-1 L9,-1 L9,3 L-9,3Z'), gold, 0, 1, 9, 1.6); V(E(0, 8, 3, 3.4), gold, 0, 8, 3, 1.4); });
    V(SP(`M-10,-78 Q-24,-60 ${-24 + pw},-30 Q${-14 + pw * .5},-34 -6,-40Z`), '#c0392f', -14, -54, 26);
    V(SP('M-15,-80 Q0,-88 15,-80 Q18,-62 12,-42 Q0,-36 -12,-42 Q-18,-62 -15,-80Z'), ar, 0, -62, 26);
    V(SP('M-9,-78 Q0,-82 9,-78 L11,-42 L7,-26 L0,-30 L-7,-26 L-11,-42Z'), bl, 0, -54, 28, 2);
    F(SP('M-2,-70 L2,-70 L2,-62 L7,-62 L7,-58 L2,-58 L2,-44 L-2,-44 L-2,-58 L-7,-58 L-7,-62 L-2,-62Z'), gold);
    F(SP('M-12,-44 L12,-44 L12,-40 L-12,-40Z'), '#5a3a20');
    g.save(); g.translate(2, -97); g.rotate(Math.sin(o.t * 1.9) * .04 - sw * .04 * w + (o.mood === 3 ? .12 : o.mood === 4 ? -.2 : 0)); g.scale(1.22, 1.22);
    V(SP(`M-4,-13 Q-16,-26 ${-26 + pw},-17 Q${-22 + pw},-6 ${-28 + pw},5 Q-14,1 -6,-7Z`), bl, -16, -10, 16);
    V(SP('M-5,-6 Q-6,6 0,11 Q6,13 11,8 Q13,1 11,-6Z'), sk, 3, 2, 11);
    eyes(o, sk, [[2.4, -1.4, 3.2, 1], [8.8, -1.6, 2.7, -1]], '#3a7ad8'); brows(o, [[2.4, -6, 6.4, 1], [8.8, -6, 5, -1]], '#b07a2a', 1.8);
    V(SP('M5.4,0 Q8,2.4 6.4,4.4 Q5,4 4.6,2.4Z'), dk(sk, .08), 6, 2, 3, 1.2); F(E(0, 3.6, 2.4, 1.5), 'rgba(240,120,110,.4)');
    mouth(o, 6, 7, 6.4); L(SP('M1.6,5.4 Q4,3.6 6,5.2 Q8,3.6 10.4,5.2'), '#c08a34', 2.2);
    V(SP('M-12,-1 Q-13,-17 1,-17 Q14,-17 14.5,-5 Q7,-9 -1,-8 Q-5,-7 -5.6,0 L-6,10 Q-12,8 -12,-1Z'), ar, -2, -6, 16);
    V(SP('M-2,-14 Q8,-19.5 16.5,-12 L15.5,-7.6 Q7,-12.5 -1,-9.4Z'), lt(ar, .2), 7, -13, 10, 2); L(SP('M3,-13.4 L13,-11'), ar2, 1.2); F(E(-7, -3, 1.6, 1.6), gold);
    g.restore();
    V(E(-10, -76, 8, 7), ar, -10, -76, 8, 2); V(E(11, -76, 8.5, 7.5), ar, 11, -76, 9, 2);
    const hs = arm(10, -72, 11, 10, 6.5, .7 - u * .3, -.9, ar);
    g.save(); g.translate(hs[0] + 3, hs[1] - 4); g.rotate(-.08 + Math.sin(o.t * 5) * .03 * (1 - w));
    V(SP('M-13,-20 Q0,-26 13,-20 Q14,2 0,22 Q-14,2 -13,-20Z'), bl, 0, -4, 24); rim(SP('M-13,-20 Q0,-26 13,-20 Q14,2 0,22 Q-14,2 -13,-20Z'), 'rgba(255,214,120,.9)', 2.4);
    V(SP('M0,-13 L3.2,-5 L11,-4 L5,1.4 L7,9.5 L0,5 L-7,9.5 L-5,1.4 L-11,-4 L-3.2,-5Z'), gold, 0, -2, 12, 1.4);
    g.restore();
    g.restore();
  },
  arciere(o) {
    const gr = '#3f8f4c', tun = '#8a5a34', sk = '#f0c8a0', draw = o.atk < 0 ? 0 : o.atk < .5 ? o.atk / .5 : 0, w = o.walking ? 1 : 0, sw = Math.sin(o.ph), cw = Math.sin(o.t * 4 + o.ph) * 5;
    leg(-4, -36, 18, 18, 5.5, o, Math.PI, dk(tun, .3), '#3a2a20', .65); leg(4, -36, 18, 18, 5.5, o, 0, '#6a7a4a', '#4a3626', .65);
    g.save(); g.translate(0, bobOf(o)); g.rotate(.03 + w * .08 - draw * .08);
    V(SP(`M-8,-76 Q-24,-56 ${-24 + cw},-24 Q${-12 + cw * .5},-30 -4,-34 Q-2,-58 -2,-76Z`), dk(gr, .15), -12, -52, 26);
    V(SP('M-12,-68 L-7,-86 L-2,-70 Z'), '#7a4a2a', -7, -76, 9, 2); for (const x of [-9, -6]) { L(SP(`M${x},-84 L${x - 1},-93`), '#e8dcc0', 1.6); F(PL([x - 3, -93, x - 1, -98, x + 1, -93]), '#e0483a'); }
    V(SP('M-10,-76 Q0,-82 10,-76 Q12,-56 9,-38 Q0,-32 -9,-38 Q-12,-56 -10,-76Z'), tun, 0, -58, 24);
    F(SP('M-10,-44 L10,-44 L10,-40 L-10,-40Z'), '#3a261a'); F(E(2, -42, 2.2, 2.2), '#f2c14e'); L(SP('M-8,-74 L8,-46'), '#3a261a', 2.4);
    g.save(); g.translate(2, -90); g.rotate(Math.sin(o.t * 2.1) * .04 - sw * .05 * w + (o.mood === 4 ? -.2 : 0)); g.scale(1.22, 1.22);
    V(SP('M-5,-6 Q-6,6 0,11 Q6,13 11,8 Q13,1 11,-6Z'), sk, 3, 2, 11);
    V(SP('M-3,-8 Q2,-4 6,-8 Q9,-5 12,-7 L11,-10 L-3,-11Z'), '#b8602a', 4, -8, 8, 1.4);
    eyes(o, sk, [[2.4, -1, 3.2, 1], [8.8, -1.2, 2.7, -1]], '#4a9a3a'); brows(o, [[2.4, -5.6, 6.2, 1], [8.8, -5.6, 5, -1]], '#8a4a20', 1.7);
    V(SP('M5.4,.6 Q8,3 6.4,5 Q5,4.6 4.6,3Z'), dk(sk, .08), 6, 3, 3, 1.2); for (const [x, y] of [[-1, 3], [1, 4.4], [-.4, 5.4]]) F(E(x, y, .6, .6), '#c08050');
    mouth(o, 6, 7.4, 6);
    V(SP('M-13,7 Q-15,-13 -1,-17 Q11,-17 14,-7 Q6,-11 -1,-8.6 Q-5,-6 -5.4,2 L-5,11 Q-10,12 -13,7Z'), gr, -4, -6, 17);
    V(SP('M-6,-15 Q-12,-26 -4,-30 Q-5,-22 -1,-16Z'), '#e0483a', -6, -22, 8, 1.6);
    g.restore();
    const hb = arm(8, -72, 13, 12, 4.8, -.05, 0, gr), bx = hb[0], by = hb[1], pull = draw * 15;
    g.save(); g.translate(bx, by);
    L(SP('M-3,-27 Q13,-14 5,0 Q13,14 -3,27'), dk('#8a5a30', .7), 6.4); L(SP('M-3,-27 Q13,-14 5,0 Q13,14 -3,27'), '#a8703a', 3.4);
    L(SP(`M-3,-27 L${-3 - pull},0 L-3,27`), '#f4f0e0', 1.1);
    if (draw > 0) { L(SP(`M${-3 - pull},0 L${24 - pull},0`), '#e8dcc0', 2); F(PL([24 - pull, -3, 31 - pull, 0, 24 - pull, 3]), '#dfe6f2'); }
    g.restore();
    arm(-6, -72, 11, 11, 4.8, .5 - draw * .5 + sw * .4 * w, -1.2 - draw * 1.0, dk(gr, .1));
    V(E(bx, by, 3.4, 3.4), sk, bx, by, 4, 1.6);
    g.restore();
  }
};
DRAW.orco = function (o) {                                    // l'Orco delle fiabe, più mostruoso: omone grigiastro, pancione, un occhio enorme e uno piccolo, denti storti
  const SKn = skn(o), PP = skPal(o, { sk: '#a9a592', hair: '#2c2620', pant: '#5c4a38', lea: '#6e4a2c' }), sk = PP.sk, sk2 = dk(sk, .28), hair = PP.hair, pant = PP.pant, lea = PP.lea, u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 4), sw = Math.sin(o.ph);
  g.save(); g.translate(0, b); const hb = arm(-14, -82, 17, 16, 10, 1.75 + sw * .5 * w + u * .35, -.45, sk2); V(E(hb[0], hb[1], 7, 7), sk2, hb[0], hb[1], 7, 2); g.restore();
  leg(-9, -42, 20, 20, 10.5, o, Math.PI, dk(pant, .25), '#2a2018', .55); leg(9, -42, 20, 20, 10.5, o, 0, pant, '#3a2a20', .55);
  g.save(); g.translate(0, b); g.rotate(.05 + w * .07 + sw * .03 * w);
  V(SP('M-21,-50 L21,-50 L23,-34 L-23,-34Z'), pant, 0, -42, 22); L(SP('M-14,-40 L-8,-36 M10,-42 L16,-38'), dk(pant, .4), 1.4);
  const torso = SP('M-24,-92 Q0,-102 24,-92 Q36,-70 30,-50 Q14,-36 -4,-38 Q-24,-40 -27,-58 Q-31,-76 -24,-92Z'); V(torso, sk, 2, -68, 38);
  g.save(); g.clip(torso); F(E(10, -60, 21, 19), lt(sk, .16)); F(E(14, -54, 2, 2.6), sk2);
  for (const [x, y] of [[4, -82], [8, -78], [12, -83], [2, -74]]) L(SP(`M${x},${y} l2,3`), hair, 1.2);
  L(SP('M-12,-78 L-2,-66'), '#7a5a5a', 2); for (const t of [-.8, -.4, 0, .4]) L(SP(`M${-9 + t * 6},${-74 + t * 7} l4,-2`), '#7a5a5a', 1.1); g.restore();
  V(SP('M-24,-92 Q-14,-98 -6,-96 L-10,-58 Q-20,-46 -27,-56 Q-31,-76 -24,-92Z'), lea, -16, -76, 22); L(SP('M-8,-92 L-11,-60'), dk(lea, .4), 1.2);
  V(SP('M-26,-54 Q0,-44 30,-52 L30,-45 Q0,-37 -26,-47Z'), '#4a3424', 2, -49, 28, 2);
  V(SP('M2,-53 L12,-53 L12,-43 L2,-43Z'), '#8a8e9a', 7, -48, 7, 1.6); F(SP('M5,-50 L9,-50 L9,-46 L5,-46Z'), '#4a3424');
  if (SKn && SKn.body) SKn.body(o);
  V(SP('M-4,-104 L16,-104 L18,-92 L-6,-92Z'), sk2, 6, -98, 12, 2);
  g.save(); g.translate(9, -117); g.rotate(Math.sin(o.t * 1.9) * .05 - sw * .05 * w + (o.mood === 3 ? .14 : o.mood === 4 ? -.2 : 0)); g.scale(1.2, 1.2);
  V(SP('M-12,-4 Q-20,-10 -21,0 Q-20,7 -12,6Z'), sk2, -16, 0, 8, 2); L(SP('M-17,-3 Q-14,0 -17,3'), dk(sk, .5), 1.2);
  if (!(SKn && SKn.noHair)) for (const [x, y, a] of [[-12, -16, -.9], [-6, -20, -.5], [1, -21, -.15], [8, -20, .2], [-15, -10, -1.3]]) { g.save(); g.translate(x, y); g.rotate(a + Math.sin(o.t * 3 + x) * .06); V(SP('M-4,2 Q-2,-9 1,-12 Q3,-6 4,2Z'), hair, 0, -4, 6, 1.6); g.restore(); }
  const head = SP('M-14,-8 Q-13,-20 1,-21 Q15,-20 17,-6 Q20,8 15,15 Q4,21 -8,16 Q-15,8 -14,-8Z'); V(head, sk, 2, -2, 20);
  g.save(); g.clip(head); for (let i = 0; i < 14; i++) { const a = .2 + i * .19; F(E(4 + Math.cos(a) * 13, 6 + Math.sin(a) * 9, .8, .8), dk(sk, .45)); } g.restore();
  eyes(o, sk, [[2, -7, 5.6, 1], [13, -6, 2.8, -1]], '#d8b83a');
  if (o.mood !== 4 && o.blink >= .5) { L(SP('M-3,-8 l2,1 M-2.5,-4 l2,-1'), 'rgba(200,40,40,.6)', .9); }
  brows(o, [[2, -14.5, 11, 1], [13, -10.8, 7, -1]], hair, 3.6);
  V(E(17, 1, 6.5, 5.5), lt(sk, .05), 16, 0, 7, 2); F(E(20, 3, 1.3, 1), sk2); V(E(15, -2.6, 1.6, 1.6), dk(sk, .2), 15, -3, 2, 1);
  mouthX(o, 7, 10, 16, 'frown');
  for (const [x, h, a] of [[1, 5, -.25], [6.5, 3.6, .2], [12, 5.6, -.1]]) { g.save(); g.translate(x, 12.4); g.rotate(a); V(SP(`M-1.8,0 L-1.4,${-h} L1.4,${-h + 1} L1.8,0Z`), '#e6dbb0', 0, -h / 2, 3, 1.2); g.restore(); }
  if (o.mood === 0 || o.mood === 1) V(SP('M9,7.4 L11.6,7.4 L11,11 L9.6,11Z'), '#e6dbb0', 10, 9, 2, 1);
  if (SKn && SKn.head) SKn.head(o);
  g.restore();
  const h = arm(17, -80, 17, 16, 10.5, .95 - 1.9 * u, -.4, sk);
  atHand(h, -1.05, SKn && SKn.hand ? () => SKn.hand(o) : () => { V(SP('M-4,6 L-3.6,-20 Q-12,-28 -11,-46 Q-2,-58 9,-48 Q12,-30 3.6,-20 L4,6Z'), '#8a5a30', 0, -28, 26);
    L(SP('M-6,-28 Q0,-34 6,-30 M-7,-40 Q-1,-45 7,-42'), dk('#8a5a30', .45), 1.4);
    for (const [x, y, a] of [[-10, -34, -1.5], [9, -38, 1.5], [-6, -48, -.7], [5, -50, .6], [10, -28, 1.6]]) { g.save(); g.translate(x, y); g.rotate(a); V(PL([-1.6, 0, 0, -6, 1.6, 0]), '#c9ccd6', 0, -3, 4, 1.2); g.restore(); } });
  V(E(h[0], h[1], 7.4, 7.4), sk, h[0], h[1], 8, 2);
  g.restore();
};
// ---------- gruppo 1: i comuni ----------
function topo1(o, ph0) {                                       // un topolino che corre a quattro zampe
  const SKn = skn(o), fur = skPal(o, { fur: '#8f88a0' }).fur, u = o.u, run = o.walking, p = o.ph * 1.8 + ph0;
  const hop = run ? -Math.abs(Math.sin(p)) * 4 : Math.sin(o.t * 5 + ph0) * .6, lunge = u < 0 ? -u * 12 : -u * 4;
  g.save(); g.translate(lunge, hop); g.rotate(run ? Math.sin(p) * .07 : u > 0 ? -.1 * u : .12 * -u);
  const tw = Math.sin(o.t * 7 + ph0) * 5, tail = SP(`M-14,-9 Q-28,${-4 + tw} -36,${-12 - tw * .6} Q-42,-18 -38,-23`);
  L(tail, dk('#e8a0b0', .5), 3.6); L(tail, '#e8a0b0', 1.8);
  const lg = (x, off, col) => { const a = run ? Math.sin(p + off) * .8 : 0, fx = x + Math.sin(a) * 8, fy = -1 - (run ? Math.max(0, Math.cos(p + off)) * 3 : 0); seg(x, -8, fx, fy, 3, col); F(E(fx + 1.5, fy, 3, 1.6), '#e8a0b0'); };
  lg(-9, 0, dk(fur, .3)); lg(7, Math.PI, dk(fur, .3));
  const body = SP('M-16,-10 Q-16,-24 0,-24 Q14,-24 18,-14 Q20,-6 12,-4 L-12,-4 Q-17,-5 -16,-10Z'); V(body, fur, 0, -14, 18);
  g.save(); g.clip(body); F(E(4, -5, 12, 4.5), lt(fur, .35)); g.restore();
  lg(-6, Math.PI * .5, fur); lg(10, Math.PI * 1.5, fur);
  g.save(); g.translate(15, -17); g.rotate((run ? Math.sin(p) * .06 : Math.sin(o.t * 3 + ph0) * .08) + (o.mood === 3 ? -.15 : o.mood === 4 ? .2 : 0));
  V(E(-3, -10, 5.6, 6.6), dk(fur, .2), -3, -10, 6, 1.8);
  V(SP('M-8,-2 Q-8,-11 2,-11 Q10,-10 16,-2 Q18,2 14,4 Q4,7 -5,5 Q-9,3 -8,-2Z'), fur, 3, -3, 12);
  V(E(17, -1, 2.4, 2), '#ff8aa8', 17, -1, 2.4, 1.2);
  for (const dy of [-2, 1]) L(SP(`M14,${dy} l9,${dy * 1.4 - 1}`), 'rgba(40,30,50,.55)', .8);
  eyes(o, fur, [[4, -5, 3.4, 1], [9.6, -5.4, 2.5, -1]], '#2a1a3a'); brows(o, [[4, -9.8, 5, 1], [9.6, -9.6, 3.6, -1]], dk(fur, .6), 1.4);
  if (o.mood === 3) mouth(o, 11, 3, 5.4); else { F(SP('M10.5,3 L13.5,3 L13.3,6.6 L10.7,6.6Z'), '#fffdf4'); L(SP('M10.5,3 L13.5,3 L13.3,6.6 L10.7,6.6Z M12,3 L12,6.6'), '#1b1238', .9); }
  V(E(1, -12, 6.2, 7.4), fur, 1, -12, 7, 1.8); F(E(1.6, -11.4, 3.4, 4.6), '#f2a4b8');
  if (SKn && SKn.head) SKn.head(o);
  g.restore(); g.restore();
}
function lupoD(o) {                                             // il Lupo di Cappuccetto, con la cuffietta della nonna
  const fur = '#7d7a8a', belly = '#c9c0b4', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 3.6), sw = Math.sin(o.ph);
  g.save(); g.translate(-9, -40 + b); g.rotate(-.9 + (w ? Math.sin(o.ph - .7) * .4 : Math.sin(o.t * 3) * .25));
  V(SP('M0,-4 Q-18,-14 -33,-3 Q-37,4 -31,6 Q-16,7 0,4Z'), fur, -16, 0, 16); F(E(-30, 1.6, 5, 3.6), belly); g.restore();
  g.save(); g.translate(0, b); const hb = arm(-5, -64, 12, 12, 5.4, 1.5 + sw * .6 * w + u * .5, -.7, dk(fur, .3));
  for (const a of [-.5, 0, .5]) { g.save(); g.translate(hb[0], hb[1]); g.rotate(hb[2] + a); F(PL([2, -1.4, 7, 0, 2, 1.4]), '#fffdf4'); g.restore(); } g.restore();
  leg(-5, -34, 15, 16, 6.5, o, Math.PI, dk(fur, .3), '#4a4650', .8); leg(5, -34, 15, 16, 6.5, o, 0, fur, '#5a5662', .8);
  g.save(); g.translate(0, b); g.rotate(.14 + w * .16 + (u > 0 ? -.08 * u : .14 * -u));
  const torso = SP('M-12,-70 Q2,-78 14,-66 Q18,-48 10,-33 Q0,-28 -10,-34 Q-16,-50 -12,-70Z'); V(torso, fur, 0, -52, 24);
  g.save(); g.clip(torso); F(SP('M2,-66 Q16,-58 12,-38 Q4,-30 -2,-36 Q6,-50 2,-66Z'), belly); g.restore();
  L(SP('M4,-64 l3,3 l-2,2 l4,3 l-3,2'), dk(belly, .3), 1.3);
  g.save(); g.translate(10, -80); g.rotate(Math.sin(o.t * 2.2) * .05 + (o.mood === 3 ? -.12 : o.mood === 4 ? .2 : 0) + (w ? sw * .04 : 0));
  V(PL([-8, -6, -6, -24, 1, -9]), dk(fur, .2), -5, -12, 8, 2);
  V(E(0, 0, 12, 11), fur, 0, 0, 12);
  const open = o.mood === 3 ? .5 : o.mood === 2 ? .14 : o.mood === 4 ? .25 : .05;
  g.save(); g.translate(8, 5); g.rotate(open);
  V(SP('M0,0 L19,1 Q17,6 7,6 Q0,5 0,0Z'), dk(fur, .12), 9, 3, 10, 2);
  for (const x of [6, 11, 15]) F(PL([x, .5, x + 1.6, -3.4, x + 3.2, .5]), '#fffdf4'); g.restore();
  if (open > .1) F(SP(`M8,5 L27,4 L${26 - open * 10},${6 + open * 14} L8,6Z`), '#5a1220');
  V(SP('M5,-7 Q20,-7 28,-1 Q30,3 27,5 L8,6Z'), fur, 16, -1, 12);
  for (const x of [11, 16, 21]) F(PL([x, 5, x + 1.6, 9, x + 3.2, 5]), '#fffdf4');
  V(E(28, -.4, 3.2, 2.6), '#1c1a24', 28, 0, 3, 1.2);
  F(E(-2, 4, 3.4, 2), 'rgba(240,120,130,.25)');
  eyes(o, fur, [[3, -4, 3.6, 1], [10.5, -4.6, 2.8, -1]], '#ffc42a'); brows(o, [[3, -9.4, 7.4, 1], [10.5, -9.2, 5.6, -1]], '#3a3644', 2.3);
  const cap = SP('M-14,-1 Q-17,-16 -3,-18 Q10,-18 13,-9 Q2,-12 -6,-6 Q-10,1 -14,-1Z'); V(cap, '#f4eef6', -2, -10, 14, 2);
  for (let i = 0; i < 7; i++) F(E(-13 + i * 3.8, -1 - i * 1.4 + (i > 3 ? (i - 3) * 1.6 : 0), 1.6, 1.6), '#e2d8ea');
  V(PL([0, -13, 7, -29, 10, -11]), fur, 6, -18, 8, 2); F(PL([3, -14, 7, -24, 8.4, -13]), '#d8a0b0');
  V(E(-15, -2, 3.4, 2.8), '#ff8ab0', -15, -2, 3, 1.4); V(E(-15, 3, 2.4, 3.6, .4), '#ff8ab0', -15, 3, 3, 1.2);
  g.restore();
  const h = arm(8, -64, 13, 12, 6, .6 - 1.8 * u, -.5 - u * .3, fur);
  for (const a of [-.5, 0, .5]) { g.save(); g.translate(h[0], h[1]); g.rotate(h[2] + a); F(PL([2, -1.8, 9, 0, 2, 1.8]), '#fffdf4'); L(PL([2, -1.8, 9, 0, 2, 1.8]), '#1b1238', .8); g.restore(); }
  V(E(h[0], h[1], 4.6, 4.6), fur, h[0], h[1], 5, 1.8);
  g.restore();
}
function schel1(o, v) {                                         // uno scheletro: ossa, teschio con gli occhi accesi, spada arrugginita e scudo rotto
  const bone = '#ece4d0', bd = dk(bone, .38), u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 2.4), sw = Math.sin(o.ph);
  g.save(); g.translate(0, b); const hb = arm(-5, -58, 10, 10, 3, 1.3 + sw * .4 * w, -1.2, bd);
  g.save(); g.translate(hb[0] + 2, hb[1] - 4); g.rotate(-.15);
  const sh = SP('M-10,-12 Q0,-16 10,-12 L9,4 L4,2 L2,8 L-2,5 Q-9,0 -10,-12Z'); V(sh, '#7a5a3a', 0, -3, 14); L(SP('M-8,-6 L8,-6 M-6,2 L6,0'), '#5a5a64', 2.4); F(E(0, -4, 2.6, 2.6), '#8a8e9a'); g.restore(); g.restore();
  leg(-4, -36, 15, 15, 3.2, o, Math.PI, bd, bd, .6); leg(4, -36, 15, 15, 3.2, o, 0, bone, bone, .6);
  g.save(); g.translate(0, b); g.rotate(.05 + w * .08 + (u > 0 ? -.1 * u : .16 * -u));
  V(SP('M-8,-39 Q0,-43 8,-39 L6,-32 Q0,-29 -6,-32Z'), bone, 0, -36, 9, 2);
  seg(0, -40, -1, -60, 3, bone); for (let y = -44; y > -60; y -= 4) F(E(-.5, y, 2.6, 1.4), bd);
  for (let i = 0; i < 4; i++) { const y = -60 + i * 4.4, r = 10 - i * 1.2; for (const sg of [-1, 1]) { const p = SP(`M0,${y} Q${sg * r},${y - 1} ${sg * (r - 1)},${y + 4}`); L(p, dk(bone, .7), 4.6); L(p, sg < 0 ? bd : bone, 2.4); } }
  if (v === 2) V(SP(`M-6,-62 Q-16,-48 ${-18 + Math.sin(o.t * 4) * 3},-30 L-12,-34 L-10,-28 Q-6,-44 -2,-60Z`), '#5a3a6a', -10, -46, 14, 2);
  g.save(); g.translate(3, -73); g.rotate(Math.sin(o.t * 2.5 + v) * .06 + (o.mood === 3 ? -.12 : o.mood === 4 ? .25 : 0) + (w ? sw * .05 : 0)); g.scale(1.15, 1.15);
  const open = o.mood === 3 ? .5 : o.mood === 4 ? .3 : o.mood === 2 ? .05 : Math.max(0, Math.sin(o.t * 3 + v * 2)) * .12;
  g.save(); g.translate(-2, 6); g.rotate(open); V(SP('M-3,0 L11,0 L10,5 L-1,5Z'), bone, 4, 2, 7, 1.8); L(SP('M2,0 L2,4 M5,0 L5,4 M8,0 L8,4'), bd, .9); g.restore();
  const sk = SP('M-9,2 Q-11,-13 1,-14 Q13,-13 12,0 Q12,6 8,7 L-4,7 Q-9,5 -9,2Z'); V(sk, bone, 1, -4, 13);
  L(SP('M-3,-13 l2,4 l-2,2 l2,3'), bd, 1);
  for (const [x, y, r, d] of [[1, -2, 3.8, 1], [8, -2, 3.1, -1]]) {
    const a = o.mood === 0 ? 0 : o.mood === 4 ? -.6 : .55, p = SP(`M${x - r},${y - r * .6 + d * a * r * .5} Q${x},${y - r * 1.25} ${x + r},${y - r * .6 - d * a * r * .5} Q${x + r * 1.1},${y + r} ${x},${y + r} Q${x - r * 1.1},${y + r} ${x - r},${y - r * .6 + d * a * r * .5}Z`);
    F(p, '#2a1a30'); if (o.mood !== 4 && o.blink > .5) { F(E(x + r * .25, y + r * .2, r * .38, r * .38), '#7af0ff', '#7af0ff'); F(E(x + r * .25, y + r * .2, r * .16, r * .16), '#fff'); } else L(SP(`M${x - r * .5},${y} L${x + r * .5},${y + r * .4}`), '#7af0ff', 1);
  }
  F(PL([5, 2.4, 3.6, 5.4, 6.4, 5.4]), '#2a1a30');
  if (v === 1) { V(SP('M-11,-4 Q-12,-17 1,-18 Q14,-17 13,-4 L9,-6 Q1,-10 -7,-6Z'), '#8a8e9a', 1, -11, 14, 2); F(E(-1, -14, 1.4, 1.4), '#a8603a'); F(E(6, -12, 2, 1.2), '#a8603a'); }
  g.restore();
  const h = arm(4, -59, 10, 10, 3, .9 - 1.9 * u, -.4, bone); F(E(h[0], h[1], 2.8, 2.8), bone);
  atHand(h, -.6, () => { F(SP('M-4.5,-2 L4.5,-2 L4.5,1 L-4.5,1Z'), '#5a4a3a'); V(SP('M-2.4,-2 L-2,-28 L0,-34 L1.4,-30 L.6,-27 L2,-24 L2.4,-2Z'), '#b8ae98', 0, -16, 16, 1.8); F(E(-.6, -10, 1.4, 2.6), '#a8603a'); F(E(.6, -19, 1, 1.6), '#a8603a'); });
  g.restore();
}
function trollD(o) {                                            // il Troll del Ponte: pietra e muschio, la clava è una trave del ponte
  const sk = '#8c9aa2', moss = '#5f8a46', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 4.5), sw = Math.sin(o.ph);
  g.save(); g.translate(0, b); const hb = arm(-18, -80, 22, 20, 11, 1.7 + sw * .4 * w + u * .3, -.25, dk(sk, .28)); V(E(hb[0], hb[1], 8, 7.4), dk(sk, .28), hb[0], hb[1], 8, 2); g.restore();
  leg(-11, -34, 16, 16, 12, o, Math.PI, dk(sk, .28), '#4a4a40', .5); leg(11, -34, 16, 16, 12, o, 0, sk, '#5a5a4e', .5);
  g.save(); g.translate(0, b); g.rotate(.12 + w * .08 + sw * .03 * w + (u > 0 ? -.08 * u : .12 * -u));
  const body = SP('M-30,-80 Q-8,-104 22,-94 Q38,-76 30,-46 Q14,-28 -12,-30 Q-34,-40 -30,-80Z'); V(body, sk, 0, -64, 40);
  g.save(); g.clip(body); L(SP('M-14,-86 L-8,-72 L-16,-60 M10,-60 L16,-50 L12,-40 M20,-84 L14,-76'), dk(sk, .45), 1.6);
  for (const [x, y, r] of [[-18, -90, 12], [-26, -64, 7], [8, -96, 9]]) { F(E(x, y, r, r * .62), moss); F(E(x - r * .3, y - r * .2, r * .4, r * .22), lt(moss, .3)); } g.restore();
  for (const [x, y] of [[-20, -96], [-14, -97], [6, -100]]) { L(SP(`M${x},${y + 3} l-1,-6 M${x},${y + 3} l2,-5`), moss, 1.6); }
  V(SP('M-12,-102 L-12,-96 M-12,-102'), '#fff', 0, 0, 1, 0); V(E(-12, -103, 3, 2), '#e85a5a', -12, -103, 3, 1.2); F(E(-12, -104, 1, .8), '#fff');
  V(SP('M-25,-38 L23,-38 L19,-24 L7,-30 L-3,-22 L-13,-30 L-22,-24Z'), '#6a4a2a', 0, -31, 22);
  g.save(); g.translate(17, -96); g.rotate(Math.sin(o.t * 1.6) * .05 - sw * .04 * w + (o.mood === 3 ? .14 : o.mood === 4 ? -.2 : 0)); g.scale(1.15, 1.15);
  V(E(-12, 0, 4, 6), dk(sk, .15), -12, 0, 5, 2);
  V(SP('M-12,-6 Q-10,-18 2,-18 Q14,-17 15,-4 Q17,8 10,12 Q-2,15 -10,9 Q-14,3 -12,-6Z'), sk, 1, -3, 17);
  for (const [x, y, r] of [[-6, -17, 6], [3, -18, 5], [-11, -12, 4]]) F(E(x, y, r, r * .55), moss);
  for (const x of [-8, -3, 2, 6]) L(SP(`M${x},-18 l${x * .2},-5`), moss, 1.4);
  eyesX(o, sk, [[1, -7, 3.3, 1], [9, -7.4, 2.7, -1]], 'beady', '#ff9a2a'); brows(o, [[1, -11.6, 8, 1], [9, -11.6, 6, -1]], dk(sk, .5), 3.8);
  V(SP('M8,-7 Q20,-7 22,3 Q20,10 12,8 Q8,4 8,-7Z'), lt(sk, .08), 15, 1, 9, 2); V(E(19, -2, 1.6, 1.6), dk(sk, .2), 19, -2, 2, 1);
  mouthX(o, 4, 9, 13, 'frown');
  for (const x of [-1, 9]) V(SP(`M${x - 2},11 L${x - .4},3 L${x + 2},11Z`), '#efe6cc', x, 7, 4, 1.3);
  g.restore();
  const h = arm(19, -82, 20, 18, 12, .9 - 1.9 * u, -.4, sk);
  atHand(h, -1.0, () => { const pl = SP('M-7,8 L-7,-56 L-3,-60 L-1,-55 L3,-61 L7,-56 L7,8Z'); V(pl, '#7a5a3a', 0, -26, 30);
    L(SP('M-3,4 L-3,-50 M2,2 Q3,-20 1,-48'), dk('#7a5a3a', .4), 1); for (const y of [-12, -40]) { F(SP(`M-7.6,${y} L7.6,${y} L7.6,${y + 5} L-7.6,${y + 5}Z`), '#5a5e6a'); F(E(-4, y + 2.5, 1.3, 1.3), '#b8bcc8'); F(E(4, y + 2.5, 1.3, 1.3), '#b8bcc8'); }
    F(E(-5, -30, 4, 2.4), moss); });
  V(E(h[0], h[1], 8.4, 8), sk, h[0], h[1], 8, 2);
  g.restore();
}
function ragnoD(o) {                                            // il Ragno Gigante: otto zampe, clessidra rossa, tanti occhi
  const bd = '#33284a', lgc = '#241c36', u = o.u, w = o.walking ? 1 : 0, p = o.ph * 1.6;
  const b = w ? -Math.abs(Math.sin(p * 2)) * 2 : Math.sin(o.t * 2.4), rear = u > 0 ? u : 0, lunge = u < 0 ? -u * 14 : -u * 3;
  g.save(); g.translate(lunge, b);
  const legs = far => { for (let i = 0; i < 4; i++) {
    const hx = 6 - i * 5 + (far ? -2 : 0), hy = -24, reach = [36, 18, -10, -30][i], ph = p + i * Math.PI / 2 + (far ? Math.PI : 0);
    let fx = hx + reach + (w ? Math.cos(ph) * 7 : 0), fy = -(w ? Math.max(0, Math.sin(ph)) * 7 : 0);
    if (i === 0) { fx += rear * 6; fy -= rear * 26; }
    const kx = hx + (fx - hx) * .42, ky = -44 + i * 2 - (i === 0 ? rear * 14 : 0) + (far ? 3 : 0), col = far ? lgc : '#3a2e52';
    const ts = (a, b2, c, d2, w2) => { const p2 = SP(`M${a},${b2} L${c},${d2}`); L(p2, '#120a20', w2 + 2.2); L(p2, col, w2); }; ts(hx, hy, kx, ky, 3); ts(kx, ky, fx, fy, 2.1); F(E(kx, ky, 2.2, 2.2), col); F(E(fx, fy, 1.6, 1.2), col); } };
  g.save(); g.rotate(-rear * .2); legs(1); g.restore();
  g.save(); g.rotate(-rear * .2);
  const ab = E(-19, -30, 21, 17); V(ab, bd, -19, -30, 20);
  g.save(); g.clip(ab); for (const [x, y] of [[-24, -40], [-12, -42], [-30, -30]]) F(E(x, y, 2.4, 1.6), lt(bd, .2)); g.restore();
  V(SP('M-22,-38 L-12,-38 L-15,-32 L-12,-26 L-22,-26 L-19,-32Z'), '#d8302a', -17, -32, 6, 1.6);
  for (const a of [2.6, 3.2, 3.8]) L(SP(`M${-17 + Math.cos(a) * 18},${-30 + Math.sin(a) * 15} l${Math.cos(a) * 4},${Math.sin(a) * 3}`), lt(bd, .1), 1.4);
  V(E(6, -27, 14, 11.5), bd, 6, -27, 14);
  legs(0);
  const op = o.mood === 3 ? .5 : o.mood === 2 ? .15 : o.mood === 4 ? .3 : Math.sin(o.t * 4) * .06;
  for (const sg of [-1, 1]) { g.save(); g.translate(15, -20); g.rotate(sg * op); V(SP(`M-2,0 Q4,${2 + sg} 3,${8} Q1,${10} 0,${7} Q0,4 -2,0Z`), sg < 0 ? '#1e1830' : '#3a2e52', 1, 4, 5, 1.4); F(PL([1, 7, 3, 8, 1.4, 11]), '#fffdf4'); g.restore(); }
  eyes(o, bd, [[10, -30, 4.6, 1], [18, -29, 3.6, -1]], '#d03a3a'); brows(o, [[10, -36.4, 7.6, 1], [18, -35, 5.8, -1]], '#120a20', 2.2);
  for (const [x, y, r] of [[6, -38, 1.6], [12, -40, 1.4], [17.6, -38.6, 1.2], [3.6, -33, 1.2]]) { F(E(x, y, r + .8, r + .8), '#120a20'); F(E(x, y, r, r), '#ffd02a', '#ffd02a'); }
  g.restore(); g.restore();
}
function zombieD(o) {                                           // lo Zombie: pelle verdognola, camicia strappata, braccia tese, cuciture
  const sk = '#97ae84', sh = '#6a5a82', pa = '#3e3e52', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 2), sw = Math.sin(o.ph);
  const reach = -.12 - u * .75 + Math.sin(o.t * 2) * .06;
  g.save(); g.translate(0, b); const hb = arm(-3, -68, 13, 12, 5, reach - .05, .12, dk(sk, .28)); for (const a of [-.35, 0, .35]) { g.save(); g.translate(hb[0], hb[1]); g.rotate(hb[2] + a); seg(0, 0, 6, 0, 2, dk(sk, .28)); g.restore(); } g.restore();
  leg(-5, -38, 18, 18, 6.5, o, Math.PI, dk(pa, .25), '#2a2a30', .3); leg(5, -38, 18, 18, 6.5, o, 0, pa, '#3a3a40', .55);
  g.save(); g.translate(0, b); g.rotate(.1 + w * .08 + Math.sin(o.ph * .5) * .06 * w + (u > 0 ? -.06 * u : .12 * -u));
  V(SP('M-10,-42 L10,-42 L11,-34 L-11,-34Z'), pa, 0, -38, 12, 2);
  const shirt = SP('M-12,-74 Q0,-80 12,-74 Q15,-56 12,-40 L8,-36 L5,-41 L1,-35 L-3,-40 L-7,-35 L-12,-40 Q-15,-56 -12,-74Z'); V(shirt, sh, 0, -58, 22);
  const hole = SP('M2,-60 Q8,-62 9,-54 Q6,-48 1,-51 Q-1,-56 2,-60Z'); F(hole, sk); g.save(); g.clip(hole); for (const y of [-58, -55, -52]) L(SP(`M1,${y} Q5,${y - 1} 9,${y}`), lt(sk, .3), 1.2); g.restore(); L(hole, dk(sh, .5), 1.2);
  L(SP('M-8,-70 L-6,-60 M-9,-66 L-5,-66 M-9,-62 L-5,-63'), '#2a2030', 1.1);
  g.save(); g.translate(4, -86); g.rotate(.22 + Math.sin(o.t * 1.3) * .1 + (o.mood === 3 ? -.18 : o.mood === 4 ? .25 : 0) + (w ? sw * .06 : 0)); g.scale(1.12, 1.12);
  V(SP('M-9,-6 Q-9,-15 1,-15 Q11,-15 12,-4 Q13,6 8,10 Q0,13 -6,9 Q-10,3 -9,-6Z'), sk, 1, -2, 13);
  for (const [x, a] of [[-6, -.8], [-2, -.3], [3, .2]]) L(SP(`M${x},-14 q${a * 4},-6 ${a * 8},-5`), '#3a3040', 1.4);
  L(SP('M-6,-10 L6,-12'), '#5a3a4a', 1.1); for (const x of [-4, -1, 2, 5]) L(SP(`M${x},-13 l.6,3`), '#5a3a4a', 1);
  F(E(2, 0, 4.4, 2.2), 'rgba(70,50,90,.28)'); F(E(9.6, .6, 3, 1.6), 'rgba(70,50,90,.28)');
  eyesX(o, sk, [[2, -3.6, 3.9, 1], [9.6, -2.6, 2.6, -1]], 'lidded', '#cdd88a'); brows(o, [[2, -8.6, 6.4, 1], [9.6, -7.2, 4.6, -1]], '#3a3040', 1.6);
  if (o.mood <= 1) { const m = SP(`M3,5 Q6,${3 + Math.sin(o.t * 3) * .6} 9,5 Q9.4,${10 + Math.sin(o.t * 3)} 6,10 Q3,10 3,5Z`); L(m, '#1b1238', 2); F(m, '#3a1020'); F(PL([5, 5, 6.4, 5, 5.8, 7]), '#e8e0b0'); }
  else mouthX(o, 6, 6, 8, 'oh');
  V(SP('M-9,-3 Q-13,-1 -12,4 Q-10,6 -8,4Z'), dk(sk, .12), -10, 1, 4, 1.4);
  g.restore();
  const h = arm(8, -68, 13, 12, 5.2, reach, .08, sk);
  for (const a of [-.35, 0, .35]) { g.save(); g.translate(h[0], h[1]); g.rotate(h[2] + a); seg(0, 0, 7, 0, 2.2, sk); g.restore(); } V(E(h[0], h[1], 4, 4), sk, h[0], h[1], 4, 1.6);
  g.restore();
}
Object.assign(DRAW, {
  fionda: o => DRAW.goblin(o, 1),
  topi(o) { for (const [ox, oy, ph, s2] of [[-30, -4, 0, 1.15], [24, -2, 2.6, 1.18], [-6, 4, 1.3, 1.25], [44, 6, 3.9, 1.2]]) { g.save(); g.translate(ox, oy); g.scale(s2, s2); topo1(o, ph); g.restore(); } },
  lupo: lupoD,
  scheletri(o) { for (const [ox, s2, v] of [[-24, .86, 1], [24, .86, 2], [0, 1, 0]]) { g.save(); g.translate(ox, 0); g.scale(s2, s2); schel1(Object.assign({}, o, { t: o.t + v * 1.7, ph: o.ph + v }), v); g.restore(); } },
  trollponte: trollD, ragno: ragnoD, zombie: zombieD
});
// ---------- gruppo 2: gli altri comuni ----------
function glowB(x, y, r, c) { g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
function fatuoD(o) {                                            // Fuoco Fatuo: fiammella azzurra a tre lingue, sorriso dispettoso
  const u = o.u, fl = -26 + Math.sin(o.t * 3) * 4, lunge = u < 0 ? -u * 14 : -u * 5, tw = k => Math.sin(o.t * 9 + k) * 3;
  for (let i = 1; i < 6; i++) { g.save(); g.globalAlpha = .7 - i * .11; F(E(-10 - i * 7 + Math.sin(o.t * 5 + i) * 2, fl - 10 + Math.sin(o.t * 4 + i * 2) * 4, 3 - i * .4, 3 - i * .4), '#9ae8ff', '#3ab0ff'); g.restore(); }
  g.save(); g.translate(lunge, fl); g.rotate((o.walking ? .18 : 0) + (u > 0 ? -.15 * u : .25 * -u));
  glowB(0, -12, 46, 'rgba(60,170,255,.5)');
  const fire = (s, c) => { const p = SP(`M${-14 * s},-6 Q${-17 * s},${-22 * s} ${-9 * s + tw(1)},${-34 * s} Q${-6 * s},${-24 * s} ${-2 * s},${-26 * s} Q${-1 * s + tw(2)},${-40 * s} ${4 * s + tw(2)},${-48 * s} Q${8 * s},${-34 * s} ${8 * s},${-26 * s} Q${12 * s},${-30 * s} ${14 * s + tw(3)},${-36 * s} Q${19 * s},${-20 * s} ${14 * s},-6 Q${10 * s},${4 * s} 0,${4 * s} Q${-10 * s},${4 * s} ${-14 * s},-6Z`); return p; };
  const f1 = fire(1); L(f1, '#1a4a9a', 4.4); F(f1, '#3aa8ff'); g.save(); g.clip(f1); F(fire(.72), '#8adcff'); F(E(0, -4, 9, 7), '#e6faff'); g.restore();
  eyes(o, '#8adcff', [[-2, -14, 3.6, 1], [6.4, -14.4, 3, -1]], '#1b3a8a'); brows(o, [[-2, -19, 6.4, 1], [6.4, -19, 5, -1]], '#1a4a9a', 2);
  mouthX(o, 2.6, -7, 8, 'grin', { fang: 1 }); F(E(-7, -9, 2.4, 1.4), 'rgba(255,255,255,.45)');
  g.restore();
}
function diavD(o) {                                             // Diavoletto: piccolo, rosso, corna, codina a freccia e forcone (due colpi)
  const sk = '#d8443a', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 3), sw = Math.sin(o.ph), th = o.atk >= 0 ? Math.max(0, Math.sin(o.atk * Math.PI * 4 - .6)) : 0;
  const wingA = Math.sin(o.t * 14) * .45;
  g.save(); g.translate(0, b);
  const tl = SP(`M-6,-24 Q-20,-16 -22,${-30 + Math.sin(o.t * 4) * 4} Q-24,-40 -16,-42`); L(tl, dk(sk, .7), 4.6); L(tl, sk, 2.4); g.save(); g.translate(-16, -42); g.rotate(-.6 + Math.sin(o.t * 4) * .2); V(PL([-5, 2, 0, -7, 5, 2]), sk, 0, -1, 5, 1.6); g.restore();
  const wing = (a, col) => { g.save(); g.translate(-4, -32); g.rotate(a); V(SP('M0,0 Q-10,-16 -22,-14 Q-17,-9 -19,-4 Q-12,-5 -12,1 Q-6,-1 0,4Z'), col, -10, -6, 12, 2); g.restore(); };
  wing(-.2 + wingA, '#7a2234'); g.restore();
  leg(-3, -20, 8, 9, 3.8, o, Math.PI, dk(sk, .3), '#2a1a1a', .8); leg(3, -20, 8, 9, 3.8, o, 0, sk, '#3a2222', .8);
  g.save(); g.translate(0, b); g.rotate(.06 + w * .1 + (th ? .1 : 0));
  arm(-4, -32, 7, 7, 3.4, 1.8 + sw * .6 * w, -.5, dk(sk, .3));
  const bd = E(0, -28, 9, 10); V(bd, sk, 0, -28, 10); g.save(); g.clip(bd); F(E(4, -26, 5, 7), lt(sk, .3)); g.restore();
  g.save(); g.translate(2, -46); g.rotate(Math.sin(o.t * 2.6) * .06 + (o.mood === 3 ? -.1 : o.mood === 4 ? .2 : 0) + (w ? sw * .05 : 0));
  for (const [x, sg, c] of [[-6, -1, dk('#f2e6c8', .2)], [6, 1, '#f2e6c8']]) V(SP(`M${x - 3},-8 Q${x + sg * 2},-24 ${x + sg * 9},-22 Q${x + sg * 3},-17 ${x + 4},-7Z`), c, x + sg * 3, -14, 8, 1.8);
  V(PL([-12, -3, -20, -9, -11, 2]), dk(sk, .15), -14, -3, 6, 1.6);
  V(SP('M-11,-2 Q-11,-12 1,-12 Q12,-12 12,-1 Q12,9 1,10 Q-11,9 -11,-2Z'), sk, 0, -1, 12);
  eyesX(o, sk, [[0, -2, 3.8, 1], [7.4, -2.2, 3.1, -1]], 'almond', '#ffd02a'); brows(o, [[0, -7.4, 6.6, 1], [7.4, -7.4, 5.2, -1]], '#3a0e14', 2.2);
  mouthX(o, 4, 4.6, 8, 'sharp', { fang: 1 }); V(PL([2, 9, 5, 15, 7, 9]), dk(sk, .35), 5, 11, 3, 1.2);
  g.restore();
  const h = arm(4, -32, 7, 7, 3.4, .25 - th * .3, -.7 + th * .6, sk);
  g.save(); g.translate(h[0] + th * 7, h[1]); g.rotate(-.12 + (o.u > 0 ? -.6 * o.u : 0));
  seg(-14, 0, 22, 0, 2, '#6a4426'); V(SP('M20,-6 L22,-6 L22,6 L20,6Z'), '#9aa0b0', 21, 0, 4, 1.4);
  for (const y of [-6, 0, 6]) V(PL([22, y - 1.4, 31, y, 22, y + 1.4]), '#c9ccd6', 26, y, 4, 1.2);
  g.restore(); V(E(h[0] + th * 7, h[1], 3, 3), sk, h[0], h[1], 3, 1.4);
  wing(-.5 - wingA, '#9a3044');
  g.restore();
}
function rospoD(o) {                                            // Rospo Velenoso: bitorzoli viola, occhioni, le guance si gonfiano e sputa
  const sk = '#7a4a9a', bel = '#dcc890', u = o.u, w = o.walking ? 1 : 0, p = o.ph * 1.3, hop = w ? Math.max(0, Math.sin(p)) : 0, puff = o.mood === 2 ? 1 : 0;
  g.save(); g.translate(0, -hop * 10); g.scale(1 - hop * .06 + puff * .04, 1 + hop * .08 - puff * .04);
  V(SP(`M-12,-6 Q-28,${-12 + hop * 8} -24,${2 + hop * 6} L-10,0Z`), dk(sk, .25), -18, -4, 10, 2); V(E(-22 - hop * 4, 1 + hop * 6, 6, 2.6), dk(sk, .25), -22, 1, 6, 1.6);
  const body = SP('M-20,-4 Q-22,-26 -2,-28 Q18,-29 23,-15 Q25,-2 14,0 L-16,0Z'); V(body, sk, 0, -14, 22);
  g.save(); g.clip(body); F(E(6, -2, 16, 6), bel); for (const [x, y, r] of [[-12, -20, 2.6], [-4, -24, 2], [-14, -11, 2], [-6, -15, 1.8], [10, -24, 1.6]]) { F(E(x, y, r + 1, r + 1), dk(sk, .2)); F(E(x - .5, y - .5, r, r), '#a07ac0'); } g.restore();
  if (puff) V(E(17, -8, 9, 7.4), '#e8bfe8', 17, -8, 9, 1.8);
  V(SP('M8,-9 Q14,-8 14,-1 L10,-1 Q10,-5 7,-6Z'), sk, 11, -5, 5, 1.6); for (const a of [-.5, 0, .5]) V(E(12 + a * 7, 0, 2.8, 1.6), lt(sk, .1), 12, 0, 3, 1);
  V(E(5, -27, 6.6, 6.2), sk, 5, -27, 6, 1.8); V(E(14, -26, 5.4, 5), sk, 14, -26, 5, 1.8);
  eyes(o, sk, [[5, -28, 4.6, 1], [14, -27, 3.8, -1]], '#f2c040'); brows(o, [[5, -34.4, 7, 1], [14, -32.6, 5.4, -1]], '#2a1440', 2.2);
  if (o.mood === 3) { const m = SP('M2,-15 Q13,-16 24,-14 Q20,-6 12,-6 Q4,-7 2,-15Z'); L(m, '#1b1238', 2.2); F(m, '#5a1230'); F(E(14, -9, 5, 2.4), '#f07aa0'); }
  else L(SP(`M2,-15 Q12,${o.mood === 4 ? -18 : -12} 24,-15`), '#1b1238', 2);
  F(E(20, -18, .9, .7), '#1b1238');
  g.restore();
}
function cornD(o) {                                             // Cornacchia Ladra: nera e lucida, moneta d'oro nel becco
  const bk = '#2c2840', u = o.u, f = Math.sin(o.t * 11), fly = -54 + Math.sin(o.t * 2.2) * 5 + (u < 0 ? -u * 26 : 0);
  g.save(); g.translate(u < 0 ? -u * 10 : 0, fly); g.rotate((u < 0 ? .45 * -u : -.12 * u) + .04);
  const wg = (a, col) => { g.save(); g.translate(-2, -4); g.rotate(a); const p = SP('M0,0 Q-6,-20 -24,-30 Q-21,-21 -28,-17 Q-20,-12 -25,-6 Q-14,-3 -9,4Z'); V(p, col, -12, -12, 18); L(SP('M-6,-6 L-22,-26 M-6,-4 L-25,-15 M-6,-2 L-22,-6'), lt(col, .14), 1); g.restore(); };
  wg(-.1 + f * .5, dk(bk, .25));
  V(SP('M-12,-2 L-31,-6 L-33,1 L-31,7 L-12,4Z'), bk, -22, 1, 10, 2);
  const body = E(0, 0, 15, 9.6, -.12); V(body, bk, 0, 0, 15); g.save(); g.clip(body); F(E(-3, -5, 9, 2.6), 'rgba(110,140,255,.35)'); g.restore();
  for (const x of [-2, 3]) L(SP(`M${x},8 l1,5 l-2,2 M${x + 1},13 l2,2`), '#4a4650', 1.4);
  g.save(); g.translate(13, -8); g.rotate(Math.sin(o.t * 3) * .08 + (o.mood === 4 ? .3 : 0));
  V(E(0, 0, 8.4, 7.6), bk, 0, 0, 8); F(E(-2, -4, 4, 1.6), 'rgba(110,140,255,.4)');
  V(PL([5, -2, 18, 1, 6, 3]), '#3a3a44', 10, 1, 6, 1.6); if (o.mood !== 3) { V(E(17, 2.4, 3.6, 3.6), '#f2c14e', 17, 2, 4, 1.4); F(E(16.4, 1.6, 1.2, 1.2), '#fff6c0'); } else { V(PL([6, 3, 16, 7, 6, 5]), '#3a3a44', 10, 5, 5, 1.4); }
  eyes(o, bk, [[0, -1, 3, 1], [5, -1.4, 2.3, -1]], '#7a5cff'); brows(o, [[0, -5, 5.4, 1], [5, -5, 4, -1]], '#000', 1.8);
  g.restore();
  wg(-.35 - f * .6, bk);
  g.restore();
}
function pip1(o, ph0) {                                         // un pipistrello dello sciame
  const fur = '#4a3a5a', mem = '#6a4a7a', f = Math.sin(o.t * 15 + ph0), u = o.u;
  g.save(); g.translate(u < 0 ? -u * 10 : 0, -46 + Math.sin(o.t * 3 + ph0) * 5); g.rotate(u < 0 ? .3 * -u : 0);
  const wg = (sg, col) => { g.save(); g.scale(sg, 1); g.rotate(f * .5); V(SP('M0,-2 Q8,-16 22,-14 Q19,-8 21,-4 Q15,-5 14,0 Q9,-2 7,3 Q3,1 0,3Z'), col, 10, -5, 12, 1.8); g.restore(); };
  wg(-1, dk(mem, .2));
  V(E(0, 0, 7, 8), fur, 0, 0, 8, 1.8);
  for (const sg of [-1, 1]) V(PL([sg * 2, -6, sg * 6, -16, sg * 7, -5]), fur, sg * 5, -9, 5, 1.4);
  eyes(o, fur, [[-2, -2, 2.4, 1], [2.6, -2, 2.4, -1]], '#ff4a3a'); brows(o, [[-2, -5.4, 4, 1], [2.6, -5.4, 4, -1]], '#120a20', 1.4);
  F(PL([-1.6, 3, -.6, 6, .4, 3]), '#fffdf4'); F(PL([.6, 3, 1.6, 6, 2.6, 3]), '#fffdf4'); L(SP('M-2,3 L3,3'), '#1b1238', 1);
  wg(1, mem);
  g.restore();
}
function cub1(o, ph0) {                                         // un lupetto: cucciolo grigio, testa grande, dentini
  const fur = '#8a8696', bel = '#d6cfc6', u = o.u, run = o.walking, p = o.ph * 1.7 + ph0;
  const hop = run ? -Math.abs(Math.sin(p)) * 4 : Math.sin(o.t * 4 + ph0) * .6, lunge = u < 0 ? -u * 14 : -u * 4;
  g.save(); g.translate(lunge, hop); g.rotate(run ? Math.sin(p) * .06 : u > 0 ? -.1 * u : .14 * -u);
  g.save(); g.translate(-14, -16); g.rotate(-.8 + Math.sin(o.t * 8 + ph0) * .35); V(SP('M0,-3 Q-12,-10 -18,-2 Q-14,4 0,3Z'), fur, -8, 0, 9, 1.8); F(E(-15, -1, 3, 2.4), bel); g.restore();
  const lg = (x, off, col) => { const a = run ? Math.sin(p + off) * .8 : 0, fx = x + Math.sin(a) * 7, fy = -(run ? Math.max(0, Math.cos(p + off)) * 3 : 0); seg(x, -9, fx, fy, 3.6, col); F(E(fx + 1.4, fy, 3, 2), dk(col, .3)); };
  lg(-9, 0, dk(fur, .3)); lg(6, Math.PI, dk(fur, .3));
  const body = E(-2, -14, 14, 9); V(body, fur, -2, -14, 14); g.save(); g.clip(body); F(E(2, -7, 10, 4), bel); g.restore();
  lg(-6, Math.PI * .5, fur); lg(9, Math.PI * 1.5, fur);
  g.save(); g.translate(12, -22); g.rotate((run ? Math.sin(p) * .05 : Math.sin(o.t * 3 + ph0) * .1) + (o.mood === 3 ? -.15 : o.mood === 4 ? .22 : 0));
  V(PL([-8, -6, -6, -20, 1, -8]), dk(fur, .2), -5, -11, 6, 1.6);
  V(E(0, 0, 11, 10), fur, 0, 0, 11);
  V(SP('M5,-2 Q14,-3 17,2 Q16,6 11,7 L5,6Z'), lt(fur, .1), 11, 3, 7, 1.8); V(E(16.6, 1.4, 2.4, 2), '#1c1a24', 16, 1, 2, 1);
  F(E(-3, 4, 2.6, 1.6), 'rgba(240,120,130,.3)');
  eyes(o, fur, [[1, -3, 4, 1], [8.4, -3.4, 3.2, -1]], '#ffc42a'); brows(o, [[1, -8.4, 6, 1], [8.4, -8.2, 4.8, -1]], '#3a3644', 1.8);
  mouthX(o, 10.5, 7, 7, 'snarl', { fang: 1 });
  V(PL([1, -7, 5, -21, 8, -6]), fur, 5, -12, 6, 1.6); F(PL([3, -8, 5, -16, 6.4, -7]), '#d8a0b0');
  g.restore(); g.restore();
}
function monkey1(o, ph0) {                                      // una scimmia alata: pelo marrone, muso chiaro, ali di piume, fez rosso e gilet
  const fur = '#7a5232', face = '#e8c49a', u = o.u, f = Math.sin(o.t * 9 + ph0), fly = -46 + Math.sin(o.t * 2.6 + ph0) * 5;
  g.save(); g.translate(u < 0 ? -u * 12 : -u * 3, fly); g.rotate(.12 + (u < 0 ? .3 * -u : -.12 * u));
  const wg = (a, col) => { g.save(); g.translate(-4, -22); g.rotate(a); const p = SP('M0,0 Q-4,-22 -20,-32 Q-18,-24 -26,-22 Q-19,-16 -26,-12 Q-17,-8 -21,-3 Q-11,-2 -6,4Z'); V(p, col, -12, -14, 18); L(SP('M-4,-4 L-18,-28 M-4,-2 L-23,-18 M-4,0 L-19,-6'), dk(col, .3), 1); g.restore(); };
  wg(-.2 + f * .5, '#9aa0b8');
  const tl = SP(`M-6,-6 Q-18,0 -18,-10 Q-18,-18 -11,-16 Q-7,-14 -10,-11`); L(tl, dk(fur, .7), 5); L(tl, fur, 3);
  for (const [x, a] of [[-3, .3], [4, -.1]]) { seg(x, -6, x + Math.sin(o.t * 3 + x + ph0) * 3, 8, 3.6, x < 0 ? dk(fur, .3) : fur); F(E(x + 2, 9, 3, 2), face); }
  const bd = E(0, -14, 9, 11); V(bd, fur, 0, -14, 11); g.save(); g.clip(bd); F(E(4, -12, 5, 8), face); g.restore();
  V(SP('M-9,-20 Q0,-26 9,-20 L8,-8 L3,-14 L-3,-14 L-8,-8Z'), '#3a6ab8', 0, -16, 10, 1.6); F(E(-4, -12, 1.2, 1.2), '#f2c14e'); F(E(-4, -16, 1.2, 1.2), '#f2c14e');
  g.save(); g.translate(5, -32); g.rotate(Math.sin(o.t * 2.4 + ph0) * .08 + (o.mood === 3 ? -.12 : o.mood === 4 ? .22 : 0));
  V(E(-9, 0, 4, 4.6), fur, -9, 0, 4, 1.6); F(E(-9, 0, 2, 2.6), face);
  V(E(0, 0, 10, 9.6), fur, 0, 0, 10);
  V(SP('M-3,-4 Q4,-8 9,-4 Q12,2 8,7 Q2,9 -3,5 Q-6,0 -3,-4Z'), face, 3, 1, 8, 1.6);
  eyesX(o, face, [[1, -2, 3.2, 1], [7, -2.2, 2.6, -1]], 'almond', '#6a3a1a'); brows(o, [[1, -6.2, 5.4, 1], [7, -6, 4.2, -1]], '#3a2010', 2);
  mouthX(o, 5, 4.6, 6.6, 'grin', { fang: 1 });
  V(SP('M-6,-8 L-5,-15 L5,-15 L6,-8Z'), '#c8302a', 0, -11, 6, 1.6); L(SP('M4,-15 Q9,-14 9,-8'), '#1b1238', 1.2); F(E(9, -7.4, 1.6, 1.6), '#f2c14e');
  g.restore();
  for (const [a, col] of [[-.1 + u * -.8, fur]]) { const h = arm(5, -20, 7, 7, 3.4, a, -.5, col); for (const t of [-.4, 0, .4]) { g.save(); g.translate(h[0], h[1]); g.rotate(h[2] + t); F(PL([1, -1.2, 5, 0, 1, 1.2]), '#fffdf4'); g.restore(); } }
  wg(-.45 - f * .6, '#b8bed0');
  g.restore();
}
function gargD(o) {                                             // il Gargoyle: di pietra, ali corte, corna, sempre accucciato, occhi di brace
  const st = '#8e8ea0', u = o.u, w = o.walking ? 1 : 0, sw = Math.sin(o.ph), hop = w ? -Math.abs(Math.sin(o.ph * .9)) * 6 : 0;
  g.save(); g.translate(0, hop); g.rotate(.18 + (u > 0 ? -.12 * u : .2 * -u));
  const tl = SP(`M-14,-14 Q-30,-8 -34,${-20 + Math.sin(o.t * 2) * 3}`); L(tl, dk(st, .7), 7); L(tl, dk(st, .2), 4); g.save(); g.translate(-34, -20 + Math.sin(o.t * 2) * 3); g.rotate(-1.2); V(PL([-4, 2, 0, -8, 4, 2]), dk(st, .2), 0, -2, 5, 1.6); g.restore();
  const wing = (a, col) => { g.save(); g.translate(-6, -46); g.rotate(a); const p = SP('M0,0 Q-8,-22 -26,-24 Q-20,-16 -24,-10 Q-16,-12 -16,-4 Q-9,-7 -6,2Z'); V(p, col, -12, -10, 16); L(SP('M0,0 L-24,-22 M0,0 L-22,-10'), dk(col, .4), 1.4); g.restore(); };
  wing(-.15 + Math.sin(o.t * 2) * .08, dk(st, .3));
  const hb = arm(-8, -44, 12, 12, 6, 1.5 + u * .4, -.4, dk(st, .3)); for (const t of [-.4, 0, .4]) { g.save(); g.translate(hb[0], hb[1]); g.rotate(hb[2] + t); F(PL([2, -1.6, 7, 0, 2, 1.6]), '#e8e4f0'); g.restore(); }
  for (const [x, c, off] of [[-6, dk(st, .3), Math.PI], [6, st, 0]]) { const a = w ? Math.sin(o.ph + off) * .4 : 0; seg(x, -22, x + 10 + Math.sin(a) * 6, -12, 8, c); seg(x + 10 + Math.sin(a) * 6, -12, x + 4 + Math.sin(a) * 6, 0, 6, c); V(E(x + 7 + Math.sin(a) * 6, 0, 7, 3), c, x + 7, 0, 7, 1.6); }
  const body = SP('M-16,-46 Q0,-56 14,-46 Q20,-30 12,-18 Q0,-12 -12,-18 Q-20,-30 -16,-46Z'); V(body, st, 0, -32, 22);
  g.save(); g.clip(body); L(SP('M-6,-48 L-2,-38 L-8,-28 M8,-34 L12,-26'), dk(st, .45), 1.4); F(E(4, -28, 8, 9), lt(st, .14)); g.restore();
  g.save(); g.translate(10, -56); g.rotate(Math.sin(o.t * 1.6) * .05 + (o.mood === 3 ? -.12 : o.mood === 4 ? .22 : 0)); g.scale(1.1, 1.1);
  for (const [x, c] of [[-6, dk(st, .2)], [4, st]]) V(SP(`M${x - 3},-8 Q${x - 4},-22 ${x - 12},-24 Q${x - 6},-18 ${x + 3},-7Z`), c, x - 5, -14, 8, 1.8);
  V(PL([-12, -2, -19, -8, -11, 4]), dk(st, .15), -13, -2, 5, 1.6);
  V(SP('M-11,-2 Q-11,-12 1,-12 Q12,-12 13,-2 Q14,9 4,11 Q-9,10 -11,-2Z'), st, 1, -1, 13);
  L(SP('M-4,-11 l2,4 l-2,3'), dk(st, .45), 1);
  eyesX(o, st, [[1, -3, 3.6, 1], [8.4, -3.2, 2.9, -1]], 'glow', '#ff7a2a'); brows(o, [[1, -8.4, 7, 1], [8.4, -8.2, 5.4, -1]], dk(st, .6), 3);
  V(E(12, 1, 3, 2.6), lt(st, .08), 12, 1, 3, 1.4);
  mouthX(o, 4, 5.6, 11, 'sharp', { fang: 1 }); if (o.mood <= 1) F(PL([7, 5.6, 9, 5.4, 8, 9]), '#fffdf4');
  g.restore();
  const h = arm(8, -44, 12, 12, 6, .7 - 1.8 * u, -.6, st); for (const t of [-.4, 0, .4]) { g.save(); g.translate(h[0], h[1]); g.rotate(h[2] + t); F(PL([2, -1.8, 9, 0, 2, 1.8]), '#e8e4f0'); L(PL([2, -1.8, 9, 0, 2, 1.8]), '#1b1238', .8); g.restore(); } V(E(h[0], h[1], 4.6, 4.6), st, h[0], h[1], 5, 1.6);
  wing(-.4 + Math.sin(o.t * 2 + 1) * .08, st);
  g.restore();
}
const grp = (fn, list) => o => { for (const [ox, oy, s2, v] of list) { g.save(); g.translate(ox, oy); g.scale(s2, s2); fn(Object.assign({}, o, { t: o.t + v * 1.3, ph: o.ph + v * 1.1 }), v * 2.1); g.restore(); } };
Object.assign(DRAW, {
  fuocofatuo: fatuoD, diavoletto: diavD, rospo: rospoD, cornacchia: cornD, gargoyle: gargD,
  sciame: grp(pip1, [[-34, 8, 1.2, 1], [32, -12, 1.1, 2], [-8, -24, 1.05, 3], [36, 12, 1.08, 4], [0, 0, 1.3, 0]]),
  lupetti: grp(cub1, [[-36, -2, 1.1, 1], [32, 5, 1.12, 2], [0, 0, 1.2, 0]]),
  scimmie: grp(monkey1, [[-40, 8, .86, 1], [38, -10, .9, 2], [0, 0, 1, 0]])
});
// ---------- gruppo 3: i rari ----------
function gattoD(o) {                                            // il Gatto: finto cieco, occhialoni scuri e bastone
  const fur = '#5e5e70', coat = '#6a4a7a', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 3), sw = Math.sin(o.ph);
  const tl = SP(`M-7,-30 Q-22,-30 -22,${-44 + Math.sin(o.t * 3) * 4} Q-22,-52 -15,-52`); L(tl, dk(fur, .7), 6); L(tl, fur, 3.6);
  g.save(); g.translate(0, b); arm(-4, -50, 9, 9, 3.8, 1.7 + sw * .5 * w + u * .3, -.5, dk(coat, .3)); g.restore();
  leg(-3, -26, 12, 12, 4.4, o, Math.PI, dk(fur, .3), '#2a2a34', .65); leg(3, -26, 12, 12, 4.4, o, 0, fur, '#3a3a44', .65);
  g.save(); g.translate(0, b); g.rotate(.05 + w * .08 + (u > 0 ? -.08 * u : .12 * -u));
  const tor = SP('M-9,-54 Q0,-58 9,-54 L12,-27 Q0,-23 -12,-27Z'); V(tor, coat, 0, -40, 16);
  g.save(); g.clip(tor); V(SP('M2,-46 L9,-46 L9,-38 L2,-38Z'), '#8a6a3a', 5, -42, 5, 1.2); L(SP('M3,-45 l1,1 M8,-45 l-1,1'), '#1b1238', .8); g.restore();
  L(SP('M0,-54 L0,-28'), dk(coat, .4), 1.2);
  g.save(); g.translate(3, -65); g.rotate(Math.sin(o.t * 2) * .05 + (o.mood === 3 ? -.12 : o.mood === 4 ? .2 : 0) + (w ? sw * .04 : 0));
  V(PL([-9, -4, -8, -20, -1, -8]), dk(fur, .2), -6, -10, 6, 1.6); 
  V(E(0, 0, 11, 10), fur, 0, 0, 11); F(E(6, 4, 6, 4), lt(fur, .35));
  V(PL([2, -8, 8, -21, 11, -5]), fur, 7, -11, 6, 1.6); F(PL([4, -8, 8, -17, 9.4, -7]), '#e8a0b0');
  eyesX(o, fur, [[0, -2, 3.2, 1], [7, -2.2, 2.6, -1]], 'lidded', '#9ad040'); brows(o, [[0, -8.4, 5.6, 1], [7, -8.4, 4.4, -1]], '#2a2a34', 1.8);
  const gy = o.mood >= 2 ? 3.6 : 0; for (const [x, r] of [[0, 4], [7.2, 3.4]]) { V(E(x, -2 + gy, r, r), '#1c1a24', x, -2 + gy, r, 1.4); F(E(x - r * .35, -3 + gy, r * .3, r * .22), 'rgba(255,255,255,.6)'); } L(SP(`M4,${-2 + gy} L3.8,${-2 + gy}`), '#1c1a24', 1.4);
  V(E(10, 3, 1.6, 1.3), '#e86a8a', 10, 3, 1.6, .8); mouthX(o, 7, 6, 5.6, 'oh');
  for (const dy of [3, 5.5]) L(SP(`M11,${dy} l7,${dy - 4}`), 'rgba(255,255,255,.55)', .7);
  g.restore();
  const h = arm(5, -50, 9, 9, 3.8, .9 - 1.8 * u, -.4, coat);
  atHand(h, -1.2, () => { seg(0, 14, 0, -26, 2.2, '#6a4426'); L(SP('M0,-26 Q0,-33 -5,-33 Q-9,-32 -8,-28'), '#6a4426', 2.6); });
  V(E(h[0], h[1], 3, 3), fur, h[0], h[1], 3, 1.4);
  g.restore();
}
function volpeD(o) {                                            // la Volpe: furba, giacca blu, coda folta e sacco dell'oro
  const fur = '#d8742a', jk = '#3a5a8a', cr = '#f4efe6', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 3), sw = Math.sin(o.ph);
  g.save(); g.translate(-6, -32 + b); g.rotate(Math.sin(o.t * 2.4) * .12 + (w ? Math.sin(o.ph) * .15 : 0)); V(SP('M0,0 Q-22,4 -26,-16 Q-24,-28 -15,-24 Q-14,-10 0,-6Z'), fur, -14, -10, 14); F(E(-22, -22, 5.4, 5), cr); g.restore();
  g.save(); g.translate(0, b); arm(-4, -54, 10, 10, 3.8, 1.7 + sw * .5 * w, -.5, dk(jk, .3)); g.restore();
  leg(-3, -28, 13, 13, 4.4, o, Math.PI, dk(fur, .3), '#2a1a14', .7); leg(3, -28, 13, 13, 4.4, o, 0, fur, '#3a2418', .7);
  g.save(); g.translate(0, b); g.rotate(.06 + w * .09 + (u > 0 ? -.08 * u : .12 * -u));
  V(SP('M-10,-58 Q0,-62 10,-58 L12,-29 L4,-27 L0,-35 L-4,-27 L-12,-29Z'), jk, 0, -44, 16);
  F(PL([-3, -58, 3, -58, 0, -44]), cr); for (const y of [-50, -42, -34]) V(E(4.6, y, 1.5, 1.5), '#f2c14e', 4.6, y, 1.5, .8);
  g.save(); g.translate(4, -69); g.rotate(Math.sin(o.t * 2.2) * .05 + (o.mood === 3 ? -.12 : o.mood === 4 ? .2 : 0) + (w ? sw * .04 : 0));
  V(PL([-9, -3, -8, -22, 0, -8]), dk(fur, .2), -5, -10, 6, 1.6); F(PL([-9, -16, -8, -22, -5, -17]), '#1c1a24');
  V(E(0, 0, 10, 9.6), fur, 0, 0, 10);
  V(SP('M4,-4 Q16,-3 23,2 Q22,6 16,7 L4,7Z'), fur, 13, 2, 9, 1.8); F(SP('M3,3 Q12,4 22,4 Q20,7 14,8 Q6,9 3,6Z'), cr); V(E(23, 2, 2.4, 2), '#1c1a24', 23, 2, 2, 1);
  F(SP('M-9,2 Q-4,8 2,6 Q-2,1 -9,2Z'), cr);
  V(PL([2, -6, 8, -24, 11, -5]), fur, 7, -12, 6, 1.6); F(PL([6, -18, 8, -24, 9.6, -17]), '#1c1a24');
  eyesX(o, fur, [[0, -2, 3.2, 1], [7, -2.4, 2.6, -1]], 'almond', '#7ad04a'); brows(o, [[0, -7.6, 5.6, 1], [7, -7.6, 4.4, -1]], dk(fur, .6), 2);
  if (o.mood === 0) L(SP('M-3,-3.6 Q0,-5 3,-3.6 M5,-3.8 Q7,-5 9.4,-3.8'), dk(fur, .5), 1.6);
  mouthX(o, 11, 7.6, 7, 'smirk', { fang: 1 });
  g.restore();
  const h = arm(5, -54, 10, 10, 3.8, .7 - 1.9 * u, -.5, jk);
  atHand(h, -.2, () => { V(E(0, 9, 8.4, 9.4), '#c8a050', 0, 9, 9); L(SP('M-4,1 Q0,4 4,1'), '#7a5530', 2); F(E(0, -1, 4, 2), '#7a5530'); F(E(-3, 11, 1.6, 1.6), '#f2d070'); F(E(3, 7, 1.2, 1.2), '#f2d070'); if (o.mood >= 2) F(E(6, 2, 2.6, 2.6), '#fff3a0', '#ffe060'); });
  V(E(h[0], h[1], 3, 3), fur, h[0], h[1], 3, 1.4);
  g.restore();
}
function pumpkinB(x, y, t, s = 1) { g.save(); g.translate(x, y); g.scale(s, s); V(E(0, 0, 6.6, 5.6), '#e8842a', 0, 0, 7, 1.6); L(SP('M0,-5 Q-3,0 0,5 M-3.4,-4.4 Q-6,0 -3.4,4.4 M3.4,-4.4 Q6,0 3.4,4.4'), '#b85a1a', 1); seg(0, -5, 1, -8, 1.6, '#4a7a2a');
  L(SP('M1,-8 Q4,-12 6,-11'), '#3a3a3a', 1.2); glowB(6, -11, 8, 'rgba(255,200,60,.8)'); F(E(6, -11, 1.6, 1.6), '#fff6a0'); g.restore(); }
function gnomoD(o) {                                            // lo Gnomo: cappello rosso, barba bianca, lancia zucche esplosive
  const sk = '#f0c8a0', sh = '#3a6ac8', hat = '#d8443a', pa = '#6a4a2a', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 3.4), sw = Math.sin(o.ph);
  const hold = o.atk < 0 || o.atk < .5;
  g.save(); g.translate(0, b); arm(-6, -34, 8, 8, 4, 1.7 + sw * .6 * w, -.5, dk(sh, .3)); g.restore();
  leg(-4, -18, 8, 9, 4.8, o, Math.PI, dk(pa, .25), '#3a2418', .8); leg(4, -18, 8, 9, 4.8, o, 0, pa, '#4a3020', .8);
  g.save(); g.translate(0, b); g.rotate(.05 + w * .09 + (u > 0 ? -.1 * u : .15 * -u));
  V(SP('M-11,-38 Q0,-44 11,-38 Q14,-24 10,-16 L-10,-16 Q-14,-24 -11,-38Z'), sh, 0, -28, 15);
  F(SP('M-12,-22 L12,-22 L12,-18 L-12,-18Z'), '#4a3020'); V(SP('M-2,-23 L4,-23 L4,-17 L-2,-17Z'), '#f2c14e', 1, -20, 3, 1);
  g.save(); g.translate(2, -48); g.rotate(Math.sin(o.t * 2.4) * .06 + (o.mood === 3 ? -.12 : o.mood === 4 ? .22 : 0) + (w ? sw * .05 : 0));
  V(E(0, 0, 10, 9.6), sk, 0, 0, 10);
  const beard = SP(`M-9,1 Q-10,14 -2,20 Q2,${17 + Math.sin(o.t * 3)} 4,21 Q8,17 12,18 Q14,10 11,2 Q6,6 1,5 Q-4,6 -9,1Z`); V(beard, '#f4f0ea', 1, 10, 12, 1.8);
  L(SP('M-4,10 Q-2,14 -4,17 M4,11 Q6,15 5,18'), '#c8c4d0', 1);
  eyesX(o, sk, [[-1, -3, 3, 1], [5.6, -3.2, 2.5, -1]], 'beady', '#3a6ac8'); brows(o, [[-1, -8, 6, 1], [5.6, -7.8, 4.8, -1]], '#f4f0ea', 3);
  V(E(5.6, 2, 3.4, 2.8), '#f0907a', 5.6, 2, 3, 1.2);
  if (o.mood === 3 || o.mood === 2) mouthX(o, 3, 7, 6, 'frown');
  const sway = Math.sin(o.t * 3) * 3 + (w ? sw * 3 : 0);
  V(SP(`M-11,-5 Q-8,-24 ${-2 + sway},-34 Q${-8 + sway},-40 ${-14 + sway},-36 Q${-4 + sway},-30 6,-28 Q10,-16 12,-5 Q0,-9 -11,-5Z`), hat, 0, -18, 16);
  F(SP('M-11.4,-6 Q0,-10 12.4,-6 L12.6,-3 Q0,-7 -11.6,-3Z'), dk(hat, .3));
  g.restore();
  const h = arm(5, -34, 8, 8, 4, .9 - 2.6 * u, -.5 + u * .4, sh);
  if (hold) pumpkinB(h[0] + 3, h[1] - 3, o.t, 1);
  V(E(h[0], h[1], 3.2, 3.2), sk, h[0], h[1], 3, 1.4);
  g.restore();
}
function spaventaD(o) {                                         // lo Spaventapasseri: paglia, toppe, sacco cucito per faccia, il corvo sulla spalla
  const sack = '#d8c08a', sh = '#4a7ac0', pa = '#7a6a42', hat = '#5a4a3a', straw = '#f2d060', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 3), sw = Math.sin(o.ph);
  const tuft = (x, y, a, n = 4) => { for (let i = 0; i < n; i++) { const aa = a + (i - n / 2) * .3; L(SP(`M${x},${y} l${Math.cos(aa) * 7},${Math.sin(aa) * 7}`), straw, 1.4); } };
  g.save(); g.translate(0, b); const hb = arm(-6, -68, 14, 13, 4.8, 3.05 + Math.sin(o.t * 2) * .08, .2 - u * .2, dk(sh, .3)); tuft(hb[0], hb[1], hb[2]); g.restore();
  leg(-4, -38, 18, 18, 5.6, o, Math.PI, dk(pa, .25), '#4a3a2a', .5); leg(4, -38, 18, 18, 5.6, o, 0, pa, '#5a4a32', .5);
  g.save(); g.translate(0, b); g.rotate(.03 + (w ? sw * .07 : 0) + (u > 0 ? -.08 * u : .12 * -u));
  tuft(-4, -36, 1.9, 3); tuft(5, -36, 1.2, 3);
  const tor = SP('M-12,-74 Q0,-79 12,-74 L13,-38 Q0,-35 -13,-38Z'); V(tor, sh, 0, -56, 22);
  g.save(); g.clip(tor); for (const x of [-8, -2, 4, 10]) L(SP(`M${x},-80 L${x},-34`), 'rgba(200,40,40,.35)', 2); for (const y of [-68, -58, -48]) L(SP(`M-14,${y} L14,${y}`), 'rgba(200,40,40,.3)', 2);
  V(SP('M-9,-52 L-1,-52 L-1,-44 L-9,-44Z'), '#c86a3a', -5, -48, 5, 1.2); L(SP('M-9,-52 l1,1 M-1,-52 l-1,1 M-9,-44 l1,-1 M-1,-44 l-1,-1'), '#1b1238', .8);
  V(SP('M4,-70 L10,-70 L10,-64 L4,-64Z'), '#6aa044', 7, -67, 4, 1.2); g.restore();
  L(SP('M-13,-40 L13,-40'), '#7a5530', 3); tuft(0, -78, -1.6, 5);
  g.save(); g.translate(-23, -70 + Math.sin(o.t * 4) * 1.2); g.scale(.74, .74); crowD(Object.assign({}, o, { mood: Math.sin(o.t * .9) > .85 ? 3 : 0, u: 0, atk: -1 }), { perch: 1 }); g.restore();
  g.save(); g.translate(4, -88); g.rotate(-.12 + Math.sin(o.t * 1.6) * .08 + (o.mood === 3 ? -.1 : o.mood === 4 ? .24 : 0) + (w ? sw * .07 : 0)); g.scale(1.18, 1.18);
  const hd = SP('M-10,-2 Q-11,-14 1,-15 Q12,-14 12,-2 Q13,9 2,11 Q-10,10 -10,-2Z'); V(hd, sack, 1, -2, 13);
  g.save(); g.clip(hd); for (let i = 0; i < 9; i++) L(SP(`M${-10 + i * 3},-15 l0,26`), 'rgba(120,90,40,.18)', .8); g.restore();
  eyesX(o, sack, [[-1, -3, 3.3, 1], [6.6, -3.2, 2.7, -1]], 'beady', '#2a1a10'); brows(o, [[-1, -8.6, 6, 1], [6.6, -8.4, 4.8, -1]], '#3a2a1a', 1.8);
  V(PL([3, 0, 11, 3, 3, 4]), '#e8842a', 6, 2, 4, 1.2);
  mouthX(o, 3, 7, 10, 'gap'); for (const x of [-1, 2, 5, 8]) L(SP(`M${x},5 l0,4`), '#3a2a1a', 1);
  tuft(-10, 2, 2.4, 3); tuft(11, 2, .8, 3);
  V(SP('M-18,-9 Q0,-16 19,-8 Q21,-4 16,-4 Q0,-9 -16,-3 Q-21,-4 -18,-9Z'), hat, 0, -7, 18);
  V(SP('M-9,-11 Q-7,-24 2,-26 Q10,-24 11,-11 Q0,-14 -9,-11Z'), hat, 1, -18, 11); F(SP('M-8,-12 Q1,-15 10.6,-12 L10.8,-14.6 Q1,-17 -8.4,-14.6Z'), '#c8302a');
  V(SP('M2,-24 L7,-24 L7,-19 L2,-19Z'), '#6aa0d0', 4, -21, 3, 1);
  g.restore();
  const h = arm(6, -68, 14, 13, 4.8, .5 - 2 * u, -.6 + u * .3, sh); tuft(h[0], h[1], h[2], 3);
  atHand(h, -.5, () => { seg(0, 8, 0, -16, 2.4, '#6a4426'); V(SP('M0,-16 Q16,-22 20,-8 Q14,-16 2,-12Z'), '#b8bcc8', 10, -14, 9, 1.6); F(E(12, -16, 1.4, 1), '#a8603a'); });
  g.restore();
}
function matrignaD(o) {                                         // la Matrigna: alta, secca, colletto alto, ventaglio
  const dr = '#4a2a5a', dr2 = '#6a3a7a', sk = '#f0dcc8', hair = '#8a8a9a', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 2), sw = Math.sin(o.ph) * (w ? 4 : 0) + Math.sin(o.t * 2) * 1.5;
  g.save(); g.translate(0, b);
  for (const x of [-5, 6]) V(E(x + (w ? Math.sin(o.ph + (x > 0 ? 0 : Math.PI)) * 4 : 0) + 3, -1, 5, 2.4), '#2a1a2a', x, -1, 5, 1.4);
  const sk1 = SP(`M-8,-60 Q-16,-30 ${-18 + sw},-2 Q0,${2} ${18 + sw},-2 Q14,-30 8,-60Z`); V(sk1, dr, 0, -30, 30);
  g.save(); g.clip(sk1); for (const x of [-8, 0, 8]) L(SP(`M${x * .4},-60 Q${x},-30 ${x * 1.5 + sw},0`), dk(dr, .3), 1.4); F(SP(`M-20,-6 L22,-6 L22,2 L-20,2Z`), dr2); g.restore();
  arm(-6, -80, 11, 11, 3.6, 1.55 + Math.sin(o.t * 1.6) * .06, -.6, dk(dr, .25));
  V(SP('M-8,-84 Q0,-88 8,-84 L9,-58 Q0,-55 -9,-58Z'), dr, 0, -72, 14); F(SP('M-9,-62 L9,-62 L9,-58 L-9,-58Z'), '#2a1a2a'); V(E(0, -60, 2.4, 2.4), '#7af0c0', 0, -60, 2, 1);
  g.save(); g.translate(1, -97); g.rotate(Math.sin(o.t * 1.4) * .04 + (o.mood === 3 ? -.1 : o.mood === 4 ? .2 : 0) + (w ? Math.sin(o.ph) * .03 : 0));
  V(SP('M-12,10 Q-20,-6 -12,-14 Q-6,-8 -4,-2 Q-4,-14 2,-18 Q8,-8 6,0 Q10,-10 16,-10 Q16,2 8,12Z'), '#ece6f2', 0, -2, 18, 1.8);
  V(SP('M-7,-4 Q-8,-14 1,-14 Q9,-13 9,-3 Q9,8 2,11 Q-6,9 -7,-4Z'), sk, 1, -2, 11);
  V(E(-2, -15, 8, 5.4), hair, -2, -15, 8, 1.6); V(E(-2, -22, 5, 4.4), hair, -2, -22, 5, 1.4);
  F(E(0, -4, 3.4, 2), 'rgba(140,60,160,.3)'); F(E(6.6, -4.2, 2.6, 1.6), 'rgba(140,60,160,.3)');
  eyesX(o, sk, [[0, -3, 2.8, 1], [6.6, -3.2, 2.3, -1]], 'lidded', '#4a8a3a'); brows(o, [[0, -7.4, 5.4, 1], [6.6, -7.4, 4.4, -1]], '#4a4a5a', 1.4);
  V(PL([6, -3, 13, 3, 7, 4]), sk, 8, 1, 4, 1.2); F(E(-3, 3, .9, .9), '#4a2a2a');
  mouthX(o, 4, 7, 5, 'frown', { lips: '#8a1a3a' });
  g.restore();
  const h = arm(6, -80, 11, 11, 3.6, .5 - 1.6 * u, -.6, dr);
  g.save(); g.translate(h[0], h[1]); g.rotate(-.9 + (o.atk >= 0 ? Math.sin(o.atk * Math.PI * 2) * .5 : Math.sin(o.t * 4) * .15));
  const fan = new Path2D(); fan.moveTo(0, 0); fan.arc(0, 0, 16, -Math.PI * .95, -Math.PI * .05); fan.closePath(); V(fan, '#c8302a', 0, -8, 14, 1.6);
  for (let i = 0; i < 7; i++) { const a = -Math.PI * .95 + i * Math.PI * .9 / 6; L(SP(`M0,0 L${Math.cos(a) * 15},${Math.sin(a) * 15}`), '#3a0e14', .9); }
  g.restore(); V(E(h[0], h[1], 2.6, 2.6), sk, h[0], h[1], 3, 1.2);
  g.restore();
}
function sorellaD(o, v) {                                       // le sorellastre: tonde, capelli enormi, una scarpa come arma
  const dress = v ? '#c87ad8' : '#ff8aa8', hair = v ? '#c8642a' : '#4a3020', sk = '#f0c8a8', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 3.4), sw = Math.sin(o.ph);
  leg(-4, -16, 8, 8, 4.4, o, Math.PI, dk(sk, .2), '#c8302a', .7); leg(4, -16, 8, 8, 4.4, o, 0, sk, '#c8302a', .7);
  g.save(); g.translate(0, b); g.rotate((w ? sw * .06 : 0) + (u > 0 ? -.08 * u : .12 * -u));
  arm(-8, -38, 8, 8, 4.4, 1.6 + sw * .5 * w, -.4, dk(sk, .2));
  const sk1 = SP('M-9,-36 Q-22,-20 -20,-12 Q0,-6 20,-12 Q22,-20 9,-36Z'); V(sk1, dress, 0, -24, 22);
  F(SP('M-20,-14 Q-15,-10 -10,-14 Q-5,-10 0,-14 Q5,-10 10,-14 Q15,-10 20,-14 L20,-11 Q0,-5 -20,-11Z'), lt(dress, .4));
  V(E(0, -40, 11, 9), dress, 0, -40, 11); F(E(0, -36, 9, 1.6), lt(dress, .4));
  g.save(); g.translate(1, -55); g.rotate(Math.sin(o.t * 2.2 + v) * .06 + (o.mood === 3 ? -.12 : o.mood === 4 ? .22 : 0) + (w ? sw * .05 : 0));
  V(SP('M-15,4 Q-23,-14 -8,-24 Q6,-31 16,-18 Q22,-6 13,3 Q2,-6 -15,4Z'), hair, 0, -10, 20);
  for (const [x, y] of [[-14, -6], [-10, -18], [2, -24], [13, -15]]) V(E(x, y, 5, 4.4), hair, x, y, 5, 1.4);
  V(E(1, -1, 9, 9), sk, 1, -1, 9);
  F(E(-4, 3, 2.6, 1.6), 'rgba(240,100,110,.45)'); F(E(7, 3, 2.2, 1.4), 'rgba(240,100,110,.45)');
  eyesX(o, sk, [[-1, -2, 3, 1], [5.6, -2.2, 2.5, -1]], 'lashes', '#4a6ad8'); brows(o, [[-1, -6.8, 5.4, 1], [5.6, -6.6, 4.4, -1]], hair, 1.6);
  L(SP('M-4,-4 l-1.6,-1.2 M-4,-2.6 l-1.8,0'), '#1b1238', .9);
  mouthX(o, 3, 5, 5, 'pout', { lips: '#d8304a' });
  V(E(-10, -18, 4, 3), v ? '#ffe04a' : '#7ad8e8', -10, -18, 3, 1.2);
  g.restore();
  const h = arm(7, -38, 8, 8, 4.4, .6 - 2 * u, -.4, sk);
  atHand(h, -1.1, () => { V(SP('M-2,0 L-3,-10 Q4,-14 12,-12 Q14,-8 8,-6 Q3,-5 2,0Z'), '#c8302a', 4, -7, 8, 1.4); seg(-2, 0, -3, 5, 1.6, '#c8302a'); });
  g.restore();
}
function ratHead(o, sc2, crown) {
  const fur = '#9a92aa';
  g.save(); g.scale(sc2, sc2);
  V(E(-5, -9, 5, 6), dk(fur, .2), -5, -9, 5, 1.6); F(E(-5, -9, 2.6, 3.4), '#e8a0b0');
  V(SP('M-8,-1 Q-8,-11 2,-11 Q10,-10 17,-2 Q19,2 15,4 Q4,7 -5,5 Q-9,3 -8,-1Z'), fur, 3, -2, 12);
  V(E(18, -.4, 2.4, 2), '#ff8aa8', 18, 0, 2, 1); for (const dy of [-1, 1.6]) L(SP(`M15,${dy} l9,${dy * 1.4}`), 'rgba(40,30,50,.5)', .7);
  eyesX(o, fur, [[3, -4, 3, 1], [8.6, -4.4, 2.3, -1]], 'beady', '#c82a3a'); brows(o, [[3, -8.4, 4.6, 1], [8.6, -8.2, 3.6, -1]], dk(fur, .6), 1.4);
  if (o.mood === 3) mouth(o, 12, 3, 5); else { F(SP('M11,3 L14,3 L13.8,6.4 L11.2,6.4Z'), '#fffdf4'); L(SP('M11,3 L14,3 L13.8,6.4 L11.2,6.4Z'), '#1b1238', .8); }
  V(E(1, -11, 5.4, 6.4), fur, 1, -11, 5, 1.6); F(E(1.4, -10.6, 3, 4), '#f2a4b8');
  if (crown) V(SP('M-5,-11 L-6,-19 L-2,-15 L1,-21 L4,-15 L8,-19 L7,-11Z'), '#f2c14e', 1, -15, 7, 1.4);
  g.restore();
}
function retopiD(o) {                                           // il Re dei Topi: tre teste coronate, mantello con l'ermellino, spadino
  const fur = '#9a92aa', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 3), sw = Math.sin(o.ph) * (w ? 4 : 0);
  const tl = SP(`M-8,-30 Q-26,-24 -30,${-8 + Math.sin(o.t * 3) * 4} Q-34,4 -24,6`); L(tl, dk('#e8a0b0', .5), 4.4); L(tl, '#e8a0b0', 2.4);
  g.save(); g.translate(0, b);
  const cape = SP(`M-10,-70 Q-24,-40 ${-24 + sw},-6 L${10 + sw * .5},-10 Q8,-40 10,-70Z`); V(cape, '#a8283a', -6, -38, 30);
  L(SP(`M-10,-70 Q-24,-40 ${-24 + sw},-6`), '#f4f0ea', 4); for (let i = 0; i < 5; i++) F(E(-14 - i * 2.4 + sw * i / 5, -62 + i * 13, 1, 1.6), '#1b1238');
  arm(-6, -60, 11, 10, 4.4, 1.7 + Math.sin(o.ph) * .5 * w, -.5, dk(fur, .3));
  g.restore();
  leg(-5, -32, 14, 15, 5, o, Math.PI, dk(fur, .3), '#e8a0b0', .7); leg(5, -32, 14, 15, 5, o, 0, fur, '#f0b0c0', .7);
  g.save(); g.translate(0, b); g.rotate(.06 + w * .08 + (u > 0 ? -.08 * u : .12 * -u));
  const bd = E(0, -48, 13, 20); V(bd, fur, 0, -48, 20); g.save(); g.clip(bd); F(E(5, -42, 8, 14), lt(fur, .35)); g.restore();
  L(SP('M-10,-62 L11,-36'), '#f2c14e', 3.4); V(E(2, -50, 3, 3), '#e8384a', 2, -50, 3, 1);
  for (const [x, y, s2, v, c] of [[-10, -70, .82, 1, 1], [14, -72, .85, 2, 1], [2, -80, 1, 0, 1]]) { g.save(); g.translate(x, y); g.rotate(Math.sin(o.t * 2 + v * 2) * .1 + (o.mood === 4 ? .2 : 0)); ratHead(Object.assign({}, o, { blink: (o.t * 3 + v) % 4 < .15 ? .1 : o.blink }), s2, c); g.restore(); }
  const h = arm(7, -60, 11, 10, 4.6, .3 - 1.2 * u, -.3 + u * .3, fur);
  atHand(h, -.15 + (o.u < 0 ? .5 : 0), () => { V(SP('M-5,-1 Q0,-5 5,-1 L4,1 Q0,-2 -4,1Z'), '#f2c14e', 0, -1, 4, 1); seg(0, -2, 0, -28, 1.6, '#dfe6f2'); F(E(0, 2, 1.8, 1.8), '#f2c14e'); });
  V(E(h[0], h[1], 3, 3), fur, h[0], h[1], 3, 1.2);
  g.restore();
}
function zenzeroD(o) {                                          // l'Omino di Pan di Zenzero: biscotto con la glassa, corre come un matto
  const ck = '#c47a3a', ic = '#fff6ec', u = o.u, w = o.walking ? 1 : 0, sw = Math.sin(o.ph * 1.3), b = w ? -Math.abs(Math.sin(o.ph * 1.3)) * 5 : Math.sin(o.t * 5) * .8;
  const limb = (x1, y1, x2, y2) => { seg(x1, y1, x2, y2, 7.5, ck); const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, mx = x1 + dx * .8, my = y1 + dy * .8;
    L(SP(`M${mx + nx * 3},${my + ny * 3} L${mx + dx * .05 - nx * 3},${my + dy * .05 - ny * 3} L${mx + dx * .1 + nx * 3},${my + dy * .1 + ny * 3}`), ic, 1.3); };
  const run = o.walking ? 1 : 0, ph = o.ph * 1.3;
  g.save(); g.translate(0, b); g.rotate(.06 + run * .18 + (u > 0 ? -.1 * u : .18 * -u));
  const la = s => run ? Math.sin(ph + s) * 1.0 : 0;
  limb(-3, -14, -3 + Math.sin(la(Math.PI)) * 12, -14 + Math.cos(la(Math.PI)) * 12);
  limb(-5, -30, -5 - Math.cos(1.2 + la(0)) * 11, -30 + Math.sin(1.2 + la(0)) * 11);
  const bd = SP('M-9,-34 Q0,-38 9,-34 L10,-14 Q0,-10 -10,-14Z'); V(bd, ck, 0, -24, 14);
  for (const [y, c] of [[-29, '#e8384a'], [-23, '#4ac060'], [-17, '#e8384a']]) V(E(1, y, 2.2, 2.2), c, 1, y, 2, 1);
  limb(3, -14, 3 + Math.sin(la(0)) * 12 + (o.u < 0 ? 6 : 0), -14 + Math.cos(la(0)) * 12);
  g.save(); g.translate(1, -44); g.rotate(Math.sin(o.t * 3) * .07 + (o.mood === 3 ? -.12 : o.mood === 4 ? .22 : 0) + run * sw * .06);
  V(E(0, 0, 11, 10.5), ck, 0, 0, 11);
  L(SP('M-8,-6 Q-6,-10 -3,-8 Q0,-12 3,-8 Q6,-11 8,-6'), ic, 1.6);
  eyes(o, ck, [[-3, -1, 3, 1], [4, -1.2, 2.6, -1]], '#3a1a0a'); brows(o, [[-3, -5.6, 5, 1], [4, -5.4, 4, -1]], '#5a2a10', 1.8);
  F(E(-6, 4, 2.2, 1.4), 'rgba(240,110,90,.5)'); F(E(7, 4, 2, 1.3), 'rgba(240,110,90,.5)');
  mouth(o, .6, 5, 7); if (o.mood <= 1) L(SP('M-3,4.4 Q.6,7.6 4.4,4.2'), ic, 1.4);
  g.restore();
  const aa = run ? Math.sin(ph + Math.PI) * 1.1 : 0, ex = 5 + Math.cos(.9 + aa - u * 1.6) * 11, ey = -30 + Math.sin(.9 + aa - u * 1.6) * 11;
  limb(5, -30, ex, ey);
  g.restore();
}
function mummiaD(o) {                                           // la Mummia: bende, occhi che brillano, braccia tese, una benda che svolazza
  const bd = '#e8dcc0', sh = dk(bd, .25), u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 2), sw = Math.sin(o.ph);
  const wrap = (p, cx, cy, r) => { V(p, bd, cx, cy, r); g.save(); g.clip(p); for (let i = -6; i < 8; i++) L(SP(`M${cx - r},${cy + i * 4.4 - r * .3} L${cx + r},${cy + i * 4.4 + r * .3}`), sh, 1); g.restore(); };
  const reach = -.18 - u * .7 + Math.sin(o.t * 1.8) * .05;
  g.save(); g.translate(0, b); arm(-4, -68, 13, 12, 5.2, reach - .06, .1, sh); g.restore();
  leg(-5, -38, 18, 18, 6.4, o, Math.PI, sh, sh, .35); leg(5, -38, 18, 18, 6.4, o, 0, bd, bd, .45);
  g.save(); g.translate(0, b); g.rotate(.08 + w * .08 + Math.sin(o.ph * .5) * .05 * w + (u > 0 ? -.06 * u : .12 * -u));
  const fl = SP(`M-8,-50 Q-22,${-44 + Math.sin(o.t * 4) * 4} -30,${-46 + Math.sin(o.t * 4 + 1) * 6} L-30,${-42 + Math.sin(o.t * 4 + 1) * 6} Q-22,${-40 + Math.sin(o.t * 4) * 4} -8,-46Z`); V(fl, bd, -18, -46, 12, 1.4);
  wrap(SP('M-11,-74 Q0,-80 11,-74 Q14,-56 11,-38 Q0,-34 -11,-38 Q-14,-56 -11,-74Z'), 0, -56, 20);
  F(E(4, -64, 3, 2), 'rgba(80,60,40,.3)');
  g.save(); g.translate(3, -86); g.rotate(.08 + Math.sin(o.t * 1.4) * .06 + (o.mood === 3 ? -.12 : o.mood === 4 ? .24 : 0) + (w ? sw * .05 : 0)); g.scale(1.1, 1.1);
  wrap(E(0, 0, 10, 11), 0, 0, 11);
  const a = o.mood === 0 ? 0 : o.mood === 4 ? -.4 : .5;
  F(SP(`M-8,${-4 + a * 2} Q2,-6 11,${-4 - a * 2} L11,${0 - a} Q2,1 -8,${0 + a}Z`), '#2a1a20');
  if (o.mood !== 4 && o.blink > .5) for (const [x, r] of [[0, 1.8], [7, 1.5]]) { glowB(x, -2, 8, 'rgba(190,255,90,.6)'); F(E(x, -2, r, r), '#d8ff7a'); }
  else L(SP('M-2,-2 l3,1 M6,-2 l3,1'), '#d8ff7a', 1.2);
  const mo = o.mood === 3 ? 4 : o.mood === 2 ? 1 : 1.4 + Math.sin(o.t * 2) * .6; F(E(4, 6, 4, mo), '#2a1a20');
  g.restore();
  const h = arm(8, -68, 13, 12, 5.4, reach, .06, bd);
  for (const t of [-.35, 0, .35]) { g.save(); g.translate(h[0], h[1]); g.rotate(h[2] + t); seg(0, 0, 7, 0, 2.2, bd); g.restore(); }
  V(E(h[0], h[1], 4, 4), bd, h[0], h[1], 4, 1.4);
  const ex = h[0] - 6, ey = h[1] + 2; L(SP(`M${ex},${ey} q-4,${8 + Math.sin(o.t * 5) * 3} 2,14`), bd, 3);
  g.restore();
}
function pupazzoD(o) {                                          // Pupazzo a Molla: scatola a righe, molla, testa da pagliaccio con la gorgiera
  const u = o.u, w = o.walking ? 1 : 0, hop = w ? -Math.abs(Math.sin(o.ph * 1.1)) * 7 : 0, sq = w ? Math.max(0, -Math.sin(o.ph * 2.2)) * .06 : 0;
  g.save(); g.translate(0, hop); g.scale(1 + sq, 1 - sq);
  V(PL([-14, -26, -22, -44, 6, -48, 14, -26]), '#e8b440', -4, -36, 16, 1.8); F(SP('M-6,-42 L-4.4,-38 L0,-38 L-3.4,-35.6 L-2,-31.6 L-6,-34 L-10,-31.6 L-8.6,-35.6 L-12,-38 L-7.6,-38Z'), '#fff6c0');
  const box = SP('M-14,-26 L14,-26 L14,0 L-14,0Z'); V(box, '#d8443a', 0, -13, 18);
  g.save(); g.clip(box); for (let x = -12; x < 16; x += 8) F(SP(`M${x},-26 L${x + 4},-26 L${x + 4},0 L${x},0Z`), '#f2c14e'); g.restore();
  for (const [x, y] of [[-14, -26], [14, -26], [-14, 0], [14, 0]]) V(E(x, y, 2.6, 2.6), '#b8bcc8', x, y, 2.6, 1);
  const ca = o.t * 6; g.save(); g.translate(-14, -14); seg(0, 0, -6, 0, 2, '#9aa0b0'); seg(-6, 0, -6 + Math.cos(ca) * 5, Math.sin(ca) * 5, 2, '#9aa0b0'); V(E(-6 + Math.cos(ca) * 5, Math.sin(ca) * 5, 2.4, 2.4), '#e8384a', 0, 0, 2, 1); g.restore();
  const ext = 26 + Math.sin(o.t * 4) * 3 + (u < 0 ? -u * 40 : -u * 10), lean = u < 0 ? -u * 1.0 : (o.walking ? Math.sin(o.ph) * .15 : 0) + Math.sin(o.t * 2) * .08;
  const hx = Math.sin(lean) * ext, hy = -26 - Math.cos(lean) * ext;
  for (let i = 0; i < 7; i++) { const k = (i + .5) / 7, cx = hx * k, cy = -26 + (hy + 26) * k; L(E(cx, cy, 7, 2.4, lean), '#2a2a3a', 3.2); L(E(cx, cy, 7, 2.4, lean), '#c9ccd6', 1.6); }
  g.save(); g.translate(hx, hy); g.rotate(lean * .6 + Math.sin(o.t * 3) * .08 + (o.mood === 4 ? .3 : 0));
  for (let i = 0; i < 7; i++) { g.save(); g.rotate(-Math.PI * .1 + i * Math.PI * .2 / 6 - Math.PI * .5 + Math.PI); g.translate(0, 0); g.restore(); }
  const ruff = new Path2D(); for (let i = 0; i <= 12; i++) { const a = Math.PI + i * Math.PI / 12, r = i % 2 ? 9 : 14; i ? ruff.lineTo(Math.cos(a) * r, 4 - Math.sin(a) * r * .5) : ruff.moveTo(Math.cos(a) * r, 4 - Math.sin(a) * r * .5); }
  ruff.closePath(); g.save(); g.scale(1, -1); g.translate(0, -8); V(ruff, '#f4f0ea', 0, 4, 14, 1.6); g.restore();
  for (const x of [-8, 0, 8]) F(E(x, 6, 1.6, 1.6), '#e8384a');
  for (const sg of [-1, 1]) for (const dy of [-6, 0]) V(E(sg * 11, -6 + dy, 4.6, 4), '#ff8a2a', sg * 11, -6 + dy, 4, 1.4);
  V(E(0, -6, 10, 10), '#fbf6ee', 0, -6, 10); rim(E(0, -6, 10, 10), 'rgba(255,255,255,.8)', 2);
  eyes(o, '#fbf6ee', [[-3.4, -8, 3, 1], [3.6, -8.2, 2.8, -1]], '#3a6ac8'); brows(o, [[-3.4, -13.4, 5, 1], [3.6, -13.2, 4.4, -1]], '#3a6ac8', 1.8);
  F(PL([-3.4, -12, -2, -9, -3.4, -4, -4.8, -9]), 'rgba(60,110,220,.4)');
  mouthX(o, 0, -1, 9, 'grin', { lips: '#e8384a' }); V(E(1, -4.4, 2.8, 2.6), '#e8384a', 1, -4, 3, 1); F(E(0, -5.4, .9, .9), '#fff');
  V(PL([-4, -15, 1, -26, 6, -15]), '#3a6ac8', 1, -19, 6, 1.4); V(E(1, -26, 2.2, 2.2), '#f2c14e', 1, -26, 2, 1);
  g.restore();
  g.restore();
}
Object.assign(DRAW, {
  gattovolpe(o) { g.save(); g.translate(22, 0); volpeD(o); g.restore(); g.save(); g.translate(-24, 0); gattoD(Object.assign({}, o, { t: o.t + 1.1, ph: o.ph + 1 })); g.restore(); },
  gnomo: gnomoD, spaventapasseri: spaventaD, retopi: retopiD, pandizenzero: zenzeroD, mummia: mummiaD, pupazzo: pupazzoD,
  matrigna(o) { for (const [ox, s2, v] of [[-30, .92, 0], [30, .92, 1]]) { g.save(); g.translate(ox, 2); g.scale(s2, s2); sorellaD(Object.assign({}, o, { t: o.t + v + 1, ph: o.ph + v + 1 }), v); g.restore(); } matrignaD(o); }
});
// ---------- il corvo rifatto (Cornacchia e il corvo dello Spaventapasseri) ----------
function crowD(o, op = {}) {                                  // corvo slanciato: corpo affusolato, testa piccola, becco lungo e appuntito
  const bk = '#262236', bk2 = '#363050', sheen = 'rgba(120,150,255,.4)', u = o.u, perch = op.perch, f = Math.sin(o.t * 11);
  const wing = (col, sc) => { g.save(); g.scale(sc, sc);
    const p = perch ? SP('M4,-4 Q-8,-7 -20,-3 Q-28,0 -34,4 Q-22,5 -12,4 Q-2,4 4,2Z') : SP('M2,0 Q-4,-14 -14,-24 Q-26,-34 -42,-36 Q-36,-31 -39,-27 Q-31,-26 -32,-21 Q-24,-21 -24,-15 Q-16,-15 -14,-8 Q-6,-6 -4,2Z');
    V(p, col, perch ? -14 : -18, perch ? 0 : -16, 20, 1.6); g.save(); g.clip(p); for (const [x, y] of perch ? [[-26, 1], [-18, 2]] : [[-38, -33], [-31, -24], [-24, -17], [-15, -10]]) L(SP(`M-2,-2 L${x},${y}`), lt(col, .2), 1); g.restore(); g.restore(); };
  g.save();
  if (!perch) { g.translate(u < 0 ? -u * 10 : 0, -54 + Math.sin(o.t * 2.2) * 5 + (u < 0 ? -u * 26 : 0)); g.rotate((u < 0 ? .45 * -u : -.12 * u) - .08); g.scale(.86, .86); }
  else g.translate(0, -6);
  if (!perch) { g.save(); g.translate(-2, -3); g.rotate(-.45 + f * .45); wing(dk(bk, .3), .72); g.restore(); }
  V(SP(perch ? 'M-12,0 L-30,7 L-27,10 L-32,14 L-12,4Z' : 'M-12,-1 L-30,-7 L-27,-2 L-33,2 L-27,5 L-30,9 L-12,4Z'), bk2, -22, 1, 12, 1.6); L(SP(`M-14,2 L-33,${perch ? 10 : 0}`), lt(bk, .15), .9);
  if (!perch) for (const x of [-3, 2]) { const ex = x + (u < 0 ? 6 : -3), ey = 10; L(SP(`M${x},4 L${ex},${ey}`), '#4a4650', 1.5); for (const a of [-.6, 0, .6]) L(SP(`M${ex},${ey} l${Math.cos(a + 1.2) * 3.4},${Math.sin(a + 1.2) * 3.4}`), '#4a4650', 1.2); }
  else for (const x of [-1, 4]) { L(SP(`M${x},5 L${x},10`), '#4a4650', 1.8); L(SP(`M${x - 3},11 L${x + 4},11`), '#4a4650', 1.4); }
  const body = SP('M-14,1 Q-10,-7 2,-8 Q12,-8 16,-3 Q13,5 2,6 Q-8,6 -14,1Z'); V(body, bk, 0, -1, 15);
  g.save(); g.clip(body); F(E(-1, -5, 10, 2), sheen); g.restore();
  g.save(); g.translate(15, -7); g.rotate(Math.sin(o.t * 3) * .08 + (o.mood === 3 ? -.25 : o.mood === 4 ? .3 : 0) + (perch ? Math.sin(o.t * 1.3) * .2 : 0));
  V(SP('M-6,2 Q-7,-6 0,-7 Q6,-7 7,-1 Q6,4 0,5 Q-5,5 -6,2Z'), bk, 0, -1, 7); F(E(-1, -4.6, 3.4, 1.2), sheen);
  const op2 = o.mood === 3 ? .4 : o.mood === 2 ? .1 : 0;
  g.save(); g.translate(5, 1); g.rotate(op2); V(SP('M0,0 L17,1.4 L1,3Z'), '#4a4a58', 8, 1.5, 8, 1.3); g.restore();
  if (op2 > .2) F(SP('M5,1 L20,1.6 L7,4Z'), '#c8304a');
  V(SP('M4,-2.6 Q12,-3.4 23,1.2 Q12,1 5,1.4Z'), '#5a5a6a', 13, -.6, 9, 1.4); F(SP('M7,-2 Q14,-2.4 19,-.2 L8,-.6Z'), 'rgba(255,255,255,.28)');
  if (op.coin && o.mood !== 3) { V(E(21, 2.6, 3.2, 3.2), '#f2c14e', 21, 2.6, 3, 1.2); F(E(20.4, 1.8, 1.1, 1.1), '#fff6c0'); }
  eyes(o, bk, [[1.4, -2.2, 2.5, 1], [5.6, -2.5, 1.9, -1]], '#8a6cff'); brows(o, [[1.4, -5.6, 4.6, 1], [5.6, -5.4, 3.4, -1]], '#000', 1.9);
  g.restore();
  if (!perch) { g.save(); g.translate(1, -4); g.rotate(-.65 + f * .55); wing(bk2, .8 * (1 - Math.max(0, -f) * .25)); g.restore(); }
  else { g.save(); g.translate(4, -3); wing(bk2, .78); g.restore(); }
  g.restore();
}
// ---------- gruppo 4: gli ultimi rari e i primi epici ----------
function reginaD(o) {                                           // la Regina di Cuori: tonda, abito a cuori, corona, scettro col cuore, urla sempre
  const dr = '#c8202e', blk = '#1e1a28', yl = '#f2c14e', sk = '#f4d8c0', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 3), sw = Math.sin(o.ph);
  const heart = (x, y, r, c) => F(SP(`M${x},${y + r * .9} C${x - r * 1.6},${y - r * .2} ${x - r * .8},${y - r * 1.4} ${x},${y - r * .5} C${x + r * .8},${y - r * 1.4} ${x + r * 1.6},${y - r * .2} ${x},${y + r * .9}Z`), c);
  for (const x of [-5, 6]) V(E(x + (w ? Math.sin(o.ph + (x > 0 ? 0 : Math.PI)) * 4 : 0) + 3, -1, 5, 2.4), blk, x, -1, 5, 1.4);
  g.save(); g.translate(0, b); g.rotate((w ? sw * .05 : 0) + (u > 0 ? -.08 * u : .12 * -u));
  arm(-10, -56, 10, 9, 5, 1.6 + sw * .4 * w, -.5, dk(sk, .2));
  const sk1 = SP('M-12,-50 Q-28,-24 -26,-2 Q0,4 26,-2 Q28,-24 12,-50Z'); V(sk1, dr, 0, -26, 28);
  g.save(); g.clip(sk1); F(SP('M-4,-50 L4,-50 L10,0 L-10,0Z'), blk); for (const [x, y] of [[-16, -10], [-10, -28], [16, -12], [10, -30], [0, -10]]) heart(x, y, 3.4, x === 0 ? dr : yl); g.restore();
  V(E(0, -56, 13, 11), dr, 0, -56, 13); heart(0, -56, 4, yl);
  V(SP('M-14,-66 Q0,-60 14,-66 L18,-74 Q0,-66 -18,-74Z'), '#f4f0ea', 0, -68, 16, 1.6);
  g.save(); g.translate(1, -80); g.rotate(Math.sin(o.t * 2) * .05 + (o.mood === 3 ? -.14 : o.mood === 4 ? .22 : 0));
  V(SP('M-12,-4 Q-14,-20 0,-22 Q14,-20 12,-4Z'), blk, 0, -12, 14); V(E(0, -24, 7, 6), blk, 0, -24, 7, 1.6);
  V(E(1, 0, 11, 11), sk, 1, 0, 11);
  F(E(-5, 5, 3, 2), 'rgba(240,80,100,.4)'); F(E(8, 5, 2.4, 1.6), 'rgba(240,80,100,.4)');
  eyesX(o, sk, [[-2, -2, 3.4, 1], [6, -2.2, 2.8, -1]], 'wide', '#2a6ac8'); brows(o, [[-2, -7.4, 6.4, 1], [6, -7.2, 5, -1]], blk, 2.4);
  F(PL([-6, -4, -7, -6, -4, -5]), '#4a7ad8');
  mouthX(o, 2, 6, o.mood === 3 ? 11 : 7, 'frown', { lips: '#c8202e' });
  V(SP('M-9,-10 L-10,-20 L-5,-15 L0,-23 L5,-15 L10,-20 L9,-10Z'), yl, 0, -15, 10, 1.6); heart(0, -16, 2, dr);
  g.restore();
  const h = arm(9, -56, 10, 9, 5, .6 - 2 * u, -.5, sk);
  atHand(h, -1.1, () => { seg(0, 10, 0, -26, 2.4, yl); heart(0, -31, 5.4, dr); L(SP('M0,-36 L0,-36'), '#000', 0); });
  g.restore();
}
function cartaD(o, v) {                                         // carta-soldato: piatta, coi cuori, picca in mano
  const u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 3), sk = '#f4d8c0', red = '#c8202e';
  const heart = (x, y, r) => F(SP(`M${x},${y + r * .9} C${x - r * 1.6},${y - r * .2} ${x - r * .8},${y - r * 1.4} ${x},${y - r * .5} C${x + r * .8},${y - r * 1.4} ${x + r * 1.6},${y - r * .2} ${x},${y + r * .9}Z`), red);
  leg(-4, -30, 13, 13, 3.4, o, Math.PI, dk(red, .3), '#1e1a28', .7); leg(4, -30, 13, 13, 3.4, o, 0, red, '#1e1a28', .7);
  g.save(); g.translate(0, b); g.rotate((w ? Math.sin(o.ph) * .05 : 0) + (u > 0 ? -.08 * u : .12 * -u));
  arm(-12, -60, 9, 9, 3, 1.7, -.4, dk(red, .3));
  const card = SP('M-13,-70 Q-13,-73 -10,-73 L10,-73 Q13,-73 13,-70 L13,-30 Q13,-27 10,-27 L-10,-27 Q-13,-27 -13,-30Z'); V(card, '#fbf8f2', 0, -50, 22, 2);
  L(SP('M-10,-70 L10,-70 L10,-30 L-10,-30Z'), red, 1); g.save(); g.fillStyle = red; g.font = 'bold 7px sans-serif'; g.fillText(String(v + 2), -9, -63); g.restore();
  for (let i = 0; i < v + 2; i++) heart(i % 2 ? 4 : -4, -62 + Math.floor(i / 2) * 12 + (i % 2 ? 6 : 0), 3);
  g.save(); g.translate(1, -82); g.rotate(Math.sin(o.t * 2.4 + v) * .06 + (o.mood === 4 ? .22 : 0));
  V(E(0, 0, 8, 8.4), sk, 0, 0, 8);
  eyesX(o, sk, [[-1, -1, 2.6, 1], [5, -1.2, 2.1, -1]], 'beady', '#4a3020'); brows(o, [[-1, -4.8, 4.4, 1], [5, -4.6, 3.4, -1]], '#4a3020', 1.4); mouthX(o, 2, 4, 4.6, 'oh');
  V(SP('M-8,-3 Q-9,-12 0,-12 Q9,-12 8,-3Z'), red, 0, -8, 9, 1.6); heart(0, -8, 2.4);
  g.restore();
  const h = arm(12, -60, 9, 9, 3, .9 - 1.6 * u, -.6 + u * .4, red);
  atHand(h, -1.2 + (u < 0 ? .8 : 0), () => { seg(0, 12, 0, -34, 1.8, '#6a4426'); V(SP('M0,-46 C-6,-40 -5,-34 0,-34 C5,-34 6,-40 0,-46Z'), '#c9ccd6', 0, -40, 6, 1.4); });
  g.restore();
}
function stregoneD(o) {                                         // lo Stregone di Aladino: tunica scura, turbante, barba a punta, lampada magica
  const tu = '#2a1e3a', tu2 = '#8a1a2a', sk = '#c8a088', gold = '#f2c14e', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 2.4), sw = Math.sin(o.ph) * (w ? 4 : 0) + Math.sin(o.t * 2) * 1.6;
  g.save(); g.translate(0, b);
  for (const x of [-4, 6]) V(SP(`M${x - 2},0 L${x + 8},0 Q${x + 10},-3 ${x + 6},-4 L${x},-4Z`), '#1a1420', x + 3, -2, 5, 1.4);
  const robe = SP(`M-9,-80 Q-16,-40 ${-17 + sw},-3 L${17 + sw},-3 Q14,-40 9,-80Z`); V(robe, tu, 0, -40, 30);
  g.save(); g.clip(robe); F(SP(`M-2,-80 L2,-80 L${8 + sw},-3 L${-6 + sw},-3Z`), tu2); L(SP(`M${-17 + sw},-8 L${17 + sw},-8`), gold, 2); g.restore();
  arm(-6, -76, 12, 11, 4, 1.65 + Math.sin(o.t * 1.6) * .06, -.6, dk(tu, .2));
  V(SP('M-14,-80 Q-24,-92 -18,-104 Q-10,-94 -6,-84Z'), tu2, -14, -92, 10, 1.6); V(SP('M14,-80 Q24,-92 18,-104 Q10,-94 6,-84Z'), tu2, 14, -92, 10, 1.6);
  F(SP('M-6,-60 L6,-60 L6,-56 L-6,-56Z'), gold);
  g.save(); g.translate(2, -92); g.rotate(Math.sin(o.t * 1.5) * .04 + (o.mood === 3 ? -.12 : o.mood === 4 ? .22 : 0) + (w ? Math.sin(o.ph) * .03 : 0));
  V(SP('M-7,-4 Q-8,-14 1,-14 Q9,-13 9,-3 Q9,8 2,11 Q-6,9 -7,-4Z'), sk, 1, -2, 11);
  V(SP(`M-3,6 Q3,10 8,6 Q8,${18 + Math.sin(o.t * 3)} ${4 + Math.sin(o.t * 2)},${26} Q1,16 -3,6Z`), '#14101a', 3, 14, 8, 1.6);
  eyesX(o, sk, [[0, -3, 2.8, 1], [6.4, -3.2, 2.3, -1]], 'lidded', '#e8c03a'); brows(o, [[0, -7.6, 5.6, 1], [6.4, -7.4, 4.6, -1]], '#14101a', 2);
  L(SP('M-3,-1 l-2,1'), '#14101a', .9); V(PL([6, -3, 12, 3, 6, 3]), sk, 8, 1, 4, 1.2);
  L(SP('M2,6 Q5,4 8,6'), '#14101a', 1.6); mouthX(o, 4, 6.6, 5, 'smirk');
  V(SP('M-10,-6 Q-12,-18 -2,-22 Q10,-24 13,-12 Q14,-6 10,-5 Q0,-9 -10,-6Z'), tu2, 1, -13, 14); L(SP('M-8,-9 Q2,-14 12,-9 M-8,-14 Q2,-19 12,-14'), dk(tu2, .35), 1.2);
  V(E(2, -11, 2.6, 3.2), '#e83a5a', 2, -11, 3, 1.2); V(SP('M2,-14 Q-2,-26 6,-32 Q4,-22 4,-14Z'), '#2a1e3a', 3, -22, 6, 1.4);
  g.restore();
  const h = arm(6, -76, 12, 11, 4, .4 - 1.4 * u, -.4, tu);
  g.save(); g.translate(h[0] + 3, h[1] - 1);
  V(SP('M-7,0 Q-6,-6 2,-6 Q8,-6 10,-2 L18,-6 Q16,-2 12,2 Q4,5 -4,4 Q-8,3 -7,0Z'), gold, 3, -1, 10, 1.6); V(E(0, -7, 3, 1.8), gold, 0, -7, 3, 1.2);
  if (u > 0 || o.mood === 3) { const k = Math.max(u, o.mood === 3 ? .8 : 0); glowB(18, -10, 14 * k + 4, 'rgba(120,220,255,.7)'); F(SP(`M17,-6 Q${22 + Math.sin(o.t * 6) * 3},-14 18,-22 Q${26},-18 24,-28`), 'rgba(160,230,255,.0)'); L(SP(`M17,-6 Q${22 + Math.sin(o.t * 6) * 3},-14 18,-22`), 'rgba(160,230,255,.8)', 3 * k); }
  g.restore(); V(E(h[0], h[1], 2.8, 2.8), sk, h[0], h[1], 3, 1.2);
  g.restore();
}
function gothelD(o) {                                           // Madre Gothel: mantello rosso scuro, viso pallido, ricci neri, la treccia d'oro come frusta
  const dr = '#6a1a2a', dr2 = '#8a2a3a', sk = '#f0e2d8', hair = '#1e1626', gold = '#f2c45a', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 2.4), sw = Math.sin(o.ph) * (w ? 4 : 0) + Math.sin(o.t * 2) * 1.6;
  g.save(); g.translate(0, b);
  const cape = SP(`M-8,-82 Q-24,-50 ${-24 + sw * 1.3},-2 L${8 + sw},-2 Q6,-50 8,-82Z`); V(cape, dk(dr, .25), -8, -40, 30);
  for (const x of [-4, 6]) V(E(x + 3 + (w ? Math.sin(o.ph + (x > 0 ? 0 : Math.PI)) * 4 : 0), -1, 5, 2.4), '#1a1420', x, -1, 5, 1.4);
  const robe = SP(`M-8,-78 Q-13,-40 ${-15 + sw},-3 L${16 + sw},-3 Q13,-40 8,-78Z`); V(robe, dr, 0, -40, 28);
  g.save(); g.clip(robe); for (const x of [-6, 2, 9]) L(SP(`M${x * .4},-78 Q${x},-40 ${x * 1.4 + sw},0`), dk(dr, .35), 1.4); g.restore();
  F(SP('M-8,-56 L8,-56 L9,-52 L-9,-52Z'), '#1a1420');
  arm(-6, -76, 12, 11, 4, 1.6 + Math.sin(o.t * 1.6) * .06, -.6, dk(dr, .25));
  g.save(); g.translate(2, -90); g.rotate(Math.sin(o.t * 1.5) * .05 + (o.mood === 3 ? -.12 : o.mood === 4 ? .22 : 0) + (w ? Math.sin(o.ph) * .03 : 0));
  V(SP('M-14,6 Q-20,-10 -10,-18 Q0,-24 10,-18 Q16,-10 12,0 Q8,-12 -2,-10 Q-8,-4 -6,14 Q-12,12 -14,6Z'), hair, -2, -6, 18);
  for (const [x, y, r] of [[-14, -8, 5], [-12, 4, 5], [-6, -16, 5], [4, -18, 5], [11, -12, 4.4], [-10, 12, 4.4]]) V(E(x, y, r, r), hair, x, y, r, 1.4);
  V(SP('M-7,-4 Q-8,-14 1,-14 Q9,-13 9,-3 Q9,8 2,11 Q-6,9 -7,-4Z'), sk, 1, -2, 11);
  eyesX(o, sk, [[0, -3, 3, 1], [6.4, -3.2, 2.4, -1]], 'lashes', '#5a3a8a'); brows(o, [[0, -7.6, 5.8, 1], [6.4, -7.4, 4.8, -1]], hair, 1.8);
  F(E(0, -4.4, 3.6, 1.6), 'rgba(110,40,90,.3)'); V(PL([6, -3, 11, 3, 6, 3]), sk, 8, 1, 4, 1.2);
  mouthX(o, 3.6, 6.6, 5.6, 'smirk', { lips: '#8a1a2a' });
  g.restore();
  const lash = o.atk >= 0 && o.atk < .8 ? Math.max(0, swing(o.atk) < 0 ? -swing(o.atk) * 2.4 : 0) : 0, h = arm(6, -76, 12, 11, 4, .5 - 1.8 * u + lash * .5, -.4, dr);
  const n = 12, L0 = 26 + lash * 26; let px = h[0], py = h[1];
  for (let i = 0; i < n; i++) { const k = i / n, a = h[2] + (lash ? -.3 : 1.2 + Math.sin(o.t * 3 + i * .5) * .25 * k) - (lash ? 0 : k * .8), nx = px + Math.cos(a) * L0 / n, ny = py + Math.sin(a) * L0 / n;
    V(E(nx, ny, 3.4 - k * 1.2, 2.6 - k * .8, a), i % 2 ? gold : dk(gold, .12), nx, ny, 3, 1.1); px = nx; py = ny; }
  V(E(px, py, 2.4, 3.4), '#e8384a', px, py, 3, 1);
  V(E(h[0], h[1], 2.8, 2.8), sk, h[0], h[1], 3, 1.2);
  g.restore();
}
function sirenaD(o) {                                           // la Sirena: galleggia su un'onda, coda a squame sfumate, capelli lunghi, canta
  const sk = '#f2d2bc', hair = '#7a3aa8', u = o.u, fl = Math.sin(o.t * 2.2) * 3, sing = o.mood === 3 || o.mood === 2;
  const wave = SP(`M-28,0 Q-20,${-10 + Math.sin(o.t * 3) * 3} -10,-6 Q0,${-14 + Math.sin(o.t * 3 + 1) * 3} 10,-6 Q20,${-12 + Math.sin(o.t * 3 + 2) * 3} 28,0Z`);
  V(wave, '#3aa0d8', 0, -6, 28, 1.8); F(SP(`M-24,-2 Q-14,${-8 + Math.sin(o.t * 3) * 2} -6,-5`), 'rgba(0,0,0,0)'); L(SP(`M-22,-3 Q-14,${-9 + Math.sin(o.t * 3) * 2} -6,-6 M4,-7 Q12,${-12 + Math.sin(o.t * 3 + 2) * 2} 20,-4`), '#e8f8ff', 2);
  g.save(); g.translate(0, -10 + fl); g.rotate(-.04 + (u > 0 ? -.08 * u : .1 * -u));
  const tw = Math.sin(o.t * 3) * 6;
  const tail = SP(`M-8,-40 Q-14,-20 -8,-6 Q${-4 + tw * .3},2 ${-18 + tw},0 L${-26 + tw},-8 L${-24 + tw},6 Q${-10 + tw * .5},10 0,2 Q8,-14 8,-40Z`);
  const tg = g.createLinearGradient(0, -40, 0, 6); tg.addColorStop(0, '#3ac0a8'); tg.addColorStop(1, '#7a4ab8'); L(tail, dk('#3a6a9a', .6), 4.4); g.fillStyle = tg; g.fill(tail);
  g.save(); g.clip(tail); for (let y = -38; y < 6; y += 5) for (let x = -12; x < 10; x += 5) L(SP(`M${x + (y % 10 ? 2.5 : 0) - 2},${y} q2,3 4,0`), 'rgba(255,255,255,.35)', .8); g.restore();
  V(SP(`M-24,-2 Q-36,-12 -34,${-2 + tw * .2} Q-30,4 -22,4Z`), '#9a6ad8', -28, -2, 6, 1.4);
  const hs = Math.sin(o.t * 2) * 4;
  V(SP(`M-6,-66 Q-20,-58 ${-22 + hs},-36 Q${-20 + hs},-24 ${-12 + hs * .6},-20 Q-12,-40 -4,-52Z`), hair, -12, -44, 18);
  V(SP('M-8,-58 Q0,-62 8,-58 L8,-40 Q0,-38 -8,-40Z'), sk, 0, -50, 12);
  for (const x of [-3.6, 3.6]) V(E(x, -52, 4, 3.4), '#e87aa8', x, -52, 4, 1.2);
  arm(-6, -56, 10, 9, 3.4, 1.9, -.9, dk(sk, .15));
  g.save(); g.translate(1, -70); g.rotate(Math.sin(o.t * 1.6) * .05 - (sing ? .1 : 0) + (o.mood === 4 ? .22 : 0));
  V(E(1, 0, 9, 9.4), sk, 1, 0, 9);
  V(SP('M-9,4 Q-12,-12 0,-12 Q11,-12 10,-2 Q4,-8 -2,-6 Q-6,0 -5,8Z'), hair, -1, -4, 11);
  eyesX(o, sk, [[0, -1, 2.8, 1], [6, -1.2, 2.3, -1]], 'lashes', '#2aa0a8'); brows(o, [[0, -5, 4.8, 1], [6, -4.8, 3.8, -1]], hair, 1.4);
  F(E(-3, 4, 2.2, 1.4), 'rgba(240,110,130,.4)');
  if (sing) { const m = SP('M2,5 Q4.4,3 6.6,5 Q7,9 4.4,9.6 Q2,9 2,5Z'); L(m, '#1b1238', 1.8); F(m, '#7a1a3a'); } else mouthX(o, 4, 6, 5, 'smile', { lips: '#d8385a' });
  V(E(-6, -8, 2.6, 2), '#ff8ab0', -6, -8, 2, 1);
  g.restore();
  const h = arm(6, -56, 10, 9, 3.4, -.3 - u * .8, -.4, sk);
  if (sing) for (let i = 0; i < 3; i++) { const k = (o.t * .8 + i / 3) % 1, x = h[0] + 4 + k * 20, y = h[1] - 6 - k * 26 + Math.sin(k * 9) * 3; g.save(); g.globalAlpha = 1 - k; L(SP(`M${x},${y} L${x},${y - 8} L${x + 5},${y - 10}`), '#1b1238', 1.6); F(E(x - 2, y, 2.6, 2), '#1b1238'); g.restore(); }
  g.restore();
}
function ladroneD(o, v, capo) {                                 // i Ladroni di Ali Babà: turbante, gilet, pantaloni a sbuffo, scimitarra, sacco
  const sk = '#c8946a', tur = ['#e8e0d0', '#d8443a', '#3a8ac8', '#e8b440'][v], vest = capo ? '#7a1a2a' : ['#4a3a6a', '#3a6a4a', '#6a4a2a', '#4a3a6a'][v], pant = capo ? '#f2e8d0' : '#e8d8b0';
  const u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 3), sw = Math.sin(o.ph);
  g.save(); g.translate(0, b); arm(-7, -54, 10, 9, 4.4, 1.7 + sw * .5 * w, -.5, dk(sk, .25));
  if (!capo) { const bx = -12, by = -40; V(E(bx, by, 8, 9), '#b8946a', bx, by, 9, 1.6); L(SP(`M${bx - 3},${by - 8} Q${bx},${by - 5} ${bx + 3},${by - 8}`), '#6a4a2a', 1.6); } g.restore();
  for (const [x, off, c] of [[-4, Math.PI, dk(pant, .2)], [4, 0, pant]]) { const a = w ? Math.sin(o.ph + off) * .5 : 0; V(E(x + Math.sin(a) * 6, -18, 7, 9), c, x, -18, 8, 1.8); leg(x + Math.sin(a) * 6, -12, 5, 6, 3.6, o, off, sk, '#3a2a1a', .3); }
  g.save(); g.translate(0, b); g.rotate(.04 + w * .08 + (u > 0 ? -.1 * u : .14 * -u)); if (capo) g.scale(1.12, 1.12);
  V(E(0, -40, 11, 15), sk, 0, -40, 15); 
  V(SP('M-11,-54 Q-6,-56 -3,-54 L-5,-28 L-12,-30 Q-14,-42 -11,-54Z'), vest, -8, -42, 12, 1.6); V(SP('M11,-54 Q6,-56 3,-54 L5,-28 L12,-30 Q14,-42 11,-54Z'), vest, 8, -42, 12, 1.6);
  F(SP('M-12,-30 L12,-30 L12,-25 L-12,-25Z'), capo ? '#f2c14e' : '#c8302a');
  g.save(); g.translate(2, -62); g.rotate(Math.sin(o.t * 2.2 + v) * .06 + (o.mood === 3 ? -.12 : o.mood === 4 ? .22 : 0) + (w ? sw * .05 : 0));
  V(E(0, 0, 9, 9), sk, 0, 0, 9);
  eyesX(o, sk, [[-1, -1, 2.8, 1], [5.4, -1.2, 2.3, -1]], capo ? 'lidded' : ['beady', 'almond', 'wide', 'beady'][v], '#3a2010'); brows(o, [[-1, -5.4, 5.4, 1], [5.4, -5.2, 4.4, -1]], '#1a1010', 2.2);
  V(E(7, 2, 2.4, 2.2), dk(sk, .08), 7, 2, 2, 1);
  if (capo) { V(SP('M-2,5 Q4,2 10,5 Q14,9 12,11 Q8,6 4,7 Q0,6 -4,11 Q-6,8 -2,5Z'), '#1a1010', 4, 7, 8, 1.4); mouthX(o, 4, 9.4, 5, 'frown'); }
  else { mouthX(o, 3, 6, 5, ['gap', 'snarl', 'grin', 'smirk'][v]); F(E(-2, 3, 3, 2), 'rgba(20,10,10,.15)'); }
  V(SP('M-10,-1 Q-12,-14 0,-15 Q12,-14 11,-1 Q0,-6 -10,-1Z'), tur, 0, -8, 12); L(SP('M-9,-6 Q1,-11 11,-5'), dk(tur, .3), 1.2);
  if (capo) { V(E(1, -9, 2.6, 3), '#3ac0a8', 1, -9, 3, 1); V(SP('M1,-11 Q-3,-22 3,-26 Q2,-18 3,-11Z'), '#f4f0ea', 2, -18, 5, 1.2); }
  g.restore();
  const h = arm(7, -54, 10, 9, 4.4, .8 - 2 * u, -.5, sk);
  atHand(h, -.9, () => { V(SP('M-4,0 L4,0 L4,3 L-4,3Z'), '#f2c14e', 0, 1, 4, 1); seg(0, 3, 0, 8, 2, '#5a3a20'); V(SP('M-2,0 Q-3,-14 2,-24 Q10,-30 12,-26 Q5,-22 4,-12 L2,0Z'), '#dfe6f2', 3, -14, 14, 1.6); L(SP('M0,-2 Q0,-14 4,-22'), 'rgba(120,140,180,.6)', .9); });
  V(E(h[0], h[1], 3, 3), sk, h[0], h[1], 3, 1.2);
  g.restore();
}
function lumaconeD(o) {                                         // il Lumacone Gigante: viscido, antenne con gli occhi, scia di bava
  const sk = '#b8c04a', sk2 = '#8a9a32', u = o.u, w = o.walking ? 1 : 0, p = o.t * (w ? 3 : 1.2);
  g.save(); g.globalAlpha = .5; const tr = g.createLinearGradient(-70, 0, 0, 0); tr.addColorStop(0, 'rgba(200,240,170,0)'); tr.addColorStop(1, 'rgba(210,250,180,.9)'); g.fillStyle = tr; g.beginPath(); g.ellipse(-30, 1, 40, 4, 0, 0, 7); g.fill(); g.restore();
  for (let i = 0; i < 4; i++) F(E(-44 + i * 12, 1, 2.4, 1), 'rgba(255,255,255,.6)');
  const lunge = u < 0 ? -u * 10 : -u * 3, rear = u > 0 ? u : 0; g.save(); g.translate(lunge, 0);
  const bump = k => Math.sin(p * 2 - k * 4) * 2;
  const body = SP(`M-34,0 Q-36,${-10 + bump(0)} -24,${-14 + bump(.2)} Q-10,${-20 + bump(.4)} 6,${-22 + bump(.6) - rear * 6} Q20,${-30 - rear * 10} 26,${-22 - rear * 10} Q30,-8 22,0Z`); V(body, sk, -2, -12, 30);
  g.save(); g.clip(body); F(E(-2, -2, 30, 5), lt(sk, .3)); for (const [x, y, r] of [[-20, -10, 3], [-6, -16, 3.6], [8, -18, 2.6], [-14, -14, 2]]) { F(E(x, y + bump(.3), r, r * .7), sk2); F(E(x - r * .3, y - r * .3 + bump(.3), r * .3, r * .2), 'rgba(255,255,255,.5)'); } F(E(-6, -16, 22, 2.4), 'rgba(255,255,255,.3)'); g.restore();
  for (let i = 0; i < 2; i++) { const k = (o.t * .6 + i * .5) % 1; g.save(); g.globalAlpha = 1 - k; F(E(-10 + i * 18, -4 + k * 6, 1.6, 2.4 + k * 2), 'rgba(220,255,190,.9)'); g.restore(); }
  g.save(); g.translate(20, -22 - rear * 10); g.rotate(Math.sin(o.t * 2) * .06 + (o.mood === 4 ? .2 : 0));
  for (const [sx, sl, d] of [[-2, 20, 1], [6, 22, -1]]) { const a = -1.75 + d * .25 + Math.sin(o.t * 3 + sx) * .15 + (o.mood === 4 ? .6 : 0), ex = sx + Math.cos(a) * sl, ey = Math.sin(a) * sl;
    L(SP(`M${sx},0 Q${sx + Math.cos(a) * sl * .5 + 2},${ey * .5} ${ex},${ey}`), dk(sk, .7), 6); L(SP(`M${sx},0 Q${sx + Math.cos(a) * sl * .5 + 2},${ey * .5} ${ex},${ey}`), sk, 3.4);
    eyesX(o, sk, [[ex, ey - 2, d > 0 ? 4.4 : 3.8, d]], 'wide', '#c8302a'); brows(o, [[ex, ey - 8.6, 6, d]], '#3a4a10', 2); }
  for (const x of [8, 12]) L(SP(`M${x},6 l3,4`), dk(sk, .4), 2);
  mouthX(o, 6, 6, 10, 'frown');
  g.restore(); g.restore();
}
function fantasmaD(o) {                                         // il Fantasma: lenzuolo che svolazza, occhi neri, catena con la palla
  const sh = '#dcd8f4', u = o.u, fl = Math.sin(o.t * 2.2) * 6 - 16, lunge = u < 0 ? -u * 14 : -u * 5;
  const cx = -22 + Math.sin(o.t * 1.5) * 2; L(SP(`M-8,${fl - 4} Q-18,${fl + 8} ${cx},-2`), '#4a4a5a', 2.6);
  for (let i = 0; i < 5; i++) { const k = i / 5, x = -8 + (cx + 8) * k, y = fl - 4 + (-2 - fl + 4) * k + Math.sin(k * Math.PI) * 6; L(E(x, y, 2.6, 1.6, .6), '#6a6a7a', 1.6); }
  V(E(cx, -6, 6.6, 6.6), '#4a4a5a', cx, -6, 7, 1.6); F(E(cx - 2, -8, 2, 1.4), 'rgba(255,255,255,.4)');
  g.save(); g.translate(lunge, fl); g.rotate(Math.sin(o.t * 1.4) * .05 + (o.walking ? .12 : 0) + (u > 0 ? -.12 * u : .2 * -u)); g.globalAlpha *= .9;
  glowB(0, -40, 50, 'rgba(180,170,255,.3)');
  const p = new Path2D(); p.moveTo(-18, -6); for (let i = 0; i <= 6; i++) p.quadraticCurveTo(-18 + i * 6 - 3, -6 + (i % 2 ? 9 : -2) + Math.sin(o.t * 5 + i) * 2.4, -18 + i * 6, -6 + Math.sin(o.t * 5 + i + 1) * 2);
  p.quadraticCurveTo(20, -30, 16, -50); p.quadraticCurveTo(12, -80, 0, -80); p.quadraticCurveTo(-16, -80, -18, -50); p.quadraticCurveTo(-22, -30, -18, -6); p.closePath(); V(p, sh, 0, -40, 34);
  g.save(); g.clip(p); for (const x of [-8, 2, 10]) L(SP(`M${x},-58 Q${x - 2},-30 ${x + 1},-4`), 'rgba(120,110,170,.22)', 2); g.restore();
  const ar = u > 0 ? -u * .8 : -u * .5; V(SP(`M12,-44 Q${24 + ar * 6},${-46 - ar * 10} ${26 + ar * 6},${-36 - ar * 12} Q20,-36 13,-34Z`), sh, 18, -40, 8, 1.6);
  const a = o.mood === 0 ? 0 : o.mood === 4 ? -.5 : .5;
  for (const [x, r, d] of [[-2, 4.6, 1], [8, 3.8, -1]]) { const y = -56; if (o.mood === 4) L(SP(`M${x - r},${y - r * .6} L${x + r * .4},${y} L${x - r},${y + r * .6}`), '#1b1238', 2.2); else { F(SP(`M${x - r},${y - r * .4 + d * a * r * .6} Q${x},${y - r * 1.3} ${x + r},${y - r * .4 - d * a * r * .6} Q${x + r},${y + r * 1.2} ${x},${y + r * 1.2} Q${x - r},${y + r * 1.2} ${x - r},${y - r * .4 + d * a * r * .6}Z`), '#1b1238'); if (o.blink > .5) F(E(x + 1, y - 1, 1.2, 1.2), '#fff'); } }
  const mo = o.mood === 3 ? 6 : o.mood === 2 ? 2 : 3.4 + Math.sin(o.t * 2) * .8; F(E(3, -44, 4, mo), '#1b1238');
  g.restore();
}
function coccoD(o) {                                            // il Coccodrillo di Capitan Uncino: basso e lungo, la sveglia nella pancia, tic-tac
  const sk = '#4a9a4a', sk2 = '#3a7a3a', bel = '#d8d890', u = o.u, w = o.walking ? 1 : 0, p = o.ph * 1.4, snap = o.mood === 3 ? .5 : o.mood === 2 ? .32 : Math.max(0, Math.sin(o.t * .8) - .9) * 2;
  const lunge = u < 0 ? -u * 16 : -u * 5;
  g.save(); g.translate(lunge, w ? -Math.abs(Math.sin(p)) * 2 : 0);
  const lg = (x, off, col) => { const a = w ? Math.sin(p + off) * .6 : 0; seg(x, -10, x + Math.sin(a) * 6, -2, 5, col); V(E(x + Math.sin(a) * 6 + 2, -1, 4.4, 2.2), col, x, -1, 4, 1.4); };
  lg(-18, 0, sk2); lg(8, Math.PI, sk2);
  const tw = Math.sin(o.t * 3) * 5 + (w ? Math.sin(p) * 4 : 0);
  const body = SP(`M24,-10 Q20,-24 0,-24 Q-20,-24 -30,-16 Q-48,-12 ${-64 + tw},${-6 + tw * .3} Q-46,-2 -28,-2 Q-10,2 10,-2 Q22,-4 24,-10Z`); V(body, sk, -10, -12, 34);
  g.save(); g.clip(body); F(SP('M-28,-6 Q0,-10 24,-8 L24,0 L-30,0Z'), bel); for (let x = -50; x < 20; x += 7) V(PL([x, -24, x + 3.5, -29, x + 7, -24]), sk2, x + 3, -26, 3, 1.2); g.restore();
  for (let x = -54; x < 14; x += 8) V(PL([x, -22 + (x < -30 ? (x + 30) * -.2 : 0), x + 3, -28 + (x < -30 ? (x + 30) * -.2 : 0), x + 6, -22 + (x < -30 ? (x + 30) * -.2 : 0)]), sk2, x + 3, -24, 3, 1.2);
  g.save(); g.translate(-4, -10); V(E(0, 0, 7, 6), '#d8d8e0', 0, 0, 7, 1.6); F(E(0, 0, 5.4, 4.6), '#fbf8f0'); const tick = Math.floor(o.t * 2) * .52; L(SP(`M0,0 L${Math.sin(tick) * 4},${-Math.cos(tick) * 4}`), '#1b1238', 1.2); L(SP('M0,0 L2.4,0'), '#1b1238', 1.4); V(E(-5, -6, 2, 2), '#c8302a', -5, -6, 2, 1); V(E(5, -6, 2, 2), '#c8302a', 5, -6, 2, 1); g.restore();
  if (Math.floor(o.t * 2) % 2 === 0) { g.save(); g.fillStyle = 'rgba(27,18,56,.7)'; g.font = 'bold 7px sans-serif'; g.fillText('tic', -12, -32); g.restore(); } else { g.save(); g.fillStyle = 'rgba(27,18,56,.7)'; g.font = 'bold 7px sans-serif'; g.fillText('tac', -2, -34); g.restore(); }
  lg(-12, Math.PI, sk); lg(14, 0, sk);
  g.save(); g.translate(20, -14); g.rotate(-snap * .1 + (o.mood === 4 ? .2 : 0));
  g.save(); g.rotate(snap); V(SP('M0,2 L34,2 Q36,6 30,8 L0,8Z'), sk2, 16, 5, 16, 1.8); for (let x = 6; x < 32; x += 5) F(PL([x, 2, x + 2, -2, x + 4, 2]), '#fffdf4'); g.restore();
  if (snap > .15) F(SP(`M2,2 L34,${2 - snap * 4} L${30},${4 + snap * 14} L2,8Z`), '#a8283a');
  g.save(); g.rotate(-snap * .9); V(SP('M-4,-10 Q10,-12 30,-6 Q38,-4 37,1 L0,3 Q-6,-2 -4,-10Z'), sk, 14, -3, 20, 2); for (let x = 6; x < 34; x += 5) F(PL([x, 2.6, x + 2, 6.4, x + 4, 2.6]), '#fffdf4'); V(E(34, -3, 1.6, 1.2), sk2, 34, -3, 2, .8);
  V(E(4, -11, 6, 5.4), sk, 4, -11, 6, 1.6); eyes(o, sk, [[3, -12, 3.6, 1], [9.6, -11, 2.6, -1]], '#e8c03a'); brows(o, [[3, -17, 6.4, 1], [9.6, -15.4, 4.6, -1]], dk(sk, .6), 2.2);
  g.restore(); g.restore();
  g.restore();
}
Object.assign(DRAW, {
  cornacchia: o => crowD(o, { coin: 1 }),
  reginacuori(o) { for (const [ox, s2, v] of [[-30, .9, 0], [30, .9, 1]]) { g.save(); g.translate(ox, 0); g.scale(s2, s2); cartaD(Object.assign({}, o, { t: o.t + v + 1, ph: o.ph + v + 1 }), v); g.restore(); } reginaD(o); },
  stregone: stregoneD, gothel: gothelD, sirena: sirenaD, lumacone: lumaconeD, fantasma: fantasmaD, coccodrillo: coccoD,
  ladroni(o) { for (const [ox, oy, s2, v] of [[-34, -2, .86, 1], [34, 2, .86, 2], [-14, 4, .9, 3]]) { g.save(); g.translate(ox, oy); g.scale(s2, s2); ladroneD(Object.assign({}, o, { t: o.t + v * 1.3, ph: o.ph + v }), v, 0); g.restore(); } g.save(); g.translate(14, 0); ladroneD(o, 0, 1); g.restore(); }
});
// ---------- gruppo 5: epici ----------
function barbabluD(o) {                                         // Barbablù: grosso, barbone blu, la chiave proibita
  const sk = '#e8c0a0', dub = '#5a2a6a', dub2 = '#7a3a8a', bl = '#2a4ac8', gold = '#f2c14e', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 3.4), sw = Math.sin(o.ph);
  g.save(); g.translate(0, b); const hb = arm(-14, -78, 14, 13, 7, 1.4 + sw * .4 * w, -1.1, dk(dub, .3)); V(E(hb[0], hb[1], 4.6, 4.6), dk(sk, .2), hb[0], hb[1], 5, 1.4); g.restore();
  leg(-7, -40, 19, 19, 7.5, o, Math.PI, '#2a2230', '#1a141e', .55); leg(7, -40, 19, 19, 7.5, o, 0, '#3a3040', '#241c2a', .55);
  g.save(); g.translate(0, b); g.rotate(.04 + w * .07 + (u > 0 ? -.1 * u : .14 * -u));
  const tor = SP('M-18,-82 Q0,-90 18,-82 Q22,-60 16,-40 Q0,-34 -16,-40 Q-22,-60 -18,-82Z'); V(tor, dub, 0, -62, 28);
  g.save(); g.clip(tor); F(SP('M-3,-86 L3,-86 L4,-36 L-4,-36Z'), dub2); for (const y of [-74, -64, -54]) V(E(0, y, 2, 2), gold, 0, y, 2, .8); g.restore();
  V(SP('M-18,-46 L18,-46 L18,-40 L-18,-40Z'), '#2a1a14', 0, -43, 18, 1.6); V(SP('M-4,-47 L4,-47 L4,-39 L-4,-39Z'), gold, 0, -43, 4, 1);
  g.save(); g.translate(4, -98); g.rotate(Math.sin(o.t * 1.7) * .05 + (o.mood === 3 ? -.12 : o.mood === 4 ? .22 : 0) + (w ? sw * .04 : 0)); g.scale(1.1, 1.1);
  V(E(-10, 0, 3.6, 5), sk, -10, 0, 4, 1.4);
  V(SP('M-10,-4 Q-10,-16 1,-16 Q12,-16 12,-4 Q13,6 2,8 Q-9,7 -10,-4Z'), sk, 1, -4, 13);
  F(SP('M-10,-8 Q-8,-16 1,-17 Q11,-16 12,-8 Q6,-13 1,-13 Q-5,-13 -10,-8Z'), '#1a2050');
  const beard = SP(`M-10,-1 Q-14,14 -6,24 Q-2,${30 + Math.sin(o.t * 3)} 4,${27 + Math.sin(o.t * 3 + 1)} Q10,30 13,22 Q16,10 12,-1 Q8,5 1,4 Q-6,5 -10,-1Z`);
  V(beard, bl, 1, 12, 16); g.save(); g.clip(beard); for (const [x, y] of [[-6, 8], [0, 14], [7, 10], [-3, 20], [5, 22]]) L(SP(`M${x},${y} q2,-3 4,0`), lt(bl, .3), 1.2); g.restore();
  eyesX(o, sk, [[-1, -6, 3.2, 1], [6.4, -6.2, 2.6, -1]], 'lidded', '#1a2050'); brows(o, [[-1, -11, 6.4, 1], [6.4, -10.8, 5, -1]], '#1a2050', 3);
  V(E(9, -1, 3.4, 3), dk(sk, .06), 9, -1, 3, 1.2);
  if (o.mood >= 2) { glowB(-1, -6, 10, 'rgba(90,130,255,.6)'); }
  mouthX(o, 4, 5, 8, 'snarl');
  g.restore();
  const h = arm(15, -78, 14, 13, 7, .8 - 1.9 * u, -.5, dub);
  atHand(h, -1.0, () => { V(E(0, 6, 6, 6), gold, 0, 6, 6, 1.6); F(E(0, 6, 3, 3), dk(gold, .5)); seg(0, 0, 0, -26, 3.6, gold); V(SP('M-1.6,-26 L7,-26 L7,-22 L4,-22 L4,-18 L7,-18 L7,-14 L-1.6,-14Z'), gold, 3, -20, 5, 1.2); if (o.mood >= 2) glowB(0, -10, 14, 'rgba(255,60,60,.4)'); });
  V(E(h[0], h[1], 5, 5), sk, h[0], h[1], 5, 1.4);
  g.restore();
}
function ominoD(o) {                                            // l'Omino di Burro: tondo, dolce, untuoso, con la frusta
  const sk = '#f4c8a8', coat = '#3a7a4a', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 3), sw = Math.sin(o.ph);
  leg(-5, -22, 10, 10, 5, o, Math.PI, '#5a4a3a', '#2a1a14', .6); leg(5, -22, 10, 10, 5, o, 0, '#6a5a4a', '#3a2418', .6);
  g.save(); g.translate(0, b); g.rotate((w ? sw * .06 : 0) + (u > 0 ? -.1 * u : .14 * -u));
  arm(-10, -46, 9, 9, 5, 1.6 + sw * .5 * w, -.4, dk(coat, .3));
  const bd = E(0, -38, 17, 18); V(bd, coat, 0, -38, 18); g.save(); g.clip(bd); F(E(5, -36, 8, 16), '#f4f0e0'); for (const y of [-46, -38, -30]) V(E(-2, y, 1.6, 1.6), '#f2c14e', -2, y, 1.6, .8); g.restore();
  g.save(); g.translate(3, -62); g.rotate(Math.sin(o.t * 2.6) * .07 + (o.mood === 3 ? -.12 : o.mood === 4 ? .22 : 0) + (w ? sw * .05 : 0));
  V(E(0, 0, 12, 11), sk, 0, 0, 12); F(E(-3, -5, 5, 2.4), 'rgba(255,255,255,.45)');
  F(E(-6, 4, 3.6, 2.2), 'rgba(250,110,110,.45)'); F(E(8, 4, 3, 1.8), 'rgba(250,110,110,.45)');
  eyes(o, sk, [[-2, -2, 2.8, 1], [5.4, -2.2, 2.4, -1]], '#4a8ac8'); brows(o, [[-2, -6.4, 5, 1], [5.4, -6.2, 4, -1]], '#c89a5a', 1.6);
  if (o.mood === 0) for (const x of [-2, 5.4]) L(SP(`M${x - 2.6},-2.6 Q${x},-4.6 ${x + 2.6},-2.6`), '#1b1238', 1.6);
  V(E(9, 1, 2.6, 2.4), '#f0907a', 9, 1, 2.6, 1);
  mouth(o, 3, 5.6, 8, { lips: '#c8304a' });
  V(SP('M-11,-6 Q-10,-12 0,-12 Q10,-12 11,-6 Q0,-8 -11,-6Z'), '#2a2a2a', 0, -9, 11, 1.6); V(SP('M-7,-10 L-6,-22 L6,-22 L7,-10Z'), '#2a2a2a', 0, -16, 8, 1.6); F(SP('M-6.6,-14 L6.6,-14 L6.8,-11 L-6.8,-11Z'), '#c8304a');
  g.restore();
  const crack = o.atk >= .45 && o.atk < .75, h = arm(10, -46, 9, 9, 5, .4 - 2 * u, -.4, coat);
  seg(h[0], h[1], h[0] + Math.cos(h[2] - .8) * 14, h[1] + Math.sin(h[2] - .8) * 14, 2.4, '#5a3a20');
  const ex = h[0] + Math.cos(h[2] - .8) * 14, ey = h[1] + Math.sin(h[2] - .8) * 14, ln = SP(crack ? `M${ex},${ey} Q${ex + 20},${ey - 10} ${ex + 40},${ey + 4}` : `M${ex},${ey} Q${ex - 10},${ey + 14} ${ex + 4},${ey + 26 + Math.sin(o.t * 3) * 3}`); L(ln, '#3a2a1a', 1.6);
  if (crack) { glowB(ex + 40, ey + 4, 10, 'rgba(255,240,170,.8)'); }
  V(E(h[0], h[1], 3.4, 3.4), sk, h[0], h[1], 3, 1.2);
  g.restore();
}
function babajagaD(o) {                                         // Baba Jaga: la casetta sulle zampe di gallina, lei alla finestra
  const wood = '#8a5a34', roof = '#5a4a6a', leg1 = '#e8b43a', sk = '#c8c49a', u = o.u, w = o.walking ? 1 : 0, p = o.ph * .9;
  const stomp = u > 0 ? -u * 14 : u < 0 ? -u * 6 : 0, lift = (w ? -Math.abs(Math.sin(p)) * 8 : Math.sin(o.t * 1.6) * 1.5) + stomp;
  const cleg = (x, off, col) => { const a = w ? Math.sin(p + off) * .45 : 0, kx = x + Math.sin(a) * 14 - 6, ky = -24, fx = x + Math.sin(a) * 22, fy = -(w ? Math.max(0, Math.cos(p + off)) * 6 : 0);
    const t1 = SP(`M${x},${-46 + lift} L${kx},${ky}`), t2 = SP(`M${kx},${ky} L${fx},${fy}`); for (const t of [t1, t2]) { L(t, '#5a3a10', 9); L(t, col, 5.6); }
    for (const y of [-36, -30]) L(SP(`M${x - 3 + (kx - x) * .5},${y} l5,0`), dk(col, .3), 1.2);
    for (const a2 of [-.5, 0, .5]) { L(SP(`M${fx},${fy} l${Math.cos(a2) * 10},${Math.sin(a2) * 2}`), '#5a3a10', 4); L(SP(`M${fx},${fy} l${Math.cos(a2) * 10},${Math.sin(a2) * 2}`), col, 2.2); } L(SP(`M${fx},${fy} l-7,-1`), col, 2.2); };
  cleg(-10, Math.PI, dk(leg1, .2));
  g.save(); g.translate(0, lift); g.rotate((w ? Math.sin(p) * .05 : Math.sin(o.t * 1.3) * .02) + (u > 0 ? -.06 * u : .05 * -u));
  for (let i = 0; i < 3; i++) { const k = (o.t * .4 + i / 3) % 1; g.save(); g.globalAlpha = .55 * (1 - k); F(E(-14 - k * 10, -128 - k * 40, 5 + k * 10, 5 + k * 8), '#c8c4d0'); g.restore(); }
  V(SP('M-18,-118 L-10,-118 L-10,-102 L-18,-102Z'), '#6a5a5a', -14, -110, 6, 1.6);
  const hut = SP('M-30,-46 L30,-46 L30,-96 L-30,-96Z'); V(hut, wood, 0, -70, 34);
  g.save(); g.clip(hut); for (let y = -92; y < -44; y += 8) { L(SP(`M-32,${y} L32,${y}`), dk(wood, .4), 1.6); for (const x of [-30, 30]) F(E(x, y + 4, 4, 3.4), lt(wood, .2)); } g.restore();
  const rf = SP('M-38,-92 L0,-124 L38,-92 L32,-88 L0,-114 L-32,-88Z'); V(PL([-38, -92, 0, -126, 38, -92]), roof, 0, -104, 30);
  L(SP('M-30,-96 L0,-120 L30,-96'), dk(roof, .4), 1.6); for (const x of [-20, -8, 8, 20]) L(SP(`M${x},${-94 + Math.abs(x) * 0} l${x > 0 ? 4 : -4},6`), dk(roof, .3), 1);
  V(SP('M-24,-60 L-12,-60 L-12,-48 L-24,-48Z'), '#3a2418', -18, -54, 6, 1.4); F(E(-14, -54, 1.2, 1.2), '#f2c14e');
  const win = SP('M-4,-92 L28,-92 L28,-58 L-4,-58Z'); V(win, '#ffcf6a', 12, -75, 18, 1.8); g.save(); g.clip(win);
  F(SP('M-4,-92 L28,-92 L28,-58 L-4,-58Z'), '#3a2a1a'); glowB(12, -70, 22, 'rgba(255,190,90,.45)');
  g.save(); g.translate(12, -70); g.rotate(Math.sin(o.t * 2) * .06 + (o.mood === 3 ? -.12 : o.mood === 4 ? .22 : 0)); const lean = o.mood === 3 ? 4 : 0; g.translate(lean, 0); g.scale(1.3, 1.3);
  V(SP('M-13,8 Q-15,-12 1,-16 Q15,-14 13,0 Q12,10 6,12 L-8,12Z'), '#c8302a', 0, -2, 14, 1.6); F(E(-8, -6, 1.4, 1.4), '#f4f0ea'); F(E(8, -10, 1.4, 1.4), '#f4f0ea'); F(E(-9, 4, 1.4, 1.4), '#f4f0ea');
  V(SP('M-9,-2 Q-9,-12 1,-12 Q10,-12 10,-2 Q11,8 2,10 Q-8,9 -9,-2Z'), sk, 1, -2, 11);
  eyes(o, sk, [[-1, -3, 2.8, 1], [5.4, -3.4, 2, -1]], '#c8302a'); brows(o, [[-1, -7.4, 5.4, 1], [5.4, -7, 4, -1]], '#e8e4f0', 2);
  V(SP('M4,-3 Q14,0 12,6 Q9,3 5,3Z'), dk(sk, .06), 8, 1, 5, 1.2); F(E(11, 3, 1, 1), '#5a4a3a');
  mouth(o, 2, 6, 6); if (o.mood === 3) for (const x of [0, 3]) F(SP(`M${x},4.6 L${x + 2},4.6 L${x + 1},7Z`), '#9aa0b0');
  g.restore(); g.restore(); V(SP('M-7,-60 L31,-60 L31,-55 L-7,-55Z'), dk(wood, .2), 12, -58, 18, 1.4);
  g.restore();
  cleg(10, 0, leg1);
  g.restore();
}
function stregamareD(o) {                                       // la Strega del Mare: coda di pesce su un'onda, capelli d'alga, conchiglia che ruba le voci
  const sk = '#9ab0c8', hair = '#3a7a4a', u = o.u, fl = Math.sin(o.t * 2) * 3, cast = o.mood === 2 || o.mood === 3;
  const wave = SP(`M-28,0 Q-20,${-10 + Math.sin(o.t * 3) * 3} -10,-6 Q0,${-14 + Math.sin(o.t * 3 + 1) * 3} 10,-6 Q20,${-12 + Math.sin(o.t * 3 + 2) * 3} 28,0Z`);
  V(wave, '#2a6a9a', 0, -6, 28, 1.8); L(SP(`M-22,-3 Q-14,${-9 + Math.sin(o.t * 3) * 2} -6,-6 M4,-7 Q12,${-12 + Math.sin(o.t * 3 + 2) * 2} 20,-4`), '#bfe8ff', 2);
  g.save(); g.translate(0, -10 + fl); g.rotate(-.04 + (u > 0 ? -.08 * u : .1 * -u));
  const tw = Math.sin(o.t * 3) * 6, tail = SP(`M-9,-42 Q-16,-20 -8,-6 Q${-4 + tw * .3},2 ${-18 + tw},0 L${-28 + tw},-10 L${-26 + tw},8 Q${-10 + tw * .5},10 0,2 Q9,-14 9,-42Z`);
  const tg = g.createLinearGradient(0, -42, 0, 6); tg.addColorStop(0, '#2a3a6a'); tg.addColorStop(1, '#1a6a5a'); L(tail, '#0e1a30', 4.4); g.fillStyle = tg; g.fill(tail);
  g.save(); g.clip(tail); for (let y = -40; y < 6; y += 5) for (let x = -14; x < 10; x += 5) L(SP(`M${x + (y % 10 ? 2.5 : 0) - 2},${y} q2,3 4,0`), 'rgba(160,255,220,.3)', .8); g.restore();
  for (const [a, l] of [[-.3, 16], [.1, 18], [.5, 14]]) { const sx = -8, sy = -36; g.save(); g.translate(sx, sy); g.rotate(Math.PI * .75 + a + Math.sin(o.t * 2.6 + a * 4) * .2); L(SP(`M0,0 Q${l * .5},4 ${l},0`), '#0e1a30', 4.6); L(SP(`M0,0 Q${l * .5},4 ${l},0`), '#4a2a6a', 2.6); g.restore(); }
  const hs = Math.sin(o.t * 2) * 4;
  V(SP(`M-6,-68 Q-22,-60 ${-24 + hs},-34 Q${-18 + hs},-22 ${-10 + hs * .6},-26 Q-14,-40 -4,-54Z`), hair, -12, -46, 18);
  for (let i = 0; i < 4; i++) L(SP(`M${-8 - i * 3},-58 q${-4 + hs * .3},${10 + i * 3} ${-2 + hs * .5},${20 + i * 4}`), lt(hair, .2), 1.2);
  V(SP('M-9,-60 Q0,-64 9,-60 L9,-40 Q0,-38 -9,-40Z'), sk, 0, -50, 12);
  V(SP('M-10,-44 Q0,-38 10,-44 L10,-40 Q0,-34 -10,-40Z'), '#2a3a6a', 0, -41, 10, 1.4);
  arm(-7, -58, 10, 9, 3.6, 1.8 + (cast ? -.8 : 0), -.9, dk(sk, .15));
  g.save(); g.translate(1, -54); V(SP('M-5,0 Q0,-6 5,0 Q4,5 0,6 Q-4,5 -5,0Z'), '#f2d0a0', 0, 1, 5, 1.2); L(SP('M0,-4 L0,5 M-3,-1 L-2,4 M3,-1 L2,4'), dk('#f2d0a0', .3), .8); if (cast) glowB(0, 1, 14, 'rgba(255,220,120,.7)'); g.restore();
  g.save(); g.translate(1, -72); g.rotate(Math.sin(o.t * 1.6) * .05 - (cast ? .06 : 0) + (o.mood === 4 ? .22 : 0));
  V(SP('M-8,-4 Q-9,-13 1,-13 Q10,-12 10,-3 Q10,7 2,10 Q-7,9 -8,-4Z'), sk, 1, -2, 11);
  V(SP('M-10,4 Q-13,-14 1,-15 Q13,-14 11,-2 Q4,-9 -2,-7 Q-7,-1 -6,10Z'), hair, 0, -5, 12);
  for (const [x, y] of [[-8, -12], [4, -14], [10, -6]]) L(SP(`M${x},${y} q2,-4 0,-7`), hair, 2);
  eyesX(o, sk, [[0, -2, 3, 1], [6.4, -2.2, 2.4, -1]], 'slit', '#f2c040'); brows(o, [[0, -6.4, 5.4, 1], [6.4, -6.2, 4.4, -1]], '#1e3a2a', 1.8);
  F(E(0, -3.6, 3.4, 1.6), 'rgba(40,60,120,.35)'); V(PL([6, -2, 11, 3, 6, 3]), sk, 8, 1, 3, 1);
  mouthX(o, 4, 6, 6, 'smirk', { lips: '#2a3a8a' });
  g.restore();
  const h = arm(7, -58, 10, 9, 3.6, -.2 - u * .9, -.4, sk);
  g.save(); g.translate(h[0], h[1]); seg(0, 16, 0, -22, 2.2, '#c8a85a'); for (const x of [-4, 0, 4]) V(PL([x - 1.6, -22, x, -30, x + 1.6, -22]), '#c8a85a', x, -25, 3, 1); L(SP('M-4,-22 L4,-22'), '#c8a85a', 2); if (cast) glowB(0, -26, 12, 'rgba(120,255,200,.6)'); g.restore();
  V(E(h[0], h[1], 2.8, 2.8), sk, h[0], h[1], 3, 1.2);
  g.restore();
}
function morganaD(o) {                                          // Fata Morgana: veste di stelle, luna sulla fronte, magia viola
  const dr = '#1e2a6a', dr2 = '#3a3a9a', sk = '#f2dcd0', hair = '#2a1a4a', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 2) - 4 + Math.sin(o.t * 2) * 2, sw = Math.sin(o.ph) * (w ? 3 : 0) + Math.sin(o.t * 2.2) * 2.4, cast = o.mood === 2 || o.mood === 3;
  g.save(); g.translate(0, b);
  const hs = Math.sin(o.t * 2) * 4; V(SP(`M-4,-86 Q-20,-74 ${-22 + hs},-46 Q${-20 + hs},-34 ${-12 + hs * .6},-38 Q-12,-60 -2,-74Z`), hair, -12, -60, 20);
  const robe = SP(`M-8,-82 Q-14,-40 ${-20 + sw},2 Q${-6 + sw},${-2 + Math.sin(o.t * 3)} ${4 + sw},2 Q${12 + sw},${-2} ${20 + sw},2 Q14,-40 8,-82Z`); V(robe, dr, 0, -40, 32);
  g.save(); g.clip(robe); const gr = g.createLinearGradient(0, -82, 0, 2); gr.addColorStop(0, 'rgba(120,80,220,0)'); gr.addColorStop(1, 'rgba(160,110,255,.45)'); g.fillStyle = gr; g.fillRect(-30, -84, 60, 90);
  for (const [x, y, r] of [[-6, -60, 1.6], [4, -48, 2], [-10, -30, 1.8], [8, -22, 1.6], [-2, -14, 2.2], [12, -40, 1.4], [-14, -8, 1.6]]) { const tw2 = .6 + .4 * Math.sin(o.t * 4 + x); F(SP(`M${x},${y - r * 2} L${x + r * .5},${y - r * .5} L${x + r * 2},${y} L${x + r * .5},${y + r * .5} L${x},${y + r * 2} L${x - r * .5},${y + r * .5} L${x - r * 2},${y} L${x - r * .5},${y - r * .5}Z`), `rgba(255,240,180,${tw2})`); } g.restore();
  arm(-6, -78, 11, 10, 3.6, 1.7 + Math.sin(o.t * 1.6) * .06, -.6, dk(dr, .2));
  V(SP('M-8,-82 Q0,-86 8,-82 L9,-62 Q0,-58 -9,-62Z'), dr2, 0, -72, 12);
  g.save(); g.translate(1, -94); g.rotate(Math.sin(o.t * 1.5) * .05 + (o.mood === 3 ? -.1 : o.mood === 4 ? .22 : 0));
  V(SP('M-7,-4 Q-8,-14 1,-14 Q9,-13 9,-3 Q9,8 2,11 Q-6,9 -7,-4Z'), sk, 1, -2, 11);
  V(SP('M-9,6 Q-12,-14 1,-15 Q12,-14 10,-4 Q4,-10 -3,-8 Q-6,-2 -5,10Z'), hair, -1, -4, 11);
  V(SP('M-1,-12 A4,4 0 1 1 5,-9 A3,3 0 1 0 -1,-12Z'), '#f4f0c0', 2, -11, 4, 1); glowB(2, -11, 8, 'rgba(255,250,180,.5)');
  eyes(o, sk, [[0, -2.6, 2.8, 1], [6.4, -2.8, 2.3, -1]], '#9a4ae8'); brows(o, [[0, -6.6, 5.4, 1], [6.4, -6.4, 4.4, -1]], hair, 1.6);
  F(E(0, -3.8, 3.4, 1.6), 'rgba(120,60,200,.3)'); V(PL([6, -2, 10.4, 3, 6, 3]), sk, 8, 1, 3, 1);
  mouth(o, 4, 6.4, 5.4, { lips: '#7a2a8a' });
  g.restore();
  const h = arm(6, -78, 11, 10, 3.6, (cast ? -.8 : .3) - u * .6, -.3, sk);
  if (cast || u > 0) { const k = cast ? 1 : u; glowB(h[0] + 3, h[1] - 3, 18 * k + 4, 'rgba(180,100,255,.7)'); for (let i = 0; i < 4; i++) { const a = o.t * 4 + i * 1.57, r = 7 * k; F(E(h[0] + 3 + Math.cos(a) * r, h[1] - 3 + Math.sin(a) * r, 1.4, 1.4), '#f0d8ff'); } }
  V(E(h[0], h[1], 2.8, 2.8), sk, h[0], h[1], 3, 1.2);
  g.restore();
}
function grifoneD(o) {                                          // il Grifone: testa d'aquila, corpo di leone, ali alzate
  const fur = '#c89a4a', fe = '#f4ece0', wg = '#8a5a2a', u = o.u, f = Math.sin(o.t * 6), fly = -50 + Math.sin(o.t * 2) * 5 + (u < 0 ? -u * 30 : 0);
  g.save(); g.translate(u < 0 ? -u * 12 : 0, fly); g.rotate(-.05 + (u < 0 ? .45 * -u : -.12 * u));
  const wing = (a, col, sc) => { g.save(); g.translate(-4, -12); g.rotate(a); g.scale(sc, sc); const p = SP('M0,0 Q-6,-26 -20,-42 Q-32,-50 -50,-48 Q-42,-42 -46,-36 Q-36,-34 -38,-28 Q-28,-27 -30,-20 Q-20,-19 -20,-12 Q-10,-10 -6,4Z'); V(p, col, -22, -22, 28);
    g.save(); g.clip(p); for (const [x, y] of [[-46, -44], [-38, -32], [-30, -24], [-22, -16]]) L(SP(`M-4,-4 L${x},${y}`), lt(col, .25), 1.2); F(SP('M0,0 Q-6,-26 -20,-42 Q-12,-20 -4,2Z'), fe); g.restore(); g.restore(); };
  wing(-.3 + f * .4, dk(wg, .3), .9);
  const tl = SP(`M-20,0 Q-34,${4 + Math.sin(o.t * 3) * 4} -40,${-6 + Math.sin(o.t * 3) * 6}`); L(tl, dk(fur, .7), 5); L(tl, fur, 2.8); V(E(-40, -6 + Math.sin(o.t * 3) * 6, 3.4, 4), '#7a4a1a', -40, -6, 3, 1.2);
  for (const [x, c] of [[-14, dk(fur, .25)], [-6, fur]]) { seg(x, 4, x - 4, 14, 4.6, c); V(E(x - 5, 15, 4, 2.4), c, x - 5, 15, 4, 1.2); }
  const body = SP('M-22,0 Q-22,-12 -8,-14 Q8,-16 14,-8 Q16,4 6,8 Q-12,10 -22,0Z'); V(body, fur, -4, -3, 20);
  g.save(); g.clip(body); F(E(-2, 6, 16, 5), lt(fur, .25)); g.restore();
  for (const [x, c] of [[4, dk(fe, .15)], [12, fe]]) { const ex = x + 6 + (u < 0 ? 6 : 0); seg(x, 2, ex, 10, 4, c); for (const a of [-.5, 0, .5]) L(SP(`M${ex},${10} l${Math.cos(a + .6) * 5},${Math.sin(a + .6) * 5}`), '#3a3a3a', 1.6); }
  g.save(); g.translate(16, -16); g.rotate(Math.sin(o.t * 2.4) * .06 + (o.mood === 3 ? -.18 : o.mood === 4 ? .25 : 0));
  V(SP('M-10,8 Q-12,-6 -2,-12 Q8,-14 12,-4 Q12,6 4,10 Q-4,12 -10,8Z'), fe, 0, -1, 12);
  for (const [x, y, a] of [[-8, -8, -2.4], [-6, -11, -2.1], [-3, -13, -1.8]]) { g.save(); g.translate(x, y); g.rotate(a); V(SP('M0,-2 Q6,-3 10,0 Q6,3 0,2Z'), fe, 5, 0, 5, 1.2); g.restore(); }
  const op = o.mood === 3 ? .35 : 0; g.save(); g.translate(8, 0); g.rotate(op); V(SP('M0,0 L10,2 Q6,6 0,4Z'), '#e8a83a', 5, 2, 5, 1.2); g.restore();
  V(SP('M6,-6 Q16,-6 20,2 Q18,6 14,4 Q12,0 6,1Z'), '#f2b43a', 13, -1, 7, 1.6); F(E(11, -3, 1, .8), dk('#f2b43a', .5));
  eyes(o, fe, [[2, -4, 3, 1], [7.4, -4.4, 2.3, -1]], '#e8a020'); brows(o, [[2, -8.6, 5.6, 1], [7.4, -8.2, 4, -1]], '#5a3a1a', 2.4);
  g.restore();
  wing(-.55 - f * .5, wg, 1);
  g.restore();
}
function spiritoD(o) {                                          // lo Spirito nella Bottiglia: esce dal collo della bottiglia, fumo azzurro, braccia muscolose
  const sm = '#5ab8c8', sm2 = '#3a8aa8', u = o.u, w = o.walking ? 1 : 0, grow = o.mood === 3 ? 1.08 : 1, hop = w ? -Math.abs(Math.sin(o.ph)) * 4 : 0;
  g.save(); g.translate(0, hop);
  const bot = SP('M-12,0 Q-15,-8 -14,-18 Q-12,-26 -5,-28 L-4,-36 L4,-36 L5,-28 Q12,-26 14,-18 Q15,-8 12,0Z'); V(bot, '#3a8a4a', 0, -16, 16); g.save(); g.clip(bot); F(E(-6, -16, 3, 9), 'rgba(255,255,255,.35)'); F(E(0, -4, 12, 4), 'rgba(20,60,30,.3)'); g.restore();
  V(SP('M-5,-36 L5,-36 L5,-39 L-5,-39Z'), '#8a6a3a', 0, -37, 5, 1.2);
  g.restore();
  g.save(); g.translate(0, hop - 38); g.scale(grow, grow); g.rotate((w ? Math.sin(o.ph) * .06 : Math.sin(o.t * 1.4) * .04) + (u > 0 ? -.1 * u : .15 * -u));
  const sw = Math.sin(o.t * 3) * 4;
  const smoke = SP(`M-3,0 Q${-8 + sw},-14 ${-2 - sw},-26 Q${6 + sw},-34 -2,-44 Q-16,-50 -14,-66 Q-8,-80 6,-78 Q22,-74 18,-56 Q14,-44 6,-38 Q${8 - sw},-24 ${4 + sw},-12 Q4,-4 3,0Z`);
  V(smoke, sm, 2, -40, 34); g.save(); g.clip(smoke); F(E(8, -60, 8, 14), lt(sm, .3)); g.restore();
  glowB(2, -50, 40, 'rgba(90,220,240,.25)');
  arm(-8, -62, 12, 12, 6.4, 1.6 + Math.sin(o.t * 2) * .1 + u * .3, -.8, sm2);
  g.save(); g.translate(4, -82); g.rotate(Math.sin(o.t * 2) * .05 + (o.mood === 3 ? -.12 : o.mood === 4 ? .22 : 0));
  V(SP('M-10,-2 Q-10,-14 1,-14 Q12,-14 12,-2 Q12,9 2,11 Q-9,10 -10,-2Z'), sm, 1, -2, 13);
  V(SP('M-4,6 Q2,10 8,6 Q8,16 3,22 Q-1,14 -4,6Z'), sm2, 2, 12, 7, 1.4);
  eyes(o, sm, [[-1, -3, 3.4, 1], [6.4, -3.2, 2.8, -1]], '#f2d040'); brows(o, [[-1, -8.4, 6.4, 1], [6.4, -8.2, 5, -1]], '#1a4a5a', 3);
  mouth(o, 3, 4, 8);
  V(SP('M-6,-12 Q0,-22 6,-12 Q2,-15 0,-15 Q-2,-15 -6,-12Z'), sm2, 0, -14, 5, 1.2); V(SP('M-1,-17 Q0,-26 3,-28 Q2,-21 1,-17Z'), sm2, 1, -22, 3, 1);
  for (const x of [-11, 12]) V(E(x, 0, 2, 2), '#f2c14e', x, 0, 2, .8);
  g.restore();
  const h = arm(10, -62, 12, 12, 6.8, .4 - 1.8 * u, -.6 - u * .3, sm);
  V(E(h[0], h[1], 6, 6), sm, h[0], h[1], 6, 1.6); for (const y of [-2, 1.4]) L(SP(`M${h[0] - 3},${h[1] + y} l5,0`), sm2, 1);
  V(SP(`M${h[0] - 8},${h[1] - 18} L${h[0] - 4},${h[1] - 18} L${h[0] - 4},${h[1] - 12} L${h[0] - 8},${h[1] - 12}Z`), 'rgba(0,0,0,0)', 0, 0, 1, 0);
  g.restore();
}
function bestiaD(o) {                                           // la Bestia Latrante: corpo di leopardo, collo di serpente, zampe di cervo
  const fur = '#e8b43a', spot = '#6a3a1a', sn = '#4a8a4a', u = o.u, w = o.walking ? 1 : 0, p = o.ph * 1.7, b = w ? -Math.abs(Math.sin(p)) * 4 : Math.sin(o.t * 3) * .8, lunge = u < 0 ? -u * 14 : -u * 4;
  g.save(); g.translate(lunge, b);
  const dl = (x, off, col) => { const a = w ? Math.sin(p + off) * .7 : 0, kx = x + Math.sin(a) * 10, ky = -14, fx = kx + Math.sin(a - .5) * 10 - 2, fy = -(w ? Math.max(0, Math.cos(p + off)) * 5 : 0);
    seg(x, -24, kx, ky, 3.6, col); seg(kx, ky, fx, fy, 2.4, col); V(E(fx + 1.4, fy - 1, 2.4, 2.6), '#3a2a20', fx, fy, 2, 1); };
  dl(-18, 0, dk(fur, .3)); dl(10, Math.PI, dk(fur, .3));
  const tl = SP(`M-26,-30 Q-40,${-34 + Math.sin(o.t * 4) * 4} -44,${-22 + Math.sin(o.t * 4 + 1) * 5}`); L(tl, dk(fur, .7), 5); L(tl, fur, 2.8);
  const body = SP('M-28,-28 Q-26,-40 -8,-40 Q10,-42 16,-32 Q18,-22 8,-20 L-22,-20 Q-30,-22 -28,-28Z'); V(body, fur, -6, -30, 24);
  g.save(); g.clip(body); for (const [x, y] of [[-20, -34], [-12, -30], [-4, -36], [4, -30], [10, -36], [-16, -24], [-2, -25]]) { L(E(x, y, 2.6, 2.2), spot, 1.6); F(E(x, y, 1, 1), spot); } F(E(-6, -21, 18, 2.6), lt(fur, .3)); g.restore();
  dl(-14, Math.PI * .5, fur); dl(14, Math.PI * 1.5, fur);
  const nk = SP(`M10,-34 Q18,-52 ${14 + Math.sin(o.t * 2) * 3},-62 Q12,-74 22,-80`); L(nk, dk(sn, .7), 10); L(nk, sn, 7); L(nk, lt(sn, .25), 2);
  g.save(); g.translate(22, -80); g.rotate(.15 + Math.sin(o.t * 2.6) * .1 + (o.mood === 3 ? -.25 : o.mood === 4 ? .3 : 0));
  const op = o.mood === 3 ? .45 : o.mood === 2 ? .15 : 0;
  g.save(); g.translate(2, 2); g.rotate(op); V(SP('M0,0 L14,1 Q10,5 1,4Z'), dk(sn, .1), 7, 2, 7, 1.4); g.restore();
  if (op > .2) { F(SP('M2,2 L16,2 L4,6Z'), '#8a1a2a'); L(SP('M8,3 l10,2 m0,0 l2,-2 m-2,2 l2,2'), '#e8384a', 1.2); }
  V(SP('M-6,-4 Q-4,-10 4,-9 Q14,-8 17,-1 Q14,3 3,3 Q-6,4 -6,-4Z'), sn, 4, -3, 11);
  for (const x of [2, 6, 10]) F(PL([x, 3, x + 1, 6, x + 2, 3]), '#fffdf4');
  eyes(o, sn, [[3, -4.6, 2.8, 1], [8, -5, 2.1, -1]], '#f2d040'); brows(o, [[3, -8.4, 5.4, 1], [8, -8.2, 4, -1]], '#1e3a1e', 2);
  g.restore();
  g.restore();
}
Object.assign(DRAW, { barbablu: barbabluD, omino: ominoD, babajaga: babajagaD, stregamare: stregamareD, morgana: morganaD, grifone: grifoneD, spirito: spiritoD, bestia: bestiaD });
// ---------- rifatti con più cura: Baba Jaga, Bestia Latrante, Spirito, Morgana ----------
function babajagaD(o) {                                         // Baba Jaga: la capanna di tronchi col tetto di paglia sulle zampe di gallina, lei che si sporge col pestello
  const log = '#8a5a34', straw = '#c8a050', leg1 = '#f0a838', sk = '#b8c890', u = o.u, w = o.walking ? 1 : 0, p = o.ph * .85;
  const lift = (w ? -Math.abs(Math.sin(p)) * 10 : Math.sin(o.t * 1.6) * 1.5) + (u > 0 ? -u * 16 : u < 0 ? -u * 3 : 0), sq = u < 0 ? -u * .08 : 0;
  if (u < 0) { g.save(); g.globalAlpha = -u * .6; for (const sx of [-1, 1]) F(E(sx * 34, -2, 16, 5), '#d9cf9a'); g.restore(); }
  const cleg = (x, off, col) => {                                        // zampa di gallina: coscia piumata, ginocchio che piega all'indietro, quattro dita con gli artigli
    const a = w ? Math.sin(p + off) * .5 : 0, up = w ? Math.max(0, Math.cos(p + off)) * 8 : 0;
    const hx = x, hy = -52 + lift, ax = x + 10 + Math.sin(a) * 10, ay = -26 - up * .5, fx = x + 2 + Math.sin(a) * 22, fy = -up;
    for (const [px, py, r] of [[hx - 5, hy + 2, 7], [hx + 4, hy + 3, 7], [hx, hy + 7, 6]]) V(E(px, py, r, r * .8), dk('#8a6a5a', col === leg1 ? 0 : .25), px, py, r, 1.6);
    for (const [s1, s2] of [[[hx, hy + 8], [ax, ay]], [[ax, ay], [fx, fy]]]) { const t = SP(`M${s1[0]},${s1[1]} L${s2[0]},${s2[1]}`); L(t, '#6a3a10', 10); L(t, col, 6.4); L(t, lt(col, .3), 1.6); }
    for (let i = 1; i < 5; i++) { const k = i / 5, sx2 = ax + (fx - ax) * k, sy2 = ay + (fy - ay) * k; L(SP(`M${sx2 - 3},${sy2} l6,0`), dk(col, .35), 1.2); }
    V(E(ax, ay, 4.4, 4.4), col, ax, ay, 4, 1.6);
    for (const t of [-.35, .05, .45]) { const ex = fx + Math.cos(t) * 13, ey = fy + Math.sin(t) * 2.4; const q = SP(`M${fx},${fy} L${ex},${ey}`); L(q, '#6a3a10', 5.4); L(q, col, 3); F(PL([ex, ey - 1.6, ex + 4, ey + .4, ex, ey + 1.6]), '#2a1a14'); }
    L(SP(`M${fx},${fy} l-7,-1.4`), '#6a3a10', 4.6); L(SP(`M${fx},${fy} l-7,-1.4`), col, 2.4);
  };
  cleg(-12, Math.PI, dk(leg1, .22));
  g.save(); g.translate(0, lift); g.scale(1 + sq, 1 - sq); g.rotate((w ? Math.sin(p) * .05 : Math.sin(o.t * 1.3) * .02) + (u > 0 ? -.05 * u : 0));
  for (let i = 0; i < 4; i++) { const k = (o.t * .35 + i / 4) % 1; g.save(); g.globalAlpha = .5 * (1 - k); F(E(-20 - k * 12 + Math.sin(k * 6) * 3, -150 - k * 42, 5 + k * 9, 4 + k * 7), '#cfcad8'); g.restore(); }
  V(SP('M-26,-126 L-14,-124 L-15,-142 L-25,-144Z'), '#7a6a6a', -20, -134, 8, 1.6); for (const y of [-138, -132]) L(SP(`M-25,${y} L-15,${y + 1}`), '#5a4a4a', 1);
  const wall = SP('M-34,-50 L34,-50 L33,-113 L-33,-113Z'); V(wall, log, 0, -76, 38, 2.4);
  g.save(); g.clip(wall); for (let i = 0; i < 7; i++) { const y = -113 + i * 9; const lg = SP(`M-36,${y + 1} Q0,${y - 1} 36,${y + 1} L36,${y + 8} Q0,${y + 10} -36,${y + 8}Z`); F(lg, i % 2 ? log : lt(log, .08)); L(SP(`M-36,${y + 8.5} Q0,${y + 10.5} 36,${y + 8.5}`), dk(log, .45), 1.6); L(SP(`M-20,${y + 4} l10,0 M8,${y + 5} l14,0`), dk(log, .25), .8); }
  F(SP('M-36,-62 Q0,-56 36,-62 L36,-50 L-36,-50Z'), 'rgba(40,20,10,.3)'); g.restore();
  for (let i = 0; i < 7; i++) for (const x of [-35, 35]) { const y = -109 + i * 9; V(E(x, y, 4.6, 4.4), lt(log, .25), x, y, 4.6, 1.4); L(E(x, y, 2.4, 2.2), dk(log, .3), .8); }
  V(SP('M-30,-80 L-14,-80 L-14,-50 L-30,-50Z'), '#4a2e1a', -22, -65, 9, 1.8); L(SP('M-22,-80 L-22,-50'), '#2e1a0e', 1.2); V(E(-17, -64, 1.4, 1.4), '#c8a040', -17, -64, 1.4, .8);
  const winP = SP('M-8,-102 L30,-102 L30,-66 L-8,-66Z');
  F(winP, '#2a1a10'); glowB(11, -84, 30, 'rgba(255,180,80,.55)'); F(winP, 'rgba(255,190,90,.35)');
  for (const [sx, a] of [[-8, -1], [30, 1]]) { g.save(); g.translate(sx, -102); g.scale(a, 1); V(SP('M0,0 L-10,3 L-10,39 L0,36Z'), '#5a7a4a', -5, 15, 10, 1.6); L(SP('M-5,4 L-5,28'), dk('#5a7a4a', .3), 1); F(SP('M-7,12 L-3,12 L-5,16Z'), '#c8302a'); g.restore(); }
  // lei: si sporge dalla finestra
  const lean = (u > 0 ? u * 5 : u < 0 ? -u * 8 : 0) + Math.sin(o.t * 1.8) * 1;
  g.save(); g.translate(12 + lean, -84); g.rotate(.08 + Math.sin(o.t * 1.7) * .06 + (o.mood === 3 ? -.12 : o.mood === 4 ? .22 : 0)); g.scale(1.45, 1.45);
  V(SP('M-10,14 Q-12,4 -6,0 L8,0 Q14,4 12,14Z'), '#5a3a6a', 1, 8, 12, 1.8);
  for (const [x, y, a] of [[-11, -10, -2.2], [-12, -4, -2.6], [-10, -15, -1.9], [12, -12, -.9], [13, -6, -.5]]) L(SP(`M${x},${y} l${Math.cos(a) * 7},${Math.sin(a) * 7} l${Math.cos(a + .8) * 3},${Math.sin(a + .8) * 3}`), '#d8d4e0', 1.6);
  V(SP('M-12,-6 Q-14,-22 0,-24 Q14,-23 13,-8 Q8,-14 0,-14 Q-8,-14 -12,-6Z'), '#2a3a6a', 0, -16, 14, 1.8); for (const [x, y] of [[-6, -20], [4, -21], [-1, -17], [8, -16]]) F(E(x, y, 1.6, 1.6), '#e8c040');
  const face = SP('M-9,-10 Q-10,-16 0,-16 Q10,-16 11,-8 Q12,2 9,8 Q6,14 2,15 Q-1,15 -2,10 Q-8,8 -9,-10Z'); V(face, sk, 1, -2, 13);
  g.save(); g.clip(face); L(SP('M-7,-4 q2,1 4,0 M-8,2 q2,1 4,0 M5,9 q2,-1 3,0'), dk(sk, .35), .9); g.restore();
  V(SP('M-12,-6 Q-14,4 -8,10 Q-10,0 -9,-6Z'), '#2a3a6a', -10, 2, 6, 1.4); V(SP('M10,-6 Q13,-2 11,4 Q10,-1 9,-5Z'), '#2a3a6a', 10, 0, 4, 1.2);
  eyesX(o, sk, [[-1, -6, 3.6, 1], [6.4, -6.6, 2.4, -1]], 'wide', '#c8302a'); browsX(o, [[-1, -11, 6.4, 1], [6.4, -11, 4.6, -1]], '#d8d4e0', 2.2, 'bushy');
  V(SP('M4,-6 Q12,-6 15,2 Q16,8 12,9 Q12,4 7,2Z'), dk(sk, .06), 10, 2, 7, 1.6); V(E(13, 3, 1.4, 1.4), dk(sk, .25), 13, 3, 1.4, .8);
  V(SP('M3,13 Q6,16 9,12 Q8,17 4,17Z'), dk(sk, .06), 6, 14, 4, 1.2);
  mouthX(o, 3, 9, 8, 'gap');
  if (o.mood === 3 || o.mood === 2) for (const x of [0, 3, 6]) F(SP(`M${x},8.4 L${x + 2},8.4 L${x + 1},11Z`), '#9aa0b0');
  g.restore();
  const ang = u > 0 ? -2.2 * u - .2 : u < 0 ? .5 + -u * 1.2 : -.3 + Math.sin(o.t * 2) * .2, sx = 26 + lean, sy = -72;
  const ex = sx + Math.cos(ang) * 9, ey = sy + Math.sin(ang) * 9, hx = ex + Math.cos(ang + .4) * 8, hy = ey + Math.sin(ang + .4) * 8;
  seg(sx, sy, ex, ey, 5.4, '#5a3a6a'); seg(ex, ey, hx, hy, 4.4, sk);
  g.save(); g.translate(hx, hy); g.rotate(ang + .4 + Math.PI / 2 - .3); V(SP('M-3,6 L-3,-18 Q-6,-24 0,-28 Q6,-24 3,-18 L3,6Z'), '#9a7a5a', 0, -10, 14, 1.6); L(SP('M-1,-4 L-1,-20'), lt('#9a7a5a', .3), 1); g.restore();
  V(E(hx, hy, 3.4, 3.4), sk, hx, hy, 3, 1.2);
  V(SP('M-10,-66 L32,-66 L32,-61 L-10,-61Z'), dk(log, .15), 11, -64, 20, 1.6);
  // il tetto di paglia
  const roof = SP('M-46,-110 Q-20,-150 0,-162 Q20,-150 46,-110 L40,-104 L34,-108 L28,-102 L22,-107 L16,-101 L10,-106 L4,-100 L-2,-106 L-8,-100 L-14,-107 L-20,-101 L-26,-107 L-32,-102 L-38,-108Z');
  V(roof, straw, 0, -128, 44, 2.6); g.save(); g.clip(roof); for (let i = -9; i <= 9; i++) L(SP(`M${i * 2},-150 Q${i * 4},-120 ${i * 5.4},-88`), dk(straw, .3), 1); F(E(-18, -138, 12, 5, -.5), 'rgba(110,150,70,.65)'); F(E(18, -122, 9, 4, .4), 'rgba(110,150,70,.55)'); g.restore();
  g.save(); g.translate(-42, -106); L(SP(`M0,0 L${Math.sin(o.t * 2) * 2},14`), '#3a2a1a', 1.4); g.translate(Math.sin(o.t * 2) * 2, 14);
  V(SP('M-6,2 Q-7,-8 0,-8 Q7,-8 6,2 Q5,7 2,8 L-2,8 Q-5,7 -6,2Z'), '#ece4d0', 0, 0, 7, 1.6); for (const x of [-2.4, 2.4]) { F(E(x, -1.4, 1.8, 2.2), '#1b1238'); F(E(x, -1.4, 1, 1.2), '#9aff6a', '#9aff6a'); } F(PL([-.8, 2.4, .8, 2.4, 0, 4]), '#1b1238'); glowB(0, 0, 12, 'rgba(150,255,100,.3)'); g.restore();
  g.restore();
  cleg(12, 0, leg1);
}
function bestiaD(o) {                                           // la Bestia Latrante: corpo di leopardo, zampe di cervo, collo e testa di serpente; abbaia
  const fur = '#e6b23a', fur2 = '#c8902a', spot = '#5a3414', sn = '#4f8a3a', snb = '#d8d890', u = o.u, w = o.walking ? 1 : 0, p = o.ph * 1.6;
  const b = w ? -Math.abs(Math.sin(p)) * 5 : Math.sin(o.t * 2.4) * .8, lunge = u < 0 ? -u * 16 : -u * 5, rear = u > 0 ? u : 0;
  g.save(); g.translate(lunge, b);
  const front = (x, off, col) => { const a = w ? Math.sin(p + off) * .7 : 0, kx = x + Math.sin(a) * 9, ky = -18, fx = kx + Math.sin(a + .4) * 2, fy = -(w ? Math.max(0, Math.cos(p + off)) * 6 : 0);
    seg(x, -30, kx, ky, 4.6, col); seg(kx, ky, fx, fy, 2.6, col); F(E(kx, ky, 2.6, 2.6), col); V(SP(`M${fx - 2.6},${fy - 3} L${fx + 2.6},${fy - 3} L${fx + 3.6},${fy} L${fx - 3},${fy}Z`), '#2a1a14', fx, fy - 1, 3, 1); };
  const back = (x, off, col) => { const a = w ? Math.sin(p + off) * .6 : 0, kx = x + 8 + Math.sin(a) * 8, ky = -22, hx = kx - 8 + Math.sin(a) * 6, hy = -12, fx = hx + 2 + Math.sin(a) * 4, fy = -(w ? Math.max(0, Math.cos(p + off)) * 6 : 0);
    seg(x, -34, kx, ky, 6.4, col); seg(kx, ky, hx, hy, 3, col); seg(hx, hy, fx, fy, 2.4, col); V(SP(`M${fx - 2.6},${fy - 3} L${fx + 2.6},${fy - 3} L${fx + 3.6},${fy} L${fx - 3},${fy}Z`), '#2a1a14', fx, fy - 1, 3, 1); };
  back(-22, 0, dk(fur, .3)); front(10, Math.PI, dk(fur, .3));
  const tw = Math.sin(o.t * 3.4) * 6 + (w ? Math.sin(p) * 5 : 0);
  const tl = SP(`M-30,-38 Q-46,${-40 + tw * .4} -50,${-54 + tw} Q-52,${-64 + tw} -44,${-66 + tw}`); L(tl, dk(fur, .7), 6.4); L(tl, fur, 4); for (let i = 1; i < 4; i++) { const k = i / 4; L(SP(`M${-30 - 18 * k},${-38 - 14 * k + tw * k} l2,2`), spot, 2); } V(E(-44, -66 + tw, 3, 3), spot, -44, -66, 3, 1);
  const body = SP('M-32,-36 Q-32,-48 -18,-48 Q-4,-46 6,-50 Q20,-54 24,-42 Q26,-30 16,-26 Q4,-24 -6,-28 Q-20,-24 -28,-28 Q-34,-30 -32,-36Z'); V(body, fur, -4, -38, 28);
  g.save(); g.clip(body); F(SP('M-30,-30 Q-8,-26 22,-30 L24,-24 L-32,-24Z'), lt(fur, .4));
  for (const [x, y] of [[-24, -40], [-14, -36], [-6, -42], [4, -38], [12, -44], [-18, -30], [-2, -32], [16, -34]]) { for (let i = 0; i < 4; i++) { const a = i * 1.6 + x; F(E(x + Math.cos(a) * 2.6, y + Math.sin(a) * 2.2, 1.2, 1), spot); } F(E(x, y, 1.4, 1.2), fur2); } g.restore();
  back(-16, Math.PI, fur); front(16, 0, fur);
  const sway = Math.sin(o.t * 2) * 4 + (w ? Math.sin(p) * 2 : 0), hx = 30 + sway + rear * 4 + (u < 0 ? -u * 10 : 0), hy = -74 - rear * 8;
  const P0 = [14, -44], P1 = [30, -52], P2 = [16 + sway, -64], P3 = [hx, hy];
  const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14, q = bez(P0, P1, P2, P3, t); pts.push([q[0], q[1], 9 - t * 3.6]); }
  const neck = new Path2D(); pts.forEach((q, i) => { const n = pts[Math.min(14, i + 1)], pr = pts[Math.max(0, i - 1)], a = Math.atan2(n[1] - pr[1], n[0] - pr[0]) - Math.PI / 2; const x = q[0] + Math.cos(a) * q[2], y = q[1] + Math.sin(a) * q[2]; i ? neck.lineTo(x, y) : neck.moveTo(x, y); });
  for (let i = 14; i >= 0; i--) { const q = pts[i], n = pts[Math.min(14, i + 1)], pr = pts[Math.max(0, i - 1)], a = Math.atan2(n[1] - pr[1], n[0] - pr[0]) + Math.PI / 2; neck.lineTo(q[0] + Math.cos(a) * q[2], q[1] + Math.sin(a) * q[2]); } neck.closePath();
  V(neck, sn, 20, -66, 20); g.save(); g.clip(neck); for (let i = 1; i < 14; i++) { const q = pts[i], n = pts[i + 1], a = Math.atan2(n[1] - q[1], n[0] - q[0]) + Math.PI / 2; L(SP(`M${q[0] + Math.cos(a) * q[2] * .2},${q[1] + Math.sin(a) * q[2] * .2} L${q[0] + Math.cos(a) * q[2]},${q[1] + Math.sin(a) * q[2]}`), snb, 2.2); }
  for (let i = 2; i < 14; i += 2) { const q = pts[i]; F(E(q[0] - 2, q[1], 2, 1.4), dk(sn, .3)); } g.restore();
  g.save(); g.translate(hx, hy); g.rotate(.1 + Math.sin(o.t * 2.6) * .08 - rear * .2 + (o.mood === 4 ? .3 : 0)); g.scale(.85, .85);
  const op = o.mood === 3 ? .6 : o.mood === 2 ? .2 : Math.max(0, Math.sin(o.t * 1.3) - .93) * 6;
  g.save(); g.translate(0, 3); g.rotate(op); V(SP('M-6,0 L18,1 Q16,6 4,6 Q-5,5 -6,0Z'), dk(sn, .12), 6, 3, 12, 1.6); F(SP('M-4,1.4 L16,2 Q14,4 4,4.4Z'), snb); g.restore();
  if (op > .15) { F(SP(`M-4,3 L20,${3 - op * 2} L16,${4 + op * 14} L-4,5Z`), '#9a1a3a'); F(PL([14, 2.4, 16, 9, 18, 2]), '#fffdf4'); F(PL([4, 2.6, 6, 8, 8, 2.4]), '#fffdf4'); const tg = Math.sin(o.t * 12) * 2; L(SP(`M6,${5 + op * 4} L22,${6 + op * 6 + tg} M22,${6 + op * 6 + tg} l4,-2 M22,${6 + op * 6 + tg} l4,2`), '#e8384a', 1.4); }
  const head = SP('M-8,-2 Q-8,-10 2,-11 Q12,-11 20,-5 Q24,-1 21,2 Q12,4 2,4 Q-8,4 -8,-2Z'); V(head, sn, 6, -3, 14);
  g.save(); g.clip(head); for (const [x, y] of [[0, -8], [6, -9], [12, -7], [3, -5]]) L(SP(`M${x},${y} l3,0 l-1.5,2Z`), dk(sn, .35), 1); F(SP('M-8,1 Q8,3 22,0 L22,4 L-8,4Z'), snb); g.restore();
  F(E(19, -4, 1, .7), INK); V(SP('M2,-10 Q6,-14 11,-10 Q7,-11 3,-8Z'), dk(sn, .15), 6, -10, 4, 1.2);
  eyesX(o, sn, [[5, -6, 3.2, 1]], 'slit', '#f2d040');
  g.restore();
  if (o.mood === 3) for (let i = 0; i < 3; i++) { const r2 = 8 + i * 6 + (o.t * 30 % 6); g.save(); g.globalAlpha = .7 - i * .2; L(SP(`M${hx + 24 + Math.cos(-.6) * r2},${hy + Math.sin(-.6) * r2} A${r2},${r2} 0 0 1 ${hx + 24 + Math.cos(.6) * r2},${hy + Math.sin(.6) * r2}`), '#fff6d0', 2.4); g.restore(); }
  g.restore();
}
function spiritoD(o) {                                          // lo Spirito nella Bottiglia: genio muscoloso di fumo blu, braccia conserte, codino nero, orecchini d'oro
  const sk = '#5a9ae8', skd = dk(sk, .22), u = o.u, w = o.walking ? 1 : 0, hop = w ? -Math.abs(Math.sin(o.ph * .9)) * 5 : 0, grow = o.mood === 3 ? 1.07 : 1;
  g.save(); g.translate(0, hop);
  const bot = SP('M-15,0 Q-19,-10 -18,-22 Q-16,-32 -7,-34 L-6,-44 L6,-44 L7,-34 Q16,-32 18,-22 Q19,-10 15,0Z'); V(bot, '#2f8a4a', 0, -20, 20, 2.4);
  g.save(); g.clip(bot); F(SP('M-14,-18 L14,-18 L14,-6 L-14,-6Z'), '#e8d8a8'); L(SP('M-10,-14 L10,-14 M-8,-10 L6,-10'), '#8a6a3a', 1); F(E(-9, -24, 3, 10), 'rgba(255,255,255,.35)'); F(E(0, -2, 16, 4), 'rgba(10,40,20,.35)'); g.restore();
  V(SP('M-7,-44 L7,-44 L7,-47 L-7,-47Z'), '#3a6a4a', 0, -45, 7, 1.2);
  g.restore();
  V(SP('M22,0 L30,0 L31,-6 L21,-6Z'), '#a8804a', 26, -3, 5, 1.4);
  g.save(); g.translate(0, hop - 46); g.scale(grow, grow); g.rotate((w ? Math.sin(o.ph) * .05 : Math.sin(o.t * 1.4) * .03) + (u > 0 ? -.08 * u : .12 * -u));
  const sw = Math.sin(o.t * 3) * 5;
  const smoke = SP(`M-4,0 Q${-12 + sw},-12 ${-4 - sw},-22 Q${6 + sw * .5},-30 0,-38 Q-6,-42 -8,-48 L14,-48 Q16,-40 10,-34 Q${16 - sw},-24 ${6 + sw},-12 Q4,-4 4,0Z`);
  V(smoke, mix(sk, '#ffffff', .25), 2, -24, 24); for (const [x, y, r] of [[-6 + sw * .6, -14, 6], [8 - sw * .5, -26, 7], [-2, -36, 7]]) V(E(x, y, r, r * .8), mix(sk, '#ffffff', .3), x, y, r, 1.4);
  glowB(2, -64, 46, 'rgba(90,170,255,.22)');
  const tor = SP('M-24,-82 Q-30,-90 -18,-96 Q2,-102 20,-96 Q32,-90 26,-80 Q18,-66 10,-52 Q2,-46 -6,-52 Q-16,-64 -24,-82Z'); V(tor, sk, 0, -76, 32);
  g.save(); g.clip(tor); F(SP('M-16,-90 Q-6,-80 2,-86 Q10,-80 18,-90 Q12,-76 2,-78 Q-8,-76 -16,-90Z'), lt(sk, .2)); L(SP('M2,-84 L2,-56 M-6,-70 Q2,-68 10,-70 M-4,-62 Q2,-60 8,-62'), skd, 1.4); g.restore();
  V(SP('M-6,-54 L10,-54 L9,-48 L-5,-48Z'), '#c8302a', 2, -51, 8, 1.4);
  const crossed = u === 0 && o.mood !== 3 && o.mood !== 2;
  if (crossed) {
    for (const [sx, c] of [[-22, skd], [22, sk]]) { const sgn = sx < 0 ? 1 : -1; seg(sx, -88, sx + sgn * 2, -68, 8, c); }
    V(SP('M-22,-74 Q-2,-80 20,-72 L20,-64 Q-2,-70 -22,-66Z'), skd, 0, -70, 20, 2); V(SP('M-20,-68 Q0,-74 22,-68 L22,-60 Q0,-66 -20,-60Z'), sk, 0, -64, 20, 2);
    for (const [x, y] of [[-20, -64], [22, -64]]) V(E(x, y, 5.4, 5), sk, x, y, 5, 1.6);
    V(SP('M10,-70 L18,-70 L18,-62 L10,-62Z'), '#f2c14e', 14, -66, 4, 1.2);
  } else {
    const hb = arm(-22, -88, 15, 14, 8, 2.0 + (o.mood === 2 ? .3 : 0) + u * .6, -1.2, skd); V(E(hb[0], hb[1], 6, 6), skd, hb[0], hb[1], 6, 1.6);
  }
  g.save(); g.translate(4, -110); g.rotate(Math.sin(o.t * 2) * .04 + (o.mood === 3 ? -.1 : o.mood === 4 ? .22 : 0));
  const pt = Math.sin(o.t * 3) * 4; L(SP(`M-4,-14 Q-16,-18 ${-22 + pt},-6 Q${-26 + pt},6 ${-20 + pt * 1.3},14`), '#0e0e1a', 6); L(SP(`M-4,-14 Q-16,-18 ${-22 + pt},-6 Q${-26 + pt},6 ${-20 + pt * 1.3},14`), '#2a2a3a', 3.4);
  V(E(-3, -15, 4, 3.4), '#2a2a3a', -3, -15, 4, 1.4); V(E(-3, -12, 4.6, 1.6), '#f2c14e', -3, -12, 4, 1);
  for (const sx of [-1, 1]) { const ex = sx < 0 ? -11 : 13; V(SP(`M${ex},${-4} L${ex + sx * 8},${-10} L${ex},${2}Z`), sx < 0 ? skd : sk, ex + sx * 3, -4, 5, 1.4); g.save(); g.strokeStyle = '#f2c14e'; g.lineWidth = 1.6; g.beginPath(); g.arc(ex + sx * 1, 4, 2.6, 0, 7); g.stroke(); g.restore(); }
  const hd = SP('M-11,-4 Q-12,-17 1,-18 Q14,-17 14,-4 Q15,6 9,10 Q2,14 -5,10 Q-11,6 -11,-4Z'); V(hd, sk, 1, -4, 15); F(E(-3, -12, 6, 3), lt(sk, .25));
  eyesX(o, sk, [[-1, -4, 3.4, 1], [7.4, -4.4, 2.8, -1]], 'lidded', '#f2d040'); browsX(o, [[-1, -9.4, 7, 1], [7.4, -9.2, 5.6, -1]], '#0e0e1a', 3.2, 'thick');
  V(SP('M5,-2 Q9,-1 9,3 Q7,4 5,3Z'), skd, 7, 1, 3, 1.1);
  V(SP(`M-1,8 Q4,10 9,8 Q8,14 ${4 + Math.sin(o.t * 2)},22 Q1,14 -1,8Z`), '#0e0e1a', 4, 14, 6, 1.2);
  mouthX(o, 4, 6, 8, 'smirk');
  g.restore();
  if (!crossed) { const h = arm(22, -88, 15, 14, 8.4, .2 - 1.7 * u, -.5 - u * .3, sk); const fs = 6.4 + (u < 0 ? -u * 4 : 0); V(E(h[0], h[1], fs, fs * .92), sk, h[0], h[1], fs, 1.8); for (const y of [-2, 1.4]) L(SP(`M${h[0] - fs * .5},${h[1] + y} l${fs},0`), skd, 1); V(SP(`M${h[0] - 9},${h[1] - 4} L${h[0] - 5},${h[1] - 4} L${h[0] - 5},${h[1] + 4} L${h[0] - 9},${h[1] + 4}Z`), '#f2c14e', h[0] - 7, h[1], 3, 1); if (u < 0) glowB(h[0], h[1], 18, 'rgba(160,220,255,.6)'); }
  g.restore();
}
function morganaD(o) {                                          // Fata Morgana: fluttua, veste di stelle che finisce in scie, maniche a campana, capelli al vento, luna sulla fronte
  const dr = '#1e2466', dr2 = '#343c9a', sl = 'rgba(150,120,255,.55)', sk = '#ece0f4', hair = '#1a1238', u = o.u, cast = o.mood === 2 || o.mood === 3;
  const fl = -8 + Math.sin(o.t * 2) * 3, wind = Math.sin(o.t * 1.6) * 4, sw = Math.sin(o.t * 2.2) * 3 + (o.walking ? Math.sin(o.ph) * 2 : 0);
  F(E(0, 0, 14, 3), 'rgba(160,120,255,.25)');
  g.save(); g.translate(0, fl); g.rotate((o.walking ? .06 : 0) + (u > 0 ? -.06 * u : .1 * -u));
  const hp = SP(`M-4,-92 Q-22,-82 ${-28 + wind},-56 Q${-34 + wind * 1.4},-36 ${-26 + wind * 1.6},-22 Q${-22 + wind},-34 -16,-44 Q${-20 + wind * .6},-30 ${-14 + wind},-20 Q-8,-44 -4,-66Z`);
  V(hp, hair, -14, -56, 26); g.save(); g.clip(hp); for (let i = 0; i < 4; i++) L(SP(`M${-6 - i * 3},-86 Q${-18 - i * 3 + wind},-56 ${-20 - i * 2 + wind * 1.4},-26`), lt(hair, .25), 1); g.restore();
  const robe = SP(`M-7,-66 Q-14,-36 ${-18 + sw},-14 L${-22 + sw * 1.4},-4 L${-12 + sw},-12 L${-8 + sw},0 L${-1 + sw},-10 L${6 + sw},2 L${10 + sw},-10 L${18 + sw},-2 L${16 + sw},-16 Q14,-38 7,-66Z`);
  V(robe, dr, 0, -36, 34); g.save(); g.clip(robe); const gr = g.createLinearGradient(0, -66, 0, 2); gr.addColorStop(0, 'rgba(120,90,255,0)'); gr.addColorStop(1, 'rgba(170,130,255,.55)'); g.fillStyle = gr; g.fillRect(-30, -70, 60, 74);
  for (const [x, y, r] of [[-6, -52, 1.4], [5, -44, 1.8], [-9, -30, 1.6], [7, -24, 1.4], [-1, -16, 2], [11, -34, 1.2], [-13, -12, 1.4], [3, -6, 1.2]]) { const k = .55 + .45 * Math.sin(o.t * 4 + x * 2); g.save(); g.globalAlpha = k; F(SP(`M${x},${y - r * 2.2} L${x + r * .5},${y - r * .5} L${x + r * 2.2},${y} L${x + r * .5},${y + r * .5} L${x},${y + r * 2.2} L${x - r * .5},${y + r * .5} L${x - r * 2.2},${y} L${x - r * .5},${y - r * .5}Z`), '#fff4c8', '#ffe9a0'); g.restore(); } g.restore();
  for (let i = 0; i < 3; i++) { const k = (o.t * .7 + i / 3) % 1; g.save(); g.globalAlpha = 1 - k; F(E(-14 + i * 14 + sw, 2 + k * -10, 1.4, 1.4), '#e0d0ff', '#c8a8ff'); g.restore(); }
  const sleeve = (sx, sy, a, col, front) => { g.save(); g.translate(sx, sy); g.rotate(a); seg(0, 0, 0, 12, 3.4, col); const sl2 = SP(`M-2,8 Q-10,22 ${-12 + (front ? 0 : 2)},${30 + Math.sin(o.t * 3 + sx) * 2} Q-2,26 4,24 Q4,16 3,8Z`); V(sl2, front ? dr2 : dk(dr2, .25), -3, 18, 12, 1.6); g.save(); g.clip(sl2); F(SP('M-14,24 Q-4,20 6,22 L6,34 L-14,34Z'), sl); g.restore(); g.restore(); };
  sleeve(-6, -64, .3 + (cast ? -1.4 : 0) + Math.sin(o.t * 1.4) * .05, dk(dr, .2), 0);
  V(SP('M-7,-68 Q0,-72 7,-68 L8,-50 Q0,-47 -8,-50Z'), dr2, 0, -60, 12); L(SP('M-7,-68 Q0,-60 7,-68'), '#c8c8e8', 1.6); F(SP('M-8,-52 L8,-52 L8,-49 L-8,-49Z'), '#c8c8e8'); V(E(0, -50.5, 2, 2), '#c8a8ff', 0, -50, 2, .8);
  F(SP('M-3,-72 L3,-72 L3,-68 L-3,-68Z'), sk);
  g.save(); g.translate(1, -80); g.rotate(Math.sin(o.t * 1.5) * .05 + (o.mood === 3 ? -.08 : o.mood === 4 ? .22 : 0));
  const face = SP('M-7,-6 Q-7,-14 1,-14 Q9,-14 9,-5 Q9,3 5,8 Q2,11 0,11 Q-3,10 -5,5 Q-7,1 -7,-6Z'); V(face, sk, 1, -2, 11);
  V(SP(`M-8,8 Q-11,-10 -2,-15 Q8,-17 10,-8 Q4,-12 -2,-10 Q-5,-4 -4,8 Q${-6 + wind * .3},14 -8,8Z`), hair, -2, -4, 12);
  V(SP('M-7,-11 Q1,-15 9,-11 L9,-9.4 Q1,-13 -7,-9.4Z'), '#c8c8e8', 1, -11, 8, 1);
  V(SP('M-.6,-17 A4,4 0 1 1 5,-14 A3,3 0 1 0 -.6,-17Z'), '#f8f0c0', 2, -15, 4, 1); glowB(2, -15, 9, 'rgba(255,250,190,.55)');
  F(E(0, -4.6, 3.6, 1.4), 'rgba(110,60,200,.35)'); F(E(6.4, -4.8, 2.8, 1.2), 'rgba(110,60,200,.35)');
  eyesX(o, sk, [[0, -3, 2.8, 1], [6.4, -3.2, 2.2, -1]], 'lashes', '#8a3ae8'); browsX(o, [[0, -7.6, 5.4, 1], [6.4, -7.4, 4.2, -1]], hair, 1.3, 'arch');
  V(SP('M6,-2 Q8.6,2.4 7.4,3.6 Q6.4,3.4 6,2.6Z'), dk(sk, .05), 7, 1, 2, .9);
  mouthX(o, 3.6, 6.4, 5.4, 'pout', { lips: '#6a2a8a' });
  g.restore();
  const fa = cast ? -1.1 - u * .4 : -.15 + Math.sin(o.t * 1.6) * .1;
  sleeve(6, -64, fa - Math.PI / 2 + .2, dr, 1);
  const hx = 6 + Math.cos(fa + .2) * 15, hy = -64 + Math.sin(fa + .2) * 15, orb = cast ? 6 + (u > 0 ? u * 3 : 2) : 3.2;
  glowB(hx + 4, hy - 4, orb * 3.4, 'rgba(180,110,255,.75)'); V(E(hx + 4, hy - 4, orb, orb), '#d8b0ff', hx + 4, hy - 4, orb, 1); F(E(hx + 2.6, hy - 5.6, orb * .3, orb * .3), '#fff');
  for (let i = 0; i < 5; i++) { const a = o.t * 3 + i * 1.26, r = orb * 2.2; F(E(hx + 4 + Math.cos(a) * r, hy - 4 + Math.sin(a) * r * .6, 1.1, 1.1), '#f4e8ff'); }
  g.restore();
}
Object.assign(DRAW, { babajaga: babajagaD, bestia: bestiaD, spirito: spiritoD, morgana: morganaD });
// ---------- corpi rifatti, lotto A: sagome diverse per ogni cattivo ----------
function taper(x1, y1, x2, y2, w1, w2, col, ow = 1.8) {            // arto che si assottiglia: niente più tubi tutti uguali
  const a = Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2, c = Math.cos(a), s = Math.sin(a), p = new Path2D();
  p.moveTo(x1 + c * w1, y1 + s * w1); p.lineTo(x2 + c * w2, y2 + s * w2); p.arc(x2, y2, w2, a, a + Math.PI, true); p.lineTo(x1 - c * w1, y1 - s * w1); p.arc(x1, y1, w1, a + Math.PI, a, true); p.closePath();
  V(p, col, (x1 + x2) / 2 - c * w1 * .5, (y1 + y2) / 2 - s * w1 * .5, Math.max(w1, w2) * 2.2, ow); return p;
}
function limb(sx, sy, a, l1, b, l2, w1, w2, w3, col) { const ex = sx + Math.cos(a) * l1, ey = sy + Math.sin(a) * l1, hx = ex + Math.cos(a + b) * l2, hy = ey + Math.sin(a + b) * l2; taper(sx, sy, ex, ey, w1, w2, col); taper(ex, ey, hx, hy, w2, w3, col); return [hx, hy, a + b]; }
function legB(hx, hy, l1, l2, w1, w2, w3, o, off, col, amp = .6, lift = 1) { const p = o.ph + off, a = o.walking ? Math.sin(p) * amp : 0, bend = o.walking ? Math.max(0, Math.cos(p)) * .9 * lift : .05;
  const kx = hx + Math.sin(a) * l1, ky = hy + Math.cos(a) * l1, fx = kx + Math.sin(a - bend) * l2, fy = ky + Math.cos(a - bend) * l2; taper(hx, hy, kx, ky, w1, w2, col); taper(kx, ky, fx, fy, w2, w3, col); return [fx, fy, a - bend]; }
function goblinB(o, v = 0) {                                    // Goblin: piccolo e gobbo, testa enorme con orecchie a vela, pancetta, piedi nudi lunghi
  const SKn = skn(o), PP = skPal(o, { sk: v ? '#7ab84a' : '#8cc94f', cl: v ? '#6a5a3a' : '#7c4a2a', sc: v ? '#3f7fd0' : '#d8443a' }), sk = PP.sk, skd = dk(sk, .26), cl = PP.cl, sc = PP.sc, u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 2.6), sw = Math.sin(o.ph);
  const tall = v ? 1.12 : 1, foot = (f, col) => { V(SP(`M${f[0] - 3},${f[1] - 2} Q${f[0] + 4},${f[1] - 4} ${f[0] + 10},${f[1] - 1} Q${f[0] + 12},${f[1] + 1} ${f[0] + 8},${f[1] + 1} L${f[0] - 3},${f[1] + 1}Z`), col, f[0] + 3, f[1], 7, 1.6); for (const t of [6, 9]) F(E(f[0] + t, f[1] - .4, 1.2, 1), '#e8f0c8'); };
  g.save(); g.translate(0, b); const hb = limb(-5, -34 * tall, 1.9 + sw * .8 * w + u * .5, 9, -.7, 9, 3.6, 2.6, 2.2, skd); V(E(hb[0], hb[1], 3.2, 3.2), skd, hb[0], hb[1], 3, 1.4); g.restore();
  foot(legB(-3, -18 * tall, 9 * tall, 9 * tall, 3.4, 2.6, 2.2, o, Math.PI, skd, .8), skd); foot(legB(4, -18 * tall, 9 * tall, 9 * tall, 3.6, 2.8, 2.4, o, 0, sk, .8), sk);
  g.save(); g.translate(0, b); g.rotate(.14 + w * .12 + (u > 0 ? -.1 * u : .16 * -u));
  const tor = SP(`M-7,${-36 * tall} Q4,${-40 * tall} 9,${-32 * tall} Q14,${-22 * tall} 10,-16 Q2,-12 -6,-16 Q-12,${-24 * tall} -7,${-36 * tall}Z`); V(tor, sk, 2, -26 * tall, 14);
  g.save(); g.clip(tor); F(E(6, -22 * tall, 7, 7), lt(sk, .25)); g.restore();
  V(SP(`M-9,-20 L11,-20 L10,-12 L6,-15 L2,-10 L-2,-14 L-6,-10 L-9,-14Z`), cl, 1, -15, 10, 1.6);
  if (SKn && SKn.body) SKn.body(o, tall);
  if (v) { V(SP(`M-10,${-34 * tall} Q-18,${-26 * tall} -14,-18 L-8,-20 Q-10,${-26 * tall} -6,${-32 * tall}Z`), '#8a6a3a', -11, -26, 8, 1.6); for (const y of [-26, -21]) V(E(-12, y, 2, 2), '#b8b4c4', -12, y, 2, 1); }
  else { const fl = Math.sin(o.t * 6 + o.ph) * 3; V(SP(`M-6,${-35 * tall} Q-16,${-36 * tall + fl} -24,${-29 * tall + fl} Q-15,${-30 * tall + fl * .6} -6,${-31 * tall}Z`), sc, -14, -32, 9, 1.6); }
  V(SP(`M-8,${-36 * tall} Q2,${-41 * tall} 10,${-34 * tall} L9,${-31 * tall} Q2,${-36 * tall} -7,${-32 * tall}Z`), sc, 1, -35 * tall, 9, 1.6);
  g.save(); g.translate(6, -50 * tall); g.rotate(Math.sin(o.t * 2.3) * .06 - sw * .06 * w + (o.mood === 3 ? -.14 : o.mood === 4 ? .22 : 0));
  g.save(); g.translate(-12, -4); g.rotate(-.15 + Math.sin(o.t * 3.1) * .12 - (o.mood === 4 ? .5 : 0)); V(SP('M4,2 Q-14,-10 -30,-16 Q-20,-2 2,8Z'), sk, -10, -3, 14); F(SP('M0,1 Q-12,-7 -24,-12 Q-14,-3 0,5Z'), 'rgba(240,120,110,.45)'); g.restore();
  const head = SP('M-14,0 Q-16,-14 -2,-17 Q14,-18 18,-6 Q20,6 12,12 Q2,16 -8,12 Q-14,8 -14,0Z'); V(head, sk, 2, -2, 19);
  g.save(); g.translate(14, -6); g.rotate(.4 + Math.sin(o.t * 3.1 + 1) * .1); V(SP('M-2,2 Q8,-12 20,-18 Q12,-2 0,8Z'), sk, 7, -4, 10, 1.6); g.restore();
  if (v) { if (!(SKn && SKn.noCap)) V(SP('M-15,-4 Q-14,-20 2,-20 Q16,-19 19,-8 Q4,-13 -15,-4Z'), '#8a5a34', 2, -12, 16); if (!(SKn && SKn.noCap)) V(SP('M-6,-17 Q-18,-30 -22,-22 Q-14,-20 -7,-14Z'), '#e0483a', -13, -21, 8, 1.6); }
  else if (!(SKn && SKn.noHair)) for (const [x, a] of [[-6, -1.9], [-1, -1.6], [4, -1.3]]) L(SP(`M${x},-16 l${Math.cos(a) * 6},${Math.sin(a) * 6}`), '#33261f', 2);
  eyesX(o, sk, [[1, -4, 5.4, 1], [12, -4.6, 4, -1]], v ? 'lidded' : 'wide', '#ffcf2a'); browsX(o, [[1, -11.5, 10, 1], [12, -11, 7.6, -1]], '#2a3a1a', 2.4, 'thick');
  V(SP('M8,-1 Q20,-6 25,2 Q22,7 12,5Z'), lt(sk, .1), 16, 1, 9, 1.8); F(E(21, 2, 1.3, 1), dk(sk, .5)); V(E(14, -3, 1.6, 1.6), dk(sk, .12), 14, -3, 1.6, .8);
  F(E(-7, 5, 3.6, 2.2), 'rgba(240,110,80,.35)'); mouthX(o, 6, 8, 14, v ? 'smirk' : 'grin');
  if (SKn && SKn.head) SKn.head(o);
  g.restore();
  if (v) { const dr = o.atk < 0 ? 0 : o.atk < .5 ? o.atk / .5 : 0, h = limb(5, -34 * tall, -.25, 9, .1, 9, 3.4, 2.6, 2.2, sk), px = h[0] - 6 - dr * 14, py = h[1] - 7;
    g.save(); g.translate(h[0], h[1]); seg(0, 3, 0, 12, 3, '#7a4a2a'); seg(0, 3, -5, -11, 2.6, '#7a4a2a'); seg(0, 3, 6, -11, 2.6, '#7a4a2a'); g.restore();
    L(SP(`M${h[0] - 5},${h[1] - 11} L${px},${py} L${h[0] + 6},${h[1] - 11}`), '#c08a5a', 1.6); if (dr > 0) V(E(px, py, 2.6, 2.6), '#b8b4c4', px, py, 3, 1.2); V(E(px - 2, py + 1, 3.2, 3.2), sk, px, py, 3, 1.2); }
  else { const h = limb(5, -34, 1.0 - 1.9 * u, 9, -.45, 9, 3.6, 2.8, 2.3, sk); atHand(h, -.8, SKn && SKn.hand ? () => SKn.hand(o) : () => { F(SP('M-4.5,-3 L4.5,-3 L4.5,-.5 L-4.5,-.5Z'), '#6a4a22'); V(SP('M-2.6,-3 Q-5,-15 1,-26 Q6,-14 2.6,-3Z'), '#e3e9f4', 0, -13, 12, 2); V(E(0, 1.5, 3, 3.4), '#5a3a20', 0, 1, 3, 1.6); }); V(E(h[0], h[1], 3.2, 3.2), sk, h[0], h[1], 3, 1.2); }
  g.restore();
}
function lupoB(o) {                                             // il Lupo: alto e allampanato, spalle curve, braccia lunghissime con artigli, coda folta, cuffietta della nonna
  const SKn = skn(o), PP = skPal(o, { fur: '#7d7a8a', bel: '#cfc6ba' }), fur = PP.fur, fd = dk(fur, .28), bel = PP.bel, u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 3.4), sw = Math.sin(o.ph);
  g.save(); g.translate(-8, -46 + b); g.rotate(-.7 + (w ? Math.sin(o.ph - .7) * .4 : Math.sin(o.t * 3) * .25));
  const tl = SP('M0,-5 Q-14,-16 -32,-12 Q-42,-6 -36,2 Q-28,6 -16,4 Q-6,4 0,4Z'); V(tl, fur, -18, -4, 18); g.save(); g.clip(tl); F(E(-34, -4, 8, 6), bel); L(SP('M-8,-2 L-30,-6 M-10,1 L-28,0'), fd, 1); g.restore(); g.restore();
  const claws = h => { for (const a of [-.5, 0, .5]) { g.save(); g.translate(h[0], h[1]); g.rotate(h[2] + a); const c = PL([2, -1.8, 10, 0, 2, 1.8]); F(c, '#fffdf4'); L(c, INK, .8); g.restore(); } V(E(h[0], h[1], 4.6, 4.2), h.col, h[0], h[1], 4.6, 1.6); };
  g.save(); g.translate(0, b); const hb = limb(-6, -80, 1.5 + sw * .6 * w + u * .5, 18, -.5, 17, 5.4, 3.6, 3, fd); hb.col = fd; claws(hb); g.restore();
  const paw = (f, c) => V(SP(`M${f[0] - 3},${f[1] - 3} Q${f[0] + 6},${f[1] - 5} ${f[0] + 10},${f[1]} L${f[0] - 3},${f[1]}Z`), c, f[0] + 3, f[1] - 1, 7, 1.6);
  for (const [x, off, c] of [[-4, Math.PI, fd], [5, 0, fur]]) { const p2 = o.ph + off, a = w ? Math.sin(p2) * .6 : 0, kx = x + 8 + Math.sin(a) * 12, ky = -24, hx2 = kx - 9 + Math.sin(a) * 8, hy2 = -10, fx = hx2 + 3, fy = -(w ? Math.max(0, Math.cos(p2)) * 5 : 0);
    taper(x, -42, kx, ky, 7, 4.6, c); taper(kx, ky, hx2, hy2, 4.6, 3, c); taper(hx2, hy2, fx, fy, 3, 2.6, c); paw([fx, fy], c); }
  g.save(); g.translate(0, b); g.rotate(.22 + w * .14 + (u > 0 ? -.1 * u : .16 * -u));
  const tor = SP('M-14,-84 Q4,-94 18,-80 Q20,-66 12,-54 Q6,-44 2,-40 Q-6,-38 -8,-44 Q-12,-58 -16,-70 Q-18,-80 -14,-84Z'); V(tor, fur, 2, -64, 26);
  g.save(); g.clip(tor); F(SP('M4,-84 Q18,-72 12,-50 Q6,-40 0,-44 Q8,-60 4,-84Z'), bel); for (let i = 0; i < 4; i++) L(SP(`M${6 + i * 2},${-78 + i * 8} l3,2 l-3,2`), dk(bel, .25), 1); g.restore();
  for (const [x, y] of [[-14, -82], [-16, -76], [-10, -86]]) L(SP(`M${x},${y} l-4,-3`), fur, 3);
  if (SKn && SKn.body) SKn.body(o);
  g.save(); g.translate(16, -90); g.rotate(.1 + Math.sin(o.t * 2.2) * .05 + (o.mood === 3 ? -.15 : o.mood === 4 ? .22 : 0) + (w ? sw * .04 : 0));
  V(PL([-8, -6, -7, -22, 0, -10]), dk(fur, .2), -5, -12, 8, 2);
  V(SP('M-10,2 Q-12,-10 0,-12 Q10,-12 12,-4 Q12,6 4,9 Q-6,10 -10,2Z'), fur, 0, -2, 12);
  const open = o.mood === 3 ? .55 : o.mood === 2 ? .16 : o.mood === 4 ? .25 : .05;
  g.save(); g.translate(8, 5); g.rotate(open); V(SP('M0,0 L22,1 Q19,6 8,6 Q0,5 0,0Z'), dk(fur, .12), 10, 3, 11, 2); for (const x of [6, 11, 16]) F(PL([x, .5, x + 1.6, -3.4, x + 3.2, .5]), '#fffdf4'); g.restore();
  if (open > .1) F(SP(`M8,5 L30,4 L${29 - open * 10},${6 + open * 16} L8,6Z`), '#5a1220');
  V(SP('M5,-7 Q22,-8 31,-2 Q33,3 30,5 L8,6Z'), fur, 18, -1, 13);
  for (const x of [12, 17, 22]) F(PL([x, 5, x + 1.6, 9.4, x + 3.2, 5]), '#fffdf4');
  V(E(31, -.6, 3.2, 2.6), '#1c1a24', 31, 0, 3, 1.2);
  eyesX(o, fur, [[3, -4, 3.4, 1], [10, -4.6, 2.6, -1]], 'almond', '#ffc42a'); browsX(o, [[3, -9, 7, 1], [10, -8.8, 5.4, -1]], '#3a3644', 2.4, 'thick');
  if (!(SKn && SKn.noCap)) {
  const cap = SP('M-13,0 Q-17,-16 -3,-19 Q10,-19 13,-10 Q2,-13 -6,-7 Q-10,0 -13,0Z'); V(cap, '#f4eef6', -2, -10, 14, 2);
  for (let i = 0; i < 7; i++) F(E(-12 + i * 3.8, 0 - i * 1.5 + (i > 3 ? (i - 3) * 1.6 : 0), 1.6, 1.6), '#e2d8ea');
  V(PL([0, -14, 7, -30, 10, -12]), fur, 6, -19, 8, 2); F(PL([3, -15, 7, -25, 8.4, -14]), '#d8a0b0');
  V(E(-14, -1, 3.4, 2.8), '#ff8ab0', -14, -1, 3, 1.4);
  } else V(PL([0, -14, 7, -30, 10, -12]), fur, 6, -19, 8, 2);
  if (SKn && SKn.head) SKn.head(o);
  g.restore();
  const h = limb(12, -80, .5 - 1.9 * u, 18, -.45 - u * .3, 17, 5.6, 3.8, 3.2, fur); h.col = fur; claws(h); if (SKn && SKn.hand) SKn.hand(o, h);
  g.restore();
}
function zombieB(o) {                                           // lo Zombie: storto, una spalla più bassa, braccia magre, una scarpa sola, trascina la gamba
  const sk = '#97ae84', skd = dk(sk, .28), sh = '#6a5a82', pa = '#3e3e52', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 2), drag = Math.sin(o.ph);
  const reach = -.1 - u * .8 + Math.sin(o.t * 2) * .06;
  g.save(); g.translate(0, b); g.rotate(.12); const hb = limb(-4, -66, reach + .12, 13, .14, 12, 3.4, 2.6, 2.2, skd); for (const a of [-.4, 0, .4]) { g.save(); g.translate(hb[0], hb[1]); g.rotate(hb[2] + a); taper(0, 0, 6, 0, 1.4, 1, skd, 1.2); g.restore(); } g.restore();
  const f1 = legB(-5, -38, 18, 18, 5, 3.6, 3, o, Math.PI, dk(pa, .25), .25, .3); V(E(f1[0] + 3, f1[1], 5.6, 2.4), '#9a8a6a', f1[0], f1[1], 5, 1.4); for (const t of [1, 4, 7]) F(E(f1[0] + t, f1[1] - .4, 1, .8), '#7a9a6a');
  const f2 = legB(5, -38, 18, 18, 5.4, 4, 3.4, o, 0, pa, .55); V(E(f2[0] + 3, f2[1], 6, 3), '#2a2a30', f2[0], f2[1], 6, 1.4);
  L(SP(`M-7,-30 l3,2 l2,-1`), '#2a2a3a', 1); F(SP('M2,-26 L6,-26 L5,-20 L2,-22Z'), sk);
  g.save(); g.translate(0, b); g.rotate(.16 + w * .06 + drag * .05 * w + (u > 0 ? -.06 * u : .12 * -u));
  V(SP('M-9,-42 L11,-40 L10,-33 L-10,-35Z'), pa, 0, -38, 12, 1.8);
  const shirt = SP('M-11,-70 Q-2,-74 13,-66 Q15,-52 12,-40 L8,-36 L6,-41 L2,-35 L-1,-41 L-5,-35 L-8,-40 L-11,-38 Q-14,-54 -11,-70Z'); V(shirt, sh, 1, -54, 20);
  const hole = SP('M2,-60 Q9,-62 10,-53 Q6,-47 1,-50 Q-1,-56 2,-60Z'); F(hole, sk); g.save(); g.clip(hole); for (const y of [-58, -55, -52]) L(SP(`M1,${y} Q5,${y - 1} 10,${y}`), lt(sk, .3), 1.2); g.restore(); L(hole, dk(sh, .5), 1.2);
  L(SP('M-8,-66 L-6,-58 M-9,-63 L-5,-63 M-9,-60 L-5,-61'), '#2a2030', 1.1); V(SP('M-11,-70 L-15,-64 L-11,-60Z'), dk(sh, .2), -12, -64, 3, 1);
  g.save(); g.translate(5, -80); g.rotate(.34 + Math.sin(o.t * 1.3) * .12 + (o.mood === 3 ? -.2 : o.mood === 4 ? .25 : 0) + (w ? drag * .06 : 0));
  const hd = SP('M-8,-8 Q-6,-16 3,-15 Q12,-14 12,-4 Q13,4 10,8 Q4,14 -2,11 Q-9,8 -9,0Z'); V(hd, sk, 2, -2, 13);
  g.save(); g.clip(hd); F(SP('M-9,-16 L13,-16 L13,-12 Q4,-10 -1,-13 Q-6,-10 -9,-12Z'), '#5a5068'); g.restore();
  for (const [x, a] of [[-5, -.8], [-1, -.3], [4, .2], [8, .5]]) L(SP(`M${x},-14 q${a * 4},-6 ${a * 8},-5`), '#3a3040', 1.4);
  L(SP('M-5,-8 L7,-10'), '#5a3a4a', 1.1); for (const x of [-3, 0, 3, 6]) L(SP(`M${x},-11 l.6,3`), '#5a3a4a', 1);
  F(E(2, 0, 4.4, 2.2), 'rgba(70,50,90,.3)');
  eyesX(o, sk, [[2, -3.6, 4.2, 1], [9.6, -2.2, 2.3, -1]], 'lidded', '#cdd88a'); browsX(o, [[2, -9, 6.4, 1], [9.6, -7, 4, -1]], '#3a3040', 1.4, 'thick');
  V(E(-9, 0, 2.6, 3.4), skd, -9, 0, 3, 1.2);
  if (o.mood <= 1) { const m = SP(`M3,5 Q6,${3 + Math.sin(o.t * 3) * .6} 9,5 Q9.4,${11 + Math.sin(o.t * 3)} 6,11 Q3,11 3,5Z`); L(m, INK, 2); F(m, '#3a1020'); F(PL([5, 5, 6.4, 5, 5.8, 7]), '#e8e0b0'); F(PL([7, 11, 8, 11, 7.6, 9]), '#e8e0b0'); }
  else mouthX(o, 6, 6, 8, 'gap');
  g.restore();
  const h = limb(9, -64, reach, 13, .08, 12, 3.6, 2.8, 2.4, sk);
  for (const a of [-.4, 0, .4]) { g.save(); g.translate(h[0], h[1]); g.rotate(h[2] + a); taper(0, 0, 7, 0, 1.6, 1.1, sk, 1.2); g.restore(); } V(E(h[0], h[1], 3.6, 3.4), sk, h[0], h[1], 3.6, 1.4);
  g.restore();
}
function trollB(o) {                                            // il Troll del Ponte: macigno gobbo, testa piccola infossata, braccia da gorilla che toccano terra, gambe corte
  const sk = '#8c9aa2', skd = dk(sk, .28), moss = '#5f8a46', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 4), sw = Math.sin(o.ph);
  const fist = (h, c) => { V(E(h[0], h[1], 9, 8), c, h[0], h[1], 9, 2); for (const y of [-3, 1, 4]) L(SP(`M${h[0] + 2},${h[1] + y} l5,0`), dk(c, .35), 1.2); };
  g.save(); g.translate(0, b); const hb = limb(-20, -76, 1.75 + sw * .35 * w + u * .3, 22, -.2, 24, 11, 8, 9, skd); fist(hb, skd); g.restore();
  for (const [x, off, c] of [[-10, Math.PI, skd], [12, 0, sk]]) { const f = legB(x, -30, 13, 13, 11, 8, 7, o, off, c, .4); V(SP(`M${f[0] - 8},${f[1] - 4} Q${f[0] + 6},${f[1] - 7} ${f[0] + 12},${f[1]} L${f[0] - 8},${f[1]}Z`), c, f[0] + 2, f[1] - 2, 10, 1.8); }
  g.save(); g.translate(0, b); g.rotate(.18 + w * .06 + sw * .03 * w + (u > 0 ? -.08 * u : .12 * -u));
  const body = SP('M-34,-62 Q-30,-96 -4,-104 Q24,-108 32,-88 Q38,-68 30,-50 Q20,-30 -2,-28 Q-26,-30 -32,-44 Q-36,-52 -34,-62Z'); V(body, sk, -2, -68, 42);
  g.save(); g.clip(body); L(SP('M-14,-94 L-8,-78 L-16,-64 M12,-62 L18,-50 L14,-40 M22,-92 L14,-82 M-26,-56 L-18,-50'), dk(sk, .45), 1.8);
  for (const [x, y, r] of [[-12, -102, 16], [-28, -72, 8], [14, -100, 10], [26, -84, 6]]) { F(E(x, y, r, r * .6), moss); F(E(x - r * .3, y - r * .2, r * .4, r * .22), lt(moss, .3)); }
  F(SP('M-6,-46 Q8,-40 26,-50 Q22,-34 0,-32 Q-14,-34 -6,-46Z'), lt(sk, .14)); g.restore();
  for (const [x, y] of [[-20, -104], [-12, -106], [10, -106], [16, -104]]) L(SP(`M${x},${y + 3} l-1,-6 M${x},${y + 3} l2,-5`), moss, 1.6);
  V(E(-14, -108, 3, 2), '#e85a5a', -14, -108, 3, 1.2); F(E(-14, -109, 1, .8), '#fff');
  V(SP('M-26,-36 L24,-36 L20,-22 L8,-28 L-2,-20 L-12,-28 L-22,-22Z'), '#6a4a2a', 0, -29, 22);
  g.save(); g.translate(30, -90); g.scale(1.15, 1.15); g.rotate(Math.sin(o.t * 1.6) * .05 - sw * .04 * w + (o.mood === 3 ? -.12 : o.mood === 4 ? .2 : 0));
  const hd = SP('M-10,-4 Q-10,-12 0,-12 Q10,-12 12,-4 Q14,6 8,10 Q-2,12 -8,8 Q-12,2 -10,-4Z'); V(hd, sk, 1, -1, 13);
  V(SP('M-10,-8 Q0,-14 12,-6 L12,-3 Q0,-9 -10,-4Z'), dk(sk, .2), 1, -7, 11, 1.6);
  eyesX(o, sk, [[0, -4, 2.6, 1], [7, -4.4, 2.2, -1]], 'beady', '#ff9a2a'); browsX(o, [[0, -8, 7, 1], [7, -8, 5.4, -1]], dk(sk, .5), 3.4, 'thick');
  V(SP('M6,-4 Q18,-4 20,6 Q18,12 10,10 Q6,6 6,-4Z'), lt(sk, .06), 13, 3, 9, 2); V(E(16, 0, 1.6, 1.6), dk(sk, .2), 16, 0, 2, 1);
  mouthX(o, 3, 7, 12, 'frown');
  for (const x of [-2, 7]) V(SP(`M${x - 2},9 L${x - .4},1 L${x + 2},9Z`), '#efe6cc', x, 5, 4, 1.3);
  g.restore();
  const h = limb(14, -66, .9 - 1.9 * u, 20, -.3, 22, 11, 8, 9, sk);
  atHand(h, -1.0, () => { const pl = SP('M-7,8 L-7,-58 L-3,-62 L-1,-57 L3,-63 L7,-58 L7,8Z'); V(pl, '#7a5a3a', 0, -26, 30);
    L(SP('M-3,4 L-3,-52 M2,2 Q3,-20 1,-50'), dk('#7a5a3a', .4), 1); for (const y of [-12, -40]) { F(SP(`M-7.6,${y} L7.6,${y} L7.6,${y + 5} L-7.6,${y + 5}Z`), '#5a5e6a'); F(E(-4, y + 2.5, 1.3, 1.3), '#b8bcc8'); F(E(4, y + 2.5, 1.3, 1.3), '#b8bcc8'); } F(E(-5, -30, 4, 2.4), moss); });
  fist(h, sk);
  g.restore();
}
function diavB(o) {                                             // Diavoletto: piccolo e panciuto, testa grossa, gambette da capra con gli zoccoli, svolazza
  const sk = '#d8443a', skd = dk(sk, .3), u = o.u, w = o.walking ? 1 : 0, hov = -6 + Math.sin(o.t * 4) * 3, sw = Math.sin(o.ph), th = o.atk >= 0 ? Math.max(0, Math.sin(o.atk * Math.PI * 4 - .6)) : 0, wingA = Math.sin(o.t * 16) * .5;
  g.save(); g.translate(0, hov);
  const tl = SP(`M-8,-22 Q-22,-14 -24,${-28 + Math.sin(o.t * 4) * 4} Q-26,-40 -18,-42`); L(tl, dk(sk, .7), 4.4); L(tl, sk, 2.4); g.save(); g.translate(-18, -42); g.rotate(-.6 + Math.sin(o.t * 4) * .2); V(SP('M-5,2 Q0,-9 5,2 Q0,0 -5,2Z'), sk, 0, -1, 5, 1.6); g.restore();
  const wing = (a, col) => { g.save(); g.translate(-4, -34); g.rotate(a); V(SP('M0,0 Q-6,-18 -22,-20 Q-16,-14 -20,-8 Q-13,-9 -14,-2 Q-7,-4 0,4Z'), col, -10, -8, 12, 1.8); L(SP('M0,0 L-20,-18 M0,0 L-18,-8'), dk(col, .3), 1); g.restore(); };
  wing(-.2 + wingA, '#7a2234');
  for (const [x, off, c] of [[-3, Math.PI, skd], [4, 0, sk]]) { const p2 = o.ph * 1.4 + off, a = Math.sin(p2) * (w ? .6 : .25), kx = x + 4 + Math.sin(a) * 5, ky = -12, fx = kx - 3 + Math.sin(a) * 4, fy = -2; taper(x, -20, kx, ky, 3.4, 2.2, c); taper(kx, ky, fx, fy, 2.2, 1.6, c); V(SP(`M${fx - 2.4},${fy - 1} L${fx + 2.6},${fy - 1} L${fx + 2},${fy + 2.4} L${fx},${fy + 1.4} L${fx - 2},${fy + 2.4}Z`), '#2a1a1a', fx, fy, 2.4, 1); }
  g.save(); g.rotate(.06 + w * .1 + (th ? .14 : 0));
  limb(-5, -30, 1.9 + sw * .6 * w, 6, -.6, 6, 2.6, 2, 1.8, skd);
  const bd = SP('M-8,-34 Q0,-38 7,-32 Q12,-22 6,-16 Q0,-13 -6,-16 Q-11,-24 -8,-34Z'); V(bd, sk, 0, -25, 11); g.save(); g.clip(bd); F(E(3, -22, 6, 6), lt(sk, .3)); g.restore(); F(E(2, -22, .8, 1), skd);
  g.save(); g.translate(3, -46); g.rotate(Math.sin(o.t * 2.6) * .06 + (o.mood === 3 ? -.12 : o.mood === 4 ? .2 : 0) + (w ? sw * .05 : 0));
  for (const [x, sg, c] of [[-6, -1, dk('#f2e6c8', .2)], [7, 1, '#f2e6c8']]) V(SP(`M${x - 3},-9 Q${x + sg * 3},-26 ${x + sg * 11},-25 Q${x + sg * 4},-19 ${x + 4},-8Z`), c, x + sg * 3, -15, 8, 1.8);
  V(PL([-12, -2, -22, -10, -11, 3]), dk(sk, .15), -15, -3, 6, 1.6);
  const hd = SP('M-12,-2 Q-13,-13 0,-14 Q13,-14 14,-2 Q15,6 9,10 Q2,13 -4,11 Q-12,8 -12,-2Z'); V(hd, sk, 1, -2, 14);
  eyesX(o, sk, [[-1, -3, 4.2, 1], [7.6, -3.2, 3.4, -1]], 'almond', '#ffd02a'); browsX(o, [[-1, -9, 7.6, 1], [7.6, -8.8, 6, -1]], '#3a0e14', 2.6, 'thick');
  F(E(-6, 3, 2.6, 1.6), 'rgba(255,150,120,.4)'); mouthX(o, 4, 4.6, 10, 'sharp');
  V(PL([1, 10, 4, 17, 7, 10]), skd, 4, 12, 3, 1.2);
  g.restore();
  const h = limb(4, -30, .25 - th * .3, 6, -.7 + th * .6, 6, 2.6, 2, 1.8, sk);
  g.save(); g.translate(h[0] + th * 7, h[1]); g.rotate(-.12 + (o.u > 0 ? -.6 * o.u : 0));
  seg(-14, 0, 22, 0, 2, '#6a4426'); V(SP('M20,-6 L22,-6 L22,6 L20,6Z'), '#9aa0b0', 21, 0, 4, 1.4);
  for (const y of [-6, 0, 6]) V(PL([22, y - 1.4, 31, y, 22, y + 1.4]), '#c9ccd6', 26, y, 4, 1.2);
  g.restore(); V(E(h[0] + th * 7, h[1], 2.8, 2.8), sk, h[0], h[1], 3, 1.2);
  g.restore();
  wing(-.5 - wingA, '#9a3044');
  g.restore();
}
function gnomoB(o) {                                            // lo Gnomo: tozzo come un fungo, barbone fino alla pancia, nasone, gambette corte, cappello enorme
  const sk = '#f0c8a0', sh = '#3a6ac8', hat = '#d8443a', pa = '#6a4a2a', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 3), sw = Math.sin(o.ph), hold = o.atk < 0 || o.atk < .5;
  g.save(); g.translate(0, b); limb(-11, -28, 1.7 + sw * .6 * w, 7, -.5, 7, 4, 3.2, 3, dk(sh, .3)); g.restore();
  for (const [x, off, c] of [[-5, Math.PI, '#3a2418'], [5, 0, '#4a3020']]) { const f = legB(x, -12, 6, 6, 4.6, 4, 3.6, o, off, dk(pa, x < 0 ? .25 : 0), .8); V(SP(`M${f[0] - 4},${f[1] - 3} Q${f[0] + 5},${f[1] - 5} ${f[0] + 7},${f[1]} L${f[0] - 4},${f[1]}Z`), c, f[0], f[1] - 1, 6, 1.6); }
  g.save(); g.translate(0, b); g.rotate((w ? sw * .07 : 0) + (u > 0 ? -.1 * u : .15 * -u));
  const bd = SP('M-12,-30 Q-2,-36 10,-30 Q18,-20 14,-12 Q0,-6 -14,-12 Q-18,-20 -12,-30Z'); V(bd, sh, 0, -20, 18);
  F(SP('M-15,-16 L15,-16 L15,-12 L-15,-12Z'), '#4a3020'); V(SP('M-2,-17 L4,-17 L4,-11 L-2,-11Z'), '#f2c14e', 1, -14, 3, 1);
  g.save(); g.translate(2, -40); g.rotate(Math.sin(o.t * 2.4) * .06 + (o.mood === 3 ? -.12 : o.mood === 4 ? .22 : 0) + (w ? sw * .05 : 0));
  V(E(0, 0, 9, 8.6), sk, 0, 0, 9);
  const beard = SP(`M-10,0 Q-14,14 -6,24 Q0,${30 + Math.sin(o.t * 3)} 4,25 Q8,30 13,22 Q17,10 12,0 Q6,6 1,5 Q-4,6 -10,0Z`); V(beard, '#f4f0ea', 1, 12, 14, 1.8);
  L(SP('M-5,8 Q-3,14 -5,20 M4,10 Q6,16 5,22 M0,12 L0,24'), '#c8c4d0', 1);
  eyesX(o, sk, [[-1.6, -2, 2.6, 1], [4.6, -2.2, 2.2, -1]], 'beady', '#3a6ac8'); browsX(o, [[-1.6, -6, 6, 1], [4.6, -5.8, 5, -1]], '#f4f0ea', 2.6, 'bushy');
  V(E(5.6, 3, 5, 4.4), '#f0907a', 5.6, 3, 5, 1.4); F(E(4, 1.4, 1.6, 1), 'rgba(255,255,255,.6)');
  if (o.mood === 3 || o.mood === 2) mouthX(o, 3, 9, 6, 'frown');
  const sway = Math.sin(o.t * 3) * 4 + (w ? sw * 3 : 0);
  V(SP(`M-12,-4 Q-10,-26 ${-2 + sway},-38 Q${-10 + sway},-46 ${-18 + sway},-42 Q${-6 + sway},-34 8,-30 Q12,-16 13,-4 Q0,-8 -12,-4Z`), hat, 0, -20, 18);
  F(SP('M-12.4,-5 Q0,-9 13.4,-5 L13.6,-2 Q0,-6 -12.6,-2Z'), dk(hat, .3));
  g.restore();
  const h = limb(9, -28, .9 - 2.6 * u, 7, -.5 + u * .4, 7, 4, 3.2, 3, sh);
  if (hold) pumpkinB(h[0] + 3, h[1] - 3, o.t, 1);
  V(E(h[0], h[1], 3.2, 3.2), sk, h[0], h[1], 3, 1.4);
  g.restore();
}
function barbabluB(o) {                                         // Barbablù: torace a botte, spalle enormi, gambe corte, mantello, barbone blu, la chiave proibita
  const sk = '#e8c0a0', dub = '#5a2a6a', dub2 = '#7a3a8a', bl = '#2a4ac8', gold = '#f2c14e', cape = '#2a1838', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 3.4), sw = Math.sin(o.ph);
  g.save(); g.translate(0, b); const cp = SP(`M-20,-92 Q-34,-60 ${-32 + sw * 3 * w},-30 Q-20,-34 -12,-40 Q-14,-70 -8,-90Z`); V(cp, cape, -20, -60, 26); g.restore();
  g.save(); g.translate(0, b); const hb = limb(-22, -88, 1.5 + sw * .4 * w, 16, -.9, 14, 8, 6, 5, dk(dub, .3)); V(E(hb[0], hb[1], 6, 6), dk(sk, .2), hb[0], hb[1], 6, 1.6); g.restore();
  for (const [x, off, c] of [[-7, Math.PI, '#2a2230'], [7, 0, '#3a3040']]) { const f = legB(x, -36, 16, 16, 8, 6, 5, o, off, c, .5); V(SP(`M${f[0] - 6},${f[1] - 4} Q${f[0] + 6},${f[1] - 6} ${f[0] + 10},${f[1]} L${f[0] - 6},${f[1]}Z`), '#1a141e', f[0] + 2, f[1] - 2, 8, 1.6); }
  g.save(); g.translate(0, b); g.rotate(.04 + w * .07 + (u > 0 ? -.1 * u : .14 * -u));
  const tor = SP('M-26,-90 Q-4,-104 24,-92 Q30,-74 22,-52 Q14,-38 0,-36 Q-14,-38 -20,-52 Q-30,-72 -26,-90Z'); V(tor, dub, 0, -66, 34);
  g.save(); g.clip(tor); F(SP('M-4,-100 L4,-100 L6,-34 L-6,-34Z'), dub2); for (const y of [-80, -70, -60, -50]) V(E(0, y, 2, 2), gold, 0, y, 2, .8); F(E(-14, -84, 10, 6), 'rgba(255,255,255,.12)'); g.restore();
  V(SP('M-20,-44 L20,-44 L18,-38 L-18,-38Z'), '#2a1a14', 0, -41, 18, 1.6); V(SP('M-4,-45 L4,-45 L4,-37 L-4,-37Z'), gold, 0, -41, 4, 1);
  for (const [x, c] of [[-22, dk(dub, .15)], [22, dub]]) V(E(x, -90, 10, 8), c, x, -90, 10, 1.8);
  g.save(); g.translate(5, -104); g.rotate(Math.sin(o.t * 1.7) * .05 + (o.mood === 3 ? -.12 : o.mood === 4 ? .22 : 0) + (w ? sw * .04 : 0));
  V(E(-10, 0, 3.4, 4.6), sk, -10, 0, 4, 1.4);
  const hd = SP('M-10,-6 Q-9,-17 1,-17 Q12,-17 12,-5 Q12,4 2,6 Q-9,5 -10,-6Z'); V(hd, sk, 1, -5, 12);
  F(SP('M-10,-9 Q-8,-17 1,-18 Q11,-17 12,-9 Q6,-14 1,-14 Q-5,-14 -10,-9Z'), '#1a2050');
  const beard = SP(`M-11,-2 Q-16,14 -8,26 Q-2,${33 + Math.sin(o.t * 3)} 4,${29 + Math.sin(o.t * 3 + 1)} Q11,33 14,23 Q18,10 12,-2 Q8,4 1,3 Q-6,4 -11,-2Z`);
  V(beard, bl, 1, 13, 17); g.save(); g.clip(beard); for (const [x, y] of [[-6, 8], [0, 14], [7, 10], [-3, 20], [5, 23], [-8, 15]]) L(SP(`M${x},${y} q2,-3 4,0 q2,3 4,0`), lt(bl, .3), 1.2); g.restore();
  eyesX(o, sk, [[-1, -7, 3.2, 1], [6.4, -7.2, 2.6, -1]], 'lidded', '#1a2050'); browsX(o, [[-1, -12, 7, 1], [6.4, -11.8, 5.6, -1]], '#1a2050', 3.4, 'thick');
  V(E(9, -2, 3.6, 3), dk(sk, .06), 9, -2, 3, 1.2);
  if (o.mood >= 2) glowB(-1, -7, 10, 'rgba(90,130,255,.6)');
  mouthX(o, 4, 4, 8, 'snarl');
  g.restore();
  const h = limb(22, -88, .8 - 1.9 * u, 16, -.5, 14, 8.4, 6.4, 5.4, dub);
  atHand(h, -1.0, () => { V(E(0, 6, 6.4, 6.4), gold, 0, 6, 6, 1.6); F(E(0, 6, 3.2, 3.2), dk(gold, .5)); seg(0, 0, 0, -28, 3.8, gold); V(SP('M-1.6,-28 L8,-28 L8,-24 L4,-24 L4,-20 L8,-20 L8,-16 L-1.6,-16Z'), gold, 3, -22, 5, 1.2); if (o.mood >= 2) glowB(0, -10, 16, 'rgba(255,60,60,.4)'); });
  V(E(h[0], h[1], 5.6, 5.6), sk, h[0], h[1], 5.6, 1.4);
  g.restore();
}
Object.assign(DRAW, { goblin: goblinB, fionda: o => goblinB(o, 1), lupo: lupoB, zombie: zombieB, trollponte: trollB, diavoletto: diavB, gnomo: gnomoB, barbablu: barbabluB });
// ---------- corpi rifatti, lotto B ----------
function stregaB(o) {                                           // la Strega: vecchia, magrissima e gobba, naso e mento a uncino, dita lunghe, veste a brandelli, stivaletti a punta
  const SKn = skn(o), PP = skPal(o, { dr: '#5b2f92', dr2: '#7a45b8', sk: '#b8d49a', hair: '#2a1c3a' }), dr = PP.dr, dr2 = PP.dr2, sk = PP.sk, skd = dk(sk, .25), hair = PP.hair, u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 2.4), sw = Math.sin(o.ph) * (w ? 4 : 0) + Math.sin(o.t * 2.4) * 2;
  const boot = (x, off) => { const a = w ? Math.sin(o.ph + off) * 5 : 0; V(SP(`M${x - 4 + a},-4 L${x + 6 + a},-4 Q${x + 12 + a},-4 ${x + 13 + a},-9 Q${x + 12 + a},-1 ${x + 8 + a},0 L${x - 4 + a},0Z`), '#2a1a2a', x + 3 + a, -2, 7, 1.4); taper(x + a * .6, -18, x + a, -4, 2, 1.6, '#3a2a3a', 1.2); };
  boot(-4, Math.PI); boot(4, 0);
  g.save(); g.translate(0, b); g.rotate(.26 + (w ? .06 : 0) + (u > 0 ? -.08 * u : .12 * -u));
  const hs = Math.sin(o.t * 2) * 4; V(SP(`M-6,-76 Q-22,-66 ${-30 + hs},-48 Q${-34 + hs},-34 ${-24 + hs * 1.4},-26 Q-14,-44 -4,-56Z`), hair, -18, -50, 22);
  const robe = SP(`M-6,-74 Q4,-80 10,-70 Q12,-50 14,-34 Q18,-20 ${20 + sw},-14 L${16 + sw},-10 L${12 + sw},-16 L${8 + sw},-8 L${2 + sw},-15 L${-4 + sw},-8 L${-8 + sw},-15 L${-14 + sw},-10 Q-14,-30 -12,-44 Q-10,-62 -6,-74Z`); V(robe, dr, 2, -42, 34);
  g.save(); g.clip(robe); F(SP(`M4,-60 Q12,-34 ${16 + sw},-14 L${8 + sw},-12 Q6,-34 0,-56Z`), dr2); V(SP('M-4,-60 L4,-60 L4,-52 L-4,-52Z'), '#8a5a8a', 0, -56, 4, 1); for (const [x, y] of [[-6, -30], [10, -26], [2, -44]]) F(SP(`M${x},${y - 3} L${x + 1},${y - 1} L${x + 3},${y} L${x + 1},${y + 1} L${x},${y + 3} L${x - 1},${y + 1} L${x - 3},${y} L${x - 1},${y - 1}Z`), '#f2d27a'); g.restore();
  F(SP('M-12,-46 Q2,-41 14,-46 L14,-42 Q2,-37 -12,-42Z'), '#f2b84a'); F(E(2, -42, 2.6, 3), '#7af0c0', '#7af0c0');
  if (SKn && SKn.body) SKn.body(o);
  limb(-4, -66, 2.1 - u * .4, 11, -.9 - u * .5, 10, 2.6, 2, 1.6, dk(dr, .2));
  g.save(); g.translate(10, -84); g.rotate(-.18 + Math.sin(o.t * 1.5) * .05 + (o.mood === 3 ? -.12 : o.mood === 4 ? .2 : 0)); g.scale(1.18, 1.18);
  const face = SP('M-7,-6 Q-7,-13 1,-13 Q8,-13 9,-6 Q10,0 9,4 Q12,8 13,12 Q8,11 5,9 Q0,10 -3,7 Q-7,2 -7,-6Z'); V(face, sk, 1, -1, 11);
  V(SP('M4,-4 Q14,-2 16,6 Q14,6 11,4 Q8,2 6,1Z'), lt(sk, .05), 10, 2, 6, 1.6); V(E(13, 3, 1.4, 1.4), skd, 13, 3, 1.4, .8); V(E(-2, 2, 1.2, 1.2), skd, -2, 2, 1.2, .6);
  eyesX(o, sk, [[0, -4, 2.8, 1], [6, -4.4, 2.2, -1]], 'wide', '#c9f060'); browsX(o, [[0, -8.4, 5.4, 1], [6, -8.2, 4, -1]], hair, 1.8, 'arch');
  mouthX(o, 3, 6.4, 6, 'gap', { lips: '#5a1a3a' });
  V(SP('M-9,-4 Q-12,6 -8,14 Q-5,4 -6,-4Z'), hair, -8, 4, 7, 1.6);
  if (!(SKn && SKn.noHat)) {
  V(SP('M-22,-5 Q0,-13 22,-6 Q24,-2 20,0 Q0,-6 -20,1 Q-25,-1 -22,-5Z'), dk(dr, .25), 0, -5, 22);
  const tw = Math.sin(o.t * 2.2) * 3; V(SP(`M-10,-7 Q-6,-26 2,-36 Q${8 + tw},-44 ${-4 + tw * 1.6},-50 Q${12 + tw},-50 12,-38 Q13,-22 11,-8 Q0,-11 -10,-7Z`), dr, 1, -24, 24);
  F(SP('M-10,-9 Q0,-13 11,-10 L11.4,-15 Q0,-18 -8.6,-14Z'), '#f2b84a'); F(SP('M-1,-17.4 L4,-17.4 L4,-11.8 L-1,-11.8Z'), '#fff3d0');
  }
  if (SKn && SKn.head) SKn.head(o);
  g.restore();
  const h = limb(8, -66, .45 - 1.4 * u, 11, -.4, 10, 2.6, 2, 1.6, dr);
  g.save(); g.translate(h[0], h[1]); g.rotate(.14 + u * .55 + Math.sin(o.t * 2) * .04);
  if (SKn && SKn.staff) SKn.staff(o); else {
  const st = SP('M-1.4,36 Q1,10 -1,-10 Q-3,-24 1,-34 L2.6,-34 Q-.4,-22 1.4,-10 Q3,10 1.4,36Z'); V(st, '#6a4426', 0, 0, 20, 1.6);
  const pulse = 1 + Math.sin(o.t * 5) * .12 + Math.max(0, u) * .7; glowB(1, -40, 18 * pulse, 'rgba(190,120,255,.75)'); V(E(1, -40, 5.4, 5.4), '#d9a8ff', 1, -40, 6, 1.4); F(E(-.6, -42, 1.6, 1.6), '#fff');
  for (const a of [-1, 1]) L(SP(`M1,-35 Q${1 + a * 6},-38 ${1 + a * 5},-45`), '#6a4426', 1.6);
  }
  g.restore();
  for (const a of [-.5, -.1, .3]) { g.save(); g.translate(h[0], h[1]); g.rotate(h[2] + a); taper(0, 0, 6, 0, 1.2, .8, sk, 1); g.restore(); } V(E(h[0], h[1], 2.6, 2.6), sk, h[0], h[1], 3, 1.2);
  g.restore();
}
function gattoB(o) {                                            // il Gatto: smilzo e svogliato, spalle cadenti, finto cieco con occhialoni e bastone, coda lunghissima
  const fur = '#5e5e70', fd = dk(fur, .28), coat = '#6a4a7a', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 2), sw = Math.sin(o.ph);
  const tl = SP(`M-6,-30 Q-24,-26 -26,${-44 + Math.sin(o.t * 2.4) * 5} Q-26,-58 -18,-60 Q-14,-60 -16,-56`); L(tl, dk(fur, .7), 6); L(tl, fur, 3.6);
  g.save(); g.translate(0, b); limb(-3, -50, 1.75 + sw * .3 * w, 10, -.2, 10, 3, 2.4, 2, dk(coat, .3)); g.restore();
  for (const [x, off, c] of [[-3, Math.PI, fd], [3, 0, fur]]) { const f = legB(x, -28, 13, 13, 3.4, 2.6, 2.2, o, off, c, .5); V(SP(`M${f[0] - 3},${f[1] - 3} Q${f[0] + 5},${f[1] - 5} ${f[0] + 8},${f[1]} L${f[0] - 3},${f[1]}Z`), '#2a2a34', f[0] + 2, f[1] - 1, 5, 1.4); }
  g.save(); g.translate(0, b); g.rotate(.2 + (w ? sw * .05 : 0) + (u > 0 ? -.06 * u : .12 * -u));
  const tor = SP('M-6,-54 Q2,-58 7,-52 Q10,-40 9,-28 L-9,-28 Q-10,-42 -6,-54Z'); V(tor, coat, 0, -42, 14);
  g.save(); g.clip(tor); V(SP('M1,-44 L8,-44 L8,-36 L1,-36Z'), '#8a6a3a', 4, -40, 4, 1.2); F(SP('M-9,-32 L9,-32 L9,-28 L-9,-28Z'), dk(coat, .3)); g.restore();
  V(SP('M-9,-30 L-6,-24 L-3,-29 L0,-23 L3,-29 L6,-24 L9,-29 L9,-28 L-9,-28Z'), dk(coat, .2), 0, -27, 9, 1.2);
  g.save(); g.translate(6, -63); g.rotate(.18 + Math.sin(o.t * 1.6) * .06 + (o.mood === 3 ? -.1 : o.mood === 4 ? .2 : 0) + (w ? sw * .04 : 0));
  V(PL([-8, -3, -10, -18, -2, -7]), dk(fur, .2), -6, -9, 6, 1.6);
  const hd = SP('M-9,0 Q-10,-9 0,-10 Q10,-9 11,-1 Q12,7 4,9 Q-6,9 -9,0Z'); V(hd, fur, 1, 0, 11); F(E(6, 4, 6, 3.6), lt(fur, .35));
  V(PL([2, -8, 7, -21, 10, -5]), fur, 6, -11, 6, 1.6); F(PL([4, -8, 7, -17, 8.6, -7]), '#e8a0b0');
  eyesX(o, fur, [[0, -2, 3, 1], [6.6, -2.2, 2.4, -1]], 'lidded', '#9ad040'); browsX(o, [[0, -7.4, 5.4, 1], [6.6, -7.4, 4.2, -1]], '#2a2a34', 1.6, 'arch');
  const gy = o.mood >= 2 ? 4 : 0; for (const [x, r] of [[0, 4], [7.2, 3.4]]) { V(E(x, -2 + gy, r, r), '#1c1a24', x, -2 + gy, r, 1.4); F(E(x - r * .35, -3 + gy, r * .3, r * .22), 'rgba(255,255,255,.6)'); } L(SP(`M4,${-2 + gy} L3.8,${-2 + gy}`), '#1c1a24', 1.4);
  V(E(10, 3, 1.6, 1.3), '#e86a8a', 10, 3, 1.6, .8); mouthX(o, 7, 6, 5.6, 'oh');
  for (const dy of [2, 4.5]) L(SP(`M11,${dy} l8,${dy - 4}`), 'rgba(255,255,255,.55)', .7);
  g.restore();
  const h = limb(5, -50, 1.1 - 1.7 * u, 10, -.5, 10, 3, 2.4, 2, coat);
  atHand(h, -1.4, () => { seg(0, 16, 0, -26, 2.2, '#6a4426'); L(SP('M0,-26 Q0,-33 -5,-33 Q-9,-32 -8,-28'), '#6a4426', 2.6); });
  V(E(h[0], h[1], 2.8, 2.8), fur, h[0], h[1], 3, 1.2);
  g.restore();
}
function volpeB(o) {                                            // la Volpe: impettita e saltellante, petto in fuori, frac blu con le code, coda enorme, sacco dell'oro
  const fur = '#d8742a', fd = dk(fur, .28), jk = '#3a5a8a', cr = '#f4efe6', u = o.u, w = o.walking ? 1 : 0, b = w ? -Math.abs(Math.sin(o.ph * 1.2)) * 5 : Math.sin(o.t * 3) * 1, sw = Math.sin(o.ph);
  g.save(); g.translate(-6, -36 + b); g.rotate(-1.15 + Math.sin(o.t * 2.4) * .14 + (w ? Math.sin(o.ph) * .15 : 0)); g.scale(.85, .85);
  const tl = SP('M0,0 Q-14,8 -28,2 Q-38,-10 -30,-24 Q-22,-30 -14,-22 Q-14,-10 0,-6Z'); V(tl, fur, -16, -8, 18); g.save(); g.clip(tl); F(E(-28, -18, 8, 8), cr); g.restore(); g.restore();
  g.save(); g.translate(0, b); limb(-4, -56, 1.9 + sw * .5 * w, 10, -.6, 9, 3, 2.4, 2, dk(jk, .3)); g.restore();
  for (const [x, off, c] of [[-3, Math.PI, fd], [3, 0, fur]]) { const f = legB(x, -30, 14, 14, 3.4, 2.4, 2, o, off, c, .7); V(SP(`M${f[0] - 2},${f[1] - 3} L${f[0] + 7},${f[1] - 2} L${f[0] + 7},${f[1]} L${f[0] - 2},${f[1]}Z`), '#1c1a24', f[0] + 2, f[1] - 1, 5, 1.2); }
  g.save(); g.translate(0, b); g.rotate(-.06 + (w ? sw * .05 : 0) + (u > 0 ? -.08 * u : .12 * -u));
  V(SP('M-9,-36 L-6,-22 L-12,-18 L-12,-30Z'), dk(jk, .2), -10, -26, 5, 1.4);
  const tor = SP('M-9,-58 Q2,-64 10,-56 Q14,-46 10,-36 L-9,-34 Q-12,-46 -9,-58Z'); V(tor, jk, 0, -46, 14);
  F(SP('M0,-60 Q10,-52 8,-40 Q4,-36 0,-40 Q4,-50 0,-60Z'), cr); for (const y of [-52, -45, -38]) V(E(-3, y, 1.4, 1.4), '#f2c14e', -3, y, 1.4, .8);
  V(SP('M2,-58 L6,-56 L2,-52 L-2,-56Z'), '#c8302a', 2, -55, 3, 1);
  g.save(); g.translate(5, -70); g.rotate(-.12 + Math.sin(o.t * 2.2) * .05 + (o.mood === 3 ? -.12 : o.mood === 4 ? .2 : 0) + (w ? sw * .04 : 0));
  V(PL([-8, -3, -8, -23, 0, -8]), dk(fur, .2), -5, -10, 6, 1.6); F(PL([-8.4, -17, -8, -23, -4.6, -18]), '#1c1a24');
  const hd = SP('M-8,2 Q-10,-8 0,-9 Q10,-9 18,-2 Q25,1 24,4 Q14,7 4,7 Q-6,8 -8,2Z'); V(hd, fur, 6, 0, 14); F(SP('M2,3 Q12,4 23,4 Q20,7 14,8 Q6,9 2,6Z'), cr); V(E(24, 2.4, 2.4, 2), '#1c1a24', 24, 2, 2, 1);
  F(SP('M-8,2 Q-4,9 3,7 Q-2,2 -8,2Z'), cr);
  V(PL([2, -6, 8, -25, 11, -5]), fur, 7, -12, 6, 1.6); F(PL([6, -19, 8, -25, 9.6, -18]), '#1c1a24');
  eyesX(o, fur, [[1, -2, 3, 1], [7.6, -2.4, 2.4, -1]], 'almond', '#7ad04a'); browsX(o, [[1, -7, 5.6, 1], [7.6, -7, 4.4, -1]], dk(fur, .6), 1.8, 'arch');
  mouthX(o, 12, 6.4, 7, 'smirk');
  g.restore();
  const h = limb(6, -56, .75 - 1.9 * u, 10, -.5, 9, 3, 2.4, 2, jk);
  atHand(h, -.2, () => { V(E(0, 10, 8.6, 9.6), '#c8a050', 0, 10, 9); L(SP('M-4,1 Q0,4 4,1'), '#7a5530', 2); F(E(0, -1, 4, 2), '#7a5530'); F(E(-3, 12, 1.6, 1.6), '#f2d070'); F(E(3, 8, 1.2, 1.2), '#f2d070'); L(SP('M-3,10 l2,2 M2,14 l2,-1'), '#7a5530', .9); if (o.mood >= 2) F(E(6, 2, 2.6, 2.6), '#fff3a0', '#ffe060'); });
  V(E(h[0], h[1], 2.8, 2.8), fur, h[0], h[1], 3, 1.2);
  g.restore();
}
function spaventaB(o) {                                         // lo Spaventapasseri: infilato su un palo, braccia a croce rigide, gambe molli di stoffa, sacco per testa, corvo sul braccio
  const sack = '#d8c08a', sh = '#4a7ac0', pa = '#7a6a42', hat = '#5a4a3a', straw = '#f2d060', u = o.u, w = o.walking ? 1 : 0, hop = w ? -Math.abs(Math.sin(o.ph * .8)) * 9 : Math.sin(o.t * 1.6) * 1, sw = Math.sin(o.ph * .8);
  const tuft = (x, y, a, n = 4) => { for (let i = 0; i < n; i++) { const aa = a + (i - n / 2) * .3; L(SP(`M${x},${y} l${Math.cos(aa) * 7},${Math.sin(aa) * 7}`), straw, 1.4); } };
  V(SP(`M-2,${hop - 40} L2,${hop - 40} L2.4,${Math.min(0, hop + 2)} L-2.4,${Math.min(0, hop + 2)}Z`), '#8a6a3a', 0, -20, 4, 1.4);
  g.save(); g.translate(0, hop); g.rotate((w ? sw * .1 : Math.sin(o.t * 1.4) * .04) + (u > 0 ? -.08 * u : .14 * -u));
  for (const [x, ph, c] of [[-5, 0, dk(pa, .25)], [5, 1.7, pa]]) { const fl = SP(`M${x - 3},-40 Q${x - 4 + Math.sin(o.t * 4 + ph) * 3},-26 ${x - 2 + Math.sin(o.t * 4 + ph + 1) * 5},-12 L${x + 4 + Math.sin(o.t * 4 + ph + 1) * 5},-12 Q${x + 4 + Math.sin(o.t * 4 + ph) * 3},-26 ${x + 3},-40Z`); V(fl, c, x, -26, 8, 1.6); tuft(x + 1 + Math.sin(o.t * 4 + ph + 1) * 5, -12, 1.6, 3); }
  const hb = [-30, -70 + Math.sin(o.t * 2) * 2]; taper(-2, -70, hb[0], hb[1], 4, 3.6, dk(sh, .3)); tuft(hb[0], hb[1], Math.PI, 5);
  g.save(); g.translate(-24, hb[1] - 4); g.scale(.74, .74); crowD(Object.assign({}, o, { mood: Math.sin(o.t * .9) > .85 ? 3 : 0, u: 0, atk: -1 }), { perch: 1 }); g.restore();
  const tor = SP('M-12,-76 Q0,-80 12,-76 L16,-40 Q8,-36 4,-42 Q0,-36 -4,-42 Q-8,-36 -16,-40Z'); V(tor, sh, 0, -58, 22);
  g.save(); g.clip(tor); for (const x of [-10, -4, 2, 8, 14]) L(SP(`M${x},-80 L${x - 1},-34`), 'rgba(200,40,40,.35)', 2); for (const y of [-70, -60, -50]) L(SP(`M-16,${y} L16,${y}`), 'rgba(200,40,40,.3)', 2);
  V(SP('M-9,-54 L-1,-54 L-1,-46 L-9,-46Z'), '#c86a3a', -5, -50, 5, 1.2); L(SP('M-9,-54 l1,1 M-1,-54 l-1,1 M-9,-46 l1,-1 M-1,-46 l-1,-1'), INK, .8); V(SP('M5,-70 L11,-70 L11,-64 L5,-64Z'), '#6aa044', 8, -67, 4, 1.2); g.restore();
  L(SP('M-15,-44 L15,-44'), '#7a5530', 3); tuft(-14, -42, 2, 3); tuft(14, -42, 1, 3); tuft(0, -78, -1.6, 5);
  g.save(); g.translate(3, -88); g.rotate(-.18 + Math.sin(o.t * 1.6) * .1 + (o.mood === 3 ? -.1 : o.mood === 4 ? .24 : 0) + (w ? sw * .1 : 0)); g.scale(1.2, 1.2);
  const hd = SP('M-10,-2 Q-11,-14 1,-15 Q12,-14 12,-2 Q13,9 2,11 Q-10,10 -10,-2Z'); V(hd, sack, 1, -2, 13);
  g.save(); g.clip(hd); for (let i = 0; i < 9; i++) L(SP(`M${-10 + i * 3},-15 l0,26`), 'rgba(120,90,40,.18)', .8); g.restore();
  for (const [x, y, r] of [[-1, -3, 3.4], [6.6, -3.4, 2.8]]) { V(E(x, y, r, r), '#2a2a3a', x, y, r, 1.2); for (const [dx, dy] of [[-.8, -.8], [.8, -.8], [-.8, .8], [.8, .8]]) F(E(x + dx * r * .4, y + dy * r * .4, .5, .5), '#8a8aa0'); if (o.mood === 4) L(SP(`M${x - r},${y - r} L${x + r},${y + r}`), INK, 1.2); }
  browsX(o, [[-1, -8.6, 6, 1], [6.6, -8.4, 4.8, -1]], '#3a2a1a', 1.8, 'thick');
  V(PL([3, 0, 11, 3, 3, 4]), '#e8842a', 6, 2, 4, 1.2);
  mouthX(o, 3, 7, 10, 'gap'); for (const x of [-1, 2, 5, 8]) L(SP(`M${x},5 l0,4`), '#3a2a1a', 1);
  tuft(-10, 2, 2.4, 3); tuft(11, 2, .8, 3);
  V(SP('M-18,-9 Q0,-16 19,-8 Q21,-4 16,-4 Q0,-9 -16,-3 Q-21,-4 -18,-9Z'), hat, 0, -7, 18);
  V(SP(`M-9,-11 Q-7,-24 2,-26 Q${10 + Math.sin(o.t * 2) * 2},-28 11,-11 Q0,-14 -9,-11Z`), hat, 1, -18, 11); F(SP('M-8,-12 Q1,-15 10.6,-12 L10.8,-14.6 Q1,-17 -8.4,-14.6Z'), '#c8302a');
  V(SP('M2,-24 L7,-24 L7,-19 L2,-19Z'), '#6aa0d0', 4, -21, 3, 1);
  g.restore();
  const fa = u > 0 ? -1.4 * u : u < 0 ? .6 * -u : Math.sin(o.t * 2 + 1) * .06, h = [2 + Math.cos(fa) * 28, -70 + Math.sin(fa) * 28]; taper(2, -70, h[0], h[1], 4, 3.6, sh); tuft(h[0], h[1], fa, 3);
  atHand([h[0], h[1], fa], -.5, () => { seg(0, 8, 0, -16, 2.4, '#6a4426'); V(SP('M0,-16 Q16,-22 20,-8 Q14,-16 2,-12Z'), '#b8bcc8', 10, -14, 9, 1.6); F(E(12, -16, 1.4, 1), '#a8603a'); });
  g.restore();
}
function retopiB(o) {                                           // il Re dei Topi: grasso a pera, gambette corte, tre teste coronate su tre colli, mantello con l'ermellino, spadino
  const fur = '#9a92aa', fd = dk(fur, .28), u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 3), sw = Math.sin(o.ph) * (w ? 4 : 0);
  const tl = SP(`M-10,-24 Q-28,-18 -32,${-4 + Math.sin(o.t * 3) * 4} Q-36,8 -26,8`); L(tl, dk('#e8a0b0', .5), 4.4); L(tl, '#e8a0b0', 2.4);
  g.save(); g.translate(0, b);
  const cape = SP(`M-12,-66 Q-30,-40 ${-30 + sw},-6 L${12 + sw * .5},-10 Q10,-40 12,-66Z`); V(cape, '#a8283a', -8, -38, 32);
  L(SP(`M-12,-66 Q-30,-40 ${-30 + sw},-6`), '#f4f0ea', 5); for (let i = 0; i < 5; i++) F(E(-17 - i * 2.6 + sw * i / 5, -58 + i * 12, 1, 1.6), INK);
  limb(-12, -52, 1.7 + Math.sin(o.ph) * .5 * w, 9, -.5, 8, 4, 3, 2.6, fd);
  g.restore();
  for (const [x, off, c] of [[-6, Math.PI, fd], [6, 0, fur]]) { const f = legB(x, -18, 8, 8, 5, 3.6, 3, o, off, c, .7); V(E(f[0] + 3, f[1], 5, 2.4), '#e8a0b0', f[0], f[1], 4, 1.2); }
  g.save(); g.translate(0, b); g.rotate(.04 + w * .07 + (u > 0 ? -.08 * u : .12 * -u));
  const bd = SP('M-10,-66 Q0,-72 10,-66 Q20,-44 18,-26 Q10,-16 0,-16 Q-12,-16 -18,-26 Q-20,-44 -10,-66Z'); V(bd, fur, 0, -40, 26);
  g.save(); g.clip(bd); F(E(4, -32, 12, 14), lt(fur, .35)); g.restore();
  L(SP('M-12,-58 L14,-30'), '#f2c14e', 3.6); V(E(4, -44, 3, 3), '#e8384a', 4, -44, 3, 1);
  const necks = [[-12, -70, -16, -82, .84, 1], [12, -72, 18, -82, .86, 2], [0, -68, 3, -90, 1, 0]];
  for (const [x, y, hx, hy, s2, v] of necks) { taper(x * .4, -62, hx, hy + 4, 5, 3.4, fur); }
  for (const [, , hx, hy, s2, v] of necks) { g.save(); g.translate(hx, hy); g.rotate(Math.sin(o.t * 2 + v * 2) * .12 + (o.mood === 4 ? .2 : 0) + (v === 1 ? -.2 : v === 2 ? .15 : 0)); ratHead(Object.assign({}, o, { blink: (o.t * 3 + v) % 4 < .15 ? .1 : o.blink, mood: v === 1 && o.mood === 0 ? 1 : o.mood }), s2, 1); g.restore(); }
  const h = limb(12, -52, .3 - 1.2 * u, 9, -.3 + u * .3, 8, 4, 3, 2.6, fur);
  atHand(h, -.15 + (o.u < 0 ? .5 : 0), () => { V(SP('M-5,-1 Q0,-5 5,-1 L4,1 Q0,-2 -4,1Z'), '#f2c14e', 0, -1, 4, 1); seg(0, -2, 0, -28, 1.6, '#dfe6f2'); F(E(0, 2, 1.8, 1.8), '#f2c14e'); });
  V(E(h[0], h[1], 3, 3), fur, h[0], h[1], 3, 1.2);
  g.restore();
}
function ladroneB(o, v, capo) {                                 // i Ladroni: il Capo grosso e panciuto, i ladruncoli secchi, curvi, in punta di piedi
  const sk = '#c8946a', skd = dk(sk, .25), tur = ['#e8e0d0', '#d8443a', '#3a8ac8', '#e8b440'][v], vest = capo ? '#7a1a2a' : ['#4a3a6a', '#3a6a4a', '#6a4a2a', '#4a3a6a'][v], pant = capo ? '#f2e8d0' : '#e8d8b0';
  const u = o.u, w = o.walking ? 1 : 0, sw = Math.sin(o.ph * (capo ? 1 : 1.3)), b = capo ? bobOf(o, 3.6) : (w ? -Math.abs(sw) * 5 : Math.sin(o.t * 3 + v) * 1), K = capo ? 1.15 : .9;
  g.save(); g.translate(0, b); limb(-7 * K, -52 * K, 1.7 + sw * .5 * w, 9 * K, -.5, 8 * K, 4 * K, 3 * K, 2.6 * K, skd);
  if (!capo) { const bx = -14, by = -40; V(E(bx, by, 8, 9), '#b8946a', bx, by, 9, 1.6); L(SP(`M${bx - 3},${by - 8} Q${bx},${by - 5} ${bx + 3},${by - 8}`), '#6a4a2a', 1.6); F(E(bx + 2, by + 2, 1.6, 1.6), '#f2d070'); } g.restore();
  for (const [x, off, c] of [[-4, Math.PI, dk(pant, .2)], [4, 0, pant]]) { const p2 = o.ph * (capo ? 1 : 1.3) + off, a = w ? Math.sin(p2) * .6 : 0, kx = x + Math.sin(a) * 7, up = w ? Math.max(0, Math.cos(p2)) * 4 : 0;
    V(E(kx, -18 * K, 7 * K, 9 * K), c, kx, -18 * K, 8, 1.8); taper(kx, -11 * K, kx + 2, -2 - up, 2.6 * K, 2 * K, skd); V(SP(`M${kx - 2},${-3 - up} L${kx + 7},${-4 - up} Q${kx + 10},${-6 - up} ${kx + 9},${-9 - up} Q${kx + 10},${-1 - up} ${kx + 5},${-up} L${kx - 2},${-up}Z`), '#3a2a1a', kx + 3, -2 - up, 5, 1.2); }
  g.save(); g.translate(0, b); g.rotate((capo ? .02 : .3) + w * .06 + (u > 0 ? -.1 * u : .14 * -u)); g.scale(K, K);
  const bd = capo ? SP('M-11,-56 Q0,-60 11,-56 Q18,-40 14,-28 Q0,-22 -14,-28 Q-18,-40 -11,-56Z') : SP('M-8,-54 Q0,-58 8,-54 Q10,-40 8,-30 Q0,-26 -8,-30 Q-10,-40 -8,-54Z'); V(bd, sk, 0, -42, 16);
  V(SP('M-11,-56 Q-6,-58 -3,-56 L-5,-28 L-12,-30 Q-15,-42 -11,-56Z'), vest, -8, -42, 12, 1.6); V(SP('M11,-56 Q6,-58 3,-56 L5,-28 L12,-30 Q15,-42 11,-56Z'), vest, 8, -42, 12, 1.6);
  F(SP(capo ? 'M-15,-32 L15,-32 L15,-26 L-15,-26Z' : 'M-9,-32 L9,-32 L9,-28 L-9,-28Z'), capo ? '#f2c14e' : '#c8302a');
  g.save(); g.translate(2, -64); g.rotate((capo ? 0 : -.2) + Math.sin(o.t * 2.2 + v) * .06 + (o.mood === 3 ? -.12 : o.mood === 4 ? .22 : 0) + (w ? sw * .05 : 0));
  const hd = capo ? SP('M-10,-2 Q-10,-11 0,-11 Q11,-11 11,-1 Q12,8 4,11 Q-8,11 -10,-2Z') : SP('M-8,-1 Q-8,-9 1,-9 Q9,-8 9,0 Q9,6 6,9 Q2,11 -2,9 Q-8,6 -8,-1Z'); V(hd, sk, 0, 0, 10);
  eyesX(o, sk, [[-1, -1, 2.8, 1], [5.4, -1.2, 2.3, -1]], capo ? 'lidded' : ['beady', 'almond', 'wide', 'beady'][v], '#3a2010'); browsX(o, [[-1, -5.4, 5.4, 1], [5.4, -5.2, 4.4, -1]], '#1a1010', capo ? 2.8 : 2, capo ? 'thick' : 'arch');
  V(capo ? E(7, 2, 3, 2.6) : SP('M5,-1 Q12,1 10,4 Q7,4 5,3Z'), skd, 7, 2, 2, 1);
  if (capo) { V(SP('M-3,5 Q4,2 11,5 Q16,9 14,12 Q9,7 4,8 Q-1,7 -6,12 Q-8,8 -3,5Z'), '#1a1010', 4, 7, 9, 1.4); mouthX(o, 4, 9.4, 5, 'frown'); F(E(-6, 4, 2, 2.4), 'rgba(0,0,0,.12)'); }
  else { mouthX(o, 3, 6, 5, ['gap', 'snarl', 'grin', 'smirk'][v]); F(E(-2, 3, 3, 2), 'rgba(20,10,10,.15)'); }
  V(SP('M-10,-1 Q-12,-14 0,-15 Q12,-14 11,-1 Q0,-6 -10,-1Z'), tur, 0, -8, 12); L(SP('M-9,-6 Q1,-11 11,-5'), dk(tur, .3), 1.2);
  if (capo) { V(E(1, -9, 2.6, 3), '#3ac0a8', 1, -9, 3, 1); V(SP('M1,-11 Q-3,-22 3,-26 Q2,-18 3,-11Z'), '#f4f0ea', 2, -18, 5, 1.2); } else V(SP(`M-9,-3 Q-16,${2 + Math.sin(o.t * 4) * 2} -14,${8 + Math.sin(o.t * 4)} L-10,2Z`), tur, -12, 2, 4, 1.2);
  g.restore(); g.restore();
  const h = limb(7 * K, -52 * K, .8 - 2 * u, 9 * K, -.5, 8 * K, 4 * K, 3 * K, 2.6 * K, sk);
  atHand(h, -.9, () => { g.scale(K, K); V(SP('M-4,0 L4,0 L4,3 L-4,3Z'), '#f2c14e', 0, 1, 4, 1); seg(0, 3, 0, 8, 2, '#5a3a20'); V(SP('M-2,0 Q-3,-14 2,-24 Q10,-30 12,-26 Q5,-22 4,-12 L2,0Z'), '#dfe6f2', 3, -14, 14, 1.6); });
  V(E(h[0], h[1], 3 * K, 3 * K), sk, h[0], h[1], 3, 1.2);
}
function stregoneB(o) {                                         // lo Stregone di Aladino: altissimo e secco, spalline a punta, viso lungo, barba a punta, lampada che brilla
  const tu = '#2a1e3a', tu2 = '#8a1a2a', sk = '#c8a088', gold = '#f2c14e', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 2), sw = Math.sin(o.ph) * (w ? 4 : 0) + Math.sin(o.t * 2) * 1.6;
  g.save(); g.translate(0, b);
  for (const x of [-4, 6]) V(SP(`M${x - 2},0 L${x + 8},0 Q${x + 12},-3 ${x + 9},-7 Q${x + 9},-3 ${x + 6},-4 L${x},-4Z`), '#1a1420', x + 3, -2, 5, 1.4);
  const cape = SP(`M-10,-96 Q-26,-50 ${-24 + sw * 1.4},-3 L${-4 + sw},-3 Q-6,-50 -4,-96Z`); V(cape, tu2, -14, -50, 24);
  const robe = SP(`M-7,-94 Q-10,-50 ${-16 + sw},-3 L${16 + sw},-3 Q10,-50 7,-94Z`); V(robe, tu, 0, -48, 30);
  g.save(); g.clip(robe); F(SP(`M-2,-94 L2,-94 L${7 + sw},-3 L${-5 + sw},-3Z`), tu2); L(SP(`M${-16 + sw},-8 L${16 + sw},-8`), gold, 2); for (let y = -80; y < -10; y += 14) F(E(sw * (y + 94) / 94 * .3, y, 1.4, 1.4), gold); g.restore();
  limb(-6, -88, 1.65 + Math.sin(o.t * 1.6) * .06, 13, -.5, 12, 3, 2.4, 2, dk(tu, .2));
  for (const sx of [-1, 1]) V(SP(`M${sx * 4},-90 Q${sx * 18},-96 ${sx * 20},-112 Q${sx * 12},-104 ${sx * 3},-98Z`), tu2, sx * 12, -100, 10, 1.6);
  F(SP('M-6,-66 L6,-66 L6,-62 L-6,-62Z'), gold);
  g.save(); g.translate(2, -108); g.rotate(Math.sin(o.t * 1.5) * .04 + (o.mood === 3 ? -.1 : o.mood === 4 ? .22 : 0) + (w ? Math.sin(o.ph) * .03 : 0)); g.scale(1.12, 1.12);
  const face = SP('M-6,-6 Q-7,-14 1,-14 Q8,-14 8,-6 Q9,4 6,10 Q3,14 1,14 Q-3,13 -5,8 Q-7,2 -6,-6Z'); V(face, sk, 1, -1, 11);
  V(SP(`M-2,8 Q3,12 7,8 Q7,${20 + Math.sin(o.t * 3)} ${3 + Math.sin(o.t * 2)},30 Q0,18 -2,8Z`), '#14101a', 2, 16, 7, 1.6);
  eyesX(o, sk, [[0, -3, 2.6, 1], [5.8, -3.2, 2.2, -1]], 'lidded', '#e8c03a'); browsX(o, [[0, -7.4, 5.6, 1], [5.8, -7.2, 4.6, -1]], '#14101a', 2.2, 'arch');
  F(E(0, -4.4, 3.2, 1.4), 'rgba(80,20,60,.35)'); V(PL([5, -3, 11, 4, 5, 4]), sk, 7, 1, 4, 1.2);
  L(SP('M0,6 Q3,4 7,6'), '#14101a', 1.8); mouthX(o, 3.6, 6.6, 5, 'smirk');
  V(SP('M-9,-6 Q-11,-18 -2,-22 Q10,-24 12,-12 Q13,-6 9,-5 Q0,-9 -9,-6Z'), tu2, 1, -13, 13); L(SP('M-7,-9 Q2,-14 11,-9 M-7,-14 Q2,-19 11,-14'), dk(tu2, .35), 1.2);
  V(E(2, -11, 2.6, 3.2), '#e83a5a', 2, -11, 3, 1.2); V(SP('M2,-14 Q-2,-28 6,-34 Q4,-24 4,-14Z'), '#2a1e3a', 3, -24, 6, 1.4);
  g.restore();
  const h = limb(6, -88, .4 - 1.4 * u, 13, -.4, 12, 3, 2.4, 2, tu);
  g.save(); g.translate(h[0] + 3, h[1] - 1);
  V(SP('M-7,0 Q-6,-6 2,-6 Q8,-6 10,-2 L18,-6 Q16,-2 12,2 Q4,5 -4,4 Q-8,3 -7,0Z'), gold, 3, -1, 10, 1.6); V(E(0, -7, 3, 1.8), gold, 0, -7, 3, 1.2);
  if (u > 0 || o.mood === 3) { const k = Math.max(u, o.mood === 3 ? .8 : 0); glowB(18, -10, 16 * k + 4, 'rgba(120,220,255,.7)'); for (let i = 0; i < 3; i++) { const t2 = (o.t * 1.4 + i / 3) % 1; g.save(); g.globalAlpha = (1 - t2) * k; F(E(18 + Math.sin(t2 * 8) * 3, -8 - t2 * 22, 2 + t2 * 3, 2 + t2 * 3), '#a0e8ff'); g.restore(); } }
  g.restore(); V(E(h[0], h[1], 2.6, 2.6), sk, h[0], h[1], 3, 1.2);
  g.restore();
}
function mummiaB(o) {                                           // la Mummia: rigida e un po' curva, braccia tese, passi strascicati, strisce di benda che pendono e svolazzano
  const bd = '#e8dcc0', sh = dk(bd, .25), u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 1.6), sw = Math.sin(o.ph);
  const wrapL = (x1, y1, x2, y2, w1, w2, col) => { const p = taper(x1, y1, x2, y2, w1, w2, col); g.save(); g.clip(p); const n = Math.hypot(x2 - x1, y2 - y1) / 4; for (let i = 0; i < n; i++) { const k = i / n, x = x1 + (x2 - x1) * k, y = y1 + (y2 - y1) * k; L(SP(`M${x - 8},${y - 3} L${x + 8},${y + 3}`), sh, .9); } g.restore(); };
  const reach = -.15 - u * .7 + Math.sin(o.t * 1.8) * .05;
  g.save(); g.translate(0, b); const e1 = [-4 + Math.cos(reach - .06) * 13, -68 + Math.sin(reach - .06) * 13]; wrapL(-4, -68, e1[0], e1[1], 4, 3.4, sh); const h1 = [e1[0] + Math.cos(reach) * 12, e1[1] + Math.sin(reach) * 12]; wrapL(e1[0], e1[1], h1[0], h1[1], 3.4, 2.8, sh); g.restore();
  for (const [x, off, c, a0] of [[-5, Math.PI, sh, .25], [5, 0, bd, .4]]) { const p2 = o.ph + off, a = w ? Math.sin(p2) * a0 : 0, kx = x + Math.sin(a) * 18, ky = -20, fx = kx + Math.sin(a - .05) * 18, fy = 0; wrapL(x, -38, kx, ky, 5.4, 4.2, c); wrapL(kx, ky, fx, fy - 2, 4.2, 3.6, c); V(E(fx + 3, fy - 1, 5.4, 2.6), c, fx, fy, 5, 1.4); }
  g.save(); g.translate(0, b); g.rotate(.14 + w * .06 + Math.sin(o.ph * .5) * .04 * w + (u > 0 ? -.06 * u : .12 * -u));
  for (const [x, y, ph] of [[-10, -46, 0], [8, -40, 1.6], [-4, -38, 3]]) { const s2 = Math.sin(o.t * 4 + ph) * 4; V(SP(`M${x - 2},${y} Q${x - 4 + s2},${y + 8} ${x - 2 + s2 * 1.4},${y + 16} L${x + 2 + s2 * 1.4},${y + 15} Q${x + s2},${y + 8} ${x + 2},${y}Z`), bd, x, y + 8, 4, 1.2); }
  const tor = SP('M-12,-74 Q0,-80 12,-74 Q14,-56 10,-38 Q0,-34 -10,-38 Q-14,-56 -12,-74Z'); V(tor, bd, 0, -56, 20);
  g.save(); g.clip(tor); for (let i = -6; i < 9; i++) L(SP(`M-14,${-56 + i * 4.4 - 6} L14,${-56 + i * 4.4 + 6}`), sh, 1); F(E(4, -64, 3, 2), 'rgba(80,60,40,.3)'); F(E(-4, -48, 2.6, 1.6), 'rgba(80,60,40,.3)'); g.restore();
  const fl = SP(`M-8,-60 Q-22,${-56 + Math.sin(o.t * 4) * 5} -32,${-60 + Math.sin(o.t * 4 + 1) * 7} L-32,${-55 + Math.sin(o.t * 4 + 1) * 7} Q-22,${-51 + Math.sin(o.t * 4) * 5} -8,-56Z`); V(fl, bd, -20, -58, 12, 1.4);
  g.save(); g.translate(3, -86); g.rotate(.1 + Math.sin(o.t * 1.4) * .06 + (o.mood === 3 ? -.12 : o.mood === 4 ? .24 : 0) + (w ? sw * .05 : 0)); g.scale(1.1, 1.1);
  const hd = SP('M-9,-4 Q-9,-13 1,-13 Q10,-13 10,-3 Q10,7 4,10 Q-4,11 -8,6 Q-10,2 -9,-4Z'); V(hd, bd, 1, -1, 12); g.save(); g.clip(hd); for (let i = -4; i < 6; i++) L(SP(`M-10,${i * 3.6 - 4} L11,${i * 3.6 + 2}`), sh, 1); g.restore();
  const a = o.mood === 0 ? 0 : o.mood === 4 ? -.4 : .5;
  F(SP(`M-8,${-5 + a * 2} Q2,-7 10,${-5 - a * 2} L10,${-1 - a} Q2,0 -8,${-1 + a}Z`), '#2a1a20');
  if (o.mood !== 4 && o.blink > .5) for (const [x, r] of [[-1, 1.8], [6, 1.4]]) { glowB(x, -3, 8, 'rgba(190,255,90,.6)'); F(E(x, -3, r, r), '#d8ff7a'); } else L(SP('M-3,-3 l3,1 M5,-3 l3,1'), '#d8ff7a', 1.2);
  const mo = o.mood === 3 ? 4.4 : o.mood === 2 ? 1 : 1.4 + Math.sin(o.t * 2) * .6; F(E(4, 5, 3.6, mo), '#2a1a20');
  V(SP(`M8,-10 Q14,${-8 + Math.sin(o.t * 5) * 2} 16,${-2 + Math.sin(o.t * 5) * 3} L13,-4Z`), bd, 12, -6, 4, 1.2);
  g.restore();
  const e2 = [8 + Math.cos(reach) * 13, -68 + Math.sin(reach) * 13]; wrapL(8, -68, e2[0], e2[1], 4.4, 3.6, bd); const h2 = [e2[0] + Math.cos(reach + .06) * 12, e2[1] + Math.sin(reach + .06) * 12]; wrapL(e2[0], e2[1], h2[0], h2[1], 3.6, 3, bd);
  for (const t of [-.35, 0, .35]) { g.save(); g.translate(h2[0], h2[1]); g.rotate(reach + t); taper(0, 0, 7, 0, 1.4, 1, bd, 1); g.restore(); }
  L(SP(`M${h2[0] - 6},${h2[1] + 2} q-4,${8 + Math.sin(o.t * 5) * 3} 2,14`), bd, 3);
  g.restore();
}
Object.assign(DRAW, { strega: stregaB, spaventapasseri: spaventaB, retopi: retopiB, stregone: stregoneB, mummia: mummiaB,
  gattovolpe(o) { g.save(); g.translate(26, 0); volpeB(o); g.restore(); g.save(); g.translate(-26, 0); gattoB(Object.assign({}, o, { t: o.t + 1.1, ph: o.ph + 1 })); g.restore(); },
  ladroni(o) { for (const [ox, oy, s2, v] of [[-46, -2, .9, 1], [42, 2, .9, 2], [-22, 4, .92, 3]]) { g.save(); g.translate(ox, oy); g.scale(s2, s2); ladroneB(Object.assign({}, o, { t: o.t + v * 1.3, ph: o.ph + v }), v, 0); g.restore(); } g.save(); g.translate(14, 0); ladroneB(o, 0, 1); g.restore(); } });
// ---------- corpi rifatti, lotto C ----------
function monkeyB(o, ph0) {                                      // Scimmia Alata: gobba, braccia lunghissime, gambette corte che penzolano, muso sporgente, orecchie a sventola, ali di piume
  const fur = '#7a5232', fd = dk(fur, .28), face = '#e8c49a', u = o.u, f = Math.sin(o.t * 9 + ph0), fly = -48 + Math.sin(o.t * 2.6 + ph0) * 5;
  g.save(); g.translate(u < 0 ? -u * 12 : -u * 3, fly); g.rotate(.2 + (u < 0 ? .35 * -u : -.12 * u));
  const wg = (a, col, sc2) => { g.save(); g.translate(-6, -24); g.rotate(a); g.scale(sc2, sc2); const p = SP('M0,0 Q-6,-24 -24,-36 Q-22,-28 -30,-26 Q-22,-20 -30,-16 Q-21,-12 -25,-6 Q-14,-4 -8,4Z'); V(p, col, -14, -16, 20); L(SP('M-4,-4 L-22,-32 M-4,-2 L-27,-21 M-4,0 L-23,-9'), dk(col, .3), 1); g.restore(); };
  wg(-.2 + f * .5, '#8a90a8', 1);
  const tl = SP(`M-8,-6 Q-22,2 -22,-12 Q-22,-22 -13,-20 Q-8,-18 -12,-14`); L(tl, dk(fur, .7), 5); L(tl, fur, 3);
  for (const [x, c] of [[-3, fd], [4, fur]]) { const sw = Math.sin(o.t * 3 + x + ph0) * 4; taper(x, -6, x + sw * .5, 2, 3.6, 2.8, c); taper(x + sw * .5, 2, x + sw, 8, 2.8, 2.4, c); V(E(x + sw + 2, 9, 3.4, 2), face, x + sw, 9, 3, 1); }
  const hb = limb(-6, -26, 1.5 + Math.sin(o.t * 2 + ph0) * .2, 11, -.3, 11, 3.2, 2.6, 2.2, fd); V(E(hb[0], hb[1], 3, 3), face, hb[0], hb[1], 3, 1);
  const bd = SP('M-9,-30 Q0,-36 9,-28 Q12,-14 6,-6 Q0,-3 -6,-6 Q-12,-16 -9,-30Z'); V(bd, fur, 0, -18, 14); g.save(); g.clip(bd); F(E(4, -12, 6, 7), face); g.restore();
  V(SP('M-9,-30 Q0,-35 9,-28 L7,-14 L3,-22 L-3,-22 L-7,-14Z'), '#3a6ab8', 0, -24, 10, 1.6); F(E(-4, -18, 1.2, 1.2), '#f2c14e');
  g.save(); g.translate(7, -36); g.rotate(Math.sin(o.t * 2.4 + ph0) * .08 + (o.mood === 3 ? -.15 : o.mood === 4 ? .22 : 0));
  for (const [x, c] of [[-10, fd], [7, fur]]) { V(E(x, -1, 5, 5.6), c, x, -1, 5, 1.4); F(E(x, -1, 2.6, 3.2), face); }
  V(E(0, -2, 9, 8.6), fur, 0, -2, 9);
  V(SP('M-4,-5 Q4,-9 9,-4 Q14,1 12,6 Q6,10 -1,7 Q-6,3 -4,-5Z'), face, 4, 0, 9, 1.6); F(E(9, 1, 1, .8), dk(face, .5)); F(E(11.4, 1, 1, .8), dk(face, .5));
  eyesX(o, face, [[0, -3.4, 2.8, 1], [5.4, -3.6, 2.3, -1]], 'beady', '#6a3a1a'); browsX(o, [[0, -7.4, 5, 1], [5.4, -7.4, 4, -1]], '#3a2010', 2.2, 'thick');
  mouthX(o, 6, 5.4, 7, 'grin');
  V(SP('M-6,-8 L-5,-16 L5,-16 L6,-8Z'), '#c8302a', 0, -12, 6, 1.6); L(SP('M4,-16 Q9,-15 9,-9'), INK, 1.2); F(E(9, -8.4, 1.6, 1.6), '#f2c14e');
  g.restore();
  const h = limb(6, -26, -.1 + u * -.8, 11, -.4, 11, 3.2, 2.6, 2.2, fur); for (const t of [-.4, 0, .4]) { g.save(); g.translate(h[0], h[1]); g.rotate(h[2] + t); F(PL([1, -1.2, 6, 0, 1, 1.2]), '#fffdf4'); g.restore(); } V(E(h[0], h[1], 3, 3), face, h[0], h[1], 3, 1);
  wg(-.45 - f * .6, '#b8bed0', .95);
  g.restore();
}
function matrignaB(o) {                                         // la Matrigna: alta, rigida come un bastone, collo lungo, naso all'insù, crocchia alta, abito con lo strascico, ventaglio
  const dr = '#4a2a5a', dr2 = '#6a3a7a', sk = '#f0dcc8', hair = '#8a8a9a', u = o.u, w = o.walking ? 1 : 0, b = w ? -Math.abs(Math.sin(o.ph)) * 1.4 : 0, sw = Math.sin(o.ph) * (w ? 2 : 0);
  g.save(); g.translate(0, b);
  for (const x of [0, 8]) V(SP(`M${x},0 L${x + 6},0 Q${x + 9},-2 ${x + 7},-4 L${x},-4Z`), '#2a1a2a', x + 3, -2, 4, 1.2);
  const sk1 = SP(`M-6,-64 Q-10,-36 -12,-14 Q-22,-10 ${-30 + sw},-2 L${16 + sw},-2 Q12,-30 7,-64Z`); V(sk1, dr, -4, -30, 30);
  g.save(); g.clip(sk1); for (const x of [-6, 0, 6]) L(SP(`M${x * .4},-64 Q${x},-30 ${x * 1.6 + sw},0`), dk(dr, .3), 1.4); F(SP(`M-32,-8 L18,-8 L18,0 L-32,0Z`), dr2); g.restore();
  V(SP(`M-10,-40 Q-24,-34 -22,-18 Q-14,-22 -9,-26Z`), dr2, -16, -28, 8, 1.6);
  limb(-5, -82, 1.6 + Math.sin(o.t * 1.6) * .05, 12, -.55, 11, 2.6, 2, 1.8, dk(dr, .25));
  const bod = SP('M-6,-86 Q0,-89 6,-86 L7,-62 Q0,-59 -7,-62Z'); V(bod, dr, 0, -74, 12); F(SP('M-7,-66 L7,-66 L7,-62 L-7,-62Z'), '#2a1a2a'); V(E(0, -64, 2.2, 2.2), '#7af0c0', 0, -64, 2, 1);
  taper(1, -88, 3, -98, 2.4, 2.2, sk);
  g.save(); g.translate(4, -106); g.rotate(-.14 + Math.sin(o.t * 1.4) * .03 + (o.mood === 3 ? -.06 : o.mood === 4 ? .2 : 0));
  V(SP('M-12,10 Q-20,-6 -12,-14 Q-6,-8 -4,-2 Q-4,-14 2,-18 Q8,-8 6,0 Q10,-10 16,-10 Q16,2 8,12Z'), '#ece6f2', 0, -2, 18, 1.8);
  V(SP('M-6,-4 Q-7,-13 1,-13 Q8,-12 8,-3 Q8,7 2,10 Q-5,8 -6,-4Z'), sk, 1, -2, 10);
  V(E(-2, -14, 7, 5), hair, -2, -14, 7, 1.6); V(E(-3, -22, 4.6, 5.4), hair, -3, -22, 5, 1.4); V(E(-3, -28, 3, 3), hair, -3, -28, 3, 1.2);
  eyesX(o, sk, [[0, -3, 2.6, 1], [5.8, -3.2, 2.1, -1]], 'lidded', '#4a8a3a'); browsX(o, [[0, -7, 5, 1], [5.8, -7, 4, -1]], '#4a4a5a', 1.4, 'arch');
  V(SP('M5,-3 Q10,-2 11,-5 Q11,1 6,2Z'), sk, 8, -1, 3, 1.1); F(E(-3, 3, .9, .9), '#4a2a2a');
  mouthX(o, 3.4, 6, 4.6, 'frown', { lips: '#8a1a3a' });
  g.restore();
  const h = limb(5, -82, .5 - 1.6 * u, 12, -.55, 11, 2.6, 2, 1.8, dr);
  g.save(); g.translate(h[0], h[1]); g.rotate(-.9 + (o.atk >= 0 ? Math.sin(o.atk * Math.PI * 2) * .5 : Math.sin(o.t * 4) * .15));
  const fan = new Path2D(); fan.moveTo(0, 0); fan.arc(0, 0, 16, -Math.PI * .95, -Math.PI * .05); fan.closePath(); V(fan, '#c8302a', 0, -8, 14, 1.6);
  for (let i = 0; i < 7; i++) { const a = -Math.PI * .95 + i * Math.PI * .9 / 6; L(SP(`M0,0 L${Math.cos(a) * 15},${Math.sin(a) * 15}`), '#3a0e14', .9); }
  g.restore(); V(E(h[0], h[1], 2.4, 2.4), sk, h[0], h[1], 2.4, 1.2);
  g.restore();
}
function sorellaB(o, v) {                                       // le sorellastre: una bassa e tonda, l'altra alta e ossuta; capelli enormi, una scarpa come arma
  const dress = v ? '#c87ad8' : '#ff8aa8', hair = v ? '#c8642a' : '#4a3020', sk = '#f0c8a8', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, v ? 2 : 3.6), sw = Math.sin(o.ph);
  const T = v ? 1.25 : .92, W = v ? .7 : 1.25;
  for (const [x, off, c] of [[-4, Math.PI, dk(sk, .2)], [4, 0, sk]]) { const f = legB(x * W, -16 * T, 8 * T, 8 * T, 3 * W, 2.4 * W, 2, o, off, c, .7); V(SP(`M${f[0] - 3},${f[1] - 3} L${f[0] + 6},${f[1] - 3} L${f[0] + 5},${f[1]} L${f[0] - 3},${f[1]}Z`), '#c8302a', f[0] + 1, f[1] - 1, 4, 1); }
  g.save(); g.translate(0, b); g.rotate((w ? sw * .06 : 0) + (u > 0 ? -.08 * u : .12 * -u));
  limb(-8 * W, -40 * T, 1.6 + sw * .5 * w, 8 * T, -.4, 8 * T, 3.2 * W, 2.6 * W, 2.2 * W, dk(sk, .2));
  const sk1 = SP(`M${-8 * W},${-36 * T} Q${-22 * W},${-20 * T} ${-20 * W},${-12 * T} Q0,${-6 * T} ${20 * W},${-12 * T} Q${22 * W},${-20 * T} ${8 * W},${-36 * T}Z`); V(sk1, dress, 0, -24 * T, 22 * W);
  for (let i = 0; i < 4; i++) { const x = (-15 + i * 10) * W; F(E(x, -12 * T, 4 * W, 2.4), lt(dress, .4)); }
  V(E(0, -42 * T, 10 * W, 9 * T), dress, 0, -42 * T, 11); F(E(0, -38 * T, 8 * W, 1.6), lt(dress, .4));
  g.save(); g.translate(1, -56 * T); g.rotate(Math.sin(o.t * 2.2 + v) * .06 + (o.mood === 3 ? -.12 : o.mood === 4 ? .22 : 0) + (w ? sw * .05 : 0));
  if (v) { V(SP('M-10,6 Q-16,-10 -8,-22 Q2,-36 12,-24 Q18,-14 14,-2 Q8,-12 0,-10 Q-6,-4 -10,6Z'), hair, 1, -10, 18); for (const [x, y] of [[-10, -12], [-4, -26], [6, -30], [12, -18]]) V(E(x, y, 5, 5.4), hair, x, y, 5, 1.4); }
  else { V(SP('M-15,4 Q-23,-14 -8,-24 Q6,-31 16,-18 Q22,-6 13,3 Q2,-6 -15,4Z'), hair, 0, -10, 20); for (const [x, y] of [[-14, -6], [-10, -18], [2, -24], [13, -15]]) V(E(x, y, 5, 4.4), hair, x, y, 5, 1.4); }
  const hd = v ? SP('M-6,-6 Q-7,-11 1,-11 Q8,-11 8,-4 Q9,4 6,9 Q2,12 -1,10 Q-6,6 -6,-6Z') : E(1, -1, 9.4, 8.6); V(hd, sk, 1, -1, 9);
  F(E(-4, 3, 2.6, 1.6), 'rgba(240,100,110,.45)'); F(E(7, 3, 2.2, 1.4), 'rgba(240,100,110,.45)');
  eyesX(o, sk, [[-1, -2, v ? 2.4 : 3, 1], [5.6, -2.2, v ? 2 : 2.5, -1]], v ? 'wide' : 'lashes', '#4a6ad8'); browsX(o, [[-1, -6.6, 5.4, 1], [5.6, -6.4, 4.4, -1]], hair, 1.6, 'arch');
  if (v) V(SP('M4,-1 Q12,1 10,5 Q7,5 5,3Z'), dk(sk, .06), 7, 2, 3, 1); else V(E(6, 1.4, 2.2, 1.8), dk(sk, .06), 6, 1, 2, 1);
  mouthX(o, 3, v ? 7 : 5, v ? 6 : 5, v ? 'gap' : 'pout', { lips: '#d8304a' });
  V(E(-10, -18, 4, 3), v ? '#ffe04a' : '#7ad8e8', -10, -18, 3, 1.2);
  g.restore();
  const h = limb(7 * W, -40 * T, .6 - 2 * u, 8 * T, -.4, 8 * T, 3.2 * W, 2.6 * W, 2.2 * W, sk);
  atHand(h, -1.1, () => { V(SP('M-2,0 L-3,-10 Q4,-14 12,-12 Q14,-8 8,-6 Q3,-5 2,0Z'), '#c8302a', 4, -7, 8, 1.4); seg(-2, 0, -3, 5, 1.6, '#c8302a'); });
  g.restore();
}
function reginaB(o) {                                           // la Regina di Cuori: bassa e larghissima, gonna a triangolo enorme, piedini, braccia corte, crocchia a torre, testa grossa
  const dr = '#c8202e', blk = '#1e1a28', yl = '#f2c14e', sk = '#f4d8c0', u = o.u, w = o.walking ? 1 : 0, b = w ? -Math.abs(Math.sin(o.ph * 1.4)) * 2 : 0, sw = Math.sin(o.ph * 1.4);
  const heart = (x, y, r, c) => F(SP(`M${x},${y + r * .9} C${x - r * 1.6},${y - r * .2} ${x - r * .8},${y - r * 1.4} ${x},${y - r * .5} C${x + r * .8},${y - r * 1.4} ${x + r * 1.6},${y - r * .2} ${x},${y + r * .9}Z`), c);
  for (const x of [-6, 4]) V(E(x + (w ? Math.sin(o.ph * 1.4 + (x > 0 ? 0 : Math.PI)) * 3 : 0) + 3, -1, 4, 2), blk, x, -1, 4, 1.2);
  g.save(); g.translate(0, b); g.rotate((w ? sw * .05 : 0) + (u > 0 ? -.06 * u : .1 * -u));
  const sk1 = SP(`M-8,-52 L-34,-3 Q0,${2 + sw} 34,-3 L8,-52Z`); V(sk1, dr, 0, -26, 34);
  g.save(); g.clip(sk1); F(SP('M-4,-52 L4,-52 L12,0 L-12,0Z'), blk); for (const [x, y] of [[-20, -10], [-12, -28], [20, -12], [12, -30], [0, -8], [-26, -4], [26, -4]]) heart(x, y, 3.4, x === 0 ? dr : yl); g.restore();
  L(SP(`M-34,-3 Q0,${2 + sw} 34,-3`), yl, 2);
  limb(-10, -56, 1.5 + sw * .4 * w, 7, -.4, 6, 3.6, 3, 2.6, dk(sk, .2));
  V(E(0, -58, 11, 9), dr, 0, -58, 11); heart(0, -58, 3.6, yl);
  V(SP('M-16,-66 Q0,-60 16,-66 L22,-78 Q0,-68 -22,-78Z'), '#f4f0ea', 0, -70, 18, 1.6);
  g.save(); g.translate(1, -82); g.rotate(Math.sin(o.t * 2) * .05 + (o.mood === 3 ? -.14 : o.mood === 4 ? .22 : 0)); g.scale(1.25, 1.25);
  V(SP('M-11,-4 Q-13,-18 0,-20 Q13,-18 11,-4Z'), blk, 0, -12, 13); V(E(0, -21, 6, 5), blk, 0, -21, 6, 1.6); V(E(0, -27, 4, 3.6), blk, 0, -27, 4, 1.2);
  V(SP('M-11,0 Q-12,-10 1,-11 Q13,-10 12,0 Q12,9 2,11 Q-10,10 -11,0Z'), sk, 1, 0, 12);
  F(E(-5, 5, 3, 2), 'rgba(240,80,100,.45)'); F(E(8, 5, 2.4, 1.6), 'rgba(240,80,100,.45)');
  eyesX(o, sk, [[-2, -2, 3.4, 1], [6, -2.2, 2.8, -1]], 'wide', '#2a6ac8'); browsX(o, [[-2, -7.4, 6.4, 1], [6, -7.2, 5, -1]], blk, 2.6, 'thick');
  F(PL([-6, -4, -7, -6, -4, -5]), '#4a7ad8');
  mouthX(o, 2, 6, o.mood === 3 ? 11 : 7, 'frown', { lips: '#c8202e' });
  V(SP('M-9,-10 L-10,-20 L-5,-15 L0,-23 L5,-15 L10,-20 L9,-10Z'), yl, 0, -15, 10, 1.6); heart(0, -16, 2, dr);
  g.restore();
  const h = limb(9, -56, .6 - 2 * u, 7, -.4, 6, 3.6, 3, 2.6, sk);
  atHand(h, -1.1, () => { seg(0, 10, 0, -26, 2.4, yl); heart(0, -31, 5.4, dr); });
  g.restore();
}
function cartaB(o, v) {                                         // carta-soldato: piatta come una carta, testolina, braccia e gambe stecchite, marcia rigida
  const u = o.u, w = o.walking ? 1 : 0, b = w ? -Math.abs(Math.sin(o.ph * 1.2)) * 2 : 0, sk = '#f4d8c0', red = '#c8202e';
  const heart = (x, y, r) => F(SP(`M${x},${y + r * .9} C${x - r * 1.6},${y - r * .2} ${x - r * .8},${y - r * 1.4} ${x},${y - r * .5} C${x + r * .8},${y - r * 1.4} ${x + r * 1.6},${y - r * .2} ${x},${y + r * .9}Z`), red);
  for (const [x, off, c] of [[-4, Math.PI, dk(red, .3)], [4, 0, red]]) { const a = w ? Math.sin(o.ph * 1.2 + off) * .35 : 0, fx = x + Math.sin(a) * 26; taper(x, -28, fx, -2, 1.8, 1.6, c, 1.2); V(E(fx + 2, -1, 3.4, 1.6), '#1e1a28', fx, -1, 3, 1); }
  g.save(); g.translate(0, b); g.rotate((u > 0 ? -.06 * u : .1 * -u));
  limb(-12, -64, 1.7 + (w ? Math.sin(o.ph * 1.2) * .3 : 0), 10, -.1, 9, 1.6, 1.4, 1.4, dk(red, .3));
  const card = SP('M-14,-74 Q-14,-77 -11,-77 L11,-77 Q14,-77 14,-74 L14,-30 Q14,-27 11,-27 L-11,-27 Q-14,-27 -14,-30Z'); V(card, '#fbf8f2', 0, -52, 24, 2);
  L(SP('M-11,-74 L11,-74 L11,-30 L-11,-30Z'), red, 1); g.save(); g.fillStyle = red; g.font = 'bold 8px sans-serif'; g.fillText(String(v + 2), -10, -66); g.restore();
  for (let i = 0; i < v + 2; i++) heart(i % 2 ? 4 : -4, -64 + Math.floor(i / 2) * 13 + (i % 2 ? 6 : 0), 3.4);
  g.save(); g.translate(1, -84); g.rotate(Math.sin(o.t * 2.4 + v) * .04 + (o.mood === 4 ? .22 : 0)); g.scale(.85, .85);
  V(E(0, 0, 7, 7.4), sk, 0, 0, 7);
  eyesX(o, sk, [[-1, -1, 2.4, 1], [4.6, -1.2, 2, -1]], 'beady', '#4a3020'); browsX(o, [[-1, -4.8, 4.4, 1], [4.6, -4.6, 3.4, -1]], '#4a3020', 1.4, 'thick'); mouthX(o, 2, 3.6, 4.6, 'oh');
  V(SP('M-7,-3 Q-8,-11 0,-11 Q8,-11 7,-3Z'), red, 0, -7, 8, 1.6); heart(0, -7, 2.2);
  g.restore();
  const h = limb(12, -64, 1.0 - 1.6 * u, 10, -.6 + u * .4, 9, 1.6, 1.4, 1.4, red);
  atHand(h, -1.2 + (u < 0 ? .8 : 0), () => { seg(0, 14, 0, -36, 1.8, '#6a4426'); V(SP('M0,-48 C-6,-42 -5,-36 0,-36 C5,-36 6,-42 0,-48Z'), '#c9ccd6', 0, -42, 6, 1.4); });
  g.restore();
}
function gothelB(o) {                                           // Madre Gothel: alta e formosa, vita stretta, si tiene impettita all'indietro, ricci neri voluminosi, mantello lungo, treccia d'oro
  const dr = '#6a1a2a', dr2 = '#8a2a3a', sk = '#f0e2d8', hair = '#1e1626', gold = '#f2c45a', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 2), sw = Math.sin(o.ph) * (w ? 4 : 0) + Math.sin(o.t * 2) * 1.6;
  g.save(); g.translate(0, b);
  const cape = SP(`M-10,-82 Q-28,-50 ${-30 + sw * 1.4},-2 L${4 + sw},-2 Q-2,-50 -4,-82Z`); V(cape, dk(dr, .3), -12, -40, 30);
  for (const x of [-3, 6]) V(E(x + 3 + (w ? Math.sin(o.ph + (x > 0 ? 0 : Math.PI)) * 4 : 0), -1, 5, 2.4), '#1a1420', x, -1, 5, 1.4);
  const robe = SP(`M-7,-80 Q-12,-66 -6,-58 Q-14,-40 ${-17 + sw},-3 L${17 + sw},-3 Q14,-40 7,-58 Q12,-66 7,-80Z`); V(robe, dr, 0, -42, 28);
  g.save(); g.clip(robe); for (const x of [-6, 2, 9]) L(SP(`M${x * .4},-58 Q${x},-30 ${x * 1.4 + sw},0`), dk(dr, .35), 1.4); F(SP('M-7,-80 Q0,-74 7,-80 L6,-72 Q0,-68 -6,-72Z'), dr2); g.restore();
  F(SP('M-7,-60 L7,-60 L8,-56 L-8,-56Z'), '#1a1420'); V(E(0, -58, 2, 2), gold, 0, -58, 2, .8);
  limb(-6, -78, 1.9 + Math.sin(o.t * 1.6) * .05, 12, -2.2, 10, 2.8, 2.2, 1.8, dk(dr, .25));
  g.save(); g.translate(0, -92); g.rotate(-.12 + Math.sin(o.t * 1.5) * .05 + (o.mood === 3 ? -.06 : o.mood === 4 ? .22 : 0) + (w ? Math.sin(o.ph) * .03 : 0));
  V(SP('M-16,8 Q-24,-12 -12,-22 Q0,-30 12,-22 Q20,-12 14,2 Q8,-12 -2,-10 Q-8,-4 -6,16 Q-14,14 -16,8Z'), hair, -2, -6, 22);
  for (const [x, y, r] of [[-18, -8, 6], [-16, 6, 6], [-8, -20, 6], [4, -22, 6], [13, -14, 5.4], [-12, 16, 5.4], [-20, 0, 5]]) V(E(x, y, r, r), hair, x, y, r, 1.4);
  V(SP('M-7,-4 Q-8,-14 1,-14 Q9,-13 9,-3 Q9,8 2,11 Q-6,9 -7,-4Z'), sk, 1, -2, 11);
  eyesX(o, sk, [[0, -3, 3, 1], [6.4, -3.2, 2.4, -1]], 'lashes', '#5a3a8a'); browsX(o, [[0, -7.6, 5.8, 1], [6.4, -7.4, 4.8, -1]], hair, 1.6, 'arch');
  F(E(0, -4.4, 3.6, 1.6), 'rgba(110,40,90,.3)'); V(PL([6, -3, 11, 3, 6, 3]), sk, 8, 1, 4, 1.2); F(E(-3, 5, .9, .9), '#4a2a2a');
  mouthX(o, 3.6, 6.6, 5.6, 'smirk', { lips: '#8a1a2a' });
  g.restore();
  const lash = o.atk >= 0 && swing(o.atk) < 0 ? -swing(o.atk) * 2.4 : 0, h = limb(6, -78, .5 - 1.8 * u + lash * .5, 12, -.4, 10, 2.8, 2.2, 1.8, dr);
  const n = 14, L0 = 30 + lash * 28; let px = h[0], py = h[1];
  for (let i = 0; i < n; i++) { const k = i / n, a = h[2] + (lash ? -.3 : 1.2 + Math.sin(o.t * 3 + i * .5) * .25 * k) - (lash ? 0 : k * .8), nx = px + Math.cos(a) * L0 / n, ny = py + Math.sin(a) * L0 / n;
    V(E(nx, ny, 3.4 - k * 1.2, 2.6 - k * .8, a), i % 2 ? gold : dk(gold, .12), nx, ny, 3, 1.1); px = nx; py = ny; }
  V(E(px, py, 2.4, 3.4), '#e8384a', px, py, 3, 1);
  V(E(h[0], h[1], 2.6, 2.6), sk, h[0], h[1], 3, 1.2);
  g.restore();
}
function ominoB(o) {                                            // l'Omino di Burro: a forma d'uovo, piedini minuscoli, braccine corte, guance enormi, cappellino; mellifluo con la frusta
  const sk = '#f4c8a8', coat = '#3a7a4a', u = o.u, w = o.walking ? 1 : 0, b = w ? -Math.abs(Math.sin(o.ph * 1.6)) * 3 : Math.sin(o.t * 3) * .6, sw = Math.sin(o.ph * 1.6);
  for (const [x, off] of [[-5, Math.PI], [5, 0]]) { const a = w ? Math.sin(o.ph * 1.6 + off) * 4 : 0; V(E(x + a, -2, 5, 2.6), '#2a1a14', x + a, -2, 4, 1.2); taper(x * .8, -10, x + a, -3, 2.4, 2, '#5a4a3a', 1.2); }
  g.save(); g.translate(0, b); g.rotate((w ? sw * .08 : 0) + (u > 0 ? -.1 * u : .14 * -u));
  limb(-14, -38, 1.5 + sw * .5 * w, 6, -.4, 6, 3.6, 3, 2.8, dk(coat, .3));
  V(SP(`M-14,-20 Q-20,-12 ${-18 + sw * 2},-6 L-10,-12Z`), dk(coat, .25), -14, -12, 6, 1.4);
  const egg = SP('M0,-62 Q16,-60 18,-36 Q18,-14 0,-10 Q-18,-14 -18,-36 Q-16,-60 0,-62Z'); V(egg, coat, 0, -36, 24);
  g.save(); g.clip(egg); F(E(5, -30, 9, 20), '#f4f0e0'); for (const y of [-40, -32, -24]) V(E(-2, y, 1.6, 1.6), '#f2c14e', -2, y, 1.6, .8); g.restore();
  g.save(); g.translate(3, -60); g.rotate(Math.sin(o.t * 2.6) * .08 + (o.mood === 3 ? -.12 : o.mood === 4 ? .22 : 0) + (w ? sw * .05 : 0));
  V(E(0, 0, 13, 11), sk, 0, 0, 13); F(E(-3, -6, 5, 2.4), 'rgba(255,255,255,.5)');
  V(E(-8, 4, 5, 4), lt('#f4a0a0', .1), -8, 4, 5, 1); V(E(9, 4, 4, 3.4), lt('#f4a0a0', .1), 9, 4, 4, 1);
  eyesX(o, sk, [[-2, -2, 2.4, 1], [5, -2.2, 2, -1]], 'beady', '#4a8ac8'); browsX(o, [[-2, -6, 4.6, 1], [5, -5.8, 3.8, -1]], '#c89a5a', 1.4, 'arch');
  if (o.mood === 0) for (const x of [-2, 5]) L(SP(`M${x - 2.4},-2 Q${x},-4.4 ${x + 2.4},-2`), INK, 1.6);
  V(E(10, 1, 2.6, 2.4), '#f0907a', 10, 1, 2.6, 1);
  mouthX(o, 2.6, 6, 8, 'smile', { lips: '#c8304a' });
  V(SP('M-10,-7 Q-9,-11 0,-11 Q9,-11 10,-7 Q0,-9 -10,-7Z'), '#2a2a2a', 0, -9, 10, 1.6); V(SP('M-5,-10 L-4,-18 L5,-18 L6,-10Z'), '#2a2a2a', 0, -14, 6, 1.4); F(SP('M-4.6,-13 L5.6,-13 L5.8,-11 L-4.8,-11Z'), '#c8304a');
  g.restore();
  const crack = o.atk >= .45 && o.atk < .75, h = limb(14, -38, .4 - 2 * u, 6, -.4, 6, 3.6, 3, 2.8, coat);
  seg(h[0], h[1], h[0] + Math.cos(h[2] - .8) * 14, h[1] + Math.sin(h[2] - .8) * 14, 2.4, '#5a3a20');
  const ex = h[0] + Math.cos(h[2] - .8) * 14, ey = h[1] + Math.sin(h[2] - .8) * 14, ln = SP(crack ? `M${ex},${ey} Q${ex + 20},${ey - 10} ${ex + 40},${ey + 4}` : `M${ex},${ey} Q${ex - 10},${ey + 14} ${ex + 4},${ey + 26 + Math.sin(o.t * 3) * 3}`); L(ln, '#3a2a1a', 1.6);
  if (crack) glowB(ex + 40, ey + 4, 10, 'rgba(255,240,170,.8)');
  V(E(h[0], h[1], 3.2, 3.2), sk, h[0], h[1], 3, 1.2);
  g.restore();
}
function stregamareB(o) {                                       // la Strega del Mare: massiccia, spalle larghe, gonna di tentacoli sopra la coda, capelli d'alga, conchiglia che brilla, tridente
  const sk = '#8aa4c0', skd = dk(sk, .25), hair = '#3a7a4a', u = o.u, fl = Math.sin(o.t * 2) * 3, cast = o.mood === 2 || o.mood === 3;
  const wave = SP(`M-32,0 Q-22,${-10 + Math.sin(o.t * 3) * 3} -12,-6 Q0,${-14 + Math.sin(o.t * 3 + 1) * 3} 12,-6 Q22,${-12 + Math.sin(o.t * 3 + 2) * 3} 32,0Z`);
  V(wave, '#2a6a9a', 0, -6, 30, 1.8); L(SP(`M-24,-3 Q-16,${-9 + Math.sin(o.t * 3) * 2} -8,-6 M4,-7 Q12,${-12 + Math.sin(o.t * 3 + 2) * 2} 22,-4`), '#bfe8ff', 2);
  g.save(); g.translate(0, -8 + fl); g.rotate(-.04 + (u > 0 ? -.08 * u : .1 * -u));
  const tw = Math.sin(o.t * 3) * 6; V(SP(`M-6,-14 Q${-14 + tw * .3},-4 ${-24 + tw},-4 L${-32 + tw},-12 L${-30 + tw},6 Q${-14 + tw * .5},6 4,-4Z`), '#2a4a5a', -16, -6, 16, 1.8);
  for (let i = 0; i < 6; i++) { const x0 = -14 + i * 6, a = Math.sin(o.t * 2.4 + i) * 4; const t2 = SP(`M${x0 - 3},-24 Q${x0 - 4 + a},-12 ${x0 + a * 1.4},-2 Q${x0 + 4 + a * 1.6},-4 ${x0 + 3 + a},-8 Q${x0 + 3},-16 ${x0 + 3},-24Z`); V(t2, i % 2 ? '#5a2a7a' : '#6a3a8a', x0, -12, 6, 1.6); for (let k = 0; k < 3; k++) F(E(x0 + a * (k / 3), -18 + k * 5, 1, 1), '#e8b8e8'); }
  const hs = Math.sin(o.t * 2) * 4;
  V(SP(`M-10,-62 Q-28,-54 ${-30 + hs},-28 Q${-24 + hs},-16 ${-14 + hs * .6},-22 Q-18,-38 -8,-50Z`), hair, -16, -40, 20);
  const tor = SP('M-16,-56 Q0,-62 16,-56 Q20,-40 14,-24 Q0,-20 -14,-24 Q-20,-40 -16,-56Z'); V(tor, sk, 0, -40, 22);
  V(SP('M-15,-30 Q0,-24 15,-30 L15,-24 Q0,-18 -15,-24Z'), '#2a3a6a', 0, -26, 15, 1.4);
  for (const x of [-6, 6]) V(E(x, -44, 5, 4), '#3a4a7a', x, -44, 5, 1.2);
  limb(-15, -54, 1.8 + (cast ? -.8 : 0), 11, -.9, 10, 5, 4, 3.4, skd);
  g.save(); g.translate(1, -50); V(SP('M-5,0 Q0,-6 5,0 Q4,5 0,6 Q-4,5 -5,0Z'), '#f2d0a0', 0, 1, 5, 1.2); L(SP('M0,-4 L0,5 M-3,-1 L-2,4 M3,-1 L2,4'), dk('#f2d0a0', .3), .8); if (cast) glowB(0, 1, 16, 'rgba(255,220,120,.7)'); g.restore();
  g.save(); g.translate(2, -68); g.rotate(Math.sin(o.t * 1.6) * .05 - (cast ? .06 : 0) + (o.mood === 4 ? .22 : 0)); g.scale(1.15, 1.15);
  V(SP('M-10,-2 Q-11,-13 1,-13 Q12,-12 12,-2 Q13,8 8,11 Q2,13 -4,11 Q-10,8 -10,-2Z'), sk, 1, -1, 13);
  V(SP('M-12,6 Q-15,-14 1,-15 Q14,-14 12,-2 Q4,-10 -2,-8 Q-8,-2 -7,12Z'), hair, 0, -4, 13);
  for (const [x, y] of [[-10, -12], [4, -15], [11, -7], [-12, 0]]) L(SP(`M${x},${y} q2,-4 0,-8`), hair, 2.2);
  eyesX(o, sk, [[0, -2, 3.2, 1], [6.6, -2.2, 2.6, -1]], 'slit', '#f2c040'); browsX(o, [[0, -6.6, 5.8, 1], [6.6, -6.4, 4.6, -1]], '#1e3a2a', 2, 'arch');
  F(E(0, -3.6, 3.8, 1.6), 'rgba(40,60,120,.35)'); V(SP('M6,-2 Q12,2 9,5 Q7,5 6,3Z'), dk(sk, .06), 8, 1, 3, 1); F(E(-4, 6, .9, .9), '#2a3a5a');
  mouthX(o, 4, 6.4, 7, 'smirk', { lips: '#2a3a8a' });
  g.restore();
  const h = limb(15, -54, -.2 - u * .9, 11, -.4, 10, 5, 4, 3.4, sk);
  g.save(); g.translate(h[0], h[1]); seg(0, 18, 0, -26, 2.4, '#c8a85a'); for (const x of [-5, 0, 5]) V(PL([x - 1.8, -26, x, -35, x + 1.8, -26]), '#c8a85a', x, -29, 3, 1); L(SP('M-5,-26 L5,-26'), '#c8a85a', 2.4); if (cast) glowB(0, -30, 14, 'rgba(120,255,200,.6)'); g.restore();
  V(E(h[0], h[1], 3.6, 3.6), sk, h[0], h[1], 3.6, 1.2);
  g.restore();
}
Object.assign(DRAW, {
  scimmie: grp(monkeyB, [[-40, 8, .86, 1], [38, -10, .9, 2], [0, 0, 1, 0]]),
  matrigna(o) { for (const [ox, s2, v] of [[-32, .92, 0], [32, .92, 1]]) { g.save(); g.translate(ox, 2); g.scale(s2, s2); sorellaB(Object.assign({}, o, { t: o.t + v + 1, ph: o.ph + v + 1 }), v); g.restore(); } matrignaB(o); },
  reginacuori(o) { for (const [ox, s2, v] of [[-34, .9, 0], [34, .9, 1]]) { g.save(); g.translate(ox, 0); g.scale(s2, s2); cartaB(Object.assign({}, o, { t: o.t + v + 1, ph: o.ph + v + 1 }), v); g.restore(); } reginaB(o); },
  gothel: gothelB, omino: ominoB, stregamare: stregamareB
});
// ---------- gruppo 6: altri epici ----------
function rockB(x, y, r) { V(SP(`M${x - r},${y} Q${x - r},${y - r} ${x - r * .2},${y - r * 1.05} Q${x + r},${y - r * .9} ${x + r},${y - r * .1} Q${x + r * .9},${y + r * .9} ${x},${y + r * .9} Q${x - r * .9},${y + r * .8} ${x - r},${y}Z`), '#8a8494', x, y, r); L(SP(`M${x - r * .4},${y - r * .5} L${x},${y} L${x + r * .3},${y - r * .2}`), '#5a5464', 1.2); F(E(x + r * .2, y + r * .3, r * .3, r * .2), 'rgba(90,140,70,.6)'); }
function ciclopeD(o) {                                          // il Ciclope: gigante muscoloso, un occhio solo enorme, monociglio, perizoma di pelliccia, masso sopra la testa
  const sk = '#d8a27a', skd = dk(sk, .28), u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 4.4), sw = Math.sin(o.ph), hold = o.atk < 0 || o.atk < .55;
  const dl = u > 0 ? -u * .5 : u < 0 ? -u * 1.8 : Math.sin(o.t * 1.4) * .05;
  for (const [x, off, c] of [[-10, Math.PI, skd], [10, 0, sk]]) { const f = legB(x, -44, 20, 20, 11, 8, 7, o, off, c, .45); V(SP(`M${f[0] - 8},${f[1] - 4} Q${f[0] + 8},${f[1] - 6} ${f[0] + 14},${f[1]} L${f[0] - 8},${f[1]}Z`), c, f[0] + 3, f[1] - 2, 10, 1.8); L(SP(`M${f[0] - 6},${f[1] - 3} l12,-2`), '#7a4a2a', 2); }
  g.save(); g.translate(0, b); g.rotate(.06 + w * .06 + sw * .03 * w);
  const bh = limb(-24, -100, -1.9 + dl, 22, .3, 20, 11, 8, 7, skd);
  const tor = SP('M-28,-102 Q0,-118 28,-100 Q34,-80 22,-60 Q14,-44 0,-42 Q-14,-44 -22,-60 Q-34,-80 -28,-102Z'); V(tor, sk, 0, -78, 38);
  g.save(); g.clip(tor); L(SP('M0,-100 L0,-60 M-14,-84 Q-6,-78 0,-84 Q6,-78 14,-84 M-10,-70 Q0,-66 10,-70 M-8,-60 Q0,-56 8,-60'), skd, 1.8); F(E(-10, -94, 10, 6), 'rgba(255,255,255,.12)'); g.restore();
  V(SP('M-24,-50 L24,-50 L26,-34 L14,-26 L4,-34 L-6,-24 L-16,-34 L-26,-30Z'), '#8a6a4a', 0, -38, 26); for (const [x, y] of [[-16, -42], [-4, -44], [10, -40]]) F(E(x, y, 3, 1.6), '#5a3a20');
  g.save(); g.translate(4, -124); g.rotate(Math.sin(o.t * 1.6) * .05 + (o.mood === 3 ? -.1 : o.mood === 4 ? .22 : 0)); g.scale(1.1, 1.1);
  for (const sx of [-1, 1]) V(E(sx * 13, 0, 4, 5.6), skd, sx * 13, 0, 4, 1.4);
  const hd = SP('M-13,-2 Q-14,-18 0,-19 Q14,-18 14,-2 Q16,10 8,15 Q0,18 -8,15 Q-15,10 -13,-2Z'); V(hd, sk, 0, -2, 17);
  L(SP('M-3,-18 q2,-5 5,-4'), '#3a2414', 2);
  const bl = o.blink < .5, ey = -5; if (o.mood === 4) L(SP('M-7,-7 Q0,-3 7,-7 Q0,-4 -7,-2'), INK, 2.4); else { const p = E(0, ey, 9, bl ? 1.2 : 8); L(p, INK, 2.6); F(p, '#fffdf4'); if (!bl) { g.save(); g.clip(p); F(E(2, ey + 1, 5, 5), '#c83a2a'); F(E(2.4, ey + 1, 2.6, 2.6), INK); F(E(-1.6, ey - 3, 1.8, 1.8), '#fff'); for (const a of [2.6, 3.4, .3]) L(SP(`M${Math.cos(a) * 9},${ey + Math.sin(a) * 8} l${-Math.cos(a) * 3},${-Math.sin(a) * 3}`), 'rgba(220,40,40,.6)', 1); g.restore(); } }
  browsX(o, [[0, ey - 11, 20, 1]], '#3a2414', 4.4, 'thick');
  V(SP('M-3,2 Q0,0 4,2 L5,7 Q0,9 -4,7Z'), lt(sk, .05), 0, 5, 5, 1.4);
  mouthX(o, 0, 11, 14, 'frown'); for (const x of [-5, 4]) V(SP(`M${x - 1.8},13 L${x},7 L${x + 1.8},13Z`), '#efe6cc', x, 10, 3, 1.1);
  g.restore();
  const fh = limb(24, -100, -1.3 + dl, 22, -.3, 20, 11, 8, 7, sk);
  if (hold) rockB((bh[0] + fh[0]) / 2, Math.min(bh[1], fh[1]) - 16, 23);
  V(E(fh[0], fh[1], 7, 7), sk, fh[0], fh[1], 7, 1.6); V(E(bh[0], bh[1], 7, 7), skd, bh[0], bh[1], 7, 1.6);
  g.restore();
}
function senzatestaD(o) {                                       // il Cavaliere senza Testa: cavallo nero impennato, mantello a brandelli, niente testa, zucca infuocata in mano
  const hr = '#1e1a26', hr2 = '#2e2838', cl = '#2a1a3a', u = o.u, w = o.walking ? 1 : 0, p = o.ph * 1.5, gal = w ? Math.sin(p) : Math.sin(o.t * 1.4) * .2, rear = u > 0 ? u * .25 : 0, hold = o.atk < 0 || o.atk < .5;
  g.save(); g.translate(0, w ? -Math.abs(Math.sin(p)) * 5 : 0); g.rotate(-rear);
  const hl = (x, off, col, front) => { const a = (w ? Math.sin(p + off) * .7 : .1) + (front && rear ? -1.2 * rear * 4 : 0), kx = x + Math.sin(a) * 14, ky = -30 + (front && rear ? -6 : 0), fx = kx + Math.sin(a + (front ? -.6 : .5)) * 14, fy = ky + Math.cos(a + (front ? -.6 : .5)) * 14 + 16;
    taper(x, -44, kx, ky, 6, 3.4, col); taper(kx, ky, fx, Math.min(fy, 0), 3.4, 2.6, col); V(SP(`M${fx - 3},${Math.min(fy, 0) - 3} L${fx + 3},${Math.min(fy, 0) - 3} L${fx + 4},${Math.min(fy, 0) + 1} L${fx - 4},${Math.min(fy, 0) + 1}Z`), '#5a5060', fx, Math.min(fy, 0), 3, 1); };
  hl(-24, 0, dk(hr, .1), 0); hl(16, Math.PI * .6, dk(hr, .1), 1);
  const tw = Math.sin(o.t * 4) * 6; V(SP(`M-32,-50 Q-48,${-46 + tw} -50,${-28 + tw} Q-44,${-36 + tw * .6} -40,${-30 + tw} Q-40,-42 -30,-44Z`), '#3a3448', -40, -40, 10, 1.6);
  const body = SP('M-34,-50 Q-30,-62 -10,-62 Q10,-62 22,-58 Q30,-52 26,-42 Q18,-34 0,-34 Q-24,-34 -32,-40 Q-36,-44 -34,-50Z'); V(body, hr, -4, -48, 32);
  g.save(); g.clip(body); F(E(-8, -58, 20, 4), 'rgba(140,120,200,.25)'); g.restore();
  hl(-18, Math.PI, hr, 0); hl(20, Math.PI * 1.6, hr, 1);
  g.save(); g.translate(22, -60); g.rotate(-.5 - rear * 1.2 + gal * .06);
  V(SP('M-6,4 L4,-24 L14,-22 L10,6Z'), hr, 4, -8, 12); for (let i = 0; i < 4; i++) V(SP(`M${2 + i * 2},${-20 + i * 6} Q${-6 + Math.sin(o.t * 6 + i) * 3},${-16 + i * 6} ${-8 + Math.sin(o.t * 6 + i) * 4},${-10 + i * 6} L${2 + i * 2},${-14 + i * 6}Z`), '#4a2a5a', -2, -14 + i * 6, 5, 1.2);
  V(SP('M2,-30 Q12,-34 22,-26 Q26,-20 20,-16 L6,-18 Q0,-22 2,-30Z'), hr, 12, -24, 12); V(PL([4, -30, 6, -40, 10, -30]), hr2, 6, -34, 4, 1.2);
  F(E(10, -26, 2.4, 1.6), '#ff3a2a', '#ff3a2a'); F(E(22, -21, 1.2, 1), '#000'); if (o.mood >= 2) for (let i = 0; i < 2; i++) { const k = (o.t * 2 + i / 2) % 1; g.save(); g.globalAlpha = 1 - k; F(E(24 + k * 8, -20 - k * 4, 2 + k * 3, 1.6 + k * 2), 'rgba(200,190,220,.7)'); g.restore(); }
  g.restore();
  g.save(); g.translate(-2, -62); g.rotate(-.05 + gal * .05);
  const cw = Math.sin(o.t * 5) * 4; V(SP(`M-6,-36 Q-24,-28 ${-36 + cw},-10 L${-30 + cw},-6 L${-24 + cw},-12 L${-18 + cw},-2 L${-12 + cw},-10 L-4,-4Z`), cl, -16, -18, 18);
  taper(-2, -6, -8, 4, 4, 3.4, '#2a2230'); taper(4, -6, 10, 4, 4, 3.4, '#2a2230');
  V(SP('M-8,-34 Q0,-40 8,-34 L9,-8 Q0,-4 -9,-8Z'), '#2a2230', 0, -22, 14); L(SP('M-8,-14 L9,-14'), '#5a4a3a', 2.4);
  V(SP('M-6,-36 Q0,-42 6,-36 L6,-32 Q0,-36 -6,-32Z'), cl, 0, -36, 6, 1.4); F(E(0, -37, 4, 1.6), '#3a0e14');
  for (let i = 0; i < 3; i++) { const k = (o.t * 1.6 + i / 3) % 1; g.save(); g.globalAlpha = (1 - k) * .6; F(E(Math.sin(k * 7 + i) * 2, -40 - k * 14, 2 + k * 3, 2 + k * 3), '#6a5a7a'); g.restore(); }
  limb(-6, -32, 1.6, 10, -.5, 9, 3.2, 2.6, 2.2, dk('#2a2230', .2));
  const h = limb(6, -32, (u > 0 ? -2 - u * .6 : u < 0 ? -.4 : -.5), 10, -.3, 9, 3.2, 2.6, 2.2, '#2a2230');
  if (hold) { const px = h[0] + 2, py = h[1] - 8; glowB(px, py, 18, 'rgba(255,150,40,.7)'); V(E(px, py, 8, 7), '#e8842a', px, py, 8, 1.6); L(SP(`M${px},${py - 7} Q${px - 3},${py} ${px},${py + 7} M${px - 4},${py - 6} Q${px - 8},${py} ${px - 4},${py + 6} M${px + 4},${py - 6} Q${px + 8},${py} ${px + 4},${py + 6}`), '#b85a1a', 1);
    F(PL([px - 5, py - 2, px - 2, py - 4, px - 2, py]), '#ffe07a', '#ffb030'); F(PL([px + 2, py - 4, px + 5, py - 2, px + 2, py]), '#ffe07a', '#ffb030'); F(SP(`M${px - 5},${py + 2} L${px + 5},${py + 2} L${px + 3},${py + 5} L${px},${py + 3} L${px - 3},${py + 5}Z`), '#ffe07a', '#ffb030');
    for (let i = 0; i < 3; i++) F(SP(`M${px - 4 + i * 4},${py - 6} Q${px - 6 + i * 4 + Math.sin(o.t * 9 + i) * 2},${py - 14} ${px - 3 + i * 4},${py - 18 - i % 2 * 3} Q${px - 1 + i * 4},${py - 12} ${px - 2 + i * 4},${py - 6}Z`), '#ff8a2a', '#ff6a1a'); }
  g.restore();
  g.restore();
}
function draculaD(o) {                                          // il Conte Dracula: alto ed elegante, mantello a ali di pipistrello col collo alto, capelli a punta sulla fronte, canini, occhi rossi
  const sk = '#d8d4e0', capeO = '#141018', capeI = '#8a1a2a', suit = '#1e1a26', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 2), sw = Math.sin(o.ph), open = u > 0 ? u : o.mood === 3 ? 1 : 0;
  g.save(); g.translate(0, b);
  const cw = Math.sin(o.t * 3) * 3, sp = open * 22;
  const cape = SP(`M-8,-92 Q${-24 - sp},-80 ${-28 - sp * 1.4},-46 L${-24 - sp},-40 L${-26 - sp * 1.2},-28 L${-18 - sp * .6},-22 Q-16,-4 ${-10 + cw},-2 L${12 + cw},-2 Q16,-20 ${18 + sp * .6},-22 L${24 + sp * 1.2},-28 L${22 + sp},-40 L${26 + sp * 1.4},-46 Q${22 + sp},-80 8,-92Z`);
  V(cape, capeO, 0, -50, 36); g.save(); g.clip(cape); F(SP(`M-6,-90 Q${-20 - sp},-70 ${-22 - sp * 1.2},-30 L${22 + sp * 1.2},-30 Q${20 + sp},-70 6,-90Z`), open > .2 ? capeI : dk(capeI, .4)); g.restore();
  for (const [x, off, c] of [[-4, Math.PI, '#141018'], [4, 0, '#1e1a26']]) { const f = legB(x, -40, 19, 19, 4, 3.2, 2.6, o, off, c, .5); V(SP(`M${f[0] - 3},${f[1] - 3} L${f[0] + 8},${f[1] - 2} L${f[0] + 8},${f[1]} L${f[0] - 3},${f[1]}Z`), '#0e0c12', f[0] + 2, f[1] - 1, 5, 1.2); }
  g.rotate(.03 + (w ? sw * .03 : 0) + (u < 0 ? .16 * -u : 0));
  const tor = SP('M-10,-88 Q0,-92 10,-88 L9,-42 Q0,-38 -9,-42Z'); V(tor, suit, 0, -65, 16);
  F(SP('M-3,-88 L3,-88 L4,-70 L0,-66 L-4,-70Z'), '#f4f0ea'); V(SP('M-2,-86 L2,-86 L1,-80 L-1,-80Z'), capeI, 0, -83, 2, 1); V(E(0, -72, 3, 3), '#c8302a', 0, -72, 3, 1); L(SP('M-3,-80 L0,-72 L3,-80'), '#f2c14e', 1.2);
  V(SP('M-16,-90 Q-20,-106 -10,-112 L-6,-96Z'), capeO, -12, -100, 8, 1.6); V(SP('M16,-90 Q20,-106 10,-112 L6,-96Z'), capeO, 12, -100, 8, 1.6); F(SP('M-14,-92 Q-17,-104 -10,-108 L-7,-96Z'), capeI);
  limb(-8, -86, 1.7 - open * 1.2, 12, -.4, 11, 3.2, 2.6, 2.2, suit);
  g.save(); g.translate(2, -100); g.rotate(Math.sin(o.t * 1.5) * .04 + (o.mood === 3 ? -.1 : o.mood === 4 ? .22 : 0) + (u < 0 ? .2 * -u : 0));
  const hd = SP('M-7,-6 Q-8,-14 1,-15 Q9,-14 9,-5 Q9,4 6,9 Q2,12 0,12 Q-3,11 -5,7 Q-7,2 -7,-6Z'); V(hd, sk, 1, -2, 11);
  V(SP('M-8,-2 Q-10,-16 1,-17 Q11,-16 10,-6 Q6,-11 4,-11 L1,-7 L-2,-11 Q-6,-10 -6,-2Z'), '#0e0c18', 1, -10, 10); F(E(-2, -14, 3, 1, -.3), 'rgba(200,200,255,.35)');
  V(PL([-8, -4, -14, -10, -8, 2]), sk, -10, -3, 4, 1.2);
  eyesX(o, sk, [[0, -3, 2.6, 1], [6, -3.2, 2.2, -1]], 'almond', '#e0202a'); browsX(o, [[0, -7.4, 5.4, 1], [6, -7.2, 4.4, -1]], '#0e0c18', 1.8, 'arch');
  F(E(0, -4.4, 3.4, 1.4), 'rgba(80,40,90,.3)'); V(PL([5, -3, 10, 3, 5, 3]), sk, 7, 1, 3, 1);
  mouthX(o, 3.4, 6, 6, 'snarl'); if (o.mood <= 1) for (const x of [1.6, 5]) F(PL([x, 6.2, x + 1.2, 6.2, x + .6, 9]), '#fffdf4');
  g.restore();
  const h = limb(8, -86, .3 - 1.6 * u - open * .6, 12, -.4, 11, 3.2, 2.6, 2.2, suit); for (const t of [-.4, 0, .4]) { g.save(); g.translate(h[0], h[1]); g.rotate(h[2] + t); taper(0, 0, 6, 0, 1, .7, sk, 1); g.restore(); } V(E(h[0], h[1], 2.6, 2.6), sk, h[0], h[1], 3, 1.2);
  g.restore();
}
function medusaD(o) {                                           // la Medusa: coda di serpente al posto delle gambe, capelli di serpenti vivi, corazza di bronzo, occhi che pietrificano
  const sk = '#a8c890', sn = '#4f8a3a', snb = '#d8d890', br = '#c8903a', u = o.u, w = o.walking ? 1 : 0, cast = o.mood === 2 || o.mood === 3;
  const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16, x = -4 - t * 34 + Math.sin(t * 5 + o.t * 3 * (w ? 2 : 1)) * 5 * t, y = -36 + t * 34 + Math.sin(t * 3) * 2; pts.push([x, Math.min(y, -2 - t * 2), 9 - t * 6]); }
  const tail = new Path2D(); pts.forEach((q, i) => i ? tail.lineTo(q[0], q[1] - q[2]) : tail.moveTo(q[0], q[1] - q[2])); for (let i = 16; i >= 0; i--) tail.lineTo(pts[i][0], pts[i][1] + pts[i][2]); tail.closePath();
  V(SP('M-12,-12 Q4,-20 18,-10 Q20,0 6,0 L-16,0 Q-20,-6 -12,-12Z'), sn, 0, -6, 16); V(tail, sn, -20, -20, 26);
  g.save(); g.clip(tail); for (let i = 1; i < 16; i++) L(SP(`M${pts[i][0]},${pts[i][1] + pts[i][2] * .2} L${pts[i][0]},${pts[i][1] + pts[i][2]}`), snb, 1.6); g.restore();
  g.save(); g.translate(0, w ? -Math.abs(Math.sin(o.ph)) * 2 : 0); g.rotate(-.04 + (u > 0 ? -.08 * u : .12 * -u));
  taper(0, -14, 2, -40, 10, 8, sn);
  const tor = SP('M-9,-68 Q0,-72 9,-68 L8,-40 Q0,-36 -8,-40Z'); V(tor, sk, 0, -54, 14);
  V(SP('M-9,-62 Q0,-56 9,-62 L8,-50 Q0,-46 -8,-50Z'), br, 0, -56, 9, 1.6); for (const x of [-3, 3]) L(E(x, -56, 3, 2.6), dk(br, .35), 1);
  V(SP('M-9,-44 L9,-44 L10,-38 L-10,-38Z'), br, 0, -41, 10, 1.4);
  const bh = limb(-7, -64, 2.0 + Math.sin(o.t * 1.6) * .1, 10, -.6, 9, 2.8, 2.2, 1.8, dk(sk, .2));
  g.save(); g.translate(1, -80); g.rotate(Math.sin(o.t * 1.6) * .05 + (o.mood === 4 ? .22 : 0)); g.scale(1.1, 1.1);
  const snake = (sx, sy, a, l, ph) => { const p2 = []; for (let i = 0; i <= 6; i++) { const k = i / 6, aa = a + Math.sin(o.t * 4 + ph + k * 3) * .4 * k; p2.push([sx + Math.cos(aa) * l * k + Math.sin(o.t * 3 + ph) * 2 * k, sy + Math.sin(aa) * l * k]); }
    const s = SP('M' + p2.map(q => q.join(',')).join(' L')); L(s, dk(sn, .6), 5.4); L(s, sn, 3.4); const e = p2[6], e2 = p2[5], ha = Math.atan2(e[1] - e2[1], e[0] - e2[0]); g.save(); g.translate(e[0], e[1]); g.rotate(ha); V(E(1.5, 0, 3.6, 2.6), sn, 1.5, 0, 3, 1.2); F(E(2, -1, .8, .8), '#ffd02a'); if (Math.sin(o.t * 5 + ph) > .5) L(SP('M5,0 l3,0 l1,-1 m-1,1 l1,1'), '#e8384a', .8); g.restore(); };
  for (const [sx, sy, a, l, ph] of [[-8, -6, -2.6, 16, 0], [-6, -11, -2.1, 15, 1], [-1, -13, -1.7, 14, 2], [5, -12, -1.3, 13, 3], [-10, 0, -2.9, 14, 4], [-9, 6, 2.8, 12, 5]]) snake(sx, sy, a, l, ph);
  V(SP('M-7,-4 Q-8,-13 1,-13 Q9,-12 9,-3 Q9,7 2,10 Q-6,8 -7,-4Z'), sk, 1, -2, 10);
  eyesX(o, sk, [[0, -3, 2.8, 1], [6.2, -3.2, 2.3, -1]], cast ? 'glow' : 'slit', cast ? '#fff36a' : '#ffd02a'); browsX(o, [[0, -7.2, 5.4, 1], [6.2, -7, 4.4, -1]], '#2a4a2a', 1.6, 'arch');
  V(PL([5, -2, 10, 3, 5, 3]), sk, 7, 1, 3, 1); mouthX(o, 3.6, 6.4, 5.4, 'snarl', { lips: '#3a5a2a' });
  g.restore();
  const h = limb(7, -64, -.3 - u * .6 - (cast ? .5 : 0), 10, -.4, 9, 2.8, 2.2, 1.8, sk); if (cast) glowB(h[0], h[1], 14, 'rgba(255,240,120,.6)');
  g.restore();
  if (cast) { g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(10, -84, 90, -70); gr.addColorStop(0, 'rgba(255,240,120,.5)'); gr.addColorStop(1, 'rgba(255,240,120,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(8, -86); g.lineTo(90, -100); g.lineTo(90, -60); g.closePath(); g.fill(); g.restore(); }
}
function pescecaneD(o) {                                        // il Pescecane di Pinocchio: enorme, schiena scura, pancia chiara, bocca gigante piena di denti, occhietto, nuota su un'onda
  const bk = '#3a4a6a', bel = '#d8dce8', u = o.u, w = o.walking ? 1 : 0, sw = Math.sin(o.t * 2 + (w ? o.ph : 0)), open = o.mood === 3 ? .9 : o.mood === 2 ? .3 : Math.max(0, Math.sin(o.t * .7) - .85) * 3;
  const wave = (y, a, c) => { const p = SP(`M-70,0 Q-50,${y + Math.sin(o.t * 3 + a) * 3} -30,${y + 4} Q-10,${y - 4 + Math.sin(o.t * 3 + a + 1) * 3} 10,${y + 4} Q30,${y - 4 + Math.sin(o.t * 3 + a + 2) * 3} 50,${y + 4} Q60,${y} 70,0Z`); V(p, c, 0, y / 2, 60, 1.8); };
  wave(-10, 0, '#2a6a9a');
  g.save(); g.translate(0, -20 + sw * 3); g.rotate(sw * .04 + (u > 0 ? -.06 * u : .08 * -u));
  const tl = SP(`M-50,-6 Q-64,${-16 + sw * 6} -76,${-28 + sw * 8} Q-72,${-10 + sw * 4} -78,${6 + sw * 4} Q-64,${2 + sw * 3} -50,4Z`); V(tl, bk, -64, -6, 16);
  V(SP('M-8,-28 Q4,-50 14,-52 Q12,-40 14,-28Z'), bk, 6, -38, 12);
  const body = SP('M-54,-6 Q-50,-30 -10,-32 Q30,-34 50,-20 Q58,-12 56,-4 L50,6 Q20,14 -10,12 Q-46,10 -54,-6Z'); V(body, bk, 0, -10, 52);
  g.save(); g.clip(body); F(SP('M-54,0 Q-20,14 50,4 L56,14 L-56,14Z'), bel); for (let i = 0; i < 5; i++) L(SP(`M${-40 + i * 9},2 Q${-38 + i * 9},8 ${-42 + i * 9},12`), dk(bel, .2), 1.2); g.restore();
  V(SP('M-6,4 Q-14,12 -20,20 Q-10,16 0,8Z'), dk(bk, .15), -10, 12, 8, 1.6);
  g.save(); g.translate(28, -8);
  g.save(); g.rotate(open * .5); const jaw = SP('M-6,4 L32,6 Q30,12 18,14 Q0,14 -6,8Z'); V(jaw, bel, 12, 9, 20, 2); for (let x = 0; x < 30; x += 4) F(PL([x, 5, x + 2, 0, x + 4, 5]), '#fffdf4'); g.restore();
  if (open > .1) { F(SP(`M-4,2 L34,${2 - open * 6} L30,${8 + open * 18} L-4,8Z`), '#4a0e1a'); F(E(10, 6 + open * 8, 10, 3 + open * 4), '#a82a3a'); }
  g.save(); g.rotate(-open * .3); V(SP('M-10,-22 Q16,-26 34,-6 Q36,0 32,3 L-6,4Z'), bk, 12, -8, 24); for (let x = 2; x < 32; x += 4) F(PL([x, 2.4, x + 2, 8, x + 4, 2.4]), '#fffdf4'); L(SP('M-4,3 L33,2'), INK, 1.6);
  eyesX(o, bk, [[10, -12, 3, 1]], 'beady', INK); browsX(o, [[10, -17, 7, 1]], '#1a2030', 2.6, 'thick');
  for (const x of [-4, -1, 2]) L(SP(`M${x},-6 q1,4 0,8`), dk(bk, .4), 1.2);
  g.restore(); g.restore();
  g.restore();
  wave(-4, 2, '#3a8ac8'); for (let i = 0; i < 4; i++) { const k = (o.t + i / 4) % 1; g.save(); g.globalAlpha = 1 - k; F(E(-40 + i * 26 + k * 6, -6 - k * 14, 2, 2), '#e8f8ff'); g.restore(); }
}
function alberichD(o) {                                         // Alberich: nano curvo e avido, sacco di monete più grande di lui, elmo d'oro con le ali, barba rossa, anello che brilla
  const sk = '#e8b890', tun = '#4a5a3a', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 3), sw = Math.sin(o.ph), gold = '#f2c14e';
  g.save(); g.translate(0, b); g.rotate(.2);
  V(SP('M-30,-36 Q-36,-58 -20,-66 Q-6,-70 2,-58 Q6,-44 -2,-32 Q-14,-26 -30,-36Z'), '#a8845a', -16, -48, 22); L(SP('M-18,-66 Q-10,-62 -4,-66'), '#6a4a2a', 2); for (const [x, y] of [[-20, -50], [-12, -42], [-24, -40]]) { V(E(x, y, 2.6, 2.6), gold, x, y, 3, 1); } F(E(-6, -66, 3, 3), gold, '#ffe060');
  g.restore();
  for (const [x, off, c] of [[-4, Math.PI, dk('#5a4030', .2)], [5, 0, '#5a4030']]) { const f = legB(x, -18, 8, 8, 4.6, 3.6, 3, o, off, c, .7); V(SP(`M${f[0] - 3},${f[1] - 3} Q${f[0] + 6},${f[1] - 5} ${f[0] + 8},${f[1]} L${f[0] - 3},${f[1]}Z`), '#2a1a14', f[0] + 2, f[1] - 1, 5, 1.2); }
  g.save(); g.translate(0, b); g.rotate(.28 + w * .08 + (u > 0 ? -.1 * u : .14 * -u));
  limb(-6, -32, -2.3, 8, -.9, 7, 3.6, 3, 2.6, dk(sk, .2));
  const bd = SP('M-8,-36 Q2,-40 10,-34 Q14,-24 10,-16 Q0,-12 -10,-16 Q-12,-26 -8,-36Z'); V(bd, tun, 0, -26, 14); F(SP('M-11,-20 L11,-20 L11,-16 L-11,-16Z'), '#3a2a1a');
  g.save(); g.translate(6, -44); g.rotate(-.2 + Math.sin(o.t * 2.4) * .06 + (o.mood === 3 ? -.12 : o.mood === 4 ? .22 : 0)); g.scale(1.1, 1.1);
  V(E(0, 0, 9, 8.6), sk, 0, 0, 9);
  const beard = SP(`M-9,0 Q-12,12 -4,18 Q2,${22 + Math.sin(o.t * 3)} 6,17 Q12,14 12,4 Q6,6 1,5 Q-4,6 -9,0Z`); V(beard, '#c84a1a', 1, 10, 11, 1.6); L(SP('M-4,6 Q-2,12 -4,16 M4,8 Q6,12 5,16'), dk('#c84a1a', .3), 1);
  eyesX(o, sk, [[-1, -2, 2.8, 1], [5.6, -2.2, 2.3, -1]], 'lidded', '#5a3a1a'); browsX(o, [[-1, -6, 5.6, 1], [5.6, -6, 4.4, -1]], '#c84a1a', 2.2, 'bushy');
  V(E(8, 2, 3.6, 3), dk(sk, .06), 8, 2, 3, 1.2); mouthX(o, 3, 8, 6, 'grin');
  V(SP('M-10,-2 Q-11,-13 1,-14 Q12,-13 11,-2 Q0,-6 -10,-2Z'), gold, 0, -8, 12); V(E(1, -14, 2.4, 2.4), gold, 1, -14, 2, 1);
  for (const sx of [-1, 1]) V(SP(`M${sx * 9},-6 Q${sx * 18},-14 ${sx * 20},-24 Q${sx * 14},-18 ${sx * 13},-16 Q${sx * 14},-12 ${sx * 8},-9Z`), '#f4f0ea', sx * 14, -14, 7, 1.4);
  g.restore();
  const h = limb(6, -32, .4 - 1.6 * u, 8, -.6, 7, 3.6, 3, 2.6, sk); V(E(h[0], h[1], 3.6, 3.6), sk, h[0], h[1], 3.6, 1.2);
  g.save(); g.strokeStyle = gold; g.lineWidth = 1.8; g.beginPath(); g.arc(h[0] + 1, h[1] - 1, 2, 0, 7); g.stroke(); g.restore(); glowB(h[0] + 1, h[1] - 1, 8 + Math.sin(o.t * 5) * 2, 'rgba(255,220,80,.7)');
  g.restore();
}
function trollspD(o) {                                          // Troll dello Specchio: diavoletto magrissimo argentato, orecchie a punta, alucce, sorriso storto, scheggia di specchio
  const sk = '#b8bcd0', skd = dk(sk, .28), u = o.u, f = Math.sin(o.t * 14), fly = -40 + Math.sin(o.t * 2.6) * 5;
  g.save(); g.translate(u < 0 ? -u * 8 : 0, fly); g.rotate(.18 + (u > 0 ? -.12 * u : .2 * -u));
  const wing = (a, col) => { g.save(); g.translate(-4, -26); g.rotate(a); V(SP('M0,0 Q-8,-14 -18,-14 Q-14,-8 -16,-3 Q-10,-4 -9,2 Q-4,0 0,4Z'), col, -8, -5, 10, 1.6); g.restore(); };
  wing(-.2 + f * .4, '#7a7a9a');
  const tl = SP(`M-4,-12 Q-16,-4 -18,${-14 + Math.sin(o.t * 4) * 4} Q-20,-24 -12,-26`); L(tl, dk(sk, .7), 3.6); L(tl, sk, 1.8);
  for (const [x, c] of [[-2, skd], [3, sk]]) { const a = Math.sin(o.t * 3 + x) * .3; const kx = x + 4 + Math.sin(a) * 4; taper(x, -12, kx, -2, 2.4, 1.6, c); taper(kx, -2, kx - 3, 8, 1.6, 1.2, c); }
  limb(-4, -26, 2.0, 9, -.8, 8, 2, 1.6, 1.3, skd);
  const bd = SP('M-5,-28 Q2,-32 6,-26 Q8,-18 5,-12 Q0,-10 -4,-12 Q-7,-20 -5,-28Z'); V(bd, sk, 0, -20, 10); for (const y of [-24, -20, -16]) L(SP(`M-3,${y} Q1,${y + 1} 5,${y}`), skd, .8);
  g.save(); g.translate(4, -38); g.rotate(Math.sin(o.t * 2.6) * .08 + (o.mood === 3 ? -.12 : o.mood === 4 ? .22 : 0));
  for (const [sx, c] of [[-1, skd], [1, sk]]) V(SP(`M${sx * 6},-2 L${sx * 18},-14 L${sx * 9},2Z`), c, sx * 10, -5, 6, 1.4);
  const hd = SP('M-8,-2 Q-9,-11 0,-12 Q10,-11 10,-2 Q11,6 4,12 Q0,14 -4,11 Q-9,6 -8,-2Z'); V(hd, sk, 1, -1, 11);
  for (const sx of [-1, 1]) V(SP(`M${sx * 3},-10 Q${sx * 5},-18 ${sx * 2},-22 Q${sx * 7},-16 ${sx * 6},-9Z`), '#8a8ab0', sx * 4, -15, 4, 1.2);
  eyesX(o, sk, [[-1, -2, 3.2, 1], [6, -2.4, 2.6, -1]], 'almond', '#5ae0ff'); browsX(o, [[-1, -6.6, 5.4, 1], [6, -6.4, 4.4, -1]], '#3a3a5a', 1.8, 'arch');
  mouthX(o, 3, 6, 9, 'smirk'); V(PL([2, 10, 4, 15, 6, 10]), skd, 4, 12, 2, 1);
  g.restore();
  const h = limb(5, -26, .2 - u * 1.2, 9, -.6, 8, 2, 1.6, 1.3, sk);
  g.save(); g.translate(h[0], h[1]); g.rotate(-.4 + Math.sin(o.t * 2) * .1); const sh = PL([0, -2, 12, -10, 16, -4, 8, 4]); const gr = g.createLinearGradient(0, -10, 16, 4); gr.addColorStop(0, '#e8f4ff'); gr.addColorStop(.5, '#8ab8e8'); gr.addColorStop(1, '#f4faff'); L(sh, '#3a4a6a', 2.4); g.fillStyle = gr; g.fill(sh); F(PL([4, -3, 10, -7, 9, -5]), '#fff'); glowB(10, -4, 10, 'rgba(170,230,255,.5)'); g.restore();
  wing(-.5 - f * .5, '#9a9abf');
  g.restore();
}
function mordredD(o) {                                          // Mordred: cavaliere traditore, armatura nera spigolosa, spallacci a punta, elmo con le corna e la fessura rossa, mantello rosso, spada d'ombra
  const ar = '#2e2a38', ar2 = '#4a4458', cp = '#8a1a2a', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 3), sw = Math.sin(o.ph), cw = Math.sin(o.t * 4 + o.ph) * 4;
  g.save(); g.translate(0, b); V(SP(`M-10,-82 Q-28,-60 ${-30 + cw},-18 L${-24 + cw},-14 L${-20 + cw},-20 L${-14 + cw},-12 L-6,-40Z`), cp, -16, -46, 28); g.restore();
  for (const [x, off, c] of [[-6, Math.PI, dk(ar, .2)], [6, 0, ar]]) { const f = legB(x, -42, 19, 19, 7, 5.4, 4.4, o, off, c, .5); V(SP(`M${f[0] - 5},${f[1] - 4} L${f[0] + 9},${f[1] - 3} L${f[0] + 11},${f[1]} L${f[0] - 5},${f[1]}Z`), ar2, f[0] + 3, f[1] - 2, 7, 1.4); }
  g.save(); g.translate(0, b); g.rotate(.06 + w * .06 + (u > 0 ? -.1 * u : .14 * -u));
  const hb = limb(-12, -80, 1.6 + sw * .4 * w, 13, -.5, 12, 6, 4.6, 4, dk(ar, .2));
  const tor = SP('M-16,-84 Q0,-90 16,-84 L14,-56 L8,-44 L-8,-44 L-14,-56Z'); V(tor, ar, 0, -66, 24);
  g.save(); g.clip(tor); L(SP('M0,-86 L0,-46 M-12,-70 L0,-64 L12,-70'), ar2, 1.6); F(SP('M-4,-76 L4,-76 L6,-66 L0,-60 L-6,-66Z'), cp); g.restore();
  V(SP('M-12,-46 L12,-46 L14,-38 L8,-32 L0,-38 L-8,-32 L-14,-38Z'), ar2, 0, -40, 14, 1.6);
  g.save(); g.translate(2, -98); g.rotate(Math.sin(o.t * 1.4) * .04 + (o.mood === 3 ? -.1 : o.mood === 4 ? .22 : 0));
  for (const sx of [-1, 1]) V(SP(`M${sx * 8},-8 Q${sx * 18},-14 ${sx * 16},-26 Q${sx * 12},-16 ${sx * 6},-14Z`), '#c8c4d0', sx * 12, -16, 6, 1.4);
  const hm = SP('M-10,-4 Q-11,-16 0,-17 Q11,-16 11,-4 L12,8 Q0,14 -11,8Z'); V(hm, ar, 0, -2, 15);
  F(SP('M0,-6 L12,-5 L12,-1 L0,-2Z'), '#0e0a12'); const gl = o.mood >= 2 ? 1 : .6 + Math.sin(o.t * 3) * .2; glowB(7, -3.6, 10 * gl, 'rgba(255,40,40,.7)'); F(E(4, -3.6, 1.6, 1), '#ff4a3a', '#ff2a2a'); F(E(9, -3.4, 1.4, .9), '#ff4a3a', '#ff2a2a');
  L(SP('M0,-16 L0,10'), ar2, 1.4); for (const y of [2, 5]) L(SP(`M4,${y} L11,${y}`), ar2, 1.2);
  g.restore();
  for (const [x, c] of [[-14, dk(ar, .15)], [14, ar]]) V(SP(`M${x - 9},-80 Q${x},-92 ${x + 9},-82 L${x + 12 * Math.sign(x)},-90 L${x + 6},-76 Q${x},-74 ${x - 9},-80Z`), c, x, -82, 10, 1.6);
  const h = limb(12, -80, .7 - 1.9 * u, 13, -.4, 12, 6, 4.6, 4, ar);
  atHand(h, -.5, () => { glowB(0, -26, 22, 'rgba(120,40,160,.45)'); V(SP('M-3,0 L-2.6,-44 L0,-52 L2.6,-44 L3,0Z'), '#3a3448', 0, -24, 26, 2); L(SP('M0,-4 L0,-44'), '#a070d0', 1.2); V(SP('M-10,-1 L10,-1 L12,-5 L-12,-5Z'), ar2, 0, -3, 10, 1.4); V(E(0, 6, 3, 3.4), cp, 0, 6, 3, 1.2); });
  V(E(h[0], h[1], 5, 5), ar, h[0], h[1], 5, 1.4);
  g.restore();
}
Object.assign(DRAW, { ciclope: ciclopeD, senzatesta: senzatestaD, dracula: draculaD, medusa: medusaD, pescecane: pescecaneD, alberich: alberichD, trollspecchio: trollspD, mordred: mordredD });
// ---------- gruppo 7 ----------
const clawsAt = (h, col, n = 3, l = 9) => { for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * .45; g.save(); g.translate(h[0], h[1]); g.rotate(h[2] + a); const c = PL([2, -1.8, l, 0, 2, 1.8]); F(c, '#fffdf4'); L(c, INK, .8); g.restore(); } V(E(h[0], h[1], 4.6, 4.2), col, h[0], h[1], 4.6, 1.6); };
function mannaroD(o) {                                          // Lupo Mannaro: bestione gobbo, spalle enormi, criniera ispida, pantaloni strappati, artigli, bava, occhi gialli accesi
  const fur = '#5a5260', fd = dk(fur, .3), bel = '#a8a0a0', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 4), sw = Math.sin(o.ph);
  g.save(); g.translate(-12, -52 + b); g.rotate(-.9 + Math.sin(o.t * 3) * .2); V(SP('M0,-4 Q-18,-16 -30,-8 Q-34,0 -26,4 Q-12,4 0,4Z'), fur, -14, -2, 14); g.restore();
  g.save(); g.translate(0, b); const hb = limb(-12, -88, 1.4 + sw * .6 * w + u * .5, 20, -.5, 18, 8, 5.6, 4.6, fd); clawsAt(hb, fd, 4, 11); g.restore();
  for (const [x, off, c] of [[-6, Math.PI, fd], [8, 0, fur]]) { const p2 = o.ph + off, a = w ? Math.sin(p2) * .6 : 0, kx = x + 10 + Math.sin(a) * 12, ky = -26, hx2 = kx - 10 + Math.sin(a) * 8, hy2 = -10, fx = hx2 + 3, fy = -(w ? Math.max(0, Math.cos(p2)) * 5 : 0);
    V(SP(`M${x - 8},-48 L${x + 8},-48 L${kx + 6},${ky + 4} L${kx - 2},${ky + 8} L${kx - 6},${ky}Z`), '#3a4a6a', x, -38, 10, 1.6); taper(kx - 2, ky + 4, hx2, hy2, 5, 3.4, c); taper(hx2, hy2, fx, fy, 3.4, 3, c); V(SP(`M${fx - 4},${fy - 3} Q${fx + 6},${fy - 6} ${fx + 12},${fy} L${fx - 4},${fy}Z`), c, fx + 3, fy - 1, 7, 1.6); for (const t of [6, 9, 12]) F(PL([fx + t, fy - 1, fx + t + 3, fy, fx + t, fy + 1]), '#fffdf4'); }
  g.save(); g.translate(0, b); g.rotate(.34 + w * .1 + (u > 0 ? -.1 * u : .16 * -u));
  const tor = SP('M-22,-90 Q0,-108 22,-92 Q26,-74 16,-58 Q8,-46 0,-44 Q-10,-44 -14,-54 Q-24,-70 -22,-90Z'); V(tor, fur, 0, -72, 32);
  g.save(); g.clip(tor); F(SP('M4,-90 Q20,-80 14,-56 Q6,-46 0,-50 Q10,-66 4,-90Z'), bel); L(SP('M2,-84 Q8,-78 4,-72 M6,-70 Q10,-64 6,-58'), dk(bel, .3), 1.4); g.restore();
  for (let i = 0; i < 7; i++) { const x = -20 + i * 5, y = -94 - Math.sin(i * .5) * 6; V(PL([x - 3, y + 4, x - 1, y - 8 - (i % 2) * 3, x + 3, y + 4]), fd, x, y - 2, 4, 1.2); }
  g.save(); g.translate(22, -96); g.rotate(-.1 + Math.sin(o.t * 2.2) * .05 + (o.mood === 3 ? -.22 : o.mood === 4 ? .22 : 0) + (w ? sw * .04 : 0)); g.scale(1.15, 1.15);
  V(PL([-8, -6, -8, -24, 0, -10]), fd, -5, -12, 8, 2); V(PL([0, -10, 6, -26, 10, -10]), fur, 5, -16, 8, 2); F(PL([3, -11, 6, -21, 8, -11]), '#a07a8a');
  V(SP('M-12,2 Q-14,-10 -2,-12 Q10,-12 12,-4 Q12,6 4,10 Q-6,12 -12,2Z'), fur, 0, -2, 13);
  const open = o.mood === 3 ? .7 : o.mood === 2 ? .3 : o.mood === 4 ? .3 : .12;
  g.save(); g.translate(8, 5); g.rotate(open); V(SP('M0,0 L24,1 Q21,7 8,7 Q0,6 0,0Z'), dk(fur, .12), 11, 3, 12, 2); for (const x of [5, 10, 15, 20]) F(PL([x, .5, x + 1.8, -4, x + 3.6, .5]), '#fffdf4'); g.restore();
  F(SP(`M8,5 L32,4 L${30 - open * 10},${7 + open * 18} L8,6Z`), '#5a1220'); if (open > .2) { L(SP(`M12,${6 + open * 8} q1,${6} 0,${10}`), 'rgba(220,240,255,.8)', 1.4); }
  V(SP('M4,-8 Q24,-9 33,-2 Q35,3 32,5 L8,6Z'), fur, 18, -1, 14);
  for (const x of [12, 17, 22, 27]) F(PL([x, 5, x + 1.8, 10, x + 3.6, 5]), '#fffdf4');
  V(E(33, -1, 3.4, 2.8), '#1c1a24', 33, -1, 3, 1.2);
  eyesX(o, fur, [[2, -4, 3.4, 1], [9, -4.6, 2.6, -1]], 'glow', '#ffd02a'); browsX(o, [[2, -9, 7.4, 1], [9, -8.8, 5.6, -1]], '#1e1a24', 3, 'thick');
  g.restore();
  const h = limb(14, -86, .4 - 1.9 * u, 20, -.45 - u * .3, 18, 8.4, 6, 5, fur); clawsAt(h, fur, 4, 12);
  g.restore();
}
function frankD(o) {                                            // il Mostro di Frankenstein: alto e squadrato, testa piatta coi bulloni, giacca con le maniche corte, scarponi enormi, braccia tese
  const sk = '#8ab870', skd = dk(sk, .28), jk = '#2a2a3a', u = o.u, w = o.walking ? 1 : 0, b = w ? -Math.abs(Math.sin(o.ph * .8)) * 3 : 0, sw = Math.sin(o.ph * .8);
  const reach = -.08 - u * .7 + Math.sin(o.t * 1.6) * .04;
  g.save(); g.translate(0, b); const hb = limb(-12, -88, reach - .05, 16, .05, 14, 6, 5, 4.6, dk(jk, .2)); taper(hb[0], hb[1], hb[0] + 8, hb[1] + 1, 4, 3, skd); g.restore();
  for (const [x, off, c] of [[-8, Math.PI, '#1e1e28'], [8, 0, '#2a2a36']]) { const a = w ? Math.sin(o.ph * .8 + off) * .28 : 0, fx = x + Math.sin(a) * 40; taper(x, -48, fx, -10, 7, 6, c); V(SP(`M${fx - 8},-12 L${fx + 10},-12 L${fx + 12},0 L${fx - 8},0Z`), '#141418', fx + 2, -6, 10, 1.8); L(SP(`M${fx - 8},-3 L${fx + 12},-3`), '#3a3a44', 1.4); }
  g.save(); g.translate(0, b); g.rotate(.03 + (w ? sw * .05 : 0) + (u > 0 ? -.05 * u : .1 * -u));
  const tor = SP('M-20,-94 L20,-94 L18,-48 L-18,-48Z'); V(tor, jk, 0, -71, 26);
  g.save(); g.clip(tor); F(SP('M-4,-94 L4,-94 L2,-60 L-2,-60Z'), '#5a5a6a'); F(SP('M-18,-56 L18,-56 L18,-48 L-18,-48Z'), '#3a3424'); for (const y of [-86, -76, -66]) V(E(-6, y, 1.6, 1.6), '#8a8a9a', -6, y, 1.6, .8); g.restore();
  L(SP('M10,-84 L14,-76 M8,-80 L16,-80'), '#c8c8d0', 1);
  taper(0, -94, 0, -102, 7, 7, sk);
  g.save(); g.translate(2, -116); g.rotate(Math.sin(o.t * 1.2) * .03 + (o.mood === 3 ? -.08 : o.mood === 4 ? .18 : 0)); g.scale(1.1, 1.1);
  for (const sx of [-1, 1]) { V(SP(`M${sx * 10},2 L${sx * 15},2 L${sx * 15},6 L${sx * 10},6Z`), '#8a8e9a', sx * 13, 4, 3, 1.2); V(E(sx * 16, 4, 1.6, 3), '#aeb2c0', sx * 16, 4, 2, 1); }
  const hd = SP('M-11,-12 L12,-12 L12,8 Q10,15 0,15 Q-10,15 -11,8Z'); V(hd, sk, 0, 0, 15);
  V(SP('M-12,-12 L13,-12 L13,-6 L8,-8 L4,-5 L0,-8 L-4,-5 L-8,-8 L-12,-6Z'), '#1e1a24', 0, -9, 12, 1.4);
  L(SP('M-8,-2 L6,-3'), dk(sk, .45), 1.2); for (const x of [-6, -2, 2, 5]) L(SP(`M${x},-4.4 l.4,3`), dk(sk, .45), 1);
  eyesX(o, sk, [[-2, 2, 3, 1], [6, 1.8, 2.5, -1]], 'lidded', '#c8d070'); browsX(o, [[-2, -2.4, 6.4, 1], [6, -2.6, 5, -1]], '#1e1a24', 3.4, 'thick');
  V(SP('M3,3 Q6,4 6,8 Q4,9 3,8Z'), skd, 4, 6, 2, 1); mouthX(o, 3, 11, 9, 'frown'); L(SP('M-1,11 l0,2 M3,11 l0,2 M7,11 l0,2'), dk(sk, .45), .9);
  g.restore();
  const h = limb(14, -88, reach, 16, .06, 14, 6, 5, 4.6, jk); taper(h[0], h[1], h[0] + 9, h[1] + 1, 4.2, 3.2, sk); for (const t of [-.3, 0, .3]) { g.save(); g.translate(h[0] + 8, h[1] + 1); g.rotate(reach + t); taper(0, 0, 5, 0, 1.6, 1.2, sk, 1); g.restore(); }
  if ((o.t * 1.3) % 3 < .2 || o.mood === 3) { glowB(14, -126, 14, 'rgba(160,220,255,.8)'); L(SP('M12,-124 l4,-6 l-3,0 l4,-6'), '#e8f8ff', 1.6); }
  g.restore();
}
function hydeD(o) {                                             // Dottor Jekyll e Mr. Hyde: gentiluomo col cilindro e il bastone; quando attacca diventa un bruto gobbo e peloso che strappa i vestiti
  const hy = o.mood >= 2 || o.u !== 0, sk = hy ? '#b89a8a' : '#f0d0b8', suit = '#2a2a3a', vest = '#7a2a3a', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, hy ? 4 : 2.4), sw = Math.sin(o.ph);
  if (!hy) {
    for (const [x, off, c] of [[-3, Math.PI, '#1e1e28'], [4, 0, suit]]) { const f = legB(x, -42, 20, 20, 3.8, 3, 2.6, o, off, c, .55); V(SP(`M${f[0] - 3},${f[1] - 3} L${f[0] + 8},${f[1] - 2} L${f[0] + 8},${f[1]} L${f[0] - 3},${f[1]}Z`), '#0e0c12', f[0] + 2, f[1] - 1, 5, 1.2); }
    g.save(); g.translate(0, b); g.rotate(.02 + (w ? sw * .03 : 0));
    limb(-6, -86, 1.7 + sw * .4 * w, 13, -.4, 12, 3, 2.4, 2, dk(suit, .2));
    V(SP('M-9,-88 Q0,-92 9,-88 L10,-42 L4,-46 L0,-40 L-4,-46 L-10,-42Z'), suit, 0, -64, 16); V(SP('M-4,-86 L4,-86 L5,-56 L-5,-56Z'), vest, 0, -72, 5, 1.2); F(SP('M-2,-88 L2,-88 L1,-80 L-1,-80Z'), '#f4f0ea'); for (const y of [-78, -70, -62]) V(E(0, y, 1.2, 1.2), '#f2c14e', 0, y, 1.2, .6);
    g.save(); g.translate(1, -100); g.rotate(Math.sin(o.t * 1.6) * .04 + (o.mood === 4 ? .22 : 0));
    V(SP('M-7,-4 Q-8,-13 1,-13 Q9,-12 9,-3 Q9,7 3,10 Q-5,9 -7,-4Z'), sk, 1, -2, 10);
    eyesX(o, sk, [[0, -3, 2.6, 1], [5.8, -3.2, 2.2, -1]], 'almond', '#4a6a9a'); browsX(o, [[0, -7, 5, 1], [5.8, -7, 4, -1]], '#6a4a2a', 1.4, 'arch');
    V(PL([5, -2, 9, 2, 5, 3]), sk, 6, 1, 2, 1); L(SP('M1,4 Q4,3 7,4'), '#6a4a2a', 1.6); mouthX(o, 4, 6.4, 5, 'smile');
    V(SP('M-9,-10 L11,-10 L11,-7 L-9,-7Z'), '#1a1a22', 1, -8, 10, 1.4); V(SP('M-6,-10 L-6,-24 L8,-24 L8,-10Z'), '#1a1a22', 1, -17, 7, 1.4); F(SP('M-6,-13 L8,-13 L8,-11 L-6,-11Z'), vest);
    g.restore();
    const h = limb(7, -86, .9, 13, -.6, 12, 3, 2.4, 2, suit);
    atHand(h, -1.4, () => { seg(0, 16, 0, -24, 2, '#3a2a1a'); V(E(0, -25, 2.6, 2.6), '#c8c8d0', 0, -25, 2, 1); });
    g.save(); g.translate(-12, -50); V(SP('M-3,0 L3,0 L4,-6 Q4,-10 0,-12 Q-4,-10 -4,-6Z'), 'rgba(120,255,150,.7)', 0, -6, 4, 1.2); g.restore();
    g.restore(); return;
  }
  const fur = '#4a3a3a';
  for (const [x, off, c] of [[-6, Math.PI, '#1e1e28'], [7, 0, suit]]) { const f = legB(x, -36, 16, 16, 7, 5.4, 4.6, o, off, c, .55); V(SP(`M${f[0] - 5},${f[1] - 4} Q${f[0] + 6},${f[1] - 6} ${f[0] + 12},${f[1]} L${f[0] - 5},${f[1]}Z`), '#2a1e1e', f[0] + 3, f[1] - 1, 8, 1.4); }
  g.save(); g.translate(0, b); g.rotate(.36 + w * .08 + (u > 0 ? -.1 * u : .16 * -u));
  const hb = limb(-14, -74, 1.4 + u * .5, 18, -.4, 17, 8, 6, 5.4, dk(sk, .2)); V(E(hb[0], hb[1], 6.4, 6), dk(sk, .2), hb[0], hb[1], 6, 1.6);
  const tor = SP('M-22,-80 Q0,-96 22,-80 Q26,-60 16,-42 Q0,-34 -16,-42 Q-26,-60 -22,-80Z'); V(tor, sk, 0, -62, 32);
  g.save(); g.clip(tor); for (const [x1, x2] of [[-22, -8], [10, 24]]) F(SP(`M${x1},-84 L${x2},-84 L${x2 - 2},-40 L${x1 + 4},-40Z`), suit); F(SP('M-8,-82 L8,-82 L6,-56 L-6,-56Z'), vest); for (const [x, y] of [[0, -70], [-4, -60], [4, -64]]) L(SP(`M${x},${y} l2,-4 M${x},${y} l-2,-4`), fur, 1.2); L(SP('M-8,-74 l-4,6 l3,0 l-3,6 M10,-70 l4,6 l-3,0 l3,6'), INK, 1.4); g.restore();
  g.save(); g.translate(24, -94); g.rotate(-.1 + Math.sin(o.t * 2.6) * .05 + (o.mood === 3 ? -.14 : o.mood === 4 ? .22 : 0)); g.scale(1.1, 1.1);
  const hd = SP('M-10,-4 Q-10,-13 1,-13 Q11,-12 12,-3 Q13,6 8,10 Q0,13 -6,10 Q-11,6 -10,-4Z'); V(hd, sk, 1, -1, 12);
  for (const [x, y, a] of [[-8, -12, -2.2], [-4, -14, -1.9], [1, -14, -1.6], [6, -13, -1.3], [-10, -6, -2.6]]) L(SP(`M${x},${y} l${Math.cos(a) * 6},${Math.sin(a) * 6}`), fur, 2.2);
  eyesX(o, sk, [[0, -3, 3.2, 1], [6.6, -3.4, 2.6, -1]], 'wide', '#c8302a'); browsX(o, [[0, -8, 7, 1], [6.6, -7.8, 5.4, -1]], fur, 3.4, 'bushy');
  V(SP('M6,-2 Q12,0 10,5 Q7,5 6,3Z'), dk(sk, .08), 8, 2, 3, 1); mouthX(o, 3, 6.4, 10, 'sharp');
  V(SP('M-10,-10 L-12,-18 L4,-18 L2,-10Z'), '#1a1a22', -4, -14, 6, 1.4); L(SP('M-12,-14 L4,-16'), INK, 1);
  g.restore();
  const h = limb(12, -70, .5 - 1.9 * u, 18, -.4, 17, 8.4, 6.4, 5.6, sk); V(E(h[0], h[1], 7, 6.4), sk, h[0], h[1], 7, 1.6); for (const y of [-2, 1.6]) L(SP(`M${h[0] + 1},${h[1] + y} l5,0`), dk(sk, .3), 1);
  g.restore();
}
function stregattoD(o) {                                        // il Gatto del Cheshire: sinuoso, tigrato, coda ad anelli lunghissima, sorriso enorme; ogni tanto sparisce e restano occhi e sorriso
  const fur = '#b48c5e', str = '#6a4a32', u = o.u, w = o.walking ? 1 : 0, p = o.ph * 1.4, van = (Math.sin(o.t * .45) > .92) && u === 0;
  const fade = van ? .12 : 1, b = w ? -Math.abs(Math.sin(p)) * 3 : Math.sin(o.t * 2) * 1;
  g.save(); g.translate(0, b);
  g.save(); g.globalAlpha *= fade;
  const tw = Math.sin(o.t * 2.4) * 8; const tl = SP(`M-24,-26 Q-40,${-30 + tw * .3} -42,${-50 + tw} Q-44,${-64 + tw} -34,${-66 + tw} Q-28,${-66 + tw} -30,${-60 + tw}`); L(tl, dk(fur, .7), 7); L(tl, fur, 4.6);
  for (let i = 1; i < 6; i++) { const k = i / 6; L(SP(`M${-24 - 18 * k},${-26 - 30 * k + tw * k} l3,2`), str, 3); }
  const leg2 = (x, off, col) => { const a = w ? Math.sin(p + off) * .7 : 0, kx = x + Math.sin(a) * 7, fx = kx + Math.sin(a - .3) * 5; taper(x, -20, kx, -10, 4, 3, col); taper(kx, -10, fx, -2, 3, 2.6, col); V(E(fx + 2, -1, 4, 2.4), col, fx, -1, 4, 1.2); };
  leg2(-18, 0, dk(fur, .3)); leg2(10, Math.PI, dk(fur, .3));
  const body = SP('M-26,-24 Q-24,-36 -8,-36 Q8,-38 16,-30 Q20,-22 12,-18 Q0,-16 -12,-18 Q-24,-16 -26,-24Z'); V(body, fur, -4, -27, 22);
  g.save(); g.clip(body); for (let x = -22; x < 16; x += 6) L(SP(`M${x},-40 Q${x + 3},-30 ${x},-20`), str, 2.6); F(E(-4, -18, 18, 3), lt(fur, .35)); g.restore();
  leg2(-14, Math.PI, fur); leg2(14, 0, fur);
  g.restore();
  g.save(); g.translate(18, -38); g.rotate(-.1 + Math.sin(o.t * 1.5) * .08 + (o.mood === 3 ? -.12 : o.mood === 4 ? .22 : 0)); g.scale(1.15, 1.15);
  g.save(); g.globalAlpha *= fade;
  for (const [x, c] of [[-9, dk(fur, .2)], [6, fur]]) V(PL([x - 5, -6, x - 2, -20, x + 4, -7]), c, x, -10, 6, 1.6);
  const hd = SP('M-12,0 Q-13,-12 -1,-13 Q12,-13 14,-2 Q15,8 6,11 Q-6,12 -12,0Z'); V(hd, fur, 1, -1, 14); g.save(); g.clip(hd); for (const x of [-6, -1, 4]) L(SP(`M${x},-14 Q${x + 2},-9 ${x},-5`), str, 2.2); g.restore();
  g.restore();
  eyesX(o, fur, [[-2, -3, 3.4, 1], [6, -3.4, 2.8, -1]], 'slit', '#e8e040');
  const gw = 22; if (o.mood === 4) mouthX(o, 2, 4, 12, 'grin'); else { const p2 = SP(`M${2 - gw / 2},1 Q2,${o.mood === 3 ? 18 : 12} ${2 + gw / 2},-1 Q${2 + gw / 3},${o.mood === 3 ? 6 : 3} 2,${o.mood === 3 ? 7 : 4} Q${2 - gw / 3},${o.mood === 3 ? 7 : 4} ${2 - gw / 2},1Z`); L(p2, INK, 2.4); F(p2, '#fffdf4'); g.save(); g.clip(p2); L(SP(`M${2 - gw / 2},4 Q2,${o.mood === 3 ? 12 : 8} ${2 + gw / 2},3`), INK, 1); for (let i = 1; i < 7; i++) L(SP(`M${2 - gw / 2 + gw * i / 7},0 L${2 - gw / 2 + gw * i / 7},14`), INK, .8); g.restore(); if (o.mood === 3) { g.save(); g.clip(p2); F(E(2, 10, 6, 3), '#f07a8a'); g.restore(); } }
  g.restore();
  g.restore();
}
function ovestD(o) {                                            // la Strega dell'Ovest: vecchietta curva con un occhio solo, Cappello d'Oro, treccine grigie, ombrello chiuso come bastone, scarpe d'argento
  const dr = '#1e1a28', sk = '#c8c0a8', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 2), sw = Math.sin(o.ph) * (w ? 3 : 0) + Math.sin(o.t * 2) * 1.4, cast = o.mood === 2 || o.mood === 3;
  for (const x of [-4, 5]) { const a = w ? Math.sin(o.ph + (x > 0 ? 0 : Math.PI)) * 4 : 0; V(SP(`M${x - 3 + a},-1 L${x + 6 + a},-1 Q${x + 9 + a},-3 ${x + 7 + a},-5 L${x - 3 + a},-5Z`), '#d8dce8', x + 3 + a, -3, 5, 1.2); F(E(x + 4 + a, -4, 1.4, .8), '#fff'); }
  g.save(); g.translate(0, b); g.rotate(.22 + (u > 0 ? -.08 * u : .12 * -u));
  const robe = SP(`M-6,-58 Q-12,-30 ${-16 + sw},-4 L${14 + sw},-4 Q10,-30 6,-58Z`); V(robe, dr, 0, -30, 24); g.save(); g.clip(robe); for (const x of [-6, 2, 8]) L(SP(`M${x * .4},-58 Q${x},-30 ${x * 1.4 + sw},-2`), lt(dr, .15), 1.2); g.restore();
  V(SP('M-10,-58 Q0,-62 10,-58 L12,-48 Q0,-44 -12,-48Z'), '#2a2438', 0, -53, 12, 1.4);
  limb(-6, -54, 1.8 + (cast ? -1 : 0), 9, -.6, 8, 2.4, 2, 1.6, dk(dr, .2));
  g.save(); g.translate(5, -68); g.rotate(-.1 + Math.sin(o.t * 1.6) * .05 + (o.mood === 3 ? -.12 : o.mood === 4 ? .22 : 0)); g.scale(1.2, 1.2);
  for (const sx of [-1, 1]) { const tw = Math.sin(o.t * 3 + sx) * 2; L(SP(`M${sx * 7},0 Q${sx * 10},8 ${sx * 8 + tw},16`), '#a8a8b0', 3); for (let i = 1; i < 4; i++) L(SP(`M${sx * 8 + tw * i / 4 - 2},${i * 4} l4,1`), '#7a7a88', .8); V(E(sx * 8 + tw, 17, 1.6, 1.6), '#c8302a', 0, 0, 1, .6); }
  const hd = SP('M-8,-4 Q-9,-12 0,-12 Q9,-12 9,-3 Q10,4 8,8 Q10,11 11,13 Q6,12 4,10 Q-2,11 -5,7 Q-9,3 -8,-4Z'); V(hd, sk, 1, -1, 11);
  const bl = o.blink < .5; if (o.mood === 4) L(SP('M-2,-5 Q2,-2 6,-5'), INK, 2); else { const p = E(2, -3, 4.6, bl ? .8 : 4.2); L(p, INK, 2.2); F(p, '#fffdf4'); if (!bl) { g.save(); g.clip(p); F(E(3.4, -2.6, 2.6, 2.6), '#c8302a'); F(E(3.6, -2.6, 1.2, 1.2), INK); F(E(1, -4.4, 1, 1), '#fff'); g.restore(); } }
  browsX(o, [[2, -9, 9, 1]], '#7a7a88', 1.8, 'arch');
  V(SP('M7,-3 Q14,-1 13,4 Q10,4 8,2Z'), dk(sk, .06), 10, 1, 4, 1.2); F(E(-4, 3, .9, .9), dk(sk, .3)); mouthX(o, 3, 7, 6, 'gap');
  V(SP('M-12,-6 Q0,-14 13,-6 Q14,-3 11,-3 Q0,-8 -10,-2 Q-14,-3 -12,-6Z'), '#e8b43a', 0, -6, 12, 1.6); V(SP('M-7,-8 Q-6,-20 1,-21 Q8,-20 9,-8 Q1,-11 -7,-8Z'), '#f2c14e', 1, -14, 8, 1.4); for (const x of [-3, 2, 6]) V(E(x, -13, 1.4, 1.4), '#3ac0e8', x, -13, 1.4, .8);
  g.restore();
  const h = limb(6, -54, (cast ? -.9 : .9) - u * .7, 9, -.4, 8, 2.4, 2, 1.6, dr);
  atHand(h, cast ? -.4 : -1.5, () => { seg(0, 16, 0, -22, 2, '#2a2a3a'); V(SP('M-4,-22 Q0,-30 4,-22 L3,4 Q0,6 -3,4Z'), '#3a3a6a', 0, -10, 6, 1.2); L(SP('M0,16 Q4,20 6,17'), '#2a2a3a', 2); if (cast) glowB(0, -26, 12, 'rgba(120,255,140,.6)'); });
  V(E(h[0], h[1], 2.4, 2.4), sk, h[0], h[1], 2.4, 1.2);
  g.restore();
}
function sherekhanD(o) {                                        // Shere Khan: tigre enorme e regale, strisce nere, muso fiero, zoppica dalla zampa dietro, balzo
  const fur = '#e8862a', fd = dk(fur, .3), wh = '#f8f0e0', str = '#2a1a14', u = o.u, w = o.walking ? 1 : 0, p = o.ph * 1.3, lunge = u < 0 ? -u * 20 : -u * 6, rear = u > 0 ? u : 0;
  g.save(); g.translate(lunge, w ? -Math.abs(Math.sin(p)) * 3 : Math.sin(o.t * 2) * .6); g.rotate(-rear * .12);
  const lg = (x, off, col, limp) => { const a = w ? Math.sin(p + off) * (limp ? .25 : .6) : 0, kx = x + Math.sin(a) * 8, ky = -16, fx = kx + Math.sin(a - .3) * 6 + (limp ? 3 : 0); taper(x, -30, kx, ky, 7, 4.6, col); taper(kx, ky, fx, -3, 4.6, 4, col); V(E(fx + 3, -2, 6, 3), col, fx, -2, 5, 1.4); for (const t of [2, 5]) L(SP(`M${fx + t},-3 l0,2`), dk(col, .4), .8); };
  lg(-26, 0, fd, 1); lg(14, Math.PI, fd);
  const tw = Math.sin(o.t * 2.2) * 6; const tl = SP(`M-34,-34 Q-50,${-30 + tw * .4} -54,${-44 + tw} Q-56,${-54 + tw} -50,${-56 + tw}`); L(tl, dk(fur, .7), 7.4); L(tl, fur, 5); for (let i = 1; i < 5; i++) { const k = i / 5; L(SP(`M${-34 - 18 * k},${-34 - 18 * k + tw * k} l4,1`), str, 2.4); } F(E(-50, -56 + tw, 3, 3), str);
  const body = SP('M-36,-32 Q-34,-46 -14,-46 Q6,-48 20,-40 Q28,-32 24,-24 Q14,-18 0,-20 Q-20,-18 -32,-22 Q-38,-26 -36,-32Z'); V(body, fur, -6, -32, 30);
  g.save(); g.clip(body); F(SP('M-34,-24 Q-8,-18 24,-26 L26,-18 L-36,-18Z'), wh); for (let x = -30; x < 20; x += 7) V(SP(`M${x},-48 Q${x + 4},-40 ${x + 1},-32 Q${x + 3},-40 ${x + 3},-48Z`), str, x + 2, -40, 3, 0); g.restore();
  lg(-20, Math.PI, fur, 1); lg(18, 0, fur);
  g.save(); g.translate(28, -46 - rear * 6); g.rotate(Math.sin(o.t * 1.8) * .05 - rear * .2 + (o.mood === 3 ? -.18 : o.mood === 4 ? .22 : 0)); g.scale(1.1, 1.1);
  for (const [x, c] of [[-8, fd], [4, fur]]) { V(E(x, -12, 4.4, 4.4), c, x, -12, 4, 1.4); F(E(x, -12, 2, 2), '#2a1a14'); }
  const hd = SP('M-12,2 Q-14,-12 0,-13 Q14,-13 16,0 Q17,10 8,14 Q-4,16 -10,10 Q-14,6 -12,2Z'); V(hd, fur, 1, 0, 15);
  g.save(); g.clip(hd); F(SP('M-12,6 Q0,2 16,4 L16,16 L-12,16Z'), wh); for (const [x, a] of [[-6, -.3], [-1, -.1], [4, .1]]) L(SP(`M${x},-13 l${a * 6},6`), str, 2); for (const y of [0, 4]) { L(SP(`M-12,${y} l5,1`), str, 1.8); } g.restore();
  eyesX(o, fur, [[1, -4, 3, 1], [8, -4.4, 2.4, -1]], 'almond', '#8ad040'); browsX(o, [[1, -8.4, 6, 1], [8, -8.2, 4.6, -1]], str, 2.4, 'thick');
  V(SP('M8,0 Q14,-1 15,3 Q12,5 9,4Z'), '#3a2420', 12, 2, 4, 1);
  mouthX(o, 8, 8, 9, 'snarl'); for (const dy of [5, 7.4]) L(SP(`M13,${dy} l7,${dy - 6}`), 'rgba(255,255,255,.7)', .7);
  g.restore();
  g.restore();
}
function krampusD(o) {                                          // Krampus: pelliccia nera arruffata, corna di capra ricurve, lunga lingua rossa, zampe da capra, catene coi campanacci, verghe di betulla
  const fur = '#2e2630', fd = dk(fur, .2), sk = '#6a4a4a', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 3.6), sw = Math.sin(o.ph);
  for (const [x, off, c] of [[-6, Math.PI, fd], [6, 0, fur]]) { const p2 = o.ph + off, a = w ? Math.sin(p2) * .6 : 0, kx = x + 8 + Math.sin(a) * 10, ky = -26, hx2 = kx - 8 + Math.sin(a) * 6, hy2 = -10, fx = hx2 + 2, fy = -(w ? Math.max(0, Math.cos(p2)) * 5 : 0);
    taper(x, -44, kx, ky, 8, 5, c); taper(kx, ky, hx2, hy2, 4, 3, c); taper(hx2, hy2, fx, fy, 3, 2.6, c); V(SP(`M${fx - 3},${fy - 3} L${fx + 4},${fy - 3} L${fx + 4},${fy} L${fx + 1},${fy - 1} L${fx - 3},${fy}Z`), '#0e0a0e', fx, fy - 1, 4, 1); }
  g.save(); g.translate(0, b); g.rotate(.22 + w * .08 + (u > 0 ? -.08 * u : .14 * -u));
  const hb = limb(-12, -84, 1.5 + sw * .5 * w, 15, -.5, 14, 6, 4.4, 3.6, fd); clawsAt(hb, sk, 3, 8);
  g.save(); g.translate(hb[0], hb[1]); g.rotate(hb[2] + Math.PI / 2 - .8); for (let i = -2; i <= 2; i++) L(SP(`M0,0 Q${i * 3},-16 ${i * 6},-30`), '#6a4a2a', 1.4); g.restore();
  const tor = SP('M-20,-88 Q0,-100 20,-88 Q24,-68 16,-50 Q0,-42 -14,-50 Q-24,-68 -20,-88Z'); V(tor, fur, 0, -68, 30);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, x = Math.cos(a) * 18, y = -68 + Math.sin(a) * 20; L(SP(`M${x},${y} l${Math.cos(a) * 5},${Math.sin(a) * 5}`), fur, 3); }
  const ch = SP(`M-18,-82 Q0,-70 18,-60 Q8,-46 -6,-44`); L(ch, '#5a5a64', 3.4); for (let i = 0; i < 9; i++) { const k = i / 9; const x = -18 + 36 * k - 4 * Math.sin(k * 3), y = -82 + 30 * k; L(E(x, y, 2, 1.4, .6), '#9a9aa8', 1.4); }
  for (const [x, y] of [[-10, -78], [10, -62]]) { V(SP(`M${x - 4},${y} L${x + 4},${y} L${x + 5},${y + 7} L${x - 5},${y + 7}Z`), '#c8a040', x, y + 3, 5, 1.2); F(E(x, y + 7.4, 1.4, 1.4), '#5a4a2a'); }
  g.save(); g.translate(14, -100); g.rotate(Math.sin(o.t * 2) * .05 + (o.mood === 3 ? -.14 : o.mood === 4 ? .22 : 0)); g.scale(1.15, 1.15);
  for (const [sx, c] of [[-1, dk('#d8c8a8', .2)], [1, '#d8c8a8']]) { const hp = SP(`M${sx * 4},-10 Q${sx * 14},-26 ${sx * 6},-34 Q${sx * 2},-36 ${sx * 4},-30 Q${sx * 8},-24 ${sx * 1},-12Z`); V(hp, c, sx * 6, -22, 10, 1.6); for (let i = 1; i < 4; i++) L(SP(`M${sx * (4 + i * 2)},${-12 - i * 6} l${sx * 3},-1`), dk(c, .35), 1); }
  V(PL([-10, -6, -20, -10, -12, 0]), sk, -13, -5, 5, 1.4);
  const hd = SP('M-10,-4 Q-10,-13 1,-14 Q12,-13 13,-3 Q16,4 10,10 Q2,14 -5,10 Q-11,6 -10,-4Z'); V(hd, sk, 1, -1, 13);
  for (let i = 0; i < 6; i++) { const a = -2.8 + i * .4; L(SP(`M${Math.cos(a) * 11},${Math.sin(a) * 11 - 2} l${Math.cos(a) * 5},${Math.sin(a) * 5}`), fur, 3); }
  eyesX(o, sk, [[0, -4, 3, 1], [7, -4.4, 2.4, -1]], 'glow', '#ff7a2a'); browsX(o, [[0, -8.6, 6.4, 1], [7, -8.4, 5, -1]], fur, 3, 'thick');
  V(E(10, 0, 3.4, 2.8), dk(sk, .1), 10, 0, 3, 1.2); mouthX(o, 4, 6, 10, 'sharp');
  const tg = Math.sin(o.t * 4) * 3; const tq = SP(`M4,${8} Q6,${18 + tg} ${2 + tg},${26 + (o.mood === 3 ? 6 : 0)}`); L(tq, '#7a1020', 5); L(tq, '#e8384a', 3);
  g.restore();
  const h = limb(14, -84, .7 - 2 * u, 15, -.4, 14, 6, 4.4, 3.6, fur); clawsAt(h, sk, 3, 8);
  if (o.atk >= 0) { const k = swing(o.atk); L(SP(`M${h[0]},${h[1]} Q${h[0] + 20 - k * 10},${h[1] - 10 + k * 20} ${h[0] + 40},${h[1] + 6}`), '#9a9aa8', 2.4); } else L(SP(`M${h[0]},${h[1]} Q${h[0] + 4},${h[1] + 14} ${h[0] - 2},${h[1] + 26}`), '#9a9aa8', 2.4);
  g.restore();
}
function jabberD(o) {                                           // Jabberwocky: drago di Carroll, collo lunghissimo, ali da pipistrello, baffi lunghi, denti a paletta, antenne, sputa fuoco viola
  const sk = '#5a6a3a', sk2 = '#8a7a9a', bel = '#c8c890', u = o.u, f = Math.sin(o.t * 5), fly = -40 + Math.sin(o.t * 2) * 5, cast = o.mood === 2 || o.mood === 3;
  g.save(); g.translate(0, fly); g.rotate((u > 0 ? -.08 * u : .12 * -u));
  const wing = (a, col, sc) => { g.save(); g.translate(-6, -20); g.rotate(a); g.scale(sc, sc); const p = SP('M0,0 L-14,-36 L-44,-46 Q-36,-34 -44,-22 Q-30,-22 -32,-8 Q-20,-12 -16,4 Q-8,-4 0,4Z'); V(p, col, -22, -18, 30); g.save(); g.clip(p); for (const [x, y] of [[-44, -22], [-32, -8], [-16, 4]]) L(SP(`M-14,-36 L${x},${y}`), dk(col, .35), 1.6); g.restore(); seg(0, 0, -14, -36, 3.6, sk); seg(-14, -36, -44, -46, 2.6, sk); g.restore(); };
  wing(-.2 + f * .35, dk(sk2, .3), .9);
  const tl = SP(`M-20,-6 Q-36,${2 + f * 3} -48,${-4 + Math.sin(o.t * 2.6) * 6} Q-56,${-10 + Math.sin(o.t * 2.6) * 6} -60,${-6 + Math.sin(o.t * 2.6) * 8}`); L(tl, dk(sk, .7), 7); L(tl, sk, 4.4);
  for (const [x, c] of [[-10, dk(sk, .25)], [4, sk]]) { taper(x, -2, x + 2, 10, 4, 3, c); for (const a of [-.4, 0, .4]) L(SP(`M${x + 2},10 l${Math.cos(a + 1.2) * 6},${Math.sin(a + 1.2) * 6}`), '#e8e0c0', 1.6); }
  const body = SP('M-22,-4 Q-20,-16 -4,-18 Q10,-18 14,-8 Q14,2 4,4 Q-14,6 -22,-4Z'); V(body, sk, -4, -7, 20); g.save(); g.clip(body); F(E(-4, 2, 16, 5), bel); for (const x of [-14, -8, -2, 4]) L(SP(`M${x},-2 l1,6`), dk(bel, .3), 1); g.restore();
  const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12, q = bez([8, -14], [20, -30], [6 + Math.sin(o.t * 1.6) * 6, -54], [24 + (u < 0 ? -u * 10 : 0), -66], t); pts.push([q[0], q[1], 6 - t * 2.4]); }
  chain([[8, -14], [20, -30], [6 + Math.sin(o.t * 1.6) * 6, -54], [24 + (u < 0 ? -u * 10 : 0), -66]], 12, 6, 3.6, sk, bel);
  const hx = pts[12][0], hy = pts[12][1];
  g.save(); g.translate(hx, hy); g.rotate(.2 + Math.sin(o.t * 2.4) * .08 + (o.mood === 3 ? -.2 : o.mood === 4 ? .25 : 0));
  for (const sx of [-1, 1]) L(SP(`M${sx * 2},-6 Q${sx * 6 - 2},-18 ${sx * 4 + 4},-22`), sk2, 1.6), F(E(sx * 4 + 4, -22, 1.6, 1.6), '#e8384a');
  const op = o.mood === 3 ? .5 : o.mood === 2 ? .2 : 0;
  g.save(); g.translate(2, 3); g.rotate(op); V(SP('M0,0 L16,1 Q14,5 4,5 Q-2,4 0,0Z'), dk(sk, .1), 8, 3, 8, 1.4); g.restore();
  if (op > .1) { F(SP(`M2,3 L18,${3 - op * 2} L14,${5 + op * 12} L2,6Z`), '#3a0e2a'); if (cast) { glowB(22, 6, 14, 'rgba(200,120,255,.6)'); } }
  V(SP('M-6,-2 Q-4,-10 6,-10 Q16,-8 20,-2 Q20,2 16,3 L-2,4Z'), sk, 6, -3, 12);
  for (const x of [8, 12]) V(SP(`M${x},2 L${x + 3},2 L${x + 3},7 L${x},7Z`), '#fffdf4', x + 1.5, 4.5, 2, .8);
  for (const sx of [1, -1]) L(SP(`M16,1 Q${24},${6 + sx * 4 + Math.sin(o.t * 3) * 3} ${30},${2 + sx * 10 + Math.sin(o.t * 3 + 1) * 4}`), sk2, 1.4);
  eyesX(o, sk, [[3, -5, 3.2, 1], [9, -5.6, 2.4, -1]], 'wide', '#ff5a2a'); browsX(o, [[3, -9.4, 6, 1], [9, -9, 4.4, -1]], '#1e2a14', 2.2, 'thick');
  g.restore();
  wing(-.5 - f * .45, sk2, 1);
  g.restore();
}
Object.assign(DRAW, { lupomannaro: mannaroD, frankenstein: frankD, hyde: hydeD, stregatto: stregattoD, stregaovest: ovestD, sherekhan: sherekhanD, krampus: krampusD, jabberwocky: jabberD });
// ---------- gruppo 8 ----------
function tentacle(x0, y0, a0, len, w0, ph, col, curl = 1) {      // tentacolo che ondeggia, con le ventose
  const pts = []; let a = a0, x = x0, y = y0; for (let i = 0; i <= 10; i++) { pts.push([x, y, w0 * (1 - i / 11)]); a += Math.sin(ph + i * .6) * .22 * curl; x += Math.cos(a) * len / 10; y += Math.sin(a) * len / 10; }
  const p = new Path2D(); pts.forEach((q, i) => { const n = pts[Math.min(10, i + 1)], pr = pts[Math.max(0, i - 1)], aa = Math.atan2(n[1] - pr[1], n[0] - pr[0]) - Math.PI / 2; const xx = q[0] + Math.cos(aa) * q[2], yy = q[1] + Math.sin(aa) * q[2]; i ? p.lineTo(xx, yy) : p.moveTo(xx, yy); });
  for (let i = 10; i >= 0; i--) { const q = pts[i], n = pts[Math.min(10, i + 1)], pr = pts[Math.max(0, i - 1)], aa = Math.atan2(n[1] - pr[1], n[0] - pr[0]) + Math.PI / 2; p.lineTo(q[0] + Math.cos(aa) * q[2], q[1] + Math.sin(aa) * q[2]); } p.closePath();
  V(p, col, x0, y0, len * .5, 1.8); for (let i = 1; i < 9; i += 2) { const q = pts[i], n = pts[i + 1], aa = Math.atan2(n[1] - q[1], n[0] - q[0]) + Math.PI / 2; F(E(q[0] + Math.cos(aa) * q[2] * .5, q[1] + Math.sin(aa) * q[2] * .5, q[2] * .35, q[2] * .35), lt(col, .4)); } return pts[10];
}
function krakenD(o) {                                           // il Kraken: testa enorme da polpo, occhi gialli feroci, otto tentacoli che si muovono, esce da una pozza
  const sk = '#7a3a6a', u = o.u, w = o.walking ? 1 : 0, b = Math.sin(o.t * 1.6) * 2 + (w ? -Math.abs(Math.sin(o.ph * .8)) * 3 : 0), lash = u < 0 ? -u : 0;
  F(E(0, 0, 46, 8), 'rgba(40,110,160,.5)'); L(E(0, 0, 46, 8), '#8ad0f0', 1.6);
  for (let i = 0; i < 4; i++) tentacle(-24 + i * 8, -12 + b, Math.PI * .9 - i * .25, 34, 5, o.t * 2.4 + i, dk(sk, .25));
  g.save(); g.translate(0, b); g.rotate((u > 0 ? -.06 * u : .08 * -u));
  const head = SP('M-26,-20 Q-30,-56 -6,-74 Q16,-84 28,-60 Q34,-40 26,-20 Q0,-12 -26,-20Z'); V(head, sk, 0, -46, 34);
  g.save(); g.clip(head); for (const [x, y, r] of [[-12, -60, 4], [6, -68, 3], [16, -50, 3.4], [-18, -40, 3]]) F(E(x, y, r, r), lt(sk, .25)); F(E(-6, -66, 12, 6), 'rgba(255,255,255,.12)'); g.restore();
  eyesX(o, sk, [[4, -34, 6, 1], [18, -34, 4.6, -1]], 'slit', '#f2d040'); browsX(o, [[4, -43, 12, 1], [18, -42, 9, -1]], dk(sk, .55), 3.4, 'thick');
  mouthX(o, 12, -22, 10, 'frown');
  g.restore();
  for (let i = 0; i < 4; i++) { const a = 1.25 - i * .32 - lash * (i < 2 ? 1.2 : 0), len = 34 + (i < 2 ? lash * 30 : 0); tentacle(-10 + i * 9, -14 + b, a, len, 5.6, o.t * 2.6 + i * 1.3, sk, i < 2 && lash ? .3 : 1); }
}
function idraD(o) {                                             // l'Idra di Lerna: corpo da serpente arrotolato, tre colli a ventaglio, teste da drago con le creste; quando è ferita spuntano altre teste
  const sk = '#3a7a6a', bel = '#c8d890', u = o.u, w = o.walking ? 1 : 0, b = w ? -Math.abs(Math.sin(o.ph * .9)) * 3 : 0;
  g.save(); g.translate(0, b);
  const tw = Math.sin(o.t * 2.4) * 6; const tl = SP(`M-26,-8 Q-44,${-6 + tw * .4} -52,${-18 + tw} Q-56,${-26 + tw} -48,${-28 + tw}`); L(tl, dk(sk, .7), 9); L(tl, sk, 6.4);
  const coil = SP('M-30,-4 Q-34,-24 -14,-30 Q8,-34 22,-24 Q30,-12 22,-2 Q0,4 -30,-4Z'); V(coil, sk, -4, -16, 30); g.save(); g.clip(coil); F(SP('M-30,-6 Q0,-2 24,-6 L24,4 L-30,4Z'), bel); for (let x = -26; x < 20; x += 6) L(SP(`M${x},-30 Q${x + 4},-20 ${x},-10`), dk(sk, .25), 1.2); g.restore();
  for (const x of [-20, 10]) { taper(x, -6, x + 3, 0, 4, 3.4, dk(sk, .2)); for (const a of [-.4, 0, .4]) L(SP(`M${x + 3},0 l${Math.cos(a) * 5},0`), '#e8e0c0', 1.6); }
  const n = (o.mood >= 2 || u !== 0) ? 5 : 3, heads = [];
  for (let i = 0; i < n; i++) { const k = n === 1 ? .5 : i / (n - 1), base = -2.2 + k * 1.6, sway = Math.sin(o.t * 2 + i * 1.7) * .15, L0 = 40 + (i === Math.floor(n / 2) ? 8 : 0), ex = 4 + Math.cos(base + sway) * L0 + (u < 0 ? -u * 14 : 0), ey = -26 + Math.sin(base + sway) * L0;
    chain([[0 + i * 3, -26], [4 + Math.cos(base) * 14, -26 + Math.sin(base) * 14 - 6], [ex - 8, ey + 10], [ex, ey]], 10, 6.4, 4.4, sk, bel); heads.push([ex, ey, base, i]); }
  for (const [ex, ey, base, i] of heads) { g.save(); g.translate(ex, ey); g.rotate(.15 + Math.sin(o.t * 2.6 + i) * .1 + (o.mood === 4 ? .3 : 0)); g.scale(.8, .8);
    for (const a of [-2.2, -1.9, -1.6]) V(PL([-4, -4, -4 + Math.cos(a) * 12, -4 + Math.sin(a) * 12, 2, -6]), '#c8402a', -2, -10, 5, 1.2);
    const op = o.mood === 3 ? .5 : o.mood === 2 ? .2 : 0; g.save(); g.translate(2, 3); g.rotate(op); V(SP('M-4,0 L16,1 Q14,5 4,5 Q-4,4 -4,0Z'), dk(sk, .15), 6, 3, 8, 1.4); g.restore(); if (op) F(SP(`M-2,3 L18,${3 - op * 2} L14,${5 + op * 12} L-2,5Z`), '#5a1220');
    V(SP('M-8,0 Q-8,-9 2,-10 Q12,-9 18,-3 Q20,1 17,3 L-6,4Z'), sk, 4, -3, 12); for (const x of [6, 10, 14]) F(PL([x, 3, x + 1.4, 6.4, x + 2.8, 3]), '#fffdf4');
    eyesX(Object.assign({}, o, { blink: (o.t * 2 + i) % 5 < .15 ? .1 : o.blink }), sk, [[3, -4, 2.8, 1]], 'slit', '#f2a02a'); browsX(o, [[3, -8, 5, 1]], dk(sk, .5), 2, 'thick');
    g.restore(); }
  g.restore();
}
function bandersD(o) {                                          // il Bandersnatch: belva scattante a strisce viola e arancio, collo lungo, mascella enorme coi denti storti, tratteggio da incisione
  const c1 = '#e8862a', c2 = '#6a3a8a', u = o.u, w = o.walking ? 1 : 0, p = o.ph * 2, b = w ? -Math.abs(Math.sin(p)) * 6 : Math.sin(o.t * 3) * .8, lunge = u < 0 ? -u * 22 : -u * 6;
  g.save(); g.translate(lunge, b); g.rotate(w ? Math.sin(p) * .06 : 0);
  const lg = (x, off, col, back) => { const a = w ? Math.sin(p + off) * .9 : 0, kx = x + Math.sin(a) * 9, ky = -14, fx = kx + Math.sin(a + (back ? .6 : -.4)) * 8; taper(x, -26, kx, ky, 5, 3, col); taper(kx, ky, fx, -2, 3, 2.4, col); for (const t of [-.5, 0, .5]) L(SP(`M${fx},-2 l${Math.cos(t) * 6},1`), '#fffdf4', 1.6); };
  lg(-20, 0, dk(c1, .3), 1); lg(12, Math.PI, dk(c1, .3));
  const tl = SP(`M-26,-28 Q-40,${-36 + Math.sin(o.t * 5) * 6} -50,${-30 + Math.sin(o.t * 5 + 1) * 8}`); L(tl, INK, 5); L(tl, c2, 3);
  const body = SP('M-28,-26 Q-26,-40 -8,-38 Q10,-40 18,-32 Q22,-22 14,-18 Q0,-16 -14,-18 Q-28,-18 -28,-26Z'); V(body, c1, -4, -28, 24);
  g.save(); g.clip(body); for (let x = -28; x < 22; x += 6) V(SP(`M${x},-42 L${x + 3},-42 L${x + 1},-16 L${x - 2},-16Z`), c2, x, -30, 3, 0); for (let i = 0; i < 18; i++) L(SP(`M${-28 + i * 3},-40 l6,22`), 'rgba(30,10,40,.25)', .7); g.restore();
  lg(-14, Math.PI, c1, 1); lg(16, 0, c1);
  chain([[12, -34], [22, -42], [18, -54], [30, -58]], 8, 6, 4.4, c1, '#f4d8a0');
  g.save(); g.translate(30, -58); g.rotate(.1 + Math.sin(o.t * 3) * .1 + (o.mood === 4 ? .3 : 0));
  const op = o.mood === 3 ? .7 : o.mood === 2 ? .3 : .08;
  g.save(); g.rotate(op); V(SP('M-6,2 L26,4 Q22,12 8,12 Q-4,10 -6,2Z'), dk(c1, .12), 10, 6, 16, 1.8); for (const [x, h] of [[2, 6], [8, 4], [13, 7], [18, 5]]) { g.save(); g.translate(x, 4); g.rotate(Math.sin(x) * .3); V(PL([-1.6, 0, 0, -h, 1.6, 0]), '#fff6d0', 0, -2, 2, .9); g.restore(); } g.restore();
  if (op > .1) F(SP(`M-4,2 L26,${2 - op * 3} L22,${6 + op * 16} L-4,6Z`), '#3a0e2a');
  V(SP('M-8,-2 Q-8,-12 4,-13 Q16,-12 26,-4 Q28,1 24,3 L-6,3Z'), c1, 8, -4, 16); g.save(); g.clip(SP('M-8,-2 Q-8,-12 4,-13 Q16,-12 26,-4 Q28,1 24,3 L-6,3Z')); for (const x of [-2, 6, 14]) F(SP(`M${x},-14 L${x + 3},-14 L${x + 1},3 L${x - 2},3Z`), c2); g.restore();
  for (const [x, h] of [[4, 6], [9, 8], [15, 5], [20, 7]]) { g.save(); g.translate(x, 2); g.rotate(Math.sin(x * 2) * .3); V(PL([-1.6, 0, 0, h, 1.6, 0]), '#fff6d0', 0, 2, 2, .9); g.restore(); }
  V(PL([-6, -10, -10, -22, 0, -12]), c2, -5, -14, 5, 1.4);
  eyesX(o, c1, [[2, -6, 3.6, 1], [9, -6.6, 2.8, -1]], 'wide', '#e83a2a'); browsX(o, [[2, -11, 6.4, 1], [9, -11, 5, -1]], INK, 2.4, 'thick');
  g.restore();
  g.restore();
}
function zuccaD(o) {                                            // la Zucca Stregata: la carrozza tornata zucca, faccia intagliata che brilla, ruote storte, viticci; rotola addosso
  const pk = '#e8842a', pd = dk(pk, .3), u = o.u, w = o.walking ? 1 : 0, roll = u < 0 ? -u * 2.4 : 0, sp = o.t * (w ? 3 : .5) + roll * 4;
  for (const [x, c] of [[-24, dk('#4a3a2a', .2)], [24, '#4a3a2a']]) { g.save(); g.translate(x, -14); g.rotate(sp + x); V(E(0, 0, 14, 13), c, 0, 0, 14, 1.8); F(E(0, 0, 10, 9), 'rgba(0,0,0,0)'); L(E(0, 0, 10, 9), dk(c, .3), 1.6); for (let i = 0; i < 6; i++) L(SP(`M0,0 L${Math.cos(i * 1.05) * 10},${Math.sin(i * 1.05) * 9}`), lt(c, .2), 2); V(E(0, 0, 3, 3), '#c8a040', 0, 0, 3, 1); g.restore(); }
  g.save(); g.translate(0, (w ? -Math.abs(Math.sin(o.ph * 1.2)) * 3 : 0) - roll * 4); g.rotate((w ? Math.sin(o.ph * 1.2) * .05 : 0) + roll * .4 - (u > 0 ? u * .1 : 0));
  for (let i = 0; i < 3; i++) { const a = -1.6 + (i - 1) * .9; L(SP(`M${Math.cos(a) * 30},${-44 + Math.sin(a) * 26} q${Math.cos(a) * 10},-4 ${Math.cos(a) * 14},${-10 + Math.sin(o.t * 2 + i) * 4} q4,-4 0,-6`), '#4a7a2a', 2); }
  const body = SP('M-36,-30 Q-38,-64 -10,-70 Q0,-74 10,-70 Q38,-64 36,-30 Q34,-8 0,-8 Q-34,-8 -36,-30Z'); V(body, pk, 0, -40, 38);
  g.save(); g.clip(body); for (const x of [-22, -8, 8, 22]) L(SP(`M${x},-72 Q${x * 1.4},-40 ${x},-8`), pd, 2.4); g.restore();
  V(SP('M-4,-70 Q-6,-80 0,-86 Q6,-82 4,-70Z'), '#5a7a2a', 0, -78, 5, 1.6); V(SP('M2,-80 Q12,-90 18,-82 Q10,-80 4,-76Z'), '#6aa044', 10, -82, 6, 1.4);
  const gl = .8 + Math.sin(o.t * 6) * .2 + (o.mood === 3 ? .4 : 0); glowB(4, -38, 30 * gl, 'rgba(255,190,60,.55)');
  const eye = (x, d) => { const a = o.mood === 0 ? 0 : o.mood === 4 ? -.4 : .5; F(SP(`M${x - 7},${-44 + d * a * 4} L${x + 7},${-44 - d * a * 4} L${x + 3},-36 L${x - 5},-36Z`), '#ffe07a', '#ffb030'); };
  if (o.mood === 4) { L(SP('M-14,-44 l8,4 l-8,4 M18,-44 l-8,4 l8,4'), '#3a1a0a', 2.6); } else { eye(-10, 1); eye(16, -1); }
  F(PL([2, -36, 6, -30, -1, -30]), '#ffe07a', '#ffb030');
  const mo = o.mood === 3 ? 8 : o.mood === 2 ? 4 : 2; F(SP(`M-18,-26 L-12,-28 L-10,-24 L-4,-28 L-1,-23 L5,-28 L8,-23 L13,-28 L16,-24 L22,-27 Q14,${-16 + mo} 2,${-15 + mo} Q-12,${-16 + mo} -18,-26Z`), '#ffe07a', '#ffb030');
  g.restore();
}
function marzapaneD(o) {                                        // la Strega del Marzapane: grassoccia, tutta caramelle pastello, cappello a gelatina, glassa che cola, codette, bastone lecca-lecca
  const dr = '#f4a8c8', dr2 = '#a8e0f0', sk = '#f8d8c0', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 2.6), sw = Math.sin(o.ph) * (w ? 3 : 0), cast = o.mood === 2 || o.mood === 3;
  for (const x of [-5, 5]) V(E(x + 3 + (w ? Math.sin(o.ph + (x > 0 ? 0 : Math.PI)) * 4 : 0), -2, 5, 3), '#8a5ab8', x, -2, 5, 1.2);
  g.save(); g.translate(0, b); g.rotate((u > 0 ? -.08 * u : .12 * -u));
  const sk1 = SP(`M-10,-48 Q-26,-24 ${-24 + sw},-4 Q0,2 ${24 + sw},-4 Q26,-24 10,-48Z`); V(sk1, dr, 0, -26, 28);
  g.save(); g.clip(sk1); for (let x = -24; x < 24; x += 8) F(SP(`M${x},-50 L${x + 4},-50 L${x + 6 + sw},0 L${x + 2 + sw},0Z`), '#fff0f6'); const cs = ['#e8384a', '#4ac060', '#3a8ae8', '#f2c14e', '#a85ae8']; for (let i = 0; i < 16; i++) { const x = -20 + (i * 37) % 40, y = -40 + (i * 23) % 36; g.save(); g.translate(x, y); g.rotate(i); F(SP('M-1.6,-.6 L1.6,-.6 L1.6,.6 L-1.6,.6Z'), cs[i % 5]); g.restore(); } g.restore();
  F(SP(`M${-24 + sw},-4 Q-20,2 -16,-2 Q-14,6 -10,0 Q-6,8 -2,0 Q2,6 6,0 Q10,8 14,-2 Q18,4 ${24 + sw},-4 L${24 + sw},-8 L${-24 + sw},-8Z`), '#fff6fa');
  limb(-10, -52, 1.7 + Math.sin(o.ph) * .4 * w, 9, -.5, 8, 4.4, 3.6, 3, dk(sk, .15));
  V(E(0, -54, 12, 10), dr2, 0, -54, 12); for (const [x, y, c] of [[-4, -58, '#e8384a'], [4, -52, '#f2c14e'], [-2, -50, '#4ac060']]) V(E(x, y, 2, 2), c, x, y, 2, .8);
  g.save(); g.translate(2, -72); g.rotate(Math.sin(o.t * 2) * .06 + (o.mood === 3 ? -.1 : o.mood === 4 ? .22 : 0)); g.scale(1.15, 1.15);
  V(E(1, 0, 10.4, 10), sk, 1, 0, 10);
  F(E(-5, 4, 3.2, 2.2), 'rgba(250,110,140,.5)'); F(E(8, 4, 2.6, 1.8), 'rgba(250,110,140,.5)');
  eyesX(o, sk, [[-2, -2, 2.8, 1], [5, -2.2, 2.3, -1]], 'lashes', '#e84a8a'); browsX(o, [[-2, -6.4, 5, 1], [5, -6.2, 4, -1]], '#c84a8a', 1.6, 'arch');
  V(E(8, 1, 2.4, 2), '#f0907a', 8, 1, 2, 1); mouthX(o, 2.6, 6, 7, 'grin', { lips: '#e8384a' });
  for (const sx of [-1, 1]) V(E(sx * 10, 4, 4, 5.4), '#f2e0a0', sx * 10, 4, 4, 1.4);
  V(SP('M-13,-4 Q0,-10 14,-4 Q14,-1 11,-1 Q0,-6 -10,-1 Q-14,-1 -13,-4Z'), '#8a5ab8', 0, -4, 13, 1.4);
  V(SP('M-9,-6 Q-6,-20 0,-24 Q8,-20 10,-6 Q0,-9 -9,-6Z'), '#4ac060', 0, -14, 10); F(E(-2, -16, 2, 4), 'rgba(255,255,255,.5)'); V(E(0, -26, 3.4, 3.4), '#e8384a', 0, -26, 3, 1);
  g.restore();
  const h = limb(10, -52, (cast ? -1.2 : .4) - u * .6, 9, -.4, 8, 4.4, 3.6, 3, sk);
  g.save(); g.translate(h[0], h[1]); g.rotate(-.1 + (cast ? .5 : 0)); seg(0, 22, 0, -20, 2.2, '#fff6fa'); for (let y = 18; y > -20; y -= 6) L(SP(`M-1.6,${y} l3.2,-3`), '#e8384a', 1.4);
  const lp = SP('M0,-36 m-11,0 a11,11 0 1,0 22,0 a11,11 0 1,0 -22,0'); V(lp, '#ff8ac8', 0, -36, 11, 1.6); g.save(); g.clip(lp); for (let i = 0; i < 4; i++) L(SP(`M0,-36 m${-10 + i * 2},0 a${10 - i * 2.4},${10 - i * 2.4} 0 1,1 ${20 - i * 4.8},0`), i % 2 ? '#fff' : '#f2e070', 2.4); g.restore(); if (cast) glowB(0, -36, 16, 'rgba(255,160,220,.6)'); g.restore();
  V(E(h[0], h[1], 3.2, 3.2), sk, h[0], h[1], 3, 1.2);
  g.restore();
}
function giganteghD(o) {                                        // il Gigante di Ghiaccio: corpo di cristallo a facce, barba di ghiaccioli, occhi azzurri, fiato gelato; enorme e lento
  const ic = '#a8d8f0', id = dk(ic, .3), u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 4), sw = Math.sin(o.ph);
  const facet = (p, cx, cy, r) => { V(p, ic, cx, cy, r, 2.2); g.save(); g.clip(p); F(PL([cx - r, cy - r, cx, cy - r * .2, cx - r * .2, cy + r]), 'rgba(255,255,255,.35)'); F(PL([cx + r, cy - r * .4, cx + r * .2, cy + r * .2, cx + r, cy + r]), 'rgba(40,80,140,.25)'); L(SP(`M${cx - r * .2},${cy - r} L${cx},${cy} L${cx + r},${cy - r * .2} M${cx},${cy} L${cx - r * .4},${cy + r}`), 'rgba(255,255,255,.5)', 1); g.restore(); };
  for (const [x, off] of [[-12, Math.PI], [12, 0]]) { const a = w ? Math.sin(o.ph + off) * .35 : 0, kx = x + Math.sin(a) * 22, fx = kx + Math.sin(a) * 4; facet(PL([x - 9, -52, x + 9, -52, kx + 8, -26, kx - 8, -26]), x, -40, 12); facet(PL([kx - 8, -28, kx + 8, -28, fx + 12, 0, fx - 10, 0]), kx, -14, 12); }
  g.save(); g.translate(0, b); g.rotate(.06 + w * .05 + sw * .03 * w + (u > 0 ? -.08 * u : .1 * -u));
  const hb = limb(-30, -110, 1.6 + sw * .3 * w + u * .3, 26, -.3, 24, 11, 9, 8, id); facet(PL([hb[0] - 9, hb[1] - 8, hb[0] + 9, hb[1] - 9, hb[0] + 10, hb[1] + 8, hb[0] - 9, hb[1] + 9]), hb[0], hb[1], 9);
  facet(PL([-34, -112, -10, -126, 22, -124, 36, -106, 30, -70, 18, -50, -18, -50, -30, -70]), 0, -88, 36);
  facet(PL([-20, -54, 20, -54, 24, -40, -24, -40]), 0, -47, 22);
  g.save(); g.translate(6, -140); g.rotate(Math.sin(o.t * 1.2) * .03 + (o.mood === 3 ? -.08 : o.mood === 4 ? .18 : 0)); g.scale(1.15, 1.15);
  facet(PL([-14, -12, -6, -22, 10, -22, 16, -10, 14, 6, -12, 6]), 0, -8, 16);
  for (let i = 0; i < 4; i++) V(PL([-12 + i * 3, -20, -10 + i * 4, -32 - (i % 2) * 6, -6 + i * 4, -21]), lt(ic, .2), -8 + i * 4, -26, 4, 1.2);
  eyesX(o, ic, [[-1, -9, 3.2, 1], [8, -9.4, 2.6, -1]], 'glow', '#4ad8ff'); browsX(o, [[-1, -14, 7, 1], [8, -14, 5.6, -1]], '#5a8ab0', 3.4, 'thick');
  for (let i = 0; i < 7; i++) { const x = -12 + i * 4, l = 10 + (i % 3) * 5; V(PL([x - 2, 4, x + 2, 4, x, 4 + l]), lt(ic, .3), x, 4 + l / 2, 3, 1.2); }
  mouthX(o, 3, 0, 12, 'frown');
  if (o.mood >= 2) for (let i = 0; i < 4; i++) { const k = (o.t * 1.4 + i / 4) % 1; g.save(); g.globalAlpha = (1 - k) * .7; F(E(12 + k * 26, 2 + Math.sin(k * 6) * 3, 3 + k * 6, 2 + k * 4), '#e8f8ff'); g.restore(); }
  g.restore();
  const h = limb(30, -110, .8 - 1.9 * u, 26, -.4, 24, 11, 9, 8, ic); facet(PL([h[0] - 10, h[1] - 9, h[0] + 10, h[1] - 10, h[0] + 11, h[1] + 9, h[0] - 10, h[1] + 10]), h[0], h[1], 10);
  g.restore();
  for (let i = 0; i < 3; i++) { const k = (o.t * .5 + i / 3) % 1; g.save(); g.globalAlpha = (1 - k) * .4; F(E(-20 + i * 20, -4 - k * 10, 8 + k * 6, 3), '#e8f8ff'); g.restore(); }
}
function uncinoD(o) {                                           // Capitan Uncino: snello e vanitoso, giacca rossa lunga, cappellone con la piuma, riccioli neri, baffetti, uncino d'argento e sciabola
  const coat = '#b8202e', sk = '#f0d0b8', hair = '#1a1428', gold = '#f2c14e', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 2.6), sw = Math.sin(o.ph);
  for (const [x, off, c] of [[-4, Math.PI, '#2a2a34'], [4, 0, '#3a3a46']]) { const f = legB(x, -42, 19, 19, 4, 3.4, 3, o, off, c, .6); V(SP(`M${f[0] - 4},${f[1] - 8} L${f[0] + 5},${f[1] - 8} L${f[0] + 9},${f[1]} L${f[0] - 4},${f[1]}Z`), '#1a1420', f[0] + 2, f[1] - 3, 6, 1.4); }
  g.save(); g.translate(0, b); g.rotate(-.04 + (w ? sw * .04 : 0) + (u > 0 ? -.08 * u : .14 * -u));
  const tails = SP(`M-10,-56 Q-16,-36 ${-18 + sw * 2},-22 L${-6 + sw},-28 L-2,-46Z`); V(tails, dk(coat, .2), -10, -38, 12);
  const hb = limb(-8, -84, 1.6 + sw * .4 * w, 12, -.6, 11, 3.6, 3, 2.6, dk(coat, .25)); V(SP(`M${hb[0] - 4},${hb[1]} L${hb[0] + 4},${hb[1]} L${hb[0] + 3},${hb[1] + 5} L${hb[0] - 3},${hb[1] + 5}Z`), '#e8e0d0', hb[0], hb[1] + 2, 4, 1); const hk = SP(`M${hb[0]},${hb[1] + 5} q0,9 7,9 q6,0 6,-7`); L(hk, '#3a3a48', 5); L(hk, '#d8dce8', 3);
  const tor = SP('M-10,-88 Q0,-92 10,-88 L12,-50 Q0,-46 -12,-50Z'); V(tor, coat, 0, -70, 16);
  g.save(); g.clip(tor); F(SP('M-3,-88 L3,-88 L6,-60 L-6,-60Z'), '#f4f0ea'); for (const y of [-80, -70, -60]) { V(E(-6, y, 1.6, 1.6), gold, -6, y, 1.6, .8); V(E(6, y, 1.6, 1.6), gold, 6, y, 1.6, .8); } g.restore();
  F(SP('M-12,-54 L12,-54 L12,-50 L-12,-50Z'), '#2a1a14'); V(SP('M-3,-55 L3,-55 L3,-49 L-3,-49Z'), gold, 0, -52, 3, 1);
  V(SP('M-4,-90 Q0,-84 4,-90 Q6,-84 2,-80 L-2,-80 Q-6,-84 -4,-90Z'), '#f4f0ea', 0, -86, 5, 1.2);
  g.save(); g.translate(2, -102); g.rotate(Math.sin(o.t * 1.6) * .04 + (o.mood === 3 ? -.1 : o.mood === 4 ? .22 : 0)); g.scale(1.1, 1.1);
  for (const [x, y] of [[-10, 0], [-11, 6], [-9, 12], [9, 6], [10, 12]]) { const c = SP(`M${x},${y - 3} q${x < 0 ? -5 : 5},3 0,6`); L(c, '#0a0814', 4.6); L(c, hair, 2.6); }
  V(SP('M-7,-4 Q-8,-13 1,-13 Q9,-12 9,-3 Q9,7 3,10 Q-5,9 -7,-4Z'), sk, 1, -2, 10);
  eyesX(o, sk, [[0, -3, 2.6, 1], [6, -3.2, 2.2, -1]], 'lidded', '#3a6ac8'); browsX(o, [[0, -7, 5.4, 1], [6, -7, 4.4, -1]], hair, 2, 'arch');
  V(PL([5, -2, 10, 2, 5, 3]), sk, 7, 1, 3, 1);
  L(SP('M-1,4.4 Q2,3 4,5 Q6,3 9,4.4'), hair, 2); L(SP('M9,4.4 q2,-1 2,-3 M-1,4.4 q-2,-1 -2,-3'), hair, 1.2); mouthX(o, 4, 7, 5, 'smirk');
  V(SP('M-18,-8 Q0,-18 20,-8 Q16,-4 0,-10 Q-14,-4 -18,-8Z'), '#2a1a3a', 1, -9, 18, 1.6); V(SP('M-12,-10 Q-6,-26 2,-24 Q10,-26 14,-10 Q0,-14 -12,-10Z'), '#2a1a3a', 1, -17, 13); L(SP('M-12,-10 Q0,-14 14,-10'), gold, 1.6);
  const pf = SP(`M-4,-20 Q-16,${-34 + Math.sin(o.t * 3) * 2} -26,${-24 + Math.sin(o.t * 3) * 3} Q-14,-24 -4,-16Z`); V(pf, '#f4f0ea', -14, -24, 10, 1.4); L(SP(`M-4,-18 Q-14,-28 -24,${-24 + Math.sin(o.t * 3) * 3}`), '#c8c4d0', .9);
  g.restore();
  const h = limb(8, -84, .9 - 2 * u, 12, -.5, 11, 3.6, 3, 2.6, coat);
  atHand(h, -1, () => { V(SP('M-5,0 Q0,4 5,0 L5,3 Q0,7 -5,3Z'), gold, 0, 2, 5, 1); seg(0, 3, 0, 8, 1.8, '#3a2a1a'); V(SP('M-1.6,0 Q-3,-20 3,-34 Q4,-20 1.6,0Z'), '#e3e9f4', 0, -16, 16, 1.6); });
  V(E(h[0], h[1], 2.4, 2.4), sk, h[0], h[1], 2.4, 1.2);
  g.restore();
}
function burattinoD(o, ph0) {                                   // un burattino appeso ai fili
  const sk = '#e8b890', c = ['#3a8ac8', '#e8384a', '#4ac060'][Math.abs(Math.round(ph0)) % 3], dg = Math.sin(o.t * 3 + ph0) * .4;
  g.save(); g.rotate(Math.sin(o.t * 2 + ph0) * .1);
  for (const sx of [-1, 1]) { taper(sx * 3, -14, sx * 4 + Math.sin(o.t * 4 + sx + ph0) * 3, -2, 1.8, 1.4, '#7a5a3a', 1); V(E(sx * 4 + Math.sin(o.t * 4 + sx + ph0) * 3, -1, 2.4, 1.4), '#3a2418', 0, 0, 1, .6); }
  V(SP('M-5,-26 L5,-26 L6,-12 L-6,-12Z'), c, 0, -19, 6, 1.4); L(SP('M-5,-16 L5,-16'), '#2a1a14', 1.2);
  for (const sx of [-1, 1]) taper(sx * 5, -24, sx * 9, -16 + sx * dg * 6, 1.6, 1.4, c, 1);
  V(E(0, -31, 5.4, 5.4), sk, 0, -31, 5, 1.4); F(E(-2, -31, .9, .9), INK); F(E(2, -31, .9, .9), INK); F(E(-3.4, -28.6, 1.4, 1), 'rgba(240,80,80,.6)'); F(E(3.4, -28.6, 1.4, 1), 'rgba(240,80,80,.6)'); L(SP('M-2,-28 Q0,-26.6 2,-28'), INK, 1); F(SP('M-5,-34 Q0,-40 5,-34 L4,-36 L0,-40 L-4,-36Z'), c);
  g.restore();
}
function mangiafuocoD(o) {                                      // Mangiafuoco: burattinaio enorme e panciuto, barba nera fino a terra, giacca rossa, regge la croce coi fili del burattino
  const coat = '#8a1a2a', sk = '#e8a888', bd = '#141018', u = o.u, w = o.walking ? 1 : 0, b = bobOf(o, 3.6), sw = Math.sin(o.ph);
  for (const [x, off, c] of [[-10, Math.PI, '#2a1a14'], [10, 0, '#3a2418']]) { const f = legB(x, -40, 18, 18, 9, 7, 6, o, off, c, .45); V(SP(`M${f[0] - 7},${f[1] - 5} Q${f[0] + 8},${f[1] - 7} ${f[0] + 12},${f[1]} L${f[0] - 7},${f[1]}Z`), '#1a0e0a', f[0] + 2, f[1] - 2, 9, 1.6); }
  g.save(); g.translate(0, b); g.rotate((w ? sw * .04 : 0) + (u > 0 ? -.06 * u : .1 * -u));
  limb(-26, -112, 1.6 + sw * .3 * w, 20, -.5, 18, 9, 7, 6, dk(coat, .25));
  const tor = SP('M-30,-116 Q0,-130 30,-116 Q42,-80 30,-48 Q0,-36 -30,-48 Q-42,-80 -30,-116Z'); V(tor, coat, 0, -82, 44);
  g.save(); g.clip(tor); F(E(4, -70, 22, 26), '#f4e8c8'); for (const y of [-96, -80, -64]) { V(E(-16, y, 2.4, 2.4), '#f2c14e', -16, y, 2.4, .8); } g.restore();
  g.save(); g.translate(4, -134); g.rotate(Math.sin(o.t * 1.4) * .04 + (o.mood === 3 ? -.1 : o.mood === 4 ? .2 : 0)); g.scale(1.2, 1.2);
  const beard = SP(`M-12,0 Q-14,30 -8,60 Q-4,${100 + Math.sin(o.t * 2) * 3} 2,${108 + Math.sin(o.t * 2 + 1) * 3} Q6,${100 + Math.sin(o.t * 2 + 2) * 3} 9,60 Q14,30 13,0 Q8,8 0,7 Q-8,8 -12,0Z`); V(beard, bd, 0, 50, 26); g.save(); g.clip(beard); for (const x of [-8, -2, 4, 10]) L(SP(`M${x},6 Q${x + 4},50 ${x - 2},104`), lt(bd, .25), 1.2); g.restore();
  V(SP('M-12,-4 Q-12,-17 1,-17 Q14,-17 14,-4 Q14,6 1,8 Q-12,6 -12,-4Z'), sk, 1, -4, 14);
  V(SP('M-13,-6 Q-14,-20 1,-21 Q15,-20 15,-6 Q10,-14 1,-14 Q-8,-14 -13,-6Z'), bd, 1, -14, 14);
  eyesX(o, sk, [[-3, -6, 3.4, 1], [6, -6.2, 2.8, -1]], 'wide', '#4a1a1a'); browsX(o, [[-3, -11, 8, 1], [6, -11, 6.4, -1]], bd, 4, 'bushy');
  V(E(3, 0, 5, 4), '#d87a6a', 3, 0, 5, 1.4);
  L(SP('M-10,4 Q-4,8 2,5 Q8,8 14,4'), bd, 3.4); mouthX(o, 2, 8, 10, 'frown');
  g.restore();
  const ar = u > 0 ? -1.4 - u * .6 : u < 0 ? -.3 : -.7 + Math.sin(o.t * 2) * .1, h = limb(26, -112, ar, 22, -.2, 20, 9, 7, 6, coat); V(E(h[0], h[1], 6, 6), sk, h[0], h[1], 6, 1.4);
  g.save(); g.translate(h[0], h[1] - 4); g.rotate(Math.sin(o.t * 2) * .15); V(SP('M-14,-2 L14,-2 L14,2 L-14,2Z'), '#6a4a2a', 0, 0, 14, 1.2); V(SP('M-2,-12 L2,-12 L2,10 L-2,10Z'), '#6a4a2a', 0, 0, 10, 1.2);
  const px = Math.sin(o.t * 2) * 6, py = 54; for (const [sx, sy] of [[-13, 0], [13, 0], [0, -11], [0, 10]]) L(SP(`M${sx},${sy} L${px + sx * .3},${py - 30}`), 'rgba(240,240,255,.6)', .8);
  g.translate(px, py); burattinoD(o, 1); g.restore();
  g.restore();
}
Object.assign(DRAW, { kraken: krakenD, idra: idraD, bandersnatch: bandersD, zucca: zuccaD, marzapane: marzapaneD, gigantegh: giganteghD, uncino: uncinoD, mangiafuoco: mangiafuocoD });
// ---------- Kraken e Zucca rifatti: più slancio e dettagli ----------
function krakenD(o) {                                           // il Kraken: mantello lungo inclinato all'indietro con creste e cirripedi, becco da pappagallo, tentacoli a S, alcuni alzati in aria
  const sk = '#7a3a6a', sd = dk(sk, .35), bel = '#c88aa8', u = o.u, w = o.walking ? 1 : 0, b = Math.sin(o.t * 1.6) * 2 + (w ? -Math.abs(Math.sin(o.ph * .8)) * 3 : 0), lash = u < 0 ? -u : 0, rear = u > 0 ? u : 0;
  for (let i = 0; i < 3; i++) { const k = (o.t * .8 + i / 3) % 1; g.save(); g.globalAlpha = (1 - k) * .7; L(E(0, 0, 30 + k * 30, 5 + k * 5), '#bfe8ff', 1.6); g.restore(); }
  F(E(0, 0, 50, 8), 'rgba(40,110,160,.55)'); L(E(0, 0, 50, 8), '#8ad0f0', 1.6);
  for (const [x, a, ph] of [[-26, Math.PI * .95, 0], [-18, -2.2, 1.4], [-10, Math.PI * .8, 2.2]]) tentacle(x, -12 + b, a + Math.sin(o.t + ph) * .1, 40, 5, o.t * 2.2 + ph, sd);
  tentacle(-14, -18 + b, -1.9 - rear * .4, 54 + rear * 10, 5.6, o.t * 1.8 + 3, sd, 1.4);
  g.save(); g.translate(4, b); g.rotate(-.05 - rear * .12 + (u < 0 ? .1 * -u : 0));
  const man = SP('M-20,-18 Q-26,-40 -22,-60 Q-18,-86 -2,-104 Q8,-112 14,-104 Q22,-88 24,-64 Q26,-40 22,-20 Q0,-12 -20,-18Z');
  g.save(); g.translate(0, -20); g.rotate(-.28); g.translate(0, 20);
  V(man, sk, 2, -60, 46);
  g.save(); g.clip(man); const gr = g.createLinearGradient(-24, 0, 26, 0); gr.addColorStop(0, 'rgba(255,200,230,.25)'); gr.addColorStop(1, 'rgba(30,10,40,.35)'); g.fillStyle = gr; g.fillRect(-30, -116, 60, 104);
  for (let i = 0; i < 4; i++) L(SP(`M${-16 + i * 9},-26 Q${-20 + i * 9},-60 ${-6 + i * 6},-98`), sd, 2);
  for (const [x, y, r] of [[-12, -70, 3.6], [6, -84, 2.8], [12, -56, 3.2], [-6, -46, 2.4], [-14, -90, 2.4], [16, -76, 2]]) { F(E(x, y, r, r * .8), lt(sk, .3)); F(E(x - r * .3, y - r * .3, r * .3, r * .24), 'rgba(255,255,255,.5)'); }
  for (const [x, y] of [[-2, -96], [6, -100], [2, -92]]) { V(PL([x - 3, y + 2, x, y - 4, x + 3, y + 2]), '#d8d0c0', x, y, 3, 1); }
  L(SP('M-8,-74 l6,5 l-4,2 l6,4'), '#3a1430', 1.4);
  g.restore();
  g.restore();
  g.restore();
  g.save(); g.translate(14, -34 + b); g.rotate(-rear * .12 + (o.mood === 4 ? .2 : 0)); g.scale(1.3, 1.3);
  V(SP('M-16,6 Q-18,-10 -4,-14 Q12,-16 20,-6 Q24,4 16,10 Q0,14 -16,6Z'), sk, 2, -2, 18);
  g.save(); g.clip(SP('M-16,6 Q-18,-10 -4,-14 Q12,-16 20,-6 Q24,4 16,10 Q0,14 -16,6Z')); F(SP('M-16,4 Q2,10 22,2 L22,14 L-16,14Z'), bel); g.restore();
  V(SP('M16,-4 Q24,-6 26,-1 Q22,0 18,1Z'), sk, 21, -2, 4, 1.2);
  eyesX(o, sk, [[-6, -6, 5.4, 1], [8, -6.6, 4.2, -1]], 'slit', '#f2d040'); browsX(o, [[-6, -14, 12, 1], [8, -13, 9, -1]], sd, 4, 'thick');
  const op = o.mood === 3 ? .5 : o.mood === 2 ? .2 : .04;
  g.save(); g.translate(2, 8); V(SP(`M-5,0 Q0,-4 5,0 L1,${6}Z`), '#2a1a20', 0, 2, 4, 1.2); g.rotate(op); V(SP('M-4,1 Q0,6 4,1 L0,8Z'), '#3a2428', 0, 4, 4, 1.2); g.restore();
  g.restore();
  for (let i = 0; i < 4; i++) { const a = 1.2 - i * .32 - lash * (i < 2 ? 1.3 : 0), len = 38 + (i < 2 ? lash * 32 : 0) + i * 3; tentacle(-4 + i * 9, -10 + b, a, len, 6, o.t * 2.6 + i * 1.3, sk, i < 2 && lash ? .3 : 1.2); }
  tentacle(22, -20 + b, -.9 - rear * .8 + Math.sin(o.t * 1.4) * .1, 44, 5.4, o.t * 2 + 5, sk, 1.3);
}
function zuccaD(o) {                                            // la Zucca Stregata: zucca bitorzoluta e storta, intagliata con denti aguzzi e una candela dentro, picciolo a corno, telaio d'oro rotto della carrozza, ruote spaiate, viticci spinosi come braccia
  const pk = '#e8842a', pd = dk(pk, .32), gold = '#d8a83a', u = o.u, w = o.walking ? 1 : 0, roll = u < 0 ? -u * 2.4 : 0, sp = o.t * (w ? 3 : .5) + roll * 4;
  const wheel = (x, y, r, c, sp2) => { g.save(); g.translate(x, y); g.rotate(sp2); V(E(0, 0, r, r), c, 0, 0, r, 1.8); L(E(0, 0, r * .72, r * .72), dk(c, .3), 1.6); for (let i = 0; i < 7; i++) { if (i === 3) continue; L(SP(`M0,0 L${Math.cos(i * .9) * r * .72},${Math.sin(i * .9) * r * .72}`), lt(c, .25), 2); } V(E(0, 0, r * .22, r * .22), gold, 0, 0, 2, 1); g.restore(); };
  wheel(-26, -13, 13, '#4a3a2a', sp); wheel(28, -10, 10, '#5a4632', sp * 1.3 + 1);
  g.save(); g.translate(0, (w ? -Math.abs(Math.sin(o.ph * 1.2)) * 4 : 0) - roll * 5); g.rotate(.06 + (w ? Math.sin(o.ph * 1.2) * .06 : 0) + roll * .45 - (u > 0 ? u * .14 : 0));
  L(SP('M-30,-18 Q-36,-34 -30,-46 M32,-16 Q40,-30 34,-44 M-30,-18 L32,-16'), dk(gold, .5), 5); L(SP('M-30,-18 Q-36,-34 -30,-46 M32,-16 Q40,-30 34,-44 M-30,-18 L32,-16'), gold, 2.6);
  for (const [x, y, d] of [[-34, -40, -1], [38, -36, 1]]) { L(SP(`M${x},${y} q${d * 6},-4 ${d * 4},-10 q${-d * 2},-3 ${-d * 4},0`), gold, 2); }
  const body = SP('M-34,-24 Q-42,-52 -24,-70 Q-14,-80 -2,-76 Q6,-82 16,-78 Q36,-70 38,-46 Q40,-26 30,-14 Q14,-6 0,-8 Q-20,-6 -30,-14 Q-36,-18 -34,-24Z'); V(body, pk, 0, -44, 40);
  g.save(); g.clip(body); for (const [x, c] of [[-24, 1.5], [-10, 1.25], [6, 1.15], [22, 1.3]]) L(SP(`M${x},-80 Q${x * c},-44 ${x * .9},-6`), pd, 2.6); F(E(-14, -66, 12, 6), 'rgba(255,240,200,.25)');
  for (const [x, y, r] of [[18, -28, 4], [-26, -40, 3], [26, -60, 2.4]]) F(E(x, y, r, r * .8), 'rgba(90,60,20,.45)');
  V(SP('M24,-56 L34,-56 L34,-40 L24,-40Z'), '#3a2a1a', 29, -48, 6, 1.2); F(SP('M25.6,-54 L32.4,-54 L32.4,-42 L25.6,-42Z'), 'rgba(255,200,90,.6)'); g.restore();
  V(SP('M-4,-74 Q-8,-88 -2,-96 Q8,-100 10,-92 Q4,-90 2,-84 Q2,-78 4,-74Z'), '#5a6a2a', 2, -86, 7, 1.6);
  V(SP('M4,-82 Q16,-94 26,-86 Q16,-84 8,-78Z'), '#6aa044', 14, -86, 7, 1.4); L(SP('M8,-80 L22,-87'), dk('#6aa044', .3), .9);
  for (let i = 0; i < 2; i++) { const k = (o.t * .9 + i / 2) % 1; g.save(); g.globalAlpha = (1 - k) * .5; F(E(6 + Math.sin(k * 6) * 3, -96 - k * 22, 3 + k * 5, 3 + k * 4), '#8a8494'); g.restore(); }
  const gl = .8 + Math.sin(o.t * 7) * .15 + Math.sin(o.t * 13) * .08 + (o.mood === 3 ? .4 : 0); glowB(2, -40, 32 * gl, 'rgba(255,180,50,.6)');
  const eye = (x, d, r) => { const a = o.mood === 0 ? .2 : o.mood === 4 ? -.3 : .6; F(SP(`M${x - r},${-50 + d * a * 5} L${x + r},${-50 - d * a * 5} L${x + r * .4},-40 L${x - r * .6},-42Z`), '#ffe07a', '#ffb030'); F(E(x, -44, r * .25, r * .25), '#fff6d0'); };
  if (o.mood === 4) L(SP('M-18,-50 l9,5 l-9,5 M20,-52 l-9,5 l9,5'), '#3a1a0a', 3); else { eye(-12, 1, 8); eye(16, -1, 6.4); }
  F(PL([2, -40, 7, -32, -2, -32]), '#ffe07a', '#ffb030');
  const mo = o.mood === 3 ? 10 : o.mood === 2 ? 5 : 2; const teeth = SP(`M-24,-26 L-20,-30 L-16,-23 L-11,-30 L-7,-22 L-2,-30 L2,-21 L7,-30 L11,-22 L16,-30 L20,-24 L26,-28 Q18,${-14 + mo} 2,${-12 + mo} Q-16,${-13 + mo} -24,-26Z`); F(teeth, '#ffe07a', '#ffb030');
  for (const x of [-14, -4, 6, 16]) F(PL([x, -12 + mo - 1, x + 2.4, -18 + mo, x + 4.6, -12 + mo]), pk);
  g.restore();
  for (const [x, y, a, d] of [[-30, -40, -2.6, -1], [34, -34, -.5, 1]]) { const ext = (u < 0 && d > 0) ? -u * 22 : 0, pts = []; for (let i = 0; i <= 8; i++) { const k = i / 8; pts.push([x + Math.cos(a + Math.sin(o.t * 2 + i * .6) * .3 * k) * (24 + ext) * k + d * Math.sin(k * 5 + o.t) * 3, y + Math.sin(a) * (24 + ext) * k - Math.sin(k * Math.PI) * 6]); }
    const v = SP('M' + pts.map(q => q.join(',')).join(' L')); L(v, '#2a4a1a', 5); L(v, '#4a7a2a', 3); for (let i = 2; i < 8; i += 2) F(PL([pts[i][0], pts[i][1] - 1, pts[i][0] + 2, pts[i][1] - 5, pts[i][0] + 3, pts[i][1] - 1]), '#2a4a1a'); const e = pts[8]; L(SP(`M${e[0]},${e[1]} q${d * 6},-2 ${d * 4},-8 q${-d * 3},-2 ${-d * 4},2`), '#4a7a2a', 2); }
}
Object.assign(DRAW, { kraken: krakenD, zucca: zuccaD });
function tentO(x0, y0, a0, len, w0, bend, ph, col, under) {      // tentacolo da polpo gigante: si arriccia in punta, ventose sul lato interno della curva
  const n = 16, pts = []; let a = a0, x = x0, y = y0;
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([x, y, w0 * Math.pow(1 - t, .85) + .6, a]); a += bend * Math.pow(t, 2.5) * .32 + Math.sin(ph + i * .5) * .07; x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; }
  const sd = bend >= 0 ? 1 : -1, side = (i, k) => { const q = pts[i], aa = q[3] + sd * Math.PI / 2; return [q[0] + Math.cos(aa) * q[2] * k, q[1] + Math.sin(aa) * q[2] * k]; };
  const p = new Path2D(); for (let i = 0; i <= n; i++) { const s = side(i, -1); i ? p.lineTo(s[0], s[1]) : p.moveTo(s[0], s[1]); }
  for (let i = n; i >= 0; i--) { const s = side(i, 1); p.lineTo(s[0], s[1]); } p.closePath();
  V(p, col, x0, y0 - len * .3, len * .6, 1.9);
  g.save(); g.clip(p); const u2 = new Path2D(); for (let i = 0; i <= n; i++) { const s = side(i, .25); i ? u2.lineTo(s[0], s[1]) : u2.moveTo(s[0], s[1]); } for (let i = n; i >= 0; i--) { const s = side(i, 1.4); u2.lineTo(s[0], s[1]); } u2.closePath(); F(u2, under); g.restore();
  for (let i = 1; i < n - 1; i++) { const s = side(i, .62), r = pts[i][2] * .34; if (r < .9) break; F(E(s[0], s[1], r, r), lt(under, .3)); L(E(s[0], s[1], r, r), dk(under, .35), .9); F(E(s[0], s[1], r * .4, r * .4), dk(under, .3)); }
  return pts[n];
}
function krakenD(o) {                                           // il Kraken: polpo mostruoso gigante che emerge dalla pozza — testa enorme a sacco piena di verruche e vene, occhi gialli a pupilla orizzontale, otto tentacoli che si arricciano; niente bocca
  const sk = '#8a2d52', sd = dk(sk, .3), und = '#eeb0a2', u = o.u, m = o.mood, w = o.walking ? 1 : 0;
  const shoot = u < 0 ? -u : 0, coil = u > 0 ? u : 0, hurt = m === 4 ? 1 : 0, sw = Math.sin(o.t * 1.4);
  const b = sw * 2.4 + (w ? -Math.abs(Math.sin(o.ph * 1.6)) * 4 : 0) + hurt * 8;
  for (let i = 0; i < 3; i++) { const k = (o.t * .7 + i / 3) % 1; g.save(); g.globalAlpha = (1 - k) * .7; L(E(0, 0, 44 + k * 34, 7 + k * 6), '#bfe8ff', 1.6); g.restore(); }
  F(E(0, 0, 68, 11), 'rgba(18,58,92,.85)');
  // tentacoli dietro (più scuri)
  tentO(-48, 4, -1.85 - coil * .2 + Math.sin(o.t * 1.3) * .08, 112 - hurt * 24, 9.4, -1.1 - coil * .7, o.t * 2, sd, dk(und, .2));
  tentO(40, 4, -1.25 + coil * .15 + Math.sin(o.t * 1.5 + 1) * .08, 108 - hurt * 22, 9, 1.1 + coil * .7, o.t * 2 + 2, sd, dk(und, .2));
  // testa a sacco, inclinata all'indietro
  g.save(); g.translate(0, b); g.rotate(-.06 + sw * .03 - coil * .1 + shoot * .1 + hurt * .12);
  const hd = SP('M-30,4 Q-30,-22 -40,-48 Q-56,-88 -44,-118 Q-30,-146 -2,-140 Q24,-132 26,-100 Q28,-76 24,-62 Q34,-44 30,-24 Q28,-6 32,4Z');
  V(hd, sk, -14, -86, 64, 2.4);
  g.save(); g.clip(hd);
  F(SP('M8,-136 Q30,-120 26,-90 Q22,-70 30,-40 Q34,-14 32,6 L40,6 L40,-140Z'), dk(sk, .18));
  for (let i = 0; i < 16; i++) { const x = -40 + (i * 37 % 60), y = -128 + (i * 23 % 110), k = .5 + .5 * Math.sin(o.t * 2.6 + i * 1.9), r = 2 + (i % 3); F(E(x, y, r, r * .8), `rgba(${80 + k * 70},14,${50 + k * 40},${.35 + k * .35})`); }
  L(SP('M-20,-60 Q-28,-84 -24,-108 M-24,-90 Q-34,-98 -36,-112 M-24,-84 Q-12,-100 -10,-122 M-6,-70 Q2,-90 4,-112'), 'rgba(60,8,40,.45)', 1.6);
  L(SP('M-38,-104 Q-20,-126 6,-128'), 'rgba(255,220,230,.35)', 4);
  g.restore();
  for (const [x, y, r] of [[-30, -100, 4.4], [-14, -122, 3.6], [6, -116, 3], [-38, -76, 3.2], [-22, -86, 2.6], [12, -94, 2.6], [-4, -100, 2.2], [-34, -56, 2.6], [16, -76, 2], [-26, -32, 2.4]]) { const wp = E(x, y, r, r * .85); V(wp, lt(sk, .14), x, y, r, 1); F(E(x - r * .3, y - r * .35, r * .3, r * .25), 'rgba(255,230,240,.6)'); }
  V(SP('M-46,-82 Q-54,-84 -54,-74 Q-50,-70 -44,-72Z'), lt(sk, .1), -50, -78, 6, 1.4);
  // occhi enormi da polpo, pupilla orizzontale (nessuna bocca)
  const eye = (x, y, rx, ry, far) => {
    V(E(x, y, rx + 4, ry + 4), far ? dk(sk, .12) : sk, x - 1, y - 2, rx + 4, 1.8);
    if (m === 4) { L(SP(`M${x - rx},${y} Q${x},${y + ry * .6} ${x + rx},${y}`), INK, 2.6); L(SP(`M${x - rx + 1},${y - 3} l-3,-3 M${x + rx - 1},${y - 3} l3,-3`), INK, 1.4); return; }
    if (m >= 2) glowB(x, y, rx * 2.4, 'rgba(255,200,60,.5)');
    const ey = E(x, y, rx, ry); F(ey, '#ffd23a'); g.save(); g.clip(ey);
    F(E(x + rx * .55, y + ry * .45, rx * .9, ry * .8), 'rgba(200,110,0,.45)');
    const ph = m === 3 ? 1.1 : m === 2 ? 1.5 : 2.1 - (o.blink < .5 ? 2 : 0) * 0, pw = rx * (m === 3 ? .5 : .62);
    g.save(); g.translate(x + rx * .12, y + ry * .1); F(SP(`M${-pw},0 Q${-pw},${-ph} 0,${-ph} Q${pw},${-ph} ${pw},0 Q${pw},${ph} 0,${ph} Q${-pw},${ph} ${-pw},0Z`), INK); g.restore();
    F(E(x - rx * .4, y - ry * .45, rx * .22, ry * .2), '#fff');
    const lid = m === 2 ? .42 : m === 3 ? .12 : .2 + (o.blink < .5 ? .6 : 0), lr = far ? [.4, 1.5] : [1.6, .3];
    F(PL([x - rx - 2, y - ry - 2, x + rx + 2, y - ry - 2, x + rx + 2, y - ry + ry * 2 * lid * lr[1], x - rx - 2, y - ry + ry * 2 * lid * lr[0]]), sd);
    L(SP(`M${x - rx - 1},${y - ry + ry * 2 * lid * lr[0]} L${x + rx + 1},${y - ry + ry * 2 * lid * lr[1]}`), INK, 2.2);
    g.restore(); L(ey, INK, 2);
  };
  eye(-14, -50, 7, 6.4, 1);
  eye(14, -46, 11.5, 10.6, 0);
  L(SP('M0,-56 Q14,-66 30,-64'), sd, 4.4); L(SP('M-24,-64 Q-14,-64 -4,-58'), sd, 3.4);
  g.restore();
  // tentacoli davanti che escono dall'acqua
  tentO(-34, 5, -2.3 - coil * .15 + Math.sin(o.t * 1.6) * .1, 74 - hurt * 14, 10.6, -1.9 - coil * .6, o.t * 2.2 + 1, sk, und);
  tentO(2, 7, -1.75 + Math.sin(o.t * 1.9 + 2) * .1, 48 - hurt * 8, 10, 2.8, o.t * 2.4 + 3, sk, und);
  tentO(24, 6, shoot ? -.6 : -1.2 - coil * .35 + Math.sin(o.t * 1.4 + .5) * .1, 92 + shoot * 26 - hurt * 18, 11.4, shoot ? .5 : 1.4 + coil * .9, o.t * 2 + .5, sk, und);
  tentO(50, 6, shoot ? -.3 : -.6 - coil * .4 + Math.sin(o.t * 1.7 + 4) * .1, 62 + shoot * 24 - hurt * 10, 9.2, shoot ? .3 : 2.5 + coil, o.t * 2.3 + 4, sk, und);
  // bordo dell'acqua davanti con la schiuma
  g.save(); g.clip(E(0, 0, 68, 11));
  let wv = 'M-70,14 L-70,0'; for (let x = -70; x <= 70; x += 6) wv += ` L${x},${.8 + Math.sin(x * .3 + o.t * 4) * 1.1}`; wv += ' L70,14Z';
  F(SP(wv), 'rgba(34,92,136,.94)'); L(SP('M-46,6 Q-24,4 -2,7 M14,7 Q32,5 50,7'), 'rgba(190,232,255,.5)', 1.2); g.restore();
  L(E(0, 0, 68, 11), '#8ad0f0', 1.8);
  for (const [x, r] of [[0, 26], [-46, 7], [40, 7], [-34, 8], [22, 9], [46, 7], [4, 8]]) for (let i = 0; i < 4; i++) F(E(x - r + i * r * .66, 1.4 + Math.sin(o.t * 5 + i + x) * .8, 2.4 + (i % 2), 1.6), 'rgba(240,250,255,.9)');
  for (let i = 0; i < 4; i++) { const k = (o.t * .9 + i / 4) % 1; g.save(); g.globalAlpha = 1 - k; L(E(-50 + i * 30, -k * 26, 2 + i % 2, 2 + i % 2), '#d8f2ff', 1.2); g.restore(); }
  if (shoot || m === 3) for (let i = 0; i < 7; i++) { const a = -Math.PI * (.12 + i * .12), r = 12 + shoot * 30; F(E(52 + Math.cos(a) * r, 2 + Math.sin(a) * r * .8, 2.2, 2.2), '#d8f2ff'); }
}
Object.assign(DRAW, { kraken: krakenD });
// ---------- gruppo 9: leggendari (1) ----------
function ribbon(P, w0, w1, col, belly, bs = -1, n = 18) {        // corpo morbido lungo una curva (serpenti, code): contorno pulito, pancia a scaglie su un lato
  const pts = []; for (let i = 0; i <= n; i++) { const q = bez(P[0], P[1], P[2], P[3], i / n); pts.push([q[0], q[1], w0 + (w1 - w0) * i / n]); }
  const nr = i => { const a = pts[Math.min(n, i + 1)], b = pts[Math.max(0, i - 1)]; return Math.atan2(a[1] - b[1], a[0] - b[0]) - Math.PI / 2; };
  const off = (i, k) => { const a = nr(i); return [pts[i][0] + Math.cos(a) * k, pts[i][1] + Math.sin(a) * k]; };
  const p = new Path2D(); for (let i = 0; i <= n; i++) { const t = off(i, pts[i][2]); i ? p.lineTo(t[0], t[1]) : p.moveTo(t[0], t[1]); }
  for (let i = n; i >= 0; i--) { const t = off(i, -pts[i][2]); p.lineTo(t[0], t[1]); } p.closePath();
  const mm = pts[n >> 1]; V(p, col, mm[0], mm[1], Math.hypot(P[3][0] - P[0][0], P[3][1] - P[0][1]) * .5 + 8, 2);
  if (belly) { g.save(); g.clip(p); const q = new Path2D(); for (let i = 0; i <= n; i++) { const t = off(i, bs * pts[i][2] * .15); i ? q.lineTo(t[0], t[1]) : q.moveTo(t[0], t[1]); } for (let i = n; i >= 0; i--) { const t = off(i, bs * (pts[i][2] + 3)); q.lineTo(t[0], t[1]); } q.closePath(); F(q, belly);
    for (let i = 1; i < n; i++) { const a = off(i, bs * pts[i][2] * .15), c = off(i, bs * (pts[i][2] + 2)); L(SP(`M${a[0]},${a[1]} L${c[0]},${c[1]}`), dk(belly, .3), 1); } g.restore(); }
  return { p, pts, off };
}
function ik(sx, sy, hx, hy, l1, l2, bs = 1) {                   // gomito (o ginocchio) per arrivare a un punto: braccia che seguono davvero l'arma
  const dx = hx - sx, dy = hy - sy, d = Math.max(1, Math.min(Math.hypot(dx, dy), l1 + l2 - .01)), a = Math.atan2(dy, dx), c = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  return [sx + Math.cos(a + bs * c) * l1, sy + Math.sin(a + bs * c) * l1];
}
function armTo(sx, sy, hx, hy, l1, l2, w1, w2, w3, col, bs = 1) { const e = ik(sx, sy, hx, hy, l1, l2, bs); taper(sx, sy, e[0], e[1], w1, w2, col); taper(e[0], e[1], hx, hy, w2, w3, col); return e; }

function tremotinoD(o) {                                        // Tremotino: ometto gobbo e saltellante, nasone a uncino, barba rossiccia fino alle ginocchia, orecchie a sventola, cappello floscio, fuso d'oro che gira e fila oro
  const sk = '#e2b48c', coat = '#6e5a2a', hat = '#a8322a', brd = '#c86a2a', gold = '#f4c43a', u = o.u, m = o.mood, w = o.walking ? 1 : 0;
  const hop = w ? -Math.abs(Math.sin(o.ph * 1.3)) * 8 : Math.sin(o.t * 3) * .8, wob = w ? Math.sin(o.ph * 1.3) * .08 : Math.sin(o.t * 2) * .03, spin = o.t * (m >= 2 ? 16 : 4);
  const shoe = (f, col) => { V(SP(`M${f[0] - 3},${f[1] - 3} Q${f[0] + 6},${f[1] - 5} ${f[0] + 10},${f[1] - 3} Q${f[0] + 14},${f[1] - 6} ${f[0] + 13},${f[1] - 10} Q${f[0] + 17},${f[1] - 6} ${f[0] + 13},${f[1]} Q${f[0] + 6},${f[1] + 1.4} ${f[0] - 3},${f[1] + 1}Z`), col, f[0] + 4, f[1] - 3, 8, 1.4); F(E(f[0] + 13, f[1] - 10, 1.4, 1.4), gold); };
  g.save(); g.translate(0, hop); g.rotate(wob);
  shoe(legB(-3, -22, 10, 10, 3, 2.2, 1.8, o, Math.PI, '#3e3456', 1), '#5a2a1a');
  const hb = limb(-4, -38, 2.1 + (w ? Math.sin(o.ph * 1.3) * .5 : 0) - u * .4, 9, -.5, 8, 2.8, 2.2, 1.8, dk(coat, .25)); V(E(hb[0], hb[1], 2.6, 2.4), dk(sk, .12), hb[0], hb[1], 3, 1.2);
  const body = SP('M-9,-20 Q-17,-32 -11,-43 Q-2,-49 8,-42 Q13,-32 9,-20 Q0,-17 -9,-20Z'); V(body, coat, -2, -32, 16);
  g.save(); g.clip(body); const pt = SP('M-6,-36 L2,-35 L2,-28 L-6,-29Z'); F(pt, '#9a8a4a'); L(pt, '#3a2a10', .8); L(SP('M-6,-33 l2,0 M-6,-31 l2,0 M0,-35 l0,2'), '#f0e0b0', .7); F(SP('M-14,-24 L14,-24 L14,-20 L-14,-20Z'), '#3a2414'); g.restore();
  V(SP('M0,-24.4 L5,-24.4 L5,-19.6 L0,-19.6Z'), gold, 2, -22, 3, .8);
  shoe(legB(3, -22, 10, 10, 3.2, 2.4, 2, o, 0, '#4a4068', 1), '#6a3020');
  g.save(); g.translate(7, -50); g.rotate((m === 3 ? -.12 : m === 4 ? .25 : 0) + Math.sin(o.t * 2.4) * .04);
  V(SP('M-6,-4 Q-17,-12 -16,0 Q-13,4 -7,3Z'), sk, -11, -3, 7, 1.6); L(SP('M-8,-2 Q-13,-5 -13,0'), dk(sk, .3), 1.1);
  const face = SP('M-8,-5 Q-9,-15 1,-15 Q10,-14 10,-5 Q11,3 6,7 Q-4,9 -8,-5Z'); V(face, sk, 1, -4, 12);
  L(SP('M-3,-12 Q1,-13 4,-12 M-2,-10 Q1,-11 3,-10'), dk(sk, .25), .8);
  const bw = Math.sin(o.t * 2.6) * 2 + (w ? Math.sin(o.ph * 1.3) * 2 : 0);
  const beard = SP(`M-7,2 Q-4,9 4,9 Q10,8 12,4 Q13,12 10,19 Q${7 + bw},26 ${4 + bw},32 Q${2 + bw},27 0,24 Q${-2 + bw},29 ${-6 + bw},30 Q-7,22 -8,14 Q-10,7 -7,2Z`); V(beard, brd, 2, 16, 18, 1.8);
  g.save(); g.clip(beard); for (let i = 0; i < 5; i++) L(SP(`M${-5 + i * 3.2},8 Q${-5 + i * 3.2 + bw * .5},20 ${-4 + i * 2.6 + bw},30`), dk(brd, .25), .9); g.restore();
  V(SP('M-2,5 Q2,3 5,5 Q9,3 12,5 Q12,9 8,8 Q5,7 3,8 Q-1,9 -2,5Z'), brd, 5, 6, 7, 1.2);
  F(E(0, -2, 2.4, 1.6), 'rgba(220,90,80,.35)');
  eyesX(o, sk, [[0, -6.4, 3, 1], [7.4, -6.8, 2.6, -1]], 'beady'); browsX(o, [[0, -10.6, 6, 1], [7.4, -10.8, 5, -1]], '#7a3a1a', 1.8, 'bushy');
  mouthX(o, 4.6, 3.2, 8, 'gap');
  V(SP('M4,-6 Q8,-9 12,-5 Q17,0 17,6 Q16,9 13,7 Q13,3 10,1 Q6,0 4,-2Z'), lt(sk, .04), 11, -1, 9, 1.6); F(E(15, 5, 2.2, 1.8), 'rgba(220,80,70,.55)'); F(E(9, -3, 1.6, 1.2), 'rgba(255,255,255,.45)');
  const tip = Math.sin(o.t * 2.2) * 3 + (w ? Math.sin(o.ph * 1.3) * 4 : 0);
  const hp = SP(`M-11,-9 Q-1,-17 11,-9 Q7,-22 -6,-28 Q${-16 + tip},-32 ${-22 + tip},${-24 + tip * .3} Q${-15 + tip * .5},-25 -10,-20 Q-12,-14 -11,-9Z`); V(hp, hat, -4, -18, 16, 1.8);
  F(SP('M-11,-11 Q0,-18 11,-11 L11,-8.5 Q0,-15 -11,-8.5Z'), '#3a2414'); F(E(-22 + tip, -24 + tip * .3, 2.2, 2.2), gold);
  g.restore();
  const ra = m === 2 ? -1.6 : m === 3 ? -.2 : .6 + (w ? -Math.sin(o.ph * 1.3) * .4 : 0) - u * 1.4;
  const h = limb(5, -38, ra, 9, m === 3 ? 0 : -.9, 8, 2.8, 2.2, 1.8, coat);
  g.save(); g.translate(h[0], h[1]); g.rotate(m === 3 ? .9 : -.15 + Math.sin(o.t * 3) * .05);
  L(SP('M0,-16 L0,12'), '#8a5a1a', 2.4); L(SP('M0,-16 L0,12'), gold, 1.2);
  V(E(0, -6, 3.4, 6.4), gold, 0, -6, 6, 1.2); for (let i = 0; i < 4; i++) L(SP(`M-3,${-10 + i * 2.6} Q0,${-9 + i * 2.6 + Math.sin(spin + i)} 3,${-10 + i * 2.6}`), '#b8861a', .8);
  g.save(); g.translate(0, 7); g.scale(1, .35); g.rotate(spin); V(E(0, 0, 6, 6), '#8a4a1a', 0, 0, 6, 1); L(SP('M-6,0 L6,0 M0,-6 L0,6'), '#e8b060', 1.2); g.restore();
  g.restore();
  V(E(h[0], h[1], 2.8, 2.6), sk, h[0], h[1], 3, 1.2);
  if (m >= 2 || u !== 0) { const k = m === 3 ? 1 : .5; let s = `M${h[0]},${h[1] - 6}`; for (let i = 1; i <= 8; i++) { const a = spin * .5 + i * .9; s += ` L${h[0] + i * 4 * k + Math.cos(a) * 3},${h[1] - 6 - i * 2 * k + Math.sin(a) * 3}`; } L(SP(s), gold, 1.4); glowB(h[0] + 14 * k, h[1] - 12 * k, 14, 'rgba(255,210,80,.5)'); }
  g.restore();
  if (u < 0) for (let i = 0; i < 4; i++) { const k = (o.t * 1.4 + i / 4) % 1; V(E(18 + i * 5, -42 - k * 22, 2.6, 2.6), gold, 18 + i * 5, -42 - k * 22, 3, .8); }
}

function reginacattivaD(o) {                                    // la Regina Cattiva: altissima e dritta, colletto a ventaglio, cappuccio nero, corona d'oro a punte, mantello viola, abito cremisi e nero, specchio magico che si accende
  const gown = '#8a1a2a', blk = '#1e1424', cape = '#4a1a5a', sk = '#f2e2dc', gold = '#e8b830', u = o.u, m = o.mood, w = o.walking ? 1 : 0;
  const b = bobOf(o, 1.2), sw = (w ? Math.sin(o.ph) * 3 : 0) + Math.sin(o.t * 1.8) * 1.2, cast = m === 2 || m === 3;
  g.save(); g.translate(0, b);
  const cw = Math.sin(o.t * 1.6) * 3 + (w ? 4 : 0);
  const cp = SP(`M-6,-88 Q-18,-60 ${-26 - cw},-20 Q${-30 - cw},-4 ${-24 - cw},2 L-2,2 Q-10,-40 -2,-86Z`); V(cp, cape, -14, -40, 34);
  g.save(); g.clip(cp); F(SP(`M-12,-60 Q-22,-30 ${-28 - cw},2 L${-22 - cw},2 Q-16,-30 -8,-62Z`), '#7a2a8a'); g.restore();
  limb(-5, -78, 1.75 + Math.sin(o.t * 1.4) * .04, 13, -.2, 12, 3, 2.4, 2, dk(gown, .35));
  const gp = SP(`M-6,-82 Q-8,-66 -6,-58 Q-14,-30 ${-21 + sw},0 L${21 + sw},0 Q14,-30 6,-58 Q8,-66 6,-82Z`); V(gp, gown, 0, -40, 40);
  g.save(); g.clip(gp); F(SP(`M-2,-58 L2,-58 L${9 + sw},0 L${-7 + sw},0Z`), blk); for (const x of [-12, 12]) L(SP(`M${x * .3},-54 Q${x},-24 ${x * 1.4 + sw},0`), dk(gown, .35), 1.4);
  F(SP('M-8,-60 L8,-60 L8,-56 L-8,-56Z'), gold); F(SP(`M${-24 + sw},-3 L${24 + sw},-3 L${24 + sw},0 L${-24 + sw},0Z`), gold); L(SP('M-3,-78 L3,-72 M3,-78 L-3,-72 M-3,-72 L3,-66 M3,-72 L-3,-66'), gold, .9); g.restore();
  V(SP('M-11,-80 Q-20,-98 -15,-112 Q-7,-102 0,-100 Q7,-102 15,-112 Q20,-98 11,-80Z'), '#e8e0f0', 0, -96, 16, 1.6); L(SP('M-13,-106 L-4,-84 M0,-99 L0,-84 M13,-106 L4,-84'), '#a898c0', 1);
  V(E(0, -80, 2.4, 2.4), '#d01838', 0, -80, 2.4, .8);
  g.save(); g.translate(1, -92); g.rotate(m === 3 ? -.1 : m === 4 ? .22 : Math.sin(o.t * 1.4) * .03); g.scale(1.14, 1.14);
  V(SP('M-10,10 Q-14,-14 1,-17 Q14,-16 12,0 Q12,8 10,11 L8,-3 Q2,-10 -5,-7 Q-7,0 -7,11Z'), blk, 0, -4, 14, 1.8);
  const face = SP('M-6,-5 Q-6,-12 1,-12 Q8,-12 8,-5 Q8,3 4,8 Q2,10.4 1,10.4 Q-2,9 -4,4 Q-6,0 -6,-5Z'); V(face, sk, 1, -2, 11);
  F(E(.6, -3.6, 3.6, 1.8), 'rgba(130,40,150,.35)'); F(E(6.2, -3.8, 2.8, 1.5), 'rgba(130,40,150,.35)');
  eyesX(o, sk, [[.6, -3, 2.4, 1], [6.2, -3.2, 2, -1]], 'lidded', '#6a2a9a'); browsX(o, [[.6, -7, 5.6, 1], [6.2, -7, 4.6, -1]], blk, 1.3, 'arch');
  L(SP('M5.6,-1 Q7.8,2 5.8,3'), dk(sk, .3), 1.1); F(E(-2.6, 2.4, 2, 1.2), 'rgba(220,90,120,.25)');
  mouthX(o, 3.4, 5.6, 5, 'smirk', { lips: '#c01830' });
  V(PL([-6, -13, -7.4, -23, -3, -17.4, 0, -26, 3, -17.4, 7.6, -23, 7, -13]), gold, 0, -18, 9, 1.2); for (const [x, y] of [[-7.4, -23], [0, -26], [7.6, -23]]) F(E(x, y, 1.3, 1.3), '#ffe890'); F(E(0, -15.4, 1.6, 1.6), '#d01838');
  g.restore();
  const ra = cast ? -1.0 - (m === 3 ? .35 : 0) : .9 - u * 1.3 + (w ? -Math.sin(o.ph) * .2 : 0);
  const h = limb(5, -78, ra, 12, cast ? -.3 : -1.1, 11, 3, 2.4, 2, gown);
  g.save(); g.translate(h[0], h[1]); g.rotate(cast ? .35 : -.25 + Math.sin(o.t * 1.6) * .05);
  L(SP('M0,2 L0,-7'), dk(gold, .4), 3.4); L(SP('M0,2 L0,-7'), gold, 1.8);
  const fr = E(0, -16, 7, 9.4); V(fr, gold, 0, -16, 9, 1.4); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; F(E(Math.cos(a) * 7.2, -16 + Math.sin(a) * 9.6, 1.3, 1.3), '#fff0a0'); }
  const gl = E(0, -16, 5, 7.2); const gg = g.createLinearGradient(-5, -23, 5, -9); gg.addColorStop(0, cast ? '#a070d8' : '#f4f6ff'); gg.addColorStop(1, cast ? '#2a0a4a' : '#9aa6c8'); g.fillStyle = gg; g.fill(gl);
  if (cast) { glowB(0, -16, 20, 'rgba(200,110,255,.6)'); g.save(); g.clip(gl); F(PL([-3.4, -20, -.6, -18, -3, -17]), '#f0ff90', '#c8ff60'); F(PL([3.4, -20, .6, -18, 3, -17]), '#f0ff90', '#c8ff60'); F(SP('M-2.6,-13 Q0,-10.4 2.6,-13 Q0,-11.6 -2.6,-13Z'), '#f0ff90'); g.restore(); }
  else L(SP('M-3,-20 L-1,-22 M-3,-17 L1,-21'), 'rgba(255,255,255,.8)', 1);
  g.restore();
  V(E(h[0], h[1], 2.6, 2.6), sk, h[0], h[1], 3, 1.1);
  if (m === 3) for (let i = 0; i < 5; i++) { const k = (o.t * 1.6 + i / 5) % 1; F(PL([h[0] + 6 + k * 30, h[1] - 18 - i * 3, h[0] + 9 + k * 30, h[1] - 16 - i * 3, h[0] + 7 + k * 30, h[1] - 13 - i * 3]), `rgba(220,180,255,${1 - k})`); }
  g.restore();
}

function reginaneviD(o) {                                       // la Regina delle Nevi: alta e gelida, corona di ghiaccioli altissima, capelli bianchi lunghissimi al vento, abito di cristallo con bordo di pelliccia, scettro col fiocco di neve, neve che le gira intorno
  const gown = '#dff2fb', ice = '#9ad8f2', sk = '#e2f0fa', hair = '#f6faff', fur = '#ffffff', u = o.u, m = o.mood, w = o.walking ? 1 : 0, cast = m === 2 || m === 3;
  const fl = -2 + Math.sin(o.t * 1.8) * 1.6, sw = (w ? Math.sin(o.ph) * 2.4 : 0) + Math.sin(o.t * 2) * 1.4, wind = Math.sin(o.t * 1.5) * 4 + (w ? 3 : 0);
  F(E(0, 0, 26, 5), 'rgba(200,240,255,.5)'); L(E(0, 0, 26, 5), 'rgba(255,255,255,.8)', 1.2);
  for (const [x, s] of [[-18, 1], [14, .8], [22, .6], [-8, .7]]) V(PL([x - 2 * s, 0, x, -7 * s, x + 2 * s, 0]), '#c8f0ff', x, -3, 4, .8);
  g.save(); g.translate(0, fl);
  const hp = SP(`M-4,-98 Q-18,-90 ${-22 - wind},-62 Q${-30 - wind * 1.4},-34 ${-36 - wind * 1.8},-16 Q${-28 - wind},-24 ${-22 - wind},-30 Q${-24 - wind},-18 ${-30 - wind * 1.4},-6 Q-14,-30 -10,-56 Q-8,-80 -2,-92Z`);
  V(hp, hair, -16, -54, 30, 1.6); g.save(); g.clip(hp); for (let i = 0; i < 4; i++) L(SP(`M${-4 - i * 3},-92 Q${-16 - i * 2 - wind},-60 ${-26 - i * 2 - wind * 1.6},-14`), '#c8dcef', 1); g.restore();
  const cp = SP(`M-6,-82 Q-14,-50 ${-22 - wind * .5},0 L4,0 Q-4,-40 2,-80Z`); g.save(); g.globalAlpha = .65; V(cp, '#b8e4f8', -10, -40, 30, 1.4); g.restore();
  limb(-5, -76, 1.75 + Math.sin(o.t * 1.3) * .05, 12, -.25, 11, 2.8, 2.2, 1.8, '#c8e6f4');
  let hem = ''; for (let i = 0; i <= 8; i++) { const x = -20 + i * 5 + sw; hem += ` L${x},${i % 2 ? -5 : 1}`; }
  const gp = SP(`M-6,-80 Q-8,-62 -7,-56 Q-14,-30 ${-20 + sw},0${hem} Q14,-30 7,-56 Q8,-62 6,-80Z`); V(gp, gown, 0, -40, 40, 2);
  g.save(); g.clip(gp); const gr = g.createLinearGradient(0, -56, 0, 0); gr.addColorStop(0, 'rgba(120,200,240,0)'); gr.addColorStop(1, 'rgba(110,190,240,.6)'); g.fillStyle = gr; g.fillRect(-26, -60, 54, 62);
  const flake = (x, y, r, c, lw) => { for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, ex = x + Math.cos(a) * r, ey = y + Math.sin(a) * r; L(SP(`M${x},${y} L${ex},${ey} M${x + Math.cos(a) * r * .55},${y + Math.sin(a) * r * .55} l${Math.cos(a + .8) * r * .3},${Math.sin(a + .8) * r * .3} M${x + Math.cos(a) * r * .55},${y + Math.sin(a) * r * .55} l${Math.cos(a - .8) * r * .3},${Math.sin(a - .8) * r * .3}`), c, lw); } };
  flake(-4, -34, 5, 'rgba(90,170,220,.7)', 1); flake(7, -18, 4, 'rgba(90,170,220,.6)', .9); flake(-10, -12, 3, 'rgba(90,170,220,.6)', .8); g.restore();
  V(SP('M-9,-80 Q-11,-86 -6,-87 Q-4,-90 0,-87 Q4,-90 7,-87 Q12,-86 10,-80 Q12,-76 7,-76 Q4,-73 0,-76 Q-4,-73 -7,-76 Q-12,-76 -9,-80Z'), fur, 0, -81, 10, 1.2); L(SP('M-5,-80 q2,-2 4,0 M2,-81 q2,-2 4,0'), '#c8dcec', .8);
  g.save(); g.translate(1, -92); g.rotate(m === 3 ? -.08 : m === 4 ? .22 : Math.sin(o.t * 1.2) * .03);
  const face = SP('M-6,-6 Q-6,-13 1,-13 Q8,-13 8,-6 Q8,2 4,7 Q1,9 -2,7 Q-6,3 -6,-6Z'); V(face, sk, 1, -3, 11);
  V(SP('M-8,10 Q-11,-10 0,-14 Q9,-15 10,-6 Q4,-11 -2,-9 Q-5,-4 -4,8Z'), hair, -2, -6, 11, 1.4);
  if (cast) glowB(3, -3, 16, 'rgba(120,220,255,.55)');
  eyesX(o, sk, [[.6, -3, 2.4, 1], [6.2, -3.2, 2, -1]], 'almond', '#38b8e8'); browsX(o, [[.6, -7, 5, 1], [6.2, -6.8, 4, -1]], '#a8c8e0', 1.1, 'arch');
  L(SP('M5.4,-1 Q7.4,1.6 5.6,2.6'), dk(sk, .3), 1); F(E(-2.4, 1.8, 2, 1.1), 'rgba(140,200,240,.35)');
  mouthX(o, 3.4, 4.8, 4.6, m === 3 ? 'oh' : 'frown', { lips: '#5a8ac8' });
  for (let i = 0; i < 7; i++) { const x = -7 + i * 2.4, hh = 8 + (3 - Math.abs(i - 3)) * 4 + (i % 2) * 2; const sp = PL([x - 1.4, -12, x, -12 - hh, x + 1.4, -12]); V(sp, i % 2 ? ice : '#e8f8ff', x, -14 - hh / 2, hh * .5, .9); }
  F(SP('M-8,-13 L10,-13 L10,-11 L-8,-11Z'), '#bfe8ff'); glowB(1, -22, 14, 'rgba(160,230,255,.35)');
  g.restore();
  const ra = cast ? -1.2 - (m === 3 ? .3 : 0) : 1.1 - u * 1.4;
  const h = limb(5, -76, ra, 11, cast ? -.2 : -.9, 10, 2.8, 2.2, 1.8, '#c8e6f4');
  g.save(); g.translate(h[0], h[1]); g.rotate(cast ? .4 : .05 + Math.sin(o.t * 1.4) * .04);
  L(SP('M0,22 L0,-30'), '#5a8aa8', 3.6); L(SP('M0,22 L0,-30'), '#d8f0ff', 1.8);
  g.save(); g.translate(0, -36); g.rotate(o.t * (cast ? 2 : .6)); if (cast) glowB(0, 0, 22, 'rgba(140,230,255,.7)'); flake(0, 0, 9, '#3a8ac0', 3.2); flake(0, 0, 9, '#e8fbff', 1.6); g.restore();
  V(E(0, -30, 2.4, 2.4), ice, 0, -30, 2.4, .8);
  g.restore();
  V(E(h[0], h[1], 2.6, 2.6), sk, h[0], h[1], 3, 1.1);
  g.restore();
  for (let i = 0; i < 10; i++) { const a = o.t * (cast ? 1.6 : .7) + i * .63, r = 26 + (i % 3) * 8, x = Math.cos(a) * r, y = -54 + Math.sin(a * 1.3) * 34; g.save(); g.globalAlpha = .55 + .45 * Math.sin(a * 2); F(E(x, y, 1.4 + (i % 2), 1.4 + (i % 2)), '#ffffff', '#bfe8ff'); g.restore(); }
  if (m === 3) for (let i = 0; i < 5; i++) { const k = (o.t * 1.8 + i / 5) % 1; g.save(); g.globalAlpha = (1 - k) * .7; F(E(12 + k * 26, -88 + Math.sin(i * 2) * 4, 3 + k * 6, 2 + k * 3), '#e8f8ff'); g.restore(); }
}

function basiliscoD(o) {                                        // il Basilisco: re dei serpenti, grossa spira a terra, collo alzato a S, cresta rossa da gallo sotto la corona d'oro, occhi gialli che pietrificano, lingua biforcuta
  const sk = '#557a2a', pat = '#2c4416', bel = '#e6d67e', gold = '#eab83a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, cast = m === 2 || m === 3;
  const sl = w ? Math.sin(o.ph * 1.6) : Math.sin(o.t * 1.4) * .4, rear = u > 0 ? u : 0, lunge = u < 0 ? -u : 0, hurt = m === 4 ? 1 : 0;
  const tw = Math.sin(o.t * 2.6) * 6;
  ribbon([[-38, -8], [-50, -6], [-58, -10 + tw * .5], [-66, -16 + tw]], 8, 2.4, sk, bel, -1);
  const cl = ribbon([[-40, -8], [-22, -18 + sl * 3], [0, 2 - sl * 3], [22, -10]], 9, 11, sk, bel, -1);
  g.save(); g.clip(cl.p); for (let i = 2; i < cl.pts.length - 1; i += 2) { const [x, y] = cl.pts[i]; F(PL([x - 3, y - 2, x, y - 7, x + 3, y - 2, x, y + 3]), pat); } g.restore();
  F(SP('M-40,0 L28,0 L28,-4 L-40,-4Z'), 'rgba(0,0,0,0)');
  const hx = 18 + sl * 3 + lunge * 22 - rear * 14 - hurt * 8, hy = -88 - rear * 8 + lunge * 16 + hurt * 6 + Math.sin(o.t * 1.6) * 2;
  const nk = ribbon([[16, -12], [44, -34], [-4 + lunge * 10, -62 - rear * 6], [hx, hy]], 11, 8, sk, bel, -1);
  g.save(); g.clip(nk.p); for (let i = 3; i < nk.pts.length - 2; i += 2) { const [x, y] = nk.pts[i]; F(PL([x - 2.4, y, x, y - 5, x + 2.4, y, x, y + 4]), pat); } g.restore();
  const ang = Math.atan2(hy - nk.pts[16][1], hx - nk.pts[16][0]) * .35 + .1 - rear * .3 + lunge * .25 - hurt * .4;
  const jo = m === 3 ? .7 : m === 2 ? .15 : m === 4 ? .3 : .05;
  g.save(); g.translate(hx, hy); g.rotate(ang); g.scale(1.25, 1.25);
  for (let i = 0; i < 5; i++) { const a = -2.4 + i * .26 + Math.sin(o.t * 3 + i) * .05; V(SP(`M-4,-6 Q${-4 + Math.cos(a - .2) * 16},${-6 + Math.sin(a - .2) * 16} ${-4 + Math.cos(a) * 18},${-6 + Math.sin(a) * 18} Q${-4 + Math.cos(a + .25) * 10},${-6 + Math.sin(a + .25) * 10} 0,-8Z`), i % 2 ? '#c8302a' : '#e04a32', -10, -14, 10, 1.2); }
  g.save(); g.translate(-4, 2); g.rotate(jo);
  if (jo > .1) F(PL([0, -1, 26, -2, 24, 6, 0, 4]), '#5a1424');
  V(SP('M0,0 L26,0 Q28,4 22,6 Q8,8 0,5Z'), dk(sk, .1), 12, 3, 12, 1.6); F(SP('M2,4 Q12,7 24,5 L24,6.4 Q12,9 2,6Z'), bel);
  if (jo > .1) { const tf = Math.sin(o.t * 9) * 2; L(SP(`M6,1 Q18,${-1 + tf} 30,${1 + tf} M30,${1 + tf} l4,-3 M30,${1 + tf} l4,2`), '#d0303a', 1.4); }
  g.restore();
  const hd = SP('M-10,-6 Q-8,-15 4,-15 Q18,-13 25,-5 Q28,0 24,2 Q10,4 -8,4 Q-12,0 -10,-6Z'); V(hd, sk, 6, -6, 18);
  g.save(); g.clip(hd); for (const [x, y] of [[0, -10], [8, -11], [14, -8], [-4, -4]]) F(E(x, y, 2.4, 1.6), lt(sk, .18)); F(SP('M-10,0 Q8,4 26,0 L26,6 L-10,6Z'), bel); g.restore();
  if (jo > .3) for (const x of [16, 21]) { const f = PL([x, 1, x + 1.4, 7, x + 2.6, 1]); F(f, '#fffaea'); L(f, INK, .8); }
  F(E(23, -6, 1.4, .9), INK);
  if (cast) glowB(10, -8, 22, 'rgba(255,230,80,.7)');
  eyesX(o, sk, [[10, -8, 3.6, -1]], 'slit', cast ? '#fff27a' : '#f2d040'); browsX(o, [[10, -12.4, 8, -1]], dk(sk, .4), 2.4, 'thick');
  V(PL([-6, -14, -8, -23, -3, -18, 0, -26, 3, -18, 8, -24, 6, -14]), gold, 0, -19, 9, 1.2); F(E(0, -16, 1.4, 1.4), '#2a8ad8'); for (const [x, y] of [[-8, -23], [0, -26], [8, -24]]) F(E(x, y, 1.2, 1.2), '#fff0a0');
  g.restore();
  if (m === 3) { const ex = hx + Math.cos(ang) * 10 + Math.sin(ang) * 8, ey = hy + Math.sin(ang) * 10 - Math.cos(ang) * 8; g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(ex, ey, ex + 90, ey + 20); gr.addColorStop(0, 'rgba(255,240,120,.7)'); gr.addColorStop(1, 'rgba(255,240,120,0)'); g.fillStyle = gr; g.fill(PL([ex, ey - 2, ex + 90, ey - 10, ex + 90, ey + 40, ex, ey + 2])); g.restore(); }
}

function cavaliereverdeD(o) {                                   // il Cavaliere Verde: gigante tutto verde, spalle enormi, barba e capelli a cespuglio come foglie, tunica verde con cintura d'oro e agrifoglio, ascia gigante a due mani
  const sk = '#86ad52', hair = '#3c6a2a', tun = '#2e6a3a', mail = '#94a08e', gold = '#e0b040', boot = '#3a2a1a', u = o.u, m = o.mood, w = o.walking ? 1 : 0;
  const b = bobOf(o, 3), sw = w ? Math.sin(o.ph) : 0, up = u > 0 ? u : 0, chop = u < 0 ? -u : 0;
  const bootF = (f, col) => V(SP(`M${f[0] - 6},${f[1] - 8} L${f[0] + 4},${f[1] - 8} Q${f[0] + 14},${f[1] - 4} ${f[0] + 14},${f[1] + 1} L${f[0] - 7},${f[1] + 1}Z`), col, f[0] + 2, f[1] - 4, 10, 1.8);
  g.save(); g.translate(0, b);
  bootF(legB(-8, -62, 30, 29, 8.4, 6.6, 5.6, o, Math.PI, dk(tun, .35), .5), dk(boot, .2));
  const pv = [6 + chop * 16 - up * 6, -96 + chop * 22 - up * 26], r = up ? -.9 - up * 1.1 : chop ? .4 + chop * 1.9 : -.95 + Math.sin(o.t * 1.4) * .04 + sw * .05;
  const along = k => [pv[0] + Math.sin(r) * k, pv[1] - Math.cos(r) * k];
  const h1 = along(0), h2 = along(-14);
  armTo(-16, -112, h2[0], h2[1], 22, 20, 7, 6, 5, dk(sk, .2), -1);
  V(E(h2[0], h2[1], 5.4, 5), dk(sk, .2), h2[0], h2[1], 5, 1.4);
  const tor = SP('M-26,-112 Q-34,-96 -24,-64 L24,-64 Q32,-96 26,-112 Q0,-124 -26,-112Z'); V(tor, tun, 0, -92, 34);
  g.save(); g.clip(tor); F(SP('M-30,-120 L30,-120 L30,-108 Q0,-100 -30,-108Z'), mail); for (let x = -26; x < 28; x += 4) for (let y = -118; y < -104; y += 3) L(E(x + (y % 2 ? 2 : 0), y, 1.6, 1.2), dk(mail, .3), .6);
  for (const x of [-14, 0, 14]) L(SP(`M${x},-100 Q${x + 2},-82 ${x},-66`), dk(tun, .3), 1.4); g.restore();
  F(SP('M-25,-72 L25,-72 L25,-64 L-25,-64Z'), gold); L(SP('M-25,-72 L25,-72 L25,-64 L-25,-64Z'), dk(gold, .5), 1.2); V(SP('M-4,-74 L6,-74 L6,-62 L-4,-62Z'), '#c89a28', 1, -68, 6, 1); F(SP('M-1,-71 L3,-71 L3,-65 L-1,-65Z'), tun);
  for (const [x, y, a] of [[-16, -70, -.6], [-12, -72, .2], [-19, -66, -1.4]]) { g.save(); g.translate(x, y); g.rotate(a); V(SP('M0,0 Q3,-4 8,-3 L6,-1 L9,1 L5,2 Q3,3 0,0Z'), '#2a7a3a', 4, 0, 5, .9); g.restore(); } for (const [x, y] of [[-14, -68], [-12, -66.4], [-15.6, -66]]) V(E(x, y, 1.6, 1.6), '#d82a2a', x, y, 1.6, .7);
  F(SP('M-22,-66 L22,-66 L26,-50 L-26,-50Z'), dk(tun, .1)); L(SP('M-22,-66 L22,-66 L26,-50 L-26,-50Z'), dk(tun, .55), 1.6);
  bootF(legB(8, -62, 30, 29, 9, 7, 6, o, 0, dk(tun, .2), .5), boot);
  g.save(); g.translate(pv[0], pv[1]); g.rotate(r);
  L(SP('M0,22 L0,-58'), dk('#7a5a32', .5), 6.4); L(SP('M0,22 L0,-58'), '#8a6a3a', 4); for (let k = -50; k < 18; k += 10) L(SP(`M-2,${k} L2,${k + 4}`), dk('#8a6a3a', .4), 1);
  const bl = SP('M-2,-58 Q16,-74 30,-66 Q36,-50 30,-32 Q16,-26 -2,-40Z'); V(bl, '#b8c4c8', 16, -50, 22, 2);
  g.save(); g.clip(bl); F(SP('M22,-70 Q34,-50 26,-28 L36,-28 L36,-72Z'), '#e8f0f2'); L(SP('M4,-56 Q14,-62 22,-58 M4,-44 Q14,-40 22,-44'), '#2e6a3a', 1.6); g.restore();
  V(SP('M-2,-58 L-8,-62 L-6,-50 L-8,-38 L-2,-42Z'), '#8a9498', -4, -50, 6, 1.2); V(E(0, -50, 3, 3), gold, 0, -50, 3, 1);
  g.restore();
  if (chop > .2) { g.save(); g.globalAlpha = chop * .6; L(SP(`M${pv[0] + 10},${pv[1] - 66} Q${pv[0] + 60},${pv[1] - 40} ${pv[0] + 50},${pv[1] + 20}`), '#e8f8e8', 5); g.restore(); }
  g.save(); g.translate(4, -128); g.rotate(m === 3 ? -.1 : m === 4 ? .2 : Math.sin(o.t * 1.3) * .03);
  const hw = Math.sin(o.t * 2) * 1.6;
  const hairP = SP(`M-16,8 Q-22,-6 -16,-18 Q-8,-28 4,-26 Q16,-26 18,-12 Q20,-4 16,0 L12,-8 Q4,-14 -6,-12 Q-10,-2 -8,8Z`); V(hairP, hair, 0, -12, 20, 1.8);
  for (const [x, y] of [[-18, -6], [-14, -20], [-4, -26], [8, -26], [16, -18], [-19, 4]]) V(E(x + hw * .3, y, 4.6, 3.8), lt(hair, .08), x, y, 4, 1.2);
  const face = SP('M-10,-6 Q-11,-17 2,-18 Q14,-17 14,-6 Q15,4 10,8 Q2,11 -6,8 Q-11,4 -10,-6Z'); V(face, sk, 2, -4, 14);
  eyesX(o, sk, [[0, -7, 3, 1], [8.4, -7.2, 2.6, -1]], 'round', '#d8c03a'); browsX(o, [[0, -11.6, 7, 1], [8.4, -11.6, 6, -1]], hair, 2.6, 'bushy');
  V(SP('M7,-6 Q12,-3 11,1 Q8,1.6 6,0Z'), dk(sk, .06), 9, -2, 4, 1.2);
  const bd = SP(`M-11,-2 Q-6,3 4,3 Q12,2 15,-3 Q18,10 12,22 Q${6 + hw},32 ${0 + hw},34 Q-6,30 -10,22 Q-16,12 -11,-2Z`); V(bd, hair, 2, 14, 20, 1.8);
  for (const [x, y] of [[-8, 14], [0, 18], [8, 14], [2, 28], [-4, 24], [10, 6], [-10, 6]]) V(E(x, y, 3.4, 2.8), lt(hair, .06), x, y, 3, .9);
  mouthX(o, 4, 5.4, 9, 'grin');
  g.restore();
  const h1b = along(0);
  armTo(14, -110, h1b[0], h1b[1], 22, 20, 7.4, 6.4, 5.4, sk, 1);
  V(E(h1b[0], h1b[1], 5.8, 5.4), sk, h1b[0], h1b[1], 5, 1.4);
  V(E(17, -110, 9, 8), mail, 17, -110, 9, 1.6);
  g.restore();
}

function diavoloD(o) {                                          // il Diavolo: rosso e asciutto, gambe da capro pelose con zoccoli, corna lunghe ricurve, orecchie a punta, pizzetto nero, alette da pipistrello, coda a freccia, tridente infuocato
  const sk = '#c8302a', skd = dk(sk, .28), fur = '#3a1a18', hoof = '#1a1012', u = o.u, m = o.mood, w = o.walking ? 1 : 0, cast = m === 2 || m === 3;
  const b = bobOf(o, 2.4), lean = w ? .06 : 0, thrust = u < 0 ? -u : 0, pull = u > 0 ? u : 0;
  g.save(); g.translate(0, b); g.rotate(lean);
  const fl = Math.sin(o.t * 5) * .25 + (w ? Math.sin(o.ph * 2) * .2 : 0);
  for (const s of [-1, 1]) { g.save(); g.translate(-6, -82); g.rotate(-.5 - fl * s * .5 + (s < 0 ? -.2 : 0)); g.scale(s < 0 ? .85 : 1, 1);
    const wg = SP('M0,0 L-30,-22 Q-26,-12 -28,-8 Q-20,-10 -18,-2 Q-12,-6 -8,2Z'); V(wg, s < 0 ? dk('#5a1a24', .2) : '#5a1a24', -14, -8, 18, 1.6); L(SP('M0,0 L-30,-22 M-8,-6 L-28,-8 M-6,-2 L-18,-2'), '#2a0a10', 1); g.restore(); }
  const tw = Math.sin(o.t * 3) * 6;
  const tl = ribbon([[-8, -52], [-30, -48], [-34, -24 + tw * .5], [-46, -30 + tw]], 2.6, 1.6, skd, null);
  g.save(); g.translate(-46, -30 + tw); g.rotate(Math.atan2(tw * .5 - 6, -12) + Math.PI); V(PL([0, 0, 6, -5, 4, 0, 6, 5]), skd, 3, 0, 5, 1.2); g.restore();
  const legG = (hx, off, col, back) => { const p = o.ph + off, a = w ? Math.sin(p) * .55 : 0, lift = w ? Math.max(0, Math.cos(p)) * .5 : 0;
    const k = [hx + Math.sin(a + .3) * 20, -56 + Math.cos(a + .3) * 20], hk = [k[0] + Math.sin(a - .6 - lift) * 18, k[1] + Math.cos(a - .6 - lift) * 18], f = [hk[0] + Math.sin(a + .05 + lift * .6) * 21, hk[1] + Math.cos(a + .05 + lift * .6) * 21];
    taper(hx, -56, k[0], k[1], 7.4, 5.4, col); taper(k[0], k[1], hk[0], hk[1], 4.6, 3.4, col); taper(hk[0], hk[1], f[0], f[1], 3, 2.6, col);
    V(SP(`M${f[0] - 3},${f[1] - 3} L${f[0] + 4},${f[1] - 3} L${f[0] + 5},${f[1] + 1} L${f[0] - 4},${f[1] + 1}Z`), hoof, f[0], f[1] - 1, 4, 1.2); L(SP(`M${f[0] + .5},${f[1] - 3} L${f[0] + .5},${f[1] + 1}`), '#5a4a4a', .8);
    if (!back) { g.save(); g.globalAlpha = .7 + .3 * Math.sin(o.t * 12 + off); F(SP(`M${f[0] - 4},${f[1]} Q${f[0] - 2},${f[1] - 6 - Math.sin(o.t * 14) * 2} ${f[0]},${f[1] - 3} Q${f[0] + 2},${f[1] - 8} ${f[0] + 5},${f[1]}Z`), '#ffa030', '#ff6a20'); g.restore(); } };
  legG(-4, Math.PI, dk(fur, .2), 1);
  const hb = limb(-9, -84, 1.9 + (w ? Math.sin(o.ph) * .4 : 0), 13, -.4, 12, 3.8, 3, 2.4, skd); clawsAt(hb, '#1a0a0a', 3, 5);
  const tor = SP('M-12,-86 Q-16,-74 -9,-56 L8,-56 Q16,-72 14,-86 Q2,-92 -12,-86Z'); V(tor, sk, 0, -72, 20);
  g.save(); g.clip(tor); L(SP('M-8,-78 Q-2,-74 2,-78 Q6,-74 12,-78'), skd, 1.4); L(SP('M2,-74 L2,-58 M-4,-68 L8,-68 M-3,-62 L8,-62'), skd, 1.1); g.restore();
  F(SP('M-11,-60 L10,-60 L11,-54 L-11,-54Z'), '#1a0a0a'); V(E(0, -57, 2.6, 2.6), '#e8c040', 0, -57, 2.6, .8);
  legG(4, 0, fur, 0);
  g.save(); g.translate(3, -98); g.rotate(m === 3 ? -.12 : m === 4 ? .24 : Math.sin(o.t * 1.8) * .04);
  for (const s of [-1, 1]) { const hp = s < 0 ? SP('M-6,-10 Q-14,-18 -16,-30 Q-12,-24 -8,-22 Q-6,-26 -4,-14Z') : SP('M3,-12 Q4,-24 -2,-34 Q8,-28 10,-18 Q10,-12 8,-10Z'); g.save(); const gr = g.createLinearGradient(0, -10, 0, -34); gr.addColorStop(0, '#e8dcc0'); gr.addColorStop(1, '#3a2a2a'); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 3.4; g.stroke(hp); g.fillStyle = gr; g.fill(hp); g.restore(); }
  V(SP('M-8,-4 Q-18,-10 -16,-2 Q-12,2 -7,2Z'), sk, -11, -2, 6, 1.4);
  const face = SP('M-8,-6 Q-8,-14 1,-14 Q10,-14 10,-5 Q10,2 6,7 L2,11 Q-2,10 -5,5 Q-8,1 -8,-6Z'); V(face, sk, 1, -3, 12);
  V(SP('M-9,-4 Q-10,-14 0,-16 Q10,-17 11,-8 Q6,-12 2,-10 L0,-7 L-2,-10 Q-6,-9 -7,-2Z'), '#1a0a10', 0, -11, 11, 1.4);
  const gt = SP('M0,6 Q4,8 7,6 Q6,12 3,16 Q1,11 0,6Z'); V(gt, '#1a0a10', 3, 10, 5, 1.2);
  F(SP('M-1,4.6 Q3,3 8,4.4 Q4,5.6 -1,4.6Z'), '#1a0a10');
  if (cast) glowB(4, -3, 14, 'rgba(255,190,60,.5)');
  eyesX(o, sk, [[0, -3.4, 2.6, 1], [6.6, -3.6, 2.2, -1]], 'slit', '#ffd030'); browsX(o, [[0, -7.4, 6, 1], [6.6, -7.4, 5, -1]], '#1a0a10', 1.8, 'thick');
  V(PL([6, -2, 10, 2.6, 6, 2.6]), sk, 7, 1, 3, .9);
  mouthX(o, 3.6, 3.2, 6, m === 3 ? 'sharp' : 'smirk');
  g.restore();
  const ra = pull ? -.1 - pull * .4 : .6 - thrust * .7 + (w ? -Math.sin(o.ph) * .25 : 0);
  const h = limb(8, -84, ra, 13, pull ? -1.6 : -1.1 + thrust * 1.1, 12, 4, 3, 2.6, sk);
  g.save(); g.translate(h[0] + thrust * 10, h[1]); g.rotate(thrust ? Math.PI / 2 - .05 : -.1 + (w ? Math.sin(o.ph) * .05 : 0));
  L(SP('M0,30 L0,-44'), '#1a0a10', 4.4); L(SP('M0,30 L0,-44'), '#4a2a2a', 2.2);
  const tr = SP('M-9,-44 Q-9,-50 -8,-58 L-6,-50 Q-4,-46 -2,-46 L-1,-62 L1,-62 L2,-46 Q4,-46 6,-50 L8,-58 Q9,-50 9,-44Z'); V(tr, '#2a2a30', 0, -50, 10, 1.2); L(SP('M-8,-57 L-8,-52 M0,-61 L0,-50 M8,-57 L8,-52'), '#8a8a98', .9);
  if (cast || thrust) for (const x of [-8, 0, 8]) { const fh = 6 + Math.sin(o.t * 14 + x) * 2; F(SP(`M${x - 2.6},${x ? -57 : -61} Q${x},${(x ? -57 : -61) - fh * 2} ${x + 2.6},${x ? -57 : -61}Z`), '#ff9a30', '#ff5a20'); }
  g.restore();
  clawsAt(h, '#1a0a0a', 3, 5); V(E(h[0], h[1], 3, 3), sk, h[0], h[1], 3, 1.2);
  g.restore();
}
Object.assign(DRAW, { tremotino: tremotinoD, reginacattiva: reginacattivaD, reginanevi: reginaneviD, basilisco: basiliscoD, cavaliereverde: cavaliereverdeD, diavolo: diavoloD });
// ---------- gruppo 10: leggendari (2) ----------
function batWing(sx, sy, a, col, sc, torn) {                     // ala da pipistrello: dita ossute, membrana a festoni, strappi
  g.save(); g.translate(sx, sy); g.rotate(a); g.scale(sc, sc);
  const p = SP(`M0,0 L-10,-34 L-36,-56 Q-22,-48 -8,-64 Q-4,-50 16,-48 Q${torn ? 8 : 10},-34 24,-22 Q10,-14 6,2Z`); V(p, col, -6, -30, 34, 1.8);
  g.save(); g.clip(p); F(E(-10, -18, 18, 10, -.6), 'rgba(255,255,255,.06)'); if (torn) { F(E(-18, -44, 2.6, 1.6, .5), 'rgba(0,0,0,.55)'); F(E(8, -36, 2, 1.4), 'rgba(0,0,0,.55)'); } g.restore();
  L(SP('M0,0 L-10,-34 L-36,-56 M-10,-34 L-8,-64 M-10,-34 L16,-48 M-10,-34 L24,-22'), dk(col, .55), 2); V(E(-10, -34, 2.4, 2.4), dk(col, .3), -10, -34, 2, 1); V(PL([-10, -35, -13, -42, -8, -37]), '#d8c8e0', -10, -38, 3, .8);
  g.restore();
}
function dragoneroD(o) {                                        // il Drago Nero: il fratello cattivo del draghetto, ma slanciato e spigoloso: scaglie nere, pancia viola, occhi rossi, corna a punta, ali enormi strappate, coda a frusta con la lama, fuoco viola
  const sk = '#2c2638', skd = '#18141f', bel = '#6a3a8a', horn = '#d8c8e0', u = o.u, m = o.mood, w = o.walking ? 1 : 0, fire = m === 3 || u < 0, hurt = m === 4 ? 1 : 0;
  const hov = -50 + Math.sin(o.t * 3) * 4, flap = Math.sin(o.t * (w ? 7 : 5)), pull = u > 0 ? u : 0;
  g.save(); g.translate(0, hov); g.rotate((w ? .1 : .02) - pull * .15 + (u < 0 ? .12 : 0) + hurt * -.15);
  batWing(-4, -14, -.55 + flap * .35, skd, .95, 1);
  const tw = Math.sin(o.t * 2.4) * 8; const tl = ribbon([[-14, 6], [-34, 14], [-44, 2 + tw * .5], [-66, 10 + tw]], 6, 1.6, sk, bel, 1);
  for (let i = 3; i < tl.pts.length - 2; i += 3) { const a = tl.off(i, tl.pts[i][2]), t = tl.off(i, tl.pts[i][2] + 6); V(PL([a[0] - 2, a[1], t[0], t[1], a[0] + 2, a[1]]), '#5a2a7a', t[0], t[1], 3, .8); }
  g.save(); g.translate(-66, 10 + tw); g.rotate(Math.PI + .3); V(SP('M0,0 Q6,-8 14,-2 Q8,0 14,3 Q6,8 0,0Z'), horn, 6, 0, 8, 1.2); g.restore();
  for (const [x, off] of [[-8, 0], [4, 1.4]]) { const h = limb(x, 10, 1.9 + Math.sin(o.t * 3 + off) * .15, 9, -.9, 8, 3.6, 2.6, 2, off ? sk : skd); for (const t of [-.5, 0, .5]) { const a = h[2] + t; L(SP(`M${h[0]},${h[1]} l${Math.cos(a) * 5},${Math.sin(a) * 5}`), horn, 1.6); } }
  const body = SP('M-18,4 Q-18,-12 -2,-18 Q14,-20 18,-6 Q20,10 6,16 Q-10,18 -18,4Z'); V(body, sk, 0, -2, 22);
  g.save(); g.clip(body); F(SP('M-6,18 Q14,14 20,-8 L26,-8 L26,22 L-6,22Z'), bel); for (const y of [-2, 4, 10]) L(SP(`M${4 + y * .3},${y + 6} Q12,${y + 2} 18,${y - 4}`), dk(bel, .3), 1.1); g.restore();
  for (let i = 0; i < 4; i++) V(PL([-16 + i * 7, -10 - i * 3, -12 + i * 7, -20 - i * 3, -9 + i * 7, -13 - i * 3]), '#5a2a7a', -12 + i * 7, -14 - i * 3, 4, 1);
  const hx = 28 + pull * -6 + (u < 0 ? -u * 8 : 0), hy = -34 - pull * 6 + hurt * 6;
  ribbon([[10, -10], [18, -20], [16, -30], [hx - 4, hy]], 7.4, 5, sk, bel, -1);
  const jo = fire ? .55 : m === 2 ? .12 : 0;
  g.save(); g.translate(hx, hy); g.rotate(-.1 + pull * -.2 + hurt * -.35 + (u < 0 ? .15 : 0));
  V(SP('M-4,-6 Q-12,-16 -26,-20 Q-16,-12 -8,-2Z'), horn, -14, -12, 8, 1.2); V(SP('M2,-10 Q-4,-24 -18,-32 Q-6,-20 -2,-6Z'), lt(horn, .05), -8, -20, 9, 1.4);
  g.save(); g.translate(-2, 2); g.rotate(jo);
  if (jo) F(PL([0, -1, 24, -1, 22, 6, 0, 4]), '#3a0a4a');
  V(SP('M0,0 L24,0 Q26,4 20,6 Q8,8 0,5Z'), skd, 12, 3, 12, 1.4); for (const x of [8, 14, 19]) F(PL([x, 0, x + 1.4, -3.4, x + 2.8, 0]), '#f0e8f8');
  g.restore();
  const hd = SP('M-8,-6 Q-6,-14 4,-14 Q16,-12 26,-4 Q29,1 24,2.6 Q10,3.6 -6,3 Q-10,0 -8,-6Z'); V(hd, sk, 8, -5, 18);
  for (const x of [8, 14, 20]) F(PL([x, 2.4, x + 1.4, 5.6, x + 2.8, 2.4]), '#f0e8f8');
  for (const [x, y, a] of [[-6, 2, 2.4], [-4, 4, 2.0]]) V(PL([x, y, x + Math.cos(a) * 7, y + Math.sin(a) * 7, x + 3, y + 1]), horn, x, y + 3, 3, .8);
  F(E(24, -4, 1.4, .9), '#ff4a4a');
  glowB(9, -7, m >= 2 ? 16 : 10, 'rgba(255,40,40,.5)'); eyesX(o, sk, [[9, -7, 3.4, -1]], 'slit', '#ff3a3a'); browsX(o, [[9, -11, 9, -1]], skd, 2.8, 'thick');
  g.restore();
  for (let i = 0; i < 2; i++) { const k = (o.t * .8 + i / 2) % 1; g.save(); g.globalAlpha = (1 - k) * .5; F(E(hx + 26 + k * 6, hy - 6 - k * 14, 2 + k * 4, 2 + k * 3), '#8a7a9a'); g.restore(); }
  if (fire) { const fx = hx + 26, fy = hy + 4; glowB(fx + 20, fy + 8, 26, 'rgba(170,60,255,.55)'); for (let i = 0; i < 9; i++) { const k = ((o.t * 2 + i / 9) % 1), x = fx + k * 70, y = fy + Math.sin(i * 2.1 + o.t * 8) * k * 10 + k * 8, r = 4 + k * 10; F(E(x, y, r, r * .8), `rgba(${190 - k * 90},${70 - k * 50},${255 - k * 60},${.85 * (1 - k * .7)})`, '#b04aff'); } for (let i = 0; i < 4; i++) { const k = ((o.t * 2 + i / 4 + .1) % 1); F(E(fx + k * 60, fy + k * 6, 3 + k * 5, 2.4 + k * 4), `rgba(30,6,40,${.8 * (1 - k)})`); } }
  const ha = limb(10, -4, .9 - pull * .6, 8, -1.2, 7, 3.4, 2.6, 2, sk); for (const t of [-.5, 0, .5]) { const a = ha[2] + t; L(SP(`M${ha[0]},${ha[1]} l${Math.cos(a) * 5},${Math.sin(a) * 5}`), horn, 1.6); }
  batWing(0, -16, -.85 + flap * .4, sk, 1.0, 1);
  g.restore();
}

function giganteD(o) {                                          // il Gigante del fagiolo: enorme e curvo, pancione, testa piccola spinta avanti, mento sporgente coi denti in fuori, nasone a patata, braccia lunghissime con pugni giganti, tunica rattoppata, piedi nudi
  const sk = '#dca27c', tun = '#7a6a48', pants = '#5a4a6a', hair = '#5a3a1a', rope = '#c8a868', u = o.u, m = o.mood, w = o.walking ? 1 : 0, hurt = m === 4 ? 1 : 0;
  const b = bobOf(o, 3.6), sway = w ? Math.sin(o.ph) * .05 : Math.sin(o.t * 1.2) * .015, up = u > 0 ? u : 0, smash = u < 0 ? -u : 0;
  const foot = (f, col) => { V(SP(`M${f[0] - 8},${f[1] - 6} Q${f[0] + 4},${f[1] - 10} ${f[0] + 16},${f[1] - 3} Q${f[0] + 18},${f[1] + 1} ${f[0] + 12},${f[1] + 1} L${f[0] - 9},${f[1] + 1}Z`), col, f[0] + 3, f[1] - 3, 11, 1.6); for (const t of [10, 13.4, 16]) V(E(f[0] + t, f[1] - 1.4, 2, 1.8), col, f[0] + t, f[1] - 1, 2, .8); };
  g.save(); g.translate(0, b); g.rotate(sway + smash * .12 - up * .06);
  foot(legB(-12, -58, 27, 26, 11, 9, 7.4, o, Math.PI, dk(pants, .25), .45), dk(sk, .14));
  const fist = (hx, hy, col) => { const fp = SP(`M${hx - 9},${hy - 6} Q${hx - 9},${hy - 12} ${hx},${hy - 11} Q${hx + 10},${hy - 11} ${hx + 10},${hy - 2} Q${hx + 10},${hy + 9} ${hx},${hy + 9} Q${hx - 10},${hy + 8} ${hx - 9},${hy - 6}Z`); V(fp, col, hx, hy, 10, 1.8); for (const k of [-4, 0, 4]) L(SP(`M${hx + 4},${hy + k - 1} l4,0`), dk(col, .35), 1.2); };
  const tgt = s => up ? [s ? -18 : 6, -186 - up * 6] : smash ? [34 + (s ? -6 : 6), -30 + smash * 6] : [s ? -30 + (w ? -Math.sin(o.ph) * 10 : 0) : 30 + (w ? Math.sin(o.ph) * 10 : 0), -46 + Math.sin(o.t * 2) * 1.4];
  const bt = tgt(1); armTo(-24, -128, bt[0], bt[1], 38, 36, 10, 8, 7, dk(sk, .14), up ? -1 : 1); fist(bt[0], bt[1], dk(sk, .14));
  const tor = SP('M-32,-132 Q-46,-104 -38,-74 Q-30,-52 0,-50 Q32,-52 36,-76 Q42,-106 28,-134 Q0,-150 -32,-132Z'); V(tor, sk, 0, -98, 46);
  const tu = SP('M-32,-132 Q-44,-104 -38,-72 Q-34,-60 -26,-60 L-20,-54 L-12,-60 L-2,-54 L8,-60 L18,-54 L26,-60 Q34,-62 36,-76 Q42,-104 30,-132 Q24,-140 16,-138 Q8,-128 2,-138 Q-16,-146 -32,-132Z'); V(tu, tun, 0, -90, 40);
  g.save(); g.clip(tu); const pa = SP('M-20,-100 L-6,-102 L-4,-88 L-20,-86Z'); F(pa, '#9a5a3a'); L(pa, dk(tun, .5), .9); L(SP('M-18,-98 l2,0 M-18,-92 l2,0 M-8,-98 l2,0'), '#f0e0b0', .8); L(SP('M16,-110 Q18,-90 14,-74'), dk(tun, .3), 1.4); g.restore();
  L(SP('M-38,-74 Q0,-66 36,-76'), dk(rope, .5), 5); L(SP('M-38,-74 Q0,-66 36,-76'), rope, 3); L(SP('M10,-71 l4,10 M12,-71 l-2,11'), rope, 2.4);
  F(E(-14, -128, 6, 2), 'rgba(80,40,20,.25)');
  foot(legB(10, -58, 27, 26, 11.4, 9.4, 7.8, o, 0, pants, .45), sk);
  g.save(); g.translate(20, -156 + hurt * 4); g.rotate(m === 3 ? -.2 : hurt ? .3 : Math.sin(o.t * 1.4) * .04 + (w ? Math.sin(o.ph) * .05 : 0)); g.scale(1.3, 1.3);
  V(SP('M-8,-4 Q-16,-8 -15,2 Q-12,6 -7,4Z'), sk, -11, 0, 6, 1.4); V(E(-12, 6, 1.8, 1.8), '#e8c040', -12, 6, 2, .7);
  const face = SP('M-10,-6 Q-10,-20 2,-20 Q13,-20 14,-8 Q16,4 12,10 Q2,15 -8,10 Q-12,4 -10,-6Z'); V(face, sk, 2, -4, 15);
  g.save(); g.clip(face); for (let i = 0; i < 18; i++) F(E(-6 + (i * 7 % 18), 4 + (i * 5 % 8), .5, .5), 'rgba(60,30,20,.45)'); F(E(-2, -18, 8, 3), 'rgba(255,240,220,.35)'); g.restore();
  for (const [x, y] of [[-10, -12], [-11, -6], [-8, -17]]) V(E(x, y, 3.4, 3), hair, x, y, 3, 1);
  const jw = m === 3 ? 4 : m === 2 ? 1 : 0; const jaw = SP(`M-6,${6 + jw} Q4,${14 + jw} 15,${7 + jw} Q16,${3 + jw} 13,${2 + jw}Z`); V(jaw, sk, 5, 7 + jw, 8, 1.6);
  if (jw) F(SP(`M-2,${4} L13,${2} L13,${3 + jw} L-2,${5 + jw}Z`), '#5a1a20');
  for (const x of [2, 9]) { const t = PL([x, 7 + jw, x + 1.6, 1.6 + jw, x + 3.2, 7 + jw]); F(t, '#f4ead0'); L(t, INK, .8); }
  eyesX(o, sk, [[2, -8, 2.4, 1], [9, -8.4, 2, -1]], 'lidded', '#6a4a2a'); browsX(o, [[2, -12, 6, 1], [9, -12.4, 5, -1]], hair, 2.6, 'bushy');
  V(E(12, -2, 5, 4.2), lt(sk, .03), 12, -3, 5, 1.6); F(E(11, -.4, 1.4, 1), 'rgba(80,30,20,.6)'); F(E(14.4, -.6, 1.2, .9), 'rgba(80,30,20,.6)'); F(E(12, -4.6, 1.8, 1.2), 'rgba(255,255,255,.4)');
  g.restore();
  const ft = tgt(0); armTo(24, -126, ft[0], ft[1], 38, 36, 11, 9, 7.6, sk, up ? -1 : 1); fist(ft[0], ft[1], sk);
  if (smash > .4) for (let i = 0; i < 6; i++) { const a = Math.PI + i * .5; F(E(36 + Math.cos(a) * 18, -8 + Math.sin(a) * 6, 3, 2), 'rgba(200,170,120,.7)'); }
  g.restore();
}

function ecateD(o) {                                            // Ecate: la dea delle streghe, alta e solenne, diadema con la triplice luna, velo nero stellato, veste viola a strati, chiave d'oro alla cintura, due fiaccole col fuoco viola, due volti d'ombra ai lati
  const robe = '#2a1a3e', robe2 = '#4a2a6e', sk = '#eadae2', veil = '#151022', silver = '#e2e2f6', u = o.u, m = o.mood, w = o.walking ? 1 : 0, cast = m === 2 || m === 3;
  const fl = -3 + Math.sin(o.t * 1.6) * 2, sw = (w ? Math.sin(o.ph) * 2.4 : 0) + Math.sin(o.t * 1.8) * 1.4;
  g.save(); g.translate(0, -1); g.scale(1, .28); g.rotate(o.t * .5); const ga = cast ? .9 : .45; L(E(0, 0, 30, 30), `rgba(190,120,255,${ga})`, 2.4); L(E(0, 0, 24, 24), `rgba(190,120,255,${ga * .6})`, 1.2);
  for (let i = 0; i < 3; i++) { const a = i * 2.094; F(E(Math.cos(a) * 27, Math.sin(a) * 27, 3, 3), `rgba(220,180,255,${ga})`); } g.restore();
  const torch = (h, k) => { g.save(); g.translate(h[0], h[1]); g.rotate(-.1 + k * .1); L(SP('M0,14 L0,-14'), '#3a2414', 3.6); L(SP('M0,14 L0,-14'), '#7a5a3a', 2); V(SP('M-4,-14 L4,-14 L3,-19 L-3,-19Z'), '#8a8aa0', 0, -16, 4, 1);
    const fh = (cast ? 15 : 10) + Math.sin(o.t * 11 + k) * 2; glowB(0, -24, cast ? 22 : 14, 'rgba(180,90,255,.6)');
    F(SP(`M-6,-19 Q-7,${-19 - fh * .6} ${Math.sin(o.t * 7 + k) * 2},${-19 - fh} Q7,${-19 - fh * .6} 6,-19Z`), '#9a4aff', '#c88aff'); F(SP(`M-3,-19 Q-3,${-19 - fh * .4} ${Math.sin(o.t * 9 + k) * 1.4},${-19 - fh * .7} Q3,${-19 - fh * .4} 3,-19Z`), '#f0d8ff'); g.restore(); };
  g.save(); g.translate(0, fl);
  for (const s of [-1, 1]) { g.save(); g.globalAlpha = .28 + (cast ? .15 : 0); g.translate(1 + s * 13, -94); V(SP('M-6,-6 Q-6,-13 0,-13 Q6,-13 6,-6 Q6,4 0,8 Q-6,4 -6,-6Z'), '#8a6ab8', 0, -2, 8, 0); F(E(-2.2, -3, 1.2, .8), '#f0e0ff'); F(E(2.2, -3, 1.2, .8), '#f0e0ff'); g.restore(); }
  const vp = SP(`M-3,-104 Q-16,-96 -20,-60 Q${-26 - sw},-24 ${-28 - sw},-4 L-8,-6 Q-12,-50 -6,-84Z`); V(vp, veil, -14, -50, 34, 1.6);
  g.save(); g.clip(vp); for (const [x, y] of [[-14, -70], [-18, -46], [-22, -20], [-12, -32], [-16, -88]]) F(E(x, y, 1, 1), '#d8c8ff'); g.restore();
  const hb = limb(-5, -78, (cast ? -2.4 : 2.0) + Math.sin(o.t * 1.4) * .05 - u * .3, 12, cast ? .3 : -1.2, 11, 3, 2.4, 2, dk(robe2, .3)); torch(hb, 1); V(E(hb[0], hb[1], 2.4, 2.4), dk(sk, .1), hb[0], hb[1], 2.4, 1);
  let hem = ''; for (let i = 0; i <= 6; i++) hem += ` L${-20 + i * 6.6 + sw},${i % 2 ? -4 : 1}`;
  const gp = SP(`M-7,-82 Q-9,-60 -8,-54 Q-15,-30 ${-20 + sw},0${hem} Q15,-30 8,-54 Q9,-60 7,-82Z`); V(gp, robe, 0, -40, 40);
  g.save(); g.clip(gp); const ov = SP(`M-8,-56 Q-12,-40 ${-14 + sw},-22 L${-6 + sw},-28 L${2 + sw},-20 L${10 + sw},-28 L${16 + sw},-22 Q12,-40 8,-56Z`); V(ov, robe2, 0, -40, 22, 1.2); for (const x of [-8, 0, 8]) L(SP(`M${x * .4},-52 Q${x},-28 ${x * 1.4 + sw},0`), dk(robe, .4), 1.2); g.restore();
  F(SP('M-8,-58 L8,-58 L8,-54 L-8,-54Z'), silver);
  g.save(); g.translate(-3, -54); g.rotate(Math.sin(o.t * 2) * .12); L(SP('M0,0 L0,10'), '#c89a28', 1.4); V(E(0, 12, 2.4, 2.4), '#e8b830', 0, 12, 2.4, .8); F(E(0, 12, .9, .9), robe); V(SP('M-.8,14 L.8,14 L.8,21 L2.6,21 L2.6,22.6 L.8,22.6 L.8,24 L-.8,24Z'), '#e8b830', 0, 19, 3, .7); g.restore();
  g.save(); g.translate(1, -94); g.rotate(m === 3 ? -.08 : m === 4 ? .22 : Math.sin(o.t * 1.2) * .03);
  V(SP('M-10,12 Q-14,-12 0,-16 Q13,-15 12,-2 Q12,8 10,12 L8,-2 Q2,-9 -5,-7 Q-7,0 -7,12Z'), veil, 0, -4, 14, 1.6);
  const face = SP('M-6,-5 Q-6,-12 1,-12 Q8,-12 8,-5 Q8,3 4,8 Q1,10 -2,8 Q-6,3 -6,-5Z'); V(face, sk, 1, -2, 11);
  V(SP('M-7,-7 Q0,-14 8,-8 Q4,-10 0,-9 Q-4,-9 -7,-4Z'), '#c8c0d8', 0, -9, 6, 1); L(SP('M-5,-8 Q0,-11 6,-8'), '#5a4a6a', .8);
  if (cast) glowB(3, -3, 14, 'rgba(190,120,255,.5)');
  eyesX(o, sk, [[.6, -3, 2.4, 1], [6.2, -3.2, 2, -1]], 'almond', '#8a4ae8'); browsX(o, [[.6, -7, 5, 1], [6.2, -6.8, 4, -1]], '#3a2a4a', 1.2, 'arch');
  L(SP('M5.6,-1 Q7.6,1.8 5.8,2.8'), dk(sk, .3), 1); mouthX(o, 3.4, 5, 4.6, 'smile', { lips: '#7a3a7a' });
  g.save(); g.translate(1, -17); glowB(0, 0, 12, 'rgba(230,230,255,.45)'); V(E(0, 0, 3.6, 3.6), silver, 0, 0, 4, 1); for (const s of [-1, 1]) V(SP(`M${s * 5},-4 A5,5 0 1 ${s > 0 ? 1 : 0} ${s * 5},4 A3.6,3.6 0 1 ${s > 0 ? 0 : 1} ${s * 5},-4Z`), silver, s * 6, 0, 4, 1); g.restore();
  g.restore();
  const ra = cast ? -1.3 - (m === 3 ? .3 : 0) : .9 - u * 1.3 + (w ? -Math.sin(o.ph) * .2 : 0);
  const h = limb(5, -78, ra, 12, cast ? -.3 : -1.1, 11, 3, 2.4, 2, robe2); torch(h, 0); V(E(h[0], h[1], 2.6, 2.6), sk, h[0], h[1], 3, 1.1);
  g.restore();
  if (cast) for (let i = 0; i < 6; i++) { const k = (o.t * .9 + i / 6) % 1; g.save(); g.globalAlpha = 1 - k; F(SP(`M${-18 + i * 7},${-10 - k * 60} l1.6,-4 l1.6,4 l-1.6,4Z`), i % 2 ? '#c8ffd0' : '#e0c8ff', '#b080ff'); g.restore(); }
}

function circeD(o) {                                            // Circe: maga greca, veste verde mare a pieghe con la greca d'oro, spalla scoperta, capelli biondi raccolti con diadema e alloro, coppa d'oro fumante, bacchetta, porcellino che la segue
  const dr = '#2a9a8a', dr2 = '#1c6e64', gold = '#e8c040', hair = '#efc35a', sk = '#f2d2b8', u = o.u, m = o.mood, w = o.walking ? 1 : 0, cast = m === 2 || m === 3;
  const b = bobOf(o, 1.4), sw = (w ? Math.sin(o.ph) * 2.6 : 0) + Math.sin(o.t * 1.8) * 1;
  { const px = -26, pb = w ? -Math.abs(Math.sin(o.ph * 2)) * 3 : 0, pk = '#f4a8b0', pd = dk(pk, .2);
    for (const [x, off, c] of [[-8, 0, pd], [4, Math.PI, pd], [-5, Math.PI, pk], [7, 0, pk]]) { const a = w ? Math.sin(o.ph * 2 + off) * .5 : 0; taper(px + x, -8 + pb, px + x + Math.sin(a) * 6, -1, 2.4, 2, c); F(E(px + x + Math.sin(a) * 6 + .6, -.6, 2.2, 1.2), '#5a2a2a'); }
    V(E(px, -12 + pb, 12, 8), pk, px, -12 + pb, 12, 1.6); L(SP(`M${px - 12},${-14 + pb} q-4,-2 -3,2 q1,3 -3,2`), pd, 1.4);
    V(E(px + 10, -16 + pb, 6.6, 6), pk, px + 10, -16 + pb, 6, 1.4); V(PL([px + 6, -21 + pb, px + 8, -26 + pb, px + 10, -21 + pb]), pd, px + 8, -22 + pb, 3, 1); V(E(px + 16, -15 + pb, 3, 2.6), lt(pk, .1), px + 16, -15 + pb, 3, 1); F(E(px + 15.4, -15.4 + pb, .6, .9), '#5a2a2a'); F(E(px + 17, -15.4 + pb, .6, .9), '#5a2a2a'); F(E(px + 11, -18 + pb, 1, 1.2), INK); }
  g.save(); g.translate(0, b);
  V(SP(`M-2,-92 Q-12,-84 -12,-70 Q-14,-56 ${-10 + sw * .3},-46 Q-6,-58 -4,-74Z`), hair, -8, -70, 14, 1.6);
  const cup = (h) => { g.save(); g.translate(h[0], h[1]); V(SP('M-7,-5 Q-6,1 0,2 Q6,1 7,-5Z'), gold, 0, -2, 6, 1.2); L(SP('M0,2 L0,6 M-3,6.4 L3,6.4'), dk(gold, .3), 1.6); F(E(0, -5, 6, 1.4), '#4ab86a');
    for (let i = 0; i < 3; i++) { const k = (o.t * .8 + i / 3) % 1; g.save(); g.globalAlpha = (1 - k) * .7; F(E(Math.sin(o.t * 2 + i * 2) * 3, -8 - k * 16, 2 + k * 3, 2 + k * 2), '#8ae8a8'); g.restore(); } g.restore(); };
  const hb = limb(-5, -78, (cast ? .9 : 1.0) + Math.sin(o.t * 1.4) * .05, 12, -1.3, 11, 2.8, 2.2, 1.9, dk(sk, .1)); for (const k of [.4, .5]) F(E(-5 + (hb[0] + 5) * k, -78 + (hb[1] + 78) * k, 2.6, 1.2), gold); cup([hb[0], hb[1] - 2]); V(E(hb[0], hb[1], 2.4, 2.4), dk(sk, .1), hb[0], hb[1], 2.4, 1);
  const gp = SP(`M-7,-82 Q-9,-62 -7,-56 Q-14,-30 ${-18 + sw},0 L${18 + sw},0 Q14,-30 7,-56 Q8,-66 4,-82Z`); V(gp, dr, 0, -40, 40);
  g.save(); g.clip(gp); for (const x of [-10, -4, 2, 8]) L(SP(`M${x * .4},-56 Q${x},-28 ${x * 1.5 + sw},0`), dr2, 1.3); F(SP(`M${-22 + sw},-6 L${22 + sw},-6 L${22 + sw},0 L${-22 + sw},0Z`), gold);
  let gk = `M${-20 + sw},-1.4`; for (let x = -20; x < 20; x += 4) gk += ` l0,-3 l3,0 l0,2 l-1.4,0 M${x + 4 + sw},-1.4`; L(SP(gk), dr2, .9);
  F(SP('M-7,-60 L7,-60 L7,-56 L-7,-56Z'), gold); V(E(0, -58, 2, 2), '#2a8ad8', 0, -58, 2, .7); g.restore();
  F(SP('M-7,-82 Q-2,-80 0,-74 Q2,-80 4,-82 L1,-84 Q-3,-84 -7,-82Z'), sk); L(SP('M4,-82 L-6,-70'), dr2, 1.6);
  g.save(); g.translate(1, -92); g.rotate(m === 3 ? -.1 : m === 4 ? .22 : Math.sin(o.t * 1.5) * .04);
  V(E(-7, -8, 5.4, 5), hair, -7, -8, 5, 1.4);
  const face = SP('M-6,-5 Q-6,-12 1,-12 Q8,-12 8,-5 Q8,2 5,6 Q2,9 -1,8 Q-5,5 -6,-5Z'); V(face, sk, 1, -2, 11);
  V(SP('M-8,4 Q-10,-12 0,-14 Q9,-14 9,-7 Q4,-11 -1,-9 Q-4,-6 -5,4Z'), hair, -1, -6, 11, 1.4); L(SP('M-6,-8 Q0,-12 7,-9'), dk(hair, .3), .8);
  L(SP('M-7,-11 Q1,-16 9,-10'), dk(gold, .4), 2.8); L(SP('M-7,-11 Q1,-16 9,-10'), gold, 1.6); V(PL([0, -14, 1.6, -18, 3.2, -14]), gold, 1.6, -15, 2, .7);
  for (const [x, y, a] of [[-8, -10, -2.4], [-9, -6, -2.8], [-6, -13, -2.0]]) { g.save(); g.translate(x, y); g.rotate(a); V(E(3, 0, 3.4, 1.4), '#4a9a3a', 3, 0, 3, .7); g.restore(); }
  eyesX(o, sk, [[.6, -3, 2.4, 1], [6.2, -3.2, 2, -1]], 'lashes', '#2aa86a'); browsX(o, [[.6, -7, 5, 1], [6.2, -6.8, 4, -1]], dk(hair, .45), 1.2, 'arch');
  L(SP('M5.6,-1 Q7.6,1.8 5.8,2.8'), dk(sk, .3), 1); F(E(-2.6, 1.8, 2, 1.1), 'rgba(240,120,120,.3)'); mouthX(o, 3.4, 4.8, 5, 'pout', { lips: '#d0506a' });
  V(E(-5, 2, 1.2, 1.2), gold, -5, 2, 1.2, .6);
  g.restore();
  const ra = cast ? -.7 - (m === 3 ? .3 : 0) : .9 - u * 1.2 + (w ? -Math.sin(o.ph) * .2 : 0);
  const h = limb(4, -78, ra, 12, cast ? -.1 : -1.0, 11, 2.8, 2.2, 1.9, sk); F(E(4 + (h[0] - 4) * .5, -78 + (h[1] + 78) * .5, 2.6, 1.2), gold);
  g.save(); g.translate(h[0], h[1]); g.rotate(cast ? .7 : -.1 + Math.sin(o.t * 2) * .06); L(SP('M0,4 L0,-22'), '#5a3a1a', 2.4); L(SP('M0,4 L0,-22'), '#b8865a', 1.2);
  const st = (r) => SP(`M0,${-26 - r} L${r * .3},${-26 - r * .3} L${r},-26 L${r * .3},${-26 + r * .3} L0,${-26 + r} L${-r * .3},${-26 + r * .3} L${-r},-26 L${-r * .3},${-26 - r * .3}Z`);
  if (cast) glowB(0, -26, 16, 'rgba(255,140,200,.6)'); F(st(cast ? 6 : 4), '#ffd0e8', '#ff8ac8'); g.restore();
  V(E(h[0], h[1], 2.4, 2.4), sk, h[0], h[1], 2.4, 1);
  if (m === 3) for (let i = 0; i < 6; i++) { const k = (o.t * 1.6 + i / 6) % 1, a = i * 1.1; F(E(h[0] + 14 + k * 34 + Math.cos(a) * 4, h[1] - 24 + Math.sin(a + o.t * 4) * 6, 1.8, 1.8), `rgba(255,170,220,${1 - k})`, '#ff8ac8'); }
  g.restore();
}

function minotauroD(o) {                                        // il Minotauro: uomo-toro enorme, testa di toro con corna larghissime, anello d'oro al naso, vapore dalle narici, petto villoso, cinghie e gonnellino di cuoio con la greca, zoccoli, ascia bipenne
  const fur = '#6a3a22', furd = dk(fur, .3), hornC = '#efe2c4', muz = '#b88a6a', lea = '#7a4a2a', metal = '#b8c0c4', gold = '#e8b830', u = o.u, m = o.mood, w = o.walking ? 1 : 0, hurt = m === 4 ? 1 : 0;
  const b = bobOf(o, 3), charge = u < 0 ? -u : 0, low = m === 2 ? 1 : 0, lean = charge * .35 + low * .12 + (w ? .06 : 0);
  if (low || charge) for (let i = 0; i < 4; i++) { const k = (o.t * 1.6 + i / 4) % 1; g.save(); g.globalAlpha = (1 - k) * .6; F(E(-10 - k * 24, -2 - k * 8, 4 + k * 6, 2 + k * 3), '#c8b090'); g.restore(); }
  g.save(); g.translate(charge * 18, b); g.rotate(lean);
  const legH = (hx, off, col) => { const p = o.ph + off, a = w ? Math.sin(p) * .5 : (low ? Math.sin(o.t * 8) * .15 * (off ? 1 : 0) : 0), lift = w ? Math.max(0, Math.cos(p)) * .5 : 0;
    const k = [hx + Math.sin(a + .3) * 24, -64 + Math.cos(a + .3) * 24], hk = [k[0] + Math.sin(a - .6 - lift) * 20, k[1] + Math.cos(a - .6 - lift) * 20], f = [hk[0] + Math.sin(a + .05 + lift * .6) * 22, hk[1] + Math.cos(a + .05 + lift * .6) * 22];
    taper(hx, -66, k[0], k[1], 11, 8, col); taper(k[0], k[1], hk[0], hk[1], 6.4, 4.6, col); taper(hk[0], hk[1], f[0], f[1], 4.4, 4, col);
    V(SP(`M${f[0] - 5},${f[1] - 4} L${f[0] + 6},${f[1] - 4} L${f[0] + 7},${f[1] + 1} L${f[0] - 6},${f[1] + 1}Z`), '#2a1a14', f[0], f[1] - 1, 6, 1.4); L(SP(`M${f[0] + .5},${f[1] - 4} L${f[0] + .5},${f[1] + 1}`), '#6a5a4a', 1); };
  legH(-8, Math.PI, furd);
  const hb = limb(-22, -118, 1.8 + (w ? Math.sin(o.ph) * .4 : 0) + charge * .5, 22, -.5, 20, 9, 7.4, 6, furd); V(E(hb[0], hb[1], 7, 6.4), furd, hb[0], hb[1], 7, 1.4);
  const tor = SP('M-28,-122 Q-36,-100 -24,-70 L22,-70 Q34,-98 28,-124 Q0,-136 -28,-122Z'); V(tor, fur, 0, -98, 34);
  g.save(); g.clip(tor); V(SP('M-12,-118 Q0,-110 14,-118 Q16,-100 2,-96 Q-14,-100 -12,-118Z'), lt(fur, .12), 0, -108, 14, 0); for (let i = 0; i < 10; i++) L(SP(`M${-14 + i * 3},${-104 + (i % 3) * 3} l-1.4,3 m2,-3 l1.4,3`), furd, .9);
  L(SP('M-30,-128 L30,-74'), dk(lea, .3), 6); L(SP('M-30,-128 L30,-74'), lea, 4); V(E(-2, -100, 3, 3), metal, -2, -100, 3, 1); g.restore();
  const sk = SP('M-26,-74 L24,-74 L30,-48 L-30,-48Z'); V(sk, lea, 0, -62, 26); g.save(); g.clip(sk); for (let x = -30; x < 30; x += 10) L(SP(`M${x},-48 L${x + 2},-70`), dk(lea, .3), 1.2);
  let gk = 'M-30,-52'; for (let x = -30; x < 30; x += 6) gk += ` l0,-4 l4,0 l0,3 l-2,0 M${x + 6},-52`; L(SP(gk), gold, 1.2); g.restore(); F(SP('M-26,-76 L24,-76 L24,-71 L-26,-71Z'), dk(lea, .3));
  legH(8, 0, fur);
  V(E(22, -118, 11, 10), dk(lea, .1), 22, -118, 11, 1.6); F(E(22, -118, 3, 3), metal);
  g.save(); g.translate(22, -146 + low * 10 + charge * 8); g.scale(1.1, 1.1); g.rotate(low * .55 + charge * .7 - hurt * .3 + Math.sin(o.t * 1.6) * .03);
  for (const s of [-1, 1]) { const hp = s < 0 ? SP('M-8,-10 Q-26,-8 -32,-24 Q-30,-34 -24,-38 Q-24,-26 -18,-20 Q-12,-16 -6,-16Z') : SP('M6,-14 Q20,-16 28,-30 Q32,-38 30,-44 Q38,-32 32,-18 Q24,-8 8,-6Z'); g.save(); const gr = g.createLinearGradient(0, -8, 0, -42); gr.addColorStop(0, hornC); gr.addColorStop(1, '#5a4a3a'); g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 3.6; g.stroke(hp); g.fillStyle = gr; g.fill(hp); g.restore(); }
  V(SP('M-12,-8 Q-22,-14 -22,-4 Q-18,0 -11,-1Z'), furd, -16, -6, 7, 1.4);
  const hd = SP('M-12,-6 Q-12,-20 0,-20 Q12,-20 14,-8 Q18,0 22,6 Q22,14 12,16 Q0,16 -6,10 Q-12,4 -12,-6Z'); V(hd, fur, 4, -2, 18);
  V(SP('M6,2 Q16,-2 22,4 Q24,12 18,15 Q8,17 4,12 Q2,6 6,2Z'), muz, 14, 8, 9, 1.4); F(E(15, 6.4, 1.6, 2.2, .3), '#2a1410'); F(E(20, 7, 1.4, 2, .3), '#2a1410'); L(SP('M10,13 Q14,15 19,13'), dk(muz, .5), 1.2);
  L(E(18, 11, 3, 3.4), dk(gold, .5), 2.8); L(E(18, 11, 3, 3.4), gold, 1.6);
  for (let i = 0; i < 4; i++) L(SP(`M${-6 + i * 3},-18 l-1,-5`), furd, 1.4);
  eyesX(o, fur, [[2, -8, 2.8, 1], [10, -9, 2.4, -1]], 'wide', '#c82020'); browsX(o, [[2, -12.4, 7, 1], [10, -13, 6, -1]], dk(fur, .55), 3, 'thick');
  g.restore();
  for (let i = 0; i < 2; i++) { const k = (o.t * (low || charge ? 2 : .7) + i / 2) % 1, nx = 22 + 20 + charge * 4, ny = -138 + low * 12 + charge * 14; g.save(); g.globalAlpha = (1 - k) * .55; F(E(nx + k * 14, ny + k * 4, 2 + k * 5, 1.6 + k * 3), '#f4f0ea'); g.restore(); }
  const ra = u > 0 ? -1.6 - u * .6 : charge ? .2 : .5 + (w ? -Math.sin(o.ph) * .3 : 0);
  const h = limb(22, -118, ra, 22, u > 0 ? -.4 : -1.2 + charge * .6, 20, 10, 8, 6.4, fur);
  g.save(); g.translate(h[0], h[1]); g.rotate(u > 0 ? -2.2 : charge ? .5 : .38 + Math.sin(o.t * 1.4) * .04);
  L(SP('M0,22 L0,-50'), '#3a2414', 5); L(SP('M0,22 L0,-50'), '#7a5a3a', 3);
  for (const s of [-1, 1]) { const bl = SP(`M0,-46 Q${s * 10},-58 ${s * 22},-60 Q${s * 18},-46 ${s * 22},-30 Q${s * 10},-32 0,-38Z`); V(bl, metal, s * 12, -46, 14, 1.6); g.save(); g.clip(bl); F(SP(`M${s * 18},-62 Q${s * 14},-46 ${s * 18},-28 L${s * 26},-28 L${s * 26},-62Z`), '#eef2f4'); g.restore(); }
  V(E(0, -42, 3, 5), gold, 0, -42, 4, 1); g.restore();
  V(E(h[0], h[1], 7.4, 6.6), fur, h[0], h[1], 7, 1.4);
  g.restore();
}

function feniceD(o) {                                           // la Fenice Nera: uccello slanciato tutto nero col bordo delle piume di brace, collo lungo, cresta di fiamma, ali alte, coda lunghissima con le punte accese, scintille che cadono
  const blk = '#1e1a24', blk2 = '#2e2834', emb = '#ff7a2a', emb2 = '#ffd04a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, fire = m === 3 || u < 0, hurt = m === 4 ? 1 : 0;
  const hov = -56 + Math.sin(o.t * 2.6) * 4, flap = Math.sin(o.t * (w ? 6 : 3.6)), pull = u > 0 ? u : 0;
  for (let i = 0; i < 6; i++) { const k = (o.t * .6 + i / 6) % 1; g.save(); g.globalAlpha = 1 - k; F(E(-30 + i * 8 + Math.sin(i * 3 + o.t) * 4, hov + 10 + k * 40, 1.4, 1.4), i % 2 ? emb2 : emb, emb); g.restore(); }
  g.save(); g.translate(0, hov); g.rotate((w ? .12 : .04) - pull * .2 + hurt * -.2);
  const fea = (x0, y0, a, len, wd, col, edge) => { g.save(); g.translate(x0, y0); g.rotate(a); const p = SP(`M0,0 Q${len * .4},${-wd} ${len},0 Q${len * .4},${wd} 0,0Z`); V(p, col, len * .4, 0, len * .5, 1.4); L(SP(`M${len * .2},${wd * .5} Q${len * .55},${wd * .6} ${len},0`), edge, 1.6); L(SP(`M0,0 L${len * .9},0`), dk(col, .4), .8); g.restore(); };
  const wingF = (sx, sy, a, sc, col) => { g.save(); g.translate(sx, sy); g.rotate(a); g.scale(sc, sc); for (let i = 0; i < 7; i++) fea(0, 0, -.55 - i * .32, 48 - Math.abs(i - 2) * 4, 5.4, i % 2 ? col : dk(col, .15), i < 3 ? emb2 : emb); V(SP('M-4,2 Q-6,-14 4,-22 Q10,-10 6,4Z'), col, 2, -8, 10, 1.4); g.restore(); };
  wingF(-6, -6, -.3 + flap * .45, .9, blk);
  for (let i = 0; i < 4; i++) { const tw = Math.sin(o.t * 2 + i) * 6; const t = ribbon([[-10, 6], [-30, 14 + i * 3], [-50, 18 + i * 6 + tw * .5], [-74 + i * 4, 18 + i * 10 + tw]], 3.2, 1.2, i % 2 ? blk2 : blk, null);
    const e = [-74 + i * 4, 18 + i * 10 + tw]; glowB(e[0], e[1], 10, 'rgba(255,140,40,.6)'); g.save(); g.translate(e[0], e[1]); g.rotate(Math.PI + .3 + i * .15); F(SP(`M0,0 Q5,-6 ${10 + Math.sin(o.t * 9 + i) * 2},${-1} Q5,5 0,0Z`), emb, emb2); F(E(4, 0, 1.6, 1.6), emb2); g.restore(); }
  for (const [x, off] of [[-4, 0], [4, 1.4]]) { const h = limb(x, 10, 1.7 + Math.sin(o.t * 2.6 + off) * .1, 8, -.6, 7, 2, 1.6, 1.2, '#3a2a2a'); for (const t of [-.6, 0, .6]) { const a = h[2] + t; L(SP(`M${h[0]},${h[1]} q${Math.cos(a) * 4},${Math.sin(a) * 4} ${Math.cos(a + .6) * 5},${Math.sin(a + .6) * 5}`), '#c89a2a', 1.4); } }
  const body = SP('M-14,6 Q-14,-10 0,-14 Q12,-14 14,-4 Q14,10 2,14 Q-10,14 -14,6Z'); V(body, blk, 0, 0, 18);
  g.save(); g.clip(body); for (let i = 0; i < 6; i++) L(SP(`M${-10 + i * 4},${4 - i} q2,3 4,0`), 'rgba(255,140,60,.5)', 1); g.restore();
  const hx = 22 - pull * 8 + (u < 0 ? -u * 6 : 0), hy = -40 - pull * 4 + hurt * 4;
  ribbon([[6, -8], [16, -18], [10, -30], [hx - 2, hy]], 5, 3.4, blk, null);
  g.save(); g.translate(hx, hy); g.rotate(-.1 - pull * .3 + hurt * -.3 + (u < 0 ? .2 : 0));
  for (let i = 0; i < 4; i++) { const a = -2.0 - i * .3 + Math.sin(o.t * 6 + i) * .08, l = 14 - i * 1.5; F(SP(`M-2,-4 Q${Math.cos(a - .3) * l * .7},${-4 + Math.sin(a - .3) * l * .7} ${Math.cos(a) * l},${-4 + Math.sin(a) * l} Q${Math.cos(a + .3) * l * .5},${-4 + Math.sin(a + .3) * l * .5} 2,-6Z`), i % 2 ? emb : emb2, emb); }
  const hd = SP('M-6,-2 Q-6,-10 2,-10 Q9,-9 10,-3 Q10,3 2,4 Q-5,4 -6,-2Z'); V(hd, blk, 2, -3, 9);
  const op = fire ? .45 : m === 2 ? .12 : 0; V(SP('M8,-5 Q16,-4 19,2 Q14,0 9,0Z'), '#c89a2a', 13, -2, 5, 1.2); g.save(); g.translate(9, 0); g.rotate(op); V(SP('M0,0 Q6,1 9,3 Q4,3 0,2Z'), '#8a6a1a', 4, 1, 4, 1); g.restore();
  glowB(4, -4, m >= 2 ? 12 : 8, 'rgba(255,170,50,.55)'); eyesX(o, blk, [[4, -4, 2.4, -1]], 'glow', emb2);
  g.restore();
  if (fire) { const fx = hx + 18, fy = hy + 2; glowB(fx + 10, fy + 4, 22, 'rgba(255,140,40,.7)'); for (let i = 0; i < 7; i++) { const k = ((o.t * 2.2 + i / 7) % 1); F(E(fx + k * 60, fy + k * 12 + Math.sin(i * 2 + o.t * 9) * k * 6, 3 + k * 7, 2.6 + k * 5), `rgba(255,${200 - k * 120},${60 - k * 50},${.85 * (1 - k)})`); } }
  wingF(2, -8, -.1 + flap * .5, 1.12, blk2);
  g.restore();
}
Object.assign(DRAW, { dragonero: dragoneroD, gigante: giganteD, ecate: ecateD, circe: circeD, minotauro: minotauroD, fenice: feniceD });
// ---------- gruppo 11: i buoni (1) ----------
function soldatinoD(o) {                                        // il Soldatino di stagno: giocattolo con una gamba sola che saltella, colbacco nero col pennacchio, giacca rossa coi bottoni d'oro, bandoliere bianche, chiave della carica che gira sulla schiena, fucile con la baionetta
  const red = '#c8302a', blue = '#2a4a9a', blk = '#1e1a2a', gold = '#f2c14e', sk = '#f6d6b8', u = o.u, m = o.mood, w = o.walking ? 1 : 0, thrust = u < 0 ? -u : 0, pull = u > 0 ? u : 0;
  const hop = w ? -Math.abs(Math.sin(o.ph * 1.2)) * 9 : Math.sin(o.t * 3) * .5;
  g.save(); g.translate(0, hop); g.rotate(w ? Math.sin(o.ph * 1.2) * .05 : 0);
  g.save(); g.translate(-11, -44); g.rotate(o.t * (w ? 4 : 1.5)); L(SP('M0,0 L-5,0'), dk(gold, .4), 2.4); V(SP('M-5,0 Q-8,-6 -12,-3 Q-12,0 -12,3 Q-8,6 -5,0Z'), gold, -9, 0, 5, 1.2); g.restore();
  V(SP('M-6,-30 L-1,-30 L-1.6,-24 L-6,-25Z'), dk(blue, .2), -3, -27, 4, 1.2);
  V(SP('M-4,-31 L5,-31 L5,-7 L-4,-7Z'), blue, 0, -19, 10, 1.8); L(SP('M3.2,-30 L3.2,-8'), red, 1.6);
  V(SP('M-5,-8 L5,-8 Q12,-7 12,-1 L12,0 L-5,0Z'), blk, 3, -4, 8, 1.6); F(SP('M-4,-6 L4,-6 Q8,-5 9,-4'), 'rgba(255,255,255,.25)');
  const hb = limb(-8, -54, 1.65 - pull * .3, 10, .05, 10, 3.6, 3.2, 3, dk(red, .2)); V(E(hb[0], hb[1], 3, 3), '#f2f2f2', hb[0], hb[1], 3, 1.2);
  const jk = SP('M-10,-57 Q-11,-44 -10,-31 L10,-31 Q11,-44 10,-57 Q0,-61 -10,-57Z'); V(jk, red, 0, -44, 16);
  g.save(); g.clip(jk); L(SP('M-10,-56 L10,-34 M10,-56 L-10,-34'), '#f4f2ec', 3); F(SP('M-11,-37 L11,-37 L11,-33 L-11,-33Z'), blk); g.restore();
  V(E(0, -35, 2.4, 2), gold, 0, -35, 2, .8); for (const y of [-52, -47, -42]) V(E(5, y, 1.3, 1.3), gold, 5, y, 1.3, .6);
  for (const x of [-9, 9]) { V(E(x, -56, 4, 2.4), gold, x, -56, 4, 1); for (let i = -1; i <= 1; i++) L(SP(`M${x + i * 2.4},-54 l0,3`), gold, 1); }
  g.save(); g.translate(2, -67); g.rotate(m === 3 ? -.06 : m === 4 ? .2 : Math.sin(o.t * 2) * .02);
  const face = E(0, 0, 8.4, 8.6); V(face, sk, 0, 0, 9);
  F(E(-3.4, 3, 2.4, 1.8), 'rgba(230,80,80,.55)'); F(E(5.4, 2.6, 2, 1.6), 'rgba(230,80,80,.55)');
  eyesX(o, sk, [[-1, -1.4, 2.2, 1], [5, -1.6, 1.9, -1]], 'beady'); browsX(o, [[-1, -5, 4, 1], [5, -5, 3.4, -1]], blk, 1.4, 'thick');
  L(SP('M-2,3.6 Q1,2 3,3.4 Q5,2 8,3.6 M-2,3.6 q-2,0 -2,-2 M8,3.6 q2,0 2,-2'), blk, 1.8); mouthX(o, 3, 6.2, 4, 'smile');
  L(SP('M-7,1 Q0,10 7,3'), gold, 1.2);
  V(SP('M-9,-6 L-8,-28 Q0,-31 8,-28 L9,-6 Q0,-3 -9,-6Z'), blk, 0, -17, 14, 1.8); F(SP('M-8.6,-9 Q0,-6 8.6,-9 L8.6,-6.6 Q0,-3.6 -8.6,-6.6Z'), gold);
  V(SP('M-3,-22 L3,-22 L4,-14 L0,-12 L-4,-14Z'), gold, 0, -17, 4, .9); V(SP('M-1,-6 Q8,-6 12,-3 Q4,-2 -1,-3Z'), blk, 6, -4, 5, 1.2);
  const pw = Math.sin(o.t * 4) * 2; V(SP(`M-2,-29 Q${-4 + pw},-40 ${-1 + pw},-44 Q${3 + pw},-38 2,-29Z`), red, 0, -36, 6, 1.2); V(E(0, -29, 2.4, 1.6), gold, 0, -29, 2, .8);
  g.restore();
  const hp = thrust ? [16 + thrust * 12, -46] : pull ? [6, -44] : [15, -40], rr = thrust ? Math.PI / 2 : pull ? 1.2 : .14 + (w ? Math.sin(o.ph * 1.2) * .05 : 0);
  g.save(); g.translate(hp[0], hp[1]); g.rotate(rr);
  V(SP('M-2.4,0 L-2.6,12 Q0,16 2.6,12 L2.4,0Z'), '#8a5a2a', 0, 6, 5, 1.2); L(SP('M0,0 L0,-36'), '#5a5a6a', 3.4); L(SP('M0,0 L0,-36'), '#a8acb8', 1.6);
  V(PL([-1.2, -36, 0, -50, 1.2, -36]), '#e8ecf4', 0, -42, 4, .9); g.restore();
  armTo(9, -54, hp[0], hp[1], 9, 9, 3.6, 3.2, 3, red); V(E(hp[0], hp[1], 3, 3), '#f2f2f2', hp[0], hp[1], 3, 1.2);
  g.restore();
}

function arciereD(o) {                                          // l'Arciera dei boschi: snella, cappuccio verde a punta con mantellina, lentiggini, treccia rossa, corpetto di cuoio coi lacci, faretra piena, arco lungo che si tende davvero
  const hood = '#3f8f4c', lea = '#8a5a34', sk = '#f2cba8', hair = '#c85a2a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, draw = u > 0 ? u : 0, rel = u < 0 ? 1 : 0;
  const b = bobOf(o, 2), cw = Math.sin(o.t * 4 + o.ph) * 4;
  const boot = (f, col) => V(SP(`M${f[0] - 3},${f[1] - 7} L${f[0] + 3},${f[1] - 7} L${f[0] + 4},${f[1] - 2} Q${f[0] + 9},${f[1] - 2} ${f[0] + 9},${f[1] + 1} L${f[0] - 3},${f[1] + 1}Z`), col, f[0] + 2, f[1] - 3, 6, 1.4);
  g.save(); g.translate(0, b);
  boot(legB(-3, -40, 19, 19, 3.6, 2.8, 2.4, o, Math.PI, '#4a5a3a', .6), '#4a3020');
  V(SP(`M-7,-74 Q-22,-56 ${-22 + cw},-30 Q${-12 + cw * .5},-34 -3,-38 Q-2,-58 -2,-74Z`), dk(hood, .18), -12, -52, 24);
  g.save(); g.translate(-8, -60); g.rotate(-.35); V(SP('M-4,-14 L4,-14 L5,14 L-5,14Z'), dk(lea, .2), 0, 0, 10, 1.4); for (const x of [-2.6, 0, 2.6]) { L(SP(`M${x},-14 L${x},-22`), '#e8dcc0', 1.4); V(PL([x - 2, -22, x, -28, x + 2, -22]), '#d8443a', x, -24, 3, .7); } g.restore();
  const body = SP('M-8,-72 Q0,-76 8,-72 Q10,-56 8,-42 L-8,-42 Q-10,-56 -8,-72Z'); V(body, '#e8dcc0', 0, -58, 16);
  const cor = SP('M-8,-62 Q0,-60 8,-62 L8,-44 L-8,-44Z'); V(cor, lea, 0, -52, 12, 1.4); for (let y = -60; y < -46; y += 4) L(SP(`M-2,${y} L2,${y + 2} M2,${y} L-2,${y + 2}`), '#3a2010', .9);
  const sk2 = SP(`M-9,-44 L9,-44 L${12 + cw * .2},-30 L${-11 + cw * .2},-30Z`); V(sk2, hood, 0, -37, 12, 1.4); F(SP('M-9,-46 L9,-46 L9,-43 L-9,-43Z'), '#3a2010');
  boot(legB(3, -40, 19, 19, 3.8, 3, 2.6, o, 0, '#5a6a4a', .6), '#5a3a24');
  g.save(); g.translate(2, -84); g.rotate(m === 4 ? -.2 : Math.sin(o.t * 2.1) * .03 - draw * .06);
  V(SP(`M-6,-6 Q-8,8 ${-10 + cw * .2},20 Q-6,22 -4,18 Q-2,8 -2,-2Z`), hair, -6, 8, 12, 1.4); for (let i = 0; i < 4; i++) L(SP(`M-7,${2 + i * 4} l3,2`), dk(hair, .3), .9);
  const face = SP('M-6,-5 Q-6,-12 1,-12 Q8,-12 8,-5 Q8,3 4,7 Q1,9 -2,7 Q-6,3 -6,-5Z'); V(face, sk, 1, -2, 11);
  for (const [x, y] of [[-2, 1], [0, 2], [-1, 3], [6, 1.6], [7, 2.6]]) F(E(x, y, .5, .5), '#c0703a');
  eyesX(o, sk, [[.6, -2.4, 2.4, 1], [6.2, -2.6, 2, -1]], 'almond', '#3a9a4a'); browsX(o, [[.6, -6.4, 5, 1], [6.2, -6.4, 4, -1]], dk(hair, .2), 1.4, 'arch');
  L(SP('M5.6,-.6 Q7.6,2 5.8,3'), dk(sk, .3), 1); mouthX(o, 3.4, 5, 4.6, draw > .5 ? 'frown' : 'smirk');
  V(SP('M-9,8 Q-12,-10 0,-15 Q10,-16 12,-6 Q11,-2 9,-4 Q6,-11 -1,-10 Q-6,-7 -6,2 L-5,10Z'), hood, -1, -6, 14, 1.6); V(SP('M-5,-14 Q-14,-20 -20,-12 Q-14,-12 -9,-8Z'), hood, -11, -12, 8, 1.4);
  g.restore();
  const bx = 22 - draw * 2, by = -64;
  armTo(6, -70, bx, by, 9, 9, 3, 2.6, 2.2, hood, -1); V(E(bx, by, 2.4, 2.4), sk, bx, by, 2.4, 1);
  g.save(); g.translate(bx, by); const bend = draw * 4;
  L(SP(`M-1,-26 Q${12 + bend},-13 4,0 Q${12 + bend},13 -1,26`), dk('#8a5a30', .7), 5.6); L(SP(`M-1,-26 Q${12 + bend},-13 4,0 Q${12 + bend},13 -1,26`), '#b8803a', 3); V(E(4, 0, 2.6, 4), dk(lea, .2), 4, 0, 3, 1);
  const sx = -2 - draw * 18; L(SP(`M-1,-26 L${sx},0 L-1,26`), '#f4f0e0', 1);
  if (draw > .05 || !rel) { L(SP(`M${sx},0 L${14},0`), '#6a4a2a', 1.6); V(PL([14, -2.2, 19, 0, 14, 2.2]), '#c8ccd8', 16, 0, 3, .8); F(PL([sx, 0, sx + 4, -2.6, sx + 6, 0, sx + 4, 2.6]), '#d8443a'); }
  g.restore();
  armTo(-4, -70, bx - 2 - draw * 18, by, 9, 9, 3, 2.6, 2.2, dk(hood, .1), 1); V(E(bx - 2 - draw * 18, by, 2.4, 2.4), sk, bx - 2 - draw * 18, by, 2.4, 1);
  g.restore();
}

function principeD(o) {                                         // il Principe: alto e impettito, ciuffo biondo al vento, cerchietto d'oro, farsetto blu con gli alamari d'oro, fascia rossa, mantello rosso foderato d'oro, stivali alti, mano sul fianco, spada lucente
  const dbl = '#2a5ab8', cape = '#c8302a', gold = '#f2c14e', sk = '#f4d2b4', hair = '#f2c84a', tights = '#f0ead8', boot = '#5a3a20', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, cut = u < 0 ? -u : 0;
  const b = bobOf(o, 2.4), cw = Math.sin(o.t * 3.4 + o.ph) * 5 + (w ? 4 : 0);
  const bootF = (f, col) => V(SP(`M${f[0] - 4},${f[1] - 13} L${f[0] + 4},${f[1] - 13} L${f[0] + 4},${f[1] - 3} Q${f[0] + 11},${f[1] - 3} ${f[0] + 11},${f[1] + 1} L${f[0] - 4},${f[1] + 1}Z`), col, f[0] + 2, f[1] - 6, 9, 1.6);
  g.save(); g.translate(0, b);
  const cp = SP(`M-8,-82 Q-22,-60 ${-26 - cw},-26 Q${-18 - cw},-22 ${-8 - cw * .3},-28 Q-4,-56 4,-82Z`); V(cp, cape, -12, -54, 30); g.save(); g.clip(cp); F(SP(`M-12,-60 Q-20,-40 ${-26 - cw},-24 L${-30 - cw},-24 L-16,-64Z`), gold); g.restore();
  bootF(legB(-4, -46, 22, 22, 4.4, 3.4, 3, o, Math.PI, dk(tights, .2), .6), dk(boot, .2));
  const hb = armTo(-9, -78, -12, -50, 13, 13, 3.6, 3, 2.6, dk(dbl, .25), 1); V(E(-12, -50, 3, 3), '#f4f2ec', -12, -50, 3, 1.2);
  const tor = SP('M-11,-80 Q0,-86 11,-80 Q13,-62 9,-46 L-9,-46 Q-12,-62 -11,-80Z'); V(tor, dbl, 0, -64, 20);
  g.save(); g.clip(tor); for (const y of [-74, -68, -62, -56]) L(SP(`M-5,${y} L5,${y}`), gold, 1.4); L(SP('M-12,-80 L12,-50'), cape, 4); g.restore();
  V(SP(`M-10,-48 L10,-48 L${13 + cw * .1},-38 L${-12 + cw * .1},-38Z`), dbl, 0, -43, 12, 1.4); F(SP('M-10,-49 L10,-49 L10,-45 L-10,-45Z'), '#3a2414'); V(E(0, -47, 2.2, 2), gold, 0, -47, 2, .8);
  bootF(legB(4, -46, 22, 22, 4.6, 3.6, 3.2, o, 0, tights, .6), boot);
  g.save(); g.translate(2, -92); g.rotate(m === 3 ? -.08 : m === 4 ? -.24 : Math.sin(o.t * 1.8) * .03);
  const face = SP('M-6,-6 Q-6,-13 1,-13 Q9,-13 9,-5 Q9,3 6,7 Q3,10 0,9 Q-5,6 -6,-6Z'); V(face, sk, 1, -2, 12);
  L(SP('M2,8.6 Q3.4,7.6 4.6,8.6'), dk(sk, .3), .9);
  eyesX(o, sk, [[.6, -2.6, 2.6, 1], [6.6, -2.8, 2.2, -1]], 'round', '#2a6ad8'); browsX(o, [[.6, -6.8, 5.4, 1], [6.6, -6.8, 4.4, -1]], dk(hair, .35), 1.8, 'arch');
  V(SP('M6,-1 Q9,2 7,4 Q6,4 5.4,2.6Z'), dk(sk, .06), 7, 2, 3, 1); mouthX(o, 4, 5.6, 6, 'grin');
  const hw = Math.sin(o.t * 2.6) * 1.6; V(SP(`M-8,4 Q-11,-12 0,-15 Q10,-16 12,-8 Q${14 + hw},-4 ${15 + hw},-8 Q${13 + hw},-14 8,-14 Q4,-10 -2,-10 Q-5,-6 -4,4Z`), hair, 0, -8, 12, 1.6);
  L(SP('M-7,-9 Q2,-14 11,-10'), dk(gold, .4), 2.8); L(SP('M-7,-9 Q2,-14 11,-10'), gold, 1.6); V(E(2, -12.4, 1.6, 1.6), '#d02a4a', 2, -12.4, 1.6, .6);
  g.restore();
  const sa = up ? -2.4 - up * .4 : cut ? .6 + cut * .9 : .5 + (w ? Math.sin(o.ph) * .15 : 0) + Math.sin(o.t * 1.6) * .04;
  const h = limb(9, -78, up ? -1.9 : cut ? -.1 : .9, 12, up ? -.4 : cut ? .2 : -.9, 11, 3.6, 3, 2.6, dbl);
  g.save(); g.translate(h[0], h[1]); g.rotate(up ? -.5 - up * .3 : cut ? 1.5 + cut * .4 : 2.5 + Math.sin(o.t * 1.6) * .04);
  V(SP('M-1.6,0 L-1.4,-34 L0,-40 L1.4,-34 L1.6,0Z'), '#eef3fb', 0, -18, 20, 1.6); L(SP('M0,-3 L0,-34'), 'rgba(120,140,180,.6)', .8);
  V(SP('M-7,0 L7,0 L7,3 L-7,3Z'), gold, 0, 1, 7, 1.2); L(SP('M0,3 L0,9'), '#5a3a20', 2.6); V(E(0, 10, 2.2, 2.2), gold, 0, 10, 2, .8); g.restore();
  if (cut > .3) { g.save(); g.globalAlpha = cut * .55; L(SP(`M${h[0] - 10},${h[1] - 34} Q${h[0] + 34},${h[1] - 26} ${h[0] + 30},${h[1] + 16}`), '#f4f8ff', 4); g.restore(); }
  V(E(h[0], h[1], 3, 3), '#f4f2ec', h[0], h[1], 3, 1.2); V(E(9, -78, 5, 4.4), gold, 9, -78, 5, 1.2);
  g.restore();
}

function cacciatoreD(o) {                                       // il Cacciatore: grosso e barbuto, cappello tirolese con la piuma, giaccone verde, pelle di lupo sulle spalle con la testa, cinturone con il corno da caccia, ascia da boscaiolo
  const coat = '#4e6e34', sk = '#e8b890', brd = '#7a4a2a', hat = '#4a5a2a', wolf = '#8a8a96', boot = '#3a2a1a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, cut = u < 0 ? -u : 0;
  const b = bobOf(o, 2.6);
  const bootF = (f, col) => V(SP(`M${f[0] - 5},${f[1] - 9} L${f[0] + 4},${f[1] - 9} L${f[0] + 4},${f[1] - 3} Q${f[0] + 12},${f[1] - 3} ${f[0] + 12},${f[1] + 1} L${f[0] - 5},${f[1] + 1}Z`), col, f[0] + 2, f[1] - 4, 9, 1.6);
  g.save(); g.translate(0, b);
  bootF(legB(-5, -44, 21, 20, 6, 4.8, 4, o, Math.PI, '#4a3a2a', .55), dk(boot, .2));
  const tl = Math.sin(o.t * 2) * 2; V(SP(`M-12,-82 Q-26,-70 ${-24 + tl},-44 Q-16,-48 -10,-50Z`), wolf, -18, -62, 18, 1.6); for (let i = 0; i < 4; i++) L(SP(`M${-20 + i * 2},-70 l-2,6`), dk(wolf, .3), .9);
  const hb = limb(-11, -78, 1.75 + (w ? Math.sin(o.ph) * .4 : 0), 14, -.3, 13, 5, 4.2, 3.6, dk(coat, .25)); V(E(hb[0], hb[1], 3.6, 3.4), dk(sk, .1), hb[0], hb[1], 3.6, 1.2);
  const tor = SP('M-14,-82 Q0,-88 14,-82 Q17,-62 13,-38 L-13,-38 Q-16,-62 -14,-82Z'); V(tor, coat, 0, -62, 24);
  g.save(); g.clip(tor); L(SP('M-14,-84 L14,-46'), '#5a3a20', 5); for (const y of [-76, -68, -60]) V(E(-14 + (y + 84) * .74, y, 1.8, 1.8), '#c8c8d0', 0, y, 2, .6); L(SP('M2,-80 L2,-40'), dk(coat, .3), 1.2); g.restore();
  F(SP('M-14,-48 L14,-48 L14,-43 L-14,-43Z'), '#3a2414'); V(SP('M-5,-49 L1,-49 L1,-42 L-5,-42Z'), '#c8a050', -2, -45, 3, .8);
  g.save(); g.translate(-10, -42); g.rotate(.3); V(SP('M0,0 Q6,4 12,2 Q14,-2 16,-6 L18,-2 Q16,6 6,8 Q-2,6 0,0Z'), '#e8dcc0', 8, 3, 9, 1.2); F(E(16.6, -4, 1.4, 2), '#3a2a1a'); g.restore();
  bootF(legB(5, -44, 21, 20, 6.4, 5, 4.2, o, 0, '#5a4a36', .55), boot);
  g.save(); g.translate(-12, -84); g.rotate(-.2 + Math.sin(o.t * 2) * .03); V(SP('M-8,-2 Q-8,-10 0,-11 Q8,-10 10,-2 Q12,4 4,6 Q-6,6 -8,-2Z'), wolf, 0, -2, 10, 1.6); V(PL([-6, -8, -5, -16, -1, -10]), wolf, -4, -11, 4, 1); V(PL([2, -10, 5, -17, 7, -9]), wolf, 4, -12, 4, 1); V(SP('M6,-2 Q14,-1 16,3 Q12,6 6,4Z'), lt(wolf, .1), 11, 2, 5, 1.2); F(E(15.4, 2, 1.4, 1), INK); L(SP('M0,-4 Q2,-2 4,-4'), INK, 1.2); g.restore();
  g.save(); g.translate(3, -96); g.rotate(m === 3 ? -.1 : m === 4 ? -.22 : Math.sin(o.t * 1.6) * .03);
  const face = SP('M-8,-6 Q-8,-14 1,-14 Q10,-14 10,-6 Q11,2 8,6 L-6,6 Q-8,2 -8,-6Z'); V(face, sk, 1, -4, 12);
  const bd = SP('M-8,-2 Q-4,2 2,2 Q8,2 11,-2 Q13,8 8,14 Q2,18 -3,16 Q-9,12 -8,-2Z'); V(bd, brd, 1, 7, 12, 1.6); for (let i = 0; i < 4; i++) L(SP(`M${-4 + i * 3.4},4 l1,9`), dk(brd, .3), .9);
  eyesX(o, sk, [[.4, -4, 2.4, 1], [6.8, -4.2, 2, -1]], 'lidded', '#6a4a2a'); browsX(o, [[.4, -8, 6, 1], [6.8, -8.2, 5, -1]], brd, 2, 'bushy');
  V(E(8, -1, 3.2, 2.8), dk(sk, .05), 8, -1, 3, 1.2); F(E(7, -2, 1, .8), 'rgba(255,255,255,.4)'); mouthX(o, 4, 4.4, 6, 'smirk');
  V(SP('M-10,-10 Q-8,-22 2,-22 Q10,-22 12,-10 Z'), hat, 1, -15, 12, 1.6); V(SP('M-14,-10 Q1,-14 16,-10 Q1,-6 -14,-10Z'), dk(hat, .1), 1, -10, 14, 1.4); F(SP('M-9,-12 L11,-12 L11,-10 L-9,-10Z'), '#8a3a2a');
  V(SP(`M-8,-12 Q-16,-22 ${-20 + Math.sin(o.t * 3) * 2},-30 Q-14,-20 -6,-12Z`), '#4a3a2a', -12, -20, 8, 1.1);
  g.restore();
  const hp = up ? [0, -108] : cut ? [24, -60] : [16, -54], rr = up ? -.7 : cut ? 1.4 : .5 + Math.sin(o.t * 1.4) * .03;
  armTo(11, -78, hp[0], hp[1], 14, 13, 5.2, 4.4, 3.8, coat, up ? -1 : 1);
  g.save(); g.translate(hp[0], hp[1]); g.rotate(rr); L(SP('M0,10 L0,-34'), '#3a2414', 4.4); L(SP('M0,10 L0,-34'), '#9a6a3a', 2.4);
  const ab = SP('M0,-34 Q10,-40 16,-36 Q18,-26 14,-18 Q8,-20 0,-24Z'); V(ab, '#b8c0c8', 9, -28, 10, 1.6); g.save(); g.clip(ab); F(SP('M12,-40 Q18,-28 12,-16 L20,-16 L20,-40Z'), '#eef2f4'); g.restore(); g.restore();
  if (cut > .3) { g.save(); g.globalAlpha = cut * .5; L(SP(`M${hp[0] - 20},${hp[1] - 40} Q${hp[0] + 30},${hp[1] - 40} ${hp[0] + 34},${hp[1]}`), '#f4f8ff', 4); g.restore(); }
  V(E(hp[0], hp[1], 3.8, 3.6), sk, hp[0], hp[1], 3.8, 1.2);
  g.restore();
}

function spiritistaD(o) {                                       // il Cacciatore di spiriti: magro e allampanato, cappotto lungo fino agli stivali, cappello a tesa larga con gli occhialoni d'ottone, baffi a manubrio, lanterna con la fiamma azzurra, sacchetto di sale che lancia
  const coat = '#4a3a5e', hat = '#2a2232', sk = '#f0d0b8', brass = '#c89a3a', fl = '#7ae0ff', u = o.u, m = o.mood, w = o.walking ? 1 : 0, cast = m === 2 || m === 3, throwS = u < 0 ? -u : 0;
  const b = bobOf(o, 2.2), ct = Math.sin(o.t * 3 + o.ph) * 3 + (w ? 3 : 0);
  g.save(); g.translate(0, b);
  const bootF = f => V(SP(`M${f[0] - 3},${f[1] - 8} L${f[0] + 3},${f[1] - 8} L${f[0] + 3},${f[1] - 2} Q${f[0] + 10},${f[1] - 2} ${f[0] + 10},${f[1] + 1} L${f[0] - 3},${f[1] + 1}Z`), '#2a1a14', f[0] + 2, f[1] - 3, 7, 1.4);
  bootF(legB(-3, -44, 22, 22, 3.4, 2.8, 2.4, o, Math.PI, '#3a3040', .6));
  const cp = SP(`M-9,-82 Q0,-86 9,-82 Q11,-60 10,-44 L${13 + ct * .4},-14 L${-13 + ct},-12 L-10,-44 Q-11,-60 -9,-82Z`); V(cp, coat, 0, -50, 34);
  g.save(); g.clip(cp); L(SP('M2,-82 L1,-14'), dk(coat, .35), 1.2); for (const y of [-74, -66, -58]) V(E(4, y, 1.4, 1.4), brass, 4, y, 1.4, .6); F(SP('M-12,-50 L12,-50 L12,-46 L-12,-46Z'), '#2a1a14'); g.restore();
  V(SP('M-9,-82 L-3,-78 L-6,-70Z M9,-82 L3,-78 L6,-70Z'), dk(coat, .2), 0, -78, 6, 1.2);
  const la = limb(-7, -80, (cast ? -.6 : .55) + Math.sin(o.t * 1.6) * .05, 12, cast ? -.1 : .25, 11, 3.2, 2.6, 2.2, dk(coat, .25));
  g.save(); g.translate(la[0], la[1]); L(SP('M0,0 L0,5'), '#3a2a1a', 1.4); const lp = SP('M-5,5 L5,5 L4,18 L-4,18Z'); glowB(0, 12, cast ? 26 : 16, 'rgba(120,220,255,.55)'); F(lp, 'rgba(200,240,255,.35)');
  const fh = 5 + Math.sin(o.t * 10) * 1.2 + (cast ? 2 : 0); F(SP(`M-2.4,16 Q0,${16 - fh * 2} 2.4,16Z`), fl, '#bff4ff'); L(lp, brass, 1.6); L(SP('M-4,10 L4,10'), brass, 1); V(SP('M-6,3 L6,3 L5,6 L-5,6Z'), brass, 0, 4, 6, 1); V(SP('M-5,18 L5,18 L6,21 L-6,21Z'), brass, 0, 19, 6, 1); g.restore();
  V(E(la[0], la[1], 2.4, 2.4), '#2a2a2a', la[0], la[1], 2.4, 1);
  bootF(legB(3, -44, 22, 22, 3.6, 3, 2.6, o, 0, '#4a4050', .6));
  g.save(); g.translate(2, -94); g.rotate(m === 3 ? -.08 : m === 4 ? -.22 : Math.sin(o.t * 1.7) * .03);
  const face = SP('M-5,-7 Q-5,-13 1,-13 Q8,-13 8,-6 Q8,4 5,9 Q2,12 -1,10 Q-5,6 -5,-7Z'); V(face, sk, 1, -2, 12);
  F(E(-1, 3, 2, 3), 'rgba(140,100,120,.2)');
  eyesX(o, sk, [[.6, -3, 2.4, 1], [6.2, -3.2, 2, -1]], 'wide', '#4a6a8a'); browsX(o, [[.6, -7.4, 5, 1], [6.2, -7.4, 4, -1]], '#3a2a1a', 1.6, 'thick');
  V(SP('M5.6,-2 Q9,2 7,4 Q5.4,4 5,2Z'), dk(sk, .06), 7, 2, 3, 1);
  mouthX(o, 4, 7.4, 4.4, cast || throwS ? 'oh' : 'frown');
  L(SP('M-2,5.4 Q2,4 4,5 Q6,4 10,5.4 M-2,5.4 q-3,0 -3,-3 M10,5.4 q3,0 3,-3'), '#3a2a1a', 1.8);
  V(SP('M-6,-10 Q-5,-20 2,-20 Q9,-20 10,-10Z'), hat, 2, -15, 10, 1.6); V(SP('M-14,-9 Q2,-13 18,-9 Q2,-5 -14,-9Z'), dk(hat, .1), 2, -9, 16, 1.4); F(SP('M-5,-13 L10,-13 L10,-10.6 L-5,-10.6Z'), '#6a3a2a');
  for (const x of [-1, 6]) { V(E(x, -15, 2.8, 2.6), brass, x, -15, 3, 1); F(E(x, -15, 1.8, 1.6), 'rgba(160,220,240,.8)'); }
  g.restore();
  const hp = throwS ? [22 + throwS * 4, -78] : u > 0 ? [-2, -70] : [2, -54];
  armTo(7, -80, hp[0], hp[1], 12, 11, 3.2, 2.6, 2.2, coat, throwS ? 1 : -1);
  if (!throwS) { V(SP(`M${hp[0] - 4},${hp[1]} Q${hp[0] - 5},${hp[1] + 8} ${hp[0]},${hp[1] + 9} Q${hp[0] + 5},${hp[1] + 8} ${hp[0] + 4},${hp[1]}Z`), '#d8c8a8', hp[0], hp[1] + 4, 5, 1.2); L(SP(`M${hp[0] - 3},${hp[1] + 1} L${hp[0] + 3},${hp[1] + 1}`), '#8a5a2a', 1.2); }
  else for (let i = 0; i < 10; i++) { const a = -.5 + (i % 5) * .22, r = 6 + throwS * 26 + (i * 7 % 9); F(E(hp[0] + Math.cos(a) * r, hp[1] + Math.sin(a) * r, 1.2, 1.2), '#ffffff', '#bfe8ff'); }
  V(E(hp[0], hp[1], 2.4, 2.4), '#2a2a2a', hp[0], hp[1], 2.4, 1);
  g.restore();
}

function porcellinoD(o) {                                       // il Porcellino muratore: il terzo porcellino, quello furbo: salopette di jeans, caschetto giallo da cantiere, matita dietro l'orecchio, scudo di mattoni e cazzuola
  const pk = '#f4a6b4', pd = dk(pk, .2), jeans = '#3a6ac8', helm = '#f2c42a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, bash = u < 0 ? -u : 0, up = u > 0 ? u : 0;
  const b = bobOf(o, 2.4);
  g.save(); g.translate(0, b);
  L(SP(`M-16,-34 q-6,-2 -5,3 q1,4 -4,3`), pd, 2.2);
  const trot = f => { V(SP(`M${f[0] - 4},${f[1] - 5} L${f[0] + 5},${f[1] - 5} L${f[0] + 5},${f[1] + 1} L${f[0] - 4},${f[1] + 1}Z`), '#5a2a2a', f[0], f[1] - 2, 5, 1.2); L(SP(`M${f[0] + .6},${f[1] - 5} L${f[0] + .6},${f[1] + 1}`), '#2a1010', 1); };
  trot(legB(-6, -22, 11, 10, 4.6, 4, 3.6, o, Math.PI, dk(jeans, .2), .6));
  const hb = limb(-12, -50, (up ? -.6 : 1.7) + (w ? Math.sin(o.ph) * .4 : 0), 10, up ? -.6 : -.3, 9, 4, 3.4, 3, pd);
  g.save(); g.translate(hb[0], hb[1]); g.rotate(up ? -1.6 : -.6); L(SP('M0,0 L0,-8'), '#8a5a2a', 2.6); V(SP('M-4,-8 L4,-8 L0,-18Z'), '#c8ccd4', 0, -11, 5, 1); g.restore(); V(E(hb[0], hb[1], 3.4, 3), pd, hb[0], hb[1], 3, 1.2);
  const body = SP('M-17,-30 Q-20,-52 -6,-58 Q8,-60 15,-50 Q20,-36 14,-22 Q0,-16 -14,-20 Q-18,-24 -17,-30Z'); V(body, pk, -1, -40, 22);
  const ov = SP('M-17,-36 Q0,-32 16,-36 Q18,-26 14,-21 Q0,-16 -14,-20 Q-18,-26 -17,-36Z'); V(ov, jeans, 0, -28, 18, 1.6); V(SP('M-6,-36 L8,-36 L8,-48 L-6,-48Z'), jeans, 1, -42, 8, 1.4); L(SP('M-6,-48 L-10,-56 M8,-48 L10,-56'), jeans, 3); for (const x of [-5, 7]) V(E(x, -46, 1.4, 1.4), '#d8c050', x, -46, 1.4, .6); L(SP('M-2,-44 L4,-44 L4,-40 L-2,-40Z'), dk(jeans, .3), .9);
  trot(legB(6, -22, 11, 10, 5, 4.2, 3.8, o, 0, jeans, .6));
  g.save(); g.translate(6, -66); g.rotate(m === 3 ? -.1 : m === 4 ? -.24 : Math.sin(o.t * 2.2) * .04);
  V(SP('M-10,-6 Q-18,-12 -16,0 Q-12,0 -9,-1Z'), pd, -12, -4, 6, 1.4); V(SP('M8,-8 Q16,-16 18,-6 Q14,-2 9,-3Z'), pd, 13, -6, 6, 1.4);
  const hd = E(0, 0, 12, 11); V(hd, pk, 0, 0, 12);
  V(E(11, 4, 5, 4.4), lt(pk, .06), 11, 4, 5, 1.4); F(E(10, 4, 1.1, 1.6), '#8a3a4a'); F(E(13, 4, 1.1, 1.6), '#8a3a4a');
  F(E(-3, 4, 2.6, 1.8), 'rgba(240,90,110,.4)');
  eyesX(o, pk, [[-2, -.2, 2.4, 1], [4.6, -.8, 2, -1]], 'round', '#3a6ac8'); browsX(o, [[-2, -3.6, 4.4, 1], [4.6, -4, 3.6, -1]], dk(pk, .45), 1.4, 'arch');
  mouthX(o, 4.6, 8.4, 5.4, 'grin');
  V(SP('M-12,-7 Q-12,-20 0,-20 Q12,-20 13,-7 Z'), helm, 0, -13, 13, 1.6); V(SP('M-14,-7 L16,-7 Q17,-4 14,-4 L-14,-4Z'), dk(helm, .1), 1, -5, 15, 1.2); L(SP('M0,-20 L0,-8'), dk(helm, .25), 2);
  g.save(); g.translate(-11, -2); g.rotate(-.6); V(SP('M-1,-6 L1,-6 L1,4 L0,6 L-1,4Z'), '#f2c42a', 0, 0, 3, .8); F(E(0, -6, 1, .6), '#e86a8a'); g.restore();
  g.restore();
  const sx = 22 + bash * 14, sy = -34;
  armTo(10, -50, sx - 2, sy, 9, 9, 4, 3.4, 3, pk, 1);
  g.save(); g.translate(sx, sy); g.rotate(bash * .1 + Math.sin(o.t * 2) * .02);
  const sh = SP('M-6,-16 L6,-16 L6,16 L-6,16Z'); V(sh, '#c45a3a', 0, 0, 14, 1.8);
  g.save(); g.clip(sh); for (let r = 0; r < 6; r++) { const y = -16 + r * 5.4; L(SP(`M-7,${y} L7,${y}`), '#e8dcc8', 1.2); for (let x = -6 + (r % 2) * 3; x < 7; x += 6) L(SP(`M${x},${y} L${x},${y + 5.4}`), '#e8dcc8', 1.2); } g.restore();
  g.restore();
  g.restore();
}

function fataD(o) {                                             // la Fata Turchina: piccola, vola con quattro ali da libellula trasparenti, capelli turchini raccolti con i brillantini, vestito a petali, bacchetta con la stella, scia di brillantini che cura
  const dr = '#7ad8e8', dr2 = '#4ab8d0', hair = '#2ab0c8', sk = '#f8e0cc', u = o.u, m = o.mood, w = o.walking ? 1 : 0, cast = m === 2 || m === 3;
  const hov = -16 + Math.sin(o.t * 2.5) * 4, fl = Math.sin(o.t * 22) * .35;
  for (let i = 0; i < 6; i++) { const k = (o.t * .8 + i / 6) % 1; g.save(); g.globalAlpha = 1 - k; F(SP(`M${-6 - k * 18 + Math.sin(i * 2) * 4},${hov - 20 + k * 22} l1.4,-3 l1.4,3 l-1.4,3Z`), i % 2 ? '#fff6a0' : '#bff4ff', '#8ae8ff'); g.restore(); }
  g.save(); g.translate(0, hov); g.rotate((w ? .12 : .04) + (cast ? -.05 : 0));
  const wing = (a, l, wd, al) => { g.save(); g.translate(-4, -52); g.rotate(a); const p = E(-l * .5, 0, l * .5, wd); g.save(); g.globalAlpha = al; F(p, 'rgba(210,250,255,.55)'); g.restore(); L(p, 'rgba(120,200,230,.9)', 1); L(SP(`M0,0 L${-l * .9},0 M${-l * .4},0 l-4,-3 M${-l * .6},0 l-4,3`), 'rgba(120,200,230,.6)', .7); g.restore(); };
  wing(-2.5 + fl, 26, 6, .8); wing(-3.4 - fl, 22, 5, .8); wing(-1.9 - fl, 24, 5.4, .7); wing(-2.9 + fl, 20, 4.6, .7);
  for (const [x, off] of [[-3, 0], [3, 1]]) { const a = .2 + Math.sin(o.t * 2 + off) * .15; const f = [x + Math.sin(a) * 14, -28 + Math.cos(a) * 14]; taper(x, -30, f[0], f[1], 2.4, 1.6, off ? sk : dk(sk, .08)); V(E(f[0] + 1.4, f[1], 2.4, 1.2), dr2, f[0], f[1], 2, .8); }
  const sk2 = SP('M-6,-46 Q-14,-38 -14,-28 Q-10,-32 -7,-26 Q-4,-32 0,-25 Q4,-32 7,-26 Q10,-32 14,-28 Q14,-38 6,-46Z'); V(sk2, dr, 0, -36, 16, 1.6);
  g.save(); g.clip(sk2); for (const x of [-7, 0, 7]) L(SP(`M${x * .5},-46 Q${x},-36 ${x},-26`), dr2, 1); g.restore();
  V(SP('M-5,-58 Q0,-60 5,-58 L6,-46 L-6,-46Z'), dr2, 0, -52, 8, 1.4);
  limb(-4, -56, 2.0 + Math.sin(o.t * 2) * .1, 7, -.6, 7, 2, 1.6, 1.4, dk(sk, .08));
  g.save(); g.translate(1, -68); g.rotate(m === 4 ? -.24 : Math.sin(o.t * 2.4) * .05);
  V(E(-4, -10, 6, 5.4), hair, -4, -10, 6, 1.4); for (const [x, y] of [[-6, -13], [-2, -12], [-5, -8]]) F(E(x, y, .8, .8), '#fff6a0', '#fff');
  const face = SP('M-7,-3 Q-7,-11 1,-11 Q9,-11 9,-3 Q9,5 4,8 Q1,9 -2,8 Q-7,5 -7,-3Z'); V(face, sk, 1, -1, 10);
  V(SP('M-9,4 Q-11,-10 0,-12 Q10,-13 10,-4 Q6,-9 1,-7 Q-2,-9 -4,-5 Q-6,-2 -5,4Z'), hair, 0, -6, 10, 1.4);
  F(E(-2.4, 3, 2, 1.3), 'rgba(250,120,150,.45)'); F(E(7, 2.8, 1.4, 1), 'rgba(250,120,150,.45)');
  eyesX(o, sk, [[0, -1.4, 2.8, 1], [6, -1.6, 2.3, -1]], 'lashes', '#2ab0c8'); browsX(o, [[0, -5.4, 4, 1], [6, -5.4, 3.2, -1]], dk(hair, .3), 1, 'arch');
  mouthX(o, 3.4, 4.6, 4, 'smile', { lips: '#e8608a' });
  V(PL([-3, -12, -1.4, -16, 0, -12.6, 2, -17, 3.6, -12.6, 5, -15.4, 5.6, -11.6]), '#f4f4ff', 1, -13, 4, .8);
  g.restore();
  const ra = cast ? -1.1 - (m === 3 ? .3 : 0) : .4 - u * .8;
  const h = limb(4, -56, ra, 7, cast ? -.2 : -.8, 7, 2, 1.6, 1.4, sk);
  g.save(); g.translate(h[0], h[1]); g.rotate(cast ? .6 : 0); L(SP('M0,2 L0,-14'), '#e8e8f8', 1.6);
  const st = r => SP(`M0,${-18 - r} L${r * .3},${-18 - r * .3} L${r},-18 L${r * .3},${-18 + r * .3} L0,${-18 + r} L${-r * .3},${-18 + r * .3} L${-r},-18 L${-r * .3},${-18 - r * .3}Z`);
  if (cast) glowB(0, -18, 16, 'rgba(150,255,210,.6)'); F(st(cast ? 6 : 4.4), '#fff6a0', '#ffe060'); g.restore();
  V(E(h[0], h[1], 1.8, 1.8), sk, h[0], h[1], 2, .9);
  if (cast) for (let i = 0; i < 6; i++) { const k = (o.t * 1.4 + i / 6) % 1, a = i * 1.05 + o.t; F(E(h[0] + Math.cos(a) * (6 + k * 16), h[1] - 18 + Math.sin(a) * (6 + k * 16), 1.2, 1.2), `rgba(160,255,200,${1 - k})`, '#8affc8'); }
  g.restore();
}

function reD(o) {                                               // il Re: grande e grosso, corona alta con le gemme, barba bianca lunghissima a due punte, armatura d'argento col sole d'oro sul pancione, mantello rosso d'ermellino, mani sul pomo dello spadone
  const arm = '#c9ccd6', gold = '#f2c14e', cape = '#b8202a', sk = '#f0c8a0', brd = '#f4f2ec', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, cut = u < 0 ? -u : 0;
  const b = bobOf(o, 3);
  const bootF = (f, col) => V(SP(`M${f[0] - 6},${f[1] - 8} L${f[0] + 5},${f[1] - 8} Q${f[0] + 14},${f[1] - 5} ${f[0] + 14},${f[1] + 1} L${f[0] - 6},${f[1] + 1}Z`), col, f[0] + 3, f[1] - 4, 10, 1.6);
  g.save(); g.translate(0, b);
  const cw = Math.sin(o.t * 2.4) * 3 + (w ? 4 : 0);
  const cp = SP(`M-14,-118 Q-30,-90 ${-36 - cw},-30 Q${-36 - cw},-6 ${-30 - cw},0 L-4,0 Q-14,-60 4,-116Z`); V(cp, cape, -18, -60, 50); g.save(); g.clip(cp); F(SP(`M${-40 - cw},-12 L0,-12 L0,4 L${-40 - cw},4Z`), '#f4f2ec'); for (let x = -36; x < 0; x += 7) F(E(x - cw * .5, -6, 1.2, 2), INK); g.restore();
  bootF(legB(-8, -60, 28, 27, 8, 6.4, 5.4, o, Math.PI, dk(arm, .3), .45), dk(arm, .4));
  const pv = up ? [4, -150 - up * 6] : cut ? [30 + cut * 10, -70] : [16, -66], rr = up ? Math.PI - .6 : cut ? -1.5 : .02;
  armTo(-18, -112, pv[0] - 2, pv[1] + 1, 22, 21, 7, 6, 5, dk(arm, .25), up ? -1 : 1); V(E(pv[0] - 2, pv[1] + 1, 5, 4.6), dk(arm, .2), pv[0], pv[1], 5, 1.4);
  const tor = SP('M-24,-118 Q0,-128 24,-118 Q34,-90 26,-62 Q0,-52 -26,-62 Q-34,-90 -24,-118Z'); V(tor, arm, 0, -90, 34);
  g.save(); g.clip(tor); L(SP('M-26,-64 Q0,-56 26,-64'), gold, 3); L(SP('M0,-122 L0,-60'), dk(arm, .3), 1.4);
  g.save(); g.translate(2, -84); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; L(SP(`M${Math.cos(a) * 6},${Math.sin(a) * 6} L${Math.cos(a) * 10},${Math.sin(a) * 10}`), gold, 1.8); } V(E(0, 0, 6, 6), gold, 0, 0, 6, 1.2); g.restore(); g.restore();
  V(SP('M-26,-64 L26,-64 L30,-46 L-30,-46Z'), dk(arm, .1), 0, -55, 24, 1.8); F(SP('M-26,-66 L26,-66 L26,-62 L-26,-62Z'), '#5a3a20');
  bootF(legB(8, -60, 28, 27, 8.4, 6.8, 5.8, o, 0, arm, .45), dk(arm, .3));
  g.save(); g.translate(6, -132); g.rotate(m === 3 ? -.08 : m === 4 ? -.2 : Math.sin(o.t * 1.4) * .03);
  const face = SP('M-11,-6 Q-11,-17 1,-17 Q13,-17 13,-6 Q14,4 10,8 L-8,8 Q-12,4 -11,-6Z'); V(face, sk, 1, -4, 15);
  const bw = Math.sin(o.t * 2) * 1.6 + (w ? Math.sin(o.ph) * 2 : 0);
  const bd = SP(`M-11,-2 Q-6,4 2,3 Q10,4 14,-2 Q16,14 12,28 Q${10 + bw},40 ${8 + bw},46 Q${5 + bw},36 2,30 Q${-1 + bw},38 ${-4 + bw},46 Q-8,34 -10,24 Q-14,10 -11,-2Z`); V(bd, brd, 1, 18, 22, 1.6);
  g.save(); g.clip(bd); for (let i = 0; i < 6; i++) L(SP(`M${-8 + i * 4},4 Q${-8 + i * 4 + bw * .4},24 ${-6 + i * 3.4 + bw},44`), '#c8ccd8', .9); g.restore();
  V(SP('M-4,2 Q2,-1 4,2 Q8,-1 13,2 Q14,6 9,5 Q6,4 4,5 Q0,7 -3,6 Q-6,5 -4,2Z'), brd, 4, 3, 8, 1.2);
  F(E(-5, -1, 3, 2), 'rgba(230,90,90,.4)'); V(E(9, -3, 3.4, 3), '#e89a8a', 9, -3, 3, 1.2);
  eyesX(o, sk, [[0, -7, 2.6, 1], [8, -7.4, 2.2, -1]], 'round', '#3a6ab8'); browsX(o, [[0, -11.4, 7, 1], [8, -11.8, 6, -1]], brd, 2.6, 'bushy');
  if (m === 3) mouthX(o, 5, 7, 6, 'frown');
  const cr = SP('M-12,-14 L-14,-30 L-7,-22 L-2,-34 L3,-22 L9,-32 L12,-22 L16,-30 L14,-14Z'); V(cr, gold, 1, -22, 14, 1.6); F(SP('M-12,-16 L14,-16 L14,-13 L-12,-13Z'), cape);
  for (const [x, y, c] of [[-2, -20, '#d02a4a'], [7, -20, '#2a8ad8'], [-9, -19, '#3ab86a']]) V(E(x, y, 1.8, 2), c, x, y, 2, .6); for (const [x, y] of [[-14, -30], [-2, -34], [9, -32], [16, -30]]) F(E(x, y, 1.4, 1.4), '#fff4c0');
  g.restore();
  g.save(); g.translate(pv[0], pv[1]); g.rotate(rr);
  L(SP('M0,-14 L0,0'), '#5a3a20', 4); V(E(0, -16, 3.4, 3.4), gold, 0, -16, 3.4, 1); V(SP('M-12,0 L12,0 L12,4 L-12,4Z'), gold, 0, 2, 12, 1.4);
  V(SP('M-3.6,4 L-3.2,52 L0,60 L3.2,52 L3.6,4Z'), '#eef3fb', 0, 30, 30, 1.8); L(SP('M0,8 L0,52'), 'rgba(120,140,180,.6)', 1.2); g.restore();
  if (cut > .3) { g.save(); g.globalAlpha = cut * .55; L(SP(`M${pv[0] - 20},${pv[1] - 56} Q${pv[0] + 50},${pv[1] - 40} ${pv[0] + 50},${pv[1] + 30}`), '#f4f8ff', 6); g.restore(); for (let i = 0; i < 6; i++) { const a = Math.PI + i * .5; F(E(60 + Math.cos(a) * 20, -6 + Math.sin(a) * 6, 3, 2), 'rgba(200,170,120,.7)'); } }
  armTo(16, -112, pv[0] + 2, pv[1] - 1, 22, 21, 7.4, 6.2, 5.2, arm, up ? -1 : 1); V(E(pv[0] + 2, pv[1] - 1, 5.4, 5), arm, pv[0], pv[1], 5, 1.4);
  V(E(17, -112, 11, 9), arm, 17, -112, 11, 1.8); L(SP('M8,-116 Q17,-122 27,-116'), gold, 1.6);
  g.restore();
}
Object.assign(DRAW, { soldatino: soldatinoD, arciere: arciereD, principe: principeD, cacciatore: cacciatoreD, spiritista: spiritistaD, porcellino: porcellinoD, fata: fataD, re: reD });
// ---------- gruppo 12: i buoni (2) ----------
function bimboD(o, girl = 0) {                                  // Hansel o Gretel (e i Bimbi Sperduti): bambini svegli, lui coi calzoni di cuoio, le bretelle e le lentiggini, lei col vestitino rosso, il grembiule e le trecce bionde; lui ha i sassolini bianchi, lei il lecca-lecca
  const sk = '#f6d2b0', hair = girl ? '#f2c84a' : '#8a5a2a', top = girl ? '#c8302a' : '#f4f2ec', bot = girl ? '#f8f4ea' : '#6a7a3a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, thr = u < 0 ? -u : 0, up = u > 0 ? u : 0;
  const b = w ? -Math.abs(Math.sin(o.ph)) * 4 : Math.sin(o.t * 4) * .6;
  const shoe = (f, col) => V(E(f[0] + 2, f[1] - 1.4, 3.6, 2.2), col, f[0] + 2, f[1] - 1.4, 3, 1.2);
  g.save(); g.translate(0, b);
  shoe(legB(-2, -20, 10, 9, 2.6, 2.2, 2, o, Math.PI, girl ? '#f4f2ec' : dk(sk, .1), .8), '#4a2a1a');
  const hb = limb(-5, -30, 1.9 + (w ? Math.sin(o.ph) * .6 : 0), 6, -.3, 6, 2.2, 1.9, 1.7, girl ? dk(top, .2) : dk(top, .12)); V(E(hb[0], hb[1], 1.9, 1.9), dk(sk, .08), hb[0], hb[1], 2, .9);
  if (girl) { const dr = SP(`M-5,-32 Q0,-34 5,-32 L${8 + (w ? Math.sin(o.ph) : 0)},-14 L${-8 + (w ? Math.sin(o.ph) : 0)},-14Z`); V(dr, top, 0, -24, 10, 1.6); V(SP('M-3,-26 L4,-26 L6,-15 L-5,-15Z'), bot, 0, -20, 6, 1); L(SP('M-4,-29 L4,-29'), '#2a6a3a', 2); }
  else { V(SP('M-5,-32 Q0,-34 5,-32 L5,-20 L-5,-20Z'), top, 0, -26, 8, 1.6); V(SP('M-5,-21 L5,-21 L6,-14 L1,-14 L0,-17 L-1,-14 L-6,-14Z'), bot, 0, -18, 7, 1.4); L(SP('M-3,-32 L-3,-21 M3,-32 L3,-21 M-3,-27 L3,-27'), dk(bot, .3), 1.4); }
  shoe(legB(2, -20, 10, 9, 2.8, 2.4, 2.1, o, 0, girl ? '#fafaf6' : sk, .8), '#5a3020');
  g.save(); g.translate(2, -38); g.rotate(m === 3 ? -.12 : m === 4 ? -.26 : Math.sin(o.t * 3 + girl) * .05);
  if (girl) for (const s of [-1, 1]) { const bw = Math.sin(o.t * 4 + s) * 1.4 + (w ? Math.sin(o.ph) * 2 : 0); V(SP(`M${s * 6 - 2},2 Q${s * 9 - 2 + bw},8 ${s * 8 - 2 + bw},14 Q${s * 6 - 2 + bw},14 ${s * 5 - 2},4Z`), hair, s * 7, 8, 5, 1.2); V(E(s * 8 - 2 + bw, 14, 2, 1.4), '#c8302a', s * 8, 14, 2, .7); }
  const face = E(1, 0, 9.4, 9); V(face, sk, 1, 0, 10);
  eyesX(o, sk, [[-1, -.4, 2.8, 1], [6, -.6, 2.4, -1]], 'round', girl ? '#3a8ad8' : '#5a8a3a'); browsX(o, [[-1, -4.6, 4.4, 1], [6, -4.8, 3.6, -1]], dk(hair, .3), 1.3, 'arch');
  F(E(-3, 4, 2, 1.3), 'rgba(240,110,110,.4)'); if (!girl) for (const [x, y] of [[-3, 2.6], [-1.6, 3.4], [6.4, 2.6]]) F(E(x, y, .5, .5), '#b8703a');
  F(E(8.4, 2, 1.4, 1.2), dk(sk, .1)); mouthX(o, 4, 5, 4.6, girl ? 'smile' : 'grin');
  if (girl) V(SP('M-9,2 Q-11,-10 0,-11 Q10,-11 10,-3 Q4,-8 -2,-7 Q-6,-4 -7,3Z'), hair, 0, -6, 10, 1.4);
  else { V(SP('M-9,2 Q-11,-10 1,-11 Q11,-11 10,-3 L8,-6 L6,-3 L4,-7 L1,-4 L-1,-7 Q-6,-4 -7,3Z'), hair, 0, -6, 10, 1.4); V(PL([0, -10, 2, -15, 4, -10]), hair, 2, -12, 3, 1); }
  g.restore();
  const hp = thr ? [12 + thr * 4, -36] : up ? [-4, -38] : [10, -19];
  armTo(4, -30, hp[0], hp[1], 6, 6, 2.2, 1.9, 1.7, top, up ? -1 : 1);
  if (girl) { g.save(); g.translate(hp[0], hp[1]); g.rotate(thr ? 1 : up ? -.8 : .1); L(SP('M0,0 L0,-12'), '#f4f2ec', 1.4); V(E(0, -16, 5, 5), '#f27aa8', 0, -16, 5, 1.2); L(SP('M0,-16 m-3,0 a3,3 0 1 1 3,3 a2,2 0 1 1 -2,-2'), '#fff', 1.2); g.restore(); }
  else if (!thr) { V(SP(`M${hp[0] - 3},${hp[1]} Q${hp[0] - 4},${hp[1] + 6} ${hp[0]},${hp[1] + 7} Q${hp[0] + 4},${hp[1] + 6} ${hp[0] + 3},${hp[1]}Z`), '#c8a878', hp[0], hp[1] + 3, 4, 1); }
  if (thr && !girl) for (let i = 0; i < 3; i++) V(E(hp[0] + 6 + i * 7 * thr, hp[1] - 2 - i * 2, 1.8, 1.6), '#f4f4f4', hp[0] + 6, hp[1], 2, .7);
  V(E(hp[0], hp[1], 1.9, 1.9), sk, hp[0], hp[1], 2, .9);
  g.restore();
}
function hanselgretelD(o) {                                     // Hansel e Gretel: fratellino e sorellina mano nella mano che tirano sassolini e caramelle
  g.save(); g.translate(-12, 0); bimboD(Object.assign({}, o, { ph: o.ph + 1.4, t: o.t + .7 }), 0); g.restore();
  g.save(); g.translate(12, 1); bimboD(o, 1); g.restore();
}

function nanoD(o) {                                             // il Nano minatore: piccolo e tozzo, elmetto con la lampada accesa, nasone tondo e rosso, barba bianca fino alla pancia, giubba blu, stivaloni, piccone
  const sk = '#f2c6a0', tun = '#3a6ac8', brd = '#f2f0ea', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, hit = u < 0 ? -u : 0;
  const b = bobOf(o, 2);
  const boot = f => V(SP(`M${f[0] - 4},${f[1] - 5} L${f[0] + 3},${f[1] - 5} Q${f[0] + 9},${f[1] - 3} ${f[0] + 9},${f[1] + 1} L${f[0] - 4},${f[1] + 1}Z`), '#4a2a1a', f[0] + 2, f[1] - 2, 6, 1.4);
  g.save(); g.translate(0, b);
  boot(legB(-4, -18, 9, 8, 4, 3.4, 3, o, Math.PI, '#5a4a3a', .6));
  const hb = limb(-9, -32, 1.8 + (w ? Math.sin(o.ph) * .5 : 0), 7, -.3, 7, 3.4, 3, 2.6, dk(tun, .25)); V(E(hb[0], hb[1], 2.8, 2.6), dk(sk, .1), hb[0], hb[1], 2.6, 1);
  const tor = SP('M-11,-34 Q0,-40 11,-34 Q14,-24 11,-14 L-11,-14 Q-14,-24 -11,-34Z'); V(tor, tun, 0, -25, 16); F(SP('M-12,-20 L12,-20 L12,-16 L-12,-16Z'), '#5a3a1a'); V(SP('M-2,-21 L3,-21 L3,-15 L-2,-15Z'), '#e8c040', 0, -18, 3, .7);
  boot(legB(4, -18, 9, 8, 4.2, 3.6, 3.2, o, 0, '#6a5a44', .6));
  g.save(); g.translate(3, -44); g.rotate(m === 3 ? -.1 : m === 4 ? -.24 : Math.sin(o.t * 2.4) * .04);
  const face = E(1, 0, 10, 9.4); V(face, sk, 1, 0, 11);
  const bw = Math.sin(o.t * 2.4) * 1.2; const bd = SP(`M-9,5 Q-4,8 3,7 Q9,8 11,5 Q12,14 6,22 Q${2 + bw},28 ${-2 + bw},24 Q-8,18 -9,5Z`); V(bd, brd, 1, 12, 13, 1.4); for (let i = 0; i < 4; i++) L(SP(`M${-5 + i * 3.4},6 l${bw * .3 + .6},12`), '#c8ccd8', .8);
  eyesX(o, sk, [[-1, .6, 2.2, 1], [6, .4, 1.9, -1]], 'round', '#5a3a2a');
  V(E(7, 4.4, 3.8, 3.4), '#f08a7a', 7, 4.4, 4, 1.2); F(E(6, 3.4, 1.2, .9), 'rgba(255,255,255,.5)'); mouthX(o, 4, 9, 5, 'grin');
  V(SP('M-11,-4 Q-11,-17 1,-17 Q13,-17 13,-4Z'), '#c8b048', 1, -10, 12, 1.6); V(SP('M-12,-4 L14,-4 Q15,-1 12,-1 L-12,-1Z'), dk('#c8b048', .15), 1, -3, 13, 1.2); browsX(o, [[-1, -2.6, 5, 1], [6, -2.8, 4, -1]], brd, 2, 'bushy');
  V(SP('M3,-15 L9,-15 L9,-9 L3,-9Z'), '#8a8a90', 6, -12, 4, 1); glowB(9, -12, 18, 'rgba(255,240,150,.55)'); F(E(9, -12, 2.4, 2.4), '#fff6c0', '#ffe080');
  g.restore();
  const hp = up ? [2, -58] : hit ? [14, -30] : [14, -20], rr = up ? -1.0 : hit ? 1.6 : .35 + Math.sin(o.t * 2) * .04;
  armTo(8, -32, hp[0], hp[1], 7, 7, 3.4, 3, 2.6, tun, up ? -1 : 1);
  g.save(); g.translate(hp[0], hp[1]); g.rotate(rr); L(SP('M0,8 L0,-18'), '#3a2414', 3.2); L(SP('M0,8 L0,-18'), '#9a6a3a', 1.6); V(SP('M-12,-16 Q0,-24 12,-16 Q0,-20 -12,-16Z'), '#8a909a', 0, -19, 10, 1.4); g.restore();
  V(E(hp[0], hp[1], 2.8, 2.6), sk, hp[0], hp[1], 2.6, 1);
  if (hit > .4) for (let i = 0; i < 4; i++) F(E(28 + i * 3, -4 - i * 3, 1.4, 1.4), '#ffe080', '#ffb040');
  g.restore();
}

function raperonzoloD(o) {                                      // Raperonzolo: treccia d'oro lunghissima intrecciata di fiori che usa come frusta, vestito lilla con le maniche a sbuffo, piedi scalzi, coroncina di fiori
  const dr = '#9a7ad8', dr2 = '#6a4aa8', hair = '#f6cc48', sk = '#f8dcc4', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, lash = u < 0 ? -u : 0;
  const b = bobOf(o, 1.8), sw = (w ? Math.sin(o.ph) * 2.4 : 0) + Math.sin(o.t * 1.8);
  g.save(); g.translate(0, b);
  const S = [-3, -96], P = lash ? [[16, -120], [50, -110], [70 + lash * 30, -70 + lash * 20]] : up ? [[-30, -118], [-56, -122], [-64, -92]] : [[-26, -84 + Math.sin(o.t * 1.5) * 2], [-34, -26], [-58 + Math.sin(o.t * 1.2) * 4 - (w ? 6 : 0), -2]];
  const n = 26; for (let i = n; i >= 0; i--) { const t = i / n, q = bez(S, P[0], P[1], P[2], t), q2 = bez(S, P[0], P[1], P[2], Math.min(1, t + .02)), a = Math.atan2(q2[1] - q[1], q2[0] - q[0]), r = 5 - t * 2.4;
    g.save(); g.translate(q[0], q[1]); g.rotate(a + (i % 2 ? .5 : -.5)); V(E(0, 0, r * 1.2, r * .75), i % 2 ? hair : dk(hair, .08), 0, 0, r, 1.1); g.restore();
    if (i % 6 === 3) { for (let k = 0; k < 5; k++) F(E(q[0] + Math.cos(k * 1.26) * 1.8, q[1] + Math.sin(k * 1.26) * 1.8, 1.2, 1.2), i % 12 === 3 ? '#f4a0c8' : '#ffffff'); F(E(q[0], q[1], .9, .9), '#f2c42a'); } }
  { const q = P[2]; V(E(q[0], q[1], 2.6, 2.2), '#c8508a', q[0], q[1], 2.4, .8); }
  const foot = f => V(E(f[0] + 2, f[1] - 1, 3.4, 1.8), sk, f[0] + 2, f[1] - 1, 3, 1);
  foot(legB(-3, -40, 19, 18, 3, 2.4, 2, o, Math.PI, dk(sk, .1), .55));
  const hb = limb(-6, -74, 1.8 + Math.sin(o.t * 1.4) * .05, 11, -.4, 10, 2.6, 2.2, 1.8, dk(sk, .08)); V(E(hb[0], hb[1], 2.2, 2.2), dk(sk, .08), hb[0], hb[1], 2.2, 1);
  const gp = SP(`M-7,-78 Q0,-80 7,-78 L8,-60 Q14,-34 ${17 + sw},-10 L${-17 + sw},-10 Q-13,-34 -8,-60Z`); V(gp, dr, 0, -44, 36);
  g.save(); g.clip(gp); F(SP('M-4,-76 L4,-76 L5,-60 L-5,-60Z'), dr2); L(SP('M-2,-74 L2,-70 M2,-74 L-2,-70 M-2,-68 L2,-64 M2,-68 L-2,-64'), '#f4e8ff', 1); for (const x of [-8, 0, 8]) L(SP(`M${x * .5},-58 Q${x},-34 ${x * 1.4 + sw},-10`), dr2, 1.1); F(SP('M-8,-62 L8,-62 L8,-59 L-8,-59Z'), '#f4a0c8'); g.restore();
  foot(legB(3, -40, 19, 18, 3.2, 2.6, 2.2, o, 0, sk, .55));
  for (const s of [-1, 1]) V(E(s * 7, -76, 4.4, 3.6), lt(dr, .15), s * 7, -76, 4, 1.2);
  g.save(); g.translate(1, -90); g.rotate(m === 3 ? -.1 : m === 4 ? -.24 : Math.sin(o.t * 1.6) * .04);
  const face = SP('M-6,-5 Q-6,-12 1,-12 Q8,-12 8,-5 Q8,2 5,6 Q2,9 -1,8 Q-5,5 -6,-5Z'); V(face, sk, 1, -2, 11);
  V(SP('M-8,6 Q-11,-10 0,-14 Q10,-15 10,-6 Q6,-10 1,-9 Q-3,-10 -5,-5 Q-6,0 -5,6Z'), hair, 0, -6, 11, 1.4);
  for (let i = 0; i < 5; i++) { const x = -6 + i * 3.4, y = -11.4 - Math.sin(i * .8) * 1.4; for (let k = 0; k < 5; k++) F(E(x + Math.cos(k * 1.26) * 1.3, y + Math.sin(k * 1.26) * 1.3, .9, .9), i % 2 ? '#f4a0c8' : '#ffffff'); F(E(x, y, .6, .6), '#f2c42a'); }
  F(E(-2.4, 2, 2, 1.2), 'rgba(250,120,140,.4)');
  eyesX(o, sk, [[.6, -2.6, 2.6, 1], [6.2, -2.8, 2.2, -1]], 'lashes', '#3aa86a'); browsX(o, [[.6, -6.6, 5, 1], [6.2, -6.6, 4, -1]], dk(hair, .35), 1.1, 'arch');
  L(SP('M5.6,-.6 Q7.6,2 5.8,3'), dk(sk, .3), 1); mouthX(o, 3.4, 5, 4.6, lash ? 'grin' : 'smile', { lips: '#e06a8a' });
  g.restore();
  const hp = lash ? [16, -86] : up ? [-6, -94] : [10, -58];
  armTo(6, -74, hp[0], hp[1], 11, 10, 2.6, 2.2, 1.8, sk, up ? -1 : 1); V(E(hp[0], hp[1], 2.2, 2.2), sk, hp[0], hp[1], 2.2, 1);
  if (lash > .4) { const q = P[2]; for (let i = 0; i < 5; i++) { const a = i * 1.26 + o.t * 3; F(E(q[0] + Math.cos(a) * 7, q[1] + Math.sin(a) * 7, 1.2, 1.2), '#fff6a0', '#ffe060'); } }
  g.restore();
}

function pifferaioD(o) {                                        // il Pifferaio magico: alto e dinoccolato, vestito a spicchi rosso e giallo, calzamaglia spaiata, scarpe a punta arricciate, cappello a punta con la piuma lunga, suona il piffero, note che volano, un topolino incantato che lo segue
  const red = '#d0402a', yel = '#f2c43a', sk = '#f2d0b0', u = o.u, m = o.mood, w = o.walking ? 1 : 0, play = m === 2 || m === 3 || u !== 0;
  const b = bobOf(o, 2.4), sway = Math.sin(o.t * 2.4) * .05 + (w ? Math.sin(o.ph) * .06 : 0);
  { const rx = -26 + (w ? Math.sin(o.ph * 2) * 2 : 0), rb = w ? -Math.abs(Math.sin(o.ph * 2)) * 2 : 0; L(SP(`M${rx - 8},${-3 + rb} q-8,-2 -10,-8`), '#c89aa0', 1.4); V(E(rx, -5 + rb, 8, 4.6), '#9a9aa8', rx, -5 + rb, 8, 1.4); V(E(rx + 7, -7 + rb, 4.4, 3.4), '#9a9aa8', rx + 7, -7 + rb, 4, 1.2); V(E(rx + 5, -11 + rb, 2.2, 2.2), '#c8a8b0', rx + 5, -11 + rb, 2, .8); F(E(rx + 11.4, -7 + rb, 1, 1), '#e86a8a'); F(SP(`M${rx + 7},${-9 + rb} q1,-1.4 2,0`), INK); L(SP(`M${rx + 6.4},${-8.6 + rb} q1,-1.2 2,0`), INK, 1); }
  const shoe = (f, col) => V(SP(`M${f[0] - 3},${f[1] - 4} L${f[0] + 4},${f[1] - 4} Q${f[0] + 10},${f[1] - 4} ${f[0] + 12},${f[1] - 9} Q${f[0] + 14},${f[1] - 2} ${f[0] + 8},${f[1] + 1} L${f[0] - 3},${f[1] + 1}Z`), col, f[0] + 3, f[1] - 2, 7, 1.3);
  g.save(); g.translate(0, b); g.rotate(sway);
  shoe(legB(-3, -44, 21, 20, 3.2, 2.6, 2.2, o, Math.PI, dk(yel, .15), .65), dk(red, .2));
  const tor = SP('M-9,-82 Q0,-86 9,-82 Q11,-62 9,-46 L13,-38 L-13,-38 L-9,-46 Q-11,-62 -9,-82Z'); V(tor, red, 0, -62, 22);
  g.save(); g.clip(tor); F(SP('M-14,-90 L0,-90 L0,-36 L-14,-36Z'), yel); for (let y = -80; y < -40; y += 8) { F(PL([0, y, 4, y + 4, 0, y + 8, -4, y + 4]), 'rgba(255,255,255,.25)'); } F(SP('M-14,-50 L14,-50 L14,-46 L-14,-46Z'), '#3a2414'); L(SP('M-13,-38 L-9,-42 L-5,-38 L-1,-42 L3,-38 L7,-42 L11,-38'), dk(red, .3), 1.2); g.restore();
  shoe(legB(3, -44, 21, 20, 3.4, 2.8, 2.4, o, 0, red, .65), dk(yel, .25));
  g.save(); g.translate(3, -94); g.rotate(m === 4 ? -.24 : Math.sin(o.t * 2.2) * .05 - (play ? .1 : 0));
  const face = SP('M-6,-6 Q-6,-13 1,-13 Q8,-13 8,-5 Q8,3 4,7 Q1,9 -2,7 Q-6,3 -6,-6Z'); V(face, sk, 1, -2, 11);
  V(SP('M-8,4 Q-10,-8 -4,-10 L-5,6Z'), '#8a4a2a', -6, -2, 6, 1.2);
  if (play && m !== 4) { F(E(4, 3.4, 3.4, 2.6), 'rgba(240,130,120,.45)'); L(SP('M-1,-2.4 Q1,-1 3,-2.4 M5,-2.6 Q7,-1.4 8.4,-2.6'), INK, 1.4); browsX(o, [[1, -6.4, 4.6, 1], [6.6, -6.6, 3.8, -1]], '#8a4a2a', 1.2, 'arch'); }
  else { eyesX(o, sk, [[1, -2.4, 2.3, 1], [6.6, -2.6, 1.9, -1]], 'almond', '#8a5ac8'); browsX(o, [[1, -6.4, 4.6, 1], [6.6, -6.6, 3.8, -1]], '#8a4a2a', 1.2, 'arch'); mouthX(o, 4, 5, 4.4, 'smirk'); }
  V(SP('M6,-2 Q11,1 8,3 L6,2Z'), dk(sk, .06), 8, 1, 3, 1);
  const tip = Math.sin(o.t * 2) * 3; V(SP(`M-9,-8 Q0,-14 11,-8 Q6,-18 -2,-26 Q${-12 + tip},-34 ${-18 + tip},-28 Q-8,-24 -6,-16Z`), red, -2, -16, 14, 1.6); F(SP('M-9,-9 Q0,-14 11,-9 L11,-7 Q0,-12 -9,-7Z'), yel);
  V(SP(`M-4,-14 Q-14,-24 ${-18 + tip},-32 Q-11,-24 -2,-16Z`), '#3ab86a', -10, -24, 7, 1.1); L(SP(`M-4,-14 Q-12,-23 ${-17 + tip},-31`), '#1a6a3a', .8);
  g.restore();
  const hx = play ? 18 : 16, hy = play ? -90 : -70;
  g.save(); g.translate(play ? 10 : 12, play ? -92 : -72); g.rotate(play ? .55 : 1.2); L(SP('M0,0 L24,0'), '#5a3a1a', 3.4); L(SP('M0,0 L24,0'), '#b8865a', 2); for (const x of [8, 12, 16, 20]) F(E(x, -.4, .8, .8), '#3a2414'); g.restore();
  armTo(-6, -80, play ? 14 : 14, play ? -86 : -66, 11, 10, 2.6, 2.2, 1.8, dk(yel, .15), 1); V(E(play ? 14 : 14, play ? -86 : -66, 2.2, 2.2), dk(sk, .08), hx, hy, 2.2, 1);
  armTo(7, -80, play ? 22 : 22, play ? -82 : -62, 11, 10, 2.6, 2.2, 1.8, red, 1); V(E(play ? 22 : 22, play ? -82 : -62, 2.2, 2.2), sk, hx, hy, 2.2, 1);
  g.restore();
  const nn = play ? 5 : 3; for (let i = 0; i < nn; i++) { const k = (o.t * (play ? .9 : .5) + i / nn) % 1, x = 30 + k * (play ? 60 : 24), y = -96 - k * 30 + Math.sin(k * 8 + i) * 6; g.save(); g.globalAlpha = 1 - k; const c = ['#f2c43a', '#d0402a', '#8a5ac8', '#3a9ad8', '#3ab86a'][i % 5];
    F(E(x, y, 3, 2.2, -.4), c); L(SP(`M${x + 2.6},${y - 1} L${x + 2.6},${y - 11} Q${x + 6},${y - 9} ${x + 6},${y - 6}`), c, 1.4); g.restore(); }
}

function musicantiD(o) {                                        // i Musicanti di Brema: asino, cane, gatto e gallo uno sopra l'altro che cantano tutti insieme
  const don = '#9a98a8', dog = '#b07a4a', cat = '#e8922a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, sing = m === 2 || m === 3 || u < 0, hurt = m === 4;
  const b = bobOf(o, 2), wob = i => Math.sin(o.t * 2.4 + i * .9) * (.03 + i * .012) + (w ? Math.sin(o.ph + i) * .03 : 0);
  if (sing) for (let i = 0; i < 3; i++) { const k = (o.t * 1.4 + i / 3) % 1; g.save(); g.globalAlpha = (1 - k) * .8; L(SP(`M${46 + k * 40},${-120 - k * 10} Q${56 + k * 46},${-90} ${46 + k * 40},${-60 + k * 10}`), '#f4f0ff', 2.6); g.restore(); }
  g.save(); g.translate(0, b);
  const hoof = f => V(SP(`M${f[0] - 3},${f[1] - 3} L${f[0] + 3},${f[1] - 3} L${f[0] + 4},${f[1] + 1} L${f[0] - 4},${f[1] + 1}Z`), '#3a3040', f[0], f[1] - 1, 4, 1);
  for (const [x, off, c] of [[-16, 0, dk(don, .2)], [14, Math.PI, dk(don, .2)]]) hoof(legB(x, -30, 15, 15, 4, 3.2, 2.8, o, off, c, .5));
  const tw = Math.sin(o.t * 3) * 4; L(SP(`M-26,-38 Q-34,-30 ${-34 + tw},-20`), dk(don, .6), 4); L(SP(`M-26,-38 Q-34,-30 ${-34 + tw},-20`), don, 2.4); V(E(-34 + tw, -19, 2.4, 3.4), '#4a4050', -34 + tw, -19, 3, 1);
  V(E(0, -38, 28, 13), don, 0, -40, 26); F(E(2, -30, 18, 4), 'rgba(255,255,255,.25)');
  for (const [x, off] of [[-10, Math.PI], [20, 0]]) hoof(legB(x, -30, 15, 15, 4.2, 3.4, 3, o, off, don, .5));
  g.save(); g.translate(26, -48); g.rotate(-.5 + wob(0) + (sing ? -.2 : 0) + (hurt ? .3 : 0));
  V(SP('M-6,-8 L0,-26 L4,-8Z'), don, -1, -16, 6, 1.4); V(SP('M0,-8 L8,-28 L9,-8Z'), don, 5, -16, 6, 1.4); F(SP('M1,-10 L7,-24 L7,-10Z'), '#e8c0c8');
  V(SP('M-8,-6 Q-4,-12 6,-10 Q20,-6 24,2 Q22,8 12,8 Q0,8 -8,2Z'), don, 6, -1, 14); V(SP('M14,-2 Q24,0 24,4 Q20,9 12,8Z'), '#d8d4dc', 18, 3, 6, 1.2); F(E(20, 1, 1, .8), INK);
  eyesX(o, don, [[6, -4, 2.4, -1]], 'lidded', '#5a4a3a'); if (sing) { F(SP('M14,5 Q20,12 24,6Z'), '#5a1220'); for (const x of [16, 19]) F(SP(`M${x},5.4 l1.6,0 l0,2 l-1.6,0Z`), '#fff'); } else L(SP('M14,6 Q19,7 23,5'), INK, 1.2);
  g.restore();
  g.save(); g.translate(-2, -50); g.rotate(wob(1));
  for (const x of [-6, 4]) taper(x, -6, x + 1, 2, 2.6, 2.2, dk(dog, .2));
  V(E(-1, -12, 11, 9), dog, -1, -12, 11); L(SP(`M-11,-12 Q-18,${-20 + Math.sin(o.t * 6) * 3} -16,-24`), dk(dog, .4), 3);
  g.save(); g.translate(8, -22); g.rotate(sing ? -.2 : 0);
  V(E(0, 0, 7.4, 6.6), dog, 0, 0, 7); V(SP('M-6,-3 Q-12,0 -9,10 Q-5,8 -4,0Z'), dk(dog, .35), -7, 3, 5, 1.2); V(SP('M4,0 Q12,-1 13,3 Q11,7 4,6Z'), lt(dog, .2), 8, 3, 5, 1.2); F(E(12.6, 2, 1.4, 1.1), INK);
  eyesX(o, dog, [[2, -2, 1.8, -1]], 'round', '#5a3a1a'); if (sing) { F(E(9, 7, 3, 2.4), '#5a1220'); F(E(9, 8, 1.6, 1.2), '#f07a8a'); }
  g.restore(); g.restore();
  g.save(); g.translate(-3, -80); g.rotate(wob(2));
  V(E(0, -6, 7.4, 7), cat, 0, -6, 7); L(SP(`M-6,-2 Q-14,${-6 + Math.sin(o.t * 4) * 2} -12,-16`), dk(cat, .5), 3.6); L(SP(`M-6,-2 Q-14,${-6 + Math.sin(o.t * 4) * 2} -12,-16`), cat, 2); for (const x of [-3, 1]) L(SP(`M${x},-12 l1,4`), dk(cat, .3), 1);
  g.save(); g.translate(3, -16); g.rotate(sing ? -.2 : 0);
  V(PL([-6, -2, -5, -10, -1, -5]), cat, -4, -5, 4, 1.2); V(PL([1, -5, 5, -10, 6, -2]), cat, 4, -5, 4, 1.2);
  V(E(0, 0, 6.4, 5.4), cat, 0, 0, 6); for (const y of [-3, -1]) L(SP(`M-3,${y} l3,0`), dk(cat, .3), .9); F(E(4.6, 1.4, 1, .7), '#e86a8a');
  eyesX(o, cat, [[0, -1, 1.8, 1], [4, -1, 1.6, -1]], 'slit', '#9ad83a'); L(SP('M5,2.4 l5,-1 M5,2.4 l5,1'), '#fff', .6);
  if (sing) { F(E(4, 4, 1.8, 1.6), '#5a1220'); }
  g.restore(); g.restore();
  g.save(); g.translate(0, -104); g.rotate(wob(3) + (sing ? -.15 : 0));
  for (const x of [-2, 2]) L(SP(`M${x},-2 L${x},4`), '#e8a83a', 1.4);
  for (let i = 0; i < 4; i++) { const a = -2.2 - i * .3; V(SP(`M-4,-6 Q${-4 + Math.cos(a) * 10},${-6 + Math.sin(a) * 10} ${-4 + Math.cos(a - .3) * 16},${-6 + Math.sin(a - .3) * 16} Q${-4 + Math.cos(a - .1) * 6},${-6 + Math.sin(a - .1) * 6} -2,-4Z`), i % 2 ? '#2a6a4a' : '#3a2a5a', -10, -12, 8, 1); }
  V(E(0, -6, 7, 5.4), '#f2f0ea', 0, -6, 7); V(SP('M2,-10 Q4,-18 8,-16 Q10,-10 7,-6Z'), '#f2f0ea', 6, -12, 5, 1.2);
  g.save(); g.translate(7, -16); V(SP('M-2,-3 Q-1,-7 1,-4 Q2,-8 4,-4 Q6,-7 5,-2Z'), '#e02a2a', 1, -4, 3, .9); const bo = sing ? .5 : .05; V(SP('M3,-1 L8,0 L3,1Z'), '#f2b03a', 5, 0, 3, .8); g.save(); g.translate(3, 1); g.rotate(bo); V(SP('M0,0 L5,-1 L0,1.4Z'), '#e09a2a', 2, 0, 2, .7); g.restore(); V(E(3, 3, 1.4, 2), '#e02a2a', 3, 3, 1.4, .7); F(E(1, -1.4, .9, .9), INK); g.restore();
  g.restore();
  g.restore();
}

function carrozzaD(o) {                                         // la Carrozza di Cenerentola: zucca arancio lucida con le volute d'oro, finestrella con la tendina rosa, ruote dorate a raggi, topolino cocchiere col cilindro e la frusta, scintille di magia; quando carica parte a tutta velocità
  const pump = '#f28a2a', gold = '#f2c14e', u = o.u, m = o.mood, w = o.walking ? 1 : 0, rush = u < 0 ? -u : 0, hurt = m === 4;
  const spin = (o.ph || 0) * 1.6 + o.t * (rush ? 10 : w ? 3 : .4), b = w || rush ? Math.sin(o.t * 12) * 1.2 : 0;
  if (rush) for (let i = 0; i < 5; i++) { const y = -20 - i * 14; g.save(); g.globalAlpha = .5; L(SP(`M${-40 - i * 4},${y} L${-70 - i * 6},${y}`), '#ffffff', 2); g.restore(); }
  for (let i = 0; i < 6; i++) { const k = (o.t * .7 + i / 6) % 1; g.save(); g.globalAlpha = 1 - k; F(SP(`M${-30 + i * 12 + Math.sin(i + o.t) * 4},${-100 + k * 30} l1.2,-3 l1.2,3 l-1.2,3Z`), '#fff6c0', '#ffe080'); g.restore(); }
  const wheel = (x, y, r, back) => { g.save(); g.translate(x, y); V(E(0, 0, r, r), back ? dk(gold, .25) : gold, 0, 0, r, 1.8); F(E(0, 0, r * .78, r * .78), back ? '#5a3a1a' : '#7a4a1a'); for (let i = 0; i < 8; i++) { const a = spin + i * Math.PI / 4; L(SP(`M0,0 L${Math.cos(a) * r * .78},${Math.sin(a) * r * .78}`), back ? dk(gold, .3) : gold, 1.6); } V(E(0, 0, r * .25, r * .25), gold, 0, 0, r * .25, 1); g.restore(); };
  g.save(); g.translate(0, b); g.rotate(rush * .08 + (hurt ? -.08 : 0));
  wheel(-18, -15, 14, 1); wheel(22, -14, 12, 1);
  L(SP('M-30,-24 Q0,-14 34,-24'), dk(gold, .4), 4); L(SP('M-30,-24 Q0,-14 34,-24'), gold, 2.4);
  const body = SP('M-30,-52 Q-34,-84 -10,-92 Q4,-96 18,-92 Q38,-84 34,-52 Q32,-28 2,-26 Q-28,-28 -30,-52Z'); V(body, pump, 2, -60, 36);
  g.save(); g.clip(body); for (const x of [-18, -6, 8, 20]) L(SP(`M${x},-94 Q${x + (x > 0 ? 6 : -6)},-60 ${x},-26`), dk(pump, .2), 1.8); F(E(-8, -80, 10, 5), 'rgba(255,255,255,.3)'); g.restore();
  for (const s of [-1, 1]) L(SP(`M${2 + s * 6},-92 Q${2 + s * 20},-100 ${2 + s * 26},-88 Q${2 + s * 28},-80 ${2 + s * 22},-82`), gold, 2);
  L(SP('M-26,-36 Q-14,-30 -4,-36 Q6,-42 16,-36 Q24,-30 30,-36'), gold, 2);
  const win = E(4, -62, 10, 12); V(win, gold, 4, -62, 12, 1.4); F(E(4, -62, 8, 10), '#fff2c8'); g.save(); g.clip(E(4, -62, 8, 10)); F(SP('M-6,-74 Q0,-62 -2,-50 L-6,-50Z M14,-74 Q8,-62 10,-50 L14,-50Z'), '#f4a0c8'); F(E(4, -58, 4, 5), 'rgba(255,220,120,.6)'); g.restore(); L(SP('M4,-72 L4,-52 M-4,-62 L12,-62'), gold, 1.2);
  V(SP('M0,-96 Q-2,-104 4,-108 Q2,-102 6,-98Z'), '#5a8a3a', 2, -102, 4, 1); V(PL([-4, -94, -2, -100, 2, -96, 6, -100, 8, -94]), gold, 2, -96, 6, 1);
  V(SP('M30,-56 L44,-56 L44,-50 L30,-50Z'), dk(gold, .2), 37, -53, 7, 1.2);
  g.save(); g.translate(40, -60); g.rotate(rush ? .2 : Math.sin(o.t * 3) * .05);
  V(E(0, 0, 5, 6), '#c0392b', 0, 0, 5, 1.2); V(E(4, -8, 4.4, 4), '#a8a8b8', 4, -8, 4, 1.2); V(E(1, -12, 2.6, 2.6), '#a8a8b8', 1, -12, 2.6, 1); F(E(1, -12, 1.4, 1.4), '#f0b0c0'); F(E(8.4, -7.4, 1, 1), '#e86a8a'); F(E(5, -9, .9, .9), INK); L(SP('M8,-6 l4,-1 M8,-6 l4,1'), '#fff', .5);
  V(SP('M-1,-12 L7,-12 L6,-20 L0,-20Z'), '#1e1a2a', 3, -16, 4, 1); F(SP('M-1,-14 L7,-14 L7,-12.6 L-1,-12.6Z'), '#c0392b'); L(SP('M-3,-12 L9,-12'), '#1e1a2a', 1.6);
  const wa = rush ? -.4 : Math.sin(o.t * 4) * .3; L(SP(`M4,0 L${4 + Math.cos(-1.2 + wa) * 16},${Math.sin(-1.2 + wa) * 16} q8,-4 12,4`), '#5a3a1a', 1.2);
  g.restore();
  wheel(-22, -14, 15, 0); wheel(26, -13, 13, 0);
  g.restore();
  if (rush) for (let i = 0; i < 4; i++) { const k = (o.t * 2 + i / 4) % 1; g.save(); g.globalAlpha = (1 - k) * .6; F(E(-30 - k * 20, -4 - k * 6, 4 + k * 5, 2 + k * 2), '#d8c8a8'); g.restore(); }
}

function ranocchioD(o) {                                        // il Principe Ranocchio: rana verde brillante con la coroncina d'oro storta, occhioni sopra la testa, boccone largo, mantellina rossa; salta e tira la lingua
  const gr = '#5ab84a', grd = dk(gr, .25), bel = '#e8f0a8', u = o.u, m = o.mood, w = o.walking ? 1 : 0, tongue = u < 0 ? -u : 0, hurt = m === 4;
  const jp = w ? Math.max(0, Math.sin(o.ph * 1.2)) : 0, hop = -jp * 16, stretch = jp;
  g.save(); g.translate(0, hop); g.rotate(-jp * .25);
  const cw = Math.sin(o.t * 3) * 2; V(SP(`M-4,-34 Q-16,-30 ${-20 + cw},-12 Q-12,-14 -6,-18Z`), '#c8302a', -12, -24, 12, 1.4);
  const lg = (x, col, back) => { if (stretch > .3) { taper(x - 6, -14, x - 18, -4 + stretch * 4, 4.6, 3, col); taper(x - 18, -4 + stretch * 4, x - 26, 2 + stretch * 4, 3, 2, col); V(SP(`M${x - 26},${2 + stretch * 4} l-6,-3 m6,3 l-7,1 m7,-1 l-5,4`), col, x - 28, 3, 3, 1.4); }
    else { V(E(x - 6, -12, 9, 7), col, x - 6, -12, 9, 1.6); V(SP(`M${x - 12},-2 L${x + 2},-2 L${x + 6},0 L${x - 12},0Z`), col, x - 4, -1, 7, 1.2); for (const t of [2, 5]) F(E(x + t, -1, 1.4, 1), lt(col, .1)); } };
  lg(-2, grd, 1);
  const body = SP('M-14,-10 Q-16,-28 -2,-34 Q12,-36 16,-24 Q18,-10 8,-4 Q-6,-2 -14,-10Z'); V(body, gr, 0, -20, 20);
  g.save(); g.clip(body); F(E(6, -12, 10, 8), bel); for (const [x, y] of [[-8, -26], [-4, -18], [2, -30]]) F(E(x, y, 2, 1.6), grd); g.restore();
  lg(4, gr, 0);
  for (const x of [8, 12]) { V(SP(`M${x},-14 L${x + 2},-2 L${x + 6},0 L${x - 2},0Z`), gr, x + 1, -6, 5, 1.2); }
  g.save(); g.translate(4, -32); g.rotate(hurt ? -.2 : Math.sin(o.t * 2) * .04);
  const hd = SP('M-14,2 Q-14,-10 0,-12 Q14,-12 16,0 Q14,8 0,8 Q-12,8 -14,2Z'); V(hd, gr, 0, -2, 16);
  for (const [x, s] of [[-6, 1], [7, -1]]) V(E(x, -11, 6, 5.6), gr, x, -11, 6, 1.6);
  eyesX(o, gr, [[-6, -11, 4, 1], [7, -11.4, 3.6, -1]], 'round', '#f2c43a');
  F(E(-10, 1, 2.6, 1.6), 'rgba(250,120,120,.4)');
  if (tongue) { F(SP('M2,2 Q12,0 16,2 Q12,6 2,4Z'), '#5a1220'); L(SP(`M10,3 Q${20 + tongue * 20},${-2} ${24 + tongue * 30},3`), '#e8507a', 3); V(E(24 + tongue * 30, 3, 3, 2.4), '#f07a9a', 24 + tongue * 30, 3, 3, 1); }
  else if (m === 3) { F(SP('M-6,2 Q6,0 16,1 Q8,8 -4,5Z'), '#5a1220'); F(E(6, 4, 4, 1.6), '#f07a8a'); }
  else L(SP(`M-8,2 Q4,${m === 4 ? 0 : 6} 16,0`), INK, 1.6);
  g.save(); g.translate(1, -17); g.rotate(.3 + Math.sin(o.t * 2) * .05); V(PL([-6, 0, -7, -8, -3, -4, 0, -10, 3, -4, 7, -8, 6, 0]), '#f2c14e', 0, -4, 7, 1.2); F(E(0, -2, 1.2, 1.2), '#d02a4a'); g.restore();
  g.restore();
  g.restore();
}
Object.assign(DRAW, { bimbo: o => bimboD(o, 0), hanselgretel: hanselgretelD, nano: nanoD, raperonzolo: raperonzoloD, pifferaio: pifferaioD, musicanti: musicantiD, carrozza: carrozzaD, ranocchio: ranocchioD });
// ---------- gruppo 13: i buoni (3) ----------
function peterpanD(o) {                                         // Peter Pan: ragazzino che vola a mezz'aria a gambe incrociate, tunica di foglie a punte, berretto verde con la piuma rossa, orecchie a punta, sorriso sfrontato, pugnaletto, scia di polvere fatata
  const gr = '#4aa84a', grd = dk(gr, .3), sk = '#f4d2b0', hair = '#c8642a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, stab = u < 0 ? -u : 0, up = u > 0 ? u : 0;
  const hov = -24 + Math.sin(o.t * 2.4) * 4;
  for (let i = 0; i < 6; i++) { const k = (o.t * .9 + i / 6) % 1; g.save(); g.globalAlpha = 1 - k; F(E(-8 - k * 24 + Math.sin(i * 3) * 3, hov - 20 + k * 18, 1.3, 1.3), '#fff4a0', '#ffd84a'); g.restore(); }
  g.save(); g.translate(stab * 10, hov); g.rotate((w ? .2 : .06) + stab * .15);
  const shoe = (f, col) => V(SP(`M${f[0] - 3},${f[1] - 4} L${f[0] + 3},${f[1] - 4} Q${f[0] + 9},${f[1] - 4} ${f[0] + 10},${f[1] - 7} Q${f[0] + 10},${f[1] + 1} ${f[0] + 4},${f[1] + 1} L${f[0] - 3},${f[1] + 1}Z`), col, f[0] + 3, f[1] - 2, 6, 1.2);
  { const a = .5 + Math.sin(o.t * 2) * .1, k = [-3 + Math.sin(a) * 15, -38 + Math.cos(a) * 15], f = [k[0] - 12, k[1] + 5]; taper(-3, -38, k[0], k[1], 3.4, 2.8, grd); taper(k[0], k[1], f[0], f[1], 2.8, 2.2, grd); shoe(f, '#6a4a2a'); }
  const hb = limb(-5, -62, 2.4 + Math.sin(o.t * 2) * .1, 9, -1.4, 8, 2.6, 2.2, 1.9, dk(sk, .08)); V(E(hb[0], hb[1], 2.2, 2.2), dk(sk, .08), hb[0], hb[1], 2.2, 1);
  const tun = SP('M-8,-64 Q0,-68 8,-64 L9,-44 L6,-38 L3,-43 L0,-36 L-3,-43 L-6,-38 L-9,-44Z'); V(tun, gr, 0, -52, 16, 1.6);
  g.save(); g.clip(tun); for (const [x, y] of [[-4, -58], [3, -52], [-2, -46]]) L(SP(`M${x},${y} l3,-3 m-3,3 l3,2`), grd, .9); g.restore(); F(SP('M-9,-46 L9,-46 L9,-43 L-9,-43Z'), '#6a4a2a');
  { const a = -.4 + Math.sin(o.t * 2 + 1) * .1, k = [3 + Math.sin(a + 1.2) * 15, -38 + Math.cos(a + 1.2) * 15], f = [k[0] + Math.sin(a - .4) * 14, k[1] + Math.cos(a - .4) * 14]; taper(3, -38, k[0], k[1], 3.6, 3, gr); taper(k[0], k[1], f[0], f[1], 3, 2.4, gr); shoe(f, '#7a5a3a'); }
  g.save(); g.translate(2, -74); g.rotate(m === 3 ? -.1 : m === 4 ? -.24 : Math.sin(o.t * 2.6) * .05);
  V(PL([-6, -2, -13, -6, -6, 2]), sk, -8, -2, 4, 1.2);
  const face = SP('M-6,-5 Q-6,-12 1,-12 Q8,-12 8,-5 Q8,3 4,7 Q1,9 -2,7 Q-6,3 -6,-5Z'); V(face, sk, 1, -2, 11);
  for (const [x, y] of [[-2, 1.6], [-.6, 2.6], [6.4, 1.4]]) F(E(x, y, .5, .5), '#b8703a');
  eyesX(o, sk, [[.6, -2.4, 2.4, 1], [6.2, -2.6, 2, -1]], 'almond', '#3a9a5a'); browsX(o, [[.6, -6.6, 5, 1], [6.2, -6.8, 4, -1]], dk(hair, .3), 1.4, 'arch');
  L(SP('M5.6,-.6 Q7.6,2 5.8,3'), dk(sk, .3), 1); mouthX(o, 3.6, 4.8, 5, 'smirk');
  V(SP('M-8,2 Q-10,-8 -2,-11 L-4,-5 Q-6,-2 -6,3Z'), hair, -6, -4, 6, 1.2);
  V(SP('M-9,-9 Q-6,-19 4,-19 Q12,-17 14,-9 Q16,-5 18,-3 Q10,-7 -9,-7Z'), gr, 3, -12, 12, 1.6);
  V(SP(`M-6,-13 Q-14,-21 ${-20 + Math.sin(o.t * 3) * 2},-23 Q-12,-17 -4,-11Z`), '#d8302a', -12, -17, 7, 1.1);
  g.restore();
  const hp = stab ? [18 + stab * 6, -58] : up ? [4, -74] : [12, -48];
  armTo(5, -62, hp[0], hp[1], 9, 8, 2.6, 2.2, 1.9, sk, up ? -1 : 1);
  g.save(); g.translate(hp[0], hp[1]); g.rotate(stab ? Math.PI / 2 : up ? -.6 : 2.6); V(SP('M-1.4,0 L-1.2,-14 L0,-18 L1.2,-14 L1.4,0Z'), '#eef3fb', 0, -9, 9, 1.2); V(SP('M-4,0 L4,0 L4,2 L-4,2Z'), '#c8a050', 0, 1, 4, .8); L(SP('M0,2 L0,6'), '#6a4a2a', 2); g.restore();
  V(E(hp[0], hp[1], 2.2, 2.2), sk, hp[0], hp[1], 2.2, 1);
  g.restore();
}

function cappuccettoD(o) {                                      // Cappuccetto Rosso: bambina con la mantella rossa col cappuccio, trecce castane, grembiule bianco, calzettoni, cestino col panno a quadretti, il pane e i fiori; corre veloce e picchia col cestino
  const red = '#d02a2a', sk = '#f6d2b0', hair = '#7a4a2a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, sw = u < 0 ? -u : 0, up = u > 0 ? u : 0;
  const b = w ? -Math.abs(Math.sin(o.ph * 1.2)) * 4 : Math.sin(o.t * 3.4) * .6, cw = Math.sin(o.t * 4) * 3 + (w ? 6 : 0);
  const shoe = (f, col) => V(E(f[0] + 2, f[1] - 1.4, 3.8, 2.2), col, f[0] + 2, f[1] - 1.4, 3, 1.2);
  g.save(); g.translate(0, b); g.rotate(w ? .08 : 0);
  const cp = SP(`M-6,-60 Q-16,-44 ${-20 - cw},-22 Q${-12 - cw},-20 -4,-24 Q-4,-40 2,-58Z`); V(cp, red, -10, -40, 20, 1.6);
  shoe(legB(-2, -28, 13, 12, 2.6, 2.2, 2, o, Math.PI, '#f4f2ec', .8), '#3a2a1a');
  const hb = limb(-5, -48, 1.9 + (w ? Math.sin(o.ph * 1.2) * .7 : 0), 8, -.3, 8, 2.2, 1.9, 1.7, dk(red, .2)); V(E(hb[0], hb[1], 2, 2), dk(sk, .08), hb[0], hb[1], 2, .9);
  const dr = SP(`M-6,-50 Q0,-52 6,-50 L${10 + (w ? 2 : 0)},-26 L${-9 + (w ? 2 : 0)},-26Z`); V(dr, '#3a5aa8', 0, -38, 14, 1.6); V(SP('M-4,-44 L5,-44 L7,-28 L-6,-28Z'), '#fafaf6', 0, -36, 8, 1.1); L(SP('M-5,-44 L5,-44'), '#d02a2a', 1.2);
  shoe(legB(2, -28, 13, 12, 2.8, 2.4, 2.1, o, 0, '#fafaf6', .8), '#4a3020');
  V(SP('M-7,-52 Q0,-56 7,-52 L6,-46 Q0,-48 -6,-46Z'), red, 0, -50, 8, 1.4); V(E(0, -50, 1.8, 1.8), '#f2c43a', 0, -50, 2, .7);
  g.save(); g.translate(1, -60); g.rotate(m === 3 ? -.12 : m === 4 ? -.26 : Math.sin(o.t * 3) * .05);
  V(SP('M-11,8 Q-14,-12 0,-15 Q13,-15 13,-2 Q13,8 10,10 L9,-2 Q4,-9 -4,-7 Q-8,-2 -8,8Z'), red, 0, -4, 14, 1.6);
  for (const s of [-1, 1]) { const bw = Math.sin(o.t * 4 + s) * 1.2; V(SP(`M${s * 5 - 1},4 Q${s * 7 + bw},10 ${s * 6 + bw},14 Q${s * 4 + bw},14 ${s * 3 - 1},6Z`), hair, s * 5, 9, 4, 1.1); }
  const face = E(1, 0, 8.6, 8.4); V(face, sk, 1, 0, 9);
  V(SP('M-7,-2 Q-6,-8 1,-8 Q8,-8 9,-2 Q4,-5 1,-4 Q-3,-5 -7,-2Z'), hair, 1, -5, 8, 1.1);
  F(E(-3, 3, 2, 1.3), 'rgba(240,100,110,.45)'); F(E(6.4, 3, 1.4, 1), 'rgba(240,100,110,.45)');
  eyesX(o, sk, [[-1, -.2, 2.6, 1], [5.6, -.4, 2.2, -1]], 'almond', '#7a4a2a'); browsX(o, [[-1, -4, 4, 1], [5.6, -4.2, 3.4, -1]], dk(hair, .2), 1.2, 'arch');
  F(E(8, 2, 1.2, 1), dk(sk, .1)); mouthX(o, 3.4, 4.6, 4, 'smile');
  g.restore();
  const hp = sw ? [16 + sw * 4, -46] : up ? [-6, -56] : [10, -36];
  armTo(5, -48, hp[0], hp[1], 8, 8, 2.2, 1.9, 1.7, red, up ? -1 : 1);
  g.save(); g.translate(hp[0], hp[1]); g.rotate(sw ? -.6 : up ? .6 : 0);
  L(SP('M-6,4 Q0,-6 6,4'), '#8a5a2a', 2.2); const bk = SP('M-8,4 L8,4 L6,14 L-6,14Z'); V(bk, '#c8945a', 0, 9, 8, 1.4); g.save(); g.clip(bk); for (let x = -8; x < 8; x += 3) L(SP(`M${x},4 L${x + 2},14`), dk('#c8945a', .3), .8); g.restore();
  V(SP('M-7,4 Q-4,0 0,2 Q4,0 7,4Z'), '#f4f2ec', 0, 3, 6, 1); for (const x of [-4, 0, 4]) F(SP(`M${x - 1},2.4 L${x + 1},2.4 L${x + 1},4 L${x - 1},4Z`), '#d02a2a');
  V(E(-3, 1, 3.4, 2), '#e8b060', -3, 1, 3, 1); for (const [x, c] of [[3, '#f4a0c8'], [5, '#f2c43a']]) F(E(x, -1, 1.4, 1.4), c);
  g.restore();
  V(E(hp[0], hp[1], 2, 2), sk, hp[0], hp[1], 2, .9);
  g.restore();
}

function robinhoodD(o) {                                        // Robin Hood: il ladro gentiluomo, cappello a punta verde con la piuma rossa lunga, pizzetto e baffetti, giubba di cuoio, calzamaglia verde, faretra, sacchetto di monete, arco lungo
  const gr = '#3a7a3a', lea = '#8a5a34', sk = '#eec4a0', hair = '#9a5a2a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, draw = u > 0 ? u : 0;
  const b = bobOf(o, 2.4);
  const boot = (f, col) => V(SP(`M${f[0] - 3},${f[1] - 10} L${f[0] + 4},${f[1] - 10} L${f[0] + 4},${f[1] - 3} Q${f[0] + 10},${f[1] - 3} ${f[0] + 10},${f[1] + 1} L${f[0] - 3},${f[1] + 1}Z`), col, f[0] + 2, f[1] - 4, 8, 1.4);
  g.save(); g.translate(0, b);
  boot(legB(-3, -44, 21, 20, 3.8, 3, 2.6, o, Math.PI, dk(gr, .3), .6), '#4a3020');
  g.save(); g.translate(-9, -64); g.rotate(-.3); V(SP('M-4,-16 L4,-16 L5,14 L-5,14Z'), dk(lea, .25), 0, 0, 10, 1.4); for (const x of [-2.6, 0, 2.6]) { L(SP(`M${x},-16 L${x},-24`), '#e8dcc0', 1.4); V(PL([x - 2, -24, x, -30, x + 2, -24]), '#f4f2ec', x, -26, 3, .7); } g.restore();
  const tor = SP('M-9,-80 Q0,-84 9,-80 Q11,-62 10,-48 L12,-38 L-12,-38 L-10,-48 Q-11,-62 -9,-80Z'); V(tor, lea, 0, -60, 22);
  g.save(); g.clip(tor); F(SP('M-12,-84 L12,-84 L12,-76 Q0,-72 -12,-76Z'), gr); L(SP('M0,-76 L0,-38'), dk(lea, .35), 1.2); for (const y of [-70, -62, -54]) L(SP(`M-2,${y} L2,${y + 2} M2,${y} L-2,${y + 2}`), '#3a2010', .9); g.restore();
  F(SP('M-11,-48 L11,-48 L11,-44 L-11,-44Z'), '#3a2010'); V(E(0, -46, 2.4, 2), '#c8a050', 0, -46, 2, .7);
  V(SP('M-8,-44 Q-11,-40 -9,-35 Q-5,-33 -3,-36 Q-3,-42 -6,-44Z'), '#c8a868', -6, -39, 4, 1); F(E(-6, -38, 1.2, 1.2), '#f2c43a');
  boot(legB(3, -44, 21, 20, 4, 3.2, 2.8, o, 0, gr, .6), '#5a3a24');
  g.save(); g.translate(2, -92); g.rotate(m === 4 ? -.22 : Math.sin(o.t * 1.9) * .04 - draw * .05);
  const face = SP('M-6,-6 Q-6,-13 1,-13 Q8,-13 8,-5 Q9,3 5,8 Q2,10 -1,9 Q-5,6 -6,-6Z'); V(face, sk, 1, -2, 12);
  V(SP('M-7,4 Q-9,-8 -2,-10 L-3,-4 Q-6,-1 -5,5Z'), hair, -5, -3, 6, 1.2);
  eyesX(o, sk, [[.6, -2.6, 2.4, 1], [6.4, -2.8, 2, -1]], 'lidded', '#5a7a3a'); browsX(o, [[.6, -6.6, 5, 1], [6.4, -6.8, 4, -1]], hair, 1.6, 'arch');
  V(SP('M5.6,-1 Q9,2 7,4 Q5.4,4 5,2Z'), dk(sk, .06), 7, 2, 3, 1);
  mouthX(o, 4, 5.6, 5, 'smirk'); L(SP('M1,4.4 Q4,3 6,4.2 Q8,3 9,4.6'), hair, 1.6); V(SP('M2,7.4 Q4,12 6,7.6Z'), hair, 4, 9, 3, 1);
  V(SP('M-9,-6 Q-6,-14 4,-14 Q10,-12 12,-6 L20,-2 Q8,-2 -9,-4Z'), '#6a4a2a', 4, -8, 12, 1.6); F(SP('M-9,-6 L12,-6 L12,-4 L-9,-4Z'), gr);
  V(SP(`M-4,-10 Q-14,-22 ${-22 + Math.sin(o.t * 3) * 2},-28 Q-12,-18 -2,-8Z`), '#d8302a', -12, -18, 8, 1.1); L(SP(`M-4,-10 Q-13,-20 ${-21 + Math.sin(o.t * 3) * 2},-27`), '#8a1a1a', .8);
  g.restore();
  const bx = 22 - draw * 2, by = -66;
  armTo(6, -76, bx, by, 11, 10, 3, 2.6, 2.2, gr, -1); V(E(bx, by, 2.4, 2.4), sk, bx, by, 2.4, 1);
  g.save(); g.translate(bx, by); const bend = draw * 5;
  L(SP(`M-1,-32 Q${14 + bend},-16 4,0 Q${14 + bend},16 -1,32`), dk('#8a5a30', .7), 6); L(SP(`M-1,-32 Q${14 + bend},-16 4,0 Q${14 + bend},16 -1,32`), '#a8703a', 3.2); V(E(4, 0, 2.8, 4.4), '#4a2a1a', 4, 0, 3, 1);
  const sx = -2 - draw * 20; L(SP(`M-1,-32 L${sx},0 L-1,32`), '#f4f0e0', 1);
  if (draw > .05) { L(SP(`M${sx},0 L16,0`), '#6a4a2a', 1.6); V(PL([16, -2.2, 21, 0, 16, 2.2]), '#c8ccd8', 18, 0, 3, .8); F(PL([sx, 0, sx + 4, -2.6, sx + 6, 0, sx + 4, 2.6]), '#f4f2ec'); }
  g.restore();
  armTo(-4, -76, bx - 2 - draw * 20, by, 11, 10, 3, 2.6, 2.2, dk(lea, .1), 1); V(E(bx - 2 - draw * 20, by, 2.4, 2.4), sk, bx - 2 - draw * 20, by, 2.4, 1);
  g.restore();
}

function gattostivaliD(o) {                                     // il Gatto con gli Stivali: gatto rosso tigrato in piedi, cappellone piumato da moschettiere, stivaloni con il risvolto, mantellina, spadino; occhi furbi e baffi
  const fur = '#e88a2a', furd = dk(fur, .3), bel = '#f8e0c0', boot = '#5a3420', u = o.u, m = o.mood, w = o.walking ? 1 : 0, lunge = u < 0 ? -u : 0, up = u > 0 ? u : 0;
  const b = bobOf(o, 2.2);
  g.save(); g.translate(lunge * 8, b); g.rotate(lunge * .12);
  const tw = Math.sin(o.t * 3) * 4; L(SP(`M-8,-30 Q-20,-30 -22,${-44 + tw} Q-22,${-52 + tw} ${-16 + tw * .3},-54`), furd, 6); L(SP(`M-8,-30 Q-20,-30 -22,${-44 + tw} Q-22,${-52 + tw} ${-16 + tw * .3},-54`), fur, 4);
  const cw = Math.sin(o.t * 3.4) * 3 + (w ? 4 : 0); V(SP(`M-6,-52 Q-14,-38 ${-16 - cw},-24 Q-8,-26 -2,-30Z`), '#3a4ab8', -10, -38, 12, 1.4);
  const bt = (f, col) => { V(SP(`M${f[0] - 4},${f[1] - 14} L${f[0] + 4},${f[1] - 14} L${f[0] + 4},${f[1] - 3} Q${f[0] + 11},${f[1] - 3} ${f[0] + 11},${f[1] + 1} L${f[0] - 4},${f[1] + 1}Z`), col, f[0] + 2, f[1] - 6, 9, 1.4); V(SP(`M${f[0] - 6},${f[1] - 16} L${f[0] + 6},${f[1] - 16} L${f[0] + 5},${f[1] - 11} L${f[0] - 5},${f[1] - 11}Z`), lt(col, .1), f[0], f[1] - 13, 6, 1.2); };
  bt(legB(-3, -28, 14, 13, 3.6, 3, 2.6, o, Math.PI, furd, .6), dk(boot, .2));
  const hb = limb(-5, -48, 1.9 + (w ? Math.sin(o.ph) * .5 : 0), 8, -.4, 8, 2.6, 2.2, 2, furd); V(E(hb[0], hb[1], 2.4, 2.4), furd, hb[0], hb[1], 2.4, 1);
  const body = SP('M-8,-50 Q0,-54 8,-50 Q11,-38 8,-26 L-8,-26 Q-11,-38 -8,-50Z'); V(body, fur, 0, -38, 14); g.save(); g.clip(body); F(E(3, -36, 5, 10), bel); for (const y of [-46, -40]) L(SP(`M-8,${y} l4,1`), furd, 1.2); g.restore();
  F(SP('M-9,-30 L9,-30 L9,-27 L-9,-27Z'), '#3a2414'); V(E(0, -28.5, 1.8, 1.6), '#e8c040', 0, -28, 2, .7);
  bt(legB(3, -28, 14, 13, 3.8, 3.2, 2.8, o, 0, fur, .6), boot);
  g.save(); g.translate(3, -60); g.rotate(m === 3 ? -.1 : m === 4 ? -.26 : Math.sin(o.t * 2.4) * .05);
  V(PL([-8, -3, -8, -14, -2, -7]), fur, -6, -7, 5, 1.2); V(PL([3, -8, 8, -14, 9, -3]), fur, 6, -8, 5, 1.2); F(PL([-7, -5, -7, -11, -4, -7]), '#f4a8b0');
  const hd = E(1, 0, 9.4, 8.4); V(hd, fur, 1, 0, 10); for (const y of [-6, -4]) L(SP(`M-3,${y} l3,1.6 l3,-1.6`), furd, 1.1);
  V(E(5, 4, 5, 3.6), bel, 5, 4, 5, 1); F(SP('M7,1.6 L10,1.6 L8.6,3.4Z'), '#e86a8a');
  eyesX(o, fur, [[0, -1, 2.6, 1], [6.4, -1.2, 2.2, -1]], 'slit', '#9ad83a');
  mouthX(o, 7, 5.4, 4, 'smirk'); L(SP('M9,4 l7,-2 M9,4.6 l7,1 M9,5.2 l6,3'), '#fff', .7);
  g.save(); g.rotate(-.12); V(SP('M-14,-6 Q0,-12 16,-6 Q2,-2 -14,-6Z'), '#2a2a3a', 1, -6, 14, 1.4); V(SP('M-7,-7 Q-6,-16 2,-16 Q9,-16 9,-7Z'), '#2a2a3a', 1, -11, 9, 1.4); F(SP('M-7,-9 L9,-9 L9,-7 L-7,-7Z'), '#c8302a');
  const pw = Math.sin(o.t * 3) * 2; V(SP(`M-4,-12 Q-16,-22 ${-24 + pw},-14 Q-14,-12 -6,-8Z`), '#f4f2ec', -12, -13, 9, 1.1); g.restore();
  g.restore();
  const hp = lunge ? [16 + lunge * 6, -46] : up ? [0, -58] : [10, -36];
  armTo(5, -48, hp[0], hp[1], 8, 8, 2.6, 2.2, 2, fur, up ? -1 : 1);
  g.save(); g.translate(hp[0], hp[1]); g.rotate(lunge ? Math.PI / 2 : up ? -.7 : 2.4); L(SP('M0,0 L0,-26'), '#9aa0ac', 1.6); L(SP('M0,0 L0,-26'), '#eef3fb', .8); L(SP('M-3,0 Q0,4 3,0'), '#e8c040', 1.4); L(SP('M0,0 L0,4'), '#3a2414', 1.8); g.restore();
  V(E(hp[0], hp[1], 2.4, 2.4), fur, hp[0], hp[1], 2.4, 1);
  g.restore();
}

function biancaneveD(o) {                                       // Biancaneve: capelli neri a caschetto col fiocco rosso, pelle bianca come la neve, labbra rosse, corpetto blu con le maniche a sbuffo rosse e blu, gonna gialla, colletto alto bianco, mela rossa in mano, un uccellino azzurro sulla spalla
  const blue = '#2a4aa8', yel = '#f2d860', sk = '#fbeee4', hair = '#1a1424', u = o.u, m = o.mood, w = o.walking ? 1 : 0, thr = u < 0 ? -u : 0, cast = m === 2 || m === 3;
  const b = bobOf(o, 1.8), sw = (w ? Math.sin(o.ph) * 2.4 : 0) + Math.sin(o.t * 1.8);
  g.save(); g.translate(0, b);
  const shoe = f => V(E(f[0] + 2, f[1] - 1.4, 3.6, 1.8), '#e8d040', f[0] + 2, f[1] - 1.4, 3, 1);
  shoe(legB(-3, -36, 17, 17, 2.6, 2.2, 2, o, Math.PI, dk(sk, .08), .5));
  const hb = limb(-6, -72, 1.8 + Math.sin(o.t * 1.4) * .05, 10, -.4, 10, 2.4, 2, 1.8, dk(sk, .06)); V(E(hb[0], hb[1], 2, 2), dk(sk, .06), hb[0], hb[1], 2, .9);
  shoe(legB(3, -36, 17, 17, 2.8, 2.4, 2.2, o, 0, sk, .5));
  const sk2 = SP(`M-7,-58 Q-14,-34 ${-17 + sw},-8 L${17 + sw},-8 Q14,-34 7,-58Z`); V(sk2, yel, 0, -34, 30); g.save(); g.clip(sk2); for (const x of [-8, 0, 8]) L(SP(`M${x * .4},-56 Q${x},-30 ${x * 1.4 + sw},-8`), dk(yel, .2), 1.1); g.restore();
  const bod = SP('M-7,-74 Q0,-76 7,-74 L8,-58 L-8,-58Z'); V(bod, blue, 0, -66, 10, 1.6); L(SP('M0,-74 L0,-60'), '#d02a2a', 1.6);
  for (const s of [-1, 1]) { V(E(s * 7, -72, 4.4, 4), '#3a5ac8', s * 7, -72, 4, 1.2); L(SP(`M${s * 7 - 2},-75 l1,6 M${s * 7 + 1.4},-75 l-.6,6`), '#d02a2a', 1.2); }
  V(SP('M-9,-76 Q-12,-84 -6,-88 L-3,-78 L3,-78 L6,-88 Q12,-84 9,-76Z'), '#fafaf6', 0, -82, 8, 1.2);
  g.save(); g.translate(1, -88); g.rotate(m === 3 ? -.1 : m === 4 ? -.24 : Math.sin(o.t * 1.6) * .04);
  V(SP('M-9,6 Q-12,-10 0,-13 Q12,-13 11,-2 Q11,6 9,7 L8,-2 Q4,-8 -3,-7 Q-6,-2 -5,7Z'), hair, 0, -3, 12, 1.6);
  const face = SP('M-6,-5 Q-6,-11 1,-11 Q8,-11 8,-4 Q8,3 5,6 Q2,8 -1,7 Q-5,4 -6,-5Z'); V(face, sk, 1, -2, 11);
  V(SP('M-6,-6 Q-2,-12 4,-10 Q8,-10 9,-5 Q4,-9 0,-7 Q-3,-6 -6,-4Z'), hair, 1, -8, 8, 1.2);
  V(SP('M-4,-11 Q-8,-16 -11,-12 Q-8,-10 -4,-10 Q-2,-15 2,-15 Q2,-12 -3,-10Z'), '#d02a2a', -4, -12, 6, 1.1);
  F(E(-2.4, 2, 2, 1.2), 'rgba(240,110,130,.4)');
  eyesX(o, sk, [[.6, -2, 2.4, 1], [6.2, -2.2, 2, -1]], 'lashes', '#6a4a2a'); browsX(o, [[.6, -6, 5, 1], [6.2, -6.2, 4, -1]], hair, 1.2, 'arch');
  L(SP('M5.6,-.6 Q7.6,2 5.8,3'), dk(sk, .2), 1); mouthX(o, 3.4, 4.6, 4.4, 'smile', { lips: '#d02a3a' });
  g.restore();
  g.save(); g.translate(-8, -82 + Math.abs(Math.sin(o.t * 5)) * -1); const flap = Math.sin(o.t * 14) * .5;
  V(E(0, 0, 4, 3), '#4ab0e8', 0, 0, 4, 1); V(E(3, -2, 2.4, 2.2), '#4ab0e8', 3, -2, 2.4, .9); F(E(3.6, -2.4, .7, .7), INK); V(PL([5, -2, 7, -1.4, 5, -1]), '#f2b03a', 6, -1.6, 1.4, .5); V(SP(`M-1,-1 Q-5,${-5 + flap * 4} -6,-1Z`), '#2a8ac8', -3, -2, 3, .8); F(SP('M-4,0 L-7,2 L-4,1.6Z'), '#2a8ac8'); g.restore();
  const hp = thr ? [16 + thr * 4, -78] : cast ? [12, -86] : [11, -56];
  armTo(6, -72, hp[0], hp[1], 10, 10, 2.4, 2, 1.8, sk, cast ? -1 : 1);
  if (!thr) { if (cast) glowB(hp[0], hp[1] - 4, 14, 'rgba(160,255,170,.5)'); V(E(hp[0], hp[1] - 4, 4.4, 4.2), '#d8202a', hp[0], hp[1] - 4, 4.4, 1.2); L(SP(`M${hp[0]},${hp[1] - 8} l.6,-3`), '#5a3a1a', 1.2); V(E(hp[0] + 2, hp[1] - 10, 2, 1, -.5), '#4ab84a', hp[0] + 2, hp[1] - 10, 2, .6); F(E(hp[0] - 1.6, hp[1] - 5.6, 1.2, 1.4), 'rgba(255,255,255,.6)'); }
  V(E(hp[0], hp[1], 2, 2), sk, hp[0], hp[1], 2, .9);
  if (cast) for (let i = 0; i < 5; i++) { const k = (o.t + i / 5) % 1; g.save(); g.globalAlpha = 1 - k; F(SP(`M${-14 + i * 7},${-10 - k * 40} l1.4,-1.4 a1.4,1.4 0 0 1 2,2 l-3.4,3.4 l-3.4,-3.4 a1.4,1.4 0 0 1 2,-2Z`), '#f07a9a'); g.restore(); }
  g.restore();
}

function pinocchioD(o) {                                        // Pinocchio: burattino di legno con le giunture a pallina, calzoncini rossi, camicina gialla, colletto bianco, cappello a cono, guance dipinte; il naso si allunga quando colpisce
  const wood = '#e0a868', wd = dk(wood, .25), red = '#d0402a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, poke = u < 0 ? -u : 0, up = u > 0 ? u : 0;
  const b = w ? -Math.abs(Math.sin(o.ph)) * 3.6 : Math.sin(o.t * 3) * .6, jerk = w ? Math.sin(o.ph * 2) * .06 : 0;
  const shoe = f => V(SP(`M${f[0] - 3},${f[1] - 4} L${f[0] + 3},${f[1] - 4} Q${f[0] + 9},${f[1] - 3} ${f[0] + 9},${f[1] + 1} L${f[0] - 3},${f[1] + 1}Z`), '#5a3420', f[0] + 2, f[1] - 2, 6, 1.2);
  const ball = (x, y, r = 2.2) => V(E(x, y, r, r), wd, x, y, r, .9);
  g.save(); g.translate(0, b); g.rotate(jerk);
  { const f = legB(-3, -30, 14, 14, 2.4, 2.4, 2.4, o, Math.PI, wd, .7); shoe(f); }
  const hb = limb(-6, -54, 1.9 + (w ? Math.sin(o.ph) * .7 : 0), 9, -.2, 9, 2.2, 2.2, 2.2, wd); ball(hb[0], hb[1], 2.4);
  V(SP('M-8,-34 L8,-34 L9,-26 L-9,-26Z'), red, 0, -30, 9, 1.4); for (const s of [-1, 1]) L(SP(`M${s * 5},-56 L${s * 4},-34`), red, 2.2);
  const sh = SP('M-7,-56 Q0,-58 7,-56 L8,-34 L-8,-34Z'); V(sh, '#f2d040', 0, -45, 12, 1.4); V(SP('M-6,-57 L0,-52 L6,-57 L4,-59 L-4,-59Z'), '#fafaf6', 0, -56, 5, 1); for (const y of [-50, -44, -38]) V(E(1, y, 1.2, 1.2), red, 1, y, 1.2, .5);
  { const f = legB(3, -30, 14, 14, 2.4, 2.4, 2.4, o, 0, wood, .7); shoe(f); ball(3, -16 + (w ? 0 : 0), 0); }
  g.save(); g.translate(2, -66); g.rotate(m === 3 ? -.06 : m === 4 ? -.24 : Math.sin(o.t * 2.6) * .05);
  const face = E(1, 0, 8.6, 8.8); V(face, wood, 1, 0, 9); L(SP('M-4,6 Q0,8 4,6'), wd, .7); F(E(-3, 3, 2, 2), 'rgba(230,80,80,.6)'); F(E(6.4, 3, 1.6, 1.6), 'rgba(230,80,80,.6)');
  const nl = 9 + poke * 26 + (m === 3 ? 4 : 0); V(SP(`M6,0 L${6 + nl},-.4 Q${7 + nl},1 ${6 + nl},2 L6,3Z`), wood, 6 + nl / 2, 1, nl / 2, 1.2); if (poke > .5) { L(SP(`M${6 + nl * .6},-.4 l2,-5 M${6 + nl * .6 + 1},-3 l3,-1`), '#4a9a3a', 1.2); V(E(6 + nl * .6 + 4, -5, 2, 1.2, -.4), '#5ab84a', 6 + nl * .6 + 4, -5, 2, .6); }
  eyesX(o, wood, [[-1, -2.4, 2.4, 1], [5, -2.6, 2, -1]], 'almond', '#3a6ab8'); browsX(o, [[-1, -6.2, 4, 1], [5, -6.4, 3.4, -1]], '#3a2414', 1.4, 'arch');
  mouthX(o, 3, 5.4, 4.4, 'grin');
  V(SP('M-9,-4 Q-10,-10 -6,-10 L4,-10 L-2,-30 Q-4,-24 -8,-14Z'), '#f4f2ec', -4, -14, 10, 1.4); V(E(-2, -30, 2.4, 2.4), red, -2, -30, 2.4, .8);
  V(SP('M-9,-4 Q-10,-10 -4,-11 L3,-10 Q-2,-8 -6,-3Z'), '#3a2414', -4, -7, 6, 1);
  g.restore();
  const hp = poke ? [12, -52] : up ? [8, -60] : [10, -40];
  armTo(5, -54, hp[0], hp[1], 9, 9, 2.2, 2.2, 2.2, wood, -1); ball(hp[0], hp[1], 2.6); ball(5, -54, 2.4);
  g.restore();
}

function merlinoD(o) {                                          // Mago Merlino: vecchio alto e curvo, tunica blu a stelle e lune, barba bianca lunghissima, cappello a punta storto, occhialini tondi, bastone col cristallo che si accende, il gufo sulla spalla
  const robe = '#2a4ab8', robe2 = '#1a2a7a', sk = '#f2d4c0', brd = '#f4f2ec', u = o.u, m = o.mood, w = o.walking ? 1 : 0, cast = m === 2 || m === 3 || u !== 0;
  const b = bobOf(o, 1.8), sw = (w ? Math.sin(o.ph) * 2.4 : 0) + Math.sin(o.t * 1.6);
  g.save(); g.translate(0, b);
  const hb = limb(-7, -84, 1.8 + Math.sin(o.t * 1.4) * .05, 13, -.4, 12, 3.2, 2.6, 2.2, robe2);
  const gp = SP(`M-9,-88 Q-14,-60 ${-19 + sw},-2 L${19 + sw},-2 Q14,-60 9,-88Z`); V(gp, robe, 0, -46, 44);
  g.save(); g.clip(gp); for (const [x, y, r] of [[-6, -70, 1.6], [6, -56, 2], [-10, -36, 1.8], [8, -24, 1.6], [-2, -14, 2.2], [10, -42, 1.4]]) F(SP(`M${x},${y - r * 2} L${x + r * .5},${y - r * .5} L${x + r * 2},${y} L${x + r * .5},${y + r * .5} L${x},${y + r * 2} L${x - r * .5},${y + r * .5} L${x - r * 2},${y} L${x - r * .5},${y - r * .5}Z`), '#f2d860');
  for (const [x, y] of [[0, -40], [-6, -26]]) { F(E(x, y, 3, 3), '#f2d860'); F(E(x + 1.4, y - 1, 2.6, 2.6), robe); } F(SP(`M${-22 + sw},-6 L${22 + sw},-6 L${22 + sw},-2 L${-22 + sw},-2Z`), '#f2d860'); g.restore();
  V(SP('M-10,-90 Q0,-94 10,-90 L11,-82 L-11,-82Z'), robe2, 0, -86, 10, 1.4);
  g.save(); g.translate(2, -100); g.rotate(m === 3 ? -.08 : m === 4 ? -.22 : Math.sin(o.t * 1.4) * .03);
  const face = SP('M-7,-6 Q-7,-13 1,-13 Q9,-13 9,-5 Q9,3 6,7 L-5,7 Q-7,2 -7,-6Z'); V(face, sk, 1, -3, 12);
  const bw = Math.sin(o.t * 1.8) * 1.6 + (w ? Math.sin(o.ph) * 2 : 0);
  const bd = SP(`M-8,-2 Q-3,3 2,2 Q8,3 11,-2 Q13,14 10,30 Q${8 + bw},44 ${5 + bw},54 Q${1 + bw},44 -1,36 Q-6,24 -8,-2Z`); V(bd, brd, 2, 22, 24, 1.6); g.save(); g.clip(bd); for (let i = 0; i < 5; i++) L(SP(`M${-6 + i * 3.4},4 Q${-4 + i * 3 + bw * .4},26 ${-2 + i * 2 + bw},50`), '#c8ccd8', .9); g.restore();
  V(SP('M-3,1 Q2,-1 4,1 Q7,-1 11,1 Q11,5 7,4 Q4,3 2,4 Q-2,5 -3,1Z'), brd, 4, 2, 7, 1.1);
  for (const x of [1, 7]) { L(E(x, -4, 2.8, 2.6), '#c8a050', 1.2); F(E(x, -4, 2.4, 2.2), 'rgba(220,240,255,.35)'); } L(SP('M3.8,-4 L4.2,-4'), '#c8a050', 1.2);
  eyesX(o, sk, [[1, -4, 1.8, 1], [7, -4.2, 1.6, -1]], 'beady'); browsX(o, [[1, -8, 5, 1], [7, -8.2, 4, -1]], brd, 2.2, 'bushy');
  V(SP('M6,-3 Q11,0 8,3 L6,2Z'), dk(sk, .06), 8, 0, 3, 1); if (m === 3) mouthX(o, 4, 4, 4, 'oh');
  const tip = Math.sin(o.t * 1.6) * 3; V(SP(`M-11,-9 Q0,-14 13,-9 Q8,-22 2,-34 Q${-6 + tip},-46 ${-14 + tip},-44 Q-6,-38 -6,-26 Q-8,-16 -11,-9Z`), robe, 0, -22, 18, 1.6); V(SP('M-13,-8 Q0,-12 15,-8 Q0,-4 -13,-8Z'), robe2, 1, -8, 14, 1.2);
  F(SP('M2,-24 L3,-21 L6,-21 L3.6,-19 L4.6,-16 L2,-18 L-.6,-16 L.4,-19 L-2,-21 L1,-21Z'), '#f2d860');
  g.restore();
  g.save(); g.translate(-10, -90); const hb2 = Math.sin(o.t * 2) * .1; g.rotate(hb2);
  V(E(0, -6, 6, 7), '#8a6a4a', 0, -6, 6, 1.2); V(E(1, -12, 5, 4.4), '#8a6a4a', 1, -12, 5, 1.1); V(PL([-3, -15, -4, -19, -1, -16]), '#8a6a4a', -2, -16, 2, .8); V(PL([4, -16, 5, -19, 6, -15]), '#8a6a4a', 5, -16, 2, .8);
  for (const x of [-1, 3.4]) { F(E(x, -12, 2, 2), '#fff0a0'); F(E(x, -12, 1, 1), INK); } V(PL([1, -10, 2.4, -10, 1.6, -8]), '#e8a83a', 1.6, -9, 1.4, .5); F(E(0, -4, 3.4, 4), '#c8a888'); g.restore();
  const ra = cast ? -1.4 : 1.2 - (w ? Math.sin(o.ph) * .15 : 0);
  const h = limb(8, -84, ra, 13, cast ? .3 : -.9, 12, 3.4, 2.8, 2.4, robe);
  g.save(); g.translate(h[0], h[1]); g.rotate(cast ? .3 : .06); L(SP('M0,30 L0,-36'), '#3a2414', 3.6); L(SP('M0,30 L0,-36'), '#9a6a3a', 2); L(SP('M0,-36 Q-6,-42 -3,-48 M0,-36 Q6,-42 3,-48'), '#7a5a3a', 2);
  if (cast) glowB(0, -44, 24, 'rgba(140,200,255,.7)'); V(SP('M0,-52 L4,-44 L0,-38 L-4,-44Z'), cast ? '#c8f0ff' : '#8ac8f0', 0, -45, 5, 1.2); g.restore();
  V(E(h[0], h[1], 2.6, 2.6), sk, h[0], h[1], 2.6, 1);
  if (m === 3) for (let i = 0; i < 6; i++) { const k = (o.t * 1.6 + i / 6) % 1, a = i * 1.05; F(E(h[0] + 8 + k * 40 + Math.cos(a) * 4, h[1] - 44 + Math.sin(a + o.t * 3) * 8, 1.6, 1.6), `rgba(200,230,255,${1 - k})`, '#8ac8ff'); }
  g.restore();
}

function aliceD(o) {                                            // Alice: capelli biondi lunghi col cerchietto nero, vestito giallo col grembiule bianco, calze a righe, scarpette nere; gioca col fenicottero da croquet come mazza; quando cresce diventa enorme
  const dr = '#f2c84a', sk = '#f8dcc4', hair = '#f6d870', u = o.u, m = o.mood, w = o.walking ? 1 : 0, swg = u < 0 ? -u : 0, up = u > 0 ? u : 0;
  const b = bobOf(o, 2), sw = (w ? Math.sin(o.ph) * 2 : 0) + Math.sin(o.t * 2) * .8;
  g.save(); g.translate(0, b);
  V(SP(`M-4,-80 Q-14,-72 -14,-54 Q-15,-44 ${-12 + sw * .3},-38 Q-8,-50 -6,-64Z`), hair, -10, -60, 12, 1.4);
  const sh = (f, col) => V(SP(`M${f[0] - 3},${f[1] - 3} L${f[0] + 5},${f[1] - 3} Q${f[0] + 7},${f[1] + 1} ${f[0] + 4},${f[1] + 1} L${f[0] - 3},${f[1] + 1}Z`), col, f[0] + 1, f[1] - 1, 4, 1);
  const stripes = (hx, off, col) => { const f = legB(hx, -34, 16, 16, 2.8, 2.4, 2.1, o, off, col, .6); return f; };
  const f1 = stripes(-3, Math.PI, '#e8e4f0'); sh(f1, '#1e1a2a');
  const hb = limb(-6, -68, 1.9 + Math.sin(o.t * 1.6) * .05 + (w ? Math.sin(o.ph) * .4 : 0), 10, -.3, 9, 2.4, 2, 1.8, dk(dr, .2)); V(E(hb[0], hb[1], 2, 2), dk(sk, .06), hb[0], hb[1], 2, .9);
  const dp = SP(`M-7,-70 Q0,-72 7,-70 L8,-56 Q14,-44 ${16 + sw},-32 L${-16 + sw},-32 Q-12,-44 -8,-56Z`); V(dp, dr, 0, -50, 24);
  V(SP(`M-5,-62 L5,-62 L${9 + sw},-34 L${-8 + sw},-34Z`), '#fafaf6', 0, -48, 12, 1.2); L(SP('M-5,-62 L-7,-70 M5,-62 L7,-70'), '#fafaf6', 2); F(SP(`M${-16 + sw},-33 L${16 + sw},-33 L${16 + sw},-31 L${-16 + sw},-31Z`), '#fafaf6');
  const f2 = stripes(3, 0, '#f4f2ec'); sh(f2, '#1e1a2a');
  for (const f of [f1, f2]) { const hx = f === f1 ? -3 : 3; for (let k = .55; k < 1; k += .14) { const x = hx + (f[0] - hx) * k, y = -34 + (f[1] + 34) * k; L(SP(`M${x - 2.4},${y} L${x + 2.4},${y}`), '#2a2a3a', 1.6); } }
  for (const s of [-1, 1]) V(E(s * 7, -68, 4, 3.4), lt(dr, .15), s * 7, -68, 4, 1.1);
  g.save(); g.translate(1, -82); g.rotate(m === 3 ? -.1 : m === 4 ? -.24 : Math.sin(o.t * 1.8) * .04);
  const face = SP('M-6,-5 Q-6,-12 1,-12 Q8,-12 8,-5 Q8,2 5,6 Q2,9 -1,8 Q-5,5 -6,-5Z'); V(face, sk, 1, -2, 11);
  V(SP('M-8,8 Q-11,-10 0,-14 Q10,-15 10,-6 Q6,-10 1,-9 Q-3,-10 -5,-5 Q-6,2 -5,8Z'), hair, 0, -5, 11, 1.4);
  L(SP('M-7,-9 Q1,-15 9,-9'), '#1e1a2a', 2.6);
  F(E(-2.4, 2, 2, 1.2), 'rgba(250,120,140,.4)');
  eyesX(o, sk, [[.6, -2.4, 2.8, 1], [6.2, -2.6, 2.3, -1]], 'almond', '#3a8ad8'); browsX(o, [[.6, -6.6, 5, 1], [6.2, -6.8, 4, -1]], dk(hair, .35), 1.1, 'arch');
  L(SP('M5.6,-.6 Q7.6,2 5.8,3'), dk(sk, .2), 1); mouthX(o, 3.4, 5, 4.4, m === 2 ? 'pout' : 'smile');
  g.restore();
  const hp = swg ? [18, -46] : up ? [-2, -84] : [10, -50];
  armTo(6, -68, hp[0], hp[1], 10, 9, 2.4, 2, 1.8, dr, up ? -1 : 1);
  g.save(); g.translate(hp[0], hp[1]); g.rotate(swg ? 2.2 + swg * .5 : up ? -.6 : 2.9);
  const pk = '#f47aa0'; L(SP('M0,4 Q2,-14 0,-30'), dk(pk, .5), 4.4); L(SP('M0,4 Q2,-14 0,-30'), pk, 2.8); V(E(-1, 10, 4.6, 7), pk, -1, 10, 6, 1.2); L(SP('M-2,16 l-1,8 M1,16 l1,8'), '#e86a3a', 1);
  g.save(); g.translate(0, -32); V(E(0, 0, 3, 2.6), pk, 0, 0, 3, 1); V(SP('M2,-1 Q7,0 7,4 L4,4 Q4,1 2,1Z'), '#2a2a2a', 4, 1, 3, .8); F(E(-.6, -1, .7, .7), INK); g.restore(); g.restore();
  V(E(hp[0], hp[1], 2, 2), sk, hp[0], hp[1], 2, .9);
  if (swg > .4) { g.save(); g.globalAlpha = .6; L(SP(`M${hp[0] - 6},${hp[1] - 20} Q${hp[0] + 26},${hp[1] - 6} ${hp[0] + 20},${hp[1] + 26}`), '#ffffff', 3); g.restore(); F(E(hp[0] + 30, -4, 4, 4), '#d02a2a'); }
  g.restore();
}
Object.assign(DRAW, { peterpan: peterpanD, cappuccetto: cappuccettoD, robinhood: robinhoodD, gattostivali: gattostivaliD, biancaneve: biancaneveD, pinocchio: pinocchioD, merlino: merlinoD, alice: aliceD });
// ---------- gruppo 14: i buoni (4) ----------
function wendyD(o) {                                            // Wendy: camicia da notte azzurra lunga fino ai piedi, fiocco blu grande nei capelli castani, pantofole, libro di storie aperto che brilla; tira il ditale (il "bacio" di Peter)
  const nd = '#a8d4f2', nd2 = '#7ab0e0', sk = '#f8dcc4', hair = '#8a5a2a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, thr = u < 0 ? -u : 0, cast = m === 2 || m === 3;
  const b = bobOf(o, 1.8), sw = (w ? Math.sin(o.ph) * 2 : 0) + Math.sin(o.t * 1.8);
  g.save(); g.translate(0, b);
  const sl = f => V(E(f[0] + 2, f[1] - 1.4, 3.6, 2), '#f4a0b8', f[0] + 2, f[1] - 1.4, 3, 1);
  sl(legB(-3, -30, 15, 14, 2.4, 2, 1.8, o, Math.PI, dk(sk, .08), .5)); sl(legB(3, -30, 15, 14, 2.6, 2.2, 2, o, 0, sk, .5));
  V(SP(`M-4,-84 Q-12,-76 -12,-64 Q-12,-56 ${-10 + sw * .3},-52 Q-7,-62 -5,-72Z`), hair, -8, -68, 10, 1.4);
  const hb = limb(-6, -66, 1.2 + Math.sin(o.t * 1.4) * .05, 10, -1.3, 9, 2.4, 2, 1.8, dk(nd, .15));
  const gp = SP(`M-7,-70 Q0,-72 7,-70 Q12,-40 ${15 + sw},-8 Q${8 + sw},-6 ${0 + sw},-8 Q${-8 + sw},-6 ${-15 + sw},-8 Q-12,-40 -7,-70Z`); V(gp, nd, 0, -40, 34);
  g.save(); g.clip(gp); for (const x of [-6, 0, 6]) L(SP(`M${x * .4},-66 Q${x},-36 ${x * 1.6 + sw},-8`), nd2, 1); L(SP(`M${-16 + sw},-12 Q${sw},-9 ${16 + sw},-12`), '#fafaf6', 2); g.restore();
  V(SP('M-6,-72 Q0,-68 6,-72 L5,-66 Q0,-64 -5,-66Z'), '#fafaf6', 0, -69, 6, 1);
  g.save(); g.translate(hb[0] + 4, hb[1] - 4); g.rotate(-.2); const op = cast ? .5 : .15;
  if (cast) glowB(0, -2, 18, 'rgba(255,240,160,.6)');
  V(SP(`M0,0 L-9,${-3 - op * 4} L-9,7 L0,9Z`), '#c8402a', -5, 3, 7, 1.2); V(SP(`M0,0 L9,${-3 - op * 4} L9,7 L0,9Z`), '#c8402a', 5, 3, 7, 1.2);
  F(SP(`M0,1 L-8,${-2 - op * 4} L-8,6 L0,8Z`), '#fafaf0'); F(SP(`M0,1 L8,${-2 - op * 4} L8,6 L0,8Z`), '#fafaf0'); for (const y of [1, 3, 5]) { L(SP(`M-6,${y} l4,.6 M2,${y + .6} l4,-.6`), '#8a8a9a', .6); }
  if (cast) for (let i = 0; i < 4; i++) { const k = (o.t * 1.2 + i / 4) % 1; g.save(); g.globalAlpha = 1 - k; F(SP(`M${-4 + i * 3},${-4 - k * 22} l1,-2.4 l1,2.4 l-1,2.4Z`), '#fff4a0', '#ffd84a'); g.restore(); } g.restore();
  V(E(hb[0], hb[1], 2, 2), dk(sk, .06), hb[0], hb[1], 2, .9);
  g.save(); g.translate(1, -82); g.rotate(m === 3 ? -.1 : m === 4 ? -.24 : Math.sin(o.t * 1.7) * .04);
  const face = SP('M-6,-5 Q-6,-12 1,-12 Q8,-12 8,-5 Q8,2 5,6 Q2,9 -1,8 Q-5,5 -6,-5Z'); V(face, sk, 1, -2, 11);
  V(SP('M-8,5 Q-11,-10 0,-14 Q10,-15 10,-6 Q6,-10 2,-9 Q-2,-8 -5,-4 Q-6,0 -5,6Z'), hair, 0, -5, 11, 1.4);
  V(SP('M-4,-13 Q-12,-20 -14,-11 Q-12,-8 -4,-11 Q-2,-18 6,-19 Q6,-12 -3,-11Z'), '#3a6ac8', -4, -14, 7, 1.2); V(E(-3.4, -12, 2, 2), '#2a4aa8', -3, -12, 2, .7);
  F(E(-2.4, 2, 2, 1.2), 'rgba(250,120,140,.4)');
  eyesX(o, sk, [[.6, -2.4, 2.6, 1], [6.2, -2.6, 2.2, -1]], 'almond', '#3a7ad8'); browsX(o, [[.6, -6.4, 5, 1], [6.2, -6.6, 4, -1]], hair, 1.2, 'arch');
  L(SP('M5.6,-.6 Q7.6,2 5.8,3'), dk(sk, .25), 1); mouthX(o, 3.4, 5, 4.4, cast ? 'oh' : 'smile');
  g.restore();
  const hp = thr ? [16 + thr * 4, -74] : u > 0 ? [0, -78] : [10, -48];
  armTo(5, -66, hp[0], hp[1], 10, 9, 2.4, 2, 1.8, nd, u > 0 ? -1 : 1);
  if (thr) for (let i = 0; i < 2; i++) { const x = hp[0] + 8 + i * 12 * thr, y = hp[1] - 4 - i * 3; V(SP(`M${x - 2.4},${y + 2} L${x - 2},${y - 2} Q${x},${y - 4} ${x + 2},${y - 2} L${x + 2.4},${y + 2}Z`), '#c8ccd8', x, y, 3, .8); }
  V(E(hp[0], hp[1], 2, 2), sk, hp[0], hp[1], 2, .9);
  g.restore();
}

function giglioD(o) {                                           // Giglio Tigrato: principessa delle praterie, trecce nere lunghe, fascia di perline con una piuma, tunica di pelle con le frange e i disegni, mocassini, arco corto; velocissima
  const lea = '#c89060', lea2 = dk(lea, .25), sk = '#d89a70', hair = '#1a1218', u = o.u, m = o.mood, w = o.walking ? 1 : 0, draw = u > 0 ? u : 0;
  const b = bobOf(o, 2.4);
  g.save(); g.translate(0, b); g.rotate(w ? .06 : 0);
  const moc = f => V(SP(`M${f[0] - 3},${f[1] - 3} L${f[0] + 4},${f[1] - 3} Q${f[0] + 8},${f[1] - 2} ${f[0] + 8},${f[1] + 1} L${f[0] - 3},${f[1] + 1}Z`), '#a87040', f[0] + 2, f[1] - 1, 5, 1.1);
  moc(legB(-3, -40, 19, 18, 3, 2.4, 2, o, Math.PI, dk(sk, .12), .65));
  const tun = SP('M-8,-74 Q0,-78 8,-74 Q10,-58 9,-44 L11,-36 L-11,-36 L-9,-44 Q-10,-58 -8,-74Z'); V(tun, lea, 0, -56, 20);
  g.save(); g.clip(tun); F(SP('M-12,-50 L12,-50 L12,-46 L-12,-46Z'), '#c8302a'); for (let x = -10; x < 12; x += 4) { F(PL([x, -50, x + 2, -53, x + 4, -50]), '#2a8ad8'); F(PL([x, -46, x + 2, -43, x + 4, -46]), '#f2c43a'); } g.restore();
  for (let x = -10; x <= 10; x += 2.4) L(SP(`M${x},-36 l${Math.sin(o.t * 4 + x) * .8},5`), lea2, 1.2);
  moc(legB(3, -40, 19, 18, 3.2, 2.6, 2.2, o, 0, sk, .65));
  g.save(); g.translate(2, -86); g.rotate(m === 4 ? -.24 : Math.sin(o.t * 2.2) * .04 - draw * .05);
  for (const s of [-1, 1]) { const bw = Math.sin(o.t * 3 + s) * 1.2 + (w ? Math.sin(o.ph) * 2 : 0); const br = SP(`M${s * 5 - 2},2 Q${s * 6 - 2 + bw},14 ${s * 5 - 2 + bw},26 L${s * 3 - 2 + bw},26 Q${s * 3 - 2},12 ${s * 3 - 2},2Z`); V(br, hair, s * 5, 14, 6, 1.2); for (let y = 6; y < 24; y += 4) L(SP(`M${s * 3.4 - 2 + bw * y / 26},${y} l2,1.4`), '#4a3a4a', .8); V(E(s * 4.2 - 2 + bw, 24, 1.8, 1.4), '#c8302a', s * 4, 24, 1.6, .6); }
  const face = SP('M-6,-5 Q-6,-12 1,-12 Q8,-12 8,-5 Q8,2 5,6 Q2,9 -1,8 Q-5,5 -6,-5Z'); V(face, sk, 1, -2, 11);
  V(SP('M-8,4 Q-10,-11 1,-13 Q10,-13 10,-5 Q5,-10 -1,-9 Q-5,-6 -5,4Z'), hair, 0, -6, 11, 1.4);
  L(SP('M-8,-7 Q1,-12 10,-7'), '#c8302a', 2.4); for (let x = -6; x < 9; x += 3) F(E(x, -8.4 - Math.sin((x + 6) / 15 * Math.PI) * 1.6, .8, .8), x % 2 ? '#f2c43a' : '#2a8ad8');
  V(SP('M-6,-8 Q-10,-20 -6,-26 Q-4,-18 -4,-9Z'), '#f4f2ec', -6, -16, 5, 1); F(SP('M-6,-24 Q-5,-20 -5,-18 L-6,-26Z'), '#3a2a2a');
  eyesX(o, sk, [[.6, -2.4, 2.4, 1], [6.2, -2.6, 2, -1]], 'almond', '#3a2a1a'); browsX(o, [[.6, -6.4, 5, 1], [6.2, -6.6, 4, -1]], hair, 1.4, 'arch');
  L(SP('M5.6,-.6 Q7.6,2 5.8,3'), dk(sk, .25), 1); mouthX(o, 3.4, 5, 4.4, draw > .5 ? 'frown' : 'smile', { lips: '#a8504a' });
  g.restore();
  const bx = 22 - draw * 2, by = -64;
  armTo(6, -72, bx, by, 9, 9, 2.6, 2.2, 1.9, sk, -1); V(E(bx, by, 2.2, 2.2), sk, bx, by, 2.2, 1);
  g.save(); g.translate(bx, by); const bend = draw * 4;
  L(SP(`M0,-20 Q${10 + bend},-10 3,0 Q${10 + bend},10 0,20`), dk('#8a5a30', .7), 5); L(SP(`M0,-20 Q${10 + bend},-10 3,0 Q${10 + bend},10 0,20`), '#c8945a', 2.6); for (const y of [-14, 14]) L(SP(`M${y > 0 ? 3 : 3},${y - 2} l2,4`), '#c8302a', 1.6); V(E(3, 0, 2.4, 3.6), '#c8302a', 3, 0, 3, .9);
  const sx = -1 - draw * 16; L(SP(`M0,-20 L${sx},0 L0,20`), '#f4f0e0', 1);
  if (draw > .05) { L(SP(`M${sx},0 L14,0`), '#6a4a2a', 1.4); V(PL([14, -2, 18, 0, 14, 2]), '#3a3a4a', 16, 0, 2, .7); F(PL([sx, 0, sx + 3, -2.4, sx + 5, 0, sx + 3, 2.4]), '#2a8ad8'); }
  g.restore();
  armTo(-4, -72, bx - 1 - draw * 16, by, 9, 9, 2.6, 2.2, 1.9, dk(sk, .1), 1); V(E(bx - 1 - draw * 16, by, 2.2, 2.2), sk, bx - 1 - draw * 16, by, 2.2, 1);
  g.restore();
}

function cappellaioD(o) {                                       // il Cappellaio Matto: cilindro enorme e storto col cartellino 10/6, capelli arancioni sparati, papillon gigante a pois, giacca verde coi rattoppi, tazza di tè in mano che lancia
  const coat = '#3a8a5a', hat = '#5a4a6a', sk = '#f8e0d0', hair = '#f2803a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, thr = u < 0 ? -u : 0;
  const b = bobOf(o, 2.6), wob = Math.sin(o.t * 2.8) * .06 + (w ? Math.sin(o.ph) * .08 : 0);
  g.save(); g.translate(0, b); g.rotate(wob * .5);
  const shoe = (f, col) => V(SP(`M${f[0] - 3},${f[1] - 4} L${f[0] + 4},${f[1] - 4} Q${f[0] + 11},${f[1] - 4} ${f[0] + 11},${f[1] + 1} L${f[0] - 3},${f[1] + 1}Z`), col, f[0] + 3, f[1] - 2, 7, 1.2);
  shoe(legB(-3, -42, 20, 20, 3.4, 2.8, 2.4, o, Math.PI, '#c8a868', .7), '#c8302a');
  const hb = limb(-7, -76, 1.6 + Math.sin(o.t * 2) * .2, 11, -.9, 10, 3, 2.6, 2.2, dk(coat, .25));
  g.save(); g.translate(hb[0], hb[1]); V(SP('M-5,-2 L5,-2 L4,4 Q0,6 -4,4Z'), '#fafaf6', 0, 1, 5, 1); L(E(6, 1, 2, 2), '#fafaf6', 1.4); F(E(0, -1.6, 4.4, 1.2), '#8a5a2a'); V(E(0, 6, 7, 1.6), '#fafaf6', 0, 6, 6, 1); g.restore();
  V(E(hb[0], hb[1], 2.4, 2.4), dk(sk, .06), hb[0], hb[1], 2.4, 1);
  const tor = SP('M-9,-78 Q0,-82 9,-78 Q12,-60 10,-46 L14,-30 L-14,-30 L-10,-46 Q-12,-60 -9,-78Z'); V(tor, coat, 0, -56, 24);
  g.save(); g.clip(tor); F(SP('M-4,-78 L4,-78 L3,-48 L-3,-48Z'), '#f2d860'); for (let y = -74; y < -50; y += 5) F(E(0, y, 1, 1), '#c8302a'); const pt = SP('M-10,-42 L-4,-43 L-4,-36 L-10,-35Z'); F(pt, '#c8508a'); L(pt, dk(coat, .5), .7); L(SP('M4,-62 L10,-60 M4,-58 L10,-56'), '#2a5a3a', 1); g.restore();
  shoe(legB(3, -42, 20, 20, 3.6, 3, 2.6, o, 0, '#e0c890', .7), '#2a6ac8');
  g.save(); g.translate(1, -78); g.rotate(Math.sin(o.t * 3) * .08); V(SP('M0,0 L-9,-5 L-10,4 Z'), '#c8302a', -6, 0, 6, 1.2); V(SP('M0,0 L9,-5 L10,4 Z'), '#c8302a', 6, 0, 6, 1.2); V(E(0, 0, 2.4, 2.2), '#a8202a', 0, 0, 2.4, 1); for (const [x, y] of [[-6, -1], [-7, 2], [6, -1], [7, 2]]) F(E(x, y, .9, .9), '#fafaf6'); g.restore();
  g.save(); g.translate(2, -90); g.rotate(m === 3 ? -.1 : m === 4 ? -.24 : wob);
  for (let i = 0; i < 6; i++) { const a = 2.4 + i * .36, l = 9 + (i % 2) * 4; V(SP(`M${Math.cos(a) * 4},${Math.sin(a) * 4 - 2} L${Math.cos(a) * l},${Math.sin(a) * l - 2} L${Math.cos(a + .3) * 5},${Math.sin(a + .3) * 5 - 2}Z`), hair, Math.cos(a) * 7, Math.sin(a) * 7, 5, 1.1); }
  const face = SP('M-6,-6 Q-6,-12 1,-12 Q9,-12 9,-5 Q9,3 6,7 Q3,10 0,9 Q-5,6 -6,-6Z'); V(face, sk, 1, -2, 12);
  eyesX(o, sk, [[.4, -2.6, 2.8, 1], [6.8, -3, 2.4, -1]], 'wide', '#4ab06a'); browsX(o, [[.4, -7, 5.4, 1], [6.8, -7.4, 4.4, -1]], hair, 1.8, 'arch');
  V(SP('M6,-1 Q12,1 8,4 L6,3Z'), dk(sk, .06), 8, 1, 3, 1); F(E(-2.6, 2, 1.8, 1.2), 'rgba(230,110,140,.5)');
  mouthX(o, 4, 5.4, 7, m === 4 ? 'oh' : 'grin');
  g.save(); g.translate(2, -10); g.rotate(-.2 + Math.sin(o.t * 2.4) * .06); V(SP('M-12,0 Q0,-3 13,0 Q0,3 -12,0Z'), dk(hat, .1), 0, 0, 12, 1.4);
  const ht = SP('M-7,-1 L-9,-26 Q0,-29 10,-26 L8,-1Z'); V(ht, hat, 0, -13, 14, 1.6); F(SP('M-7.6,-6 L8.4,-6 L8.2,-2 L-7.4,-2Z'), '#c8508a');
  g.save(); g.translate(5, -6); g.rotate(.2); V(SP('M0,-4 L9,-4 L9,4 L0,4Z'), '#fafaf0', 4, 0, 5, .9); g.fillStyle = INK; g.font = 'bold 3.6px sans-serif'; g.fillText('10/6', .6, 1.4); g.restore();
  g.restore();
  g.restore();
  const hp = thr ? [18 + thr * 4, -80] : u > 0 ? [0, -84] : [12, -56];
  armTo(6, -76, hp[0], hp[1], 11, 10, 3, 2.6, 2.2, coat, u > 0 ? -1 : 1);
  if (!thr) { g.save(); g.translate(hp[0] + 2, hp[1] - 4); V(SP('M-4,-3 L4,-3 L3,3 Q0,5 -3,3Z'), '#f4c0d8', 0, 0, 4, 1); L(E(5, 0, 1.6, 1.6), '#f4c0d8', 1.2); F(E(0, -2.6, 3.6, .9), '#8a5a2a'); for (let i = 0; i < 2; i++) { const k = (o.t * .8 + i / 2) % 1; g.save(); g.globalAlpha = (1 - k) * .6; L(SP(`M${-1 + i * 2},${-4 - k * 10} q2,-3 0,-6`), '#fafaf6', 1.2); g.restore(); } g.restore(); }
  else { const x = hp[0] + 10 + thr * 20, y = hp[1] - 6; g.save(); g.translate(x, y); g.rotate(o.t * 9); V(SP('M-4,-3 L4,-3 L3,3 Q0,5 -3,3Z'), '#f4c0d8', 0, 0, 4, 1); g.restore(); for (let i = 0; i < 4; i++) F(E(x - 6 - i * 3, y + i, 1, 1), '#c88a4a'); }
  V(E(hp[0], hp[1], 2.4, 2.4), sk, hp[0], hp[1], 2.4, 1);
  g.restore();
}

function brucaliffoD(o) {                                       // il Brucaliffo: bruco azzurro grassottello seduto sul fungo rosso a pois che cammina, occhiali a mezzaluna, pipa lunga e ricurva, anelli di fumo colorati che confondono i nemici
  const bl = '#5ab0e8', bld = dk(bl, .3), u = o.u, m = o.mood, w = o.walking ? 1 : 0, smoke = m === 2 || m === 3 || u !== 0;
  const b = w ? -Math.abs(Math.sin(o.ph)) * 2 : 0;
  for (let i = 0; i < (smoke ? 5 : 3); i++) { const k = (o.t * (smoke ? .8 : .4) + i / (smoke ? 5 : 3)) % 1; g.save(); g.globalAlpha = (1 - k) * .75; L(E(26 + k * (smoke ? 50 : 16), -96 - k * 26, 4 + k * 8, 2.6 + k * 4), ['#c8a8f0', '#a8e0f0', '#f0c8e8'][i % 3], 2.2); g.restore(); }
  g.save(); g.translate(0, b);
  for (const [x, off] of [[-10, 0], [8, Math.PI]]) { const a = w ? Math.sin(o.ph * 1.4 + off) * .4 : 0; taper(x, -14, x + Math.sin(a) * 6, 0, 3, 2.6, '#e8dcc0'); }
  const st = SP('M-8,-36 Q-10,-20 -10,-8 Q0,-4 10,-8 Q10,-20 8,-36Z'); V(st, '#f4ead4', 0, -22, 14, 1.6);
  const cap = SP('M-30,-34 Q-28,-56 0,-58 Q28,-56 30,-34 Q0,-28 -30,-34Z'); V(cap, '#d8302a', 0, -44, 30, 1.8);
  g.save(); g.clip(cap); for (const [x, y, r] of [[-18, -44, 4], [-4, -52, 3.4], [12, -46, 4.4], [22, -38, 2.6], [-24, -36, 2.4]]) F(E(x, y, r, r * .8), '#fafaf0'); g.restore();
  const wob = Math.sin(o.t * 2) * 2;
  for (let i = 4; i >= 0; i--) { const x = -18 + i * 7, y = -60 - Math.sin(i / 4 * Math.PI) * 4 - i * 3 + (i === 4 ? wob : 0); V(E(x, y, 7 - i * .2, 6.4), i % 2 ? bl : lt(bl, .06), x, y, 7, 1.6); for (const s of [-1, 1]) L(SP(`M${x + s * 2},${y + 5} l${s},4`), bld, 1.6); }
  g.save(); g.translate(12 + wob * .3, -84 + wob); g.rotate(-.2 + Math.sin(o.t * 1.6) * .05);
  V(E(0, 4, 7, 9), bl, 0, 4, 8, 1.6); F(E(2, 8, 4, 5), lt(bl, .2));
  for (const s of [-1, 1]) limb(s * 3 - 2, 2, s > 0 ? .4 : 2.6, 5, s > 0 ? -1 : 1, 4, 1.8, 1.5, 1.3, s > 0 ? bl : bld);
  g.save(); g.translate(2, -10); g.rotate(m === 4 ? -.2 : 0);
  V(E(0, 0, 8.4, 7.6), bl, 0, 0, 8); L(SP('M-2,-7 Q-6,-14 -10,-14 M2,-7 Q4,-14 8,-15'), bld, 1.4); V(E(-10, -14, 1.6, 1.6), bld, -10, -14, 1.6, .7); V(E(8, -15, 1.6, 1.6), bld, 8, -15, 1.6, .7);
  eyesX(o, bl, [[0, -1, 2.4, 1], [6, -1.2, 2, -1]], 'lidded', '#3a2a5a'); L(SP('M-2.6,1 Q0,2.6 2.6,1 M3.6,.8 Q6,2.4 8.4,.8 M2.6,1 L3.6,.8'), '#c8a050', 1.2);
  mouthX(o, 4, 4.4, 4, 'smirk');
  g.restore();
  g.save(); g.translate(8, -4); g.rotate(-.3); L(SP('M0,0 Q10,6 16,-4'), '#7a4a2a', 2.4); V(SP('M14,-4 L20,-4 L19,-10 L15,-10Z'), '#c8a050', 17, -7, 4, 1); if (smoke) glowB(17, -10, 8, 'rgba(255,170,90,.6)'); g.restore();
  g.restore();
  g.restore();
}

function lepreD(o) {                                            // la Lepre Marzolina: lepre marrone magra e scattante, orecchie lunghissime (una piegata), panciotto a quadri, papillon, orologio da taschino che penzola, salta e scalcia
  const fur = '#b8885a', fd = dk(fur, .25), bel = '#f2e2c8', u = o.u, m = o.mood, w = o.walking ? 1 : 0, kick = u < 0 ? -u : 0, hurt = m === 4;
  const jp = w ? Math.max(0, Math.sin(o.ph * 1.4)) : 0, b = -jp * 10;
  g.save(); g.translate(0, b); g.rotate(-jp * .15 + kick * -.2);
  const foot = (f, col) => V(SP(`M${f[0] - 3},${f[1] - 3} Q${f[0] + 6},${f[1] - 5} ${f[0] + 12},${f[1] - 2} Q${f[0] + 13},${f[1] + 1} ${f[0] + 9},${f[1] + 1} L${f[0] - 3},${f[1] + 1}Z`), col, f[0] + 4, f[1] - 1, 8, 1.3);
  V(E(-12, -30, 4, 4), '#fafaf6', -12, -30, 4, 1.2);
  foot(legB(-4, -30, 15, 15, 4.2, 3, 2.4, o, Math.PI, fd, .9, 1.4), fd);
  const hb = limb(-5, -56, 1.9 + (w ? Math.sin(o.ph * 1.4) * .6 : 0), 9, -.4, 8, 2.4, 2, 1.8, fd); V(E(hb[0], hb[1], 2.2, 2), fd, hb[0], hb[1], 2.2, 1);
  const body = SP('M-8,-58 Q0,-62 8,-58 Q12,-44 9,-28 L-9,-28 Q-12,-44 -8,-58Z'); V(body, fur, 0, -44, 16); g.save(); g.clip(body); F(E(3, -40, 5, 12), bel); g.restore();
  const vest = SP('M-8,-56 L-1,-56 L-2,-36 L-9,-38Z M8,-56 L2,-56 L3,-36 L9,-38Z'); V(vest, '#c8402a', 0, -46, 12, 1.2); g.save(); g.clip(vest); for (let y = -56; y < -36; y += 3) L(SP(`M-10,${y} L10,${y}`), '#f2c43a', .7); for (let x = -9; x < 10; x += 3) L(SP(`M${x},-56 L${x},-36`), '#f2c43a', .7); g.restore();
  g.save(); g.translate(5, -40); g.rotate(Math.sin(o.t * 3) * .4); L(SP('M0,0 L0,6'), '#e8c040', .8); V(E(0, 8, 2.6, 2.6), '#e8c040', 0, 8, 2.6, .8); F(E(0, 8, 1.8, 1.8), '#fafaf0'); L(SP(`M0,8 L0,6.6 M0,8 L1.2,8.4`), INK, .5); g.restore();
  V(SP('M-4,-58 L0,-56 L4,-58 L4,-54 L0,-56 L-4,-54Z'), '#2a6ac8', 0, -56, 4, .8);
  foot(legB(4, -30, 15, 15, 4.4, 3.2, 2.6, o, 0, fur, .9, 1.4), fur);
  g.save(); g.translate(3, -68); g.rotate(m === 3 ? -.1 : hurt ? -.26 : Math.sin(o.t * 3) * .05);
  const ew = Math.sin(o.t * 2.6) * .1;
  g.save(); g.translate(-3, -6); g.rotate(-.35 + ew); V(SP('M-3,0 Q-6,-14 -2,-26 Q3,-14 3,0Z'), fur, 0, -13, 6, 1.4); F(SP('M-1.4,-2 Q-3.4,-14 -1.4,-22 Q1,-14 1.4,-2Z'), '#f4b8c0'); g.restore();
  g.save(); g.translate(2, -7); g.rotate(.15 - ew); V(SP('M-3,0 Q-4,-10 0,-16 L8,-24 Q4,-12 3,0Z'), fur, 2, -10, 6, 1.4); F(SP('M-1.4,-2 Q-2,-10 0,-14 L5,-20 Q2,-10 1.4,-2Z'), '#f4b8c0'); g.restore();
  const hd = SP('M-7,-3 Q-7,-11 1,-11 Q10,-10 12,-1 Q13,6 6,8 Q-4,9 -7,-3Z'); V(hd, fur, 2, -1, 11);
  V(E(8, 3, 4.6, 3.4), bel, 8, 3, 4, 1); F(E(11.6, 1, 1.6, 1.2), '#e86a8a');
  eyesX(o, fur, [[1, -3, 2.8, 1], [6.6, -3.4, 2.2, -1]], 'wide', '#c84a2a'); browsX(o, [[1, -7, 4.4, 1], [6.6, -7.4, 3.6, -1]], fd, 1.4, 'thick');
  mouthX(o, 8, 5.6, 4, 'gap'); L(SP('M12,3 l6,-2 M12,3.6 l6,1'), '#fafaf6', .6);
  g.restore();
  const hp = kick ? [16, -54] : [10, -44];
  armTo(5, -56, hp[0], hp[1], 9, 8, 2.4, 2, 1.8, fur, 1); V(E(hp[0], hp[1], 2.2, 2), fur, hp[0], hp[1], 2.2, 1);
  if (kick) { g.save(); g.translate(2, -30); g.rotate(-1.3 * kick); taper(0, 0, 16, 0, 4.4, 3, fur); foot([16, 0], fur); g.restore(); }
  g.restore();
}

function alibabaD(o) {                                          // Alì Babà: taglialegna furbo e allegro, berretto rosso con la nappa, barbetta riccia, gilet ricamato, fusciacca, pantaloni a sbuffo, babbucce a punta, sacco di monete d'oro in spalla, pugnale ricurvo
  const vest = '#2a8a8a', pants = '#f2e8d0', sash = '#e8a020', sk = '#d8a07a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, stab = u < 0 ? -u : 0;
  const b = bobOf(o, 2.4);
  g.save(); g.translate(0, b);
  const sl = (f, col) => V(SP(`M${f[0] - 3},${f[1] - 4} L${f[0] + 4},${f[1] - 4} Q${f[0] + 10},${f[1] - 3} ${f[0] + 12},${f[1] - 7} Q${f[0] + 12},${f[1] + 1} ${f[0] + 6},${f[1] + 1} L${f[0] - 3},${f[1] + 1}Z`), col, f[0] + 3, f[1] - 2, 7, 1.2);
  g.save(); g.translate(-10, -74); g.rotate(-.3 + Math.sin(o.t * 2) * .03); V(SP('M-8,-10 Q-14,4 -10,16 Q0,22 10,16 Q12,4 6,-10Z'), '#a8865a', 0, 4, 12, 1.6); L(SP('M-7,-9 Q0,-14 6,-9'), '#5a3a1a', 2); for (const [x, y] of [[-3, -12], [0, -14], [3, -12]]) V(E(x, y, 1.8, 1.4), '#f2c43a', x, y, 2, .6); g.restore();
  sl(legB(-3, -44, 20, 19, 4.6, 3, 2.4, o, Math.PI, dk(pants, .15), .6), '#c8302a');
  const tor = SP('M-9,-80 Q0,-84 9,-80 Q11,-62 10,-46 L-10,-46 Q-11,-62 -9,-80Z'); V(tor, '#f4f0e4', 0, -62, 20);
  const vp = SP('M-9,-80 L-3,-80 L-4,-50 L-10,-48Z M9,-80 L3,-80 L4,-50 L10,-48Z'); V(vp, vest, 0, -64, 14, 1.2); g.save(); g.clip(vp); for (let y = -76; y < -50; y += 5) L(SP(`M-10,${y} q2,-2 4,0 M4,${y} q2,-2 4,0`), '#f2c43a', .9); g.restore();
  V(SP('M-11,-50 L11,-50 L11,-43 L-11,-43Z'), sash, 0, -46, 11, 1.4); V(SP(`M-8,-44 L-6,-44 L${-9 + Math.sin(o.t * 3)},-34 L${-12 + Math.sin(o.t * 3)},-36Z`), sash, -8, -40, 4, 1);
  V(SP('M-10,-44 Q-12,-36 -8,-30 L8,-30 Q12,-36 10,-44Z'), pants, 0, -38, 10, 1.4);
  sl(legB(3, -44, 20, 19, 4.8, 3.2, 2.6, o, 0, pants, .6), '#c8302a');
  g.save(); g.translate(2, -92); g.rotate(m === 3 ? -.1 : m === 4 ? -.24 : Math.sin(o.t * 2) * .04);
  const face = SP('M-6,-6 Q-6,-13 1,-13 Q8,-13 8,-5 Q8,3 5,7 Q2,9 -1,8 Q-5,5 -6,-6Z'); V(face, sk, 1, -2, 12);
  V(SP('M-6,2 Q-4,10 2,11 Q7,10 8,3 Q4,6 1,6 Q-3,6 -6,2Z'), '#2a1a14', 1, 6, 7, 1.2); for (const [x, y] of [[-3, 8], [0, 10], [4, 9]]) L(E(x, y, 1, 1), '#4a3a2a', .7);
  eyesX(o, sk, [[.6, -2.6, 2.4, 1], [6.4, -2.8, 2, -1]], 'almond', '#3a2a1a'); browsX(o, [[.6, -6.8, 5, 1], [6.4, -7, 4, -1]], '#2a1a14', 1.8, 'thick');
  V(SP('M5.6,-2 Q10,2 7,4 Q5.4,4 5,2Z'), dk(sk, .06), 7, 1, 3, 1); mouthX(o, 3.6, 4.4, 4.6, 'grin');
  V(SP('M-7,-8 Q-7,-18 1,-18 Q9,-18 9,-8 Q1,-6 -7,-8Z'), '#c8302a', 1, -12, 9, 1.4); L(SP(`M1,-18 Q-4,-20 ${-6 + Math.sin(o.t * 3) * 2},-14`), '#1a1a2a', 1.2); V(E(-6 + Math.sin(o.t * 3) * 2, -13, 1.6, 2.4), '#1a1a2a', -6, -13, 2, .6);
  g.restore();
  const hp = stab ? [20 + stab * 4, -62] : u > 0 ? [2, -80] : [12, -52];
  armTo(6, -78, hp[0], hp[1], 11, 10, 3, 2.6, 2.2, '#f4f0e4', u > 0 ? -1 : 1);
  g.save(); g.translate(hp[0], hp[1]); g.rotate(stab ? Math.PI / 2 : u > 0 ? -.6 : 2.5); V(SP('M-1.6,0 Q-3,-8 0,-16 Q3,-12 1.6,0Z'), '#dfe4ec', 0, -8, 8, 1.1); V(SP('M-4,0 L4,0 L4,2 L-4,2Z'), '#f2c43a', 0, 1, 4, .8); L(SP('M0,2 L0,6'), '#5a3a1a', 2.2); g.restore();
  V(E(hp[0], hp[1], 2.4, 2.4), sk, hp[0], hp[1], 2.4, 1);
  if (stab > .4) for (let i = 0; i < 3; i++) { const k = (o.t * 1.4 + i / 3) % 1; V(E(hp[0] - 8 - k * 14, hp[1] - 10 - k * 20, 2, 2), '#f2c43a', hp[0], hp[1], 2, .6); }
  g.restore();
}

function sinbadD(o) {                                           // Sinbad il Marinaio: robusto e abbronzato, turbante rosso con la piuma, barba nera a punta, orecchino d'oro, gilet aperto, fusciacca a righe, stivali, scimitarra larga e corda arrotolata in spalla
  const sk = '#c88a5a', tur = '#c8302a', vest = '#2a3a6a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, cut = u < 0 ? -u : 0;
  const b = bobOf(o, 2.6);
  const boot = (f, col) => V(SP(`M${f[0] - 4},${f[1] - 11} L${f[0] + 4},${f[1] - 11} L${f[0] + 4},${f[1] - 3} Q${f[0] + 11},${f[1] - 3} ${f[0] + 11},${f[1] + 1} L${f[0] - 4},${f[1] + 1}Z`), col, f[0] + 2, f[1] - 5, 9, 1.4);
  g.save(); g.translate(0, b);
  boot(legB(-5, -46, 21, 21, 5.6, 4.2, 3.6, o, Math.PI, '#e8dcc0', .55), '#3a2414');
  const hb = limb(-12, -84, 1.75 + (w ? Math.sin(o.ph) * .4 : 0), 14, -.3, 13, 5, 4.2, 3.6, dk(sk, .12)); V(E(hb[0], hb[1], 3.6, 3.4), dk(sk, .12), hb[0], hb[1], 3.6, 1.2);
  g.save(); g.translate(-8, -78); g.rotate(-.5); for (let i = 0; i < 3; i++) L(E(0, 0, 9 - i * 2.4, 6 - i * 1.6), i % 2 ? '#c8a868' : '#a8885a', 2.6); g.restore();
  const tor = SP('M-14,-86 Q0,-92 14,-86 Q17,-66 13,-48 L-13,-48 Q-17,-66 -14,-86Z'); V(tor, sk, 0, -68, 24);
  g.save(); g.clip(tor); L(SP('M-6,-82 Q0,-78 6,-82 M-4,-70 L4,-70'), dk(sk, .2), 1.2); g.restore();
  V(SP('M-14,-86 L-5,-86 L-6,-50 L-14,-48Z M14,-86 L5,-86 L6,-50 L14,-48Z'), vest, 0, -68, 16, 1.4);
  const sh = SP('M-15,-52 L15,-52 L15,-44 L-15,-44Z'); V(sh, '#f2c43a', 0, -48, 15, 1.4); g.save(); g.clip(sh); for (let x = -16; x < 16; x += 4) L(SP(`M${x},-52 L${x + 3},-44`), '#c8302a', 1.6); g.restore();
  boot(legB(5, -46, 21, 21, 5.8, 4.4, 3.8, o, 0, '#f4ead4', .55), '#4a2a1a');
  g.save(); g.translate(3, -100); g.rotate(m === 3 ? -.1 : m === 4 ? -.22 : Math.sin(o.t * 1.6) * .03);
  const face = SP('M-8,-6 Q-8,-14 1,-14 Q10,-14 10,-6 Q11,2 8,6 L-6,6 Q-8,2 -8,-6Z'); V(face, sk, 1, -4, 12);
  V(SP('M-8,0 Q-4,4 2,3 Q8,4 10,0 Q11,8 4,16 Q0,12 -4,9 Q-8,6 -8,0Z'), '#1a1214', 1, 6, 9, 1.4); L(SP('M-1,2.6 Q3,1 5,2.4 Q7,1 10,2.8'), '#1a1214', 2);
  V(E(-6, 2, 1.6, 1.6), '#f2c43a', -6, 2, 1.6, .6);
  eyesX(o, sk, [[.4, -4, 2.4, 1], [6.8, -4.2, 2, -1]], 'almond', '#3a2a1a'); browsX(o, [[.4, -8.2, 6, 1], [6.8, -8.4, 5, -1]], '#1a1214', 2.4, 'thick');
  V(SP('M6,-3 Q11,0 8,3 Q6,3 5.6,1Z'), dk(sk, .08), 8, 0, 3, 1); mouthX(o, 4, 5, 5, 'grin');
  const tb = SP('M-10,-8 Q-12,-22 1,-24 Q14,-22 12,-8 Q1,-5 -10,-8Z'); V(tb, tur, 1, -14, 14, 1.6); g.save(); g.clip(tb); for (const y of [-20, -15, -10]) L(SP(`M-12,${y} Q1,${y - 3} 14,${y}`), dk(tur, .3), 1.2); g.restore();
  V(E(2, -14, 2.4, 2.8), '#2a8ad8', 2, -14, 2.4, .8); V(SP(`M2,-16 Q${-2 + Math.sin(o.t * 3)},-30 ${-6 + Math.sin(o.t * 3) * 2},-34 Q0,-26 3,-16Z`), '#fafaf6', -1, -24, 5, 1);
  g.restore();
  const pv = up ? [4, -112] : cut ? [26 + cut * 6, -66] : [18, -58], rr = up ? -.9 : cut ? 1.5 + cut * .3 : .5 + Math.sin(o.t * 1.4) * .03;
  armTo(12, -84, pv[0], pv[1], 14, 13, 5.2, 4.4, 3.8, sk, up ? -1 : 1);
  g.save(); g.translate(pv[0], pv[1]); g.rotate(rr); V(SP('M-3,0 L-4,-26 Q-2,-40 8,-46 Q4,-30 4,0Z'), '#dfe4ec', 0, -22, 22, 1.6); L(SP('M2,-4 L1,-30'), 'rgba(120,140,180,.5)', 1); V(SP('M-7,0 L7,0 L7,3 L-7,3Z'), '#f2c43a', 0, 1, 7, 1); L(SP('M0,3 L0,10'), '#3a2414', 3); g.restore();
  if (cut > .3) { g.save(); g.globalAlpha = cut * .55; L(SP(`M${pv[0] - 14},${pv[1] - 40} Q${pv[0] + 34},${pv[1] - 34} ${pv[0] + 30},${pv[1] + 14}`), '#f4f8ff', 4); g.restore(); }
  V(E(pv[0], pv[1], 3.8, 3.6), sk, pv[0], pv[1], 3.8, 1.2);
  g.restore();
}

function guardiaD(o) {                                          // la Guardia del Sultano: alta e impettita, turbante alto bianco col pennacchio e la gemma, corazza a scaglie dorate, mantellina viola, pantaloni a sbuffo, scudo tondo decorato, scimitarra
  const sk = '#c89068', arm = '#e0b84a', cape = '#6a3a9a', pants = '#c8302a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, cut = u < 0 ? -u : 0;
  const b = bobOf(o, 2);
  const sl = (f, col) => V(SP(`M${f[0] - 3},${f[1] - 5} L${f[0] + 4},${f[1] - 5} Q${f[0] + 10},${f[1] - 4} ${f[0] + 12},${f[1] - 8} Q${f[0] + 12},${f[1] + 1} ${f[0] + 6},${f[1] + 1} L${f[0] - 3},${f[1] + 1}Z`), col, f[0] + 3, f[1] - 2, 7, 1.2);
  g.save(); g.translate(0, b);
  const cw = Math.sin(o.t * 2.6) * 3 + (w ? 4 : 0); V(SP(`M-8,-84 Q-18,-66 ${-20 - cw},-44 Q-12,-46 -4,-50Z`), cape, -12, -64, 18, 1.6);
  sl(legB(-4, -46, 21, 20, 5, 3.4, 2.6, o, Math.PI, dk(pants, .25), .55), '#2a1a14');
  const tor = SP('M-11,-84 Q0,-88 11,-84 Q13,-66 11,-50 L-11,-50 Q-13,-66 -11,-84Z'); V(tor, arm, 0, -68, 20);
  g.save(); g.clip(tor); for (let y = -84; y < -50; y += 4) for (let x = -12 + (y % 8 ? 2 : 0); x < 12; x += 4) L(SP(`M${x - 2},${y} Q${x},${y + 3} ${x + 2},${y}`), dk(arm, .35), .8); g.restore();
  F(SP('M-12,-54 L12,-54 L12,-49 L-12,-49Z'), '#3a2414');
  V(SP('M-11,-50 Q-14,-40 -10,-34 L10,-34 Q14,-40 11,-50Z'), pants, 0, -42, 12, 1.4);
  sl(legB(4, -46, 21, 20, 5.2, 3.6, 2.8, o, 0, pants, .55), '#3a2414');
  g.save(); g.translate(2, -96); g.rotate(m === 3 ? -.08 : m === 4 ? -.22 : Math.sin(o.t * 1.6) * .03);
  const face = SP('M-6,-6 Q-6,-13 1,-13 Q8,-13 8,-5 Q9,3 5,8 Q2,10 -1,9 Q-5,6 -6,-6Z'); V(face, sk, 1, -2, 12);
  L(SP('M0,4 Q3,3 5,4 Q7,3 9,4.6'), '#1a1214', 1.8);
  eyesX(o, sk, [[.4, -2.6, 2.2, 1], [6.4, -2.8, 1.9, -1]], 'lidded', '#3a2a1a'); browsX(o, [[.4, -6.6, 5, 1], [6.4, -6.8, 4, -1]], '#1a1214', 2, 'thick');
  V(SP('M5.6,-2 Q9,2 7,4 Q5.4,4 5,2Z'), dk(sk, .06), 7, 1, 3, 1); mouthX(o, 4, 6.6, 4, 'frown');
  const tb = SP('M-9,-6 Q-12,-26 1,-28 Q14,-26 11,-6 Q1,-3 -9,-6Z'); V(tb, '#f4f0e8', 1, -16, 14, 1.6); g.save(); g.clip(tb); for (const y of [-22, -16, -10]) L(SP(`M-12,${y} Q1,${y - 3} 14,${y}`), '#c8c0b0', 1.2); g.restore();
  V(E(2, -14, 2.6, 3), '#2ab86a', 2, -14, 2.6, .9); F(E(2, -14, 4, 4.4), 'rgba(0,0,0,0)'); L(E(2, -14, 3.6, 4), '#f2c43a', 1);
  V(SP(`M1,-26 Q${-2 + Math.sin(o.t * 3)},-40 ${-6 + Math.sin(o.t * 3) * 2},-42 Q-2,-34 3,-26Z`), cape, -1, -34, 5, 1);
  g.restore();
  const pv = up ? [6, -112] : cut ? [24 + cut * 6, -66] : [18, -56], rr = up ? -.9 : cut ? 1.5 + cut * .3 : .35;
  armTo(9, -82, pv[0], pv[1], 12, 11, 3.6, 3, 2.6, dk(arm, .1), up ? -1 : 1);
  g.save(); g.translate(pv[0], pv[1]); g.rotate(rr); V(SP('M-2,0 L-2.6,-22 Q0,-34 7,-38 Q3,-24 3,0Z'), '#dfe4ec', 0, -18, 18, 1.4); V(SP('M-6,0 L6,0 L6,2.4 L-6,2.4Z'), '#f2c43a', 0, 1, 6, .9); L(SP('M0,2.4 L0,8'), '#3a2414', 2.6); g.restore();
  V(E(pv[0], pv[1], 2.8, 2.8), sk, pv[0], pv[1], 2.8, 1);
  g.save(); g.translate(-13 + (cut ? 4 : 0), -64); V(E(0, 0, 12, 13), '#2a6ac8', 0, 0, 13, 1.8); L(E(0, 0, 9, 10), '#f2c43a', 1.6); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; F(E(Math.cos(a) * 6, Math.sin(a) * 6.6, 1.2, 1.2), '#f2c43a'); } V(E(0, 0, 3, 3), '#f2c43a', 0, 0, 3, 1); g.restore();
  g.restore();
}
Object.assign(DRAW, { wendy: wendyD, giglio: giglioD, cappellaio: cappellaioD, brucaliffo: brucaliffoD, lepre: lepreD, alibaba: alibabaD, sinbad: sinbadD, guardia: guardiaD });
// ---------- gruppo 15: i buoni (5) ----------
function rennaD(o) {                                            // la Renna: corna enormi ramificate, collare rosso coi campanelli d'oro, gualdrappa rossa col bordo dorato, pancia bianca, carica a testa bassa
  const fur = '#a8784a', fd = dk(fur, .25), bel = '#f2e6d4', u = o.u, m = o.mood, w = o.walking ? 1 : 0, rush = u < 0 ? -u : 0, low = m === 2 ? 1 : 0, hurt = m === 4;
  const b = w ? -Math.abs(Math.sin(o.ph)) * 3 : Math.sin(o.t * 2) * .6;
  g.save(); g.translate(rush * 10, b); g.rotate(rush * .06);
  const hoof = f => V(SP(`M${f[0] - 2.6},${f[1] - 3} L${f[0] + 2.6},${f[1] - 3} L${f[0] + 3.4},${f[1] + 1} L${f[0] - 3.4},${f[1] + 1}Z`), '#3a2a20', f[0], f[1] - 1, 3, 1);
  for (const [x, off] of [[-18, 0], [12, Math.PI]]) hoof(legB(x, -36, 18, 18, 3.6, 2.6, 2.2, o, off, fd, .6));
  L(SP(`M-26,-44 q-6,-4 ${-4 + Math.sin(o.t * 4)},-10`), '#fafaf6', 4);
  const body = SP('M-28,-46 Q-28,-60 -12,-60 L14,-60 Q28,-58 26,-44 Q24,-32 10,-32 L-16,-32 Q-28,-34 -28,-46Z'); V(body, fur, 0, -46, 26);
  g.save(); g.clip(body); F(E(0, -32, 24, 6), bel); g.restore();
  const sd = SP('M-12,-60 L10,-60 L12,-44 Q0,-40 -14,-44Z'); V(sd, '#c8302a', -1, -52, 12, 1.4); L(SP('M-14,-45 Q0,-41 12,-45'), '#f2c43a', 2); L(SP('M-12,-58 L-14,-45 M10,-58 L12,-45'), '#f2c43a', 1.4);
  for (const [x, off] of [[-12, Math.PI], [18, 0]]) hoof(legB(x, -36, 18, 18, 3.8, 2.8, 2.4, o, off, fur, .6));
  const ha = low ? .7 : rush ? .9 : hurt ? -.3 : Math.sin(o.t * 1.6) * .05;
  g.save(); g.translate(22, -56); g.rotate(ha);
  V(SP('M-6,4 Q-2,-10 6,-18 L14,-14 Q8,-4 6,8Z'), fur, 4, -4, 10, 1.6);
  L(SP('M-4,6 Q4,2 8,6'), '#c8302a', 4); for (const x of [-1, 3, 7]) { V(E(x, 8, 1.8, 1.8), '#f2c43a', x, 8, 1.8, .7); F(E(x, 9, .6, .5), INK); }
  g.save(); g.translate(10, -20);
  for (const s of [-1, 1]) { const c = s < 0 ? dk('#e8d8b0', .15) : '#e8d8b0'; const ant = `M${s * 2},-6 Q${-2 + s * 3},-20 ${-10 + s * 4},-30 M${-3 + s * 3},-14 L${4 + s * 3},-22 M${-6 + s * 3.4},-22 L${-2 + s * 3},-32 M${-8 + s * 3.6},-26 L${-16 + s * 4},-30 M${s * 1},-9 L${-8 + s * 2},-12`; L(SP(ant), dk(c, .6), 4.6); L(SP(ant), c, 2.8); }
  V(PL([-4, -6, -9, -10, -3, -3]), fur, -5, -6, 4, 1.2); F(PL([-4.6, -6, -7.6, -8.6, -3.6, -4]), '#f4b8a8');
  V(SP('M-6,-4 Q-4,-10 4,-9 Q12,-8 16,-3 Q18,2 12,3 Q2,4 -4,2 Q-7,0 -6,-4Z'), fur, 4, -3, 11);
  V(SP('M8,-4 Q16,-4 17,0 Q15,3 9,2Z'), bel, 12, -1, 5, 1.1); V(E(16.6, -1.6, 2, 1.8), '#3a2420', 16.6, -1.6, 2, .8);
  eyesX(o, fur, [[4, -5, 2.2, -1]], 'round', '#3a2420'); browsX(o, [[4, -8.4, 4.6, -1]], fd, 1.4, 'thick');
  if (m === 3) mouthX(o, 12, 2, 4, 'oh');
  g.restore(); g.restore();
  if (rush) for (let i = 0; i < 4; i++) { const k = (o.t * 2 + i / 4) % 1; g.save(); g.globalAlpha = (1 - k) * .6; F(E(-28 - k * 22, -4 - k * 6, 4 + k * 5, 2 + k * 2), '#e8f0f8'); g.restore(); }
  g.restore();
}

function fiammiferaiaD(o) {                                     // la Piccola Fiammiferaia: bambina infreddolita, scialle marrone rattoppato, fazzoletto in testa, piedi nudi nella neve, fiammifero acceso che scalda e cura; quando lo accende appare il caminetto
  const shawl = '#8a5a3a', dr = '#6a7a9a', sk = '#f6d6c0', hair = '#e8b860', u = o.u, m = o.mood, w = o.walking ? 1 : 0, cast = m === 2 || m === 3 || u !== 0;
  const b = bobOf(o, 1.6), shiver = Math.sin(o.t * 30) * (cast ? 0 : .4);
  for (let i = 0; i < 5; i++) { const k = (o.t * .4 + i / 5) % 1; F(E(-20 + i * 10 + Math.sin(o.t + i) * 4, -80 + k * 80, 1.2, 1.2), 'rgba(255,255,255,.9)'); }
  g.save(); g.translate(shiver, b);
  const foot = f => V(E(f[0] + 2, f[1] - 1, 3.2, 1.6), sk, f[0] + 2, f[1] - 1, 3, .9);
  foot(legB(-2, -28, 13, 13, 2.2, 1.9, 1.7, o, Math.PI, dk(sk, .1), .5)); foot(legB(2, -28, 13, 13, 2.4, 2, 1.8, o, 0, sk, .5));
  V(SP('M-6,-52 Q0,-54 6,-52 L11,-25 L7.4,-22 L3.8,-25 L.2,-22 L-3.4,-25 L-7,-22 L-11,-25Z'), dr, 0, -38, 16, 1.4);
  const sh = SP('M-9,-54 Q0,-58 9,-54 L12,-38 L4,-34 L0,-40 L-4,-34 L-12,-38Z'); V(sh, shawl, 0, -46, 14, 1.6); g.save(); g.clip(sh); const pt = SP('M-8,-44 L-3,-45 L-3,-40 L-8,-39Z'); F(pt, '#a87a4a'); L(pt, dk(shawl, .5), .6); g.restore();
  g.save(); g.translate(1, -62); g.rotate(m === 4 ? -.24 : Math.sin(o.t * 1.4) * .04);
  const face = E(1, 0, 8.2, 8.4); V(face, sk, 1, 0, 9); F(E(-2.6, 3, 2, 1.4), 'rgba(240,100,110,.5)'); F(E(7, 2.6, 1.4, 1), 'rgba(240,100,110,.5)');
  V(SP('M-7,3 Q-9,-4 -6,-6 L-5,4Z'), hair, -6, -1, 3, 1);
  eyesX(o, sk, [[-1, -.4, 2.4, 1], [5.4, -.6, 2, -1]], 'almond', '#5a8ac8'); browsX(o, [[-1, -4, 4, 1], [5.4, -4.2, 3.4, -1]], dk(hair, .3), 1, 'arch');
  F(E(7.6, 2, 1.2, 1), dk(sk, .15)); mouthX(o, 3, 4.6, 3.6, cast ? 'smile' : 'oh');
  V(SP('M-9,4 Q-11,-10 1,-11 Q12,-10 11,0 Q10,6 8,6 Q6,-5 1,-6 Q-5,-5 -6,6Z'), '#8a3a4a', 1, -4, 11, 1.4); V(SP('M8,5 L12,10 L9,10Z'), '#8a3a4a', 10, 8, 2, .8);
  g.restore();
  const hp = cast ? [12, -62] : [12, -38];
  armTo(5, -50, hp[0], hp[1], 8, 7, 2.2, 1.9, 1.6, shawl, cast ? -1 : 1);
  g.save(); g.translate(hp[0], hp[1]); g.rotate(-.3); L(SP('M0,2 L0,-9'), '#e8d8b0', 1.4); F(E(0, -9.4, 1.3, 1.6), '#c8302a');
  const fh = 3 + Math.sin(o.t * 14) * .8 + (cast ? 3 : 0); glowB(0, -12, cast ? 30 : 14, 'rgba(255,190,90,.6)'); F(SP(`M-1.8,-10 Q0,${-10 - fh * 2} 1.8,-10Z`), '#ffb030', '#ff8a20'); F(SP(`M-.8,-10 Q0,${-10 - fh * 1.2} .8,-10Z`), '#fff4c0'); g.restore();
  V(E(hp[0], hp[1], 1.8, 1.8), sk, hp[0], hp[1], 1.8, .9);
  if (cast) for (let k2 = 0; k2 < 5; k2++) { const k = (o.t * 1.2 + k2 / 5) % 1; g.save(); g.globalAlpha = 1 - k; F(E(hp[0] + Math.sin(k2 * 2.4) * 10, hp[1] - 16 - k * 30, 1.4, 1.4), '#ffd070', '#ff9a30'); g.restore(); }
  g.restore();
}

function pupazzonevD(o) {                                       // il Soldato di neve: pupazzo a tre palle col secchio in testa come elmo, naso di carota, occhi e bottoni di carbone, sciarpa rossa, braccia di rametti, scopa per arma
  const sn = '#f4f8ff', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, hit = u < 0 ? -u : 0;
  const b = w ? -Math.abs(Math.sin(o.ph)) * 3 : 0, sway = w ? Math.sin(o.ph) * .06 : Math.sin(o.t * 2) * .02;
  g.save(); g.translate(0, b); g.rotate(sway);
  V(E(0, -12, 14, 12), sn, 0, -12, 14, 1.8); for (const y of [-14, -6]) V(E(3, y, 1.6, 1.6), '#2a2a34', 3, y, 1.6, .6);
  const ta = up ? -.4 : 2.6 + Math.sin(o.t * 2) * .1; L(SP(`M-6,-36 l${Math.cos(ta) * 14},${Math.sin(ta) * 14} m${-Math.cos(ta) * 5},${-Math.sin(ta) * 5} l${Math.cos(ta - .6) * 5},${Math.sin(ta - .6) * 5}`), '#6a4a2a', 2);
  V(E(0, -32, 10.4, 9.4), sn, 0, -32, 10, 1.6); for (const y of [-34, -28]) V(E(3, y, 1.4, 1.4), '#2a2a34', 3, y, 1.4, .6);
  const sw = Math.sin(o.t * 3) * 3 + (w ? 3 : 0); V(SP(`M-8,-40 Q0,-36 8,-40 L8,-36 Q0,-32 -8,-36Z M-6,-38 L${-10 - sw},-26 L${-6 - sw},-25 L-3,-36Z`), '#d02a2a', 0, -36, 8, 1.2); for (const x of [-9, -7]) L(SP(`M${x - sw},-26 l0,2`), '#fafaf6', .8);
  g.save(); g.translate(1, -48); g.rotate(m === 4 ? -.24 : Math.sin(o.t * 2.4) * .04);
  V(E(0, 0, 8.4, 8), sn, 0, 0, 8, 1.6);
  if (m === 4) { L(SP('M-1,-3 l3,2 l-3,2 M5,-3 l-3,2 l3,2'), '#2a2a34', 1.4); }
  else { for (const [x, y] of [[0, -2], [5, -2.2]]) V(E(x, y, 1.6, 1.6), '#2a2a34', x, y, 1.6, .5); if (m >= 1 && m <= 3) L(SP('M-2,-5 L2,-4 M3.4,-4.2 L7,-5'), '#2a2a34', 1.2); }
  V(SP('M3,0 L13,1.6 L3,3Z'), '#f2802a', 6, 1.4, 5, 1); L(SP('M6,.6 l0,1.6 M9,1 l0,1'), dk('#f2802a', .3), .6);
  for (let i = 0; i < 5; i++) { const a = .4 + i * .3; F(E(Math.cos(a) * 5 - 1, Math.sin(a) * 4 + 3, .7, .7), '#2a2a34'); }
  g.save(); g.rotate(-.12); V(SP('M-7,-5 L-6,-14 L7,-14 L8,-5Z'), '#8a9aa8', 0, -9, 8, 1.4); L(SP('M-6,-12 L7,-12'), dk('#8a9aa8', .3), 1); V(SP('M-9,-5 L10,-5 L10,-3 L-9,-3Z'), '#6a7a88', 0, -4, 9, 1); L(SP('M-7,-6 Q-10,2 -6,4'), '#5a5a6a', .9); g.restore();
  g.restore();
  const hp = up ? [4, -58] : hit ? [16, -40] : [17, -30], ra = up ? -1.5 : hit ? .3 : .5;
  L(SP(`M6,-36 L${hp[0]},${hp[1]}`), '#6a4a2a', 2); for (const t of [-.6, .6]) L(SP(`M${hp[0]},${hp[1]} l${Math.cos(ra + t) * 3},${Math.sin(ra + t) * 3}`), '#6a4a2a', 1.2);
  g.save(); g.translate(hp[0], hp[1]); g.rotate(up ? -.5 : hit ? 1.5 : .35); L(SP('M0,10 L0,-24'), '#8a5a2a', 2.4); const br = SP('M-5,-24 L5,-24 L8,-38 L-8,-38Z'); V(br, '#d8b048', 0, -31, 8, 1.2); g.save(); g.clip(br); for (let x = -8; x < 9; x += 2) L(SP(`M${x * .6},-24 L${x},-38`), '#a8802a', .8); g.restore(); L(SP('M-5,-26 L5,-26'), '#c8302a', 1.4); g.restore();
  g.restore();
}

function cavcristalloD(o) {                                     // il Cavaliere di Cristallo: armatura di vetro azzurro a facce che luccica, elmo con la cresta di schegge, spada e scudo di cristallo; i colpi da lontano gli rimbalzano
  const cr = '#9ad8f2', cr2 = '#5ab0e0', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, cut = u < 0 ? -u : 0;
  const b = bobOf(o, 2.2);
  const facet = (p, col, cx, cy, r) => { V(p, col, cx, cy, r, 1.8); g.save(); g.clip(p); g.globalAlpha = .55; L(SP(`M${cx - r},${cy - r * .6} L${cx},${cy} L${cx + r},${cy - r * .8} M${cx},${cy} L${cx - r * .4},${cy + r}`), '#ffffff', 1); g.restore(); };
  const sp = (x, y, k) => { const a = (o.t * 2 + k) % 3; if (a < .4) { g.save(); g.globalAlpha = 1 - a / .4; F(SP(`M${x},${y - 4} L${x + 1},${y - 1} L${x + 4},${y} L${x + 1},${y + 1} L${x},${y + 4} L${x - 1},${y + 1} L${x - 4},${y} L${x - 1},${y - 1}Z`), '#ffffff', '#bff4ff'); g.restore(); } };
  g.save(); g.translate(0, b);
  const boot = (f, col) => facet(SP(`M${f[0] - 4},${f[1] - 6} L${f[0] + 5},${f[1] - 6} L${f[0] + 10},${f[1] + 1} L${f[0] - 4},${f[1] + 1}Z`), col, f[0] + 2, f[1] - 3, 6);
  boot(legB(-4, -46, 21, 20, 5, 4, 3.4, o, Math.PI, cr2, .5), cr2);
  const tor = SP('M-12,-86 L12,-86 L14,-66 L9,-50 L-9,-50 L-14,-66Z'); facet(tor, cr, 0, -68, 18);
  L(SP('M0,-86 L0,-50 M-12,-70 L12,-70'), 'rgba(40,110,170,.5)', 1.2); F(SP('M-11,-52 L11,-52 L11,-48 L-11,-48Z'), '#2a6aa8');
  facet(SP('M-11,-50 L11,-50 L13,-38 L-13,-38Z'), cr2, 0, -44, 12);
  boot(legB(4, -46, 21, 20, 5.2, 4.2, 3.6, o, 0, cr, .5), cr);
  g.save(); g.translate(2, -98); g.rotate(m === 4 ? -.2 : Math.sin(o.t * 1.6) * .03);
  const hm = SP('M-9,8 L-10,-6 L-4,-13 L6,-13 L11,-6 L10,8Z'); facet(hm, cr, 0, -2, 12);
  F(SP('M-1,-3 L11,-4 L11,0 L-1,1Z'), '#1a3a5a'); glowB(6, -1.6, 10, m >= 2 ? 'rgba(160,240,255,.8)' : 'rgba(160,240,255,.45)'); F(E(4, -1.6, 1.4, 1), '#dff8ff'); F(E(8, -1.8, 1.2, .9), '#dff8ff');
  for (let i = 0; i < 5; i++) { const x = -6 + i * 3, hh = 6 + (2 - Math.abs(i - 2)) * 3; facet(PL([x - 1.6, -12, x, -12 - hh, x + 1.6, -12]), i % 2 ? cr2 : cr, x, -12 - hh / 2, hh / 2); }
  g.restore();
  sp(-6, -76, 0); sp(8, -60, 1.1); sp(-2, -100, 2.2);
  const pv = up ? [4, -112] : cut ? [26 + cut * 6, -66] : [18, -56], rr = up ? -.8 : cut ? 1.5 + cut * .3 : .3;
  armTo(11, -84, pv[0], pv[1], 13, 12, 4.6, 3.8, 3.2, cr, up ? -1 : 1);
  g.save(); g.translate(pv[0], pv[1]); g.rotate(rr); facet(SP('M-2.4,0 L-2.4,-34 L0,-42 L2.4,-34 L2.4,0Z'), '#c8f0ff', 0, -20, 14); facet(SP('M-8,0 L8,0 L6,3 L-6,3Z'), cr2, 0, 1, 7); L(SP('M0,3 L0,9'), '#2a6aa8', 2.4); g.restore();
  if (cut > .3) { g.save(); g.globalAlpha = cut * .6; L(SP(`M${pv[0] - 14},${pv[1] - 40} Q${pv[0] + 34},${pv[1] - 34} ${pv[0] + 30},${pv[1] + 14}`), '#dff8ff', 4); g.restore(); }
  V(E(pv[0], pv[1], 3.4, 3.4), cr, pv[0], pv[1], 3.4, 1.2);
  g.save(); g.translate(-12, -64); facet(SP('M-11,-14 L11,-14 L10,6 L0,18 L-10,6Z'), cr2, 0, -2, 14); facet(SP('M-6,-9 L6,-9 L5,3 L0,10 L-5,3Z'), cr, 0, 0, 8); sp(0, -2, .6); g.restore();
  g.restore();
}

function gemelloD(o, v = 0) {                                   // i Gemelli dello Specchio: due ragazzini identici in casacca a rombi, capelli argento a caschetto, spadina; uno è il riflesso dell'altro coi colori scambiati; se uno cade, l'altro si divide
  const c1 = v ? '#d8dcf0' : '#7a4ab8', c2 = v ? '#7a4ab8' : '#d8dcf0', sk = '#f6dcc8', hair = v ? '#4a3a6a' : '#e8ecf6', u = o.u, m = o.mood, w = o.walking ? 1 : 0, stab = u < 0 ? -u : 0;
  const b = bobOf(o, 2.2);
  g.save(); g.translate(0, b);
  const shoe = (f, col) => V(SP(`M${f[0] - 3},${f[1] - 4} L${f[0] + 4},${f[1] - 4} Q${f[0] + 9},${f[1] - 4} ${f[0] + 10},${f[1] - 6} Q${f[0] + 10},${f[1] + 1} ${f[0] + 5},${f[1] + 1} L${f[0] - 3},${f[1] + 1}Z`), col, f[0] + 3, f[1] - 2, 6, 1.2);
  shoe(legB(-3, -40, 18, 18, 3, 2.6, 2.2, o, Math.PI, dk(c2, .2), .6), dk(c1, .2));
  const hb = limb(-6, -70, 1.9 + (w ? Math.sin(o.ph) * .5 : 0), 10, -.4, 9, 2.6, 2.2, 1.9, dk(c1, .2)); V(E(hb[0], hb[1], 2.2, 2.2), dk(sk, .06), hb[0], hb[1], 2.2, 1);
  const tor = SP('M-8,-72 Q0,-76 8,-72 Q10,-56 9,-42 L11,-34 L-11,-34 L-9,-42 Q-10,-56 -8,-72Z'); V(tor, c1, 0, -54, 20);
  g.save(); g.clip(tor); for (let y = -74; y < -30; y += 8) for (let x = -12 + ((y + 74) % 16 ? 4 : 0); x < 12; x += 8) F(PL([x, y, x + 4, y + 4, x, y + 8, x - 4, y + 4]), c2); L(SP('M-12,-38 L-8,-34 L-4,-38 L0,-34 L4,-38 L8,-34 L12,-38'), '#f2c43a', 1.4); g.restore();
  shoe(legB(3, -40, 18, 18, 3.2, 2.8, 2.4, o, 0, c2, .6), c1);
  V(SP('M-8,-74 L-4,-70 L0,-74 L4,-70 L8,-74 L6,-78 L-6,-78Z'), c2, 0, -74, 8, 1.2);
  g.save(); g.translate(1, -86); g.rotate(m === 3 ? -.1 : m === 4 ? -.24 : Math.sin(o.t * 2) * .04);
  const face = SP('M-6,-5 Q-6,-12 1,-12 Q8,-12 8,-5 Q8,2 5,6 Q2,9 -1,8 Q-5,5 -6,-5Z'); V(face, sk, 1, -2, 11);
  V(SP('M-8,5 Q-11,-11 1,-14 Q12,-13 10,-3 L8,-6 Q4,-9 1,-9 L-1,-6 L-3,-9 Q-6,-6 -5,5Z'), hair, 0, -5, 11, 1.4);
  F(E(-2.4, 2, 2, 1.2), 'rgba(240,120,140,.35)');
  eyesX(o, sk, [[.6, -2.4, 2.4, 1], [6.2, -2.6, 2, -1]], 'almond', v ? '#7a4ab8' : '#9aa8c8'); browsX(o, [[.6, -6.4, 5, 1], [6.2, -6.6, 4, -1]], dk(hair, .35), 1.2, 'arch');
  L(SP('M5.6,-.6 Q7.6,2 5.8,3'), dk(sk, .25), 1); mouthX(o, 3.4, 5, 4.4, 'smirk');
  g.restore();
  const hp = stab ? [18 + stab * 6, -60] : u > 0 ? [0, -74] : [11, -48];
  armTo(5, -70, hp[0], hp[1], 10, 9, 2.6, 2.2, 1.9, c1, u > 0 ? -1 : 1);
  g.save(); g.translate(hp[0], hp[1]); g.rotate(stab ? Math.PI / 2 : u > 0 ? -.6 : 2.5); V(SP('M-1.6,0 L-1.4,-20 L0,-25 L1.4,-20 L1.6,0Z'), '#eef3fb', 0, -12, 12, 1.2); V(SP('M-5,0 L5,0 L5,2 L-5,2Z'), c2, 0, 1, 5, .9); L(SP('M0,2 L0,6'), '#3a2414', 2); g.restore();
  V(E(hp[0], hp[1], 2.2, 2.2), sk, hp[0], hp[1], 2.2, 1);
  g.restore();
}
function gemelliD(o) { g.save(); g.translate(-12, 0); gemelloD(o, 0); g.restore(); g.save(); g.translate(12, 2); gemelloD(Object.assign({}, o, { t: o.t + .5, ph: o.ph + .5 }), 1); g.restore(); }

function piselloD(o) {                                          // la Principessa sul Pisello: assonnatissima, camicia da notte rosa con i pizzi, coroncina piccola storta, occhiaie, capelli rossi spettinati, abbraccia il cuscino; il pisello verde le ronza intorno; cura con la ninnananna
  const nd = '#f4b8d0', nd2 = '#e090b0', sk = '#f8e0d0', hair = '#d8603a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, cast = m === 2 || m === 3 || u !== 0;
  const b = bobOf(o, 1.4), sway = Math.sin(o.t * 1.2) * .05 + (w ? Math.sin(o.ph) * .04 : 0);
  g.save(); g.translate(0, b); g.rotate(sway);
  const sl = f => V(E(f[0] + 2, f[1] - 1.4, 4, 2.2), '#f8e0ec', f[0] + 2, f[1] - 1.4, 3, 1);
  sl(legB(-3, -30, 15, 14, 2.4, 2, 1.8, o, Math.PI, dk(sk, .08), .4)); sl(legB(3, -30, 15, 14, 2.6, 2.2, 2, o, 0, sk, .4));
  const gp = SP(`M-7,-70 Q0,-72 7,-70 Q12,-40 15,-10 Q0,-6 -15,-10 Q-12,-40 -7,-70Z`); V(gp, nd, 0, -40, 34);
  g.save(); g.clip(gp); for (let x = -16; x < 16; x += 4) F(E(x, -10, 2.2, 2.2), '#fafaf6'); for (const x of [-6, 0, 6]) L(SP(`M${x * .4},-66 Q${x},-36 ${x * 1.6},-10`), nd2, 1); g.restore();
  V(SP('M-9,-70 Q-12,-64 -7,-60 L7,-60 Q12,-64 9,-70 Q0,-66 -9,-70Z'), '#fafaf6', 0, -66, 9, 1.1);
  g.save(); g.translate(6, -52); g.rotate(-.2 + (cast ? -.2 : 0)); const pl = SP('M-12,-8 Q-14,0 -12,8 Q0,11 12,8 Q14,0 12,-8 Q0,-11 -12,-8Z'); V(pl, '#fafaf6', 0, 0, 14, 1.6); L(SP('M-6,-5 Q0,-2 6,-5'), '#d8d0e0', 1); for (const [x, y] of [[-12, -8], [12, -8], [-12, 8], [12, 8]]) V(E(x, y, 1.6, 1.6), '#f2c43a', x, y, 1.6, .6); g.restore();
  for (const s of [-1, 1]) { const h = limb(s * 6, -66, s < 0 ? .7 : .9, 9, -.8, 8, 2.4, 2, 1.8, s < 0 ? dk(nd, .1) : nd); V(E(h[0], h[1], 2, 2), sk, h[0], h[1], 2, .9); }
  g.save(); g.translate(1, -80); g.rotate(m === 4 ? -.24 : Math.sin(o.t * 1.2) * .07);
  for (let i = 0; i < 6; i++) { const a = 2.6 + i * .5; V(SP(`M${Math.cos(a) * 5},${Math.sin(a) * 5 - 3} L${Math.cos(a) * 12},${Math.sin(a) * 11 - 3} L${Math.cos(a + .4) * 6},${Math.sin(a + .4) * 6 - 3}Z`), hair, Math.cos(a) * 8, Math.sin(a) * 8, 4, 1); }
  const face = SP('M-6,-5 Q-6,-12 1,-12 Q8,-12 8,-5 Q8,2 5,6 Q2,9 -1,8 Q-5,5 -6,-5Z'); V(face, sk, 1, -2, 11);
  V(SP('M-8,4 Q-10,-10 0,-14 Q10,-15 10,-6 Q6,-10 1,-9 Q-4,-9 -5,-3 Q-6,0 -5,4Z'), hair, 0, -6, 11, 1.4);
  F(E(.6, -.4, 2.6, 1.1), 'rgba(140,100,170,.35)'); F(E(6.2, -.6, 2.2, 1), 'rgba(140,100,170,.35)');
  if (m === 4) eyesX(o, sk, [[.6, -2.4, 2.4, 1], [6.2, -2.6, 2, -1]], 'lidded', '#5a8a3a');
  else { L(SP('M-1.6,-2.4 Q.6,-1 2.8,-2.4 M4.4,-2.6 Q6.2,-1.4 8,-2.6'), INK, 1.4); browsX(o, [[.6, -6, 5, 1], [6.2, -6.2, 4, -1]], dk(hair, .3), 1.1, 'arch'); }
  L(SP('M5.6,-.6 Q7.6,2 5.8,3'), dk(sk, .25), 1);
  const yawn = (o.t % 6) < 1.2 || m === 3; if (yawn) { const p = E(3.4, 5.4, 2.4, 3); F(p, '#5a1220'); L(p, INK, 1.4); } else mouthX(o, 3.4, 5, 4, 'pout', { lips: '#d8607a' });
  g.save(); g.translate(1, -13); g.rotate(.35); V(PL([-5, 0, -5.6, -5, -2.6, -2.6, 0, -6, 2.6, -2.6, 5.6, -5, 5, 0]), '#f2c14e', 0, -3, 5, 1); g.restore();
  g.restore();
  g.restore();
  const pa = o.t * 2.4; V(E(Math.cos(pa) * 18 + 2, -82 + Math.sin(pa * 1.3) * 10, 2.8, 2.8), '#6ac84a', 2, -82, 3, 1);
  for (let i = 0; i < 3; i++) { const k = (o.t * .5 + i / 3) % 1; g.save(); g.globalAlpha = 1 - k; g.fillStyle = cast ? '#c8a8f0' : '#8a7ab8'; g.font = `bold ${5 + k * 4}px sans-serif`; g.fillText('z', 10 + k * 14 + i * 2, -96 - k * 20); g.restore(); }
  if (cast) for (let i = 0; i < 5; i++) { const k = (o.t * .9 + i / 5) % 1; g.save(); g.globalAlpha = 1 - k; F(E(-16 + i * 8, -20 - k * 50, 1.6, 1.6), '#f4c8f0', '#e8a8ff'); g.restore(); }
}

function tappetoD(o) {                                          // il Tappeto Volante: tappeto persiano rosso con le frange che ondeggia nell'aria, con sopra un cavaliere del deserto col turbante blu, i baffoni e la lancia
  const rug = '#b8302a', gold = '#f2c43a', sk = '#c8946a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, jab = u < 0 ? -u : 0, up = u > 0 ? u : 0;
  const hov = -26 + Math.sin(o.t * 2.4) * 4, ph = o.t * 4;
  g.save(); g.translate(jab * 8, hov); g.rotate((w ? -.05 : 0) + jab * .05);
  const wv = x => Math.sin(ph + x * .12) * 3;
  let top = '', bot = ''; for (let x = -36; x <= 36; x += 6) { top += `${x === -36 ? 'M' : 'L'}${x},${-4 + wv(x)} `; } for (let x = 36; x >= -36; x -= 6) bot += `L${x},${4 + wv(x)} `;
  const rp = SP(top + bot + 'Z'); V(rp, rug, 0, 0, 36, 1.8);
  g.save(); g.clip(rp); for (let x = -30; x <= 30; x += 12) { F(PL([x, -1 + wv(x), x + 4, 2 + wv(x), x, 5 + wv(x), x - 4, 2 + wv(x)]), gold); } L(SP(top), '#2a4a8a', 2); g.restore();
  for (const s of [-1, 1]) for (let y = -3; y <= 3; y += 2) L(SP(`M${s * 36},${y + wv(s * 36)} l${s * 4},${Math.sin(ph + y) * 1.4}`), gold, 1.2);
  g.save(); g.translate(-2, -4 + wv(-2));
  V(SP('M-12,0 Q-12,-6 -4,-6 L8,-6 Q14,-4 14,0Z'), '#2a8a8a', 1, -3, 12, 1.4);
  const tor = SP('M-8,-6 Q-10,-22 -2,-30 Q6,-32 8,-24 Q10,-14 8,-6Z'); V(tor, '#f4f0e4', 0, -18, 14); V(SP('M-8,-14 L8,-14 L8,-9 L-8,-9Z'), gold, 0, -12, 8, 1);
  g.save(); g.translate(2, -38); g.rotate(m === 4 ? -.22 : Math.sin(o.t * 2) * .04);
  const face = SP('M-6,-5 Q-6,-12 1,-12 Q8,-12 8,-5 Q8,3 5,6 L-4,6 Q-6,2 -6,-5Z'); V(face, sk, 1, -2, 11);
  L(SP('M0,3 Q4,1 6,2.6 Q9,1 12,4 M0,3 q-3,0 -3,3'), '#1a1214', 2);
  eyesX(o, sk, [[.4, -2.6, 2.2, 1], [6.2, -2.8, 1.9, -1]], 'almond', '#3a2a1a'); browsX(o, [[.4, -6.4, 5, 1], [6.2, -6.6, 4, -1]], '#1a1214', 1.8, 'thick');
  V(SP('M5.6,-2 Q9,1 7,3 Q5.4,3 5,1Z'), dk(sk, .06), 7, 0, 3, 1); if (m === 3) mouthX(o, 4, 6, 4, 'oh');
  const tb = SP('M-9,-6 Q-11,-20 1,-21 Q13,-20 11,-6 Q1,-3 -9,-6Z'); V(tb, '#2a4ab8', 1, -12, 12, 1.6); g.save(); g.clip(tb); for (const y of [-16, -11]) L(SP(`M-12,${y} Q1,${y - 3} 14,${y}`), dk('#2a4ab8', .3), 1.1); g.restore(); V(E(2, -12, 2, 2.4), '#f2c43a', 2, -12, 2, .7);
  g.restore();
  const hp = jab ? [16 + jab * 8, -22] : up ? [2, -34] : [10, -20];
  armTo(4, -26, hp[0], hp[1], 8, 8, 2.6, 2.2, 1.9, '#f4f0e4', u > 0 ? -1 : 1);
  g.save(); g.translate(hp[0], hp[1]); g.rotate(jab ? Math.PI / 2 : up ? -.2 : .5); L(SP('M0,14 L0,-30'), '#5a3a1a', 2.4); V(PL([-2.4, -30, 0, -40, 2.4, -30]), '#dfe4ec', 0, -34, 4, 1); V(SP('M-2,-30 Q-6,-26 -3,-24 Z'), '#c8302a', -3, -27, 2, .6); g.restore();
  V(E(hp[0], hp[1], 2.2, 2.2), sk, hp[0], hp[1], 2.2, 1);
  g.restore();
  g.restore();
  for (let i = 0; i < 4; i++) { const k = (o.t * .8 + i / 4) % 1; g.save(); g.globalAlpha = (1 - k) * .7; F(E(-40 - k * 20, hov + 4 + Math.sin(i * 2) * 4, 1.4, 1.4), '#fff4a0'); g.restore(); }
}

function aladinoD(o) {                                          // Aladino: ragazzo agile e scalzo, camicia bianca larga, gilet verde, fusciacca arancio, pantaloni rossi a sbuffo, piccolo turbante bianco con la gemma, lampada d'oro alla cintura, scimitarra; schiva i colpi
  const sk = '#d8a07a', vest = '#3a8a4a', pants = '#c8302a', sash = '#f2902a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, cut = u < 0 ? -u : 0;
  const b = bobOf(o, 2.4);
  g.save(); g.translate(0, b); g.rotate(w ? .05 : 0);
  const foot = f => V(SP(`M${f[0] - 3},${f[1] - 3} L${f[0] + 5},${f[1] - 3} Q${f[0] + 9},${f[1] - 2} ${f[0] + 9},${f[1] + 1} L${f[0] - 3},${f[1] + 1}Z`), sk, f[0] + 2, f[1] - 1, 5, 1.1);
  foot(legB(-3, -44, 20, 19, 5, 3, 2.2, o, Math.PI, dk(pants, .25), .65));
  const hb = limb(-6, -78, 1.9 + (w ? Math.sin(o.ph) * .5 : 0), 11, -.4, 10, 3.4, 2.6, 2, '#e8e4d8'); V(E(hb[0], hb[1], 2.4, 2.4), dk(sk, .08), hb[0], hb[1], 2.4, 1);
  const tor = SP('M-9,-80 Q0,-84 9,-80 Q11,-62 10,-48 L-10,-48 Q-11,-62 -9,-80Z'); V(tor, '#f4f0e4', 0, -64, 20);
  V(SP('M-9,-80 L-3,-80 L-4,-50 L-10,-49Z M9,-80 L4,-80 L5,-50 L10,-49Z'), vest, 0, -64, 14, 1.2);
  V(SP('M-11,-52 L11,-52 L11,-45 L-11,-45Z'), sash, 0, -48, 11, 1.4);
  g.save(); g.translate(-8, -46); V(SP('M-6,2 Q-6,-2 0,-2 Q4,-2 6,0 L10,-2 L7,2 Q4,5 -4,5Z'), '#f2c43a', 0, 1, 7, 1); L(SP('M-1,-2 Q0,-5 1,-2'), '#c89a28', 1); g.restore();
  V(SP('M-11,-45 Q-14,-38 -9,-30 L9,-30 Q14,-38 11,-45Z'), pants, 0, -38, 12, 1.4);
  foot(legB(3, -44, 20, 19, 5.2, 3.2, 2.4, o, 0, pants, .65));
  g.save(); g.translate(2, -92); g.rotate(m === 3 ? -.1 : m === 4 ? -.24 : Math.sin(o.t * 2) * .04);
  const face = SP('M-6,-5 Q-6,-12 1,-12 Q8,-12 8,-5 Q8,3 5,7 Q2,9 -1,8 Q-5,5 -6,-5Z'); V(face, sk, 1, -2, 11);
  V(SP('M-8,5 Q-11,-6 -6,-10 L-5,5Z'), '#1a1214', -6, -2, 4, 1.1);
  eyesX(o, sk, [[.6, -2.4, 2.6, 1], [6.4, -2.6, 2.2, -1]], 'almond', '#3a2a1a'); browsX(o, [[.6, -6.6, 5, 1], [6.4, -6.8, 4, -1]], '#1a1214', 1.8, 'arch');
  V(SP('M5.6,-1 Q9,2 7,4 Q5.4,4 5,2Z'), dk(sk, .06), 7, 2, 3, 1); mouthX(o, 3.6, 5, 4.6, 'grin');
  const tb = SP('M-8,-6 Q-10,-18 1,-19 Q12,-18 10,-6 Q1,-3 -8,-6Z'); V(tb, '#f4f0e8', 1, -12, 11, 1.4); g.save(); g.clip(tb); for (const y of [-14, -10]) L(SP(`M-10,${y} Q1,${y - 3} 12,${y}`), '#c8c0b0', 1); g.restore(); V(E(2, -12, 1.8, 2.2), '#c8302a', 2, -12, 1.8, .7);
  g.restore();
  const pv = up ? [4, -108] : cut ? [24 + cut * 6, -66] : [16, -56], rr = up ? -.8 : cut ? 1.5 + cut * .3 : .4;
  armTo(6, -78, pv[0], pv[1], 11, 10, 3.4, 2.6, 2, '#f4f0e4', up ? -1 : 1);
  g.save(); g.translate(pv[0], pv[1]); g.rotate(rr); V(SP('M-2,0 L-2.4,-20 Q0,-32 6,-34 Q2,-22 2.6,0Z'), '#dfe4ec', 0, -16, 16, 1.3); V(SP('M-5,0 L5,0 L5,2 L-5,2Z'), '#f2c43a', 0, 1, 5, .8); L(SP('M0,2 L0,7'), '#3a2414', 2.4); g.restore();
  if (cut > .3) { g.save(); g.globalAlpha = cut * .55; L(SP(`M${pv[0] - 12},${pv[1] - 34} Q${pv[0] + 28},${pv[1] - 28} ${pv[0] + 26},${pv[1] + 12}`), '#f4f8ff', 3.4); g.restore(); }
  V(E(pv[0], pv[1], 2.4, 2.4), sk, pv[0], pv[1], 2.4, 1);
  g.restore();
}

function kaiD(o) {                                              // Kai: ragazzo col cappotto pesante, sciarpa rossa che svolazza, berretto di lana col pon pon, guanti; ha una scheggia dello specchio di ghiaccio nell'occhio (che brilla azzurra) e combatte con una spada di ghiaccio
  const coat = '#6a4a3a', sk = '#f2d4c0', hair = '#e8c070', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, cut = u < 0 ? -u : 0;
  const b = bobOf(o, 2.2);
  g.save(); g.translate(0, b);
  const boot = (f, col) => V(SP(`M${f[0] - 4},${f[1] - 8} L${f[0] + 4},${f[1] - 8} L${f[0] + 4},${f[1] - 3} Q${f[0] + 10},${f[1] - 3} ${f[0] + 10},${f[1] + 1} L${f[0] - 4},${f[1] + 1}Z`), col, f[0] + 2, f[1] - 3, 7, 1.3);
  boot(legB(-3, -38, 18, 17, 3.6, 3, 2.6, o, Math.PI, '#3a3a5a', .6), '#2a1a14');
  const sw = Math.sin(o.t * 4) * 4 + (w ? 6 : 0); V(SP(`M-6,-70 Q-14,-68 ${-22 - sw},${-66 + Math.sin(o.t * 5) * 3} L${-22 - sw},${-60 + Math.sin(o.t * 5) * 3} Q-12,-62 -4,-64Z`), '#d02a2a', -14, -66, 9, 1.2); for (const y of [-64, -62]) L(SP(`M${-22 - sw},${y + Math.sin(o.t * 5) * 3} l-3,0`), '#d02a2a', 1);
  const hb = limb(-6, -66, 1.9 + (w ? Math.sin(o.ph) * .5 : 0), 10, -.4, 9, 3.4, 2.8, 2.4, dk(coat, .25)); V(E(hb[0], hb[1], 2.8, 2.6), '#2a4a8a', hb[0], hb[1], 2.8, 1);
  const tor = SP('M-9,-70 Q0,-74 9,-70 Q12,-52 11,-34 L-11,-34 Q-12,-52 -9,-70Z'); V(tor, coat, 0, -52, 22);
  g.save(); g.clip(tor); L(SP('M2,-70 L2,-34'), dk(coat, .35), 1.4); for (const y of [-62, -54, -46]) V(E(5, y, 1.4, 1.4), '#c8a050', 5, y, 1.4, .6); F(SP('M-12,-38 L12,-38 L12,-34 L-12,-34Z'), lt(coat, .2)); g.restore();
  V(SP('M-8,-72 Q0,-68 8,-72 L8,-66 Q0,-62 -8,-66Z'), '#d02a2a', 0, -69, 8, 1.2);
  boot(legB(3, -38, 18, 17, 3.8, 3.2, 2.8, o, 0, '#4a4a6a', .6), '#3a2414');
  g.save(); g.translate(2, -80); g.rotate(m === 3 ? -.1 : m === 4 ? -.24 : Math.sin(o.t * 2) * .04);
  const face = SP('M-6,-5 Q-6,-12 1,-12 Q8,-12 8,-5 Q8,3 5,7 Q2,9 -1,8 Q-5,5 -6,-5Z'); V(face, sk, 1, -2, 11);
  F(E(-2.6, 2, 2, 1.2), 'rgba(240,100,110,.45)'); F(E(7, 1.8, 1.4, 1), 'rgba(240,100,110,.45)');
  V(SP('M-7,4 Q-9,-4 -5,-6 L-4,4Z'), hair, -6, -1, 3, 1);
  eyesX(o, sk, [[.6, -2.4, 2.4, 1], [6.2, -2.6, 2, -1]], 'almond', '#5a7ab8'); browsX(o, [[.6, -6.4, 5, 1], [6.2, -6.6, 4, -1]], dk(hair, .35), 1.2, 'arch');
  glowB(6.2, -2.6, 8, 'rgba(140,230,255,.8)'); F(PL([5.6, -4, 6.6, -2.6, 5.8, -1.4]), '#dff8ff', '#8ae8ff');
  L(SP('M5.6,-.6 Q7.6,2 5.8,3'), dk(sk, .25), 1); mouthX(o, 3.4, 5, 4.4, m === 0 ? 'frown' : 'smirk');
  V(SP('M-8,-4 Q-9,-15 1,-16 Q11,-15 10,-4 Q1,-7 -8,-4Z'), '#2a6ac8', 1, -10, 11, 1.4); L(SP('M-8,-5 Q1,-8 10,-5'), '#fafaf6', 2.4); for (let x = -5; x < 9; x += 3) L(SP(`M${x},-13 l1,3`), '#4a8ae8', 1); V(E(-1, -17, 3.4, 3.2), '#fafaf6', -1, -17, 3.4, 1);
  g.restore();
  const pv = up ? [4, -96] : cut ? [22 + cut * 6, -58] : [14, -46], rr = up ? -.8 : cut ? 1.5 + cut * .3 : .35;
  armTo(6, -66, pv[0], pv[1], 10, 9, 3.4, 2.8, 2.4, coat, up ? -1 : 1);
  g.save(); g.translate(pv[0], pv[1]); g.rotate(rr); if (cut || up) glowB(0, -16, 16, 'rgba(160,240,255,.5)'); V(SP('M-2.4,0 L-2,-22 L0,-30 L2,-22 L2.4,0Z'), '#c8f0ff', 0, -15, 14, 1.3); L(SP('M0,-2 L0,-24'), 'rgba(255,255,255,.8)', .8); V(SP('M-5,0 L5,0 L4,2.4 L-4,2.4Z'), '#8ad0f0', 0, 1, 5, .8); g.restore();
  V(E(pv[0], pv[1], 2.8, 2.6), '#2a4a8a', pv[0], pv[1], 2.8, 1);
  if (cut > .4) for (let i = 0; i < 5; i++) F(E(pv[0] + 10 + i * 5, pv[1] - 14 + Math.sin(i * 2) * 6, 1.2, 1.2), '#ffffff', '#bff4ff');
  g.restore();
}

function gerdaD(o) {                                            // Gerda: ragazza coraggiosa, mantella rossa col cappuccio orlato di pelliccia bianca, trecce bionde, vestito azzurro, scarpette rosse, rosa in mano; scalda e cura col calore del cuore
  const red = '#c8202a', dr = '#5a8ad8', sk = '#f8dcc8', hair = '#f4cc58', u = o.u, m = o.mood, w = o.walking ? 1 : 0, cast = m === 2 || m === 3 || u !== 0;
  const b = bobOf(o, 1.8), cw = Math.sin(o.t * 3) * 3 + (w ? 5 : 0);
  g.save(); g.translate(0, b);
  const cp = SP(`M-7,-82 Q-18,-60 ${-22 - cw},-20 Q${-14 - cw},-16 -4,-22 Q-6,-50 2,-80Z`); V(cp, red, -10, -50, 30, 1.6); L(SP(`M${-22 - cw},-20 Q${-14 - cw},-16 -4,-22`), '#fafaf6', 3);
  const shoe = f => V(E(f[0] + 2, f[1] - 1.4, 3.8, 2), red, f[0] + 2, f[1] - 1.4, 3, 1);
  shoe(legB(-3, -36, 17, 17, 2.6, 2.2, 2, o, Math.PI, dk(sk, .08), .55));
  const gp = SP(`M-7,-72 Q0,-74 7,-72 Q12,-50 ${14 + (w ? 1 : 0)},-26 L${-14 + (w ? 1 : 0)},-26 Q-12,-50 -7,-72Z`); V(gp, dr, 0, -50, 26);
  g.save(); g.clip(gp); F(SP('M-16,-30 L16,-30 L16,-26 L-16,-26Z'), '#fafaf6'); for (let x = -12; x < 14; x += 5) F(E(x, -28, 1, 1), red); g.restore();
  shoe(legB(3, -36, 17, 17, 2.8, 2.4, 2.2, o, 0, sk, .55));
  g.save(); g.translate(1, -86); g.rotate(m === 3 ? -.1 : m === 4 ? -.24 : Math.sin(o.t * 1.8) * .04);
  V(SP('M-11,10 Q-14,-12 1,-16 Q15,-16 13,0 Q13,8 10,11 L9,-2 Q4,-9 -4,-7 Q-8,-2 -8,10Z'), red, 0, -4, 14, 1.6);
  L(SP('M-11,10 Q-14,-12 1,-16 Q15,-16 13,0 Q13,8 10,11'), '#fafaf6', 3.2);
  for (const s of [-1, 1]) { const bw = Math.sin(o.t * 3 + s) * 1.2; V(SP(`M${s * 5 - 1},4 Q${s * 7 + bw},12 ${s * 6 + bw},18 Q${s * 4 + bw},18 ${s * 3 - 1},6Z`), hair, s * 5, 11, 4, 1.1); V(E(s * 6 + bw, 18, 1.6, 1.2), dr, s * 6, 18, 1.4, .6); }
  const face = SP('M-6,-5 Q-6,-12 1,-12 Q8,-12 8,-5 Q8,2 5,6 Q2,9 -1,8 Q-5,5 -6,-5Z'); V(face, sk, 1, -2, 11);
  V(SP('M-6,-4 Q-4,-11 2,-10 Q8,-10 9,-5 Q4,-8 0,-7 Q-3,-6 -6,-2Z'), hair, 1, -7, 8, 1.1);
  F(E(-2.4, 2, 2, 1.2), 'rgba(250,120,140,.45)');
  eyesX(o, sk, [[.6, -2.2, 2.6, 1], [6.2, -2.4, 2.2, -1]], 'lashes', '#3a8ad8'); browsX(o, [[.6, -6.2, 5, 1], [6.2, -6.4, 4, -1]], dk(hair, .35), 1.1, 'arch');
  L(SP('M5.6,-.6 Q7.6,2 5.8,3'), dk(sk, .25), 1); mouthX(o, 3.4, 5, 4.4, 'smile', { lips: '#d8506a' });
  g.restore();
  const hp = cast ? [12, -76] : [10, -52];
  armTo(5, -70, hp[0], hp[1], 10, 9, 2.4, 2, 1.8, red, -1);
  g.save(); g.translate(hp[0], hp[1]); L(SP('M0,4 L1,-12'), '#3a7a3a', 1.4); V(E(-2, -4, 2.4, 1.2, -.5), '#4ab84a', -2, -4, 2, .6);
  if (cast) glowB(1, -14, 22, 'rgba(255,150,150,.6)'); V(E(1, -14, 4, 3.6), '#e02a4a', 1, -14, 4, 1.1); L(SP('M-1,-15 Q1,-12 3,-15 M0,-13 Q1,-16 2,-13'), '#8a1020', .8); g.restore();
  V(E(hp[0], hp[1], 2, 2), sk, hp[0], hp[1], 2, .9);
  if (cast) for (let i = 0; i < 5; i++) { const k = (o.t * .9 + i / 5) % 1; g.save(); g.globalAlpha = 1 - k; F(SP(`M${-16 + i * 8},${-20 - k * 50} l1.6,-1.6 a1.6,1.6 0 0 1 2.2,2.2 l-3.8,3.8 l-3.8,-3.8 a1.6,1.6 0 0 1 2.2,-2.2Z`), '#ff8aa0', '#ff5a7a'); g.restore(); }
  g.restore();
}

function pollicinoD(o) {                                        // Pollicino: piccolissimo e svelto, berretto rosso, camiciola, gli stivali delle sette leghe enormi (fanno passi lunghissimi), saccoccia di sassolini bianchi che tira
  const sk = '#f6d2b0', u = o.u, m = o.mood, w = o.walking ? 1 : 0, thr = u < 0 ? -u : 0;
  const stride = w ? Math.sin(o.ph * 1.2) : 0, b = w ? -Math.abs(Math.sin(o.ph * 1.2)) * 6 : Math.sin(o.t * 4) * .5;
  for (let i = 0; i < (w ? 3 : 0); i++) { const k = (o.t * 2 + i / 3) % 1; g.save(); g.globalAlpha = (1 - k) * .5; F(E(-14 - k * 16, -2, 3 + k * 4, 1.4 + k), '#d8c8a8'); g.restore(); }
  g.save(); g.translate(0, b);
  const boot = (hx, a, col) => { const kx = hx + Math.sin(a) * 9, ky = -16 + Math.cos(a) * 9, fx = kx + Math.sin(a * .6) * 6, fy = ky + Math.cos(a * .6) * 6; taper(hx, -18, kx, ky, 2.4, 2, '#4a6a3a'); V(SP(`M${fx - 5},${fy - 12} L${fx + 4},${fy - 12} L${fx + 4},${fy - 4} Q${fx + 14},${fy - 4} ${fx + 14},${fy + 1} L${fx - 5},${fy + 1}Z`), col, fx + 3, fy - 5, 9, 1.4); V(SP(`M${fx - 6},${fy - 14} L${fx + 5},${fy - 14} L${fx + 4},${fy - 10} L${fx - 5},${fy - 10}Z`), lt(col, .1), fx, fy - 12, 6, 1); };
  boot(-2, -stride * .9, '#5a3420');
  const hb = limb(-4, -30, 1.9 + stride * .6, 6, -.3, 6, 1.8, 1.6, 1.4, dk('#e8dcc0', .2)); V(E(hb[0], hb[1], 1.6, 1.6), dk(sk, .08), hb[0], hb[1], 1.6, .8);
  V(SP('M-5,-32 Q0,-34 5,-32 L6,-18 L-6,-18Z'), '#e8dcc0', 0, -25, 8, 1.4); F(SP('M-6,-21 L6,-21 L6,-18 L-6,-18Z'), '#5a3a1a');
  V(SP('M3,-22 Q8,-22 8,-17 Q6,-14 3,-16Z'), '#a8865a', 5, -18, 3, .9);
  boot(2, stride * .9, '#6a4024');
  g.save(); g.translate(1, -40); g.rotate(m === 3 ? -.12 : m === 4 ? -.26 : Math.sin(o.t * 3) * .05);
  const face = E(1, 0, 7.6, 7.4); V(face, sk, 1, 0, 8); for (const [x, y] of [[-2, 2.4], [-.6, 3.2], [5.6, 2.2]]) F(E(x, y, .5, .5), '#b8703a');
  eyesX(o, sk, [[-.4, -.6, 2.2, 1], [5.2, -.8, 1.9, -1]], 'beady'); browsX(o, [[-.4, -3.8, 3.6, 1], [5.2, -4, 3, -1]], '#8a5a2a', 1.1, 'arch');
  F(E(7.2, 1.6, 1.1, .9), dk(sk, .12)); mouthX(o, 3, 4, 3.6, 'grin');
  g.save(); g.translate(0, -3); V(SP('M-8,-1 Q-8,-10 1,-10 Q9,-9 9,-2 Q12,-6 14,-2 Q8,-1 -8,-1Z'), '#d02a2a', 2, -5, 9, 1.3); V(PL([-3, -9, -1, -13, 1, -9]), '#d02a2a', -1, -10, 2, .7); g.restore();
  g.restore();
  const hp = thr ? [12, -42] : u > 0 ? [-2, -40] : [8, -24];
  armTo(4, -30, hp[0], hp[1], 6, 6, 1.8, 1.6, 1.4, '#e8dcc0', u > 0 ? -1 : 1); V(E(hp[0], hp[1], 1.6, 1.6), sk, hp[0], hp[1], 1.6, .8);
  if (thr) for (let i = 0; i < 3; i++) V(E(hp[0] + 6 + i * 8 * thr, hp[1] - 2 - i * 2, 1.6, 1.4), '#f4f4f4', hp[0] + 6, hp[1], 2, .6);
  g.restore();
}
Object.assign(DRAW, { renna: rennaD, fiammiferaia: fiammiferaiaD, pupazzoneve: pupazzonevD, cavcristallo: cavcristalloD, gemello: o => gemelloD(o, 0), gemelli: gemelliD, pisello: piselloD, tappeto: tappetoD, aladino: aladinoD, kai: kaiD, gerda: gerdaD, pollicino: pollicinoD });
// ---------- gruppo 16: Regno delle Nuvole (Mondo 16) ----------
function dragotempestaD(o) {                                     // il Drago di Tempesta: drago fatto di nuvole nere, occhi gialli elettrici, ali di nuvola sfilacciata con le venature dei fulmini, coda a saetta; sputa fulmini
  const cl = '#4a4a66', cl2 = '#62627e', cl3 = '#7e7e9a', bolt = '#ffe45a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, hit = u < 0 ? -u : 0;
  const fl = Math.sin(o.t * 2.2) * 4 + (w ? Math.sin(o.ph * 1.4) * 3 : 0), flick = Math.sin(o.t * 23) > .3;
  g.save(); g.translate(hit * 8, -46 + fl);
  F(E(0, 46 - fl, 30, 5), 'rgba(16,10,40,.0)');
  for (let i = 0; i < 6; i++) { const k = (o.t * 1.2 + i / 6) % 1; g.save(); g.globalAlpha = .5 * (1 - k); L(SP(`M${-18 + i * 7},${10 + k * 30} l-1.4,5`), '#9ab8e8', 1.4); g.restore(); }   // pioggia sotto la pancia
  const puff = (x, y, r, c = cl) => { V(E(x, y, r, r * .86), c, x, y, r, 1.6); g.save(); g.clip(E(x, y, r, r * .86)); F(E(x - r * .25, y - r * .4, r * .7, r * .42), cl3); g.restore(); };
  const ws = Math.sin(o.t * 3.4 + (w ? o.ph : 0)) * .25 - up * .3;                  // ala dietro
  g.save(); g.translate(-6, -22); g.rotate(-.5 + ws);
  const wb = SP('M0,0 Q-10,-30 -6,-58 Q2,-44 10,-48 Q8,-36 22,-40 Q18,-24 30,-24 Q16,-10 0,0Z'); V(wb, dk(cl, .2), 8, -28, 30, 1.6); g.save(); g.clip(wb); L(SP('M0,0 L-2,-22 L4,-30 L-4,-54 M2,-14 L14,-26 L12,-34 L22,-38'), 'rgba(255,228,90,.55)', 1.4); g.restore(); g.restore();
  const tl = [[-22, 4], [-36, 10], [-48, 6 + Math.sin(o.t * 3) * 4], [-58, -2 + Math.sin(o.t * 3 - 1) * 6]];        // coda di nuvola
  tl.forEach(([x, y], i) => puff(x, y, 11 - i * 2.2, i % 2 ? cl : cl2));
  const te = tl[3]; V(SP(`M${te[0]},${te[1] - 2} L${te[0] - 10},${te[1] - 6} L${te[0] - 6},${te[1]} L${te[0] - 16},${te[1] - 2} L${te[0] - 4},${te[1] + 5}Z`), bolt, te[0] - 8, te[1], 8, 1.2);
  for (const [x, y, r, c] of [[-14, 0, 15, cl], [2, -4, 18, cl2], [16, 2, 13, cl], [6, 10, 12, cl], [-6, 12, 11, cl2]]) puff(x, y, r, c);
  g.save(); g.clip(E(4, 8, 16, 10)); F(E(4, 12, 14, 7), 'rgba(160,180,230,.35)'); g.restore();
  for (const [x, a] of [[-8, Math.PI], [12, 0]]) { const p2 = o.ph + a, sw2 = w ? Math.sin(p2) * 4 : 0; taper(x, 14, x + 3 + sw2, 26, 4.6, 3, dk(cl, .1), 1.4); for (const t2 of [-3, 0, 3]) V(PL([x + 3 + sw2 + t2, 25, x + 5 + sw2 + t2, 31, x + 6.4 + sw2 + t2, 25]), '#e8e8f4', x + 5, 28, 2, .8); }
  const neck = [[14, -8], [24, -20], [30, -32]]; neck.forEach(([x, y], i) => puff(x, y, 11 - i * 1.4, i % 2 ? cl2 : cl));
  const hr = (m === 3 ? -.2 : m === 4 ? .25 : up ? -.35 * up : hit ? .25 * hit : Math.sin(o.t * 1.6) * .06);
  g.save(); g.translate(34, -40); g.rotate(hr);
  for (const [x, l, a] of [[-6, 16, -.9], [0, 13, -.6]]) V(SP(`M${x - 3},-6 Q${x - 2 + Math.cos(a - 1.57) * l * .5},${-6 - l * .6} ${x + Math.cos(a - 1.57) * l * .3 - 6},${-6 - l} Q${x + 2},${-6 - l * .5} ${x + 3},-6Z`), '#2a2a40', x - 3, -12, 8, 1.2);
  const jaw = m === 3 || hit > .3 ? .5 : up ? .1 : .08;
  g.save(); g.translate(6, 4); g.rotate(jaw); V(SP('M-4,0 L22,2 Q20,8 8,8 Q-2,7 -4,0Z'), dk(cl, .15), 9, 4, 12, 1.4); for (const x of [6, 11, 16]) F(PL([x, 1, x + 1.6, -2.6, x + 3.2, 1]), '#f4f4ff'); g.restore();
  if (jaw > .3) { F(SP('M8,4 L28,4 L26,14 L8,8Z'), '#2a1a40'); glowB(22, 8, 18, 'rgba(255,230,120,.8)'); }
  const hd = SP('M-10,4 Q-12,-10 2,-12 Q14,-12 22,-6 Q30,-2 30,3 Q24,6 6,6 Q-6,8 -10,4Z'); V(hd, cl2, 8, -2, 18); g.save(); g.clip(hd); F(E(4, -8, 10, 4), cl3); g.restore();
  F(E(28.4, -1, 1.2, .9), '#1b1238');
  const ec = flick || up > .5 ? '#fff7a0' : bolt; F(SP('M4,-6 Q9,-9 14,-5 Q9,-3 4,-6Z'), ec, '#ffe45a'); F(E(10, -5.6, 1.2, 1.4), '#2a1a10'); L(SP('M2,-9 L15,-8'), '#1c1a2a', 2.2);
  g.restore();
  const wf = Math.sin(o.t * 3.4 + (w ? o.ph : 0)) * .3 - up * .4;                    // ala davanti
  g.save(); g.translate(4, -24); g.rotate(-.35 + wf);
  const wa = SP('M0,0 Q-6,-34 2,-62 Q8,-46 16,-50 Q14,-36 28,-40 Q24,-22 38,-22 Q22,-8 0,0Z'); V(wa, cl, 12, -28, 34, 1.6); g.save(); g.clip(wa); F(E(4, -40, 10, 18), cl3); L(SP('M0,0 L2,-22 L8,-28 L4,-56 M4,-12 L18,-24 L16,-32 L28,-38'), 'rgba(255,228,90,.7)', 1.6); g.restore(); g.restore();
  if (flick || up > .4) { const z = up > .4 ? 1 : .5; g.save(); g.globalAlpha = z; L(SP(`M-20,-30 L-14,-22 L-18,-18 L-10,-8`), '#fff7a0', 1.6); L(SP(`M26,6 L32,12 L28,14 L34,22`), '#fff7a0', 1.6); g.restore(); }
  if (up > .3) { glowB(34, -36, 26 * up, 'rgba(255,230,120,.55)'); }
  g.restore();
}

function jackD(o, king = 0) {                                     // Jack del fagiolo magico: ragazzo di campagna coi capelli castani spettinati, camicia a quadri rattoppata, bretelle, pantaloni arrotolati, scarponi; sacchetto di fagioli magici che lancia. Re: corona, mantello rosso, ascia d'oro e la pianta del fagiolo attorcigliata al braccio
  const sk = '#f0c8a0', shirt = king ? '#f4f0e4' : '#3a7ac8', sh2 = king ? '#d8d0c0' : '#2a5a9a', pants = king ? '#5a3a6a' : '#7a5a3a', boot = '#4a3020', hair = '#8a4a1a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, th = u < 0 ? -u : 0;
  const b = bobOf(o, 2.6);
  g.save(); g.translate(0, b);
  const foot = f => V(SP(`M${f[0] - 4},${f[1] - 5} L${f[0] + 5},${f[1] - 5} Q${f[0] + 10},${f[1] - 4} ${f[0] + 10},${f[1] + 1} L${f[0] - 4},${f[1] + 1}Z`), boot, f[0] + 3, f[1] - 2, 6, 1.2);
  if (king) { const cw = Math.sin(o.t * 2.4) * 3 + (w ? Math.sin(o.ph) * 3 : 0); V(SP(`M-6,-82 Q-20,-60 ${-24 + cw},-20 L${-6 + cw * .5},-18 Q-4,-50 4,-80Z`), '#c8202a', -12, -50, 22, 1.6); F(SP(`M${-24 + cw},-20 L${-6 + cw * .5},-18 L${-7 + cw * .5},-22 L${-23 + cw},-24Z`), '#f4f2f0'); }
  foot(legB(-3, -42, 18, 18, 5, 3.4, 2.6, o, Math.PI, dk(pants, .25), .7));
  const hb = limb(-6, -76, 1.9 + (w ? Math.sin(o.ph) * .5 : 0) - th * .4, 11, -.5, 10, 3.6, 2.8, 2.2, sh2); V(E(hb[0], hb[1], 2.6, 2.6), dk(sk, .08), hb[0], hb[1], 2.6, 1);
  const tor = SP('M-10,-80 Q0,-84 10,-80 Q12,-62 11,-44 L-11,-44 Q-12,-62 -10,-80Z'); V(tor, shirt, 0, -62, 20);
  g.save(); g.clip(tor); if (!king) { for (const x of [-8, -2, 4, 10]) L(SP(`M${x},-84 L${x},-40`), 'rgba(20,30,70,.35)', 1.4); for (const y of [-74, -64, -54]) L(SP(`M-12,${y} L12,${y}`), 'rgba(20,30,70,.35)', 1.4); V(SP('M-6,-60 L1,-60 L1,-53 L-6,-53Z'), '#c8a040', -2, -56, 4, .9); }
  else { F(SP('M-2,-84 L2,-84 L2,-40 L-2,-40Z'), '#f2c43a'); for (const y of [-72, -62, -52]) V(E(0, y, 1.4, 1.4), '#f2c43a', 0, y, 1.4, .6); } g.restore();
  L(SP('M-6,-80 L-5,-46 M6,-80 L5,-46'), king ? '#f2c43a' : '#5a3a20', 2.2);
  V(SP('M-12,-46 L12,-46 L12,-40 L-12,-40Z'), '#4a3020', 0, -43, 12, 1.2); V(SP('M-2,-46 L3,-46 L3,-40 L-2,-40Z'), '#c8a040', 0, -43, 3, .8);
  g.save(); g.translate(-11, -40); V(SP('M-4,0 Q-7,8 -2,12 Q4,13 6,8 Q6,2 3,0Z'), '#c8a870', 0, 6, 6, 1.2); L(SP('M-4,1 Q0,3 3,1'), '#7a5a3a', 1); F(E(1, -1, 1.6, 1.2), '#6ac84a', '#a8ff8a'); g.restore();   // sacchetto dei fagioli
  V(SP('M-11,-44 Q-13,-36 -9,-30 L9,-30 Q13,-36 11,-44Z'), pants, 0, -37, 12, 1.4);
  foot(legB(3, -42, 18, 18, 5.2, 3.6, 2.8, o, 0, pants, .7));
  g.save(); g.translate(2, -92); g.rotate(m === 3 ? -.12 : m === 4 ? -.26 : Math.sin(o.t * 2) * .04);
  const face = SP('M-7,-5 Q-7,-13 1,-13 Q9,-13 9,-5 Q9,3 6,7 Q2,9 -2,8 Q-6,5 -7,-5Z'); V(face, sk, 1, -2, 12);
  for (const [x, y] of [[-4, 2], [6, 3], [-2, 4], [4, 5]]) F(E(x, y, .7, .6), '#d88a5a');
  eyesX(o, sk, [[.6, -2.4, 2.8, 1], [6.6, -2.6, 2.3, -1]], 'almond', '#2a6aa8'); browsX(o, [[.6, -6.8, 5, 1], [6.6, -7, 4, -1]], hair, 1.8, 'arch');
  V(SP('M6,-1 Q10,2 8,4 Q6,4 5.4,2Z'), dk(sk, .06), 7.6, 2, 3, 1); mouthX(o, 3.6, 5.4, 5, m === 0 || m === 1 ? 'smile' : 'grin');
  V(E(-6, -2, 2.2, 3), sk, -6, -2, 2.4, 1);
  const hs = Math.sin(o.t * 3) * 1.2; V(SP(`M-9,-2 Q-12,-12 -6,-16 Q-4,-20 2,-18 Q6,-22 10,-17 Q14,-16 12,-10 Q8,-13 4,-11 Q0,-14 -3,-10 Q-6,-8 -7,-2Z`), hair, 1, -12, 12, 1.4);
  for (const [x, a] of [[-6, -2.4], [0, -1.7], [6, -1.2]]) L(SP(`M${x},-15 l${Math.cos(a) * 5 + hs},${Math.sin(a) * 5}`), hair, 2.4);
  if (king) { V(SP('M-7,-15 L-8,-25 L-3,-19 L1,-27 L5,-19 L10,-25 L9,-15Z'), '#f2c43a', 1, -20, 9, 1.4); for (const x of [-3, 1, 5]) V(E(x, -17, 1.2, 1.2), x === 1 ? '#3ac8f0' : '#e8283a', x, -17, 1.2, .6); }
  g.restore();
  if (king) {                                                     // il Re: ascia d'oro, la pianta del fagiolo attorno al braccio
    const pv = up ? [2, -108] : th ? [24 + th * 6, -64] : [16, -58], rr = up ? -.9 : th ? 1.6 + th * .3 : .3;
    armTo(6, -78, pv[0], pv[1], 11, 10, 3.6, 2.8, 2.2, shirt, up ? -1 : 1);
    L(SP(`M6,-78 Q${(6 + pv[0]) / 2 + 6},${(-78 + pv[1]) / 2 - 4} ${pv[0]},${pv[1]}`), '#4aa83a', 2); for (const k2 of [.3, .7]) V(E(6 + (pv[0] - 6) * k2 + 3, -78 + (pv[1] + 78) * k2 - 3, 3, 1.6, -.6), '#5ac84a', 0, 0, 3, .7);
    g.save(); g.translate(pv[0], pv[1]); g.rotate(rr); V(SP('M-1.8,8 L-1.8,-30 L1.8,-30 L1.8,8Z'), '#7a4a2a', 0, -10, 18, 1.2); V(SP('M1,-32 Q18,-38 20,-20 Q14,-22 1,-16Z'), '#f2c43a', 10, -26, 12, 1.4); F(SP('M3,-30 Q12,-33 15,-26 Q9,-28 3,-24Z'), 'rgba(255,255,255,.5)'); V(SP('M-1,-32 Q-10,-32 -10,-24 Q-6,-24 -1,-20Z'), '#e8b830', -5, -26, 6, 1.2); g.restore();
    if (th > .3) { g.save(); g.globalAlpha = th * .5; L(SP(`M${pv[0] - 12},${pv[1] - 34} Q${pv[0] + 28},${pv[1] - 28} ${pv[0] + 26},${pv[1] + 12}`), '#fff4c0', 3.4); g.restore(); }
    V(E(pv[0], pv[1], 2.6, 2.6), sk, pv[0], pv[1], 2.6, 1);
  } else {                                                        // lancia i fagioli magici
    const pv = up ? [-8 - up * 6, -94] : th ? [22 + th * 4, -84] : [14, -62];
    armTo(6, -78, pv[0], pv[1], 11, 10, 3.6, 2.8, 2.2, shirt, up ? -1 : 1);
    if (!th) { for (const [dx, dy] of [[-1, -2], [2, -3], [.5, 0]]) { V(E(pv[0] + dx, pv[1] + dy, 2, 1.4, .4), '#6ac84a', pv[0], pv[1], 2, .7); } glowB(pv[0], pv[1] - 1, 7, 'rgba(140,255,120,.5)'); }
    else { for (let i = 0; i < 3; i++) { const k2 = th * (1 + i * .3); V(E(pv[0] + 6 + k2 * 14 + i * 4, pv[1] - 4 - i * 3, 2, 1.4, .4), '#6ac84a', 0, 0, 2, .7); } glowB(pv[0] + 18, pv[1] - 6, 10, 'rgba(140,255,120,.55)'); }
    V(E(pv[0], pv[1], 2.6, 2.6), sk, pv[0], pv[1], 2.6, 1);
  }
  g.restore();
}

function arpaD(o, big = 0) {                                      // l'Arpa d'Oro: arpa magica viva, la testa è una dama di legno dorato coi capelli intagliati che canta; corde che brillano e note che volano. Incantata: più grande, corona di luce e aura viola
  const gd = big ? '#e8c040' : '#e8b830', gd2 = dk(gd, .25), u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, hit = u < 0 ? -u : 0, sing = up > .2 || hit > .2 || m === 3;
  const hop = w ? -Math.abs(Math.sin(o.ph * 1.2)) * 5 : Math.sin(o.t * 2) * 1.2;
  g.save(); g.translate(hit * 6, hop); g.rotate(w ? Math.sin(o.ph * 1.2) * .05 : -up * .08);
  if (big) glowB(0, -46, 50, 'rgba(200,140,255,.35)');
  V(SP('M-16,0 L14,0 L12,-6 L-14,-6Z'), gd2, -1, -3, 15, 1.4); V(SP('M-12,-6 L10,-6 L8,-12 L-10,-12Z'), gd, -1, -9, 11, 1.2);
  const col = SP('M-14,-10 L-10,-10 L-8,-62 Q-8,-72 -14,-74 L-18,-72 Q-12,-68 -13,-60Z'); V(col, gd, -12, -40, 30, 1.6); for (const y of [-24, -40, -56]) L(SP(`M-14,${y} Q-11,${y - 2} -9,${y}`), gd2, 1.2);
  const neck = SP('M-14,-74 Q2,-82 14,-70 Q22,-58 20,-40 Q18,-24 10,-12 L6,-12 Q14,-26 15,-42 Q16,-58 8,-66 Q-2,-74 -12,-70Z'); V(neck, gd, 4, -48, 34, 1.6);
  g.save(); g.clip(neck); F(E(10, -60, 6, 14), 'rgba(255,255,255,.35)'); g.restore();
  const vib = sing ? Math.sin(o.t * 40) * 1.2 : 0;
  for (let i = 0; i < 6; i++) { const x0 = -9 + i * 3.4, ytop = -66 + i * 2 + (i > 3 ? (i - 3) * 3 : 0), ybot = -12; L(SP(`M${x0},${ytop} Q${x0 + vib * (i % 2 ? 1 : -1)},${(ytop + ybot) / 2} ${x0 + i * .6},${ybot}`), sing ? '#fff7c0' : 'rgba(255,248,220,.85)', 1); }
  if (sing) glowB(-2, -40, 22, 'rgba(255,240,160,.4)');
  g.save(); g.translate(14, -80); g.rotate(m === 4 ? .2 : Math.sin(o.t * 1.8) * .05);  // la testa della dama
  V(SP('M-12,6 Q-16,-4 -10,-12 Q-6,-18 2,-16 Q10,-16 12,-8 Q8,-10 4,-8 L-4,12Z'), gd2, -4, -2, 14, 1.4);
  const face = SP('M-5,-4 Q-5,-11 2,-11 Q8,-11 8,-4 Q8,3 5,6 Q2,7 -1,6 Q-5,3 -5,-4Z'); V(face, '#f4d890', 2, -2, 10);
  for (let i = 0; i < 4; i++) L(SP(`M${-8 + i * 2},${-10 + i} Q${-12 + i * 2},${2 + i} ${-8 + i},${10 + i}`), gd2, 1);
  eyesX(o, '#f4d890', [[1, -3, 2.2, 1], [6, -3.2, 1.8, -1]], 'almond', '#7a4a10'); browsX(o, [[1, -6.6, 4, 1], [6, -6.8, 3.2, -1]], gd2, 1.2, 'arch');
  mouthX(o, 3, 3.6, 3.6, sing ? 'oh' : 'smile', { lips: '#c8603a' }); F(E(-1, 1, 1.6, 1), 'rgba(230,120,90,.35)');
  if (big) { V(SP('M-6,-10 L-7,-19 L-3,-14 L1,-21 L4,-14 L8,-19 L7,-10Z'), '#fff0a0', 1, -14, 8, 1.2); glowB(1, -16, 14, 'rgba(255,240,180,.6)'); }
  g.restore();
  if (sing) for (let i = 0; i < 3; i++) { const k = (o.t * 1.4 + i / 3) % 1, x = 18 + k * 26, y = -50 - k * 20 + Math.sin(k * 9 + i) * 4; g.save(); g.globalAlpha = 1 - k; L(SP(`M${x},${y} L${x},${y - 9} L${x + 5},${y - 11}`), '#1b1238', 1.6); V(E(x - 2, y, 2.6, 2), big ? '#c87aff' : '#ffd35a', x - 2, y, 2.6, .8); g.restore(); }
  g.restore();
}

function gallinaD(o) {                                            // la Gallina dalle Uova d'Oro: gallinona fulva con le piume che luccicano d'oro, cresta rossa, bargigli, zampe gialle; cova e lancia uova d'oro
  const fe = '#c8843a', fe2 = '#e8a84a', gold = '#f2c43a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, th = u < 0 ? -u : 0;
  const bob = w ? -Math.abs(Math.sin(o.ph * 1.5)) * 3 : Math.sin(o.t * 2.4) * .6, peck = w ? Math.max(0, Math.sin(o.ph * 1.5)) * .2 : 0;
  g.save(); g.translate(0, bob);
  for (const [x, off] of [[-6, Math.PI], [6, 0]]) { const p2 = o.ph * 1.5 + off, a = w ? Math.sin(p2) * 5 : 0, lift = w ? Math.max(0, Math.cos(p2)) * 4 : 0;
    L(SP(`M${x},-20 L${x + a * .5},${-8 - lift} L${x + a},${-lift}`), '#e8a020', 2.6); for (const t2 of [-4, 0, 5]) L(SP(`M${x + a},${-lift} l${t2},1.4`), '#e8a020', 1.6); }
  const tl = Math.sin(o.t * 3) * .1; g.save(); g.translate(-18, -40); g.rotate(-.3 + tl);           // coda
  for (const [a, l, c] of [[-1.2, 24, '#5a3a2a'], [-.8, 26, '#2a5a4a'], [-.4, 22, '#5a3a2a']]) { g.save(); g.rotate(a); V(SP(`M0,0 Q-4,${-l * .5} 2,${-l} Q6,${-l * .5} 4,0Z`), c, 2, -l / 2, l / 2, 1.2); g.restore(); } g.restore();
  const body = SP('M-22,-36 Q-22,-54 -2,-54 Q16,-54 20,-40 Q22,-22 8,-16 Q-10,-12 -18,-22 Q-24,-28 -22,-36Z'); V(body, fe, -1, -34, 24);
  g.save(); g.clip(body); F(E(6, -24, 14, 10), fe2); for (let i = 0; i < 5; i++) { const x = -14 + i * 7, y = -44 + (i % 2) * 6; L(SP(`M${x},${y} q3,3 6,0`), dk(fe, .2), 1); }
  for (let i = 0; i < 5; i++) { const k = (o.t * .7 + i / 5) % 1; if (k < .25) F(SP(`M${-12 + i * 8},${-46 + (i % 3) * 8} l1,2 l2,1 l-2,1 l-1,2 l-1,-2 l-2,-1 l2,-1Z`), '#fff7c0'); } g.restore();
  const wf = up ? -.6 * up : th ? .4 : w ? Math.sin(o.ph * 3) * .15 : 0;                             // ala
  g.save(); g.translate(-4, -40); g.rotate(wf); const wg = SP('M-2,0 Q-14,4 -16,14 Q-6,12 2,16 Q10,10 10,2 Q4,-2 -2,0Z'); V(wg, dk(fe, .1), -3, 7, 12, 1.4); g.save(); g.clip(wg); for (const y of [6, 10, 14]) L(SP(`M-16,${y} L10,${y - 4}`), dk(fe, .3), 1); g.restore(); g.restore();
  g.save(); g.translate(14, -54); g.rotate(-peck + (m === 3 ? -.15 : m === 4 ? .25 : th ? .2 : Math.sin(o.t * 2) * .05));
  V(SP('M-8,10 Q-10,-4 -2,-10 Q6,-14 10,-6 Q12,4 8,12Z'), fe2, 0, 0, 12);
  for (const [x, h] of [[-3, 8], [1, 10], [5, 8]]) V(E(x, -11 - h * .3, 3, h * .5), '#e8283a', x, -12, 3, 1);
  const op = m === 3 || th > .3 ? 1 : 0; V(SP(`M8,-3 L17,${-1 - op} L9,1Z`), '#f2c43a', 12, -1, 5, 1); if (op) V(SP('M9,1 L16,3 L8,3Z'), '#e8a020', 12, 2, 4, .9);
  V(SP('M8,3 Q10,9 7,10 Q5,8 6,3Z'), '#e8283a', 7, 6, 3, 1);
  eyesX(o, fe2, [[4, -4, 2.4, -1]], 'round', '#2a1a10'); browsX(o, [[4, -7.6, 4, -1]], dk(fe, .4), 1.4, 'arch');
  g.restore();
  if (up > .2 || th > .1) { const ex = th ? 20 + th * 24 : 0, ey = th ? -30 - th * 10 : -12, eg = SP(`M${ex},${ey - 7} Q${ex + 5},${ey - 6} ${ex + 5},${ey} Q${ex + 4},${ey + 5} ${ex},${ey + 5} Q${ex - 4},${ey + 5} ${ex - 5},${ey} Q${ex - 5},${ey - 6} ${ex},${ey - 7}Z`);
    glowB(ex, ey, 12, 'rgba(255,220,100,.6)'); V(eg, gold, ex, ey, 6, 1.2); F(E(ex - 1.6, ey - 3, 1.4, 2), 'rgba(255,255,255,.7)'); }
  g.restore();
}

function cavnuvoleD(o) {                                          // il Cavaliere delle Nuvole: armatura argento-azzurra, elmo con le ali, mantello bianco come il cielo, lancia con la bandierina; sta in piedi su una nuvoletta che vola
  const arm = '#c8d4e8', arm2 = dk(arm, .25), cape = '#f4f6fc', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, th = u < 0 ? -u : 0;
  const fl = Math.sin(o.t * 2) * 3 + (w ? Math.sin(o.ph) * 2 : 0);
  g.save(); g.translate(th * 10, -16 + fl);
  for (let i = 0; i < 3; i++) { const k = (o.t * .8 + i / 3) % 1; g.save(); g.globalAlpha = (1 - k) * .5; F(E(-26 - k * 20, 10, 6 + k * 6, 3 + k * 2), '#ffffff'); g.restore(); }
  const cw = Math.sin(o.t * 2.6) * 3; V(SP(`M-6,-86 Q-18,-64 ${-26 + cw},-34 L${-8 + cw * .4},-30 Q-6,-60 4,-82Z`), cape, -14, -58, 24, 1.6); F(SP(`M${-26 + cw},-34 L${-8 + cw * .4},-30 L${-9 + cw * .4},-34 L${-24 + cw},-38Z`), '#9ab8e8');
  for (const [x, off, c] of [[-4, 0, arm2], [5, 1, arm]]) { const sw2 = Math.sin(o.t * 1.6 + off) * 1.5; taper(x, -42, x + 1 + sw2, -22, 5.6, 4.2, c, 1.4); taper(x + 1 + sw2, -22, x + 2, -6, 4.4, 3.6, c, 1.4); V(SP(`M${x - 3},-8 L${x + 8},-8 Q${x + 11},-6 ${x + 10},-3 L${x - 3},-3Z`), arm2, x + 3, -5, 6, 1.2); }
  for (const [x, y, r] of [[-20, 0, 11], [-6, -2, 14], [10, -1, 13], [22, 1, 9], [0, 6, 12], [-14, 6, 9], [16, 6, 9]]) { V(E(x, y, r, r * .72), '#ffffff', x, y, r, 1.4); g.save(); g.clip(E(x, y, r, r * .72)); F(E(x, y + r * .5, r, r * .4), '#d8e4f8'); g.restore(); }
  const hb = limb(-7, -78, 1.9 - th * .3 + up * .2, 12, -.5, 11, 4, 3.2, 2.6, arm2); V(E(hb[0], hb[1], 3.4, 3.4), arm2, hb[0], hb[1], 3.4, 1.2);
  g.save(); g.translate(hb[0] - 2, hb[1] - 2); V(SP('M-8,-12 L8,-12 L8,2 Q0,12 -8,2Z'), '#2f6fd6', 0, -3, 10, 1.4); F(SP('M-6,-10 L6,-10 L6,1 Q0,9 -6,1Z'), '#4a8ae8'); V(SP('M-4,-4 Q-6,-8 -2,-8 Q0,-10 2,-8 Q6,-8 4,-4 Q2,-2 0,-3 Q-2,-2 -4,-4Z'), '#ffffff', 0, -6, 4, .8); g.restore();
  const tor = SP('M-11,-84 Q0,-90 11,-84 Q13,-62 11,-42 L-11,-42 Q-13,-62 -11,-84Z'); V(tor, arm, 0, -63, 22); g.save(); g.clip(tor); F(E(5, -70, 5, 12), 'rgba(255,255,255,.55)'); L(SP('M0,-86 L0,-42'), arm2, 1.4); g.restore();
  V(SP('M-12,-46 L12,-46 L12,-40 L-12,-40Z'), '#2f6fd6', 0, -43, 12, 1.2); V(E(0, -43, 2.4, 2.4), '#f2c43a', 0, -43, 2.4, .8);
  g.save(); g.translate(2, -96); g.rotate(m === 3 ? -.1 : m === 4 ? -.24 : Math.sin(o.t * 2) * .03);
  const hm = SP('M-9,4 Q-11,-13 1,-14 Q13,-13 12,4 L12,8 L-9,8Z'); V(hm, arm, 1, -3, 13, 1.6); g.save(); g.clip(hm); F(E(-3, -8, 5, 3), 'rgba(255,255,255,.5)'); g.restore();
  F(SP('M2,-2 L13,-2 L13,2 L2,2Z'), '#1c1a2a'); F(E(8, 0, 1.4, 1), m === 4 ? '#ff8a8a' : '#8ad8ff'); L(SP('M2,4 L12,4 M2,6 L12,6'), arm2, .9);
  for (const s of [-1, 1]) { const wa = Math.sin(o.t * 5) * .12; g.save(); g.translate(s < 0 ? -8 : 10, -6); g.rotate(s * (.4 + wa) - .2); V(SP(`M0,0 Q${s * 6},-12 ${s * 4},-20 Q${s * 10},-12 ${s * 12},-8 Q${s * 6},-4 0,0Z`), '#ffffff', s * 6, -8, 8, 1.2); g.restore(); }
  g.restore();
  const pv = up ? [10, -100] : th ? [26 + th * 6, -66] : [16, -60], rr = up ? -.2 : th ? 1.3 : .5;
  armTo(7, -78, pv[0], pv[1], 12, 11, 4, 3.2, 2.6, arm, up ? -1 : 1);
  g.save(); g.translate(pv[0], pv[1]); g.rotate(rr);
  V(SP('M-1.6,20 L-1.6,-54 L1.6,-54 L1.6,20Z'), '#d8c8a0', 0, -17, 36, 1.2); V(SP('M-3,-54 L0,-68 L3,-54Z'), '#e3e9f4', 0, -60, 7, 1.2);
  const fw = Math.sin(o.t * 6) * 2; V(SP(`M1.6,-52 L${14 + fw},-48 L1.6,-44Z`), '#2f6fd6', 7, -48, 6, 1);
  g.restore(); V(E(pv[0], pv[1], 3.4, 3.4), arm, pv[0], pv[1], 3.4, 1.2);
  g.restore();
}
Object.assign(DRAW, { dragotempesta: dragotempestaD, jack: o => jackD(o, 0), jackre: o => jackD(o, 1), arpa: o => arpaD(o, 0), arpaincantata: o => arpaD(o, 1), gallina: gallinaD, cavnuvole: cavnuvoleD });
// ---------- Pass Stagione 2 (dicembre): Yeti delle Nevi ----------
function yetiD(o) {                                               // lo Yeti delle Nevi: bestione col pelo bianco a ciuffi, faccia e mani azzurro-grigie, corna corte, fiato di ghiaccio; lancia palle di neve
  const fur = '#eef2f8', fd = '#c4cede', sk = '#8a9ab8', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, th = u < 0 ? -u : 0;
  const b = bobOf(o, 3.4);
  const tuft = (x, y, r, a = 0) => { V(SP(`M${x - r},${y} Q${x - r * .6},${y + r * 1.3} ${x},${y + r * .9} Q${x + r * .6},${y + r * 1.4} ${x + r},${y} Q${x},${y - r * 1.1} ${x - r},${y}Z`), fur, x, y, r, 1.4); };
  g.save(); g.translate(0, b);
  for (const [x, off, c] of [[-8, Math.PI, fd], [10, 0, fur]]) { const p2 = o.ph + off, sw = w ? Math.sin(p2) * 8 : 0, lift = w ? Math.max(0, Math.cos(p2)) * 5 : 0;      // gambe corte e pelose, piedoni
    V(SP(`M${x - 10},-40 Q${x - 12 + sw * .5},-20 ${x - 9 + sw},${-6 - lift} L${x + 9 + sw},${-6 - lift} Q${x + 12 + sw * .5},-20 ${x + 10},-40Z`), c, x, -24, 12, 1.8);
    V(SP(`M${x - 11 + sw},${-8 - lift} Q${x - 12 + sw},${-lift} ${x - 6 + sw},${-lift} L${x + 16 + sw},${-lift} Q${x + 18 + sw},${-6 - lift} ${x + 10 + sw},${-9 - lift}Z`), sk, x + 3, -4, 12, 1.4); }
  const hb = limb(-16, -92, 1.9 + (w ? Math.sin(o.ph) * .5 : 0) - th * .3, 22, -.4, 20, 9, 7, 6, fd); V(E(hb[0], hb[1], 7, 6), sk, hb[0], hb[1], 7, 1.4);   // braccio dietro
  const body = SP('M-30,-80 Q-34,-112 -6,-120 Q24,-122 30,-96 Q36,-66 26,-42 Q6,-30 -16,-36 Q-32,-48 -30,-80Z'); V(body, fur, -2, -78, 34);
  g.save(); g.clip(body); F(E(8, -70, 20, 26), '#ffffff'); for (let i = 0; i < 14; i++) { const x = -26 + (i * 13) % 52, y = -112 + (i * 17) % 76; L(SP(`M${x},${y} q3,6 0,10`), fd, 1.3); } g.restore();
  for (const [x, y, r] of [[-30, -60, 7], [-24, -42, 8], [26, -46, 7], [-8, -36, 8], [12, -36, 7]]) tuft(x, y, r);
  g.save(); g.translate(14, -122); g.rotate(m === 3 ? -.12 : m === 4 ? .2 : Math.sin(o.t * 1.7) * .05);                  // testa
  for (const s of [-1, 1]) V(SP(`M${s < 0 ? -10 : 6},-14 Q${s < 0 ? -18 : 14},-26 ${s < 0 ? -12 : 12},-30 Q${s < 0 ? -10 : 8},-22 ${s < 0 ? -4 : 2},-16Z`), '#e8e2cc', s < 0 ? -11 : 9, -22, 8, 1.4);
  const hd = SP('M-18,4 Q-20,-18 -2,-22 Q16,-24 20,-8 Q22,6 14,14 Q0,20 -12,14 Q-18,10 -18,4Z'); V(hd, fur, 0, -3, 20);
  for (const [x, y] of [[-14, -16], [-4, -22], [8, -22]]) tuft(x, y, 5);
  const face = SP('M-6,-8 Q4,-14 14,-8 Q18,2 14,10 Q4,15 -4,10 Q-9,2 -6,-8Z'); V(face, sk, 4, 1, 12, 1.4);
  eyesX(o, sk, [[1, -3, 3, 1], [10, -3.4, 2.6, -1]], 'almond', '#3ad8ff'); browsX(o, [[1, -7.4, 6, 1], [10, -7.6, 5, -1]], fd, 3, 'bushy');
  F(E(15, 1.6, 2.6, 2), '#4a5a78'); mouthX(o, 6, 8, 11, m === 3 || th > .3 ? 'snarl' : 'grin');
  if (m === 3 || th > .3) { g.save(); g.globalAlpha = .6; for (let i = 0; i < 3; i++) F(E(20 + i * 7, 8 + i * 2, 4 + i * 2, 2.6 + i), 'rgba(220,240,255,.7)'); g.restore(); }   // fiato di ghiaccio
  g.restore();
  const pv = up ? [-6 - up * 10, -136] : th ? [40 + th * 6, -104] : [30, -74];                                            // braccio davanti con la palla di neve
  armTo(16, -96, pv[0], pv[1], 22, 20, 9, 7, 6, fur, up ? -1 : 1); V(E(pv[0], pv[1], 7, 6), sk, pv[0], pv[1], 7, 1.4);
  if (!th || th < .5) { const bx = pv[0] + 2, by = pv[1] - 9; V(E(bx, by, 11, 10), '#f8fbff', bx, by, 11, 1.6); F(E(bx - 3, by - 3, 4, 3), '#ffffff'); L(SP(`M${bx - 6},${by + 4} q5,3 10,0`), '#c8d8ee', 1.2); glowB(bx, by, 14, 'rgba(180,230,255,.35)'); }
  g.restore();
}
Object.assign(DRAW, { yeti: yetiD });
// ---------- gruppo 17: Giungla di Mowgli (Mondo 17) ----------
function cobrabiancoD(o) {                                      // il Cobra Bianco, Re del tesoro delle Tane Fredde: arrotolato su un mucchio d'oro che si trascina dietro, cappuccio enorme coi falsi occhi neri cerchiati d'oro, corona, e con la coda stringe l'Ankus del Re (il pungolo d'oro coi rubini); sputa veleno verde
  const sc = '#efe8d4', sc2 = '#cfc4a4', gold = '#e8b830', ru = '#d0203a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, hit = u < 0 ? -u : 0;
  const sw = Math.sin(o.t * 2 + (w ? o.ph * 1.4 : 0)), bob = w ? Math.sin(o.ph * 2) * 1.2 : 0;
  const tube = (p, wd) => { L(p, INK, wd + 4.4); L(p, sc, wd); L(p, 'rgba(255,255,255,.55)', wd * .22); };
  g.save(); g.translate(hit * 6, 0);
  // il mucchio del tesoro
  V(SP('M-46,0 Q-40,-14 -16,-16 Q14,-17 30,-8 Q36,-3 34,0Z'), gold, -6, -8, 36, 1.4);
  for (const [x, y, c] of [[-38, -4, gold], [-28, -9, '#f4cc50'], [-14, -12, gold], [2, -13, '#f4cc50'], [18, -10, gold], [28, -4, '#f4cc50'], [-20, -3, gold], [8, -4, gold]]) { V(E(x, y, 4.4, 2.4), c, x, y, 4.4, 1); L(E(x, y, 2.4, 1.2), 'rgba(160,100,20,.6)', .8); }
  V(SP('M22,-4 L26,-18 L30,-4Z'), '#f4cc50', 26, -10, 6, 1); V(E(26, -18, 4, 2), '#f4cc50', 26, -18, 4, 1); V(E(-30, -2, 3, 2.2), '#3ac8a0', -30, -2, 3, .8);   // calice e gemma
  g.save(); g.translate(0, bob);
  // la coda stringe l'Ankus del Re
  const ax = -40, ay = -14, ar = sw * .06 - up * .25;
  g.save(); g.translate(ax, ay); g.rotate(ar);
  V(SP('M-1.8,4 L-1.8,-46 L1.8,-46 L1.8,4Z'), gold, 0, -20, 24, 1.2); for (const y of [-6, -18, -30]) { V(E(0, y, 3.2, 2), '#c89820', 0, y, 3, .8); F(E(0, y, 1.4, 1.2), ru); }
  V(SP('M0,-44 Q-12,-46 -12,-56 Q-12,-62 -6,-62 Q-9,-56 -6,-52 Q-3,-48 1,-48Z'), gold, -6, -54, 8, 1.2); V(SP('M-1.8,-46 L0,-60 L1.8,-46Z'), '#f4e0a0', 0, -52, 6, 1);   // gancio e punta
  V(E(0, -46, 3, 3), ru, 0, -46, 3, 1); F(E(-1, -47, 1, 1), 'rgba(255,255,255,.8)'); glowB(0, -46, 8, 'rgba(255,60,80,.4)');
  g.restore();
  tube(SP(`M-14,-18 Q-34,-16 -38,-22 Q-44,-30 -36,-30 Q-30,-28 -40,-20`), 6);
  // le spire
  const coil = (cy, rx, ry, wd) => { F(E(-6, cy - 2, rx, ry), dk(sc, .3)); F(E(-6, cy - 4, rx * .7, ry * .55), dk(sc, .45)); tube(SP(`M${-6 - rx},${cy} A${rx},${ry} 0 1 1 ${-6 + rx},${cy} A${rx},${ry} 0 1 1 ${-6 - rx},${cy}`), wd); g.save(); g.globalAlpha = .35; for (let i = 0; i < 9; i++) { const a = Math.PI * (.12 + i * .095); L(SP(`M${-6 + Math.cos(a) * rx},${cy + Math.sin(a) * ry - wd * .3} l0,${wd * .6}`), sc2, 1.2); } g.restore(); };
  coil(-20, 24, 8, 11); coil(-30, 18, 6, 10);
  // il collo
  const nx = 10 - up * 8 + hit * 8, ny = -74 - up * 4;
  chain([[4, -32], [20 + sw * 2, -44], [4 - up * 4, -58], [nx, ny]], 12, 7.4, 6.4, sc, sc2);
  g.save(); g.translate(nx, ny); g.rotate(-up * .2 + hit * .22 + sw * .03);
  // il cappuccio enorme coi falsi occhi
  const hood = SP('M-2,18 Q-30,8 -30,-14 Q-28,-40 -4,-44 Q16,-42 20,-22 Q24,2 8,18Z'); V(hood, sc, -4, -12, 30); g.save(); g.clip(hood);
  F(SP('M-30,-14 Q-28,-40 -4,-44 Q-14,-30 -16,-10 Q-18,8 -2,18 Q-30,8 -30,-14Z'), 'rgba(170,150,110,.35)');
  for (const [x, y, r] of [[-17, -18, 6.4], [9, -24, 4.6]]) { F(E(x, y, r * 1.45, r * 1.3), gold); F(E(x, y, r, r * .95), '#1b1426'); F(E(x - r * .3, y - r * .3, r * .28, r * .26), 'rgba(255,255,255,.35)'); }
  for (let i = 0; i < 5; i++) L(SP(`M-6,${10 - i * 7} Q-1,${8 - i * 7} 4,${10 - i * 7}`), 'rgba(150,120,70,.55)', 1.6);
  g.restore();
  // la testa con la corona
  const hd = SP('M-4,-30 Q2,-41 14,-40 Q28,-38 31,-29 Q32,-21 22,-20 Q8,-19 -2,-23 Q-6,-26 -4,-30Z'); V(hd, sc, 13, -30, 15); g.save(); g.clip(hd); for (let i = 0; i < 4; i++) L(SP(`M${2 + i * 6},-40 l2,4`), 'rgba(150,130,90,.55)', 1); g.restore();
  V(SP('M3,-38 L5,-47 L9,-41 L13,-49 L17,-41 L21,-46 L21,-37 Q12,-40 3,-38Z'), gold, 12, -42, 9, 1.4); for (const x of [5, 13, 21]) V(E(x, x === 13 ? -49 : x === 5 ? -47 : -46, 1.4, 1.4), ru, x, -47, 1.4, .5);
  const op = hit > .2 ? 1 : up ? .45 : 0;
  if (op) { V(SP(`M6,-24 Q20,${-24 + op * 2} 31,-27 Q22,${-18 + op * 7} 6,-22Z`), '#8a2030', 18, -22, 11, 1); for (const x of [20, 26]) { F(PL([x, -25.6, x + 1, -20.6, x + 2, -25.8]), '#ffffff'); F(E(x + 1, -19.6, .8, 1.2), '#8aff6a'); } }
  else { L(SP('M7,-22.6 Q19,-22 30,-26'), '#5a4a30', 1.4); if (o.t % 2.4 < .6) L(SP(`M31,-26 l7,${Math.sin(o.t * 30) * 1.6} m-2,0 l3,-2 m-3,2 l3,2`), ru, 1.2); }
  F(SP('M11,-33 Q16,-37 21,-33 Q16,-30 11,-33Z'), '#ff3a3a', '#ff7a5a'); F(E(16.4, -33, .9, 1.8), '#1b0a10'); if (m === 3 || hit) glowB(16, -33, 7, 'rgba(255,60,60,.5)');
  L(SP(`M10,-35.4 Q16,${m === 3 || hit ? -34.6 : -37.6} 22,-35.6`), '#a89870', 2);
  if (hit > .2) { glowB(40, -25, 16, 'rgba(120,255,120,.55)'); for (let i = 0; i < 4; i++) F(E(36 + i * 7, -25 + i * 1.8, 2.8 - i * .5, 2.4 - i * .4), '#8aff6a'); }
  g.restore();
  g.restore();
  g.restore();
}

function mowgliD(o, fire = 0) {                                 // Mowgli: il cucciolo d'uomo, pelle bruna, capelli neri a caschetto spettinati, perizoma rosso, piedi nudi; bastone. Boss: col Fiore Rosso, la torcia accesa, e la collana di zanne
  const sk = '#b8703e', hair = '#1c1418', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, th = u < 0 ? -u : 0;
  const b = bobOf(o, 3);
  g.save(); g.translate(0, b);
  const foot = f => V(SP(`M${f[0] - 3},${f[1] - 3} Q${f[0] + 8},${f[1] - 4} ${f[0] + 9},${f[1] + 1} L${f[0] - 3},${f[1] + 1}Z`), dk(sk, .08), f[0] + 3, f[1] - 1, 5, 1.1);
  foot(legB(-3, -40, 18, 18, 5, 3.8, 2.8, o, Math.PI, dk(sk, .2), .8));
  const hb = limb(-5, -70, 1.9 + (w ? Math.sin(o.ph) * .6 : 0) - th * .4, 12, -.5, 11, 3.6, 3, 2.4, dk(sk, .18)); V(E(hb[0], hb[1], 2.6, 2.6), dk(sk, .12), hb[0], hb[1], 2.6, 1);
  const tor = SP('M-8,-74 Q2,-78 9,-72 Q11,-56 9,-42 L-9,-42 Q-10,-58 -8,-74Z'); V(tor, sk, 0, -58, 18); g.save(); g.clip(tor); F(E(5, -62, 6, 12), 'rgba(255,220,180,.25)'); L(SP('M-4,-62 Q1,-60 6,-62'), dk(sk, .25), 1); g.restore();
  V(SP('M-10,-44 L10,-44 L11,-36 L6,-30 L1,-38 L-4,-30 L-10,-36Z'), '#c8303a', 0, -37, 11, 1.4); L(SP('M-10,-44 L10,-44'), '#8a1a20', 1.6);
  if (fire) { for (let i = 0; i < 5; i++) { const x = -5 + i * 2.6, y = -71 + Math.abs(i - 2) * -1.2; V(PL([x - 1.2, y, x, y + 5, x + 1.2, y]), '#f4ecd8', x, y + 2, 2, .7); } L(SP('M-7,-72 Q0,-66 8,-71'), '#5a3a20', 1); }
  foot(legB(3, -40, 18, 18, 5.2, 4, 3, o, 0, sk, .8));
  g.save(); g.translate(2, -86); g.rotate(m === 3 ? -.12 : m === 4 ? -.26 : Math.sin(o.t * 2) * .04);
  const face = SP('M-7,-5 Q-7,-13 1,-13 Q9,-13 9,-5 Q9,3 6,7 Q2,9 -2,8 Q-6,5 -7,-5Z'); V(face, sk, 1, -2, 12);
  eyesX(o, sk, [[.8, -2.6, 2.8, 1], [6.6, -2.8, 2.3, -1]], 'almond', '#3a2010'); browsX(o, [[.8, -6.8, 5, 1], [6.6, -7, 4, -1]], hair, 2, m === 3 ? 'thick' : 'arch');
  V(SP('M6,-1 Q10,2 8,4 Q6,4 5.4,2Z'), dk(sk, .05), 7.6, 2, 3, 1); mouthX(o, 3.6, 5.4, 5, m === 0 || m === 1 ? 'smile' : 'grin');
  V(E(-6, -2, 2.2, 3), sk, -6, -2, 2.4, 1);
  V(SP('M-9,2 Q-12,-10 -6,-15 Q0,-19 6,-17 Q12,-16 11,-9 Q7,-12 2,-10 Q-1,-13 -4,-9 Q-6,-5 -6,2 Q-7,6 -9,2Z'), hair, 0, -8, 12, 1.4);
  for (const [x, a] of [[-6, -2.6], [-1, -2], [5, -1.5], [9, -1]]) L(SP(`M${x},-15 l${Math.cos(a) * 4},${Math.sin(a) * 4}`), hair, 2.2);
  g.restore();
  if (fire) {                                                     // il Fiore Rosso
    const pv = up ? [4, -110] : th ? [26 + th * 4, -86] : [16, -68];
    armTo(6, -72, pv[0], pv[1], 11, 10, 3.6, 3, 2.4, sk, up ? -1 : 1);
    g.save(); g.translate(pv[0], pv[1]); g.rotate(up ? -.3 : th ? .9 : .15);
    V(SP('M-2,10 L-2,-18 L2,-18 L2,10Z'), '#6a4426', 0, -4, 14, 1.2); V(SP('M-3.6,-18 L3.6,-18 L3,-22 L-3,-22Z'), '#3a2a20', 0, -20, 4, 1);
    const fl = 1 + Math.sin(o.t * 16) * .12; glowB(0, -30, 26 * fl, 'rgba(255,150,40,.75)');
    F(SP(`M-6,-22 Q-9,-32 -3,${-40 * fl} Q-1,-32 2,${-44 * fl} Q4,-34 7,-36 Q8,-28 6,-22Z`), '#ff6a1a', '#ffb040'); F(SP(`M-3,-22 Q-4,-28 0,-34 Q2,-28 4,-30 Q4,-24 3,-22Z`), '#ffd35a', '#fff0a0');
    g.restore(); V(E(pv[0], pv[1], 2.6, 2.6), sk, pv[0], pv[1], 2.6, 1);
  } else {                                                        // il bastone
    const pv = up ? [2, -104] : th ? [24 + th * 6, -70] : [14, -60], rr = up ? -.6 : th ? 1.4 + th * .3 : .3;
    armTo(6, -72, pv[0], pv[1], 11, 10, 3.6, 3, 2.4, sk, up ? -1 : 1);
    g.save(); g.translate(pv[0], pv[1]); g.rotate(rr); V(SP('M-1.6,16 L-1.6,-34 Q0,-38 1.6,-34 L1.6,16Z'), '#8a6a3a', 0, -9, 26, 1.2); L(SP('M0,-28 l-4,-4 M0,-18 l4,-3'), '#5a8a3a', 1.4); g.restore();
    V(E(pv[0], pv[1], 2.6, 2.6), sk, pv[0], pv[1], 2.6, 1);
  }
  g.restore();
}

function balooD(o) {                                            // Baloo: il vecchio orso bruno della giungla, in piedi, panciuto e bonario, muso chiaro; dà zampate
  const fur = '#7a5a40', fd = dk(fur, .25), mz = '#d8c0a0', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, th = u < 0 ? -u : 0;
  const b = bobOf(o, 2.4);
  const paw = (f, c) => { V(E(f[0] + 3, f[1] - 1, 9, 4.6), c, f[0] + 3, f[1] - 1, 9, 1.2); for (const t2 of [-3, 0, 3]) F(E(f[0] + 10, f[1] - 2 + t2 * .5, 1.1, .8), '#e8e0d0'); };
  g.save(); g.translate(0, b);
  paw(legB(-10, -36, 17, 16, 11, 9, 8, o, Math.PI, fd, .6), fd);
  const ba = limb(-16, -70, 2 + (w ? Math.sin(o.ph) * .4 : 0) + up * .5, 17, -.6, 15, 10, 8.4, 7.4, fd); V(E(ba[0], ba[1], 7, 6.4), fd, ba[0], ba[1], 7, 1.2);
  const body = SP('M-26,-56 Q-30,-88 -6,-94 Q18,-96 24,-74 Q32,-50 22,-34 Q2,-26 -16,-30 Q-28,-38 -26,-56Z'); V(body, fur, -2, -62, 32);
  g.save(); g.clip(body); F(E(6, -50, 16, 20), '#a8886a'); for (let i = 0; i < 6; i++) L(SP(`M${-22 + i * 6},${-88 + (i % 2) * 5} q2,4 0,8`), fd, 1.2); g.restore();
  paw(legB(8, -36, 17, 16, 11.4, 9.4, 8.4, o, 0, fur, .6), fur);
  g.save(); g.translate(8, -100); g.rotate(up ? -.2 * up : th ? .2 : m === 4 ? .2 : Math.sin(o.t * 1.6) * .05);
  V(E(-10, -14, 6, 6), fur, -10, -14, 6, 1.4); V(E(7, -16, 5.4, 5.4), fur, 7, -16, 5.4, 1.4); F(E(-10, -14, 3, 3), '#c8a080'); F(E(7, -16, 2.6, 2.6), '#c8a080');
  const hd = SP('M-16,0 Q-18,-16 -2,-18 Q14,-18 16,-6 Q20,6 12,12 Q0,16 -10,10 Q-18,6 -16,0Z'); V(hd, fur, 0, -2, 18);
  V(E(9, 3, 10, 7.6), mz, 9, 3, 10, 1.4); V(E(16, -1, 4, 3), '#2a1a14', 16, -1, 4, 1); F(E(15, -2, 1.2, .8), 'rgba(255,255,255,.6)');
  eyesX(o, fur, [[-1, -6, 2.6, 1], [8, -7, 2.2, -1]], 'beady', '#2a1a14'); browsX(o, [[-1, -10.4, 5, 1], [8, -11.4, 4, -1]], dk(fur, .45), 2.2, 'bushy');
  mouthX(o, 9, 7, 7, m === 3 || th > .3 ? 'snarl' : 'smile');
  g.restore();
  const pv = up ? [24, -126] : th ? [46 + th * 6, -72] : [26, -52];                                                          // la zampata
  armTo(14, -76, pv[0], pv[1], 16, 15, 10.4, 8.8, 7.8, fur, up ? -1 : 1); V(E(pv[0], pv[1], 7.6, 6.6), dk(fur, .1), pv[0], pv[1], 7, 1.4); for (const t2 of [-3, 0, 3]) F(E(pv[0] + 6, pv[1] + t2, 1.2, .9), '#e8e0d0');
  if (th > .3) { g.save(); g.globalAlpha = th * .7; L(SP(`M${pv[0] - 4},${pv[1] - 22} Q${pv[0] + 16},${pv[1] - 10} ${pv[0] + 12},${pv[1] + 16}`), '#fff4c0', 3); g.restore(); }
  g.restore();
}

function bagheeraD(o, nera = 0) {                               // Bagheera: la pantera nera, elegante, occhi verde-oro, coda lunga; salta e graffia. Miniboss: occhi che brillano, rosetta delle macchie viola, collare d'oro spezzato
  const fur = nera ? '#1c1626' : '#26222e', fd = '#121018', hi = nera ? 'rgba(170,120,255,.45)' : 'rgba(150,160,200,.35)', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, th = u < 0 ? -u : 0;
  const crouch = up * 6, leap = th * 10;
  const b = w ? -Math.abs(Math.sin(o.ph * 1.2)) * 2.5 : Math.sin(o.t * 2.2) * .8;
  g.save(); g.translate(leap, b + crouch - leap * .6);
  const tw = Math.sin(o.t * 2.4); L(SP(`M-28,-34 Q-46,${-30 + tw * 6} -50,${-48 + tw * 8} Q-52,${-58 + tw * 6} -44,${-60 + tw * 4}`), fd, 7.4); L(SP(`M-28,-34 Q-46,${-30 + tw * 6} -50,${-48 + tw * 8} Q-52,${-58 + tw * 6} -44,${-60 + tw * 4}`), fur, 5);
  for (const [x, off] of [[-20, Math.PI], [14, 0]]) { const f = legB(x, -26, 12, 13, 6.4, 5, 4.4, o, off * 1.2, fd, .7); V(E(f[0] + 2, f[1], 5, 2.6), fd, f[0] + 2, f[1], 5, 1); }
  const body = SP('M-30,-32 Q-30,-46 -10,-46 Q12,-48 24,-42 Q30,-34 22,-22 Q0,-18 -22,-22 Q-32,-24 -30,-32Z'); V(body, fur, -3, -34, 28);
  g.save(); g.clip(body); F(E(0, -44, 22, 4), hi); if (nera) for (let i = 0; i < 7; i++) { const x = -22 + i * 7, y = -38 + (i % 2) * 6; L(E(x, y, 2.4, 2), 'rgba(170,120,255,.35)', 1); } g.restore();
  for (const [x, off] of [[-12, Math.PI * .5], [20, Math.PI * 1.5]]) { const f = legB(x, -24, 12, 13, 6.6, 5.2, 4.6, o, off * 1.2, fur, .7); V(E(f[0] + 2, f[1], 5.4, 2.8), fur, f[0] + 2, f[1], 5, 1); if (th > .3) for (const t2 of [-2, 0, 2]) L(SP(`M${f[0] + 6},${f[1] + t2} l3,1`), '#f4f0e8', 1); }
  g.save(); g.translate(26, -46); g.rotate(up ? .25 : th ? -.15 : m === 4 ? .2 : Math.sin(o.t * 1.6) * .04);
  V(PL([-8, -6, -6, -16, 0, -8]), fur, -5, -10, 6, 1.4); V(PL([0, -8, 4, -17, 7, -7]), fur, 4, -11, 6, 1.4); F(PL([-6.6, -8, -5.6, -13, -2.6, -8.6]), '#5a4060');
  const hd = SP('M-10,2 Q-12,-10 0,-10 Q12,-10 16,-3 Q20,2 16,6 Q4,10 -6,8 Q-11,6 -10,2Z'); V(hd, fur, 2, -1, 14); g.save(); g.clip(hd); F(E(2, -8, 10, 3), hi); g.restore();
  V(E(15, 1, 2.2, 1.6), '#3a2a3a', 15, 1, 2, .8);
  const ec = nera ? '#d8a0ff' : '#c8e040'; F(SP('M1,-4 Q5,-7 9,-4 Q5,-2 1,-4Z'), ec, nera ? '#e8c8ff' : '#e8ff80'); F(E(5, -4, .7, 1.4), '#0a0810'); if (nera) glowB(5, -4, 8, 'rgba(200,140,255,.6)');
  browsX(o, [[5, -7.6, 6, -1]], '#0a0810', 1.6, m === 3 || th ? 'thick' : 'flat');
  const op = m === 3 || th > .3; if (op) { F(SP('M6,4 Q12,10 18,5 Z'), '#7a1a30'); F(PL([9, 4.6, 10, 8, 11, 4.8]), '#ffffff'); F(PL([14, 4.4, 15, 7.4, 16, 4.4]), '#ffffff'); } else L(SP('M6,5 Q11,7 16,5'), '#0a0810', 1.2);
  for (const s of [-1, 1]) L(SP(`M16,${2 + s} l8,${s * 2}`), 'rgba(240,240,250,.6)', .7);
  if (nera) { V(SP('M-9,6 Q0,12 8,8 L7,11 Q0,15 -9,9Z'), '#e8b830', 0, 9, 9, 1); F(E(-2, 11, 1.6, 1.6), '#c8303a'); }
  g.restore();
  g.restore();
}

function hathiD(o, re = 0) {                                    // Hathi: l'elefante capo della giungla, grigio, orecchie enormi, zanne; carica. Re: gualdrappa rossa e oro sulla schiena e sulla fronte, zanne con anelli d'oro
  const sk = '#8a8a96', sd = dk(sk, .22), u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, th = u < 0 ? -u : 0;
  const b = w ? -Math.abs(Math.sin(o.ph)) * 2.5 : Math.sin(o.t * 1.6) * 1;
  g.save(); g.translate(th * 12, b);
  const leg = (x, off, c) => { const p = o.ph + off, a = w ? Math.sin(p) * 6 : 0, lift = w ? Math.max(0, Math.cos(p)) * 4 : 0; V(SP(`M${x - 8},-46 L${x + 8},-46 L${x + 8 + a},${-4 - lift} Q${x + a},${-lift + 1} ${x - 8 + a},${-4 - lift}Z`), c, x + a, -24, 12, 1.6); for (const t2 of [-4, 0, 4]) F(E(x + a + t2, -3 - lift, 1.8, 1.2), '#e8e4d8'); };
  leg(-24, Math.PI, sd); leg(14, 0, sd);
  L(SP(`M-44,-60 Q-52,${-48 + Math.sin(o.t * 3) * 4} -50,-36`), sd, 2.4);
  const body = SP('M-46,-60 Q-48,-96 -10,-100 Q30,-102 40,-76 Q44,-52 32,-42 Q0,-34 -34,-40 Q-48,-46 -46,-60Z'); V(body, sk, -4, -70, 44);
  g.save(); g.clip(body); F(E(-4, -46, 40, 10), 'rgba(40,30,60,.18)'); for (let i = 0; i < 6; i++) L(SP(`M${-30 + i * 12},-60 q3,4 0,8`), sd, 1); g.restore();
  if (re) { const gw = SP('M-28,-98 Q0,-104 24,-96 L28,-62 Q0,-56 -30,-62Z'); V(gw, '#c8202a', -2, -80, 28, 1.6); g.save(); g.clip(gw); for (let i = 0; i < 6; i++) F(SP(`M${-28 + i * 10},-62 l5,-8 l5,8Z`), '#e8b830'); L(SP('M-30,-90 L28,-90'), '#e8b830', 2.4); g.restore(); for (let i = 0; i < 6; i++) V(E(-26 + i * 10, -58, 2.2, 3), '#e8b830', -26 + i * 10, -58, 2.4, .8); }
  leg(-14, Math.PI * .5, sk); leg(26, Math.PI * 1.5, sk);
  g.save(); g.translate(36, -78); g.rotate(up ? -.25 : th ? .1 : m === 4 ? .15 : Math.sin(o.t * 1.4) * .04);
  const ef = Math.sin(o.t * 2.2) * .12; g.save(); g.translate(-6, -4); g.rotate(-.1 + ef); const ear = SP('M0,-14 Q-26,-22 -30,0 Q-28,20 -6,22 Q2,10 2,0Z'); V(ear, sk, -14, 2, 22, 1.8); g.save(); g.clip(ear); F(E(-12, 2, 12, 14), '#b89aa8'); g.restore(); g.restore();
  const hd = SP('M-6,-18 Q8,-26 20,-16 Q26,-6 22,8 Q14,14 6,12 Q-6,10 -8,-2 Q-10,-12 -6,-18Z'); V(hd, sk, 8, -4, 20);
  if (re) { V(SP('M2,-18 Q12,-24 20,-16 L16,-8 Q10,-12 4,-10Z'), '#c8202a', 11, -15, 9, 1.2); V(E(12, -16, 2.4, 2.4), '#e8b830', 12, -16, 2.4, .8); }
  const tr = up ? -1 : th ? .8 : Math.sin(o.t * 1.8) * .4;                                                                 // proboscide
  const tp = [[18, 4], [26, 16 + tr * 4], [26 + tr * 10, 30 + tr * 2], [22 + tr * 18, up ? -2 : 40]];
  chain(tp, 12, 6, 3, sk);
  for (const s of [-1, 1]) { V(SP(`M${14 + s},8 Q${22 + s},18 ${34 + s * 2},14 Q${24},12 ${18},6Z`), '#f4eed8', 24, 11, 8, 1.2); if (re) V(E(22 + s, 12, 2, 2.6), '#e8b830', 22, 12, 2, .7); }
  eyesX(o, sk, [[10, -6, 2.4, -1]], 'almond', '#2a1a14'); browsX(o, [[10, -10, 5, -1]], sd, 2, m === 3 || th ? 'thick' : 'flat');
  g.restore();
  if (up > .5) { g.save(); g.globalAlpha = .6; for (let i = 0; i < 3; i++) F(E(30 + i * 4, -96 - i * 6, 4 + i * 2, 2 + i), 'rgba(200,230,255,.6)'); g.restore(); }   // barrito
  g.restore();
}
Object.assign(DRAW, { cobrabianco: cobrabiancoD, mowgli: o => mowgliD(o, 0), mowglire: o => mowgliD(o, 1), baloo: balooD, bagheera: o => bagheeraD(o, 0), bagheerare: o => bagheeraD(o, 1), hathi: o => hathiD(o, 0), hathire: o => hathiD(o, 1) });
// ---------- gruppo 18: Isola degli Oni (Mondo 18) ----------
function momotaroD(o, boss = 0) {                               // Momotaro, il ragazzo nato dalla pesca: hachimaki bianca con la pesca, codino, kimono blu a pesche, hakama grigia, katana. Boss: armatura laccata rossa, elmo col mezzaluna d'oro, stendardo con la pesca sulla schiena
  const sk = '#f2c8a0', hair = '#1c1418', kim = boss ? '#b0283a' : '#2a4a9a', hak = '#5a5a6a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, th = u < 0 ? -u : 0;
  const b = bobOf(o, 3), peach = (x, y, r) => { V(SP(`M${x},${y + r} Q${x - r * 1.2},${y + r * .2} ${x - r * .6},${y - r * .6} Q${x},${y - r * .9} ${x},${y - r * 1.3} Q${x},${y - r * .9} ${x + r * .6},${y - r * .6} Q${x + r * 1.2},${y + r * .2} ${x},${y + r}Z`), '#ffa0a8', x, y, r, .8); F(SP(`M${x},${y - r * 1.2} q${r * .9},${-r * .5} ${r * 1.3},${-r * .1} q${-r * .6},${r * .5} ${-r * 1.3},${r * .1}Z`), '#5aa84a'); };
  g.save(); g.translate(0, b);
  if (boss) {                                                   // lo stendardo con la pesca
    const fl = Math.sin(o.t * 3) * 3; L(SP('M-10,-60 L-14,-138'), '#3a2a20', 2.6);
    V(SP(`M-14,-136 L-40,${-134 + fl} L-38,${-96 + fl} L-13,-98Z`), '#f4ecd8', -26, -116, 14, 1.4); peach(-27, -118 + fl * .6, 7);
  }
  const sand = f => V(SP(`M${f[0] - 3},${f[1] - 2} L${f[0] + 8},${f[1] - 2} L${f[0] + 8},${f[1] + 1} L${f[0] - 3},${f[1] + 1}Z`), '#c8a060', f[0] + 2, f[1], 5, 1);
  sand(legB(-3, -42, 18, 18, 5.6, 4.4, 3.2, o, Math.PI, dk(hak, .2), .8));
  const hb = limb(-5, -72, 1.9 + (w ? Math.sin(o.ph) * .6 : 0) - th * .3, 12, -.5, 11, 4.6, 4, 3, dk(kim, .2)); V(E(hb[0], hb[1], 2.8, 2.8), dk(sk, .1), hb[0], hb[1], 2.8, 1);
  const tor = SP('M-9,-78 Q2,-82 10,-76 Q12,-60 11,-44 L-11,-44 Q-12,-62 -9,-78Z'); V(tor, kim, 0, -60, 18); g.save(); g.clip(tor);
  if (boss) { for (let i = 0; i < 4; i++) { L(SP(`M-12,${-70 + i * 7} L12,${-70 + i * 7}`), '#e8b830', 1.6); } } else { peach(-3, -60, 4); peach(6, -52, 3.4); }
  F(SP('M-2,-78 L4,-78 L1,-58Z'), '#f4ecd8'); g.restore(); V(SP('M-12,-48 L12,-48 L12,-44 L-12,-44Z'), boss ? '#e8b830' : '#c8303a', 0, -46, 12, 1);
  sand(legB(3, -42, 18, 18, 6, 4.6, 3.4, o, 0, hak, .8));
  { const sw2 = w ? Math.sin(o.ph) * 3 : 0; V(SP(`M-11,-46 L11,-46 L${16 + sw2},-18 Q0,-14 ${-16 + sw2},-18Z`), hak, 0, -32, 16, 1.6); for (const x of [-6, 0, 6]) L(SP(`M${x},-44 L${x * 1.5 + sw2},-19`), dk(hak, .25), 1.2); }
  if (boss) for (const s of [-1, 1]) V(SP(`M${s * 6 - 7},-80 L${s * 6 + 7},-80 L${s * 6 + 8},-70 L${s * 6 - 8},-70Z`), '#8a1a28', s * 6, -75, 8, 1.2);   // spallacci
  g.save(); g.translate(2, -88); g.rotate(m === 3 ? -.1 : m === 4 ? -.24 : Math.sin(o.t * 2) * .04);
  const face = SP('M-7,-5 Q-7,-13 1,-13 Q9,-13 9,-5 Q9,3 6,7 Q2,9 -2,8 Q-6,5 -7,-5Z'); V(face, sk, 1, -2, 12);
  eyesX(o, sk, [[.8, -2.6, 2.7, 1], [6.6, -2.8, 2.2, -1]], 'almond', '#2a1a10'); browsX(o, [[.8, -6.6, 5, 1], [6.6, -6.8, 4, -1]], hair, 2.2, m === 3 ? 'thick' : 'arch');
  V(SP('M6,-1 Q9,1 7.6,3 Q6,3 5.6,1.6Z'), dk(sk, .05), 7, 1.6, 2.4, .9); mouthX(o, 3.6, 5.2, 5, m === 3 ? 'grin' : 'smile');
  V(SP('M-9,1 Q-11,-12 -2,-15 Q8,-17 10,-9 Q5,-12 0,-11 Q-5,-10 -7,-4 Q-7,0 -9,1Z'), hair, 0, -8, 12, 1.4);
  V(SP('M-6,-16 Q-12,-22 -6,-25 Q-2,-22 -3,-17Z'), hair, -6, -20, 5, 1.2);                                       // il codino
  if (boss) { V(SP('M-10,-6 Q-10,-20 1,-21 Q12,-20 12,-6 L8,-8 Q2,-12 -6,-8Z'), '#3a2a30', 1, -13, 12, 1.4); V(SP('M-6,-20 Q1,-34 8,-20 Q1,-28 -6,-20Z'), '#e8b830', 1, -25, 7, 1.2); }   // kabuto con la mezzaluna d'oro
  else { V(SP('M-9,-8 Q1,-13 11,-9 L11,-5 Q1,-9 -9,-4Z'), '#f4f0e8', 1, -8, 10, 1); peach(2, -8, 2.6); L(SP(`M-9,-6 q-5,${3 + Math.sin(o.t * 6) * 2} -9,${2 + Math.sin(o.t * 6) * 3}`), '#f4f0e8', 2); }   // hachimaki con la pesca
  g.restore();
  const pv = up ? [4, -108] : th ? [26 + th * 4, -74] : [15, -62], rr = up ? -.5 : th ? 1.3 + th * .2 : .5;   // la katana
  armTo(6, -74, pv[0], pv[1], 11, 10, 4.6, 4, 3, kim, up ? -1 : 1);
  g.save(); g.translate(pv[0], pv[1]); g.rotate(rr); V(SP('M-1.4,6 L-1.4,-4 L1.4,-4 L1.4,6Z'), '#2a1a20', 0, 1, 5, 1); V(E(0, -4.6, 3.4, 1.2), '#e8b830', 0, -4.6, 3.4, .8);
  V(SP('M-1.2,-5 Q-1.6,-30 1.6,-40 Q1.6,-28 1.2,-5Z'), '#e8eef6', 0, -22, 18, 1); g.restore(); V(E(pv[0], pv[1], 2.8, 2.8), sk, pv[0], pv[1], 2.8, 1);
  if (th > .3) { g.save(); g.globalAlpha = th * .6; L(SP(`M${pv[0] - 8},${pv[1] - 34} Q${pv[0] + 26},${pv[1] - 20} ${pv[0] + 24},${pv[1] + 14}`), '#ffffff', 3); g.restore(); }
  g.restore();
}

function caneD(o, big = 0) {                                    // il Cane di Momotaro: cane bianco tipo shiba, coda arricciata, sciarpa rossa; morde. Miniboss: armatura da samurai sulla schiena, elmetto, occhi decisi
  const fur = '#f4ece0', fd = '#d8ccb8', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, th = u < 0 ? -u : 0;
  const b = w ? -Math.abs(Math.sin(o.ph * 1.2)) * 3 : Math.sin(o.t * 2.4) * .8;
  g.save(); g.translate(th * 8, b + up * 3);
  V(SP(`M-24,-34 Q-36,${-46 + Math.sin(o.t * 6) * 2} -28,-54 Q-20,-56 -22,-46 Q-24,-40 -18,-36Z`), fur, -26, -46, 8, 1.4);   // coda a ricciolo
  for (const [x, off] of [[-16, Math.PI], [12, 0]]) { const f = legB(x, -24, 11, 11, 5.4, 4.4, 3.8, o, off * 1.2, fd, .8); V(E(f[0] + 2, f[1], 4.4, 2.4), fd, f[0] + 2, f[1], 4, 1); }
  const body = SP('M-26,-30 Q-26,-44 -8,-44 Q12,-46 20,-38 Q24,-28 16,-20 Q0,-17 -18,-20 Q-28,-22 -26,-30Z'); V(body, fur, -3, -32, 24);
  g.save(); g.clip(body); F(E(-4, -44, 22, 6), '#e8a860'); g.restore();
  if (big) { V(SP('M-20,-44 Q-4,-50 12,-44 L10,-30 Q-4,-26 -18,-30Z'), '#8a1a28', -4, -38, 14, 1.4); for (let i = 0; i < 3; i++) L(SP(`M-18,${-40 + i * 4} L10,${-40 + i * 4}`), '#e8b830', 1.2); }
  for (const [x, off] of [[-10, Math.PI * .5], [16, Math.PI * 1.5]]) { const f = legB(x, -22, 11, 11, 5.6, 4.6, 4, o, off * 1.2, fur, .8); V(E(f[0] + 2, f[1], 4.6, 2.6), fur, f[0] + 2, f[1], 4, 1); }
  V(SP('M12,-44 Q22,-40 22,-32 L10,-30Z'), '#d8303a', 16, -37, 7, 1.2); L(SP(`M12,-36 q-6,${4 + Math.sin(o.t * 7) * 2} -12,${3 + Math.sin(o.t * 7) * 2}`), '#d8303a', 3);   // sciarpa
  g.save(); g.translate(22, -46); g.rotate(up ? .25 : th ? -.2 : m === 4 ? .2 : Math.sin(o.t * 2) * .05);
  V(PL([-8, -6, -6, -18, 1, -9]), '#e8a860', -5, -11, 6, 1.4); V(PL([0, -9, 5, -19, 8, -7]), '#e8a860', 4, -12, 6, 1.4); F(PL([-6.4, -8, -5.6, -14, -2.4, -8.6]), '#f8c8c0');
  const hd = SP('M-9,2 Q-11,-10 1,-10 Q12,-10 16,-3 Q21,2 16,6 Q4,9 -5,7 Q-10,5 -9,2Z'); V(hd, fur, 2, -1, 13); g.save(); g.clip(hd); F(E(0, -9, 10, 5), '#e8a860'); g.restore();
  V(E(17, 0, 2.4, 1.8), '#2a1a20', 17, 0, 2.2, .8);
  eyesX(o, fur, [[6, -4, 2.2, -1]], 'beady', '#2a1a20'); browsX(o, [[6, -7.4, 4, -1]], '#c89060', 1.6, big || m === 3 ? 'thick' : 'arch');
  const op = m === 3 || th > .3; if (op) { F(SP('M8,4 Q14,11 20,5Z'), '#8a2030'); F(PL([11, 4.6, 12, 7.6, 13, 4.8]), '#ffffff'); F(PL([16, 4.4, 17, 7, 18, 4.4]), '#ffffff'); F(E(14, 8, 2, 1.2), '#f07a8a'); } else { L(SP('M9,5 Q13,7 17,5'), '#2a1a20', 1.2); F(E(13, 7.4, 1.8, 2.4), '#f07a8a'); }
  if (big) { V(SP('M-8,-8 Q2,-18 14,-10 L12,-6 Q2,-12 -6,-5Z'), '#3a2a30', 3, -10, 10, 1.2); V(SP('M2,-14 L4,-22 L6,-14Z'), '#e8b830', 4, -17, 4, .9); }
  g.restore();
  g.restore();
}

function scimmiaD(o, big = 0) {                                 // la Scimmia di Momotaro: macaco giapponese, pelo grigio-bruno, faccia e mani rosse, fascia in testa; salta e graffia. Miniboss: più grossa, gilet da samurai, bastone
  const fur = '#8a7a68', fd = dk(fur, .25), red = '#e86a6a', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, th = u < 0 ? -u : 0;
  const hop = w ? -Math.abs(Math.sin(o.ph * 1.3)) * 6 : Math.sin(o.t * 3) * 1, jump = up * -10 + th * -4;
  g.save(); g.translate(th * 10, hop + jump);
  L(SP(`M-12,-26 q-14,4 -16,-8 q-1,-6 4,-6`), fd, 3);                                                                   // codina corta
  const hand = (p, c) => V(E(p[0], p[1], 3.2, 2.8), c, p[0], p[1], 3, 1);
  const f1 = legB(-5, -26, 11, 11, 5, 4, 3.4, o, Math.PI, fd, 1, 1.4); hand([f1[0] + 2, f1[1] - 1], dk(red, .2));
  const f2 = legB(4, -24, 11, 11, 5.2, 4.2, 3.6, o, 0, fur, 1, 1.4); hand([f2[0] + 2, f2[1] - 1], red);
  hand(limb(-6, -42, 2.2 + (w ? Math.sin(o.ph) * .7 : 0), 11, -.6, 10, 4, 3.4, 3, fd), dk(red, .2));
  const body = SP('M-14,-28 Q-16,-48 -2,-50 Q12,-50 13,-36 Q14,-24 6,-22 Q-8,-20 -14,-28Z'); V(body, fur, -1, -36, 16);
  g.save(); g.clip(body); F(E(3, -32, 8, 9), '#b8a890'); g.restore();
  if (big) { V(SP('M-13,-46 Q-1,-52 12,-46 L12,-30 Q-1,-26 -14,-30Z'), '#2a4a9a', -1, -38, 13, 1.2); for (const x of [-6, 4]) F(E(x, -40, 2.4, 2.4), '#e8b830'); }
  g.save(); g.translate(6, -56); g.rotate(up ? -.2 : th ? .15 : m === 4 ? -.2 : Math.sin(o.t * 2.6) * .06);
  V(E(-8, -2, 4, 4), fur, -8, -2, 4, 1.2); F(E(-8, -2, 2, 2.2), red);
  const hd = SP('M-9,0 Q-10,-12 1,-12 Q12,-12 12,-2 Q12,8 2,9 Q-8,9 -9,0Z'); V(hd, fur, 1, -2, 12);
  V(SP('M-3,-3 Q-3,-9 4,-9 Q11,-9 11,-2 Q11,6 4,6 Q-3,6 -3,-3Z'), red, 4, -2, 8, 1.2);                                     // la faccia rossa
  eyesX(o, red, [[2, -4, 2, 1], [7.6, -4, 1.8, -1]], 'beady', '#2a1a20'); browsX(o, [[2, -7, 3.4, 1], [7.6, -7, 3, -1]], fd, 1.6, m === 3 ? 'thick' : 'arch');
  F(E(5.6, -.4, 1.4, .8), dk(red, .35)); mouthX(o, 5, 3, 5, m === 3 || th > .3 ? 'grin' : 'smirk');
  V(SP('M-9,-8 Q1,-15 12,-9 L12,-6 Q1,-11 -9,-5Z'), big ? '#e8b830' : '#f4f0e8', 1, -9, 10, 1); L(SP(`M-9,-7 q-5,${2 + Math.sin(o.t * 6) * 2} -8,${3 + Math.sin(o.t * 6) * 2}`), big ? '#e8b830' : '#f4f0e8', 1.8);
  g.restore();
  const pv = up ? [12, -76] : th ? [24 + th * 6, -46] : [14, -32];
  if (big) { armTo(6, -44, pv[0], pv[1], 10, 9, 4.2, 3.6, 3.2, fur, up ? -1 : 1); g.save(); g.translate(pv[0], pv[1]); g.rotate(up ? -.4 : th ? 1.3 : .2); V(SP('M-1.6,14 L-1.6,-30 L1.6,-30 L1.6,14Z'), '#8a2a2a', 0, -8, 22, 1.2); for (const y of [-28, 12]) V(E(0, y, 2.6, 1.6), '#e8b830', 0, y, 2.4, .8); g.restore(); hand(pv, red); }
  else { armTo(6, -44, pv[0], pv[1], 10, 9, 4.2, 3.6, 3.2, fur, up ? -1 : 1); hand(pv, red); if (th > .3) for (const d of [-4, 0, 4]) L(SP(`M${pv[0] + 4},${pv[1] - 6 + d} l8,4`), '#ffffff', 1.4); }
  g.restore();
}

function fagianoD(o) {                                          // il Fagiano di Momotaro: fagiano verde giapponese, faccia rossa, coda lunghissima a strisce; vola e becca dall'alto
  const gr = '#2a7a5a', gd = dk(gr, .3), u = o.u, m = o.mood, up = u > 0 ? u : 0, th = u < 0 ? -u : 0;
  const fl = Math.sin(o.t * 10), hy = -64 + Math.sin(o.t * 3) * 4 - up * 10 + th * 14;
  g.save(); g.translate(th * 12, hy); g.rotate(th * .4 - up * .2);
  V(SP('M-12,2 Q-34,6 -54,2 Q-36,10 -12,8Z'), '#a8804a', -30, 5, 20, 1.2); for (let i = 0; i < 5; i++) L(SP(`M${-18 - i * 7},${4 + i * .2} l-2,${5 - i * .4}`), '#5a3a1a', 1.2);   // coda lunga a strisce
  g.save(); g.translate(-4, -4); g.rotate(-.5 - fl * .6); V(SP('M0,0 Q-10,-18 -28,-16 Q-20,-8 -24,-2 Q-12,2 0,4Z'), '#6a8a5a', -12, -8, 14, 1.4); for (let i = 0; i < 3; i++) L(SP(`M${-10 - i * 6},${-12 + i * 3} l-6,4`), '#3a5a3a', 1); g.restore();
  const body = SP('M-14,4 Q-16,-10 0,-12 Q14,-12 18,-2 Q18,8 6,10 Q-8,12 -14,4Z'); V(body, gr, 1, -1, 16);
  g.save(); g.clip(body); F(E(4, 6, 12, 5), '#3a5a8a'); for (let i = 0; i < 6; i++) F(E(-8 + i * 4, -4 + (i % 2) * 3, 1.4, 1), 'rgba(255,255,255,.25)'); g.restore();
  g.save(); g.translate(-2, -2); g.rotate(-.2 + fl * .7); V(SP('M0,0 Q-8,-20 -26,-24 Q-18,-12 -22,-6 Q-10,0 0,4Z'), '#8aa86a', -10, -8, 14, 1.4); g.restore();
  for (const x of [-2, 4]) L(SP(`M${x},9 l${th * 4},8 m0,0 l3,2 m-3,-2 l-2,3`), '#c8a060', 1.6);
  g.save(); g.translate(16, -12); g.rotate(up ? -.3 : th ? .5 : m === 4 ? -.3 : Math.sin(o.t * 2.6) * .06);
  const hd = SP('M-6,4 Q-8,-6 2,-8 Q10,-8 11,0 Q10,6 2,7 Q-4,7 -6,4Z'); V(hd, '#2a4a6a', 2, 0, 9);
  V(SP('M0,-4 Q4,-8 8,-4 Q8,2 4,3 Q0,2 0,-4Z'), '#e02a3a', 4, -1, 5, 1);                                                // la faccia rossa
  eyesX(o, '#e02a3a', [[4.6, -2, 1.8, -1]], 'beady', '#1b1238'); browsX(o, [[4.6, -4.6, 3, -1]], '#1b1238', 1.4, m === 3 ? 'thick' : 'flat');
  V(SP(`M10,-1 L17,${1 + th * 2} L10,3Z`), '#e8c060', 13, 1, 4, 1);
  g.restore();
  g.restore();
}

function reoniD(o) {                                            // il Re degli Oni: orco giapponese rosso, corna, capelli selvaggi, zanne, perizoma di pelle di tigre, mazza di ferro chiodata (kanabō). Furia: più è ferito, più diventa rosso fuoco e fuma
  const fury = o.fury != null ? o.fury : (o.mood === 4 ? .6 : 0), sk = mix('#d8443a', '#ff2a10', fury), sd = dk(sk, .25), hair = '#2a1a20', u = o.u, m = o.mood, w = o.walking ? 1 : 0, up = u > 0 ? u : 0, th = u < 0 ? -u : 0;
  const b = bobOf(o, 3.4);
  g.save(); g.translate(th * 8, b);
  if (fury > .2) { g.save(); g.globalAlpha = fury * .5; for (let i = 0; i < 3; i++) { const k2 = (o.t * .8 + i / 3) % 1; F(E(-6 + i * 8, -150 - k2 * 30, 6 + k2 * 10, 5 + k2 * 6), 'rgba(240,240,240,.6)'); } g.restore(); glowB(0, -80, 70, `rgba(255,80,30,${fury * .35})`); }
  const foot = f => V(SP(`M${f[0] - 6},${f[1] - 4} Q${f[0] + 12},${f[1] - 6} ${f[0] + 13},${f[1] + 1} L${f[0] - 6},${f[1] + 1}Z`), sd, f[0] + 3, f[1] - 2, 8, 1.4);
  foot(legB(-8, -50, 24, 24, 12, 10, 8, o, Math.PI, sd, .6));
  const ba = limb(-16, -110, 1.9 + (w ? Math.sin(o.ph) * .4 : 0), 20, -.5, 18, 11, 9, 8, sd); V(E(ba[0], ba[1], 7, 7), sd, ba[0], ba[1], 7, 1.4);
  const tor = SP('M-26,-114 Q0,-126 26,-112 Q32,-80 22,-50 L-22,-50 Q-32,-80 -26,-114Z'); V(tor, sk, 0, -84, 34); g.save(); g.clip(tor);
  F(E(6, -96, 14, 10), 'rgba(255,220,200,.18)'); L(SP('M-12,-98 Q0,-92 12,-98'), sd, 2); L(SP('M-8,-82 Q0,-78 8,-82'), sd, 1.6); L(SP('M0,-108 L0,-66'), sd, 1.4); g.restore();
  const loin = SP('M-24,-58 L24,-58 L26,-36 L14,-30 L6,-38 L-4,-30 L-14,-38 L-26,-32Z'); V(loin, '#f0b030', 0, -44, 26, 1.8); g.save(); g.clip(loin); for (let i = 0; i < 6; i++) F(SP(`M${-22 + i * 9},-58 q4,10 -2,22 l3,0 q5,-12 1,-22Z`), '#1c1418'); g.restore();
  foot(legB(8, -50, 24, 24, 12.6, 10.4, 8.4, o, 0, sk, .6));
  g.save(); g.translate(6, -132); g.rotate(m === 3 ? -.08 : m === 4 ? -.2 : Math.sin(o.t * 1.8) * .04);
  V(SP('M-22,6 Q-30,-14 -18,-28 Q-4,-38 12,-32 Q28,-26 26,-6 Q20,-14 12,-16 Q0,-22 -12,-14 Q-18,-6 -22,6Z'), hair, 0, -14, 26, 1.6);   // criniera
  const face = SP('M-14,-6 Q-14,-22 2,-22 Q18,-22 18,-6 Q18,8 12,14 Q2,18 -6,14 Q-14,8 -14,-6Z'); V(face, sk, 2, -2, 18);
  for (const [x, a] of [[-6, -.4], [10, .3]]) { g.save(); g.translate(x, -20); g.rotate(a); V(SP('M-3.6,0 Q-3,-12 2,-18 Q1,-10 3.6,0Z'), '#f4ecd8', 0, -8, 6, 1.4); L(SP('M-2.6,-4 L2.8,-5 M-2,-9 L2,-10'), '#c8b898', 1); g.restore(); }   // le corna
  eyesX(o, sk, [[-1, -6, 3.6, 1], [10, -6, 3.2, -1]], 'wide', fury > .5 ? '#ffe040' : '#f2c040'); browsX(o, [[-1, -11.6, 7, 1], [10, -11.6, 6, -1]], hair, 3.4, 'thick');
  V(SP('M3,-2 Q6,4 3,6 Q0,6 0,3Z'), sd, 2, 2, 4, 1); mouthX(o, 4, 10, 12, m === 0 || m === 1 ? 'grin' : 'snarl');
  for (const x of [-2, 10]) V(PL([x - 2, 9, x, 14, x + 2, 9]), '#f4ecd8', x, 11, 3, .8);
  g.restore();
  const pv = up ? [14, -170] : th ? [44 + th * 8, -100] : [30, -84], rr = up ? -.5 : th ? 1.3 + th * .3 : .2;   // il kanabō
  armTo(16, -110, pv[0], pv[1], 20, 18, 11, 9, 8, sk, up ? -1 : 1);
  g.save(); g.translate(pv[0], pv[1]); g.rotate(rr);
  V(SP('M-3,10 L-3,-8 Q-8,-50 -6,-62 L6,-62 Q8,-50 3,-8 L3,10Z'), '#4a4a5a', 0, -26, 30, 1.6); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) V(PL([s * 5, -18 - i * 11, s * 9, -21 - i * 11, s * 5, -24 - i * 11]), '#c8c8d8', s * 6, -21 - i * 11, 3, .8);
  V(SP('M-4,2 L4,2 L4,12 L-4,12Z'), '#8a2a2a', 0, 7, 5, 1); g.restore(); V(E(pv[0], pv[1], 7.4, 7.4), sk, pv[0], pv[1], 7, 1.4);
  if (th > .3) { g.save(); g.globalAlpha = th * .6; L(SP(`M${pv[0] - 20},${pv[1] - 50} Q${pv[0] + 30},${pv[1] - 30} ${pv[0] + 36},${pv[1] + 20}`), '#fff4c0', 4); g.restore(); }
  g.restore();
}
Object.assign(DRAW, { momotaro: o => momotaroD(o, 0), momotarore: o => momotaroD(o, 1), cane: o => caneD(o, 0), canere: o => caneD(o, 1), scimmiamomo: o => scimmiaD(o, 0), scimmiare: o => scimmiaD(o, 1), fagiano: fagianoD, reoni: reoniD, reonifuria: o => reoniD(Object.assign({}, o, {fury:1})) });

// ---------- skin: costumi sui cattivi (colori dei vestiti, testa, corpo, oggetto in mano) ----------
// ogni skin: k = personaggio, pal = colori, head(o) nel riquadro della testa, body(o, tall) sul busto, hand(o) nella mano davanti,
// noHair / noHat / noCap = toglie capelli, cappello o cuffietta del disegno base
const skn = o => (o && o.look && SKINS[o.look]) || null;
const skPal = (o, base) => { const s = skn(o); return s && s.pal ? Object.assign({}, base, s.pal) : base; };
const star5 = (x, y, r, rot = 0) => { let d = ''; for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * rr2) + ',' + (y + Math.sin(a) * rr2); } return SP(d + 'Z'); };
const heart = (x, y, r) => SP(`M${x},${y + r * .9} C${x - r * 1.4},${y - r * .1} ${x - r * .7},${y - r * 1.2} ${x},${y - r * .45} C${x + r * .7},${y - r * 1.2} ${x + r * 1.4},${y - r * .1} ${x},${y + r * .9}Z`);
const SKINS = {
  // ---- goblin ----
  pirata: { k: 'goblin', pal: { cl: '#2a2440', sc: '#c8283a' }, noHair: 1,
    body(o, t) { const v = SP(`M-7,${-35 * t} Q2,${-39 * t} 9,${-32 * t} Q13,${-24 * t} 10,-18 L-6,-18 Q-11,${-26 * t} -7,${-35 * t}Z`); g.save(); g.clip(v); for (let i = 0; i < 6; i++) F(SP(`M-12,${-38 * t + i * 4.4} L14,${-40 * t + i * 4.4} L14,${-38 * t + i * 4.4} L-12,${-36 * t + i * 4.4}Z`), i % 2 ? '#f4f0e8' : '#2a4a8a'); g.restore(); L(v, INK, 1.4); V(SP('M-9,-21 L11,-21 L11,-17 L-9,-17Z'), '#c8283a', 1, -19, 10, 1.4); F(E(9, -16, 2.4, 3.6), '#c8283a'); },
    head(o) { V(SP('M-18,-11 Q-8,-14 2,-16 Q12,-14 22,-9 Q20,-4 14,-6 Q2,-10 -12,-4 Q-18,-6 -18,-11Z'), '#22202a', 2, -10, 20, 2); V(SP('M-10,-12 Q-6,-28 4,-29 Q16,-28 16,-12 Q2,-15 -10,-12Z'), '#2a2832', 3, -20, 14, 2);
      V(E(3, -19, 3.4, 3), '#f4eee0', 3, -19, 3.4, 1); F(E(2, -19.4, .9, 1), '#1b1238'); F(E(4.2, -19.4, .9, 1), '#1b1238'); L(SP('M-1,-15 L7,-23 M7,-15 L-1,-23'), '#f4eee0', 1.2);
      L(SP('M-14,-9 L18,-8'), '#1c1a24', 1.4); V(E(12.4, -4.6, 4.4, 3.8), '#1c1a24', 12.4, -4.6, 4, 1); F(E(-4, 5, 1.4, 1.4), '#ffd35a'); },
    hand(o) { V(SP('M-3,-1 L3,-1 L3,2 L-3,2Z'), '#c8a040', 0, 0, 4, 1.2); V(SP('M-1.6,-1 Q-6,-14 -2,-30 Q4,-22 4.4,-12 Q4,-4 1.6,-1Z'), '#e3e9f4', 0, -14, 14, 1.6); L(SP('M-.4,-4 Q-3,-14 -1,-26'), 'rgba(120,140,180,.6)', 1); V(SP('M-5,-1 Q0,4 5,-1'), '#c8a040', 0, 1, 5, 1.2); } },
  cavaliere: { k: 'goblin', pal: { cl: '#5a6a8a', sc: '#2f6fd6' }, noHair: 1,
    body(o, t) { const p = SP(`M-6,${-35 * t} Q3,${-39 * t} 9,${-32 * t} Q12,${-24 * t} 9,-19 L-5,-19 Q-10,${-27 * t} -6,${-35 * t}Z`); V(p, '#b8c0d0', 2, -27 * t, 12, 1.6); g.save(); g.clip(p); F(E(5, -30 * t, 4, 6), 'rgba(255,255,255,.5)'); g.restore(); F(SP(`M1,${-34 * t} L3,${-34 * t} L3,-21 L1,-21Z`), '#f2c14e'); F(SP(`M-3,${-29 * t} L7,${-29 * t} L7,${-27 * t} L-3,${-27 * t}Z`), '#f2c14e'); },
    head(o) { const hm = SP('M-15,-2 Q-16,-19 2,-20 Q18,-19 19,-4 L19,2 L-15,2Z'); V(hm, '#aab4c6', 2, -9, 19, 2); g.save(); g.clip(hm); F(E(-4, -14, 7, 4), 'rgba(255,255,255,.45)'); g.restore();
      V(SP('M-1,-3 L22,-4 Q23,2 19,3 L-1,3Z'), '#8a94a8', 10, 0, 12, 1.6); for (const x of [4, 9, 14]) L(SP(`M${x},-2 L${x},2`), '#2a2a3a', 1.2);
      const pl = Math.sin(o.t * 3) * 2; V(SP(`M0,-19 Q-6,${-32 + pl} -20,${-30 + pl} Q-10,-26 -4,-17Z`), '#d8283a', -8, -24, 10, 1.6); V(E(1, -19, 2.4, 2.4), '#f2c14e', 1, -19, 2.4, 1); },
    hand(o) { V(SP('M-6,-1 L6,-1 L6,2 L-6,2Z'), '#f2c14e', 0, 0, 6, 1.4); V(SP('M-2,-1 L-2,-32 L0,-36 L2,-32 L2,-1Z'), '#e3e9f4', 0, -18, 16, 1.6); L(SP('M0,-3 L0,-32'), 'rgba(120,140,180,.6)', 1); V(E(0, 4.4, 2.2, 2.6), '#7a4a2a', 0, 4, 2.4, 1); } },
  carnevale: { k: 'goblin', pal: { cl: '#d8283a', sc: '#ffd35a' }, noHair: 1,
    body(o, t) { const p = SP(`M-7,${-35 * t} Q3,${-39 * t} 9,${-32 * t} Q13,${-24 * t} 10,-18 L-6,-18 Q-11,${-26 * t} -7,${-35 * t}Z`); g.save(); g.clip(p); const cs = ['#d8283a', '#2a9a4a', '#2f6fd6', '#ffd35a'];
      for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) F(SP(`M${-10 + c * 5 + (r % 2) * 2.5},${-40 * t + r * 4.4} l2.5,2.2 l-2.5,2.2 l-2.5,-2.2Z`), cs[(r + c) % 4]); g.restore(); L(p, INK, 1.4);
      V(SP(`M-6,${-35 * t} Q2,${-30 * t} 10,${-34 * t} Q8,${-37 * t} 2,${-36 * t} Q-4,${-37 * t} -6,${-35 * t}Z`), '#fffdf4', 2, -35 * t, 8, 1.2); },
    head(o) { V(SP('M-12,-6 Q-8,-11 -2,-8 Q4,-11 8,-9 Q14,-11 18,-7 Q16,0 12,-1 Q7,0 5,-3 Q1,-1 -3,0 Q-9,1 -12,-6Z'), '#d8283a', 3, -5, 15, 1.2); L(SP('M-11,-6 Q-8,-10 -2,-7.6 Q4,-10 8,-8.4 Q14,-10 17,-7'), '#f2c14e', 1.2); eyesX(o, '#8cc94f', [[1, -4, 4.6, 1], [12, -4.6, 3.4, -1]], 'wide', '#ffcf2a');
      const bl = Math.sin(o.t * 4); V(SP('M-13,-13 Q-4,-22 4,-18 Q12,-22 20,-12 Q4,-16 -13,-13Z'), '#d8283a', 3, -15, 16, 1.6);
      V(SP(`M-10,-15 Q-22,-28 ${-30 + bl},-22 Q-20,-20 -4,-16Z`), '#2a9a4a', -17, -20, 12, 1.6); V(SP(`M10,-16 Q20,-32 ${30 - bl},-26 Q22,-22 14,-13Z`), '#ffd35a', 20, -22, 12, 1.6);
      V(E(-30 + bl, -22, 2.8, 2.8), '#f2c14e', -30, -22, 3, 1); V(E(30 - bl, -26, 2.8, 2.8), '#f2c14e', 30, -26, 3, 1); },
    hand(o) { V(SP('M-1.4,4 L-1.4,-18 L1.4,-18 L1.4,4Z'), '#7a4a2a', 0, -7, 10, 1.2); V(SP('M-9,-22 Q-4,-28 0,-24 Q4,-28 9,-22 Q8,-16 4,-17 Q0,-15 -4,-17 Q-8,-16 -9,-22Z'), '#ffd35a', 0, -21, 10, 1.4); F(E(-4, -21, 1.8, 1.3), '#1c1a24'); F(E(4, -21, 1.8, 1.3), '#1c1a24'); F(SP('M-9,-22 Q-12,-30 -7,-31 Q-6,-26 -5,-25Z'), '#d8283a'); } },
  pompiere: { k: 'goblin', pal: { cl: '#2a2a3a', sc: '#2a2a3a' }, noHair: 1,
    body(o, t) { const p = SP(`M-8,${-36 * t} Q3,${-40 * t} 10,${-33 * t} Q14,${-23 * t} 11,-17 L-7,-17 Q-12,${-26 * t} -8,${-36 * t}Z`); V(p, '#e8c030', 2, -27 * t, 13, 1.6);
      for (const y of [-26, -21]) F(SP(`M-10,${y * t} L13,${y * t - 1} L13,${y * t + 1.6} L-10,${y * t + 2.6}Z`), '#d8dce4'); L(SP(`M2,${-38 * t} L1,-17`), '#a88a20', 1.2); },
    head(o) { V(SP('M-19,-6 Q-12,-10 2,-10 Q16,-10 24,-5 Q24,-2 18,-2 L-15,-2 Q-20,-3 -19,-6Z'), '#c8202a', 2, -5, 20, 1.8); const hm = SP('M-12,-8 Q-12,-24 2,-25 Q16,-24 16,-8Z'); V(hm, '#d8283a', 2, -16, 16, 2);
      g.save(); g.clip(hm); F(E(-4, -18, 6, 3.4), 'rgba(255,255,255,.4)'); L(SP('M2,-25 L2,-8'), '#a81820', 1.4); g.restore(); V(SP('M-3,-17 L7,-17 L8,-11 L2,-8 L-4,-11Z'), '#f2c14e', 2, -13, 6, 1.2); },
    hand(o) { V(SP('M-1.6,6 L-1.6,-26 L1.6,-26 L1.6,6Z'), '#8a5a30', 0, -10, 16, 1.2); V(SP('M0,-24 L12,-30 Q14,-22 12,-16 L0,-20Z'), '#c8d0dc', 6, -22, 8, 1.4); V(SP('M0,-24 L-7,-28 L-6,-20 L0,-20Z'), '#d8283a', -3, -23, 5, 1.2); } },
  zombi: { k: 'goblin', pal: { sk: '#9ab08a', cl: '#5a5a4a', sc: '#6a5a4a' },
    body(o, t) { F(SP(`M-4,${-34 * t} L1,${-28 * t} L-3,${-24 * t} L2,-20`), 'rgba(0,0,0,0)'); L(SP(`M-2,${-33 * t} L2,${-30 * t} L-1,${-27 * t} L3,${-24 * t}`), '#5a3a4a', 1.4); for (const y of [-31, -28, -25]) L(SP(`M-1,${y * t} l3,-1`), '#5a3a4a', 1);
      V(SP('M-9,-21 L11,-21 L9,-13 L6,-16 L3,-11 L-1,-15 L-5,-11 L-9,-15Z'), '#6a6a52', 1, -16, 10, 1.4); },
    head(o) { L(SP('M-8,-14 Q0,-10 6,-15'), '#3a2a3a', 1.4); for (const x of [-6, -3, 0, 3]) L(SP(`M${x},-15 l1,3.4`), '#3a2a3a', 1); V(SP('M-14,-6 Q-10,-2 -12,4 Q-15,0 -14,-6Z'), '#7a8a6a', -13, -1, 3, 1);
      F(E(6, 8, 2, 1.4), 'rgba(110,40,60,.5)'); F(E(-9, -8, 2.6, 2), 'rgba(90,120,70,.6)'); },
    hand(o) { V(SP('M-2,6 L-1,-14 Q-5,-17 -3,-20 Q0,-19 0,-16 Q1,-19 4,-19 Q5,-16 1,-14 L2,6Z'), '#efe6d2', 0, -6, 12, 1.4); F(E(1.4, -4, 2.2, 3), 'rgba(160,60,60,.4)'); } },
  // ---- fionda (goblin col capello) ----
  cowboy: { k: 'fionda', pal: { cl: '#3a5a8a' }, noCap: 1,
    body(o, t) { V(SP(`M-7,${-35 * t} Q-1,${-30 * t} 2,${-24 * t} L-8,${-24 * t} Q-11,${-30 * t} -7,${-35 * t}Z M9,${-33 * t} Q5,${-28 * t} 4,${-23 * t} L11,${-23 * t} Q12,${-28 * t} 9,${-33 * t}Z`), '#8a5a30', 1, -28 * t, 10, 1.4);
      V(SP(`M-6,${-37 * t} Q2,${-33 * t} 10,${-36 * t} L6,${-30 * t} L2,${-33 * t} L-2,${-30 * t}Z`), '#d8283a', 2, -34 * t, 7, 1.2); },
    head(o) { V(SP('M-22,-8 Q-10,-14 2,-14 Q16,-14 26,-9 Q30,-12 30,-7 Q22,-2 2,-6 Q-18,-2 -26,-8 Q-26,-12 -22,-8Z'), '#a87038', 2, -8, 24, 1.8);
      V(SP('M-10,-11 Q-12,-28 -2,-29 Q2,-25 6,-29 Q16,-28 14,-11 Q2,-14 -10,-11Z'), '#b8803e', 2, -20, 13, 1.8); F(SP('M-10,-14 Q2,-17 14,-14 L14,-11 Q2,-14 -10,-11Z'), '#5a3a20'); } },
  // ---- orco ----
  vichingo: { k: 'orco', pal: { pant: '#4a5a6a', lea: '#7a5a3a' }, noHair: 1,
    body(o) { const fc = SP('M-28,-92 Q-8,-104 12,-98 Q14,-92 8,-90 Q-4,-92 -14,-86 Q-22,-74 -30,-70 Q-36,-82 -28,-92Z'); V(fc, '#7a5a3a', -10, -88, 18, 1.8); g.save(); g.clip(fc); for (let i = 0; i < 9; i++) L(SP(`M${-30 + i * 5},-98 q-2,4 1,8`), '#a8845a', 1.3); g.restore(); V(E(-4, -92, 3, 3), '#c8a050', -4, -92, 3, 1); },
    head(o) { const hm = SP('M-15,-8 Q-15,-25 1,-26 Q17,-25 18,-8 Q2,-12 -15,-8Z'); V(hm, '#aab4c6', 1, -16, 18, 2); g.save(); g.clip(hm); F(E(-4, -20, 7, 3.4), 'rgba(255,255,255,.4)'); g.restore();
      V(SP('M-16,-10 Q1,-14 19,-9 L19,-6 Q1,-11 -16,-7Z'), '#c8a050', 1, -9, 18, 1.4); for (const x of [-10, -2, 6, 13]) V(E(x, -8.4, 1.2, 1.2), '#f2e0a0', x, -8, 1.2, .8);
      V(SP('M-14,-18 Q-26,-22 -28,-38 Q-20,-30 -12,-24Z'), '#efe6d2', -20, -26, 10, 1.6); V(SP('M16,-18 Q28,-22 30,-38 Q22,-30 14,-24Z'), '#efe6d2', 22, -26, 10, 1.6);
      V(SP('M-6,14 Q-4,22 2,24 Q4,32 8,34 Q10,30 10,24 Q16,22 18,14 Q12,19 6,18 Q0,19 -6,14Z'), '#a8582a', 6, 22, 10, 1.4); L(SP('M2,22 Q4,26 6,30 M10,20 Q10,24 8,28'), '#7a3a1a', 1); V(E(8, 33, 2.2, 2.2), '#c8a050', 8, 33, 2, .8); },
    hand(o) { V(SP('M-2.4,8 L-2.4,-44 L2.4,-44 L2.4,8Z'), '#7a4a2a', 0, -18, 26, 1.6); V(SP('M2,-50 Q20,-56 22,-36 Q16,-38 2,-30Z'), '#c8d0dc', 12, -42, 12, 1.6); V(SP('M-2,-50 Q-14,-52 -14,-40 Q-8,-40 -2,-34Z'), '#aab4c6', -8, -44, 8, 1.4); } },
  natale: { k: 'orco', pal: { pant: '#c8202a', lea: '#c8202a', hair: '#f4f0f0' }, noHair: 1,
    body(o) { V(SP('M-24,-92 Q0,-100 24,-92 L26,-86 Q0,-94 -24,-86Z'), '#f4f2f0', 0, -90, 24, 1.6); V(SP('M-5,-92 L5,-92 L5,-48 L-5,-48Z'), '#f4f2f0', 0, -70, 6, 1.4); V(SP('M-26,-54 Q0,-44 30,-52 L30,-45 Q0,-37 -26,-47Z'), '#1c1a24', 2, -49, 28, 1.6); V(SP('M-1,-55 L11,-55 L11,-42 L-1,-42Z'), '#f2c14e', 5, -48, 7, 1.4); F(SP('M2,-52 L8,-52 L8,-45 L2,-45Z'), '#1c1a24'); },
    head(o) { const wb = Math.sin(o.t * 2.6) * 2; V(SP(`M-14,-10 Q-6,-30 10,-28 Q22,-26 ${30 + wb},-14 Q20,-20 16,-12Z`), '#d8283a', 6, -18, 18, 2); V(E(31 + wb, -12, 4.6, 4.6), '#f4f2f0', 31, -12, 5, 1.4);
      V(SP('M-16,-12 Q2,-18 20,-11 Q21,-6 18,-5 Q2,-11 -15,-6 Q-18,-8 -16,-12Z'), '#f4f2f0', 2, -9, 18, 1.6);
      V(SP('M-6,8 Q-6,26 6,30 Q18,26 18,8 Q14,14 6,14 Q-2,14 -6,8Z'), '#f4f2f0', 6, 18, 12, 1.6); V(E(6, 6, 6, 2.6), '#f4f2f0', 6, 6, 6, 1); },
    hand(o) { const p = SP('M-3,8 L-3,-40 Q-3,-52 6,-52 Q15,-52 15,-42 L9,-42 Q9,-46 6,-46 Q3,-46 3,-40 L3,8Z'); V(p, '#fff4f4', 0, -20, 26, 1.6); g.save(); g.clip(p); for (let i = 0; i < 10; i++) F(SP(`M-10,${4 - i * 6.4} L20,${-8 - i * 6.4} L20,${-5 - i * 6.4} L-10,${7 - i * 6.4}Z`), '#d8283a'); g.restore(); } },
  capodanno: { k: 'orco', pal: { lea: '#2a2a3a', pant: '#2a2a3a' },
    body(o) { V(SP('M-6,-94 L6,-94 L4,-86 L0,-90 L-4,-86Z'), '#1c1a24', 0, -90, 6, 1.2); for (const [x, y, c] of [[-14, -80, '#ff5d8a'], [12, -74, '#4ab8e8'], [-6, -64, '#ffd35a'], [18, -60, '#7aff9a'], [-18, -66, '#c87aff']]) F(SP(`M${x},${y} l3,1 l-1,3 l-3,-1Z`), c); },
    head(o) { const hat = SP('M-10,-17 L4,-48 L16,-16 Q3,-20 -10,-17Z'); V(hat, '#7a3ac8', 3, -28, 16, 1.8); g.save(); g.clip(hat); for (let i = 0; i < 4; i++) F(SP(`M-14,${-22 - i * 8} L20,${-26 - i * 8} L20,${-22 - i * 8} L-14,${-18 - i * 8}Z`), '#ffd35a'); g.restore();
      L(SP('M-10,-17 Q-16,-4 -14,6'), '#e8e0f0', .8); V(E(4, -49, 4, 4), '#ff5d8a', 4, -49, 4, 1.2);
      const bl = .5 + .5 * Math.sin(o.t * 6); g.save(); g.translate(14, 9); g.rotate(-.15); V(SP('M0,-2 L14,-3 L14,3 L0,2Z'), '#2f9ad6', 7, 0, 7, 1.2); V(SP(`M14,-3 L${20 + bl * 6},-6 L${20 + bl * 6},6 L14,3Z`), '#ffd35a', 18, 0, 6, 1.2); g.restore(); },
    hand(o) { V(SP('M-5,8 L-5,-16 Q-5,-22 -2,-26 L-2,-36 L2,-36 L2,-26 Q5,-22 5,-16 L5,8Z'), '#2a5a3a', 0, -12, 18, 1.6); V(SP('M-5,-10 L5,-10 L5,0 L-5,0Z'), '#f4eee0', 0, -5, 5, 1); V(SP('M-3,-36 L3,-36 L3,-40 L-3,-40Z'), '#f2c14e', 0, -38, 3, 1);
      for (let i = 0; i < 5; i++) { const k2 = (o.t * 1.5 + i / 5) % 1; F(E(Math.sin(i * 2 + o.t) * 5, -42 - k2 * 18, 1.4 * (1 - k2) + .4, 1.4 * (1 - k2) + .4), 'rgba(255,240,180,.9)'); } } },
  cuoco: { k: 'orco', pal: { lea: '#f4f2f0', pant: '#3a3a4a' },
    body(o) { const ap = SP('M-18,-82 Q0,-86 20,-82 L24,-40 Q0,-30 -22,-40Z'); V(ap, '#f8f6f2', 1, -60, 24, 1.8); g.save(); g.clip(ap); L(SP('M-18,-70 L22,-70'), '#d8d4cc', 1.2); F(E(-4, -60, 3, 2.4), 'rgba(200,80,60,.35)'); F(E(10, -50, 2.4, 2), 'rgba(150,100,40,.3)'); g.restore();
      V(SP('M-6,-94 L10,-94 L12,-86 L2,-82 L-8,-86Z'), '#d8283a', 2, -89, 9, 1.4); },
    head(o) { V(SP('M-13,-14 Q2,-18 17,-13 L16,-20 Q2,-23 -12,-20Z'), '#f8f6f2', 2, -17, 15, 1.6); V(SP('M-12,-19 Q-22,-26 -16,-36 Q-12,-46 -2,-42 Q4,-52 12,-44 Q22,-46 22,-34 Q26,-26 16,-19Z'), '#ffffff', 2, -32, 20, 2);
      L(SP('M-6,-22 Q-4,-30 -6,-36 M4,-22 Q6,-32 4,-40 M12,-22 Q14,-30 12,-36'), '#d8d8e0', 1.1); L(SP('M2,8 Q-4,6 -8,9 M12,8 Q18,6 22,9'), '#2c2620', 2.2); },
    hand(o) { V(SP('M-1.8,8 L-1.8,-34 L1.8,-34 L1.8,8Z'), '#c8ccd4', 0, -12, 20, 1.2); const sp = SP('M-9,-34 Q-10,-48 0,-48 Q10,-48 9,-34 Q0,-30 -9,-34Z'); V(sp, '#d8dce4', 0, -40, 10, 1.6); F(SP('M-7,-38 Q0,-34 7,-38 Q6,-44 0,-44 Q-6,-44 -7,-38Z'), '#c86a2a'); } },
  mummia: { k: 'orco', pal: { sk: '#c8bfa0', pant: '#d8cfb4', lea: '#d8cfb4', hair: '#d8cfb4' }, noHair: 1,
    body(o) { g.save(); g.clip(SP('M-26,-94 Q0,-104 26,-94 Q38,-70 32,-46 Q14,-34 -4,-36 Q-26,-38 -29,-58 Q-33,-78 -26,-94Z')); for (let i = 0; i < 11; i++) { const y = -96 + i * 5.6; V(SP(`M-34,${y} L36,${y - 4 + (i % 2) * 3} L36,${y + 1 + (i % 2) * 3} L-34,${y + 5}Z`), i % 2 ? '#e8e0c8' : '#d8cfb0', 0, y, 30, .8); } g.restore();
      const tl = Math.sin(o.t * 3) * 3; V(SP(`M24,-60 Q34,${-56 + tl} 40,${-48 + tl} L37,${-46 + tl} Q31,${-53 + tl} 22,-56Z`), '#e8e0c8', 32, -52, 8, 1.2); },
    head(o) { const hd = SP('M-14,-8 Q-13,-20 1,-21 Q15,-20 17,-6 Q20,8 15,15 Q4,21 -8,16 Q-15,8 -14,-8Z'); g.save(); g.clip(hd); for (let i = 0; i < 8; i++) { const y = -22 + i * 5; if (i === 2 || i === 3) continue; V(SP(`M-18,${y} L22,${y - 3 + (i % 2) * 2} L22,${y + 1 + (i % 2) * 2} L-18,${y + 4}Z`), i % 2 ? '#e8e0c8' : '#d8cfb0', 0, y, 20, .8); } g.restore(); } },
  // ---- strega ----
  halloween: { k: 'strega', pal: { dr: '#d8641a', dr2: '#f08a2a', hair: '#2a1a1a' }, noHat: 1,
    body(o) { for (const [x, y] of [[-6, -30], [8, -24]]) { V(E(x, y, 3.4, 2.8), '#1c1a24', x, y, 3, .8); } },
    head(o) { V(SP('M-22,-5 Q0,-13 22,-6 Q24,-2 20,0 Q0,-6 -20,1 Q-25,-1 -22,-5Z'), '#1c1a24', 0, -5, 22); const tw = Math.sin(o.t * 2.2) * 3; V(SP(`M-10,-7 Q-6,-26 2,-36 Q${8 + tw},-44 ${-4 + tw * 1.6},-50 Q${12 + tw},-50 12,-38 Q13,-22 11,-8 Q0,-11 -10,-7Z`), '#1c1a24', 1, -24, 24);
      F(SP('M-10,-9 Q0,-13 11,-10 L11.4,-15 Q0,-18 -8.6,-14Z'), '#f08a2a'); V(E(0, -24, 5, 4.2), '#f08a2a', 0, -24, 5, 1.2); F(PL([-2.6, -25, -1.4, -23, -3.4, -23]), '#1c1a24'); F(PL([1.4, -25, 2.6, -23, .6, -23]), '#1c1a24'); L(SP('M-3,-21.6 L3,-21.6'), '#1c1a24', .9); V(SP('M-.6,-28 L.6,-28 L1,-31 L-1,-31Z'), '#3a7a2a', 0, -29, 2, .8); },
    staff(o) { V(SP('M-1.4,36 Q1,10 -1,-10 Q-3,-24 1,-32 L2.6,-32 Q-.4,-22 1.4,-10 Q3,10 1.4,36Z'), '#3a2a20', 0, 0, 20, 1.6); const pu = 1 + Math.sin(o.t * 5) * .1; glowB(1, -40, 16 * pu, 'rgba(255,150,50,.7)');
      V(E(1, -40, 8, 7), '#f08a2a', 1, -40, 8, 1.4); L(SP('M-2,-46 Q1,-40 -2,-34 M4,-46 Q1,-40 4,-34'), '#c8641a', 1); F(PL([-3, -42, -1, -39, -4, -39]), '#ffe070'); F(PL([3, -42, 5, -39, 2, -39]), '#ffe070'); F(SP('M-3,-36 L5,-36 L3,-34 L1,-36 L-1,-34Z'), '#ffe070'); V(SP('M0,-47 L2,-47 L2.4,-50 L.4,-50Z'), '#3a7a2a', 1, -48, 2, .8); } },
  stellata: { k: 'strega', pal: { dr: '#1c2a6a', dr2: '#2c3e9a', hair: '#2a2a5a' }, noHat: 1,
    body(o) { for (const [x, y, r] of [[-6, -54, 2.4], [8, -36, 2], [-2, -24, 2.6], [10, -58, 1.6]]) F(star5(x, y, r, o.t * .5), '#ffd35a', '#fff0a0'); },
    head(o) { V(SP('M-22,-5 Q0,-13 22,-6 Q24,-2 20,0 Q0,-6 -20,1 Q-25,-1 -22,-5Z'), '#14205a', 0, -5, 22); const tw = Math.sin(o.t * 2.2) * 3, hat = SP(`M-10,-7 Q-6,-26 2,-36 Q${8 + tw},-44 ${-4 + tw * 1.6},-50 Q${12 + tw},-50 12,-38 Q13,-22 11,-8 Q0,-11 -10,-7Z`); V(hat, '#1c2a6a', 1, -24, 24);
      g.save(); g.clip(hat); for (const [x, y, r] of [[-2, -14, 2.4], [6, -24, 2], [2, -34, 1.6]]) F(star5(x, y, r), '#ffd35a'); g.restore();
      const mn = SP(`M${-6 + tw * 1.6},-54 A5,5 0 1 0 ${-1 + tw * 1.6},-46 A4,4 0 1 1 ${-6 + tw * 1.6},-54Z`); F(mn, '#ffe88a', '#fff0a0'); },
    staff(o) { V(SP('M-1.4,36 Q1,10 -1,-10 Q-3,-24 1,-32 L2.6,-32 Q-.4,-22 1.4,-10 Q3,10 1.4,36Z'), '#c8c8d8', 0, 0, 20, 1.6); const pu = 1 + Math.sin(o.t * 5) * .14; glowB(1, -40, 18 * pu, 'rgba(255,230,120,.8)'); V(star5(1, -40, 8 * pu, o.t), '#ffd35a', 1, -40, 8, 1.4); F(star5(1, -40, 3.4), '#fffbe0'); } },
  sanvalentino: { k: 'strega', pal: { dr: '#d8457a', dr2: '#f07aa8', hair: '#8a2a4a', sk: '#c8e0aa' }, noHat: 1,
    body(o) { for (const [x, y, r] of [[-6, -54, 3], [8, -36, 2.6], [-2, -24, 3.2]]) F(heart(x, y, r), '#ffd0e0'); },
    head(o) { V(SP('M-22,-5 Q0,-13 22,-6 Q24,-2 20,0 Q0,-6 -20,1 Q-25,-1 -22,-5Z'), '#b8285a', 0, -5, 22); const tw = Math.sin(o.t * 2.2) * 3; V(SP(`M-10,-7 Q-6,-26 2,-36 Q${8 + tw},-44 ${-4 + tw * 1.6},-50 Q${12 + tw},-50 12,-38 Q13,-22 11,-8 Q0,-11 -10,-7Z`), '#d8457a', 1, -24, 24);
      F(SP('M-10,-9 Q0,-13 11,-10 L11.4,-15 Q0,-18 -8.6,-14Z'), '#fff0f4'); V(heart(1, -14, 4), '#e8283a', 1, -14, 4, 1); V(heart(-4 + Math.sin(o.t * 2.2) * 4.8, -50, 3.4), '#e8283a', -4, -50, 3.4, 1); },
    staff(o) { V(SP('M-1.4,36 Q1,10 -1,-10 Q-3,-24 1,-32 L2.6,-32 Q-.4,-22 1.4,-10 Q3,10 1.4,36Z'), '#f4c8d8', 0, 0, 20, 1.6); V(SP('M-6,-30 Q1,-26 8,-30 Q6,-26 1,-25 Q-4,-26 -6,-30Z'), '#e8283a', 1, -28, 6, 1);
      const pu = 1 + Math.sin(o.t * 4) * .14; glowB(1, -40, 16 * pu, 'rgba(255,100,150,.75)'); V(heart(1, -40, 7 * pu), '#ff4a7a', 1, -40, 7, 1.4); F(E(-1.4, -42, 1.6, 1.6), '#fff'); } },
  astronauta: { k: 'strega', pal: { dr: '#e8eaf0', dr2: '#c8ccd8', hair: '#8a7aa8' }, noHat: 1,
    body(o) { V(SP('M-6,-56 L6,-56 L6,-46 L-6,-46Z'), '#3a4a6a', 0, -51, 6, 1.2); for (const [x, c] of [[-3, '#e8283a'], [0, '#ffd35a'], [3, '#4ad84a']]) F(E(x, -51, 1.2, 1.2), c); F(SP('M-10,-40 L-6,-40 L-6,-36 L-10,-36Z'), '#2f6fd6'); },
    head(o) { const hb = E(2, -2, 17, 17); g.save(); g.globalAlpha *= .3; F(hb, '#bfe8ff'); g.restore(); L(hb, '#e8f4ff', 2.6); L(hb, INK, 1); F(SP('M-9,-12 Q-4,-17 3,-17'), 'rgba(0,0,0,0)'); L(SP('M-8,-12 Q-3,-17 4,-17'), 'rgba(255,255,255,.85)', 2.2);
      V(SP('M-12,10 Q2,18 16,10 L16,15 Q2,23 -12,15Z'), '#d8dce4', 2, 14, 14, 1.4); L(SP('M2,-19 L2,-28'), '#8a94a8', 1.4); const bl = Math.sin(o.t * 6) > 0; V(E(2, -29, 2, 2), bl ? '#ff4a4a' : '#8a2a2a', 2, -29, 2, .8); if (bl) glowB(2, -29, 6, 'rgba(255,80,80,.7)'); },
    staff(o) { V(SP('M-3,26 L-3,-24 Q0,-36 3,-24 L3,26Z'), '#f4f4f8', 0, 0, 14, 1.4); V(SP('M-3,26 L-8,34 L-3,32Z M3,26 L8,34 L3,32Z'), '#d8283a', 0, 30, 6, 1.2); V(E(0, -14, 1.8, 2.4), '#4ab8e8', 0, -14, 2, .8); V(SP('M-3,-24 Q0,-36 3,-24Z'), '#d8283a', 0, -28, 4, 1);
      const fl = 1 + Math.sin(o.t * 20) * .2; F(SP(`M-2.4,34 Q0,${42 + 6 * fl} 2.4,34Z`), '#ffb040', '#ffd070'); } },
  vampira: { k: 'strega', pal: { dr: '#1a1420', dr2: '#8a1020', hair: '#14101a', sk: '#dfe2ea' }, noHat: 1,
    body(o) { V(SP('M-12,-76 Q-20,-88 -16,-96 Q-8,-84 -2,-76Z'), '#8a1020', -12, -84, 8, 1.4); V(SP('M4,-76 Q14,-90 20,-94 Q20,-82 12,-74Z'), '#1a1420', 12, -84, 8, 1.4); V(E(-1, -62, 2.6, 2.6), '#e8283a', -1, -62, 2.6, 1); },
    head(o) { V(SP('M-9,-6 Q-10,-16 0,-16 Q2,-12 4,-16 Q12,-16 11,-6 Q6,-11 4,-8 Q2,-11 -1,-8 Q-6,-12 -9,-6Z'), '#14101a', 1, -11, 11, 1.4); F(PL([4.6, 6.4, 5.4, 9.4, 6.2, 6.4]), '#fffdf4'); F(E(3, 5.4, 3, .9), 'rgba(180,20,40,.7)'); },
    staff(o) { V(SP('M-1.4,36 Q1,10 -1,-10 Q-3,-24 1,-32 L2.6,-32 Q-.4,-22 1.4,-10 Q3,10 1.4,36Z'), '#1c1a24', 0, 0, 20, 1.6); const fl = Math.sin(o.t * 12) * .5; g.save(); g.translate(1, -42);
      V(SP(`M0,0 Q-6,${-6 + fl * 4} -14,${-4 + fl * 6} Q-10,-1 -12,3 Q-6,1 -4,4 Q-2,1 0,3 Q2,1 4,4 Q6,1 12,3 Q10,-1 14,${-4 + fl * 6} Q6,${-6 + fl * 4} 0,0Z`), '#2a2030', 0, 0, 12, 1.4); F(E(-1.4, 0, .9, .9), '#ff3a3a'); F(E(1.4, 0, .9, .9), '#ff3a3a'); g.restore(); } },
  // ---- lupo ----
  nevi: { k: 'lupo', pal: { fur: '#e2e8f2', bel: '#ffffff' }, noCap: 1,
    body(o) { V(SP('M-16,-86 Q2,-80 20,-86 L22,-80 Q2,-74 -16,-80Z'), '#4ab8e8', 2, -83, 18, 1.4); const tl = Math.sin(o.t * 3) * 3; V(SP(`M-14,-82 L${-24 + tl},-66 L${-18 + tl},-64 L-10,-80Z`), '#4ab8e8', -17, -72, 6, 1.2); },
    head(o) { for (const [x, y] of [[-6, -10], [-2, -14], [3, -12]]) F(star5(x, y, 2, o.t * .4), '#bfe8ff', '#e8f8ff'); } },
  pasqua: { k: 'lupo', noCap: 1,
    head(o) { for (const [x, a, w2] of [[-4, -.35, 0], [4, .1, 1]]) { g.save(); g.translate(x, -10); g.rotate(a + Math.sin(o.t * 2 + w2) * .08); V(SP('M-4,0 Q-7,-18 -2,-30 Q4,-34 5,-22 Q5,-10 4,0Z'), '#f4f2f6', 0, -16, 16, 1.6); F(SP('M-1.6,-3 Q-4,-16 -1,-26 Q2,-28 2.4,-20 Q2.6,-10 1.6,-3Z'), '#f8b8cc'); g.restore(); }
      V(SP('M-6,10 L-14,6 L-14,14Z M-6,10 L2,6 L2,14Z'), '#ffd35a', -6, 10, 6, 1.2); V(E(-6, 10, 2, 2), '#f2a040', -6, 10, 2, .8); },
    hand(o, h) { g.save(); g.translate(h[0] + 2, h[1] + 8); const bk = SP('M-10,0 Q-10,10 0,11 Q10,10 10,0Z'); V(bk, '#c8904a', 0, 5, 10, 1.6); g.save(); g.clip(bk); for (let i = -10; i < 12; i += 4) L(SP(`M${i},0 L${i + 3},12`), '#a8743a', 1); g.restore();
      L(SP('M-9,0 Q0,-14 9,0'), '#a8743a', 2); for (const [x, c] of [[-5, '#ff8ac0'], [0, '#7ad8ff'], [5, '#ffd35a']]) { V(E(x, -2, 3, 3.8), c, x, -2, 3, 1); L(SP(`M${x - 2.4},-2 L${x + 2.4},-2`), '#ffffff', .8); } g.restore(); } },
  dj: { k: 'lupo', pal: { fur: '#6a6a7a' }, noCap: 1,
    body(o) { const jk = SP('M-14,-84 Q4,-94 18,-80 Q20,-66 12,-54 L-8,-46 Q-12,-58 -16,-70 Q-18,-80 -14,-84Z'); V(jk, '#22202a', 2, -66, 22, 1.8); g.save(); g.clip(jk); F(SP('M6,-88 L14,-70 L8,-60 L2,-74Z'), '#3a3844'); g.restore();
      for (const [x, y] of [[-10, -80], [-12, -72], [-10, -64], [-6, -56]]) V(E(x, y, 1.2, 1.2), '#d8dce4', x, y, 1.2, .6); F(SP('M2,-80 L10,-76 L8,-70 L0,-74Z'), '#d8283a'); },
    head(o) { L(SP('M-8,-2 Q-10,-24 4,-22 Q16,-20 14,-4'), '#1c1a24', 3.4); L(SP('M-8,-2 Q-10,-24 4,-22 Q16,-20 14,-4'), '#8a8a9a', 1.4); V(E(-8, -1, 4, 5), '#d8283a', -8, -1, 4, 1.4); F(E(-8, -1, 2, 3), '#1c1a24');
      for (const [x, r] of [[3, 4], [10, 3.4]]) { V(star5(x, -4, r, .2), '#ff4ad8', x, -4, r, 1.2); F(star5(x, -4, r * .5, .2), 'rgba(255,255,255,.5)'); } L(SP('M7,-4 L6,-4'), '#1c1a24', 1); },
    hand(o, h) { g.save(); g.translate(h[0] + 4, h[1] - 2); g.rotate(-.6); V(SP('M-1.6,0 L-1.6,14 L1.6,14 L1.6,0Z'), '#1c1a24', 0, 7, 6, 1); V(E(0, -2, 4.4, 5), '#8a8a9a', 0, -2, 5, 1.2); for (const y of [-4, -2, 0]) L(SP(`M-3,${y} L3,${y}`), '#4a4a5a', .7); g.restore(); } },
  // ---- Pass Stagione 2 ----
  elfo: { k: 'goblin', pal: { cl: '#c8202a', sc: '#2a8a3a' }, noHair: 1,
    body(o, t) { const p = SP(`M-7,${-35 * t} Q3,${-39 * t} 9,${-32 * t} Q13,${-24 * t} 10,-18 L-6,-18 Q-11,${-26 * t} -7,${-35 * t}Z`); V(p, '#2a9a4a', 2, -27 * t, 12, 1.6);
      V(SP(`M-8,-20 L11,-20 L13,-14 L9,-17 L5,-12 L1,-17 L-3,-12 L-7,-17 L-10,-14Z`), '#2a9a4a', 1, -16, 11, 1.4); V(SP('M-9,-22 L11,-22 L11,-18 L-9,-18Z'), '#1c1a24', 1, -20, 10, 1.2); V(SP('M-1,-23 L5,-23 L5,-17 L-1,-17Z'), '#f2c43a', 2, -20, 3, 1);
      for (const y of [-31, -26]) V(E(3, y * t, 1.4, 1.4), '#f2c43a', 3, y * t, 1.4, .7); V(SP(`M-6,${-37 * t} Q2,${-33 * t} 10,${-36 * t} Q8,${-31 * t} 2,${-32 * t} Q-4,${-31 * t} -6,${-37 * t}Z`), '#ffffff', 2, -35 * t, 8, 1.2); },
    head(o) { const sw = Math.sin(o.t * 3) * 3; V(SP(`M-14,-12 Q-6,-34 8,-30 Q20,-28 ${28 + sw},-40 Q24,-24 16,-12Z`), '#2a9a4a', 4, -24, 18, 1.8); V(SP('M-15,-13 Q1,-19 17,-12 L17,-7 Q1,-14 -15,-8Z'), '#c8202a', 1, -11, 16, 1.4);
      V(E(29 + sw, -41, 3.4, 3.4), '#f2c43a', 29 + sw, -41, 3.4, 1); F(E(28 + sw, -42, 1, 1), '#fff6c0'); },
    hand(o) { V(SP('M-6,-2 L6,-2 L6,-14 L-6,-14Z'), '#d8283a', 0, -8, 7, 1.4); V(SP('M-1,-2 L1,-2 L1,-14 L-1,-14Z M-6,-9 L6,-9 L6,-7 L-6,-7Z'), '#f2c43a', 0, -8, 6, .8); V(SP('M0,-14 Q-6,-20 -4,-16 Q-2,-14 0,-14 Q2,-14 4,-16 Q6,-20 0,-14Z'), '#f2c43a', 0, -16, 4, 1); } },
  panzenzero: { k: 'topi', pal: { fur: '#c8803e' },
    head(o) { L(SP('M-5,-6 Q-2,-9 1,-6 Q4,-9 7,-6'), '#ffffff', 1.4); L(SP('M2,4 Q6,7 11,4'), '#ffffff', 1.2); for (const [x, y, c] of [[-4, 1, '#e8283a'], [-2, 6, '#2a9a4a']]) V(E(x, y, 1.6, 1.6), c, x, y, 1.6, .6); L(SP('M-1,-12 q1,-2 3,0'), '#ffffff', 1); } },
  // ---- topi ----
  ninja: { k: 'topi', pal: { fur: '#5a5468' },
    head(o) { const tl = Math.sin(o.t * 8) * 3; V(SP(`M-6,-7 Q-14,${-6 + tl} -20,${-2 + tl} L-18,${1 + tl} Q-12,${-2 + tl} -6,-4Z`), '#d8283a', -12, -4, 6, 1); V(SP(`M-6,-6 Q-14,${-1 + tl} -17,${4 + tl} L-15,${6 + tl} Q-11,${1 + tl} -6,-3Z`), '#d8283a', -11, 0, 5, 1);
      V(SP('M-7,-13 Q3,-16 13,-11 L13,-8.6 Q3,-12 -7,-10Z'), '#1c1a24', 3, -11, 10, 1); F(SP('M3,-13 L6,-13 L6,-10.6 L3,-10.6Z'), '#d8283a');
      V(SP('M-8,0 Q4,-1 16,0 Q18,3 14,5 Q4,7 -5,5 Q-9,3 -8,0Z'), '#1c1a24', 4, 3, 12, 1); } },
};

function bez(p0, p1, p2, p3, t) { const m = 1 - t; return [m * m * m * p0[0] + 3 * m * m * t * p1[0] + 3 * m * t * t * p2[0] + t * t * t * p3[0], m * m * m * p0[1] + 3 * m * m * t * p1[1] + 3 * m * t * t * p2[1] + t * t * t * p3[1]]; }
function chain(P, n, r0, r1, col, belly) {
  const pts = []; for (let i = 0; i <= n; i++) { const t = i / n, q = bez(P[0], P[1], P[2], P[3], t); pts.push([q[0], q[1], r0 + (r1 - r0) * t]); }
  g.fillStyle = dk(col, .7); for (const q of pts) { g.beginPath(); g.arc(q[0], q[1], q[2] + 2.4, 0, 7); g.fill(); }
  g.fillStyle = col; for (const q of pts) { g.beginPath(); g.arc(q[0], q[1], q[2], 0, 7); g.fill(); }
  if (belly) { g.fillStyle = belly; for (const q of pts) { g.beginPath(); g.arc(q[0] + q[2] * .22, q[1] + q[2] * .42, q[2] * .52, 0, 7); g.fill(); } }
  g.fillStyle = 'rgba(27,14,60,.10)'; for (const q of pts) { g.beginPath(); g.arc(q[0] + q[2] * .3, q[1] + q[2] * .45, q[2] * .62, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(255,244,214,.07)'; for (const q of pts) { g.beginPath(); g.arc(q[0] - q[2] * .3, q[1] - q[2] * .4, q[2] * .5, 0, 7); g.fill(); }
  return pts;
}
// ---------- sfondi dei mondi (disegnati una volta sola per mondo e ora del giorno) ----------
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);
let WORLD = 'bosco', TIME = 1, OBI = 0, LIGHTS = [];
const TIMES = ['Giorno', 'Tramonto', 'Notte'];
function layer(w, fn, grade = 1, box) { const b = box || [0, OY, w, H], c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil((b[2] - b[0]) * S)); c.height = Math.max(1, Math.ceil((b[3] - b[1]) * S)); const old = g, lo = LO; g = c.getContext('2d'); g.scale(S, S); g.translate(-b[0], -b[1]); LO = [b[0], b[1]]; fn(w);
  if (grade && TIME) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = TIME === 2 ? (WD().night || 'rgba(16,20,64,.5)') : 'rgba(255,120,70,.12)'; g.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); g.restore(); }
  g = old; LO = lo; c.box = b; return c; }
const WD = () => WORLDS[WORLD];
const atm = (c, k) => mix(c, WD().sky[TIME][3], k);                                 // prospettiva aerea: le cose lontane prendono il colore del cielo
function tree(x, y, s, col, trunk = '#6a4630') { V(SP(`M${x - 3 * s},${y} L${x - 2 * s},${y - 22 * s} L${x + 2 * s},${y - 22 * s} L${x + 3 * s},${y}Z`), trunk, x, y - 10 * s, 10 * s, 1.6 * s);
  for (const [dx, dy, r] of [[-11, -28, 13], [11, -30, 12], [0, -42, 15], [-2, -26, 12]]) V(E(x + dx * s, y + dy * s, r * s, r * s * .92), col, x + dx * s, y + dy * s, r * s, 2 * s); }
function pine(x, y, s, col, snow) { g.fillStyle = col; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x, y - (46 - i * 4) * s); g.lineTo(x - (8 + i * 4) * s, y - (26 - i * 12) * s); g.lineTo(x + (8 + i * 4) * s, y - (26 - i * 12) * s); g.fill();
    if (snow) { g.fillStyle = snow; g.beginPath(); g.moveTo(x, y - (46 - i * 4) * s); g.lineTo(x - (5 + i * 2.6) * s, y - (34 - i * 10) * s); g.quadraticCurveTo(x, y - (38 - i * 10) * s, x + (5 + i * 2.6) * s, y - (34 - i * 10) * s); g.fill(); g.fillStyle = col; } }
  g.fillRect(x - 1.5 * s, y - 4 * s, 3 * s, 5 * s); }
function ridge(y0, amp, step, w, sharp = 0) { const p = new Path2D(); p.moveTo(-20, H); p.lineTo(-20, y0); let y = y0; for (let x = -20; x <= w + step; x += step) { const ny = y0 - rnd() * amp; if (sharp) p.lineTo(x + step * .5, Math.min(y, ny) - amp * sharp * rnd()); else p.quadraticCurveTo(x + step * .5, Math.min(y, ny) - amp * .22, x + step, ny); if (sharp) p.lineTo(x + step, ny); y = ny; } p.lineTo(w + 20, H); p.closePath(); return p; }
function shadeClip(p, y0, y1, top, bot) { g.save(); g.clip(p); const a = g.createLinearGradient(0, y0, 0, y1); a.addColorStop(0, top); a.addColorStop(1, bot); g.fillStyle = a; g.fillRect(-20, y0 - 200, 4000, y1 - y0 + 400); g.restore(); }
function clouds(w, n, y0, y1, k = 1) { const W = WD(), c = TIME === 0 ? ['rgba(255,255,255,.85)', 'rgba(200,215,240,.7)'] : TIME === 1 ? ['rgba(120,78,150,.55)', 'rgba(255,170,120,.75)'] : ['rgba(40,40,90,.6)', 'rgba(90,90,150,.35)'];
  for (let i = 0; i < n; i++) { const x = rr(0, w), y = rr(y0, y1), s = rr(.7, 1.5) * k;
    for (const [dx, dy, rx, ry] of [[0, 0, 60, 13], [-34, 5, 40, 10], [38, 6, 46, 10], [6, -9, 34, 12]]) { const p = E(x + dx * s, y + dy * s, rx * s, ry * s); F(p, c[0]); g.save(); g.clip(p); F(E(x + dx * s, y + dy * s + ry * s * .9, rx * s, ry * s), c[1]); g.restore(); } } }
function skyLayer(w) {
  const W = WD(), st = W.sky[TIME], sg = g.createLinearGradient(0, 0, 0, HOR + 20); st.forEach((c, i) => sg.addColorStop(i / (st.length - 1), c)); g.fillStyle = sg; g.fillRect(0, OY, w, H - OY);
  if (W.noSun) { }
  else if (TIME === 2) { for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,248,230,${rr(.3, .95)})`; g.beginPath(); g.arc(rr(0, w), rr(Math.min(0, OY), HOR - 60), rr(.5, 1.6), 0, 7); g.fill(); }
    const mx = w * .72, my = 96, gl = g.createRadialGradient(mx, my, 6, mx, my, 170); gl.addColorStop(0, 'rgba(230,240,255,.55)'); gl.addColorStop(1, 'rgba(160,180,255,0)'); g.fillStyle = gl; g.fillRect(0, OY, w, H - OY);
    F(E(mx, my, 24, 24), '#f4f2e0', '#c8d8ff'); for (const [dx, dy, r] of [[-7, -5, 5], [6, 6, 4], [8, -8, 3]]) F(E(mx + dx, my + dy, r, r), 'rgba(180,180,170,.45)'); }
  else if (TIME === 1) { const sx = w * .6, sy = 262, gl = g.createRadialGradient(sx, sy, 8, sx, sy, 300); gl.addColorStop(0, 'rgba(255,250,220,1)'); gl.addColorStop(.1, 'rgba(255,224,150,.85)'); gl.addColorStop(.4, 'rgba(255,150,90,.3)'); gl.addColorStop(1, 'rgba(255,120,90,0)');
    g.fillStyle = gl; g.fillRect(0, OY, w, H - OY); F(E(sx, sy, 34, 34), '#fff8dc', '#ffd27a'); for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(255,244,220,${rr(.2, .6)})`; g.beginPath(); g.arc(rr(0, w), rr(0, 90), rr(.5, 1.2), 0, 7); g.fill(); } }
  else { const sx = w * .78, sy = 70, gl = g.createRadialGradient(sx, sy, 6, sx, sy, 200); gl.addColorStop(0, 'rgba(255,255,240,.95)'); gl.addColorStop(.15, 'rgba(255,250,210,.5)'); gl.addColorStop(1, 'rgba(255,250,210,0)'); g.fillStyle = gl; g.fillRect(0, OY, w, H - OY); F(E(sx, sy, 22, 22), '#fffbe8', '#fff2b0'); }
  if (W.skyFx) W.skyFx(w);
}
let LAY = {};
function buildLayers() {
  const W = WD(); seed = W.seed || 7; LIGHTS = []; FLAMES = []; FLAGS = []; OBA = null;
  LAY.sky = layer(VW, skyLayer, 0);
  LITOK = 0; LAY.far = layer(VW + (WW - VW) * .2, w => W.far(w));
  LAY.hill = layer(VW + (WW - VW) * .5, w => W.hill(w)); LITOK = 1;
  LAY.ground = layer(WW, w => {
    const gg = g.createLinearGradient(0, HOR, 0, H); W.gr.forEach((c, i) => gg.addColorStop([0, .16, .55, 1][i], c)); g.fillStyle = gg; g.fillRect(0, HOR, w, H - HOR);
    for (let i = 0; i < 12; i++) { const x = rr(0, w), y = rr(340, 520), r = rr(90, 190), p = g.createRadialGradient(x, y, 0, x, y, r); p.addColorStop(0, i % 3 ? W.patch[0] : W.patch[1]); p.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(0, y * .62); g.scale(1, .38); g.fillStyle = p; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
    if (W.groundFx) W.groundFx(w);
    obGeo(); const ob = OBS[W.ob[OBI % W.ob.length]]; ob.draw(OBG, W);
    const lane = g.createLinearGradient(0, 0, 0, 1); lane.addColorStop(0, 'rgba(0,0,0,0)'); lane.addColorStop(.3, W.lane); lane.addColorStop(.75, W.lane); lane.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = lane; g.fillRect(0, 372, w, 114);
    const items = []; for (let i = 0; i < 300; i++) items.push([rr(0, w), HOR + 6 + Math.pow(rnd(), 1.4) * (H - HOR - 10), rnd()]);
    items.sort((a, b) => a[1] - b[1]);
    for (const [x, y, k] of items) { const d = (y - HOR) / (H - HOR), s = .35 + d * 1.1, pT = G0 + .78 * DEP(x, 0) * DY - 8, inLane = (y > pT && y < pT + .22 * DY + 22) || OBG.inside(x, y, 1.12) || (x < LX + 190 && y < BASE + 70) || (x > CX - 190 && y < BASE + 70);
      W.scatter(x, y, s, k, d, inLane); }
    g.save(); g.translate(LX, BASE); W.lair(); g.restore(); g.save(); g.translate(CX, BASE); W.castle(); g.restore();
  });
}
// ---------- l'ostacolo in mezzo alla curva: la sua forma (sempre la stessa) e 26 modi di riempirla ----------
let OBG = { inside: () => false };
function obGeo() {                                                            // la forma dell'ostacolo: dentro la curva della strada, diversa per ogni castello (OBSD)
  let q = 11 + ((OBSD | 0) * 7919) % 2000000; const R = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) R();
  const yT = G0 + 16, bot0 = x => G0 + (.78 * DEP(x, 0) - .09) * DY, all = [];
  for (let x = LX + 40; x <= CX - 40; x += 12) if (bot0(x) > yT + 26) all.push(x);
  const tl = R() * 70, tr = R() * 70, xs = all.filter(x => x >= all[0] + tl && x <= all[all.length - 1] - tr);   // più corta da una parte o dall'altra
  const x0 = xs[0], x1 = xs[xs.length - 1], cx = (x0 + x1) / 2, cy = (yT + bot0(cx)) / 2;
  const aT = 6 + R() * 22, aB = 6 + R() * 26, f1 = .6 + R() * .9, f2 = .8 + R() * 1.1, p1 = R() * 6.3, p2 = R() * 6.3, pw = .45 + R() * .3;   // gobbe sopra e sotto
  const wob = xs.map((_, i) => Math.sin(i * .9 + R() * 6) * 3 + Math.sin(i * .37 + p1) * 5);
  const RX = Math.max(1, (x1 - x0) / 2), RB = (bot0(cx) - cy) * (.5 + R() * .4), RT = (cy - yT) * (.75 + R() * .25);   // un ovale storto: niente punta a «V» in fondo
  const edge = (i, jag) => { const x = xs[i], u = (x - x0) / Math.max(1, x1 - x0), env = Math.pow(Math.max(0, Math.sin(Math.PI * u)), pw), mid = (yT + bot0(x)) / 2;   // a lente: le punte si chiudono morbide
    const t = yT + aT * (.5 + .5 * Math.sin(u * 6.283 * f1 + p1)) + wob[i] * .6 * jag, b = bot0(x) - aB * (.5 + .5 * Math.sin(u * 6.283 * f2 + p2)) + wob[i] * jag;
    const e = Math.sqrt(Math.max(0, 1 - Math.pow((x - cx) / RX, 2))), t2 = Math.max(t, cy - RT * e + wob[i] * .6 * jag), b2 = Math.min(b, cy + RB * e + wob[i] * jag);
    return [mid - (mid - t2) * env, mid + (Math.max(t2 + 4, b2) - mid) * env]; };
  const E1 = xs.map((_, i) => edge(i, 1)), at = x => { const f = Math.max(0, Math.min(xs.length - 1, (x - x0) / 12)), i = Math.floor(f), j = Math.min(xs.length - 1, i + 1), w = f - i; return [E1[i][0] * (1 - w) + E1[j][0] * w, E1[i][1] * (1 - w) + E1[j][1] * w]; };
  const bot = x => at(x)[1];
  const shape = (sh, jag = 1, dy = 0) => { const p = new Path2D(), pt = (x, y) => [cx + (x - cx) * sh, cy + (y - cy) * sh + dy], E = xs.map((_, i) => edge(i, jag));
    xs.forEach((x, i) => { const [a, b] = pt(x, E[i][0]); i ? p.lineTo(a, b) : p.moveTo(a, b); });
    for (let i = xs.length - 1; i >= 0; i--) { const [a, b] = pt(xs[i], E[i][1]); p.lineTo(a, b); } p.closePath(); p._ob = 1; return p; };
  const inside = (x, y, sh = 1) => { if (x < cx + (x0 - cx) * sh || x > cx + (x1 - cx) * sh) return false; const [t, b] = at(cx + (x - cx) / sh); return y > cy + (t - cy) * sh && y < cy + (b - cy) * sh; };
  const pts = (n, sh, ring) => { const out = []; for (let t = 0; out.length < n && t < n * 60; t++) { const x = x0 + R() * (x1 - x0), y = yT - 6 + R() * (bot0(cx) - yT + 12); if (inside(x, y, sh) && (!ring || !inside(x, y, ring))) out.push({ x, y, r: R() }); } return out.sort((a, b) => a.y - b.y); };
  OBG = { x0, x1, cx, cy, yT, bot, shape, inside, pts, R, ps: y => .5 + (y - G0) / DY * .7 };
}
const OBS = {};
let OBA = null;                                                             // animazione dell'ostacolo (riflessi, fumo, fiamme)
// ---------- pezzi comuni: fiamme e bandiere animate, tana di roccia, castello di pietra, acqua ----------
let FLAMES = [], FLAGS = [];
const addFlame = (x, y, s = 1, c = 0) => { FLAMES.push({ x, y, s, c }); LIGHTS.push({ x, y: y - 10, r: 70 * s, c: c === 1 ? 'rgba(120,200,255,.5)' : c === 2 ? 'rgba(190,110,255,.5)' : 'rgba(255,160,70,.5)' }); };
const addFlag = (x, y, c) => FLAGS.push({ x, y, c });
let LITOK = 1; const addLight = (x, y, r, c = 'rgba(255,200,110,.45)') => { if (LITOK) LIGHTS.push({ x, y, r, c }); };
function capTop(c, drip) { return () => { F(SP('M-170,-60 Q-150,-170 -96,-196 L-40,-212 L40,-208 Q92,-190 122,-128 Q146,-70 150,-30 Q120,-80 80,-150 Q20,-190 -40,-196 Q-110,-170 -150,-80Z'), c); if (drip) for (let i = 0; i < 9; i++) { const x = -130 + i * 30, y = -120 - Math.sin(i / 8 * Math.PI) * 70; F(SP(`M${x - 6},${y} Q${x},${y + 14 + (i % 3) * 6} ${x + 6},${y}Z`), c); } if (drip === 2) for (let i = 0; i < 24; i++) F(E(-140 + (i * 37) % 280, -150 + (i * 23) % 90 - Math.sin(((i * 37) % 280) / 280 * Math.PI) * 50, 2.4, 1.2), ['#f47ab0', '#3ab8e8', '#f2c43a', '#5ad06a'][i % 4]); }; }
function lairRock(o) {                                                      // la tana: montagna di roccia con la bocca della grotta a denti, il teschio sopra, due torce
  const rock = o.rock || '#5a4f78', hi = o.hi || 'rgba(255,214,170,.3)';
  F(E(10, 22, 190, 30), 'rgba(16,10,40,.42)');
  for (const [x, hh, wd] of [[-120, 250, 60], [90, 215, 54], [-50, 280, 70]]) V(SP(`M${x - wd / 2},0 L${x - wd * .3},${-hh * .7} L${x},${-hh} L${x + wd * .34},${-hh * .62} L${x + wd / 2},0Z`), dk(rock, .28), x, -hh * .5, hh * .6);
  const m = SP('M-170,46 L-166,-70 Q-150,-160 -96,-196 L-40,-212 L40,-208 Q92,-190 122,-128 Q146,-70 150,-10 L164,46Z'); V(m, rock, -10, -80, 210, 3);
  g.save(); g.clip(m);
  F(PL([-96, -196, -40, -212, 40, -208, 60, -176, -20, -168, -90, -160]), hi);
  F(PL([60, -176, 122, -128, 150, -10, 164, 46, 100, 46, 96, -80]), 'rgba(20,10,50,.34)');
  for (const p of ['M-90,-160 L-70,-90 L-110,-20', 'M-20,-168 L-10,-110 L-50,-60', 'M-70,-90 L-10,-110', 'M-50,-60 L-60,46']) L(SP(p), 'rgba(20,10,50,.3)', 2.4);
  if (o.top) o.top(); g.restore(); rim(m, o.rim || 'rgba(255,190,130,.55)', 5);
  const cave = SP('M22,46 L24,-36 Q30,-92 76,-92 Q122,-92 128,-36 L130,46Z');
  for (let i = 0; i <= 8; i++) { const a = Math.PI + i / 8 * Math.PI, x = 76 + Math.cos(a) * 62, y = -34 + Math.sin(a) * 68; g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); V(SP('M-13,-11 L13,-11 L11,11 L-11,11Z'), mix(o.arch || '#7a6f98', rock, i % 2), 0, 0, 16); g.restore(); }
  for (const x of [14, 138]) V(SP(`M${x - 13},46 L${x - 12},-30 L${x + 12},-30 L${x + 13},46Z`), o.arch2 || '#6a5f88', x, 0, 44);
  F(cave, '#120818'); g.save(); g.clip(cave); const cg = g.createRadialGradient(76, 50, 4, 76, 30, 96); const gc = o.glow || [255, 150, 60]; cg.addColorStop(0, `rgba(${gc},.95)`); cg.addColorStop(.5, `rgba(${gc[0] * .8 | 0},${gc[1] * .4 | 0},${gc[2] * .7 | 0},.4)`); cg.addColorStop(1, 'rgba(60,10,60,0)'); g.fillStyle = cg; g.fillRect(0, -100, 150, 150);
  for (const [x, l] of [[36, 20], [52, 30], [70, 22], [88, 32], [106, 24], [120, 16]]) V(PL([x - 7, -96, x, -96 + l + 34, x + 7, -96]), o.teeth || '#cfc8dc', x, -70, 20, 2);
  g.restore(); addLight(LX + 76, BASE + 10, 120, `rgba(${gc},.45)`);
  g.save(); g.translate(76, -112); V(SP('M-13,-4 Q-34,-14 -32,-34 Q-22,-18 -8,-14Z'), '#e6dcc4', -20, -18, 14, 2); V(SP('M13,-4 Q34,-14 32,-34 Q22,-18 8,-14Z'), '#e6dcc4', 20, -18, 14, 2);
  V(SP('M-15,-6 Q-15,-22 0,-22 Q15,-22 15,-6 Q15,4 8,7 L8,14 L-8,14 L-8,7 Q-15,4 -15,-6Z'), o.skull || '#f2ead6', 0, -6, 18); F(E(-6, -6, 4, 5), '#1b1238'); F(E(6, -6, 4, 5), '#1b1238'); F(PL([-2, 3, 0, -2, 2, 3]), '#1b1238'); for (const x of [-4, 0, 4]) L(SP(`M${x},9 L${x},14`), '#1b1238', 1.2);
  if (TIME === 2) { F(E(-6, -6, 2, 2.4), `rgba(${gc},.9)`); F(E(6, -6, 2, 2.4), `rgba(${gc},.9)`); } g.restore();
  for (const x of [-4, 156]) { seg(x, 30, x, -26, 5, '#5a3a24'); V(SP(`M${x - 8},-26 L${x + 8},-26 L${x + 5},-14 L${x - 5},-14Z`), '#4a4458', x, -20, 9, 2); addFlame(LX + x, BASE - 28, 1, o.fl || 0); }
  for (const [x, y, s] of [[176, 50, 1], [-150, 56, 1.3], [112, 64, .8]]) V(SP(`M${x - 16 * s},${y} Q${x - 14 * s},${y - 18 * s} ${x},${y - 20 * s} Q${x + 15 * s},${y - 16 * s} ${x + 17 * s},${y}Z`), o.arch2 || '#6a5f88', x, y - 10 * s, 18 * s);
  if (o.deco) o.deco();
}
function castleStd(o) {                                                     // castello di pietra: mastio, mura merlate, portone, due torri tonde
  const st = o.st || '#e6d8bc', roof = o.roof || '#3d62b8';
  F(E(0, 30, 200, 30), 'rgba(16,10,40,.4)');
  tower(34, -50, 78, 190, dk(st, .1), o.roof2 || dk(roof, .1), o.spire);
  const side = PL([-88, 34, -128, 10, -128, -84, -88, -74]); L(side, dk(st, .7), 5); F(side, lt(st, .25));
  const wall = SP('M-88,34 L-88,-74 L112,-74 L112,34Z'); L(wall, dk(st, .7), 5); F(wall, stone(-88, 0, 200, 0, st));
  g.save(); g.clip(wall); g.strokeStyle = 'rgba(60,40,90,.18)'; g.lineWidth = 1.6; for (let i = 0; i < 16; i++) g.strokeRect(-80 + (i * 53) % 176, -62 + (i * 29) % 84, 16, 8);
  const ao = g.createLinearGradient(0, -6, 0, 34); ao.addColorStop(0, 'rgba(27,14,60,0)'); ao.addColorStop(1, 'rgba(27,14,60,.36)'); g.fillStyle = ao; g.fillRect(-90, -6, 204, 42); if (o.wallDeco) o.wallDeco(); g.restore();
  for (let i = 0; i < 8; i++) { const mx = -88 + i * 26.4, p = SP(`M${mx},-73 L${mx},-90 L${mx + 15},-90 L${mx + 15},-73Z`); L(p, dk(st, .7), 5); F(p, mix(lt(st, .4), dk(st, .3), i / 7)); F(PL([mx, -90, mx + 15, -90, mx + 11, -94, mx - 4, -94]), o.cap || lt(st, .55)); }
  const gate = SP('M-18,34 L-18,-12 Q8,-50 34,-12 L34,34Z'); V(SP('M-28,34 L-28,-14 Q8,-66 44,-14 L44,34Z'), dk(st, .18), 8, -10, 50);
  F(gate, o.gate || '#6a4428'); g.save(); g.clip(gate); for (let x = -12; x < 34; x += 9) L(SP(`M${x},-50 L${x},34`), dk(o.gate || '#6a4428', .3), 1.6); for (const y of [-4, 18]) F(SP(`M-18,${y} L34,${y} L34,${y + 4} L-18,${y + 4}Z`), '#3a3a4a'); g.restore(); L(gate, dk(st, .75), 3);
  for (const x of [-56, 78]) { const w = SP(`M${x - 8},-22 L${x - 8},-40 Q${x},-52 ${x + 8},-40 L${x + 8},-22Z`); L(w, dk(st, .7), 5); F(w, '#ffd27a', '#ffb040'); L(SP(`M${x},-46 L${x},-22`), '#6a4a2a', 1.6); addLight(CX + x, BASE - 32, 40); }
  V(SP('M-4,-70 L20,-70 L20,-52 L8,-44 L-4,-52Z'), o.shield || '#2f6fd6', 8, -60, 16, 2); F(SP('M8,-66 L10.4,-60 L16,-60 L11.6,-56 L13,-50 L8,-54 L3,-50 L4.4,-56 L0,-60 L5.6,-60Z'), '#f2c14e');
  tower(-112, 46, 62, 176, st, roof, o.spire); tower(132, 50, 66, 150, st, roof, o.spire);
  addFlag(CX - 112, BASE + 46 - 176 - 22 - 62 * (o.spire === 'dome' ? 1.1 : o.spire ? 1.8 : 1.2) - 24, o.flag || '#e0483a'); addFlag(CX + 132, BASE + 50 - 150 - 22 - 66 * (o.spire === 'dome' ? 1.1 : o.spire ? 1.8 : 1.2) - 24, o.flag || '#e0483a'); addFlag(CX + 34, BASE - 50 - 190 - 22 - 78 * (o.spire === 'dome' ? 1.1 : o.spire ? 1.8 : 1.2) - 24, o.flag2 || '#f2c14e');
  if (o.deco) o.deco();
}
function tower(x, yb, w, h, col, roof, spire) {
  const top = yb - h, r = w / 2, e = w * .15, body = SP(`M${x - r},${yb} L${x - r},${top} L${x + r},${top} L${x + r},${yb} A${r},${e} 0 0 1 ${x - r},${yb}Z`);
  L(body, dk(col, .7), 5); F(body, stone(x - r, 0, w, 0, col));
  g.save(); g.clip(body); g.strokeStyle = 'rgba(60,40,90,.2)'; g.lineWidth = 1.6; for (let i = 0; i < h / 16; i++) { const bx = x - r + ((i * 37) % (w - 16)) + 2, by = top + 26 + i * 15; g.strokeRect(bx, by, 14, 7); }
  const ao = g.createLinearGradient(0, yb - 36, 0, yb + e); ao.addColorStop(0, 'rgba(27,14,60,0)'); ao.addColorStop(1, 'rgba(27,14,60,.38)'); g.fillStyle = ao; g.fillRect(x - r, yb - 36, w, 40 + e); g.restore();
  const band = SP(`M${x - r - 6},${top + 4} L${x - r - 6},${top - 14} L${x + r + 6},${top - 14} L${x + r + 6},${top + 4} A${r + 6},${e} 0 0 1 ${x - r - 6},${top + 4}Z`);
  L(band, dk(col, .7), 5); F(band, stone(x - r - 6, 0, w + 12, 0, lt(col, .1)));
  const n = 5, mw = (w + 12) / (n * 2 - 1); for (let i = 0; i < n; i++) { const mx = x - r - 6 + i * mw * 2, p = SP(`M${mx},${top - 13} L${mx},${top - 25} L${mx + mw},${top - 25} L${mx + mw},${top - 13}Z`); L(p, dk(col, .7), 5); F(p, mix(lt(col, .4), dk(col, .36), i / (n - 1))); }
  if (roof) { const rb = top - 22, rh = w * (spire === 'dome' ? 1.1 : spire ? 1.8 : 1.2), cone = spire === 'dome' ? SP(`M${x - r - 3},${rb} Q${x - r - 16},${rb - rh * .55} ${x - 3},${rb - rh * .9} L${x},${rb - rh} L${x + 3},${rb - rh * .9} Q${x + r + 16},${rb - rh * .55} ${x + r + 3},${rb} A${r + 3},${e} 0 0 1 ${x - r - 3},${rb}Z`) : SP(`M${x - r - 3},${rb} L${x},${rb - rh} L${x + r + 3},${rb} A${r + 3},${e} 0 0 1 ${x - r - 3},${rb}Z`); L(cone, dk(roof, .7), 5); F(cone, stone(x - r - 3, 0, w + 6, 0, roof));
    g.save(); g.clip(cone); for (let i = 1; i < 5; i++) L(SP(`M${x - r - 3},${rb - rh * i / 5 + e} Q${x},${rb - rh * i / 5 + e * 2.4} ${x + r + 3},${rb - rh * i / 5 + e}`), 'rgba(20,10,60,.22)', 1.6); g.restore();
    seg(x, rb - rh, x, rb - rh - 26, 2, '#5a4a3a'); V(E(x, rb - rh - 1, 3.4, 3.4), '#f2c14e', x, rb - rh, 4, 1.6); }
  const wy = top + h * .34, win = SP(`M${x - 7},${wy + 14} L${x - 7},${wy} Q${x},${wy - 12} ${x + 7},${wy} L${x + 7},${wy + 14}Z`); L(win, dk(col, .7), 5); F(win, '#ffd27a', '#ffb040'); L(SP(`M${x},${wy - 5} L${x},${wy + 14}`), '#6a4a2a', 1.6);
  addLight(x + (x < 0 || x > 0 ? 0 : 0) + (g.getTransform().e / S + LO[0]), wy + g.getTransform().f / S + LO[1], 34);
}
function stone(x, y, w, h, col) { const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, lt(col, .4)); gr.addColorStop(.28, col); gr.addColorStop(.8, dk(col, .42)); gr.addColorStop(1, dk(col, .26)); return gr; }
function flag(x, y, t, col) { g.save(); g.translate(x, y); const a = Math.sin(t * 3 + x) * 4, b = Math.cos(t * 3.4 + x) * 3; V(SP(`M0,0 Q-12,${-3 + a} -24,${b} Q-34,${4 + a} -42,${2 + b} L-36,${11 + b} L-42,${20 + b} Q-34,${22 + a} -24,${18 + b} Q-12,${15 + a} 0,18Z`), col, -20, 9, 26, 2); g.restore(); }
function flame(x, y, t, s, c = 0) { const P = c === 1 ? ['120,200,255', '#4ab8ff', '#bff0ff', '#ffffff'] : c === 2 ? ['190,110,255', '#9a4aff', '#d8a8ff', '#f8eaff'] : ['255,170,70', '#ff6a24', '#ffc23a', '#fff6c8'];
  g.save(); g.translate(x, y); g.scale(s, s); g.globalCompositeOperation = 'lighter'; const gl = g.createRadialGradient(0, -8, 2, 0, -8, 46); gl.addColorStop(0, `rgba(${P[0]},.5)`); gl.addColorStop(1, `rgba(${P[0]},0)`); g.fillStyle = gl; g.fillRect(-50, -58, 100, 100); g.globalCompositeOperation = 'source-over';
  const k = Math.sin(t * 9 + x) * 2.4, k2 = Math.sin(t * 13 + x) * 2; F(SP(`M-8,0 Q-11,-12 ${-3 + k},-26 Q${2 + k2},-16 9,-6 Q9,2 0,3 Q-6,3 -8,0Z`), P[1]); F(SP(`M-5,0 Q-6,-9 ${-1 + k2},-17 Q${3 + k},-9 5,-3 Q5,2 0,2Z`), P[2]); F(SP(`M-2.4,0 Q-3,-5 ${k * .4},-9 Q3,-4 2.4,0Z`), P[3]); g.restore(); }
function waterBody(k, W, o = {}) {                                          // acqua che riflette il cielo, con la riva intorno
  const bank = o.bank || W.bank || '#b8a878';
  F(k.shape(1.1, 1, 3), 'rgba(20,40,40,.25)'); V(k.shape(1.06), bank, k.cx, k.cy, 200, 0); F(k.shape(1.0), dk(bank, .22));
  const wat = k.shape(o.sh || .95, .8), sk = W.sky[TIME], deep = o.deep || '#2f6a8a', wg = g.createLinearGradient(0, k.yT, 0, k.bot(k.cx));
  wg.addColorStop(0, mix(sk[3], deep, .25)); wg.addColorStop(.3, mix(sk[2], deep, .45)); wg.addColorStop(.65, o.mid || mix(deep, '#ffffff', .2)); wg.addColorStop(1, deep); g.fillStyle = wg; g.fill(wat);
  g.save(); g.clip(wat); g.translate(0, 4); L(k.shape(.95, .8), 'rgba(20,40,70,.35)', 8); g.restore(); L(wat, 'rgba(255,240,200,.55)', 1.6);
  const few = k.pts(9, .78); OBA = () => { g.save(); g.clip(k.shape(.93, .8)); for (const [i, p] of few.entries()) { const w2 = 22 + p.r * 30, of = Math.sin(T * 1.1 + i * 1.7) * 7; g.globalAlpha = .3 + .2 * Math.sin(T * 2 + i); F(E(p.x + of + 26, p.y + 4, w2, w2 * .12), o.glint || '#fff4dc'); } g.restore(); };
  return few;
}
function boulder(x, y, s, col, cap) { F(E(x + 3 * s, y + 1, 15 * s, 4 * s), 'rgba(20,30,50,.3)'); const p = SP(`M${x - 14 * s},${y} Q${x - 15 * s},${y - 14 * s} ${x - 4 * s},${y - 18 * s} Q${x + 8 * s},${y - 21 * s} ${x + 14 * s},${y - 10 * s} Q${x + 16 * s},${y - 3 * s} ${x + 14 * s},${y}Z`); V(p, col, x - 3 * s, y - 10 * s, 16 * s, 2 * s);
  g.save(); g.clip(p); L(SP(`M${x - 4 * s},${y - 18 * s} L${x},${y - 8 * s} L${x + 8 * s},${y - 4 * s}`), dk(col, .3), 1.4 * s); if (cap) F(SP(`M${x - 13 * s},${y - 12 * s} Q${x - 8 * s},${y - 22 * s} ${x},${y - 20 * s} Q${x + 10 * s},${y - 21 * s} ${x + 14 * s},${y - 11 * s} Q${x + 7 * s},${y - 16 * s} ${x + 2 * s},${y - 14 * s} Q${x - 6 * s},${y - 17 * s} ${x - 13 * s},${y - 12 * s}Z`), cap); g.restore(); }
function grassTuft(x, y, s, c) { g.strokeStyle = c; g.lineCap = 'round'; g.lineWidth = 2.2 * s; for (const a of [-.5, 0, .5]) { g.beginPath(); g.moveTo(x + a * 5 * s, y); g.quadraticCurveTo(x + a * 7 * s, y - 7 * s, x + a * 12 * s, y - (11 - Math.abs(a) * 5) * s); g.stroke(); } }
function flower(x, y, s, c) { L(SP(`M${x},${y} L${x},${y - 8 * s}`), '#3f8a3e', 1.6 * s); for (let j = 0; j < 5; j++) F(E(x + Math.cos(j * 1.257) * 3 * s, y - 9 * s + Math.sin(j * 1.257) * 3 * s, 2.2 * s, 2.2 * s), c); F(E(x, y - 9 * s, 1.7 * s, 1.7 * s), '#f2a030'); }

// ---------- ostacoli: gruppo 1 ----------
OBS.lago = { draw(k, W) {                                                   // laghetto con le ninfee, le canne e i sassi sulla riva
  const few = waterBody(k, W, { bank: '#b8a878', deep: '#2f6a8a' });
  for (const p of few.slice(0, 6)) { const s = k.ps(p.y); g.save(); g.translate(p.x, p.y); g.scale(s, s); V(SP('M0,0 L14,-2 A15,6 0 1 1 13,3Z'), '#5aa04a', 0, 0, 15, 1.6); if (p.r > .45) { for (let i = 0; i < 6; i++) { g.save(); g.translate(2, -3); g.rotate(i * 1.05); V(E(0, -4, 2.2, 4.4), i % 2 ? '#ffd0e0' : '#fff2f6', 0, -4, 4, 1); g.restore(); } F(E(2, -3, 1.8, 1.8), '#f2c040'); } g.restore(); }
  for (const [i, p] of k.pts(30, 1.04, .9).entries()) { const s = k.ps(p.y); g.save(); g.translate(p.x, p.y + 2); g.scale(s, s);
    if (i % 3 === 0) { for (const a of [-.35, -.1, .2, .4]) { const tx = a * 18, ty = -36 - p.r * 14 - Math.abs(a) * 8; L(SP(`M${a * 4},0 Q${tx * .4},${ty * .5} ${tx},${ty}`), dk('#5a8a3a', .55), 5); L(SP(`M${a * 4},0 Q${tx * .4},${ty * .5} ${tx},${ty}`), '#6aa044', 2.6); } V(E(6, -40 - p.r * 10, 3, 7.5), '#7a4a2a', 6, -40, 7, 1.4); }
    else if (i % 3 === 1) V(SP('M-12,0 Q-11,-10 0,-11 Q11,-9 12,0Z'), '#9a94a8', 0, -5, 12, 1.8); else grassTuft(0, 0, 1, '#4f9a40'); g.restore(); } } };
OBS.stagno = { draw(k, W) {                                                 // lo stagno delle papere: acqua verde, canne, pontile di legno, due papere che dondolano
  const few = waterBody(k, W, { bank: '#a89a6a', deep: '#3a6a4a', mid: '#5a9a6a' });
  const px = k.cx + 140, py = k.yT + 18; for (let i = 0; i < 6; i++) V(SP(`M${px + i * 9 - 2},${py - 2} L${px + i * 9 + 8},${py - 2} L${px + i * 9 + 10},${py + 26} L${px + i * 9},${py + 26}Z`), i % 2 ? '#a8784a' : '#b8885a', px + i * 9 + 4, py + 12, 8, 1.4); for (const x of [0, 50]) seg(px + x, py + 24, px + x, py + 36, 3, '#6a4a2a');
  for (const [i, p] of k.pts(26, 1.05, .9).entries()) { const s = k.ps(p.y); g.save(); g.translate(p.x, p.y + 2); g.scale(s, s); if (i % 2) { for (const a of [-.3, 0, .3]) { L(SP(`M${a * 4},0 L${a * 10},${-30 - p.r * 12}`), '#5a8a3a', 2.4); } V(E(2, -30 - p.r * 12, 2.4, 6), '#7a4a2a', 2, -30, 6, 1.2); } else grassTuft(0, 0, 1.1, '#5a9a40'); g.restore(); }
  const ducks = [[k.cx - 90, k.cy - 2], [k.cx - 40, k.cy + 10]], base = OBA;
  OBA = () => { base(); for (const [i, [x, y]] of ducks.entries()) { const b = Math.sin(T * 2 + i * 2) * 1.4, dx = Math.sin(T * .4 + i) * 20; g.save(); g.translate(x + dx, y + b); g.scale(Math.cos(T * .4 + i) > 0 ? 1 : -1, 1);
    F(E(0, 4, 12, 2), 'rgba(255,255,255,.4)'); V(SP('M-10,0 Q-12,-8 -4,-8 Q4,-8 8,-4 Q10,2 0,4 Q-8,4 -10,0Z'), '#f4f0e0', 0, -2, 10, 1.4); V(E(7, -10, 4.4, 4), '#3a8a4a', 7, -10, 4, 1.2); V(PL([10, -10, 15, -9, 10, -8]), '#f2a02a', 12, -9, 3, .8); F(E(8, -11, .9, .9), INK); g.restore(); } }; } };
OBS.laguna = { draw(k, W) {                                                 // la laguna: d'acqua turchese oppure gelata (nei mondi di ghiaccio)
  if (W.frozen) { F(k.shape(1.1, 1, 3), 'rgba(20,40,60,.2)'); V(k.shape(1.06), '#f4f8ff', k.cx, k.cy, 200, 0); const ice = k.shape(.95, .8), ig = g.createLinearGradient(0, k.yT, 0, k.bot(k.cx)); ig.addColorStop(0, '#e8f6ff'); ig.addColorStop(.5, '#a8d8f0'); ig.addColorStop(1, '#6ab0d8'); g.fillStyle = ig; g.fill(ice);
    g.save(); g.clip(ice); for (let i = 0; i < 9; i++) { const x = k.x0 + 60 + i * (k.x1 - k.x0 - 120) / 8, y = k.cy - 6 + Math.sin(i * 2.3) * 10; L(SP(`M${x},${y} l${12 + i % 3 * 6},${-5 + i % 2 * 8} l${10},${4} M${x},${y} l${-8},${7}`), 'rgba(255,255,255,.85)', 1.4); } F(E(k.cx - 80, k.yT + 14, 140, 6), 'rgba(255,255,255,.5)'); g.restore(); L(ice, 'rgba(255,255,255,.9)', 2);
    for (const [i, p] of k.pts(22, 1.05, .9).entries()) { const s = k.ps(p.y); i % 2 ? boulder(p.x, p.y + 2, s * .7, '#9aa8c0', '#ffffff') : V(E(p.x, p.y, 10 * s, 4 * s), '#ffffff', p.x, p.y, 10 * s, 1.2 * s); }
    OBA = () => { g.save(); g.clip(k.shape(.93, .8)); const x = k.x0 + ((T * 60) % (k.x1 - k.x0)); g.globalAlpha = .5; F(PL([x, k.yT, x + 18, k.yT, x - 20, k.bot(k.cx), x - 38, k.bot(k.cx)]), '#ffffff'); g.restore(); }; return; }
  const few = waterBody(k, W, { bank: W.sand || '#e8d4a0', deep: '#1a8aa8', mid: '#3ac8c8', glint: '#ffffff' });
  for (const [i, p] of k.pts(24, 1.05, .9).entries()) { const s = k.ps(p.y); i % 3 ? boulder(p.x, p.y + 2, s * .6, W.rock || '#a89888') : grassTuft(p.x, p.y, s, '#5aa04a'); } } };
OBS.rocce = { draw(k, W) {                                                  // un mucchio di massi coi ciuffi d'erba (col muschio, la neve o la sabbia a seconda del mondo)
  F(k.shape(1.02, 1, 2), 'rgba(20,20,40,.22)');
  const ps = k.pts(40, .95).sort((a, b) => a.y - b.y); for (const [i, p] of ps.entries()) { const s = k.ps(p.y) * (1.2 + p.r * 1.4); if (i % 4 === 3) grassTuft(p.x, p.y, k.ps(p.y), W.grass || '#4f9a40'); else boulder(p.x, p.y + 4, s, mix(W.rock || '#8a8498', '#ffffff', p.r * .15), W.rockCap); } } };
OBS.funghi = { draw(k, W) {                                                 // il cerchio delle streghe: funghi giganti rossi a pois con quelli piccoli intorno
  F(k.shape(1, 1, 2), 'rgba(20,40,20,.18)');
  const ps = k.pts(26, .95).sort((a, b) => a.y - b.y); for (const [i, p] of ps.entries()) { const big = i % 5 === 0, s = k.ps(p.y) * (big ? 2.4 : 1 + p.r * .6), c = i % 3 === 2 ? '#e8a030' : '#d83a3a';
    g.save(); g.translate(p.x, p.y + 2); g.scale(s, s); F(E(2, 1, 12, 3), 'rgba(20,30,20,.3)'); V(SP('M-4,0 Q-5,-10 -3,-14 L3,-14 Q5,-10 4,0Z'), '#f4ead4', 0, -7, 6, 1.2);
    const cap = SP('M-13,-12 Q-12,-26 0,-27 Q12,-26 13,-12 Q0,-9 -13,-12Z'); V(cap, c, 0, -18, 13, 1.4); g.save(); g.clip(cap); for (const [x, y, r] of [[-6, -20, 2.4], [4, -23, 2], [8, -15, 1.6], [-1, -15, 1.4]]) F(E(x, y, r, r * .8), '#fff8ec'); g.restore(); g.restore(); }
  const glow = ps.filter((_, i) => i % 5 === 0); OBA = () => { if (TIME !== 2) return; g.save(); g.globalCompositeOperation = 'lighter'; for (const p of glow) { const a = .25 + .15 * Math.sin(T * 2 + p.x); F(E(p.x, p.y - 30, 30, 20), `rgba(255,120,120,${a})`); } g.restore(); }; } };
OBS.zucche = { draw(k, W) {                                                 // l'orto delle zucche: solchi di terra, viticci, zucche grandi e piccole, un cartello
  const soil = k.shape(1, .6); F(k.shape(1.04, .6, 2), 'rgba(40,20,10,.25)'); F(soil, '#8a5a3a'); g.save(); g.clip(soil); for (let y = k.yT; y < k.bot(k.cx) + 10; y += 9) L(SP(`M${k.x0},${y} Q${k.cx},${y + 6} ${k.x1},${y}`), '#6a4028', 2.4); g.restore();
  const ps = k.pts(30, .9).sort((a, b) => a.y - b.y); for (const [i, p] of ps.entries()) { const s = k.ps(p.y) * (i % 6 === 0 ? 2.2 : 1 + p.r * .7);
    L(SP(`M${p.x - 14 * s},${p.y} Q${p.x - 6 * s},${p.y - 6 * s} ${p.x},${p.y - 2 * s} Q${p.x + 8 * s},${p.y + 2 * s} ${p.x + 16 * s},${p.y - 4 * s}`), '#4a8a3a', 1.6 * s); V(E(p.x - 10 * s, p.y - 4 * s, 4 * s, 2.4 * s), '#5aa04a', p.x - 10 * s, p.y - 4 * s, 4 * s, .8 * s);
    if (i % 4 !== 3) { g.save(); g.translate(p.x, p.y); g.scale(s, s); F(E(1, 1, 11, 3), 'rgba(30,20,10,.35)'); const pk = i % 7 === 0 ? '#e8d050' : '#ec8a2a'; for (const [dx, rx] of [[-5, 6], [5, 6], [0, 7]]) V(E(dx, -6, rx, 7), pk, dx, -6, rx, 1.2); seg(0, -12, 1.4, -16, 1.8, '#5a7a2a'); g.restore(); } }
  g.save(); g.translate(k.cx + 160, k.yT + 30); seg(0, 0, 0, -26, 3, '#6a4a2a'); V(SP('M-14,-34 L14,-34 L14,-22 L-14,-22Z'), '#c8945a', 0, -28, 14, 1.4); L(SP('M-9,-28 L9,-28'), '#6a3a1a', 1.4); g.restore(); } };
OBS.fieno = { draw(k, W) {                                                  // i covoni: balle tonde di fieno, il pagliaio a cono, il carretto con la forca
  F(k.shape(1.02, 1, 2), 'rgba(60,40,10,.2)'); const st = k.shape(.98, .7); F(st, '#b89a48'); g.save(); g.clip(st); for (let i = 0; i < 120; i++) { const x = k.x0 + k.R() * (k.x1 - k.x0), y = k.yT + k.R() * 70; L(SP(`M${x},${y} l${-3 + k.R() * 6},${-3}`), i % 2 ? '#b89840' : '#f0d070', 1); } g.restore();
  const bale = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); F(E(3, 1, 18, 4), 'rgba(40,30,10,.35)'); V(SP('M-16,0 L-16,-20 Q-16,-26 -10,-26 L10,-26 Q16,-26 16,-20 L16,0Z'), '#e0c060', 0, -13, 16, 1.6); V(E(16, -13, 6, 13), '#f0d478', 16, -13, 7, 1.4); L(E(16, -13, 3.4, 8), '#c8a040', 1.2); L(SP('M-8,-26 L-8,0 M4,-26 L4,0'), '#a8802a', 1.2); g.restore(); };
  const stack = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); F(E(3, 1, 20, 5), 'rgba(40,30,10,.35)'); V(SP('M-20,0 Q-18,-30 0,-46 Q18,-30 20,0Z'), '#e8c860', 0, -20, 20, 1.6); for (let i = 0; i < 8; i++) L(SP(`M${-16 + i * 4.4},-2 Q${-10 + i * 2.4},-20 ${-1 + i * .2},-40`), '#c8a040', 1); seg(0, -46, 0, -54, 1.6, '#6a4a2a'); g.restore(); };
  const ps = k.pts(7, .7).sort((a, b) => a.y - b.y); for (const [i, p] of ps.entries()) { const s = k.ps(p.y) * 2; i === 3 ? stack(p.x, p.y + 6, s * 1.2) : bale(p.x, p.y + 6, s); }
  g.save(); g.translate(k.cx + 150, k.cy + 10); const s = 1.1; g.scale(s, s); F(E(0, 4, 34, 5), 'rgba(40,30,10,.3)'); V(SP('M-30,-14 L30,-14 L26,-4 L-26,-4Z'), '#9a6a3a', 0, -9, 28, 1.6); V(SP('M-28,-16 Q0,-30 28,-16Z'), '#e8c860', 0, -20, 26, 1.4);
  for (const x of [-16, 16]) { V(E(x, -2, 8, 8), '#7a5030', x, -2, 8, 1.4); L(SP(`M${x - 6},-2 L${x + 6},-2 M${x},-8 L${x},4`), '#5a3a20', 1.2); } L(SP('M30,-12 L48,-4'), '#6a4a2a', 2.4); L(SP('M-20,-28 L-34,-46 M-34,-46 l-3,-5 M-34,-46 l0,-6 M-34,-46 l3,-5'), '#8a8a90', 1.6); g.restore(); } };
OBS.pozzo = { draw(k, W) {                                                  // il pozzo dei desideri: pietre, tettuccio di legno, secchio e corda (con la neve nei mondi freddi)
  F(k.shape(1, 1, 2), 'rgba(30,30,40,.2)');
  for (const [i, p] of k.pts(26, 1.02, .5).entries()) { const s = k.ps(p.y); i % 3 ? boulder(p.x, p.y + 3, s * .8, W.rock || '#9a94a8', W.rockCap) : grassTuft(p.x, p.y, s, W.grass || '#4f9a40'); }
  const x = k.cx, y = k.cy + 16, st = W.wellStone || '#a8a0b0'; g.save(); g.translate(x, y); g.scale(1.35, 1.35);
  F(E(4, 2, 40, 8), 'rgba(20,20,40,.35)'); const wl = SP('M-30,0 L-30,-26 Q0,-34 30,-26 L30,0 Q0,8 -30,0Z'); V(wl, st, 0, -14, 30, 2); g.save(); g.clip(wl); g.strokeStyle = 'rgba(40,30,50,.4)'; g.lineWidth = 1.2; for (let r = 0; r < 4; r++) for (let c = -4; c < 5; c++) g.strokeRect(c * 14 + (r % 2) * 7 - 7, -26 + r * 7, 14, 7); g.restore();
  F(E(0, -28, 30, 7), '#1a1420'); L(E(0, -28, 30, 7), dk(st, .5), 3);
  for (const s of [-1, 1]) seg(s * 26, -28, s * 26, -70, 4, '#7a5030');
  const rf = SP('M-36,-66 L0,-88 L36,-66 L30,-62 L0,-80 L-30,-62Z'); V(rf, '#a8582a', 0, -74, 34, 2); if (W.rockCap) F(SP('M-36,-66 L0,-88 L36,-66 Q18,-72 0,-82 Q-18,-72 -36,-66Z'), W.rockCap);
  L(SP('M-26,-62 L26,-62'), '#5a3a20', 3); L(SP('M4,-62 L4,-40'), '#c8b080', 1.2); V(SP('M-2,-40 L10,-40 L9,-30 L-1,-30Z'), '#8a8a98', 4, -35, 6, 1.2); L(SP('M26,-62 l8,4 l-2,6'), '#5a3a20', 2);
  g.restore(); } };

// ---------- i mondi: gruppo 1 ----------
const WORLDS = {};
WORLDS.bosco = { name: 'Bosco incantato', seed: 7, ob: ['lago', 'rocce', 'funghi'],
  sky: [['#4a90e0', '#86c0f0', '#cfe8f8', '#eef6e8'], ['#231c5c', '#6a3f96', '#e8785a', '#ffd690'], ['#05061a', '#141a46', '#242a66', '#3a3a7a']],
  gr: ['#c2c96c', '#86b452', '#4f9446', '#2a6238'], patch: ['rgba(255,236,140,.16)', 'rgba(20,50,60,.16)'], lane: 'rgba(255,232,150,.14)', bank: '#b8a878', rock: '#9a94a8', grass: '#4f9a40', fg: ['#173a2c', '#1e4a32'], rockCap: 'rgba(110,170,80,.85)',
  far(w) { clouds(w, 9, 60, 210); const m1 = ridge(250, 120, 150, w); F(m1, atm('#6f5c9e', .35)); shadeClip(m1, 130, 330, 'rgba(255,255,255,.12)', atm('#8a7ab8', .6));
    const m2 = ridge(290, 70, 110, w); F(m2, atm('#59508c', .25)); shadeClip(m2, 220, 330, 'rgba(255,255,255,.08)', atm('#7a70a8', .5)); },
  hill(w) { const h1 = ridge(300, 46, 170, w); F(h1, atm('#4d7a62', .15)); for (let x = 10; x < w; x += rr(26, 70)) pine(x, rr(296, 312), rr(.7, 1.1), atm('#33584e', .1));
    const h2 = ridge(318, 26, 200, w); F(h2, '#3f7448'); rim(h2, TIME === 1 ? 'rgba(255,224,140,.55)' : 'rgba(255,255,220,.3)', 5); for (let x = 30; x < w; x += rr(90, 190)) tree(x, rr(312, 322), rr(.8, 1.15), mix('#3f8a48', '#6aa84a', rnd())); },
  scatter(x, y, s, k, d, inLane) { if (k < .72) { g.strokeStyle = mix('#7fb850', '#2f7a3e', d * .7 + rnd() * .3); grassTuft(x, y, s, g.strokeStyle); } else if (k < .9 && !inLane) flower(x, y, s, ['#ffe07a', '#ff9ab0', '#fff6e8', '#c9a0ff'][Math.floor(rnd() * 4)]); else if (!inLane) boulder(x, y, s * .8, '#9a94a8'); },
  lair() { lairRock({}); }, castle() { castleStd({}); } };
WORLDS.brema = { name: 'Campagna di Brema', seed: 21, ob: ['zucche', 'stagno', 'fieno'],
  sky: [['#5aa8e8', '#9ad0f4', '#e8f0d8', '#fff0c8'], ['#3a2a6a', '#a04a7a', '#f08a4a', '#ffd070'], ['#06081a', '#18204a', '#2a3060', '#4a4a70']],
  gr: ['#e8d088', '#c8b860', '#8aa848', '#5a7a30'], patch: ['rgba(255,220,120,.2)', 'rgba(90,70,20,.14)'], lane: 'rgba(200,150,80,.22)', bank: '#a89a6a', rock: '#b0a080', grass: '#6aa040', fg: ['#5a5a20', '#6a6a28'],
  far(w) { clouds(w, 7, 50, 190);
    const h = ridge(270, 50, 220, w); F(h, atm('#b8a868', .45)); shadeClip(h, 220, 320, 'rgba(255,255,255,.12)', atm('#a89858', .5));
    for (let i = 0; i < 4; i++) { const x = rr(40, w - 40), y = rr(250, 270); g.fillStyle = atm('#6a5a48', .5); g.fillRect(x - 3, y - 26, 6, 26); F(PL([x - 6, y - 26, x, y - 34, x + 6, y - 26]), atm('#7a4a3a', .5)); L(SP(`M${x},${y - 28} l14,-10 M${x},${y - 28} l-14,10 M${x},${y - 28} l-10,-14 M${x},${y - 28} l10,14`), atm('#6a5a48', .5), 2); }
    const tx = w * .82; for (const [dx, hh, wd] of [[-30, 40, 18], [-8, 70, 14], [14, 46, 22], [36, 34, 26]]) { g.fillStyle = atm('#8a6a5a', .55); g.fillRect(tx + dx - wd / 2, 286 - hh, wd, hh); F(PL([tx + dx - wd / 2 - 2, 286 - hh, tx + dx, 286 - hh - wd * .9, tx + dx + wd / 2 + 2, 286 - hh]), atm('#a8503a', .5)); } },
  hill(w) { const h1 = ridge(302, 30, 180, w); F(h1, atm('#a8b858', .15)); g.save(); g.clip(h1); for (let y = 290; y < 330; y += 6) L(SP(`M-20,${y} Q${w / 2},${y - 8} ${w + 20},${y}`), atm('#c8c870', .2), 2.4); g.restore();
    for (let x = 20; x < w; x += rr(60, 140)) { const y = rr(300, 312); if (rnd() < .5) tree(x, y, rr(.6, .9), mix('#6a9a3a', '#8ab040', rnd())); else { V(SP(`M${x - 10},${y} Q${x - 9},${y - 16} ${x},${y - 18} Q${x + 9},${y - 16} ${x + 10},${y}Z`), '#e0c060', x, y - 9, 10, 1.4); } }
    const h2 = ridge(320, 20, 220, w); F(h2, '#9ab048'); rim(h2, 'rgba(255,230,150,.4)', 4); for (let x = 0; x < w; x += 22) { seg(x, 322, x, 308, 2, '#8a6a3a'); } L(SP(`M0,312 L${w},312 M0,318 L${w},318`), '#9a7a4a', 2); },
  scatter(x, y, s, k, d, inLane) { if (k < .6) { g.strokeStyle = mix('#d8c060', '#8a9a3a', d * .6 + rnd() * .3); for (const a of [-.4, 0, .4]) { g.lineWidth = 1.6 * s; g.beginPath(); g.moveTo(x + a * 4 * s, y); g.lineTo(x + a * 8 * s, y - 13 * s); g.stroke(); F(E(x + a * 8 * s, y - 14 * s, 1.4 * s, 3 * s), '#e8c860'); } }
    else if (k < .85 && !inLane) flower(x, y, s, ['#e83a3a', '#e83a3a', '#fff6e8', '#5a8ae8'][Math.floor(rnd() * 4)]); else if (!inLane) boulder(x, y, s * .7, '#b0a080'); },
  lair() { const wd = '#5a4a5a', wd2 = dk(wd, .2);                             // il covo dei briganti: casupola storta col tetto bucato, finestre rosse, botti e il camino che fuma
    F(E(10, 22, 170, 28), 'rgba(16,10,40,.42)'); for (const [x, hh] of [[-130, 120], [120, 100]]) { seg(x, 30, x, -hh, 10, '#4a3a3a'); for (const [dx, dy, r] of [[-20, -hh - 20, 30], [20, -hh - 10, 26], [0, -hh - 40, 34]]) V(E(x + dx, dy, r, r * .9), '#3a4a3a', x + dx, dy, r, 2); }
    const hs = SP('M-120,40 L-116,-110 L104,-122 L110,40Z'); V(hs, wd, -4, -40, 140, 3); g.save(); g.clip(hs); for (let y = -120; y < 40; y += 14) L(SP(`M-130,${y} L120,${y - 4}`), wd2, 2); for (let x = -110; x < 110; x += 46) L(SP(`M${x},-120 L${x + 2},40`), dk(wd, .35), 3); g.restore();
    const rf = SP('M-140,-100 L-6,-196 L130,-112 L118,-100 L-6,-178 L-128,-90Z'); V(rf, '#4a3a5a', -6, -140, 120, 3); const rf2 = SP('M-128,-92 L-6,-178 L118,-104 L104,-112 L-6,-168 L-116,-100Z'); g.save(); g.clip(SP('M-140,-100 L-6,-196 L130,-112 L110,-110 L110,-100 L-120,-90Z')); for (let i = 0; i < 9; i++) L(SP(`M${-120 + i * 28},-96 L${-6 + i * 2},-186`), '#2a2232', 1.6); g.restore();
    F(PL([20, -160, 40, -150, 30, -136]), '#120818'); V(SP('M60,-150 L60,-196 L80,-196 L80,-140Z'), '#6a5a6a', 70, -170, 14, 2); addLight(LX + 70, BASE - 200, 30, 'rgba(160,160,180,.2)');
    for (const [x, y] of [[-80, -60], [-30, -64]]) { const w2 = SP(`M${x - 14},${y + 18} L${x - 14},${y - 8} L${x + 14},${y - 10} L${x + 14},${y + 18}Z`); F(w2, '#ff7a3a', '#ff4a2a'); L(w2, '#2a1a2a', 3); L(SP(`M${x},${y - 9} L${x},${y + 18} M${x - 14},${y + 4} L${x + 14},${y + 4}`), '#2a1a2a', 2); V(SP(`M${x + 14},${y - 10} L${x + 26},${y - 4} L${x + 26},${y + 22} L${x + 14},${y + 18}Z`), '#6a4a3a', x + 20, y + 6, 8, 1.4); addLight(LX + x, BASE + y + 4, 50, 'rgba(255,110,50,.5)'); }
    const dr = SP('M24,40 L24,-50 Q50,-74 76,-50 L76,40Z'); F(dr, '#120818'); g.save(); g.clip(dr); const cg = g.createRadialGradient(50, 40, 4, 50, 20, 80); cg.addColorStop(0, 'rgba(255,150,60,.9)'); cg.addColorStop(1, 'rgba(60,10,60,0)'); g.fillStyle = cg; g.fillRect(20, -80, 60, 130); g.restore(); L(dr, '#2a1a2a', 4); V(SP('M74,40 L74,-46 L96,-34 L96,46Z'), '#7a5a4a', 85, 0, 14, 2);
    g.save(); g.translate(50, -96); V(SP('M-12,-4 Q-12,-18 0,-18 Q12,-18 12,-4 Q12,4 6,6 L6,12 L-6,12 L-6,6 Q-12,4 -12,-4Z'), '#f2ead6', 0, -4, 14); F(E(-5, -5, 3.4, 4), INK); F(E(5, -5, 3.4, 4), INK); g.restore();
    for (const [x, y, s] of [[-150, 40, 1], [-110, 46, .8], [140, 44, .9]]) { g.save(); g.translate(x, y); g.scale(s, s); V(SP('M-14,0 Q-16,-16 -14,-30 L14,-30 Q16,-16 14,0Z'), '#7a5030', 0, -15, 16, 2); for (const yy of [-24, -6]) L(SP(`M-15,${yy} L15,${yy}`), '#4a4a58', 2.4); g.restore(); }
    for (const x of [-150, 130]) { seg(x, 30, x, -26, 5, '#5a3a24'); V(SP(`M${x - 8},-26 L${x + 8},-26 L${x + 5},-14 L${x - 5},-14Z`), '#4a4458', x, -20, 9, 2); addFlame(LX + x, BASE - 28, 1, 0); } },
  castle() { const st = '#e8d4b0', brk = '#c86a4a';                             // le Porte di Brema: torrione col portone, case a graticcio dietro le mura, campanile, bandiera con la chiave
    F(E(0, 30, 210, 30), 'rgba(16,10,40,.4)');
    for (const [x, hh, wd, rc] of [[-70, 120, 50, '#b84a3a'], [-20, 150, 44, '#c8603a'], [90, 130, 54, '#a83a3a'], [140, 110, 46, '#c8603a']]) { const b = SP(`M${x - wd / 2},-60 L${x - wd / 2},${-hh} L${x + wd / 2},${-hh} L${x + wd / 2},-60Z`); V(b, '#f4ead4', x, -hh + 30, wd, 2.4); g.save(); g.clip(b); for (let y = -hh; y < -60; y += 18) L(SP(`M${x - wd / 2},${y} L${x + wd / 2},${y}`), '#6a4a2a', 3); for (let i = -1; i <= 1; i++) L(SP(`M${x + i * wd / 3},${-hh} L${x + i * wd / 3},-60 M${x - wd / 2},${-hh + 18} L${x},${-hh + 36}`), '#6a4a2a', 2.6); g.restore();
      V(PL([x - wd / 2 - 6, -hh, x, -hh - wd * .9, x + wd / 2 + 6, -hh]), rc, x, -hh - 18, wd / 2, 2.4); const wy = -hh + 26; F(SP(`M${x - 6},${wy} L${x + 6},${wy} L${x + 6},${wy + 12} L${x - 6},${wy + 12}Z`), '#ffd27a', '#ffb040'); L(SP(`M${x - 6},${wy} L${x + 6},${wy} L${x + 6},${wy + 12} L${x - 6},${wy + 12}Z M${x},${wy} L${x},${wy + 12}`), '#4a2a1a', 1.4); addLight(CX + x, BASE + wy + 6, 30); }
    { const x = 40, hh = 240, wd = 30; V(SP(`M${x - wd / 2},-60 L${x - wd / 2},${-hh} L${x + wd / 2},${-hh} L${x + wd / 2},-60Z`), brk, x, -150, 30, 2.4); V(PL([x - wd / 2 - 6, -hh, x, -hh - 70, x + wd / 2 + 6, -hh]), '#3a7a6a', x, -hh - 30, 20, 2.4); V(E(x, -hh + 30, 9, 9), '#f4ead4', x, -hh + 30, 9, 1.6); L(SP(`M${x},${-hh + 30} l0,-6 M${x},${-hh + 30} l5,0`), INK, 1.4); addFlag(CX + x, BASE - hh - 70 - 22, '#e0483a'); seg(x, -hh - 70, x, -hh - 92, 2, '#5a4a3a'); }
    const wall = SP('M-130,34 L-130,-62 L170,-62 L170,34Z'); L(wall, dk(st, .7), 5); F(wall, stone(-130, 0, 300, 0, st)); g.save(); g.clip(wall); g.strokeStyle = 'rgba(60,40,90,.18)'; g.lineWidth = 1.6; for (let i = 0; i < 20; i++) g.strokeRect(-124 + (i * 53) % 286, -54 + (i * 29) % 80, 16, 8); g.restore();
    for (let i = 0; i < 11; i++) { const mx = -130 + i * 28, p = SP(`M${mx},-61 L${mx},-76 L${mx + 16},-76 L${mx + 16},-61Z`); L(p, dk(st, .7), 5); F(p, mix(lt(st, .4), dk(st, .3), i / 10)); }
    const gt = SP('M-40,34 L-40,-110 L40,-110 L40,34Z'); V(gt, brk, 0, -40, 50, 3); g.save(); g.clip(gt); g.strokeStyle = 'rgba(60,20,20,.35)'; g.lineWidth = 1.2; for (let y = -106; y < 34; y += 8) for (let x = -40 + (y % 16 ? 0 : 6); x < 40; x += 12) g.strokeRect(x, y, 12, 8); g.restore();
    V(PL([-48, -110, 0, -150, 48, -110]), '#a83a3a', 0, -126, 40, 3); const gate = SP('M-22,34 L-22,-20 Q0,-50 22,-20 L22,34Z'); F(gate, '#6a4428'); L(gate, dk(brk, .6), 3); for (let x = -16; x < 22; x += 8) L(SP(`M${x},-40 L${x},34`), '#4a2e1a', 1.4);
    V(SP('M-12,-90 L12,-90 L12,-68 L0,-60 L-12,-68Z'), '#c8302a', 0, -78, 12, 2); g.save(); g.translate(0, -78); L(SP('M0,-8 L0,6 M0,4 l4,0 M0,0 l3,0'), '#f4f2ec', 2); L(E(0, -9, 3, 3), '#f4f2ec', 1.6); g.restore();
    addFlag(CX - 44, BASE - 150, '#c8302a'); addFlag(CX + 140, BASE - 160, '#f2c14e');
    for (const [x, y, s] of [[-150, 44, 1], [180, 46, 1.1]]) for (const [dx, r] of [[-12, 12], [10, 13], [0, 16]]) V(E(x + dx * s, y - r * s * .7, r * s, r * s * .8), '#7a9a3e', x + dx * s, y - r * s * .7, r * s, 2); },
  anim(t) { const x = 430, y = 318; g.save(); g.translate(x, y); V(SP('M-12,0 L-8,-52 L8,-52 L12,0Z'), '#e8d8b8', 0, -26, 12, 2); V(PL([-12, -52, 0, -66, 12, -52]), '#b84a3a', 0, -58, 10, 1.8); F(SP('M-4,0 L-4,-14 Q0,-18 4,-14 L4,0Z'), '#6a4428');
    g.translate(0, -54); g.rotate(t * .8); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); V(SP('M2,-2 L44,-5 L44,5 L2,2Z'), '#c8b090', 22, 0, 22, 1.4); g.save(); g.clip(SP('M10,-5 L44,-6 L44,6 L10,5Z')); for (let x = 12; x < 44; x += 6) L(SP(`M${x},-6 L${x},6`), '#8a6a4a', 1); g.restore(); } V(E(0, 0, 4, 4), '#5a3a20', 0, 0, 4, 1.2); g.restore(); } };
WORLDS.ghiaccio = { name: 'Monti di ghiaccio', seed: 33, ob: ['laguna', 'rocce', 'pozzo'], frozen: 1,
  sky: [['#5a9ae0', '#9ac8f0', '#d8ecfa', '#f4faff'], ['#2a2a6a', '#7a5aa8', '#f0a0a8', '#ffe0c0'], ['#04081e', '#10204e', '#1c3470', '#30508a']],
  gr: ['#f4f8ff', '#dde8f6', '#b8cce8', '#8aa4cc'], patch: ['rgba(255,255,255,.4)', 'rgba(80,110,170,.15)'], lane: 'rgba(160,190,230,.25)', rock: '#6a7898', rockCap: 'rgba(255,255,255,.95)', wellStone: '#9aa8c0', grass: '#7a9ab0', fg: ['#2a4a6a', '#3a5a7a'], night: 'rgba(14,24,70,.45)',
  far(w) { clouds(w, 6, 50, 170, .9); const m1 = ridge(250, 170, 130, w, .6); F(m1, atm('#8aa0d0', .3)); g.save(); g.clip(m1); g.fillStyle = atm('#ffffff', .15); for (let x = -20; x < w; x += 4) { } const sg = g.createLinearGradient(0, 80, 0, 220); sg.addColorStop(0, 'rgba(255,255,255,.95)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.fillRect(0, 60, w, 180); g.restore();
    const m2 = ridge(292, 90, 100, w, .5); F(m2, atm('#7088c0', .2)); shadeClip(m2, 200, 320, 'rgba(255,255,255,.5)', atm('#90a8d8', .4)); },
  hill(w) { const h1 = ridge(302, 40, 160, w); F(h1, atm('#c8d8f0', .1)); for (let x = 10; x < w; x += rr(22, 56)) pine(x, rr(298, 314), rr(.7, 1.15), atm('#2a4a6a', .1), '#ffffff');
    const h2 = ridge(320, 22, 200, w); F(h2, '#e8f0fa'); rim(h2, 'rgba(255,255,255,.7)', 4); },
  groundFx(w) { for (let i = 0; i < 40; i++) { const x = rr(0, w), y = rr(HOR + 10, H); F(E(x, y, rr(20, 60), rr(3, 6)), 'rgba(255,255,255,.35)'); } },
  scatter(x, y, s, k, d, inLane) { if (k < .5) { F(E(x, y, 8 * s, 2.4 * s), 'rgba(140,170,220,.35)'); } else if (k < .75 && !inLane) { for (const a of [-.3, .3]) V(PL([x + a * 10 * s, y, x + a * 4 * s, y - 14 * s, x + a * 14 * s + 3 * s, y]), '#c8ecff', x, y - 7 * s, 6 * s, 1 * s); } else if (!inLane) boulder(x, y, s * .7, '#8a98b4', '#ffffff'); },
  lair() { lairRock({ rock: '#5a6a98', hi: 'rgba(255,255,255,.4)', rim: 'rgba(200,230,255,.7)', arch: '#8aa0c8', arch2: '#6a80b0', glow: [120, 200, 255], teeth: '#e8f8ff', fl: 1, skull: '#e8f4ff',
    top: () => { F(SP('M-170,-60 Q-150,-170 -96,-196 L-40,-212 L40,-208 Q92,-190 122,-128 Q146,-70 150,-30 Q120,-80 80,-150 Q20,-190 -40,-196 Q-110,-170 -150,-80Z'), 'rgba(255,255,255,.85)'); },
    deco: () => { for (let i = 0; i < 12; i++) { const x = -150 + i * 26, l = 10 + (i * 7) % 18; V(PL([x - 4, -60 + Math.abs(i - 6) * -14, x, -60 + Math.abs(i - 6) * -14 + l, x + 4, -60 + Math.abs(i - 6) * -14]), '#dff4ff', x, -50, 6, 1); } } }); },
  castle() { castleStd({ st: '#b4d8f2', roof: '#7ab0e8', roof2: '#5a90d8', spire: 1, gate: '#3a5a8a', shield: '#5a90d8', cap: '#ffffff', flag: '#8ad0ff', flag2: '#ffffff', wallDeco: () => { for (let i = 0; i < 7; i++) F(PL([-90 + i * 34, 34, -70 + i * 34, 34, -30 + i * 34, -74, -50 + i * 34, -74]), 'rgba(255,255,255,.22)'); F(SP('M-90,-74 L114,-74 L114,-66 Q60,-60 0,-66 Q-50,-60 -90,-66Z'), '#ffffff'); },
    deco: () => { for (const [x, y] of [[-112, -130], [132, -100], [34, -240]]) for (let i = -2; i <= 2; i++) V(PL([x + i * 7 - 2, y, x + i * 7, y + 8 + (i % 2 + 1) * 4, x + i * 7 + 2, y]), '#e8f8ff', x, y + 6, 4, .8);
      for (const [x, hh, a] of [[-150, 60, -.3], [-140, 40, .1], [168, 70, .25], [180, 44, -.1], [-70, 34, 0], [100, 38, .1]]) { g.save(); g.translate(x, 44); g.rotate(a); V(PL([-9, 0, -3, -hh, 0, -hh - 6, 4, -hh * .7, 9, 0]), '#bfe8ff', 0, -hh / 2, hh / 2, 1.4); F(PL([-3, -4, -1, -hh + 4, 1, -hh * .6]), 'rgba(255,255,255,.7)'); g.restore(); } } }); } };

// ---------- ostacoli: gruppo 2 ----------
OBS.fiume = { draw(k, W) {                                                  // il fiume sotterraneo: acqua scura che scorre tra le rocce, cristalli che brillano sulla riva, ponticello di assi
  const few = waterBody(k, W, { bank: W.bank || '#6a5a58', deep: '#1a2a4a', mid: '#3a6a8a', glint: '#bfe8ff' });
  for (const [i, p] of k.pts(28, 1.05, .9).entries()) { const s = k.ps(p.y); if (i % 3 === 0) crystal(p.x, p.y, s * (1 + p.r), i % 2 ? '#8ae0ff' : '#c88aff'); else boulder(p.x, p.y + 2, s * .8, W.rock || '#7a6a68'); }
  const bx = k.cx + 60; g.save(); g.translate(bx, k.yT + 6); for (let i = 0; i < 7; i++) V(SP(`M${-30 + i * 9},0 L${-22 + i * 9},0 L${-21 + i * 9},${34 + Math.sin(i) * 2} L${-29 + i * 9},${34 + Math.sin(i) * 2}Z`), i % 2 ? '#8a6040' : '#9a7050', -26 + i * 9, 17, 8, 1.4); L(SP('M-32,4 L34,4 M-32,30 L34,30'), '#5a3a22', 2.4); g.restore();
  const base = OBA; OBA = () => { base(); g.save(); g.clip(k.shape(.93, .8)); for (let i = 0; i < 14; i++) { const x = k.x0 + ((i * 70 + T * 50) % (k.x1 - k.x0)), y = k.yT + 10 + (i * 13) % 40; g.globalAlpha = .45; L(SP(`M${x},${y} l18,1`), '#bfe8ff', 1.4); } g.restore(); }; } };
function crystal(x, y, s, c) { g.save(); g.translate(x, y); g.scale(s, s); F(E(2, 1, 10, 3), 'rgba(10,10,30,.3)'); for (const [a, h, w] of [[-.4, 16, 4], [0, 24, 5], [.35, 18, 4]]) { g.save(); g.rotate(a); const p = PL([-w, 0, -w * .8, -h, 0, -h - 6, w * .8, -h, w, 0]); V(p, c, 0, -h / 2, h / 2, 1.2); F(PL([-w * .4, -2, -w * .3, -h, 0, -h - 4]), 'rgba(255,255,255,.55)'); g.restore(); } g.restore(); if (TIME === 2) addLight(x, y - 12 * s, 26 * s, c.length === 7 ? `rgba(${hex(c)},.5)` : c); }
OBS.corallo = { draw(k, W) {                                                // la barriera di corallo: rami rosa e arancio, ventagli viola, anemoni che ondeggiano, pesciolini
  F(k.shape(1.04, 1, 2), 'rgba(10,40,60,.22)'); V(k.shape(1.0, .8), '#e8d4a0', k.cx, k.cy, 200, 0);
  const ps = k.pts(34, .95).sort((a, b) => a.y - b.y); const anem = [];
  for (const [i, p] of ps.entries()) { const s = k.ps(p.y) * (1.2 + p.r); g.save(); g.translate(p.x, p.y + 2); g.scale(s, s); F(E(2, 1, 12, 3), 'rgba(10,30,50,.3)');
    if (i % 4 === 0) { const c = ['#f47aa0', '#f2902a', '#e84a5a'][i % 3]; const br = (x, y, a, l, d) => { const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; L(SP(`M${x},${y} L${ex},${ey}`), dk(c, .5), d + 2); L(SP(`M${x},${y} L${ex},${ey}`), c, d); if (l > 5) { br(ex, ey, a - .5, l * .7, d * .75); br(ex, ey, a + .45, l * .65, d * .75); } else F(E(ex, ey, d * .6, d * .6), lt(c, .3)); }; br(0, 0, -Math.PI / 2, 12, 4); }
    else if (i % 4 === 1) { const fan = SP('M0,0 Q-14,-10 -12,-24 Q0,-30 12,-24 Q14,-10 0,0Z'); V(fan, '#9a5ac8', 0, -14, 13, 1.4); g.save(); g.clip(fan); for (let a = -1; a <= 1; a += .25) L(SP(`M0,0 L${Math.sin(a) * 30},${-Math.cos(a) * 30}`), '#c88aff', .8); g.restore(); }
    else if (i % 4 === 2) { anem.push(p); V(E(0, -3, 6, 4), '#e8604a', 0, -3, 6, 1); }
    else { V(SP('M-8,0 Q-9,-8 0,-9 Q9,-8 8,0Z'), '#c8b890', 0, -4, 8, 1.2); for (let a = 0; a < 5; a++) L(SP(`M0,-4 l${Math.cos(a * 1.26) * 6},${Math.sin(a * 1.26) * 4}`), '#a89870', .8); }
    g.restore(); }
  OBA = () => { for (const [i, p] of anem.entries()) { const s = k.ps(p.y) * 1.4; g.save(); g.translate(p.x, p.y - 2 * s); g.scale(s, s); for (let j = 0; j < 7; j++) { const a = -Math.PI / 2 + (j - 3) * .3 + Math.sin(T * 2 + i + j) * .15; L(SP(`M0,0 Q${Math.cos(a) * 5},${Math.sin(a) * 5} ${Math.cos(a + Math.sin(T * 3 + j) * .3) * 10},${Math.sin(a) * 10}`), '#f4a0c0', 2); } g.restore(); }
    for (let i = 0; i < 5; i++) { const x = k.x0 + ((i * 190 + T * (30 + i * 6)) % (k.x1 - k.x0)), y = k.yT + 6 + (i * 17) % 40 + Math.sin(T * 2 + i) * 4; g.save(); g.translate(x, y); V(SP('M-6,0 Q0,-5 6,0 Q0,5 -6,0Z'), ['#f2c43a', '#3ac8e8', '#f47a3a'][i % 3], 0, 0, 6, 1); F(PL([-6, 0, -10, -3, -10, 3]), ['#f2c43a', '#3ac8e8', '#f47a3a'][i % 3]); F(E(3, -1, .8, .8), INK); g.restore(); } }; } };
OBS.cubi = { draw(k, W) {                                                   // i cubi dei giocattoli: torri di cubi colorati con le lettere, una palla a spicchi, un trenino
  F(k.shape(1.02, 1, 2), 'rgba(40,20,60,.2)');
  const cube = (x, y, s, c, ch) => { g.save(); g.translate(x, y); g.scale(s, s); const f = SP('M-8,0 L8,0 L8,-16 L-8,-16Z'); V(f, c, 0, -8, 10, 1.4); V(SP('M-8,-16 L-3,-20 L13,-20 L8,-16Z'), lt(c, .25), 2, -18, 8, 1.2); V(SP('M8,0 L13,-4 L13,-20 L8,-16Z'), dk(c, .2), 10, -10, 6, 1.2); L(SP('M-6,-2 L6,-2 L6,-14 L-6,-14Z'), lt(c, .4), 1.2); g.fillStyle = '#ffffff'; g.font = 'bold 10px sans-serif'; g.textAlign = 'center'; g.fillText(ch, 0, -4.4); g.restore(); };
  const ps = k.pts(26, .9).sort((a, b) => a.y - b.y), cols = ['#e83a5a', '#3a8ae8', '#f2c43a', '#3ab86a', '#9a5ac8', '#f2802a'], L3 = 'ABCDEFGHIJKLMNOPRSTUVZ';
  for (const [i, p] of ps.entries()) { const s = k.ps(p.y) * 1.3; if (i % 7 === 3) { g.save(); g.translate(p.x, p.y); g.scale(s * 1.4, s * 1.4); F(E(2, 1, 10, 3), 'rgba(30,20,40,.3)'); const b = E(0, -9, 9, 9); V(b, '#fafaf6', 0, -9, 9, 1.4); g.save(); g.clip(b); for (let j = 0; j < 3; j++) F(SP(`M0,-9 L${Math.cos(j * 2.1) * 12},${-9 + Math.sin(j * 2.1) * 12} L${Math.cos(j * 2.1 + .7) * 12},${-9 + Math.sin(j * 2.1 + .7) * 12}Z`), cols[j]); g.restore(); g.restore(); continue; }
    const n = 1 + (i % 3); for (let j = 0; j < n; j++) cube(p.x + (j % 2) * 2, p.y - j * 16 * s, s, cols[(i + j) % 6], L3[(i * 3 + j) % L3.length]); } } };
OBS.lecca = { draw(k, W) {                                                  // il viale dei lecca-lecca: lecca-lecca giganti a spirale piantati nell'erba, caramelle sparse
  F(k.shape(1.02, 1, 2), 'rgba(60,20,60,.15)');
  const ps = k.pts(16, .9).sort((a, b) => a.y - b.y), cols = [['#f47ab0', '#ffffff'], ['#3ab8e8', '#ffffff'], ['#f2c43a', '#e83a5a'], ['#9ad06a', '#ffffff']];
  for (const [i, p] of ps.entries()) { const s = k.ps(p.y) * (1.3 + p.r * .8), [c1, c2] = cols[i % 4]; g.save(); g.translate(p.x, p.y); g.scale(s, s); F(E(3, 1, 10, 3), 'rgba(40,20,40,.3)'); L(SP('M0,0 L0,-40'), '#d8d0c8', 3.4); L(SP('M0,0 L0,-40'), '#ffffff', 2);
    const cd = E(0, -50, 13, 13); V(cd, c1, 0, -50, 13, 1.6); g.save(); g.clip(cd); g.strokeStyle = c2; g.lineWidth = 3.4; g.beginPath(); for (let a = 0; a < 18; a += .2) { const r = a * .75; g.lineTo(Math.cos(a) * r, -50 + Math.sin(a) * r); } g.stroke(); g.restore(); F(E(-5, -56, 4, 2.4, -.6), 'rgba(255,255,255,.6)'); g.restore(); }
  for (const [i, p] of k.pts(24, 1.04, .8).entries()) { const s = k.ps(p.y); g.save(); g.translate(p.x, p.y); g.scale(s, s); V(E(0, -3, 5, 3.4), cols[i % 4][0], 0, -3, 5, 1); for (const sx of [-1, 1]) F(PL([sx * 5, -3, sx * 9, -6, sx * 9, 0]), cols[i % 4][1] === '#ffffff' ? cols[(i + 1) % 4][0] : cols[i % 4][1]); g.restore(); } } };
OBS.limonata = { draw(k, W) {                                               // il laghetto di limonata: acqua gialla frizzante, fette di limone che galleggiano, cannuccia gigante, cubetti di ghiaccio
  const few = waterBody(k, W, { bank: '#f4e0f0', deep: '#e8b020', mid: '#f8e060', glint: '#ffffff' });
  for (const p of few.slice(0, 6)) { const s = k.ps(p.y); g.save(); g.translate(p.x, p.y); g.scale(s, s); V(E(0, 0, 10, 5), '#f8e040', 0, 0, 10, 1.2); F(E(0, 0, 8, 4), '#fff8b0'); for (let j = 0; j < 6; j++) L(SP(`M0,0 l${Math.cos(j * 1.05) * 8},${Math.sin(j * 1.05) * 4}`), '#f8e040', 1); g.restore(); }
  for (const [i, p] of k.pts(10, .8).entries()) { const s = k.ps(p.y); V(SP(`M${p.x - 5 * s},${p.y} L${p.x + 4 * s},${p.y - 2 * s} L${p.x + 6 * s},${p.y - 9 * s} L${p.x - 3 * s},${p.y - 8 * s}Z`), 'rgba(230,250,255,.8)', p.x, p.y - 4 * s, 5 * s, 1 * s); }
  g.save(); g.translate(k.cx + 120, k.cy); g.rotate(.35); V(SP('M-4,10 L4,10 L4,-70 L-4,-70Z'), '#fafaf6', 0, -30, 8, 1.4); g.save(); g.clip(SP('M-4,10 L4,10 L4,-70 L-4,-70Z')); for (let y = -70; y < 10; y += 10) F(PL([-4, y, 4, y + 5, 4, y + 9, -4, y + 4]), '#e83a5a'); g.restore(); g.restore();
  for (const [i, p] of k.pts(20, 1.05, .9).entries()) { const s = k.ps(p.y); V(E(p.x, p.y, 6 * s, 3 * s), ['#f47ab0', '#3ab8e8', '#f2c43a'][i % 3], p.x, p.y, 6 * s, 1 * s); }
  const base = OBA; OBA = () => { base(); g.save(); g.clip(k.shape(.93, .8)); for (let i = 0; i < 16; i++) { const k2 = (T * .6 + i / 16) % 1, x = k.x0 + 40 + (i * 53) % (k.x1 - k.x0 - 80); g.globalAlpha = 1 - k2; L(E(x, k.bot(x) - 10 - k2 * 30, 2, 2), '#ffffff', 1); } g.restore(); }; } };

// ---------- i mondi: gruppo 2 ----------
WORLDS.miniera = { name: 'Miniera dei Nani', seed: 45, ob: ['pozzo', 'rocce', 'fiume'],
  sky: [['#6a9ad0', '#a8c4e0', '#e0d0c0', '#f0d8b8'], ['#2a1a4a', '#7a3a6a', '#d8704a', '#f0a060'], ['#05040e', '#14102a', '#241a3a', '#3a2a40']],
  gr: ['#a8907a', '#8a7462', '#6a5848', '#4a3a30'], patch: ['rgba(255,220,180,.12)', 'rgba(20,10,10,.2)'], lane: 'rgba(60,40,30,.22)', bank: '#6a5a58', rock: '#8a7a78', grass: '#8a8a5a', wellStone: '#8a8088', fg: ['#2a2220', '#3a2e2a'],
  far(w) { clouds(w, 4, 40, 120, .8);
    const c1 = ridge(230, 140, 90, w, .9); F(c1, atm('#7a6058', .35)); shadeClip(c1, 100, 320, 'rgba(255,230,200,.18)', atm('#5a4448', .4));
    for (let i = 0; i < 7; i++) { const x = rr(30, w - 30), y = rr(190, 250); F(SP(`M${x - 10},${y + 14} L${x - 10},${y} Q${x},${y - 12} ${x + 10},${y} L${x + 10},${y + 14}Z`), atm('#1a1014', .3)); L(SP(`M${x - 12},${y + 14} L${x - 12},${y - 2} L${x + 12},${y - 2} L${x + 12},${y + 14}`), atm('#8a6a4a', .4), 2.4); if (TIME) addLight(x, y + 8, 20, 'rgba(255,200,110,.4)'); }
    for (let i = 0; i < 3; i++) { const x = rr(60, w - 60), y = rr(240, 270); for (let j = 0; j < 4; j++) L(SP(`M${x - 30 + j * 20},${y} L${x - 20 + j * 20},${y + 40} M${x - 20 + j * 20},${y} L${x - 30 + j * 20},${y + 40}`), atm('#6a4a34', .45), 2); L(SP(`M${x - 34},${y} L${x + 54},${y}`), atm('#6a4a34', .45), 3); }
    const c2 = ridge(285, 70, 70, w, .7); F(c2, atm('#6a5048', .2)); shadeClip(c2, 220, 320, 'rgba(255,220,180,.15)', atm('#4a3a38', .3)); },
  hill(w) { const h1 = ridge(305, 34, 120, w, .5); F(h1, atm('#7a6458', .1));
    for (let x = 20; x < w; x += rr(40, 110)) { const y = rr(300, 316), r = rnd(); if (r < .35) crystal(x, y, rr(.8, 1.3), ['#8ae0ff', '#c88aff', '#7af0b0'][Math.floor(rnd() * 3)]); else if (r < .65) { seg(x, y, x, y - 40, 3, '#6a4a2a'); V(SP(`M${x - 4},${y - 40} L${x + 4},${y - 40} L${x + 3},${y - 30} L${x - 3},${y - 30}Z`), '#ffd27a', x, y - 35, 4, 1); addLight(x, y - 35, 34); } else boulder(x, y, rr(.9, 1.5), '#8a7a78'); }
    const h2 = ridge(322, 18, 160, w); F(h2, '#8a7462'); rim(h2, 'rgba(255,220,170,.35)', 4); L(SP(`M0,320 L${w},320 M0,326 L${w},326`), '#5a5058', 2.4); for (let x = 0; x < w; x += 14) L(SP(`M${x},318 L${x + 4},328`), '#6a4a30', 2.6); },
  scatter(x, y, s, k, d, inLane) { if (k < .5) { F(E(x, y, 4 * s, 2 * s), mix('#8a7464', '#5a4a3a', rnd())); F(E(x + 6 * s, y + 1, 2.6 * s, 1.4 * s), '#6a5848'); } else if (k < .7 && !inLane) crystal(x, y, s * .5, ['#8ae0ff', '#c88aff'][Math.floor(rnd() * 2)]); else if (k < .8 && !inLane) { L(SP(`M${x - 8 * s},${y} L${x + 8 * s},${y - 4 * s}`), '#6a4a2a', 2 * s); V(SP(`M${x + 4 * s},${y - 9 * s} Q${x + 10 * s},${y - 6 * s} ${x + 12 * s},${y + 1 * s} Q${x + 8 * s},${y - 3 * s} ${x + 4 * s},${y - 5 * s}Z`), '#9aa0a8', x + 8 * s, y - 4 * s, 4 * s, 1 * s); } else if (!inLane) boulder(x, y, s * .8, '#8a7a78'); },
  lair() { lairRock({ rock: '#5a4848', hi: 'rgba(255,220,180,.25)', rim: 'rgba(255,190,130,.4)', arch: '#7a5a3a', arch2: '#6a4a30', glow: [255, 140, 50],
    deco: () => { for (const x of [18, 134]) { V(SP(`M${x - 8},46 L${x - 8},-60 L${x + 8},-60 L${x + 8},46Z`), '#7a5030', x, -10, 20, 2); } V(SP('M2,-66 L150,-66 L150,-52 L2,-52Z'), '#6a4428', 76, -59, 70, 2); for (const [x, y, c] of [[-120, -40, '#c88aff'], [-90, 10, '#8ae0ff'], [120, -60, '#7af0b0'], [-140, 30, '#8ae0ff']]) crystal(x, y, 1.6, c);
      g.save(); g.translate(-60, 46); V(SP('M-26,0 L-30,-24 L30,-24 L26,0Z'), '#5a5a68', 0, -12, 26, 2); for (const [dx, dy] of [[-16, -28], [-4, -32], [8, -29], [18, -27], [0, -36]]) V(E(dx, dy, 6, 5), '#f2c43a', dx, dy, 6, 1.2); for (const x of [-18, 18]) V(E(x, 2, 6, 6), '#3a3a48', x, 2, 6, 1.4); g.restore(); } }); },
  castle() { const st = '#a8a0a8';                                            // la Sala dei Nani: porta scolpita nella montagna, torri quadrate col tetto piatto, rune che brillano, il martello d'oro
    F(E(0, 30, 220, 30), 'rgba(16,10,40,.4)');
    const mt = SP('M-200,44 L-170,-120 L-110,-220 L-40,-260 L30,-250 L100,-200 L170,-110 L210,44Z'); V(mt, '#6a5a5a', 0, -100, 200, 3); g.save(); g.clip(mt); F(PL([-110, -220, -40, -260, 30, -250, 0, -200, -80, -190]), 'rgba(255,230,200,.25)'); L(SP('M-140,-60 L-90,-120 L-60,-60 M60,-160 L100,-100 L80,-40'), 'rgba(30,20,30,.3)', 2.4); g.restore(); rim(mt, 'rgba(255,220,170,.4)', 5);
    for (const x of [-120, 140]) { const tw = SP(`M${x - 30},44 L${x - 30},-120 L${x + 30},-120 L${x + 30},44Z`); V(tw, st, x, -40, 50, 3); g.save(); g.clip(tw); g.strokeStyle = 'rgba(40,30,40,.35)'; g.lineWidth = 1.4; for (let y = -116; y < 44; y += 14) for (let xx = x - 30 + ((y / 14) % 2 ? 0 : 10); xx < x + 30; xx += 20) g.strokeRect(xx, y, 20, 14); g.restore();
      for (let i = 0; i < 4; i++) V(SP(`M${x - 34 + i * 18},-120 L${x - 34 + i * 18},-136 L${x - 22 + i * 18},-136 L${x - 22 + i * 18},-120Z`), lt(st, .1), x, -128, 8, 2); const wy = -80; F(SP(`M${x - 8},${wy + 20} L${x - 8},${wy} L${x + 8},${wy} L${x + 8},${wy + 20}Z`), '#ffd27a', '#ffb040'); addLight(CX + x, BASE + wy + 10, 40); addFlag(CX + x, BASE - 160, '#c8302a'); seg(x, -136, x, -160, 2.4, '#5a4a3a'); }
    const door = SP('M-60,44 L-60,-60 L-40,-110 L40,-110 L60,-60 L60,44Z'); V(door, '#8a8088', 0, -30, 70, 3); g.save(); g.clip(door); for (let i = 0; i < 7; i++) L(SP(`M${-60 + i * 20},-110 L${-60 + i * 20},44`), 'rgba(30,20,30,.2)', 1.4); g.restore();
    const gate = SP('M-36,44 L-36,-50 L-24,-80 L24,-80 L36,-50 L36,44Z'); F(gate, '#4a3a2a'); g.save(); g.clip(gate); for (let x = -30; x < 36; x += 10) L(SP(`M${x},-80 L${x},44`), '#2a2018', 2); for (const y of [-30, 10]) F(SP(`M-36,${y} L36,${y} L36,${y + 5} L-36,${y + 5}Z`), '#8a8a98'); g.restore(); L(gate, '#2a2020', 3);
    for (const [x, y] of [[-48, -70], [48, -70], [-50, -20], [50, -20], [0, -96]]) { const c = TIME === 2 ? '#8af0ff' : '#5ac8e8'; L(SP(`M${x - 4},${y - 5} L${x + 4},${y + 5} M${x + 4},${y - 5} L${x},${y} M${x - 4},${y + 5} L${x - 4},${y - 5}`), c, 2); if (TIME === 2) addLight(CX + x, BASE + y, 16, 'rgba(120,230,255,.5)'); }
    g.save(); g.translate(0, -132); V(SP('M-3,0 L3,0 L3,-30 L-3,-30Z'), '#8a5a2a', 0, -15, 6, 1.4); V(SP('M-16,-28 L16,-28 L14,-44 L-14,-44Z'), '#f2c43a', 0, -36, 14, 1.8); g.restore();
    for (const x of [-80, 80]) { seg(x, 30, x, -26, 5, '#5a3a24'); V(SP(`M${x - 8},-26 L${x + 8},-26 L${x + 5},-14 L${x - 5},-14Z`), '#4a4458', x, -20, 9, 2); addFlame(CX + x, BASE - 28, 1, 0); } } };
WORLDS.mare = { name: 'Regno sotto il mare', seed: 57, ob: ['corallo', 'laguna', 'rocce'], noSun: 1, sand: '#e8d4a0',
  sky: [['#0a4a7a', '#1a8ab8', '#3ac0d8', '#8ae8e8'], ['#1a1a5a', '#3a3a8a', '#4a7ab0', '#8ab0c8'], ['#020818', '#041a3a', '#0a2a50', '#14406a']],
  gr: ['#e8d8a8', '#d8c48a', '#b8a06a', '#8a7448'], patch: ['rgba(255,255,220,.2)', 'rgba(20,60,90,.18)'], lane: 'rgba(120,200,220,.16)', rock: '#7a8a98', grass: '#3a9a6a', fg: ['#0a4a4a', '#0e5a5a'], night: 'rgba(4,20,60,.5)',
  pfx(t) { for (let i = 0; i < 30; i++) { const x = ((i * 89.1 + Math.sin(t + i) * 10 - cam * (1 + (i % 3) * .1)) % (VW + 40) + VW + 40) % (VW + 40) - 20, y = H - ((i * 47 + t * (20 + i % 5 * 8)) % (H + 20)); g.strokeStyle = 'rgba(220,250,255,.6)'; g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, 1.6 + (i % 4), 0, 7); g.stroke(); } },
  skyFx(w) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const x = rr(0, w), wd = rr(20, 60); const gr = g.createLinearGradient(0, 0, 0, HOR); gr.addColorStop(0, TIME === 2 ? 'rgba(120,160,255,.12)' : 'rgba(220,255,255,.22)'); gr.addColorStop(1, 'rgba(220,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + wd, 0); g.lineTo(x + wd * 2.5 + 60, HOR); g.lineTo(x + 60, HOR); g.fill(); } g.restore();
    for (let x = -20; x < w; x += 40) F(E(x, 6 + Math.sin(x) * 3, 26, 6), 'rgba(255,255,255,.12)'); },
  far(w) { for (let i = 0; i < 6; i++) { const x = rr(0, w), y = rr(170, 260), s = rr(.8, 1.6); const ar = SP(`M${x - 50 * s},${y + 60} L${x - 40 * s},${y - 30 * s} Q${x},${y - 70 * s} ${x + 40 * s},${y - 30 * s} L${x + 50 * s},${y + 60} L${x + 26 * s},${y + 60} L${x + 22 * s},${y - 14 * s} Q${x},${y - 40 * s} ${x - 22 * s},${y - 14 * s} L${x - 26 * s},${y + 60}Z`); F(ar, atm('#2a5a7a', .5)); }
    const m1 = ridge(262, 70, 120, w); F(m1, atm('#2a6a8a', .4)); for (let x = 0; x < w; x += rr(14, 40)) { const hh = rr(40, 120), sw = rr(-10, 10); L(SP(`M${x},280 Q${x + sw},${280 - hh * .5} ${x - sw},${280 - hh}`), atm('#1a5a4a', .45), rr(3, 6)); } },
  hill(w) { const h1 = ridge(302, 34, 150, w); F(h1, atm('#3a8a8a', .15));
    for (let x = 10; x < w; x += rr(30, 80)) { const y = rr(298, 316), r = rnd(), c = ['#f47aa0', '#f2902a', '#9a5ac8', '#e84a5a'][Math.floor(rnd() * 4)];
      if (r < .45) { const br = (x0, y0, a, l, d) => { const ex = x0 + Math.cos(a) * l, ey = y0 + Math.sin(a) * l; L(SP(`M${x0},${y0} L${ex},${ey}`), atm(c, .15), d); if (l > 6) { br(ex, ey, a - .5, l * .7, d * .75); br(ex, ey, a + .45, l * .65, d * .75); } }; br(x, y, -Math.PI / 2, 16, 5); }
      else if (r < .75) { for (let j = 0; j < 4; j++) { const hh = rr(30, 70); L(SP(`M${x + j * 4},${y} Q${x + j * 4 + 8},${y - hh * .5} ${x + j * 4 - 4},${y - hh}`), atm('#2a9a5a', .1), 3.4); } } else boulder(x, y, rr(.8, 1.3), atm('#6a7a8a', .1)); }
    const h2 = ridge(320, 18, 200, w); F(h2, '#d8c48a'); rim(h2, 'rgba(255,255,220,.35)', 4); },
  scatter(x, y, s, k, d, inLane) { if (k < .4) { F(E(x, y, 6 * s, 1.6 * s), 'rgba(160,130,80,.3)'); } else if (k < .6 && !inLane) { g.save(); g.translate(x, y); g.scale(s, s); V(SP('M0,-8 L2,-2 L8,-2 L3,1 L5,7 L0,3 L-5,7 L-3,1 L-8,-2 L-2,-2Z'), ['#f2802a', '#e84a5a', '#f2c43a'][Math.floor(rnd() * 3)], 0, 0, 7, 1); g.restore(); }
    else if (k < .8 && !inLane) { g.save(); g.translate(x, y); g.scale(s, s); V(SP('M-7,0 Q-8,-8 0,-9 Q8,-8 7,0Z'), '#f4e0d0', 0, -4, 7, 1); for (let a = -1; a <= 1; a += .5) L(SP(`M0,0 L${Math.sin(a) * 7},${-8 + Math.abs(a) * 2}`), '#c8a898', .8); g.restore(); }
    else if (!inLane) { for (let j = 0; j < 3; j++) L(SP(`M${x + j * 3 * s},${y} Q${x + j * 3 * s + 4 * s},${y - 8 * s} ${x + j * 3 * s - 2 * s},${y - 16 * s}`), '#3a9a6a', 2 * s); } },
  lair() { lairRock({ rock: '#3a5a6a', hi: 'rgba(200,255,255,.25)', rim: 'rgba(150,255,230,.5)', arch: '#5a7a7a', arch2: '#4a6a6a', glow: [90, 255, 170], teeth: '#e8f4f0', fl: 2, skull: '#e8f4e8',
    deco: () => { for (const [x, y, s] of [[-140, -40, 1.2], [-100, 20, 1], [120, -80, .9], [-60, -150, .8]]) { g.save(); g.translate(x, y); g.scale(s, s); for (let i = 0; i < 8; i++) V(E(Math.cos(i) * 8, Math.sin(i * 1.3) * 6, 3, 3), '#d8d0c0', Math.cos(i) * 8, Math.sin(i * 1.3) * 6, 3, .8); g.restore(); }
      for (let i = 0; i < 4; i++) { const a = Math.PI + .3 + i * .8, x = 76 + Math.cos(a) * 90, y = -30 + Math.sin(a) * 90; L(SP(`M${x},${y} Q${x + Math.cos(a) * 30},${y + Math.sin(a) * 10} ${x + Math.cos(a) * 20},${y + 40}`), '#7a3a6a', 8); L(SP(`M${x},${y} Q${x + Math.cos(a) * 30},${y + Math.sin(a) * 10} ${x + Math.cos(a) * 20},${y + 40}`), '#a85a8a', 5); } } }); },
  castle() { castleStd({ st: '#f4d8d8', roof: '#3ac8c8', roof2: '#2aa8b8', spire: 'dome', gate: '#2a6a7a', shield: '#3ac8c8', cap: '#ffffff', flag: '#f47aa0', flag2: '#f2c43a',
    wallDeco: () => { for (let i = 0; i < 12; i++) V(E(-80 + i * 17, -66, 3.4, 3.4), '#fafaf6', -80 + i * 17, -66, 3.4, .8); },
    deco: () => { for (const [x, s] of [[-160, 1.1], [180, 1], [-60, .8]]) { g.save(); g.translate(x, 44); g.scale(s, s); for (let j = 0; j < 4; j++) { const hh = 40 + j * 8; L(SP(`M${j * 6 - 9},0 Q${j * 6 - 1},${-hh * .5} ${j * 6 - 13},${-hh}`), '#2a9a5a', 4); } g.restore(); } } }); } };
WORLDS.balocchi = { name: 'Paese dei Balocchi', seed: 69, ob: ['cubi', 'lecca', 'limonata'],
  sky: [['#7ac0f8', '#b8d8ff', '#ffd8f0', '#fff0f8'], ['#4a2a8a', '#c84aa8', '#ff8a8a', '#ffd0a0'], ['#0a0624', '#2a1050', '#4a2070', '#6a3080']],
  gr: ['#c8ec8a', '#9ad06a', '#6ab04a', '#4a8a3a'], patch: ['rgba(255,200,240,.2)', 'rgba(90,40,120,.12)'], lane: 'rgba(255,170,210,.22)', rock: '#c8a8d8', grass: '#5ab04a', fg: ['#5a2a6a', '#7a3a8a'],
  pfx(t) { for (let i = 0; i < 26; i++) { const x = ((i * 97.3 + Math.sin(t * .8 + i) * 14 - cam * 1.1) % (VW + 40) + VW + 40) % (VW + 40) - 20, y = ((i * 61 + t * (30 + i % 4 * 10)) % (H + 20)) - 10; g.save(); g.translate(x, y); g.rotate(t * 3 + i); g.fillStyle = ['#ff5a8a', '#4ab8e8', '#f2c43a', '#5ad06a', '#b06aff'][i % 5]; g.fillRect(-2.4, -1.4, 4.8, 2.8); g.restore(); } },
  far(w) { clouds(w, 8, 50, 190); const m1 = ridge(268, 60, 160, w); F(m1, atm('#c890d8', .4));
    const fx = w * .3, fy = 210; L(E(fx, fy, 60, 60), atm('#8a5ab0', .4), 4); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; L(SP(`M${fx},${fy} L${fx + Math.cos(a) * 60},${fy + Math.sin(a) * 60}`), atm('#8a5ab0', .4), 1.6); F(E(fx + Math.cos(a) * 60, fy + Math.sin(a) * 60 + 6, 6, 5), atm(['#ff5a8a', '#4ab8e8', '#f2c43a'][i % 3], .4)); } L(SP(`M${fx - 30},${fy + 80} L${fx},${fy} L${fx + 30},${fy + 80}`), atm('#8a5ab0', .4), 3);
    for (const [x, hh, c] of [[w * .62, 50, '#ff5a8a'], [w * .7, 38, '#4ab8e8'], [w * .55, 30, '#f2c43a']]) { F(SP(`M${x - 34},275 L${x - 34},${275 - hh * .5} L${x},${275 - hh} L${x + 34},${275 - hh * .5} L${x + 34},275Z`), atm(c, .45)); g.save(); g.clip(SP(`M${x - 34},275 L${x - 34},${275 - hh * .5} L${x},${275 - hh} L${x + 34},${275 - hh * .5} L${x + 34},275Z`)); for (let j = -34; j < 34; j += 12) F(PL([x + j, 275, x + j + 6, 275, x + 3, 275 - hh]), atm('#ffffff', .45)); g.restore(); }
    let rc = `M0,250`; for (let x = 0; x <= w; x += 20) rc += ` L${x},${250 - Math.abs(Math.sin(x * .012)) * 60}`; L(SP(rc), atm('#e04a8a', .45), 3); for (let x = 0; x < w; x += 24) L(SP(`M${x},${250 - Math.abs(Math.sin(x * .012)) * 60} L${x},270`), atm('#e04a8a', .5), 1.4); },
  hill(w) { const h1 = ridge(302, 36, 150, w); F(h1, atm('#a8d870', .15));
    for (let x = 10; x < w; x += rr(34, 80)) { const y = rr(298, 316), r = rnd(), c = ['#ff5a8a', '#4ab8e8', '#f2c43a', '#b06aff'][Math.floor(rnd() * 4)];
      if (r < .4) { L(SP(`M${x},${y} L${x},${y - 30}`), '#ffffff', 3); V(E(x, y - 38, 10, 10), c, x, y - 38, 10, 1.4); } else if (r < .7) { seg(x, y, x, y - 14, 3, '#8a5a3a'); V(E(x, y - 24, 12, 12), mix('#5ab04a', c, .2), x, y - 24, 12, 1.4); V(E(x, y - 24, 6, 6), lt('#5ab04a', .2), x, y - 24, 6, 1); }
      else { g.save(); g.translate(x, y); L(SP('M0,0 L0,-34 Q0,-42 8,-42 Q14,-42 14,-36'), '#ffffff', 5); g.save(); g.clip(SP('M-4,2 L-4,-34 Q-4,-46 8,-46 Q18,-46 18,-36 L10,-36 Q10,-38 8,-38 Q4,-38 4,-34 L4,2Z')); for (let yy = 0; yy > -50; yy -= 8) L(SP(`M-6,${yy} L20,${yy - 10}`), '#e83a5a', 3); g.restore(); g.restore(); } }
    const h2 = ridge(320, 20, 200, w); F(h2, '#9ad06a'); rim(h2, 'rgba(255,255,220,.45)', 4); },
  scatter(x, y, s, k, d, inLane) { if (k < .6) grassTuft(x, y, s, mix('#9ad06a', '#4a8a3a', d * .7)); else if (k < .85 && !inLane) { g.save(); g.translate(x, y); g.scale(s, s); V(E(0, -3, 4, 3), ['#ff5a8a', '#4ab8e8', '#f2c43a', '#b06aff'][Math.floor(rnd() * 4)], 0, -3, 4, 1); for (const sx of [-1, 1]) F(PL([sx * 4, -3, sx * 7, -5.4, sx * 7, -.6]), '#ffffff'); g.restore(); } else if (!inLane) flower(x, y, s, ['#ff5a8a', '#f2c43a', '#ffffff'][Math.floor(rnd() * 3)]); },
  lair() { const tent = '#4a2a6a', st2 = '#8a2a4a';                            // il tendone del Pifferaio: tendone da circo a strisce scure, bocca d'ingresso a denti, insegna con il teschio, pupazzi a molla
    F(E(10, 22, 190, 30), 'rgba(16,10,40,.42)');
    const tp = SP('M-170,46 L-160,-60 Q-120,-130 -6,-200 Q110,-130 150,-60 L160,46Z'); V(tp, tent, -6, -60, 180, 3); g.save(); g.clip(tp); for (let i = -8; i <= 8; i += 2) F(PL([-6, -200, -6 + i * 22, 46, -6 + (i + 1) * 22, 46]), st2); g.restore(); L(SP('M-160,-60 Q-6,-30 150,-60'), '#f2c43a', 3);
    for (let i = 0; i < 9; i++) { const x = -160 + i * 39; V(SP(`M${x},-60 Q${x + 19},-42 ${x + 39},-60 L${x + 39},-54 Q${x + 19},-36 ${x},-54Z`), i % 2 ? tent : st2, x + 19, -52, 18, 1.4); }
    seg(-6, -200, -6, -240, 3, '#5a3a24'); addFlag(LX - 6, BASE - 240, '#2a1a3a');
    const cave = SP('M22,46 L24,-26 Q50,-80 76,-80 Q102,-80 128,-26 L130,46Z'); F(cave, '#120818'); g.save(); g.clip(cave); const cg = g.createRadialGradient(76, 50, 4, 76, 30, 96); cg.addColorStop(0, 'rgba(255,90,170,.9)'); cg.addColorStop(1, 'rgba(60,10,60,0)'); g.fillStyle = cg; g.fillRect(0, -100, 150, 150); for (const [x, l] of [[36, 20], [56, 28], [76, 22], [96, 30], [116, 18]]) V(PL([x - 7, -86, x, -86 + l + 34, x + 7, -86]), '#f4e0f0', x, -60, 20, 2); g.restore(); L(cave, '#f2c43a', 3); addLight(LX + 76, BASE + 10, 120, 'rgba(255,90,170,.45)');
    g.save(); g.translate(76, -110); V(SP('M-26,-14 L26,-14 L22,10 L-22,10Z'), '#f2c43a', 0, -2, 26, 2); V(SP('M-11,-6 Q-11,-18 0,-18 Q11,-18 11,-6 Q11,0 6,2 L6,7 L-6,7 L-6,2 Q-11,0 -11,-6Z'), '#f2ead6', 0, -6, 12); F(E(-4, -7, 3, 3.4), INK); F(E(4, -7, 3, 3.4), INK); g.restore();
    for (const [x, s] of [[-130, 1], [170, .9]]) { g.save(); g.translate(x, 46); g.scale(s, s); V(SP('M-16,0 L-16,-30 L16,-30 L16,0Z'), '#8a2a4a', 0, -15, 16, 2); for (let i = 0; i < 5; i++) L(SP(`M0,-30 l${(i % 2 ? 6 : -6)},-6`), '#c8c8d0', 2); V(E(0, -58, 9, 9), '#f2ead6', 0, -58, 9, 1.4); F(E(-3, -59, 1.6, 2), INK); F(E(3, -59, 1.6, 2), INK); L(SP('M-4,-54 Q0,-51 4,-54'), INK, 1.2); V(PL([-8, -64, 0, -76, 8, -64]), '#e83a5a', 0, -68, 6, 1.2); g.restore(); }
    for (const x of [-150, 150]) { seg(x, 30, x, -26, 5, '#5a3a24'); V(SP(`M${x - 8},-26 L${x + 8},-26 L${x + 5},-14 L${x - 5},-14Z`), '#4a4458', x, -20, 9, 2); addFlame(LX + x, BASE - 28, 1, 2); } },
  castle() {                                                                   // il castello di cubi: torri fatte di cubi colorati, tetti a cono a righe, bandierine, finestre a stella
    F(E(0, 30, 210, 30), 'rgba(16,10,40,.4)'); const cols = ['#e83a5a', '#3a8ae8', '#f2c43a', '#3ab86a', '#9a5ac8', '#f2802a'];
    const blk = (x, y, w, h, c) => { const p = SP(`M${x},${y} L${x + w},${y} L${x + w},${y - h} L${x},${y - h}Z`); V(p, c, x + w / 2, y - h / 2, Math.max(w, h) / 2, 2); L(SP(`M${x + 4},${y - 4} L${x + w - 4},${y - 4} L${x + w - 4},${y - h + 4} L${x + 4},${y - h + 4}Z`), lt(c, .35), 1.4); };
    const twr = (x, n, w, rc, flagC) => { for (let i = 0; i < n; i++) blk(x - w / 2, 44 - i * w, w, w, cols[(i + Math.abs(x)) % 6]); const top = 44 - n * w; const cone = SP(`M${x - w / 2 - 6},${top} L${x},${top - w * 1.4} L${x + w / 2 + 6},${top}Z`); V(cone, rc, x, top - w * .6, w / 2, 2); g.save(); g.clip(cone); for (let j = 0; j < 6; j++) F(PL([x, top - w * 1.4, x - w / 2 - 6 + j * (w + 12) / 3, top, x - w / 2 - 6 + (j + .5) * (w + 12) / 3, top]), '#ffffff'); g.restore(); seg(x, top - w * 1.4, x, top - w * 1.4 - 20, 2, '#5a4a3a'); addFlag(CX + x, BASE + top - w * 1.4 - 20, flagC); const wy = 44 - Math.floor(n / 2) * w - w / 2; F(SP(`M${x},${wy - 8} L${x + 2.4},${wy - 2.4} L${x + 8},${wy - 2.4} L${x + 3.4},${wy + 1.4} L${x + 5},${wy + 7} L${x},${wy + 3.4} L${x - 5},${wy + 7} L${x - 3.4},${wy + 1.4} L${x - 8},${wy - 2.4} L${x - 2.4},${wy - 2.4}Z`), '#ffd27a', '#ffb040'); addLight(CX + x, BASE + wy, 30); };
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) blk(-100 + i * 24, 44 - j * 24, 24, 24, cols[(i + j * 2) % 6]); for (let i = 0; i < 9; i += 2) blk(-100 + i * 24, 44 - 72, 24, 14, cols[(i + 3) % 6]);
    const gate = SP('M-18,44 L-18,0 Q0,-26 18,0 L18,44Z'); F(gate, '#6a4428'); L(gate, '#3a2414', 3); for (let x = -12; x < 18; x += 8) L(SP(`M${x},-20 L${x},44`), '#4a2e1a', 1.4);
    twr(-120, 6, 30, '#e83a5a', '#f2c43a'); twr(130, 5, 32, '#3a8ae8', '#ff5a8a'); twr(30, 8, 34, '#9a5ac8', '#5ad06a');
    for (const [x, y, s] of [[-160, 44, 1], [180, 46, 1.1]]) for (const [dx, r] of [[-12, 12], [10, 13], [0, 16]]) V(E(x + dx * s, y - r * s * .7, r * s, r * s * .8), '#5ab04a', x + dx * s, y - r * s * .7, r * s, 2); } };

// ---------- ostacoli: gruppo 3 ----------
function hedge(x, y, s, c) { for (const [dx, dy, r] of [[-8, -6, 8], [8, -6, 8], [0, -12, 9]]) V(E(x + dx * s, y + dy * s, r * s, r * s * .9), c, x + dx * s, y + dy * s, r * s, 1.4 * s); }
OBS.fontana = { draw(k, W) {                                                // la fontana: vasca di marmo a più piani, getti d'acqua che ricadono, siepi tonde e lampioni intorno
  F(k.shape(1.02, 1, 2), 'rgba(30,30,50,.2)'); const pv = k.shape(.98, .7); F(pv, W.pave || '#c8c0d8'); g.save(); g.clip(pv); g.strokeStyle = 'rgba(60,50,90,.25)'; g.lineWidth = 1; for (let x = k.x0; x < k.x1; x += 22) for (let y = k.yT; y < k.bot(k.cx); y += 11) g.strokeRect(x + ((y / 11) % 2) * 11, y, 22, 11); g.restore();
  for (const [i, p] of k.pts(20, .98, .6).entries()) { const s = k.ps(p.y); hedge(p.x, p.y + 2, s * (1 + p.r * .4), W.hedge || '#3a8a4a'); }
  const m = W.marble || '#f4f0f8', x = k.cx, y = k.cy + 14; g.save(); g.translate(x, y); g.scale(1.3, 1.3);
  F(E(2, 4, 52, 9), 'rgba(20,20,40,.3)'); V(E(0, 0, 48, 10), m, 0, 0, 48, 1.8); F(E(0, -2, 42, 7), '#5aa8e0'); F(E(-10, -4, 20, 2.4), 'rgba(255,255,255,.6)'); V(SP('M-6,-2 L6,-2 L4,-30 L-4,-30Z'), m, 0, -16, 6, 1.4); V(E(0, -30, 20, 5), m, 0, -30, 20, 1.6); F(E(0, -31, 16, 3), '#6ab8e8'); V(SP('M-3,-32 L3,-32 L2,-48 L-2,-48Z'), m, 0, -40, 3, 1.2); V(E(0, -50, 6, 4), W.gold || '#f2c43a', 0, -50, 6, 1);
  g.restore(); addLight(x, y - 40, 60, 'rgba(160,220,255,.35)');
  OBA = () => { g.save(); g.translate(x, y); g.scale(1.3, 1.3); g.strokeStyle = 'rgba(200,240,255,.85)'; g.lineWidth = 1.6; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, ph = (T * 1.2 + i / 8) % 1; g.beginPath(); g.moveTo(0, -52); g.quadraticCurveTo(Math.cos(a) * 12, -66, Math.cos(a) * 18, -32 + ph * 2); g.stroke(); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + T, r = 20 + (T * 30 + i * 5) % 22; F(E(Math.cos(a) * r, -30 + Math.sin(a) * 4 + 26 * (r - 20) / 22, 1.2, 1.2), 'rgba(220,250,255,.8)'); } g.restore(); }; } };
function rosebush(x, y, s, c) { g.save(); g.translate(x, y); g.scale(s, s); F(E(2, 1, 14, 3), 'rgba(20,30,20,.3)'); for (const [dx, dy, r] of [[-8, -8, 9], [8, -8, 9], [0, -15, 10]]) V(E(dx, dy, r, r * .9), '#2a6a3a', dx, dy, r, 1.4); for (const [dx, dy] of [[-9, -10], [6, -16], [9, -6], [-2, -20], [-4, -6]]) { V(E(dx, dy, 3.4, 3), c, dx, dy, 3.4, .9); L(SP(`M${dx - 1.4},${dy} Q${dx},${dy - 2} ${dx + 1.4},${dy}`), dk(c, .35), .8); } for (const [dx, dy, a] of [[-14, -4, -2.4], [14, -6, -.6]]) L(SP(`M${dx},${dy} l${Math.cos(a) * 3},${Math.sin(a) * 3}`), '#1a3a1a', 1.2); g.restore(); }
OBS.rose = { draw(k, W) {                                                   // il roseto: cespugli di rose rosse e rosa, un arco di rose, petali per terra
  F(k.shape(1.02, 1, 2), 'rgba(20,40,20,.2)');
  const ps = k.pts(28, .95).sort((a, b) => a.y - b.y); for (const [i, p] of ps.entries()) rosebush(p.x, p.y + 2, k.ps(p.y) * (1.2 + p.r * .6), ['#e02a4a', '#f47aa0', '#ffffff', '#c81a3a'][i % 4]);
  g.save(); g.translate(k.cx - 40, k.cy + 6); g.scale(1.2, 1.2); for (const s of [-1, 1]) L(SP(`M${s * 26},10 L${s * 26},-34`), '#5a3a20', 3); L(SP('M-26,-34 Q0,-62 26,-34'), '#5a3a20', 3); for (let a = 0; a <= 1; a += .1) { const x = -26 + 52 * a, y = -34 - Math.sin(a * Math.PI) * 28; V(E(x, y, 5, 4), '#2a6a3a', x, y, 5, 1); if ((a * 10 | 0) % 2) V(E(x, y - 1, 2.6, 2.4), '#e02a4a', x, y, 2.6, .8); } g.restore();
  for (const [i, p] of k.pts(30, 1.06, .9).entries()) F(E(p.x, p.y, 1.6, 1), i % 2 ? '#e02a4a' : '#f47aa0'); } };
OBS.orto = { draw(k, W) {                                                   // l'orto della strega: aiuole di cavoli e raperonzoli, steccato storto, spaventapasseri, annaffiatoio
  const soil = k.shape(1, .6); F(k.shape(1.04, .6, 2), 'rgba(40,20,10,.25)'); F(soil, '#7a5038'); g.save(); g.clip(soil); for (let y = k.yT; y < k.bot(k.cx) + 10; y += 11) L(SP(`M${k.x0},${y} Q${k.cx},${y + 6} ${k.x1},${y}`), '#5a3824', 3); g.restore();
  const ps = k.pts(40, .88).sort((a, b) => a.y - b.y); for (const [i, p] of ps.entries()) { const s = k.ps(p.y) * (1 + p.r * .4); g.save(); g.translate(p.x, p.y); g.scale(s, s);
    if (i % 3 === 0) { for (const [dx, r] of [[-4, 5], [4, 5], [0, 6]]) V(E(dx, -5, r, r * .8), '#7ab85a', dx, -5, r, 1); L(SP('M-3,-6 Q0,-8 3,-6'), '#4a8a3a', .8); }
    else if (i % 3 === 1) { for (const a of [-.6, -.2, .2, .6]) V(SP(`M0,0 Q${Math.sin(a) * 6},-6 ${Math.sin(a) * 10},${-12 - Math.cos(a) * 2} Q${Math.sin(a) * 3},-6 0,0Z`), '#5aa040', Math.sin(a) * 5, -6, 5, .8); }
    else { L(SP('M0,0 L0,-12'), '#4a8a3a', 1.4); for (let j = 0; j < 3; j++) F(E(0, -12 + j * 3, 2.4 - j * .4, 1.4), '#c84a9a'); } g.restore(); }
  for (let x = k.x0 + 10; x < k.x1; x += 26) { const y = k.yT + 2 + Math.sin(x) * 2; V(SP(`M${x - 2},${y + 6} L${x - 2},${y - 12} L${x},${y - 15} L${x + 2},${y - 12} L${x + 2},${y + 6}Z`), '#8a6a4a', x, y - 4, 4, 1); } L(SP(`M${k.x0},${k.yT - 4} L${k.x1},${k.yT - 4} M${k.x0},${k.yT + 2} L${k.x1},${k.yT + 2}`), '#7a5a3a', 2);
  g.save(); g.translate(k.cx + 170, k.cy + 14); V(SP('M-10,0 L10,0 L8,-10 L-8,-10Z'), '#8a8a9a', 0, -5, 10, 1.4); L(SP('M10,-6 L20,-12'), '#8a8a9a', 3); L(SP('M-8,-10 Q0,-18 8,-10'), '#8a8a9a', 1.6); g.restore(); } };
OBS.caramello = { draw(k, W) {                                              // il lago di caramello: crema dorata densa che fa le bolle, sponde di biscotto, bastoncini di zucchero
  const few = waterBody(k, W, { bank: '#c8905a', deep: '#a8601a', mid: '#e8a040', glint: '#fff0c0' });
  for (let x = k.x0 + 6; x < k.x1; x += 18) { const y = k.yT - 2 + Math.sin(x * .3) * 2; V(E(x, y, 9, 4), '#d8a060', x, y, 9, 1); for (let j = 0; j < 3; j++) F(E(x - 4 + j * 4, y - 1, .9, .9), '#8a5a2a'); }
  for (const [i, p] of k.pts(12, 1.05, .9).entries()) { const s = k.ps(p.y); g.save(); g.translate(p.x, p.y); g.scale(s, s); L(SP('M0,0 L0,-22 Q0,-28 5,-28 Q9,-28 9,-24'), '#ffffff', 4); g.save(); g.clip(SP('M-3,2 L-3,-22 Q-3,-31 5,-31 Q12,-31 12,-24 L6,-24 Q6,-25 5,-25 Q3,-25 3,-22 L3,2Z')); for (let y = 0; y > -34; y -= 6) L(SP(`M-4,${y} L13,${y - 8}`), '#e83a5a', 2.4); g.restore(); g.restore(); }
  const base = OBA; OBA = () => { base(); g.save(); g.clip(k.shape(.93, .8)); for (let i = 0; i < 10; i++) { const ph = (T * .5 + i / 10) % 1, x = k.x0 + 50 + (i * 79) % (k.x1 - k.x0 - 100), y = k.cy - 10 + (i * 23) % 30; g.globalAlpha = ph < .8 ? 1 : (1 - ph) * 5; V(E(x, y, 2 + ph * 5, 1.4 + ph * 3), '#f4c060', x, y, 4, .8); } g.restore(); }; } };
OBS.dolci = { draw(k, W) {                                                  // il mucchio di dolci: cupcake con la ciliegina, ciambelle glassate, caramelle, biscotti
  F(k.shape(1.02, 1, 2), 'rgba(60,30,20,.2)');
  const ps = k.pts(30, .92).sort((a, b) => a.y - b.y); for (const [i, p] of ps.entries()) { const s = k.ps(p.y) * (1.3 + p.r * .6); g.save(); g.translate(p.x, p.y); g.scale(s, s); F(E(2, 1, 11, 3), 'rgba(40,20,20,.3)');
    if (i % 4 === 0) { V(SP('M-8,0 L-10,-12 L10,-12 L8,0Z'), '#e8a0c0', 0, -6, 9, 1.2); for (let x = -8; x < 9; x += 3) L(SP(`M${x},-12 L${x * .8},0`), '#c87aa0', .8); V(SP('M-12,-12 Q-12,-22 0,-24 Q12,-22 12,-12 Q0,-9 -12,-12Z'), '#fafaf0', 0, -17, 12, 1.2); V(E(0, -25, 3, 3), '#e02a3a', 0, -25, 3, .8); L(SP('M0,-28 q2,-3 4,-3'), '#3a6a2a', .8); }
    else if (i % 4 === 1) { const d = E(0, -6, 11, 6); V(d, '#d8985a', 0, -6, 11, 1.2); F(SP('M-10,-8 Q-8,-13 0,-13 Q8,-13 10,-8 Q6,-6 4,-8 Q0,-5 -4,-8 Q-8,-6 -10,-8Z'), ['#f47ab0', '#7a4a2a', '#fafaf0'][i % 3]); F(E(0, -7, 3.4, 1.6), '#6a3a1a'); for (const [x, y, c] of [[-6, -10, '#3ab8e8'], [5, -11, '#f2c43a'], [-1, -12, '#5ad06a']]) F(PL([x, y, x + 2, y - .6, x + 2.4, y + .4, x + .4, y + 1]), c); }
    else if (i % 4 === 2) { V(E(0, -4, 9, 4), '#e8b870', 0, -4, 9, 1.2); for (const [x, y] of [[-4, -5], [2, -3], [4, -6], [-1, -6]]) F(E(x, y, 1, 1), '#5a2a1a'); }
    else { V(E(0, -4, 5, 3.6), ['#e83a5a', '#3ab8e8', '#f2c43a', '#9a5ac8'][i % 4], 0, -4, 5, 1); for (const sx of [-1, 1]) F(PL([sx * 5, -4, sx * 9, -7, sx * 9, -1]), '#fafaf0'); }
    g.restore(); } } };
OBS.torrone = { draw(k, W) {                                                // il muro di torrone: blocchi bianchi con le mandorle e le nocciole, cialda sopra, briciole
  F(k.shape(1.02, 1, 2), 'rgba(60,40,20,.22)');
  const ps = k.pts(22, .9).sort((a, b) => a.y - b.y); for (const [i, p] of ps.entries()) { const s = k.ps(p.y) * (1.3 + p.r * .5); g.save(); g.translate(p.x, p.y + 3); g.scale(s, s); g.rotate((p.r - .5) * .2); F(E(2, 1, 16, 4), 'rgba(40,20,10,.3)');
    V(SP('M-14,0 L14,0 L14,-16 L-14,-16Z'), '#f4ecd8', 0, -8, 14, 1.4); V(SP('M-14,-16 L-9,-20 L19,-20 L14,-16Z'), '#e8c890', 2, -18, 12, 1); V(SP('M14,0 L19,-4 L19,-20 L14,-16Z'), '#e0d4bc', 16, -10, 6, 1);
    for (const [x, y, r] of [[-8, -6, 2.4], [0, -11, 2], [7, -5, 2.6], [-2, -4, 1.6], [9, -12, 1.8]]) V(E(x, y, r * 1.2, r), r > 2 ? '#c8905a' : '#9a6a3a', x, y, r, .6); g.restore(); }
  for (const [i, p] of k.pts(30, 1.05, .85).entries()) F(E(p.x, p.y, 1.6, 1.2), i % 2 ? '#f4ecd8' : '#c8905a'); } };

// ---------- i mondi: gruppo 3 ----------
WORLDS.ballo = { name: 'Ballo di Cenerentola', seed: 81, ob: ['fontana', 'zucche', 'rose'], pave: '#d8d0e8', hedge: '#2a7a4a', marble: '#f8f4ff', gold: '#f2c43a',
  sky: [['#6a90e8', '#a8c0f4', '#e8d8f8', '#fff0f8'], ['#2a1a6a', '#7a3a9a', '#e86a9a', '#ffc0a0'], ['#04041a', '#120e40', '#241a60', '#3a2a7a']],
  gr: ['#a8c890', '#7aa86a', '#5a8a5a', '#3a6a4a'], patch: ['rgba(255,240,255,.16)', 'rgba(40,30,90,.15)'], lane: 'rgba(230,220,250,.3)', rock: '#c8c0d8', grass: '#4a9a5a', fg: ['#1e3a3a', '#2a4a4a'],
  far(w) { clouds(w, 6, 50, 170); const m1 = ridge(268, 50, 170, w); F(m1, atm('#7a6aa8', .45));
    const px = w * .55; for (const [dx, hh, wd] of [[-120, 60, 50], [-60, 90, 40], [0, 120, 60], [60, 90, 40], [120, 60, 50]]) { F(SP(`M${px + dx - wd / 2},280 L${px + dx - wd / 2},${280 - hh} L${px + dx},${280 - hh - wd * .9} L${px + dx + wd / 2},${280 - hh} L${px + dx + wd / 2},280Z`), atm('#e8e0f8', .4)); for (let j = 0; j < 3; j++) F(E(px + dx, 280 - hh * .3 - j * 16, 3, 5), TIME === 0 ? atm('#8a9ac8', .4) : '#ffe090'); }
    const cx2 = px, cy2 = 280 - 120 - 20; F(E(cx2, cy2, 12, 12), atm('#fafaf0', .3)); L(SP(`M${cx2},${cy2} L${cx2},${cy2 - 9} M${cx2},${cy2} L${cx2 + 6},${cy2 + 2}`), atm('#3a2a5a', .3), 2);
    if (TIME) for (let i = 0; i < 4; i++) { const x = rr(40, w - 40), y = rr(60, 150), c = ['#ff8ad8', '#8ad0ff', '#ffe08a', '#b08aff'][i]; for (let j = 0; j < 12; j++) { const a = j * Math.PI / 6; L(SP(`M${x + Math.cos(a) * 6},${y + Math.sin(a) * 6} L${x + Math.cos(a) * 20},${y + Math.sin(a) * 20}`), c, 1.6); } } },
  hill(w) { const h1 = ridge(304, 28, 160, w); F(h1, atm('#6a9a6a', .15)); for (let x = 10; x < w; x += rr(30, 70)) { const y = rr(300, 314); if (rnd() < .5) { seg(x, y, x, y - 12, 3, '#6a4a2a'); V(E(x, y - 24, 9, 14), '#3a7a4a', x, y - 24, 9, 1.4); } else { seg(x, y, x, y - 34, 2, '#3a3a4a'); V(SP(`M${x - 5},${y - 34} L${x + 5},${y - 34} L${x + 4},${y - 44} L${x - 4},${y - 44}Z`), '#ffe8a0', x, y - 39, 5, 1); } }
    const h2 = ridge(320, 14, 200, w); F(h2, '#7aa86a'); rim(h2, 'rgba(255,240,255,.4)', 4); },
  scatter(x, y, s, k, d, inLane) { if (k < .55) grassTuft(x, y, s, mix('#8ab87a', '#3a6a4a', d * .7)); else if (k < .8 && !inLane) flower(x, y, s, ['#f47aa0', '#ffffff', '#b08aff'][Math.floor(rnd() * 3)]); else if (!inLane) { F(SP(`M${x - 6 * s},${y} L${x + 6 * s},${y} L${x + 8 * s},${y - 3 * s} L${x - 4 * s},${y - 3 * s}Z`), 'rgba(220,210,240,.7)'); } },
  lair() { lairRock({ rock: '#4a3a5a', hi: 'rgba(230,210,255,.22)', rim: 'rgba(200,160,255,.45)', arch: '#6a5a7a', arch2: '#5a4a6a', glow: [190, 110, 255], fl: 2, top: capTop('rgba(60,110,70,.8)'), deco: () => { for (let i = 0; i < 5; i++) { const a = Math.PI + .4 + i * .55, x = 76 + Math.cos(a) * 80, y = -30 + Math.sin(a) * 80; L(SP(`M${x},${y} q${Math.cos(a) * 20},-10 ${Math.cos(a) * 10},30`), '#2a5a3a', 3); F(E(x + Math.cos(a) * 10, y + 14, 4, 3), '#3a7a4a'); } } }); },
  castle() { castleStd({ st: '#f4f0ff', roof: '#7aa0ff', roof2: '#5a80e8', spire: 1, gate: '#8a6a4a', shield: '#7aa0ff', cap: '#f2c43a', flag: '#f47aa0', flag2: '#f2c43a',
    deco: () => { g.save(); g.translate(34, -170); V(E(0, 0, 18, 18), '#fafaf0', 0, 0, 18, 2); L(E(0, 0, 18, 18), '#f2c43a', 2.4); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; L(SP(`M${Math.cos(a) * 14},${Math.sin(a) * 14} L${Math.cos(a) * 16},${Math.sin(a) * 16}`), INK, 1.2); } L(SP('M0,0 L0,-13 M0,0 L-1,-12'), INK, 2); g.restore(); addLight(CX + 34, BASE - 170, 40, 'rgba(255,240,180,.4)');
      for (let i = 0; i < 6; i++) V(SP(`M${-30 + i * 12},44 L${-30 + i * 12},${38 - i * 4} L${-18 + i * 12},${38 - i * 4} L${-18 + i * 12},44Z`), '#fafaf6', -24 + i * 12, 40, 6, 1); } }); } };
WORLDS.torre = { name: 'Torre delle Trecce Maledette', seed: 93, ob: ['rose', 'orto', 'lago'],
  sky: [['#6aa8e0', '#a8d0e8', '#d8eed0', '#eef8e0'], ['#2a2a5a', '#6a4a8a', '#d8807a', '#f8d0a0'], ['#040a14', '#0e1e30', '#1a3040', '#2a4450']], night: 'rgba(10,30,40,.5)',
  gr: ['#a8c870', '#7aa850', '#4f8a40', '#2a5a2a'], patch: ['rgba(255,250,200,.14)', 'rgba(20,40,20,.18)'], lane: 'rgba(180,150,110,.22)', bank: '#8a8a5a', rock: '#8a8a78', grass: '#4a8a3a', fg: ['#1a2e1a', '#22381e'],
  far(w) { clouds(w, 6, 50, 180); const m1 = ridge(262, 80, 140, w); F(m1, atm('#4a6a5a', .4));
    const tx = w * .7; F(SP(`M${tx - 12},270 L${tx - 10},150 L${tx + 10},150 L${tx + 12},270Z`), atm('#7a6a6a', .45)); F(PL([tx - 16, 150, tx, 118, tx + 16, 150]), atm('#6a3a7a', .45)); F(E(tx, 160, 3, 5), TIME === 0 ? atm('#3a2a3a', .4) : '#ffd27a'); L(SP(`M${tx + 2},162 Q${tx + 8},210 ${tx + 4},268`), atm('#f2c84a', .4), 2.4);
    const m2 = ridge(290, 40, 100, w); F(m2, atm('#3a5a4a', .25)); for (let x = 0; x < w; x += rr(16, 34)) { const y = rr(280, 296); F(E(x, y - 12, rr(10, 18), rr(14, 22)), atm('#2a4a3a', .25)); } },
  hill(w) { const h1 = ridge(304, 32, 150, w); F(h1, atm('#4a7a4a', .12));
    for (let x = 10; x < w; x += rr(30, 70)) { const y = rr(298, 316); if (rnd() < .5) { tree(x, y, rr(.7, 1), mix('#2a5a3a', '#3a6a3a', rnd()), '#4a3a2a'); } else { for (let j = 0; j < 4; j++) { const a = -Math.PI / 2 + (j - 1.5) * .5; L(SP(`M${x},${y} Q${x + Math.cos(a) * 10},${y + Math.sin(a) * 16} ${x + Math.cos(a) * 18},${y + Math.sin(a) * 26}`), '#3a2a2a', 2.4); for (let t = .3; t < 1; t += .25) L(SP(`M${x + Math.cos(a) * 18 * t},${y + Math.sin(a) * 26 * t} l3,-2`), '#3a2a2a', 1.2); } F(E(x + 6, y - 20, 3, 3), '#c81a4a'); F(E(x - 8, y - 16, 2.6, 2.6), '#e02a5a'); } }
    const h2 = ridge(320, 18, 200, w); F(h2, '#7aa850'); rim(h2, 'rgba(255,250,200,.35)', 4); },
  scatter(x, y, s, k, d, inLane) { if (k < .6) grassTuft(x, y, s, mix('#8ab860', '#2a5a2a', d * .7)); else if (k < .8 && !inLane) flower(x, y, s, ['#c84a9a', '#ffffff', '#e02a5a'][Math.floor(rnd() * 3)]); else if (!inLane) { for (const a of [-.4, .4]) L(SP(`M${x},${y} q${a * 10 * s},${-8 * s} ${a * 18 * s},${-4 * s}`), '#3a2a2a', 1.6 * s); } },
  lair() { lairRock({ rock: '#4a5a4a', hi: 'rgba(230,255,200,.2)', rim: 'rgba(220,255,180,.35)', arch: '#5a6a4a', arch2: '#4a5a3a', glow: [190, 110, 255], fl: 2,
    top: () => { for (let i = 0; i < 14; i++) { const x = -150 + i * 22, y = -150 + Math.abs(i - 6) * 14; L(SP(`M${x},${y} Q${x + 10},${y - 20} ${x + 24},${y - 6}`), '#2a3a2a', 3); F(E(x + 12, y - 12, 3, 3), '#9a3aaa'); } },
    deco: () => { for (let i = 0; i < 5; i++) { const a = Math.PI + .4 + i * .55, x = 76 + Math.cos(a) * 80, y = -30 + Math.sin(a) * 80; L(SP(`M${x},${y} q${Math.cos(a) * 20},${-10} ${Math.cos(a) * 10},${30}`), '#2a3a2a', 3); for (let t = 0; t < 1; t += .3) L(SP(`M${x + Math.cos(a) * 14 * t},${y + 6 * t} l3,-3`), '#2a3a2a', 1.4); } } }); },
  castle() {                                                                   // la torre di Raperonzolo: torre altissima di pietra col tetto viola, la finestrella in cima e la treccia d'oro che scende fino a terra
    F(E(0, 30, 180, 28), 'rgba(16,10,40,.4)'); const st = '#c8b8a0';
    const wall = SP('M-120,34 L-120,-40 L130,-40 L130,34Z'); L(wall, dk(st, .7), 5); F(wall, stone(-120, 0, 250, 0, st)); for (let i = 0; i < 9; i++) { const mx = -120 + i * 28.6, p = SP(`M${mx},-39 L${mx},-54 L${mx + 16},-54 L${mx + 16},-39Z`); L(p, dk(st, .7), 5); F(p, mix(lt(st, .4), dk(st, .3), i / 8)); }
    for (let i = 0; i < 6; i++) { const x = -120 + i * 50; L(SP(`M${x},-30 Q${x + 25},-10 ${x + 50},-30`), '#2a5a2a', 3); F(E(x + 25, -18, 3, 3), '#e02a5a'); }
    tower(20, 34, 70, 300, st, '#7a4ac8', 1);
    g.save(); g.translate(20, -200); const wn = SP('M-12,20 L-12,0 Q0,-14 12,0 L12,20Z'); F(wn, '#ffd27a', '#ffb040'); L(wn, '#4a3a3a', 3); g.restore(); addLight(CX + 20, BASE - 190, 50);
    { const bw = 0; let p = 'M24,-180'; for (let y = -180; y < 30; y += 10) p += ` L${24 + Math.sin(y * .09) * 4},${y + 10}`; L(SP(p), dk('#f6cc48', .3), 9); L(SP(p), '#f6cc48', 6); for (let y = -170; y < 30; y += 10) L(SP(`M${20 + Math.sin(y * .09) * 4},${y} l8,4`), dk('#f6cc48', .3), 1.2); for (let y = -150; y < 20; y += 40) F(E(24 + Math.sin(y * .09) * 4, y, 2.4, 2.4), '#f4a0c8'); }
    addFlag(CX + 20, BASE + 34 - 300 - 22 - 70 * 1.8 - 24, '#f6cc48');
    for (const x of [-80, 100]) { const w2 = SP(`M${x - 8},-6 L${x - 8},-24 Q${x},-34 ${x + 8},-24 L${x + 8},-6Z`); L(w2, dk(st, .7), 5); F(w2, '#ffd27a', '#ffb040'); addLight(CX + x, BASE - 16, 30); }
    const gate = SP('M-50,34 L-50,-6 Q-34,-26 -18,-6 L-18,34Z'); F(gate, '#6a4428'); L(gate, dk(st, .75), 3);
    for (const [x, y, s] of [[-150, 44, 1], [160, 46, 1.1]]) for (const [dx, r] of [[-12, 12], [10, 13], [0, 16]]) V(E(x + dx * s, y - r * s * .7, r * s, r * s * .8), '#3a7a3e', x + dx * s, y - r * s * .7, r * s, 2); } };
WORLDS.marzapane = { name: 'Il Forno della Strega', seed: 105, ob: ['caramello', 'dolci', 'torrone'],
  sky: [['#8ac8f0', '#c8e0f4', '#ffe8d0', '#fff4e0'], ['#4a2a6a', '#b04a7a', '#f88a6a', '#ffd8a0'], ['#0a0618', '#201238', '#3a2048', '#523050']],
  gr: ['#f4cca8', '#e4a878', '#c07e56', '#8a5636'], patch: ['rgba(255,160,210,.26)', 'rgba(255,255,255,.2)'], lane: 'rgba(255,230,200,.25)', bank: '#c8905a', rock: '#d8a878', grass: '#8ad06a', fg: ['#a84a7a', '#c85a8a'],
  pfx(t) { for (let i = 0; i < 30; i++) { const x = ((i * 97.3 + Math.sin(t * .8 + i) * 14 - cam * 1.1) % (VW + 40) + VW + 40) % (VW + 40) - 20, y = ((i * 61 + t * (16 + i % 4 * 6)) % (H + 20)) - 10; g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(x, y, .9 + (i % 3) * .5, 0, 7); g.fill(); } },
  far(w) { clouds(w, 7, 50, 180); const m1 = ridge(262, 70, 150, w); F(m1, atm('#c88a6a', .4)); g.save(); g.clip(m1); for (let x = -20; x < w; x += 30) F(SP(`M${x},200 Q${x + 15},${230 + Math.sin(x) * 10} ${x + 30},200 L${x + 30},180 L${x},180Z`), atm('#fafaf0', .4)); g.restore();
    const m2 = ridge(290, 40, 120, w); F(m2, atm('#b87a5a', .25)); g.save(); g.clip(m2); F(SP(`M-20,250 ${Array.from({ length: 60 }, (_, i) => `L${i * 30},${258 + Math.sin(i * 1.7) * 6}`).join(' ')} L${w},240 L-20,240Z`), atm('#f4a0c8', .3)); g.restore(); },
  hill(w) { const h1 = ridge(304, 30, 150, w); F(h1, atm('#d8a070', .12));
    for (let x = 10; x < w; x += rr(30, 70)) { const y = rr(298, 316), r = rnd(), c = ['#f47ab0', '#3ab8e8', '#f2c43a', '#5ad06a'][Math.floor(rnd() * 4)];
      if (r < .4) { V(SP(`M${x - 10},${y} Q${x - 11},${y - 16} ${x},${y - 18} Q${x + 11},${y - 16} ${x + 10},${y}Z`), c, x, y - 9, 10, 1.4); F(E(x - 3, y - 13, 3, 2), 'rgba(255,255,255,.6)'); for (let j = 0; j < 5; j++) F(E(x - 6 + j * 3, y - 6 - (j % 2) * 4, .9, .9), '#ffffff'); }
      else if (r < .7) { L(SP(`M${x},${y} L${x},${y - 30} Q${x},${y - 38} ${x + 7},${y - 38} Q${x + 12},${y - 38} ${x + 12},${y - 32}`), '#ffffff', 4.4); g.save(); g.clip(SP(`M${x - 3},${y + 2} L${x - 3},${y - 30} Q${x - 3},${y - 42} ${x + 7},${y - 42} Q${x + 16},${y - 42} ${x + 16},${y - 32} L${x + 8},${y - 32} Q${x + 8},${y - 34} ${x + 7},${y - 34} Q${x + 3},${y - 34} ${x + 3},${y - 30} L${x + 3},${y + 2}Z`)); for (let yy = y; yy > y - 46; yy -= 7) L(SP(`M${x - 4},${yy} L${x + 17},${yy - 10}`), '#e83a5a', 2.6); g.restore(); }
      else { V(SP(`M${x - 12},${y} L${x - 12},${y - 14} L${x + 12},${y - 14} L${x + 12},${y}Z`), '#c8905a', x, y - 7, 12, 1.4); L(SP(`M${x - 12},${y - 14} Q${x - 6},${y - 10} ${x},${y - 14} Q${x + 6},${y - 10} ${x + 12},${y - 14}`), '#fafaf0', 2); } }
    const h2 = ridge(320, 16, 200, w); F(h2, '#d8a870'); rim(h2, 'rgba(255,250,230,.45)', 4); for (let x = 0; x < w; x += 18) { seg(x, 324, x, 310, 3, '#c88a50'); F(E(x, 310, 3, 2), '#fafaf0'); } L(SP(`M0,314 L${w},314`), '#c88a50', 3); },
  scatter(x, y, s, k, d, inLane) { if (k < .5) { const c = ['#f47ab0', '#3ab8e8', '#f2c43a', '#5ad06a', '#fafaf0'][Math.floor(rnd() * 5)]; F(PL([x, y, x + 3 * s, y - 1 * s, x + 3.4 * s, y, x + .4 * s, y + 1 * s]), c); } else if (k < .75 && !inLane) { V(E(x, y - 2 * s, 5 * s, 3 * s), '#e8b870', x, y - 2 * s, 5 * s, 1 * s); F(E(x - 1 * s, y - 2.4 * s, .9 * s, .9 * s), '#5a2a1a'); } else if (!inLane) { V(SP(`M${x - 6 * s},${y} Q${x - 6 * s},${y - 8 * s} ${x},${y - 9 * s} Q${x + 6 * s},${y - 8 * s} ${x + 6 * s},${y}Z`), ['#f47ab0', '#5ad06a', '#f2c43a'][Math.floor(rnd() * 3)], x, y - 4 * s, 6 * s, 1 * s); } },
  lair() { const br = '#8a4a3a';                                               // il forno della strega: forno di mattoni enorme a cupola, bocca col fuoco, camino che fuma, pala e cappello da strega sopra
    F(E(10, 22, 190, 30), 'rgba(16,10,40,.42)');
    const ov = SP('M-160,46 L-160,-60 Q-150,-190 0,-200 Q150,-190 160,-60 L160,46Z'); V(ov, br, 0, -70, 180, 3); g.save(); g.clip(ov); g.strokeStyle = 'rgba(40,10,10,.35)'; g.lineWidth = 1.6; for (let y = -200; y < 46; y += 12) for (let x = -170 + ((y / 12) % 2 ? 0 : 12); x < 170; x += 24) g.strokeRect(x, y, 24, 12); F(SP('M-160,-90 Q-150,-190 0,-200 Q150,-190 160,-90 Q140,-80 120,-96 Q100,-70 70,-92 Q40,-66 0,-90 Q-40,-66 -70,-92 Q-100,-70 -120,-96 Q-140,-80 -160,-90Z'), '#fafaf0'); g.restore();
    V(SP('M80,-170 L80,-240 L110,-240 L110,-160Z'), '#7a3a2a', 95, -200, 20, 2.4); addLight(LX + 95, BASE - 250, 30, 'rgba(160,160,180,.2)');
    const mo = SP('M-20,46 L-20,-30 Q0,-80 40,-80 Q80,-80 100,-30 L100,46Z'); F(mo, '#120818'); g.save(); g.clip(mo); const cg = g.createRadialGradient(40, 46, 4, 40, 10, 100); cg.addColorStop(0, 'rgba(255,190,60,1)'); cg.addColorStop(.4, 'rgba(255,100,30,.7)'); cg.addColorStop(1, 'rgba(60,10,20,0)'); g.fillStyle = cg; g.fillRect(-30, -90, 140, 140);
    for (const [x, l] of [[-6, 20], [16, 30], [40, 24], [64, 32], [86, 20]]) V(PL([x - 8, -84, x, -84 + l + 30, x + 8, -84]), '#fafaf0', x, -60, 20, 2); g.restore(); L(mo, '#4a1a10', 4); addLight(LX + 40, BASE + 10, 130, 'rgba(255,150,60,.5)');
    g.save(); g.translate(0, -196); V(SP('M-40,8 L40,8 Q20,0 10,-10 L0,-60 Q-6,-30 -14,-10 Q-24,0 -40,8Z'), '#2a1a3a', 0, -20, 30, 2.4); F(SP('M-16,0 L16,0 L14,-6 L-14,-6Z'), '#9a3aaa'); g.restore();
    g.save(); g.translate(-90, 40); g.rotate(-.5); L(SP('M0,0 L0,-80'), '#7a5030', 4); V(SP('M-12,-80 L12,-80 L10,-104 L-10,-104Z'), '#8a6040', 0, -92, 12, 1.6); g.restore();
    for (const x of [-170, 170]) { seg(x, 30, x, -26, 5, '#5a3a24'); V(SP(`M${x - 8},-26 L${x + 8},-26 L${x + 5},-14 L${x - 5},-14Z`), '#4a4458', x, -20, 9, 2); addFlame(LX + x, BASE - 28, 1, 0); } },
  castle() { castleStd({ st: '#c8905a', roof: '#f47ab0', roof2: '#e85a9a', gate: '#7a4a2a', shield: '#3ab8e8', cap: '#fafaf0', flag: '#5ad06a', flag2: '#f47ab0',
    wallDeco: () => { L(SP('M-90,-70 Q-75,-60 -60,-70 Q-45,-60 -30,-70 Q-15,-60 0,-70 Q15,-60 30,-70 Q45,-60 60,-70 Q75,-60 90,-70 Q100,-60 114,-70'), '#fafaf0', 4); for (let i = 0; i < 10; i++) { const x = -80 + i * 20, y = -40 + (i % 3) * 18; V(E(x, y, 4, 4), ['#f47ab0', '#3ab8e8', '#f2c43a', '#5ad06a'][i % 4], x, y, 4, 1); } },
    deco: () => { for (const [i, [x, s]] of [[-150, 1.1], [180, 1], [-60, .8], [90, .9]].entries()) { g.save(); g.translate(x, 44); g.scale(s, s); V(SP('M-10,0 Q-11,-16 0,-18 Q11,-16 10,0Z'), ['#f47ab0', '#5ad06a', '#f2c43a', '#3ab8e8'][i], 0, -9, 10, 1.4); F(E(-3, -13, 3, 2), 'rgba(255,255,255,.6)'); g.restore(); } } }); } };

// ---------- ostacoli: gruppo 4 ----------
function coinPile(x, y, s) { g.save(); g.translate(x, y); g.scale(s, s); F(E(2, 1, 12, 3), 'rgba(60,40,10,.3)'); V(SP('M-12,0 Q-10,-10 0,-12 Q10,-10 12,0Z'), '#e8b830', 0, -5, 12, 1.2); for (const [dx, dy] of [[-6, -4], [2, -8], [6, -3], [-1, -3], [-4, -8]]) { V(E(dx, dy, 3, 2), '#ffd84a', dx, dy, 3, .6); L(E(dx, dy, 1.6, 1), '#c8901a', .6); } g.restore(); }
OBS.fontanaoro = { draw(k, W) {                                             // la fontana d'oro di Re Mida: vasca d'oro, getti d'acqua dorata, monete ovunque, forzieri aperti pieni di gemme
  OBS.fontana.draw(k, Object.assign({}, W, { marble: '#f2c43a', pave: '#e8d8a0', hedge: '#c8a030', gold: '#fff4c0' }));
  const base = OBA; for (const [i, p] of k.pts(18, .98, .5).entries()) coinPile(p.x, p.y + 2, k.ps(p.y) * (1 + p.r * .6));
  for (const [dx, dy] of [[-200, 10], [190, 6]]) { const x = k.cx + dx, y = k.cy + dy; g.save(); g.translate(x, y); g.scale(1.2, 1.2); F(E(2, 2, 18, 4), 'rgba(40,20,10,.35)'); V(SP('M-16,0 L16,0 L16,-14 L-16,-14Z'), '#8a5a2a', 0, -7, 16, 1.6); V(SP('M-16,-14 L16,-14 L14,-26 L-14,-26Z'), '#9a6a3a', 0, -20, 14, 1.4); for (const xx of [-10, 10]) L(SP(`M${xx},0 L${xx},-14`), '#e8b830', 2.4); for (const [gx, gy, c] of [[-8, -16, '#e02a4a'], [0, -18, '#2a8ad8'], [8, -16, '#3ab86a'], [-3, -14, '#ffd84a'], [5, -13, '#ffd84a']]) V(E(gx, gy, 2.6, 2.2), c, gx, gy, 2.6, .6); g.restore(); }
  OBA = () => { base(); if (TIME !== 2 && Math.sin(T * 3) > .6) for (let i = 0; i < 3; i++) { const p = [k.cx - 120 + i * 120, k.cy + 10]; F(SP(`M${p[0]},${p[1] - 5} l1,4 l4,1 l-4,1 l-1,4 l-1,-4 l-4,-1 l4,-1Z`), '#fffbe0', '#ffe080'); } }; } };
OBS.statue = { draw(k, W) {                                                 // il giardino delle statue: cavalieri e dame tramutati in statue (d'oro nel regno di Re Mida, di marmo o di vetro altrove), su piedistalli, tra le siepi
  F(k.shape(1.02, 1, 2), 'rgba(30,30,40,.2)'); const mat = W.statue || '#e8e4f0';
  for (const [i, p] of k.pts(16, .98, .65).entries()) hedge(p.x, p.y + 2, k.ps(p.y) * 1.1, W.hedge || '#3a8a4a');
  const ps = k.pts(6, .7).sort((a, b) => a.y - b.y); for (const [i, p] of ps.entries()) { const s = k.ps(p.y) * 1.6; g.save(); g.translate(p.x, p.y + 4); g.scale(s, s); F(E(2, 1, 12, 3), 'rgba(20,20,30,.35)');
    V(SP('M-9,0 L9,0 L8,-8 L-8,-8Z'), dk(mat, .1), 0, -4, 9, 1.4); V(SP('M-10,-8 L10,-8 L10,-11 L-10,-11Z'), mat, 0, -10, 10, 1.2);
    if (i % 2) { taper(-2, -11, -2, -24, 2.4, 2.2, mat); taper(2, -11, 2, -24, 2.4, 2.2, mat); V(SP('M-5,-24 L5,-24 L5,-38 L-5,-38Z'), mat, 0, -31, 6, 1.2); V(E(0, -42, 4, 4.4), mat, 0, -42, 4, 1); V(SP('M-4,-44 Q0,-50 4,-44Z'), mat, 0, -46, 4, .9); L(SP('M6,-36 L10,-52'), dk(mat, .2), 1.8); }
    else { V(SP('M-7,-11 Q-6,-26 0,-28 Q6,-26 7,-11Z'), mat, 0, -19, 8, 1.2); V(SP('M-3,-28 L3,-28 L3,-36 L-3,-36Z'), mat, 0, -32, 4, 1); V(E(0, -40, 4, 4.4), mat, 0, -40, 4, 1); V(PL([-3, -44, 0, -49, 3, -44]), mat, 0, -46, 3, .8); L(SP('M3,-32 Q10,-30 10,-24'), dk(mat, .15), 1.6); }
    g.restore(); } } };
OBS.falo = { draw(k, W) {                                                   // il falò dell'accampamento: cerchio di pietre, tronchi, fiamme che ballano, tamburi e tronchi per sedersi
  F(k.shape(1.02, 1, 2), 'rgba(40,20,10,.22)'); const dirt = k.shape(.9, .6); F(dirt, W.dirt || '#a8885a');
  for (const [i, p] of k.pts(22, 1.0, .85).entries()) { const s = k.ps(p.y); i % 3 ? grassTuft(p.x, p.y, s, W.grass || '#4f9a40') : boulder(p.x, p.y + 2, s * .6, W.rock || '#9a94a8'); }
  const x = k.cx, y = k.cy + 12; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; boulder(x + Math.cos(a) * 30, y + Math.sin(a) * 8, .6, '#8a8490'); }
  for (const [dx, a] of [[-6, .5], [6, -.5], [0, 0]]) { g.save(); g.translate(x + dx, y); g.rotate(a); V(SP('M-18,-3 L18,-3 L18,3 L-18,3Z'), '#6a4428', 0, 0, 18, 1.4); V(E(18, 0, 3, 3), '#a8784a', 18, 0, 3, .8); g.restore(); }
  for (const [dx, dy, s] of [[-110, 4, 1], [100, -2, 1.1]]) { g.save(); g.translate(x + dx, y + dy); g.scale(s, s); V(SP('M-26,0 L26,0 L26,-10 L-26,-10Z'), '#7a5030', 0, -5, 26, 1.4); V(E(26, -5, 4, 5), '#a8784a', 26, -5, 4, .8); g.restore(); }
  for (const [dx, s] of [[-60, 1], [64, .9]]) { g.save(); g.translate(x + dx, y + 18); g.scale(s, s); V(SP('M-8,0 L8,0 L10,-20 L-10,-20Z'), '#c8603a', 0, -10, 10, 1.4); V(E(0, -20, 10, 3), '#f4e0c0', 0, -20, 10, 1); L(SP('M-8,-4 L8,-16 M8,-4 L-8,-16'), '#f4e0c0', 1); g.restore(); }
  addLight(x, y - 16, 120, 'rgba(255,160,70,.55)');
  OBA = () => { flame(x, y - 2, T, 1.6); for (let i = 0; i < 4; i++) { const ph = (T * .6 + i / 4) % 1; g.save(); g.globalAlpha = (1 - ph) * .35; F(E(x + Math.sin(T + i) * 8, y - 40 - ph * 60, 6 + ph * 14, 5 + ph * 10), '#8a8a9a'); g.restore(); } for (let i = 0; i < 5; i++) { const ph = (T * 1.3 + i / 5) % 1; F(E(x + Math.sin(i * 3 + T * 2) * 14, y - 20 - ph * 50, 1.4, 1.4), `rgba(255,${200 - ph * 120},60,${1 - ph})`); } }; } };
OBS.lacrime = { draw(k, W) {                                                // il mare di lacrime: acqua azzurra salata, gocce enormi che ci cadono, la bottiglietta "Bevimi" che galleggia, il topo che nuota
  const few = waterBody(k, W, { bank: '#c8b4d8', deep: '#3a5ab8', mid: '#7aa8e8', glint: '#ffffff' });
  for (const [i, p] of k.pts(20, 1.05, .9).entries()) { const s = k.ps(p.y); g.save(); g.translate(p.x, p.y); g.scale(s * 1.2, s * 1.2); V(SP('M0,-14 Q6,-4 6,0 Q6,5 0,5 Q-6,5 -6,0 Q-6,-4 0,-14Z'), '#a8d0ff', 0, -3, 6, 1.1); F(E(-2, -1, 1.4, 2), 'rgba(255,255,255,.7)'); g.restore(); }
  const bx = k.cx + 80, by = k.cy + 4, mx = k.cx - 90, my = k.cy + 8, base = OBA;
  OBA = () => { base(); const b = Math.sin(T * 1.6) * 2; g.save(); g.translate(bx, by + b); g.rotate(Math.sin(T) * .15 + .3); V(SP('M-5,4 L5,4 L5,-8 L3,-12 L3,-16 L-3,-16 L-3,-12 L-5,-8Z'), 'rgba(200,240,255,.85)', 0, -4, 6, 1.2); F(SP('M-4,3 L4,3 L4,-6 L-4,-6Z'), 'rgba(160,100,220,.6)'); V(SP('M-3.4,-16 L3.4,-16 L3,-19 L-3,-19Z'), '#a8784a', 0, -17, 3, .7); V(SP('M-4,-4 L4,-4 L4,0 L-4,0Z'), '#fafaf0', 0, -2, 4, .6); g.restore();
    const m2 = Math.sin(T * 3) * 1.4, dx = Math.sin(T * .5) * 30; g.save(); g.translate(mx + dx, my + m2); g.scale(Math.cos(T * .5) > 0 ? 1 : -1, 1); F(E(0, 2, 10, 2), 'rgba(255,255,255,.5)'); V(E(0, -2, 6, 4), '#9a94a8', 0, -2, 6, 1); V(E(6, -4, 3.4, 3), '#9a94a8', 6, -4, 3, .8); V(E(4, -7, 1.8, 1.8), '#c8a8b0', 4, -7, 2, .6); F(E(7.4, -4.4, .7, .7), INK); g.restore();
    for (let i = 0; i < 3; i++) { const ph = (T * .7 + i / 3) % 1, x = k.x0 + 120 + i * 230; g.save(); g.globalAlpha = 1 - ph; L(E(x, k.cy, 4 + ph * 20, 1.4 + ph * 5), '#ffffff', 1.4); g.restore(); } }; } };
OBS.fungo = { draw(k, W) {                                                  // il fungo del Brucaliffo: un fungo gigantesco azzurro e viola in mezzo, funghetti colorati intorno, fumo a anelli
  F(k.shape(1.02, 1, 2), 'rgba(40,20,60,.2)');
  const ps = k.pts(24, .95, .4).sort((a, b) => a.y - b.y); for (const [i, p] of ps.entries()) { const s = k.ps(p.y) * (1 + p.r * .6), c = ['#e85a8a', '#f2c43a', '#5ad0a0', '#b06aff'][i % 4]; g.save(); g.translate(p.x, p.y + 2); g.scale(s, s); V(SP('M-3,0 Q-4,-8 -2,-11 L2,-11 Q4,-8 3,0Z'), '#f4ead4', 0, -6, 4, 1); V(SP('M-10,-10 Q-9,-20 0,-21 Q9,-20 10,-10 Q0,-7 -10,-10Z'), c, 0, -15, 10, 1.2); F(E(-3, -16, 2, 1.4), 'rgba(255,255,255,.6)'); g.restore(); }
  const x = k.cx, y = k.cy + 16; g.save(); g.translate(x, y); g.scale(1.6, 1.6); F(E(3, 2, 36, 7), 'rgba(30,20,50,.35)'); V(SP('M-8,0 Q-10,-24 -5,-36 L5,-36 Q10,-24 8,0Z'), '#f4ead4', 0, -18, 10, 1.6); F(E(0, -20, 5, 8), 'rgba(200,180,160,.4)');
  const cap = SP('M-38,-34 Q-36,-64 0,-66 Q36,-64 38,-34 Q20,-28 0,-30 Q-20,-28 -38,-34Z'); V(cap, '#5a8ae8', 0, -48, 38, 2); g.save(); g.clip(cap); F(SP('M-38,-34 Q-20,-46 0,-44 Q20,-46 38,-34 L38,-30 L-38,-30Z'), '#9a5ad8'); for (const [cx, cy, r] of [[-20, -52, 5], [6, -58, 4], [22, -46, 4.4], [-4, -46, 3]]) F(E(cx, cy, r, r * .8), 'rgba(255,255,255,.7)'); g.restore(); g.restore();
  OBA = () => { for (let i = 0; i < 3; i++) { const ph = (T * .4 + i / 3) % 1; g.save(); g.globalAlpha = (1 - ph) * .7; L(E(x + 20 + ph * 40, y - 120 - ph * 40, 5 + ph * 10, 3 + ph * 5), ['#c8a8f0', '#a8e0f0', '#f0c8e8'][i], 2.4); g.restore(); } }; } };
OBS.te = { draw(k, W) {                                                     // il tè del Cappellaio: tavolata lunga con la tovaglia a quadretti, teiere, tazze spaiate, torte, sedie una diversa dall'altra
  F(k.shape(1.02, 1, 2), 'rgba(40,20,40,.2)');
  for (const [i, p] of k.pts(18, 1.0, .75).entries()) { const s = k.ps(p.y); flower(p.x, p.y, s, ['#e85a8a', '#ffffff', '#f2c43a'][i % 3]); }
  const x0 = k.cx - 170, x1 = k.cx + 170, y = k.cy + 8;
  for (let i = 0; i < 7; i++) { const cx2 = x0 + 20 + i * 50, c = ['#c8302a', '#3a8ae8', '#5ab06a', '#9a5ac8', '#f2c43a', '#e86a9a', '#3ab8b8'][i]; g.save(); g.translate(cx2, y - 24); V(SP('M-9,0 L9,0 L9,-22 Q0,-30 -9,-22Z'), c, 0, -12, 10, 1.4); g.restore(); }
  V(SP(`M${x0},${y - 20} L${x1},${y - 20} L${x1 + 14},${y} L${x0 - 14},${y}Z`), '#fafaf0', k.cx, y - 10, 180, 1.8); g.save(); g.clip(SP(`M${x0},${y - 20} L${x1},${y - 20} L${x1 + 14},${y} L${x0 - 14},${y}Z`)); for (let xx = x0 - 20; xx < x1 + 20; xx += 14) F(SP(`M${xx},${y - 20} L${xx + 7},${y - 20} L${xx + 9},${y} L${xx + 2},${y}Z`), 'rgba(220,60,90,.45)'); g.restore();
  V(SP(`M${x0 - 14},${y} L${x1 + 14},${y} L${x1 + 14},${y + 12} Q${k.cx},${y + 18} ${x0 - 14},${y + 12}Z`), '#f4e0e8', k.cx, y + 6, 180, 1.4); for (const xx of [x0, x1]) seg(xx, y + 12, xx, y + 24, 3, '#7a5030');
  for (let i = 0; i < 9; i++) { const xx = x0 + 10 + i * 38, c = ['#f4a0c8', '#a0d8f4', '#fafaf0', '#f2c43a'][i % 4]; if (i === 4) { g.save(); g.translate(xx, y - 22); V(SP('M-10,0 Q-12,-14 0,-16 Q12,-14 10,0Z'), '#8a5ac8', 0, -8, 11, 1.4); V(SP('M10,-8 L18,-14 L16,-6Z'), '#8a5ac8', 14, -10, 4, 1); L(SP('M-10,-10 Q-16,-8 -10,-2'), '#8a5ac8', 2); V(E(0, -17, 3, 2), '#8a5ac8', 0, -17, 3, .8); g.restore(); continue; }
    if (i === 7) { g.save(); g.translate(xx, y - 22); V(SP('M-12,0 L12,0 L10,-10 L-10,-10Z'), '#f4c0d8', 0, -5, 12, 1.2); V(SP('M-10,-10 Q0,-14 10,-10Z'), '#fafaf0', 0, -12, 10, 1); V(E(0, -15, 2.4, 2.4), '#e02a3a', 0, -15, 2.4, .6); g.restore(); continue; }
    g.save(); g.translate(xx, y - 22); g.rotate(i % 3 === 1 ? .3 : 0); V(SP('M-5,0 L5,0 L4,-6 L-4,-6Z'), c, 0, -3, 5, 1); L(E(6, -3, 1.6, 1.6), c, 1.2); F(E(0, -6, 3.6, .9), '#8a5a2a'); g.restore(); }
  OBA = () => { for (const i of [4]) { const xx = x0 + 10 + i * 38; for (let j = 0; j < 2; j++) { const ph = (T * .7 + j / 2) % 1; g.save(); g.globalAlpha = (1 - ph) * .6; L(SP(`M${xx + 18},${y - 36 - ph * 20} q3,-4 0,-8`), '#ffffff', 1.4); g.restore(); } } }; } };

// ---------- i mondi: gruppo 4 ----------
WORLDS.lietofine = { name: 'Castello di Re Mida', seed: 117, ob: ['fontanaoro', 'rose', 'statue'], statue: '#f2c43a', hedge: '#6a9a3a', pave: '#e8d8a0',
  sky: [['#7ab0f0', '#b8d4f4', '#fff0c0', '#fff8d8'], ['#3a2050', '#a85060', '#f8a050', '#ffe0a0'], ['#060410', '#181030', '#2a1a40', '#40284a']],
  gr: ['#e8d890', '#c8c060', '#8aa040', '#5a7a30'], patch: ['rgba(255,230,120,.24)', 'rgba(80,60,10,.14)'], lane: 'rgba(255,220,120,.24)', rock: '#c8b070', grass: '#8a9a3a', fg: ['#5a4a10', '#6a5a18'],
  pfx(t) { for (let i = 0; i < 24; i++) { const x = ((i * 137.5 + t * (6 + i % 5) - cam * 1.15) % (VW + 40) + VW + 40) % (VW + 40) - 20, y = 280 + ((i * 71) % 260) + Math.sin(t * .8 + i) * 12, a = .3 + .3 * Math.sin(t * 2.4 + i * 2); g.save(); g.globalCompositeOperation = 'lighter'; F(SP(`M${x},${y - 3} l.8,2.2 l2.2,.8 l-2.2,.8 l-.8,2.2 l-.8,-2.2 l-2.2,-.8 l2.2,-.8Z`), `rgba(255,230,140,${a})`); g.restore(); } },
  far(w) { clouds(w, 7, 50, 180); const m1 = ridge(262, 80, 150, w); F(m1, atm('#c8a860', .4)); shadeClip(m1, 180, 320, 'rgba(255,250,200,.2)', atm('#b89050', .4));
    for (let i = 0; i < 3; i++) { const x = rr(60, w - 60), y = rr(250, 270); for (const [dx, hh] of [[-14, 30], [0, 44], [14, 30]]) { F(SP(`M${x + dx - 6},${y} L${x + dx - 6},${y - hh} L${x + dx + 6},${y - hh} L${x + dx + 6},${y}Z`), atm('#e8c860', .45)); F(PL([x + dx - 8, y - hh, x + dx, y - hh - 14, x + dx + 8, y - hh]), atm('#c42a3a', .45)); } } },
  hill(w) { const h1 = ridge(304, 30, 150, w); F(h1, atm('#b8b050', .12)); for (let x = 20; x < w; x += rr(40, 90)) tree(x, rr(302, 316), rr(.6, .95), mix('#e8b830', '#f2d060', rnd()), '#a87a3a');
    const h2 = ridge(320, 16, 200, w); F(h2, '#b8b050'); rim(h2, 'rgba(255,240,160,.5)', 4); },
  scatter(x, y, s, k, d, inLane) { if (k < .55) grassTuft(x, y, s, mix('#c8c060', '#5a7a30', d * .7)); else if (k < .75 && !inLane) flower(x, y, s, ['#f2c43a', '#ffffff', '#c42a3a'][Math.floor(rnd() * 3)]); else if (k < .88 && !inLane) { V(E(x, y - 1 * s, 2.4 * s, 1.6 * s), '#ffd84a', x, y, 2.4 * s, .6 * s); } else if (!inLane) boulder(x, y, s * .7, '#c8b070'); },
  lair() { lairRock({ rock: '#4a3a4a', hi: 'rgba(255,220,140,.25)', rim: 'rgba(255,210,120,.5)', arch: '#6a5a5a', arch2: '#5a4a4a', glow: [255, 200, 80], skull: '#f2d878',
    top: () => { for (let i = 0; i < 8; i++) L(SP(`M${-140 + i * 36},${-60 - (i % 3) * 30} l${10 + i % 2 * 6},${-20} l${12},${8}`), '#f2c43a', 2.4); },
    deco: () => { for (const [x, s] of [[-140, 1.4], [-100, 1], [160, 1.2]]) coinPile(x, 44, s); } }); },
  castle() { castleStd({ st: '#f2d878', roof: '#c42a3a', roof2: '#a81a2a', gate: '#8a5a2a', shield: '#c42a3a', cap: '#fff4c0', flag: '#c42a3a', flag2: '#ffd35a',
    wallDeco: () => { for (let i = 0; i < 9; i++) F(PL([-80 + i * 22, -50, -76 + i * 22, -44, -80 + i * 22, -38, -84 + i * 22, -44]), '#fff4c0'); },
    deco: () => { for (const [x, s] of [[-150, 1.1], [175, 1], [-60, .9], [90, 1]]) coinPile(x, 46, s); } }); } };
WORLDS.isola = { name: 'Isola che non c’è', seed: 129, ob: ['laguna', 'rocce', 'falo'], sand: '#f0dca0', dirt: '#c8a868',
  sky: [['#2a9ae8', '#6ac8f4', '#b8ecf8', '#e8fbff'], ['#2a1a5a', '#8a3a8a', '#f8705a', '#ffd070'], ['#02061a', '#0a1a40', '#142c5a', '#1e3a6a']],
  gr: ['#f0dca0', '#c8d080', '#6ab050', '#3a8a40'], patch: ['rgba(255,250,200,.2)', 'rgba(20,80,60,.15)'], lane: 'rgba(240,220,160,.3)', rock: '#a8988a', grass: '#4a9a40', fg: ['#0e4a30', '#145a36'],
  far(w) { clouds(w, 8, 40, 170); const sea = g.createLinearGradient(0, 240, 0, 300); sea.addColorStop(0, atm('#2a8ac8', .3)); sea.addColorStop(1, atm('#3ab8d8', .2)); g.fillStyle = sea; g.fillRect(0, 246, w, 60); for (let x = 0; x < w; x += 30) L(SP(`M${x},${256 + (x % 60) / 6} l14,0`), 'rgba(255,255,255,.4)', 1.4);
    const sx = w * .35; F(SP(`M${sx - 40},250 Q${sx - 44},180 ${sx},176 Q${sx + 44},180 ${sx + 40},250Z`), atm('#8a8478', .4)); F(E(sx - 14, 206, 9, 11), atm('#2a2430', .4)); F(E(sx + 14, 206, 9, 11), atm('#2a2430', .4)); F(PL([sx - 4, 226, sx, 216, sx + 4, 226]), atm('#2a2430', .4));
    const px = w * .72; F(SP(`M${px - 40},250 L${px + 40},250 L${px + 30},262 L${px - 34},262Z`), atm('#5a3a2a', .4)); for (const [dx, hh] of [[-20, 50], [6, 66], [26, 44]]) { L(SP(`M${px + dx},250 L${px + dx},${250 - hh}`), atm('#5a3a2a', .4), 2); F(SP(`M${px + dx + 2},${250 - hh + 4} Q${px + dx + 18},${250 - hh * .6} ${px + dx + 2},${250 - hh * .25}Z`), atm('#f4ead4', .4)); } F(SP(`M${px + 6},${250 - 66} l10,4 l-10,4Z`), atm('#1a1a1a', .3));
    const m1 = ridge(284, 40, 130, w); F(m1, atm('#2a7a4a', .3)); },
  hill(w) { const h1 = ridge(304, 30, 150, w); F(h1, atm('#3a8a4a', .12));
    for (let x = 20; x < w; x += rr(40, 90)) { const y = rr(302, 316), hh = rr(40, 60), lean = rr(-12, 12); L(SP(`M${x},${y} Q${x + lean * .5},${y - hh * .5} ${x + lean},${y - hh}`), '#8a6a4a', 5); for (let j = 0; j < 6; j++) { const a = -Math.PI / 2 + (j - 2.5) * .55; L(SP(`M${x + lean},${y - hh} Q${x + lean + Math.cos(a) * 14},${y - hh + Math.sin(a) * 10} ${x + lean + Math.cos(a) * 26},${y - hh + Math.sin(a) * 6 + 10}`), '#2a8a3a', 4); } }
    const h2 = ridge(320, 14, 200, w); F(h2, '#c8d080'); rim(h2, 'rgba(255,255,210,.45)', 4); },
  scatter(x, y, s, k, d, inLane) { if (k < .5) grassTuft(x, y, s, mix('#8ac060', '#2a7a3a', d * .7)); else if (k < .7 && !inLane) flower(x, y, s, ['#ff5a8a', '#f2c43a', '#ff8a3a'][Math.floor(rnd() * 3)]); else if (k < .85 && !inLane) { g.save(); g.translate(x, y); g.scale(s, s); V(SP('M-7,0 Q-8,-8 0,-9 Q8,-8 7,0Z'), '#f4e0d0', 0, -4, 7, 1); g.restore(); } else if (!inLane) boulder(x, y, s * .7, '#a8988a'); },
  lair() { lairRock({ rock: '#6a6458', hi: 'rgba(255,250,210,.25)', rim: 'rgba(255,230,170,.45)', arch: '#8a8274', arch2: '#7a7264', glow: [255, 150, 60], top: capTop('rgba(50,140,70,.85)'), deco: () => { for (const [x, s] of [[-150, 1], [168, .9]]) { g.save(); g.translate(x, 46); g.scale(s, s); L(SP('M0,0 Q4,-30 -2,-60'), '#8a6a4a', 5); for (let j = 0; j < 5; j++) { const a = -Math.PI / 2 + (j - 2) * .6; L(SP(`M-2,-60 Q${-2 + Math.cos(a) * 14},${-60 + Math.sin(a) * 10} ${-2 + Math.cos(a) * 26},${-50 + Math.sin(a) * 6}`), '#2a8a3a', 4); } g.restore(); } } }); },
  castle() {                                                                   // il covo di Peter Pan: albero enorme con le capanne sui rami, scale di corda, ponti sospesi, porta tra le radici
    F(E(0, 30, 210, 30), 'rgba(16,10,40,.4)');
    const tr = SP('M-60,44 Q-40,0 -36,-120 Q-30,-200 -20,-260 L30,-260 Q40,-200 44,-120 Q48,0 70,44Z'); V(tr, '#8a5a3a', 4, -100, 70, 3); g.save(); g.clip(tr); for (let i = 0; i < 6; i++) L(SP(`M${-30 + i * 12},44 Q${-20 + i * 10},-100 ${-14 + i * 8},-260`), '#6a4028', 2); g.restore();
    for (const [x, y, r] of [[-80, -280, 60], [80, -290, 64], [0, -330, 70], [-130, -230, 44], [130, -240, 48]]) V(E(x, y, r, r * .75), mix('#2a8a3a', '#3aa84a', (x + 200) / 400), x, y, r, 3);
    for (const [x, y, wd] of [[-110, -150, 60], [100, -180, 66], [-10, -230, 56]]) { V(SP(`M${x - wd / 2},${y} L${x + wd / 2},${y} L${x + wd / 2},${y - 36} L${x - wd / 2},${y - 36}Z`), '#a8784a', x, y - 18, wd / 2, 2.4); V(PL([x - wd / 2 - 8, y - 36, x, y - 66, x + wd / 2 + 8, y - 36]), '#c8a050', x, y - 48, wd / 2, 2.4); g.save(); g.clip(PL([x - wd / 2 - 8, y - 36, x, y - 66, x + wd / 2 + 8, y - 36])); for (let i = 0; i < 8; i++) L(SP(`M${x - wd / 2 - 8 + i * 12},${y - 36} L${x},${y - 66}`), '#a8802a', 1.2); g.restore(); const wn = SP(`M${x - 8},${y - 8} L${x - 8},${y - 26} L${x + 8},${y - 26} L${x + 8},${y - 8}Z`); F(wn, '#ffd27a', '#ffb040'); L(wn, '#5a3a20', 2); addLight(CX + x, BASE + y - 17, 36); L(SP(`M${x - wd / 2},${y} L${x + wd / 2},${y}`), '#5a3a20', 4); }
    L(SP('M-80,-150 Q-40,-140 -30,-190'), '#c8a868', 2); L(SP('M60,-180 Q30,-200 20,-230'), '#c8a868', 2); for (const x of [-140, 140]) { L(SP(`M${x},-150 L${x},44 M${x + 10},-150 L${x + 10},44`), '#c8a868', 1.6); for (let y = -140; y < 44; y += 14) L(SP(`M${x},${y} L${x + 10},${y}`), '#c8a868', 1.6); }
    const dr = SP('M-14,44 L-14,10 Q4,-10 22,10 L22,44Z'); F(dr, '#4a2a18'); L(dr, '#3a2010', 3); V(E(14, 28, 2, 2), '#f2c43a', 14, 28, 2, .6);
    addFlag(CX + 6, BASE - 380, '#3aa84a'); seg(6, -360, 6, -380, 2, '#5a3a24'); } };
WORLDS.meraviglie = { name: 'Paese delle Meraviglie', seed: 141, ob: ['lacrime', 'fungo', 'te'],
  sky: [['#8ab0f8', '#c0c8ff', '#f0d8ff', '#fff0fa'], ['#3a1a6a', '#9a3aa8', '#f06a9a', '#ffc8a0'], ['#08041c', '#1e0e44', '#34185e', '#4a2470']],
  gr: ['#a8e08a', '#7ac86a', '#4a9a4a', '#2a6a3a'], patch: ['rgba(255,220,255,.2)', 'rgba(40,20,90,.15)'], lane: 'rgba(230,200,240,.3)', bank: '#c8b4d8', rock: '#c8a8d8', grass: '#5ab04a', fg: ['#2a1a4a', '#3a2a5a'],
  pfx(t) { for (let i = 0; i < 18; i++) { const x = ((i * 97.3 + Math.sin(t * .6 + i) * 20 - cam * 1.1) % (VW + 40) + VW + 40) % (VW + 40) - 20, y = ((i * 61 + t * (12 + i % 4 * 5)) % (H + 20)) - 10; g.save(); g.translate(x, y); g.rotate(t + i); V(SP('M-4,-6 L4,-6 L4,6 L-4,6Z'), '#fafaf6', 0, 0, 5, .6); F(E(0, 0, 1.6, 1.6), i % 2 ? '#e02a4a' : '#1a1a2a'); g.restore(); } },
  far(w) { clouds(w, 7, 50, 180); const m1 = ridge(262, 70, 160, w); F(m1, atm('#9a7ad8', .4)); g.save(); g.clip(m1); for (let x = -20; x < w; x += 40) for (let y = 180; y < 320; y += 20) if (((x / 40 | 0) + (y / 20 | 0)) % 2) F(SP(`M${x},${y} L${x + 40},${y} L${x + 40},${y + 20} L${x},${y + 20}Z`), atm('#6a4ab0', .45)); g.restore();
    for (let i = 0; i < 3; i++) { const x = rr(60, w - 60), y = rr(140, 200); g.save(); g.translate(x, y); g.rotate(Math.PI + rr(-.4, .4)); F(SP('M-16,0 Q-18,-16 0,-18 Q18,-16 16,0Z'), atm('#e8a0c8', .4)); F(SP('M16,-8 L28,-14 L26,-4Z'), atm('#e8a0c8', .4)); g.restore(); }
    for (let x = 30; x < w; x += rr(60, 120)) { const y = rr(260, 282); F(SP(`M${x - 3},${y} Q${x - 6},${y - 30} ${x},${y - 46} Q${x + 6},${y - 30} ${x + 3},${y}Z`), atm('#4a8a5a', .3)); F(E(x, y - 48, 16, 10), atm(['#e85a8a', '#5ad0a0', '#f2c43a'][Math.floor(rnd() * 3)], .35)); } },
  hill(w) { const h1 = ridge(304, 32, 150, w); F(h1, atm('#6ab05a', .12));
    for (let x = 10; x < w; x += rr(34, 80)) { const y = rr(300, 316), r = rnd(); if (r < .45) { V(SP(`M${x - 4},${y} Q${x - 6},${y - 20} ${x - 2},${y - 28} L${x + 2},${y - 28} Q${x + 6},${y - 20} ${x + 4},${y}Z`), '#f4ead4', x, y - 14, 5, 1.2); V(SP(`M${x - 18},${y - 26} Q${x - 16},${y - 44} ${x},${y - 46} Q${x + 16},${y - 44} ${x + 18},${y - 26} Q${x},${y - 22} ${x - 18},${y - 26}Z`), ['#e85a8a', '#5a8ae8', '#f2c43a', '#9a5ad8'][Math.floor(rnd() * 4)], x, y - 36, 18, 1.6); }
      else if (r < .75) { for (const [dx, dy, rr2] of [[-8, -10, 9], [8, -10, 9], [0, -18, 10]]) V(E(x + dx, y + dy, rr2, rr2 * .9), '#2a7a3a', x + dx, y + dy, rr2, 1.4); for (const [dx, dy] of [[-8, -12], [6, -18], [8, -8]]) { V(E(x + dx, y + dy, 3.2, 3), dx > 0 ? '#e02a4a' : '#fafaf6', x + dx, y + dy, 3, .8); } }
      else { g.save(); g.translate(x, y); g.rotate(rr(-.2, .2)); V(SP('M-9,0 L9,0 L9,-26 L-9,-26Z'), '#fafaf6', 0, -13, 10, 1.4); F(SP('M-3,-17 L0,-22 L3,-17 L0,-12Z'), '#e02a4a'); g.restore(); } }
    const h2 = ridge(320, 16, 200, w); F(h2, '#7ac86a'); rim(h2, 'rgba(255,240,255,.45)', 4); },
  scatter(x, y, s, k, d, inLane) { if (k < .55) grassTuft(x, y, s, mix('#8ad07a', '#2a6a3a', d * .7)); else if (k < .8 && !inLane) flower(x, y, s, ['#e85a8a', '#f2c43a', '#5a8ae8', '#ffffff'][Math.floor(rnd() * 4)]); else if (!inLane) { g.save(); g.translate(x, y); g.scale(s, s); V(SP('M-3,0 Q-4,-6 -2,-8 L2,-8 Q4,-6 3,0Z'), '#f4ead4', 0, -4, 3, .8); V(SP('M-7,-7 Q-6,-14 0,-14 Q6,-14 7,-7Z'), ['#e85a8a', '#9a5ad8'][Math.floor(rnd() * 2)], 0, -10, 7, 1); g.restore(); } },
  lair() { lairRock({ rock: '#5a4a6a', hi: 'rgba(240,220,255,.22)', rim: 'rgba(220,170,255,.45)', arch: '#7a6a8a', arch2: '#6a5a7a', glow: [190, 110, 255], fl: 2, top: capTop('rgba(90,170,80,.85)'), deco: () => { for (const [x, y, s] of [[-140, -60, 1], [-110, 20, .8]]) { g.save(); g.translate(x, y); g.scale(s, s); V(E(0, 0, 12, 12), '#f2c43a', 0, 0, 12, 1.6); F(E(0, 0, 9, 9), '#fafaf0'); L(SP('M0,0 L0,-7 M0,0 L5,2'), INK, 1.6); g.restore(); } for (const [x, a] of [[-150, -.4], [168, .3]]) { g.save(); g.translate(x, 46); g.rotate(a); V(SP('M-7,0 L7,0 L7,-20 L-7,-20Z'), '#fafaf6', 0, -10, 8, 1.2); F(SP('M-2,-10 Q0,-14 2,-10 Q4,-8 0,-5 Q-4,-8 -2,-10Z'), '#e02a4a'); g.restore(); } } }); },
  castle() { castleStd({ st: '#f4e8ff', roof: '#e83a5a', roof2: '#1c1a24', spire: 1, gate: '#3a2a5a', shield: '#e83a5a', cap: '#1c1a24', flag: '#1c1a24', flag2: '#e83a5a',
    wallDeco: () => { for (let x = -90; x < 114; x += 16) for (let y = -74; y < 34; y += 16) if (((x + 90) / 16 + (y + 74) / 16) % 2 < 1) F(SP(`M${x},${y} L${x + 16},${y} L${x + 16},${y + 16} L${x},${y + 16}Z`), 'rgba(28,26,36,.22)'); },
    deco: () => { for (const [x, s, sym] of [[-150, 1, 0], [175, 1.1, 1], [-60, .8, 2]]) { g.save(); g.translate(x, 44); g.scale(s, s); g.rotate(sym * .2 - .2); V(SP('M-9,0 L9,0 L9,-28 L-9,-28Z'), '#fafaf6', 0, -14, 10, 1.4); F(sym % 2 ? SP('M0,-20 Q4,-24 4,-18 L0,-10 L-4,-18 Q-4,-24 0,-20Z') : SP('M0,-22 L4,-14 L0,-8 L-4,-14Z'), sym % 2 ? '#e02a4a' : '#1a1a2a'); g.restore(); } } }); } };

// ---------- ostacoli: gruppo 5 ----------
OBS.oasi = { draw(k, W) {                                                   // l'oasi: pozza d'acqua turchese nella sabbia, palme che si chinano, cespugli, una brocca
  const few = waterBody(k, W, { bank: '#f0d090', deep: '#1a8aa8', mid: '#3ac8c8', glint: '#ffffff' });
  for (const [i, p] of k.pts(24, 1.06, .9).entries()) { const s = k.ps(p.y); i % 3 ? grassTuft(p.x, p.y, s, '#5aa040') : boulder(p.x, p.y + 2, s * .6, '#c8a878'); }
  for (const [dx, lean, hh] of [[-260, -16, 70], [-200, 10, 56], [210, 14, 74], [260, -8, 58]]) { const x = k.cx + dx, y = k.bot(x) - 10; L(SP(`M${x},${y} Q${x + lean * .5},${y - hh * .5} ${x + lean},${y - hh}`), '#6a4a2a', 7); L(SP(`M${x},${y} Q${x + lean * .5},${y - hh * .5} ${x + lean},${y - hh}`), '#9a7048', 4.4);
    for (let j = 0; j < 7; j++) { const a = -Math.PI / 2 + (j - 3) * .55; L(SP(`M${x + lean},${y - hh} Q${x + lean + Math.cos(a) * 18},${y - hh + Math.sin(a) * 12} ${x + lean + Math.cos(a) * 34},${y - hh + Math.sin(a) * 6 + 14}`), '#2a7a3a', 5); } for (const d of [-4, 4]) V(E(x + lean + d, y - hh + 6, 3, 3), '#7a4a2a', x + lean + d, y - hh + 6, 3, .8); }
  g.save(); g.translate(k.cx + 150, k.cy + 14); V(SP('M-7,0 Q-10,-8 -6,-14 L-4,-18 L4,-18 L6,-14 Q10,-8 7,0Z'), '#c8703a', 0, -8, 8, 1.4); L(SP('M6,-14 Q12,-12 8,-6'), '#c8703a', 1.6); g.restore(); } };

// ---------- i mondi: gruppo 5 ----------
WORLDS.deserto = { name: 'Deserto di Aladino', seed: 153, ob: ['oasi', 'falo', 'rocce'], dirt: '#d8b070',
  sky: [['#5aa8e8', '#9ad0f0', '#ffe8c0', '#fff0d0'], ['#3a1a5a', '#a8406a', '#f8803a', '#ffd070'], ['#06041a', '#16103a', '#2a1a4a', '#40284a']],
  gr: ['#f4d898', '#e8c078', '#c89a58', '#9a7040'], patch: ['rgba(255,240,200,.22)', 'rgba(120,70,20,.15)'], lane: 'rgba(200,150,80,.22)', bank: '#f0d090', rock: '#c8a070', rockCap: 'rgba(250,220,160,.9)', grass: '#8a9a3a', fg: ['#6a4a20', '#7a5628'],
  pfx(t) { for (let i = 0; i < 26; i++) { const x = ((i * 137.5 + t * (30 + i % 5 * 10) - cam * 1.15) % (VW + 40) + VW + 40) % (VW + 40) - 20, y = 300 + ((i * 71) % 240) + Math.sin(t * .8 + i) * 8; g.fillStyle = 'rgba(255,230,170,.4)'; g.beginPath(); g.arc(x, y, 1 + (i % 3) * .6, 0, 7); g.fill(); } },
  far(w) { clouds(w, 4, 40, 140, .8); const d1 = ridge(262, 50, 220, w); F(d1, atm('#e8b870', .4)); shadeClip(d1, 210, 300, 'rgba(255,240,200,.25)', atm('#c8904a', .4));
    const px = w * .62, py = 268; for (const [dx, hh, wd, dome] of [[-70, 40, 30, 1], [-36, 70, 10, 0], [0, 60, 50, 1], [36, 70, 10, 0], [70, 40, 30, 1]]) { F(SP(`M${px + dx - wd / 2},${py} L${px + dx - wd / 2},${py - hh} L${px + dx + wd / 2},${py - hh} L${px + dx + wd / 2},${py}Z`), atm('#f4e8d8', .45)); if (dome) F(SP(`M${px + dx - wd / 2},${py - hh} Q${px + dx - wd / 2 - 6},${py - hh - wd * .6} ${px + dx},${py - hh - wd * .9} Q${px + dx + wd / 2 + 6},${py - hh - wd * .6} ${px + dx + wd / 2},${py - hh}Z`), atm('#e8b83a', .45)); else F(PL([px + dx - 6, py - hh, px + dx, py - hh - 14, px + dx + 6, py - hh]), atm('#3a8ab8', .45)); }
    const d2 = ridge(290, 30, 180, w); F(d2, atm('#e0b068', .25)); for (let i = 0; i < 3; i++) { const x = rr(40, w - 40), y = 286; g.fillStyle = atm('#8a6040', .4); g.beginPath(); g.ellipse(x, y - 10, 10, 6, 0, 0, 7); g.fill(); g.fillRect(x - 8, y - 8, 2, 10); g.fillRect(x + 6, y - 8, 2, 10); g.beginPath(); g.ellipse(x - 2, y - 17, 4, 3, 0, 0, 7); g.fill(); L(SP(`M${x + 8},${y - 12} Q${x + 14},${y - 22} ${x + 14},${y - 26}`), atm('#8a6040', .4), 3); } },
  hill(w) { const h1 = ridge(304, 30, 160, w); F(h1, atm('#e8c078', .12));
    for (let x = 20; x < w; x += rr(60, 140)) { const y = rr(300, 314), hh = rr(36, 54), lean = rr(-10, 10); L(SP(`M${x},${y} Q${x + lean * .5},${y - hh * .5} ${x + lean},${y - hh}`), '#8a6a4a', 4); for (let j = 0; j < 6; j++) { const a = -Math.PI / 2 + (j - 2.5) * .55; L(SP(`M${x + lean},${y - hh} Q${x + lean + Math.cos(a) * 12},${y - hh + Math.sin(a) * 9} ${x + lean + Math.cos(a) * 22},${y - hh + Math.sin(a) * 5 + 9}`), '#3a7a3a', 3.4); } }
    const h2 = ridge(320, 16, 220, w); F(h2, '#e8c078'); rim(h2, 'rgba(255,245,210,.5)', 4); },
  groundFx(w) { for (let i = 0; i < 26; i++) { const x = rr(0, w), y = rr(HOR + 20, H); L(SP(`M${x - 40},${y} Q${x},${y - 6} ${x + 40},${y}`), 'rgba(170,120,60,.18)', 2); } },
  scatter(x, y, s, k, d, inLane) { if (k < .5) { L(SP(`M${x - 6 * s},${y} Q${x},${y - 2 * s} ${x + 6 * s},${y}`), 'rgba(170,120,60,.3)', 1.4 * s); } else if (k < .7 && !inLane) grassTuft(x, y, s * .8, '#9a9a40'); else if (k < .82 && !inLane) { V(SP(`M${x - 5 * s},${y} Q${x - 6 * s},${y - 6 * s} ${x},${y - 7 * s} Q${x + 6 * s},${y - 6 * s} ${x + 5 * s},${y}Z`), '#f4ead4', x, y - 3 * s, 5 * s, .8 * s); } else if (!inLane) boulder(x, y, s * .7, '#c8a070', 'rgba(250,220,160,.9)'); },
  lair() { lairRock({ rock: '#a8704a', hi: 'rgba(255,230,170,.3)', rim: 'rgba(255,210,140,.55)', arch: '#c8905a', arch2: '#b8804a', glow: [255, 170, 60], top: capTop('rgba(244,214,150,.95)'),     // la grotta dei quaranta ladroni: arenaria con la sabbia sopra, forzieri e giare
    deco: () => { for (const [x, s] of [[-150, 1.1], [172, .9]]) { g.save(); g.translate(x, 46); g.scale(s, s); V(SP('M-9,0 Q-14,-12 -8,-22 L-5,-28 L5,-28 L8,-22 Q14,-12 9,0Z'), '#c8703a', 0, -12, 10, 1.6); V(SP('M-6,-28 L6,-28 L5,-32 L-5,-32Z'), '#a85a2a', 0, -30, 6, 1); g.restore(); } coinPile(-110, 46, 1.2); } }); },
  castle() { castleStd({ st: '#f8f0e0', roof: '#e8b83a', roof2: '#3a8ab8', spire: 'dome', gate: '#3a6a8a', shield: '#3a8ab8', cap: '#3a8ab8', flag: '#3a8ab8', flag2: '#e8b83a',     // il palazzo del Sultano: mura bianche, cupole d'oro e turchesi, archi a punta
    wallDeco: () => { for (let i = 0; i < 6; i++) { const x = -78 + i * 34; L(SP(`M${x},-20 L${x},-36 Q${x + 8},-50 ${x + 16},-36 L${x + 16},-20`), '#3a8ab8', 2); } L(SP('M-90,-60 L114,-60'), '#e8b83a', 3); },
    deco: () => { for (const [x, s] of [[-160, 1], [182, .9]]) { g.save(); g.translate(x, 44); g.scale(s, s); L(SP('M0,0 Q3,-30 -2,-58'), '#8a6a4a', 5); for (let j = 0; j < 6; j++) { const a = -Math.PI / 2 + (j - 2.5) * .55; L(SP(`M-2,-58 Q${-2 + Math.cos(a) * 14},${-58 + Math.sin(a) * 10} ${-2 + Math.cos(a) * 26},${-48 + Math.sin(a) * 6}`), '#2a8a3a', 4); } g.restore(); } } }); } };
WORLDS.ghiaccioeterno = { name: 'Palazzo di Ghiaccio Eterno', seed: 165, ob: ['laguna', 'rocce', 'pozzo'], frozen: 1, night: 'rgba(14,20,70,.45)',
  sky: [['#7aa0f0', '#b0c8f8', '#e0e8ff', '#f4f8ff'], ['#2a2470', '#7a5ab8', '#e8a0c8', '#ffe0e8'], ['#030618', '#0a1240', '#142060', '#20306e']],
  gr: ['#f4faff', '#dceaff', '#b0c8f0', '#7a98d0'], patch: ['rgba(255,255,255,.45)', 'rgba(90,110,200,.16)'], lane: 'rgba(150,180,240,.28)', rock: '#6a78a8', rockCap: 'rgba(255,255,255,.95)', wellStone: '#a8b8d8', grass: '#8aa0c8', fg: ['#1e2e60', '#2a3a70'],
  skyFx(w) { if (TIME !== 2) return; g.save(); g.globalCompositeOperation = 'lighter'; for (let b = 0; b < 3; b++) { const c = ['80,255,170', '120,200,255', '200,120,255'][b]; g.beginPath(); for (let x = 0; x <= w; x += 20) { const y = 70 + b * 26 + Math.sin(x * .008 + b * 2) * 30; x ? g.lineTo(x, y) : g.moveTo(x, y); } for (let x = w; x >= 0; x -= 20) { const y = 70 + b * 26 + Math.sin(x * .008 + b * 2) * 30 + 60 + Math.sin(x * .02 + b) * 14; g.lineTo(x, y); } g.closePath(); const gr = g.createLinearGradient(0, 40, 0, 200); gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(.5, `rgba(${c},.22)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fill(); } g.restore(); },
  far(w) { clouds(w, 5, 50, 160, .9); for (let i = 0; i < 16; i++) { const x = rr(0, w), hh = rr(60, 170), wd = rr(16, 34); const p = PL([x - wd, 290, x - wd * .2, 290 - hh, x + wd * .3, 290 - hh * .8, x + wd, 290]); F(p, atm('#a8c0f0', .35)); g.save(); g.clip(p); F(PL([x - wd * .2, 290 - hh, x + wd * .3, 290 - hh * .8, x + wd, 290, x + wd * .2, 290]), atm('#7088c8', .35)); g.restore(); }
    const m2 = ridge(294, 40, 120, w, .5); F(m2, atm('#c8d8f8', .2)); },
  hill(w) { const h1 = ridge(304, 30, 160, w); F(h1, atm('#dce8ff', .1));
    for (let x = 10; x < w; x += rr(26, 60)) { const y = rr(300, 316), hh = rr(18, 46); for (const [dx, k2] of [[-6, .6], [0, 1], [6, .7]]) { const p = PL([x + dx - 4, y, x + dx, y - hh * k2, x + dx + 4, y]); V(p, '#bfe0ff', x + dx, y - hh * k2 / 2, hh * k2 / 2, 1); F(PL([x + dx - 1.4, y - 2, x + dx, y - hh * k2 + 4, x + dx + 1, y - 4]), 'rgba(255,255,255,.7)'); } }
    const h2 = ridge(320, 18, 200, w); F(h2, '#eef6ff'); rim(h2, 'rgba(255,255,255,.75)', 4); },
  groundFx(w) { for (let i = 0; i < 30; i++) { const x = rr(0, w), y = rr(HOR + 14, H); L(SP(`M${x},${y} l${rr(10, 26)},${rr(-4, 4)} l${rr(8, 18)},${rr(-6, 6)}`), 'rgba(140,170,230,.4)', 1.2); } },
  scatter(x, y, s, k, d, inLane) { if (k < .5) { F(E(x, y, 8 * s, 2.4 * s), 'rgba(140,170,230,.3)'); } else if (k < .78 && !inLane) { for (const a of [-.3, 0, .3]) V(PL([x + a * 10 * s, y, x + a * 4 * s, y - (12 + Math.abs(a) * -10) * s, x + a * 14 * s + 3 * s, y]), '#c8e8ff', x, y - 6 * s, 6 * s, 1 * s); } else if (!inLane) boulder(x, y, s * .7, '#6a78a8', 'rgba(255,255,255,.95)'); },
  lair() { lairRock({ rock: '#3a4a80', hi: 'rgba(220,235,255,.35)', rim: 'rgba(180,210,255,.7)', arch: '#6a7ab0', arch2: '#5a6aa0', glow: [140, 170, 255], teeth: '#e8f4ff', fl: 1, skull: '#e8f0ff', top: capTop('rgba(255,255,255,.92)', 1),
    deco: () => { for (let i = 0; i < 12; i++) { const x = -150 + i * 26, l = 10 + (i * 7) % 18; V(PL([x - 4, -60 + Math.abs(i - 6) * -14, x, -60 + Math.abs(i - 6) * -14 + l, x + 4, -60 + Math.abs(i - 6) * -14]), '#dff4ff', x, -50, 6, 1); } for (const [x, hh] of [[-160, 50], [170, 40]]) { V(PL([x - 9, 46, x - 3, 46 - hh, x + 1, 40 - hh, x + 9, 46]), '#bfe0ff', x, 46 - hh / 2, hh / 2, 1.4); } } }); },
  castle() { castleStd({ st: '#c8e2fa', roof: '#9ac8ff', roof2: '#7ab0f8', spire: 1, gate: '#4a6aa8', shield: '#9ac8ff', cap: '#ffffff', flag: '#bfe8ff', flag2: '#ffffff',     // il palazzo della Regina delle Nevi: tutto di cristallo, guglie, schegge di ghiaccio intorno, fiocchi sulle mura
    wallDeco: () => { for (let i = 0; i < 7; i++) F(PL([-90 + i * 34, 34, -70 + i * 34, 34, -30 + i * 34, -74, -50 + i * 34, -74]), 'rgba(255,255,255,.26)'); F(SP('M-90,-74 L114,-74 L114,-66 Q60,-60 0,-66 Q-50,-60 -90,-66Z'), '#ffffff'); for (const [x, y] of [[-50, -30], [70, -30]]) for (let j = 0; j < 6; j++) { const a = j * Math.PI / 3; L(SP(`M${x},${y} l${Math.cos(a) * 7},${Math.sin(a) * 7}`), '#ffffff', 1.4); } },
    deco: () => { for (const [x, hh, a] of [[-150, 80, -.3], [-138, 50, .1], [168, 90, .25], [182, 56, -.1], [-70, 40, 0], [100, 44, .1], [-170, 34, -.5]]) { g.save(); g.translate(x, 44); g.rotate(a); V(PL([-10, 0, -3, -hh, 0, -hh - 8, 4, -hh * .7, 10, 0]), '#bfe8ff', 0, -hh / 2, hh / 2, 1.4); F(PL([-3, -4, -1, -hh + 4, 1, -hh * .6]), 'rgba(255,255,255,.7)'); g.restore(); } } }); } };
WORLDS.specchi = { name: 'Regno degli Specchi', seed: 177, ob: ['fontana', 'statue', 'rose'], statue: '#c8dcff', hedge: '#4a5a8a', pave: '#a8acc8', marble: '#e8ecff', gold: '#c8d8ff', night: 'rgba(16,16,50,.5)',
  sky: [['#5a6ab0', '#8a94d0', '#c0c4e8', '#e0e2f4'], ['#1e1a50', '#4a3a8a', '#9a7ac8', '#d8c0e8'], ['#04040e', '#0c0c26', '#16163a', '#22224a']],
  gr: ['#9a9ab8', '#7a7aa0', '#5a5a80', '#3a3a5a'], patch: ['rgba(230,235,255,.16)', 'rgba(20,20,50,.2)'], lane: 'rgba(210,215,240,.24)', bank: '#b8bcd8', rock: '#8a90b8', grass: '#6a7aa0', fg: ['#1a1a3a', '#24244a'],
  pfx(t) { for (let i = 0; i < 20; i++) { const x = ((i * 97.3 + Math.sin(t * .6 + i) * 10 - cam * 1.1) % (VW + 40) + VW + 40) % (VW + 40) - 20, y = ((i * 61 + t * (8 + i % 4 * 4)) % (H + 20)) - 10, a = .3 + .3 * Math.sin(t * 3 + i); g.save(); g.globalCompositeOperation = 'lighter'; F(SP(`M${x},${y - 3} l.8,2.2 l2.2,.8 l-2.2,.8 l-.8,2.2 l-.8,-2.2 l-2.2,-.8 l2.2,-.8Z`), `rgba(220,230,255,${a})`); g.restore(); } },
  far(w) { const m1 = ridge(262, 60, 160, w); F(m1, atm('#4a4a7a', .4));
    for (let i = 0; i < 9; i++) { const x = rr(20, w - 20), hh = rr(70, 150), wd = rr(26, 44), y = 286; const fr = SP(`M${x - wd / 2},${y} L${x - wd / 2},${y - hh} Q${x},${y - hh - wd * .6} ${x + wd / 2},${y - hh} L${x + wd / 2},${y}Z`); F(fr, atm('#8a7ab0', .35)); const gl = SP(`M${x - wd / 2 + 4},${y - 4} L${x - wd / 2 + 4},${y - hh + 2} Q${x},${y - hh - wd * .5 + 4} ${x + wd / 2 - 4},${y - hh + 2} L${x + wd / 2 - 4},${y - 4}Z`); const gg = g.createLinearGradient(x - wd / 2, y - hh, x + wd / 2, y); gg.addColorStop(0, atm('#e8ecff', .2)); gg.addColorStop(.5, atm('#8a94d0', .3)); gg.addColorStop(1, atm('#c8d0f0', .2)); g.fillStyle = gg; g.fill(gl); F(PL([x - wd / 2 + 6, y - hh * .7, x - wd / 2 + 12, y - hh * .9, x - wd / 2 + 10, y - hh * .3]), 'rgba(255,255,255,.35)'); } },
  hill(w) { const h1 = ridge(304, 26, 160, w); F(h1, atm('#6a6a98', .12));
    for (let x = 20; x < w; x += rr(50, 110)) { const y = rr(302, 316), hh = rr(30, 50), wd = rr(16, 24); V(SP(`M${x - wd / 2},${y} L${x - wd / 2},${y - hh} L${x + wd / 2},${y - hh} L${x + wd / 2},${y}Z`), '#c8a8e8', x, y - hh / 2, wd / 2, 1.6); const gl = SP(`M${x - wd / 2 + 3},${y - 3} L${x - wd / 2 + 3},${y - hh + 3} L${x + wd / 2 - 3},${y - hh + 3} L${x + wd / 2 - 3},${y - 3}Z`); F(gl, '#c8d4f4'); F(PL([x - wd / 2 + 4, y - hh * .5, x, y - hh + 4, x + 2, y - hh + 4, x - wd / 2 + 4, y - hh * .3]), 'rgba(255,255,255,.6)'); }
    const h2 = ridge(320, 14, 200, w); F(h2, '#8a8ab0'); rim(h2, 'rgba(230,235,255,.5)', 4); },
  groundFx(w) { g.strokeStyle = 'rgba(220,225,255,.14)'; g.lineWidth = 1.4; for (let y = HOR + 20; y < H; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let x = -400; x < w + 400; x += 60) { g.beginPath(); g.moveTo(x, HOR); g.lineTo(x + (x - w / 2) * .6, H); g.stroke(); } },
  scatter(x, y, s, k, d, inLane) { if (k < .55) { F(PL([x - 4 * s, y, x, y - 2 * s, x + 5 * s, y + 1 * s]), 'rgba(220,230,255,.4)'); } else if (k < .8 && !inLane) { V(PL([x - 3 * s, y, x - 1 * s, y - 9 * s, x + 3 * s, y - 6 * s, x + 4 * s, y]), '#d8e0ff', x, y - 4 * s, 4 * s, .8 * s); } else if (!inLane) flower(x, y, s, ['#c8d0ff', '#e8b0ff'][Math.floor(rnd() * 2)]); },
  lair() { lairRock({ rock: '#3a3a5a', hi: 'rgba(220,225,255,.25)', rim: 'rgba(200,210,255,.55)', arch: '#5a5a80', arch2: '#4a4a70', glow: [200, 170, 255], fl: 2, skull: '#e8ecff',      // la tana degli specchi rotti: roccia scura con le schegge di specchio incastrate che riflettono
    top: () => { for (const [x, y, s] of [[-120, -150, 1.2], [-60, -190, .9], [20, -190, 1], [90, -150, .8], [-140, -90, .9], [110, -80, 1.1]]) { const p = PL([x - 8 * s, y + 6 * s, x - 2 * s, y - 14 * s, x + 9 * s, y - 4 * s, x + 4 * s, y + 10 * s]); F(p, '#c8d4f4'); L(p, '#8a94c8', 1.4); F(PL([x - 4 * s, y + 2 * s, x - 1 * s, y - 9 * s, x + 2 * s, y - 6 * s]), 'rgba(255,255,255,.75)'); } } }); },
  castle() { castleStd({ st: '#d8dcf0', roof: '#8a9ad8', roof2: '#6a7ac8', spire: 1, gate: '#3a3a6a', shield: '#c8d8ff', cap: '#ffffff', flag: '#c8d8ff', flag2: '#e8b0ff',     // il palazzo degli specchi: pietra d'argento, finestre a specchio, schegge lucenti
    wallDeco: () => { for (const x of [-60, 80]) { const m = SP(`M${x - 12},10 L${x - 12},-30 Q${x},-44 ${x + 12},-30 L${x + 12},10Z`); F(m, '#e8ecff'); L(m, '#8a94c8', 2.4); F(PL([x - 8, -2, x - 4, -32, x, -30, x - 6, 4]), 'rgba(160,170,220,.5)'); } },
    deco: () => { for (const [x, hh, a] of [[-150, 40, -.2], [170, 46, .2], [-70, 26, 0]]) { g.save(); g.translate(x, 44); g.rotate(a); V(PL([-8, 0, -2, -hh, 6, -hh * .6, 9, 0]), '#d8e0ff', 0, -hh / 2, hh / 2, 1.2); F(PL([-3, -3, -1, -hh + 4, 2, -hh * .6]), 'rgba(255,255,255,.75)'); g.restore(); } } }); } };

// ---------- ostacoli: gruppo 6 (Regno delle Nuvole) ----------
function cloudPuff(x, y, s, c = '#ffffff', sh = '#d4def4') { for (const [dx, dy, r] of [[-12, 0, 10], [0, -6, 13], [13, -1, 10], [5, 3, 9], [-6, 4, 8]]) { const p = E(x + dx * s, y + dy * s, r * s, r * s * .78); F(p, c); g.save(); g.clip(p); F(E(x + dx * s, y + (dy + r * .7) * s, r * s, r * s * .45), sh); g.restore(); } }
function beanLeaf(x, y, s, a, c = '#4aa83a') { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); V(SP('M0,0 Q8,-10 22,-8 Q16,4 0,0Z'), c, 11, -4, 11, 1.2); L(SP('M2,-1 Q10,-6 20,-7'), dk(c, .3), .9); g.restore(); }
OBS.fagiolo = { draw(k, W) {                                                // la pianta del fagiolo magico: esce da un buco nelle nuvole, fusto enorme attorcigliato con le foglie, viticci; si vede la terra lontana sotto
  const hole = k.shape(.5, .7, 6); F(k.shape(.56, .7, 6), '#b8c8e8'); F(hole, '#7aa860'); g.save(); g.clip(hole); for (let i = 0; i < 14; i++) { const x = k.cx - 160 + i * 26, y = k.cy - 10 + (i % 3) * 10; F(SP(`M${x},${y} l22,-4 l4,10 l-22,4Z`), ['#8ac060', '#a8c870', '#6a9a4a', '#c8b860'][i % 4]); } g.globalAlpha = .45; F(hole, '#e8f2ff'); g.restore();
  for (const [i, p] of k.pts(36, 1.04, .62).entries()) cloudPuff(p.x, p.y, k.ps(p.y) * (.6 + p.r * .5));
  const x = k.cx + 10, y = k.cy + 14, top = k.yT - 300;
  for (const [o2, c] of [[-1, '#3a8a2a'], [1, '#5ab84a']]) { const p = new Path2D(); p.moveTo(x - 18 * o2, y); for (let t = 0; t <= 1; t += .025) { const yy = y - t * (y - top), xx = x + Math.sin(t * 11 + o2) * (26 - t * 14) * o2; p.lineTo(xx, yy); } L(p, dk(c, .4), 26 - (o2 > 0) * 6 - 0); L(p, c, 20 - (o2 > 0) * 6); }
  for (let i = 0; i < 16; i++) { const t = .05 + i * .06, yy = y - t * (y - top), xx = x + Math.sin(t * 11) * (26 - t * 14); beanLeaf(xx + (i % 2 ? 10 : -10), yy, 2 - t * 1.1, i % 2 ? -.4 : Math.PI + .4, i % 3 ? '#4aa83a' : '#6ac84a'); }
  for (const [dx, dy, a] of [[-30, -60, 1], [34, -130, -1], [-20, -200, 1], [24, -260, -1]]) L(SP(`M${x + dx * .4},${y + dy} q${a * 22},-14 ${a * 16},-34 q${-a * 9},-9 ${-a * 3},-16`), '#5ab84a', 2.6);
  OBA = () => { g.save(); g.clip(k.shape(.5, .7, 6)); for (let i = 0; i < 4; i++) { const xx = k.cx - 200 + ((T * 14 + i * 110) % 400); g.globalAlpha = .5; F(E(xx, k.cy + (i % 2) * 14, 40, 9), '#ffffff'); } g.restore(); }; } };
OBS.voragine = { draw(k, W) {                                               // un buco tra le nuvole: sotto si vedono campi, fiumi e paesini lontani; il vento ci fa girare le nuvolette attorno
  F(k.shape(1.04, .9), '#c8d4ee'); const hole = k.shape(.86, .9, 4); F(hole, '#6a9a50');
  g.save(); g.clip(hole); seed += 3; for (let i = 0; i < 60; i++) { const x = k.x0 + rr(0, k.x1 - k.x0), y = k.yT + rr(0, k.bot(k.cx) - k.yT + 20); F(SP(`M${x},${y} l${rr(18, 30)},${rr(-4, 2)} l${rr(2, 6)},${rr(8, 12)} l${-rr(18, 30)},${rr(-2, 4)}Z`), ['#8ac060', '#a8c870', '#6a9a4a', '#c8b860', '#7ab050'][i % 5]); }
  L(SP(`M${k.x0},${k.cy} Q${k.cx - 100},${k.cy - 30} ${k.cx},${k.cy + 6} T${k.x1},${k.cy - 10}`), '#5aa8e0', 5); for (let i = 0; i < 5; i++) { const x = k.cx - 180 + i * 90, y = k.cy + 18 - (i % 2) * 22; F(E(x, y, 3, 2), '#f4eee0'); F(PL([x - 3, y - 1, x, y - 4, x + 3, y - 1]), '#c8503a'); }
  const sh = g.createLinearGradient(0, k.yT, 0, k.bot(k.cx)); sh.addColorStop(0, 'rgba(70,90,150,.55)'); sh.addColorStop(.35, 'rgba(200,220,255,.25)'); sh.addColorStop(1, 'rgba(255,255,255,.1)'); g.fillStyle = sh; g.fillRect(k.x0 - 20, k.yT - 20, k.x1 - k.x0 + 40, 300); g.restore();
  for (const [i, p] of k.pts(50, 1.06, .88).entries()) cloudPuff(p.x, p.y, k.ps(p.y) * (.7 + p.r * .5));
  OBA = () => { g.save(); g.clip(k.shape(.86, .9, 4)); for (let i = 0; i < 6; i++) { const a = T * .3 + i, xx = k.cx + Math.cos(a) * (k.x1 - k.x0) * .32, yy = k.cy + Math.sin(a) * 26; g.globalAlpha = .55; F(E(xx, yy, 34, 8), '#ffffff'); } g.restore(); }; } };
OBS.nido = { draw(k, W) {                                                   // il nido d'oro della gallina: nuvola soffice, rametti intrecciati d'oro, uova d'oro che luccicano, piume
  F(k.shape(1.02, .8), '#dfe8fa'); for (const [i, p] of k.pts(40, 1.04, .7).entries()) cloudPuff(p.x, p.y, k.ps(p.y) * (.6 + p.r * .4));
  const x = k.cx, y = k.cy + 8, rx = Math.min(150, (k.x1 - k.x0) * .28), ry = 34;
  V(E(x, y + 6, rx, ry), '#a8782a', x, y + 6, rx, 2); g.save(); g.clip(E(x, y + 6, rx, ry)); for (let i = 0; i < 70; i++) { const a = i * .9, rr2 = (i % 9) / 9; L(SP(`M${x + Math.cos(a) * rx * rr2},${y + 6 + Math.sin(a) * ry * rr2} l${18 * Math.cos(a + 1.2)},${6 * Math.sin(a + 1.2)}`), i % 3 ? '#d8a840' : '#7a5020', 2); } g.restore();
  V(E(x, y - 2, rx * .78, ry * .55), '#7a5020', x, y - 2, rx * .7, 1.4);
  const eggs = [[-60, -10], [-26, -16], [10, -12], [44, -16], [-40, 2], [26, 2], [-6, 0], [62, -2]].filter(([dx]) => Math.abs(dx) < rx * .7);
  for (const [dx, dy] of eggs) { const ex = x + dx, ey = y + dy, eg = SP(`M${ex},${ey - 14} Q${ex + 10},${ey - 12} ${ex + 10},${ey} Q${ex + 8},${ey + 10} ${ex},${ey + 10} Q${ex - 8},${ey + 10} ${ex - 10},${ey} Q${ex - 10},${ey - 12} ${ex},${ey - 14}Z`); V(eg, '#f2c43a', ex, ey, 12, 1.6); F(E(ex - 3, ey - 6, 2.6, 4), 'rgba(255,255,255,.7)'); addLight(ex, ey, 30, 'rgba(255,220,100,.4)'); }
  for (const [dx, dy, a] of [[-rx - 20, 10, -.4], [rx + 10, 16, .5], [-rx * .4, 40, .1]]) { g.save(); g.translate(x + dx, y + dy); g.rotate(a); V(SP('M0,0 Q6,-14 2,-26 Q-4,-14 0,0Z'), '#f4d070', 1, -13, 8, 1); L(SP('M1,0 L2,-24'), '#c89a30', .8); g.restore(); }
  OBA = () => { if (Math.sin(T * 2.4) > .5) for (const [dx, dy] of eggs.slice(0, 3)) { const p = [x + dx + 4, y + dy - 8]; F(SP(`M${p[0]},${p[1] - 5} l1,4 l4,1 l-4,1 l-1,4 l-1,-4 l-4,-1 l4,-1Z`), '#fffbe0', '#ffe080'); } }; } };

// ---------- i mondi: gruppo 6 ----------
WORLDS.nuvole = { name: 'Regno delle Nuvole', seed: 177, ob: ['fagiolo', 'voragine', 'nido'], night: 'rgba(20,24,80,.42)',
  sky: [['#3a8ae8', '#7ab8f4', '#c8e4ff', '#eef6ff'], ['#3a2070', '#b0508a', '#f8907a', '#ffd8a0'], ['#04061c', '#0c1240', '#1a2460', '#2a3478']],
  gr: ['#fbfdff', '#e8eefc', '#cdd8f2', '#a8b6dc'], patch: ['rgba(255,255,255,.5)', 'rgba(120,140,210,.16)'], lane: 'rgba(170,190,240,.22)', bank: '#e8f0ff', rock: '#8a8aa8', rockCap: 'rgba(255,255,255,.95)', grass: '#6ac84a', fg: ['#c8d4f0', '#dce6fa'],
  skyFx(w) { if (TIME === 2) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const x = rr(60, w - 60), y = rr(30, 160); F(E(x, y, 1.6, 1.6), 'rgba(255,250,220,.9)'); } g.restore(); } },
  pfx(t) { for (let i = 0; i < 16; i++) { const x = ((i * 157.3 + t * (10 + i % 4 * 4) - cam * 1.1) % (VW + 200) + VW + 200) % (VW + 200) - 100, y = 330 + ((i * 61) % 200); g.globalAlpha = .18; g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y, 40 + (i % 3) * 14, 6 + (i % 2) * 3, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
    for (let i = 0; i < 14; i++) { const k = (t * .25 + i / 14) % 1, x = ((i * 211) % VW), y = 120 + ((i * 47) % 300) - k * 40; g.fillStyle = `rgba(255,240,170,${.6 * Math.sin(k * Math.PI)})`; g.beginPath(); g.arc(x, y, 1.4, 0, 7); g.fill(); } },
  far(w) { const sea = ridge(250, 40, 120, w); F(sea, atm('#f4f8ff', .35)); shadeClip(sea, 200, 300, 'rgba(255,255,255,.4)', atm('#c8d4f0', .35));       // il mare di nuvole lontano
    for (let i = 0; i < 9; i++) { const x = rr(0, w), y = rr(232, 262), s = rr(1.4, 2.6); cloudPuff(x, y, s, atm('#ffffff', .3), atm('#d0dcf4', .35)); }
    for (const [fx, fy, fs] of [[w * .22, 190, 1], [w * .78, 160, .8]]) { g.save(); g.translate(fx, fy); g.scale(fs, fs); F(SP('M-50,0 Q-40,26 -10,40 Q0,52 10,40 Q40,26 50,0Z'), atm('#a88a6a', .45)); F(SP('M-56,0 Q0,-14 56,0 Q0,10 -56,0Z'), atm('#7ab060', .45)); F(E(-16, -14, 14, 12), atm('#5a9a4a', .45)); F(E(14, -10, 10, 8), atm('#5a9a4a', .45)); F(SP('M20,-4 L24,-40 L28,-4Z'), atm('#e8e0d8', .45)); F(SP('M18,-38 L24,-52 L30,-38Z'), atm('#c8a040', .45)); cloudPuff(-40, 6, .8, atm('#ffffff', .35), atm('#d0dcf4', .4)); g.restore(); }   // isole volanti
    const bx = w * .5; L(SP(`M${bx},300 Q${bx - 20},220 ${bx + 10},150 Q${bx + 30},90 ${bx - 6},20`), atm('#4a9a3a', .4), 9); for (let i = 0; i < 7; i++) { const y = 280 - i * 38; F(E(bx + (i % 2 ? 14 : -14), y, 10, 5, i % 2 ? -.4 : .4), atm('#5ab84a', .4)); } },   // la pianta del fagiolo lontana che sale fino al cielo
  hill(w) { const h1 = ridge(300, 22, 90, w); F(h1, atm('#ffffff', .12)); shadeClip(h1, 280, 330, 'rgba(255,255,255,.6)', atm('#d8e2f6', .1));
    for (let x = 10; x < w; x += rr(50, 110)) cloudPuff(x, rr(298, 312), rr(1.6, 2.6), '#ffffff', '#dfe7f8');
    const h2 = ridge(318, 12, 140, w); F(h2, '#f4f8ff'); rim(h2, 'rgba(255,255,255,.7)', 4); },
  groundFx(w) { for (let i = 0; i < 40; i++) { const x = rr(0, w), y = rr(HOR + 10, H), s = .5 + (y - HOR) / (H - HOR) * 1.4; g.save(); g.globalAlpha = .55; cloudPuff(x, y, s * rr(.8, 1.4), '#ffffff', '#dbe4f6'); g.restore(); }
    for (let i = 0; i < 18; i++) { const x = rr(0, w), y = rr(HOR + 20, H); L(SP(`M${x - 50},${y} Q${x},${y - 8} ${x + 50},${y}`), 'rgba(150,170,220,.22)', 2); } },
  scatter(x, y, s, k, d, inLane) { if (k < .45) { if (!inLane || k < .2) { g.save(); g.globalAlpha = .8; cloudPuff(x, y, s * .45, '#ffffff', '#dbe4f6'); g.restore(); } }
    else if (k < .62 && !inLane) { L(SP(`M${x},${y} Q${x - 3 * s},${y - 8 * s} ${x + 2 * s},${y - 14 * s} q${5 * s},-2 ${3 * s},${-6 * s}`), '#5ab84a', 1.6 * s); beanLeaf(x, y - 6 * s, s * .45, -.3); }
    else if (k < .7 && !inLane) { V(E(x, y - 3 * s, 3.4 * s, 4.4 * s), '#f2c43a', x, y - 3 * s, 4 * s, .8 * s); }
    else if (k < .76 && !inLane) { g.save(); g.translate(x, y); g.rotate(k * 9); V(SP(`M0,0 Q${3 * s},${-6 * s} ${1 * s},${-12 * s} Q${-2 * s},${-6 * s} 0,0Z`), '#f4f0e8', 0, -6 * s, 5 * s, .7 * s); g.restore(); } },
  lair() { lairRock({ rock: '#6a6a8a', hi: 'rgba(255,255,255,.35)', rim: 'rgba(220,230,255,.6)', arch: '#8a8aaa', arch2: '#7a7a9a', glow: [190, 150, 255], teeth: '#eef0ff', fl: 2,   // la tana: roccia della tempesta con la nuvola in testa e la pianta del fagiolo che ci si arrampica
    top: capTop('rgba(250,252,255,.96)', 1),
    deco: () => { L(SP('M-150,40 Q-170,-40 -120,-110 Q-80,-160 -20,-196'), '#3a8a2a', 8); L(SP('M-150,40 Q-170,-40 -120,-110 Q-80,-160 -20,-196'), '#5ab84a', 5); for (let i = 0; i < 6; i++) { const t = i / 6, xx = -150 + t * 130 - Math.sin(t * 3) * 20, yy = 40 - t * 236; beanLeaf(xx, yy, 1.2, i % 2 ? -.6 : Math.PI + .6); }
      for (const [x, y, s] of [[-170, 40, 2.2], [150, 44, 2], [-60, 52, 1.6], [70, 54, 1.8]]) cloudPuff(x, y, s); } }); },
  castle() { castleStd({ st: '#f4f6fc', roof: '#3a6ad8', roof2: '#e8b83a', spire: 1, gate: '#8a6a3a', shield: '#3a6ad8', cap: '#ffffff', flag: '#3a6ad8', flag2: '#e8b83a',   // il castello tra le nuvole: marmo bianco, tetti blu e d'oro, poggia su un banco di nubi
    wallDeco: () => { L(SP('M-90,-62 L114,-62'), '#e8b83a', 3); for (let i = 0; i < 5; i++) { const x = -70 + i * 40; L(SP(`M${x},-46 Q${x + 6},-52 ${x + 12},-46`), '#c8d4f0', 2); } },
    deco: () => { for (const [x, y, s] of [[-170, 46, 2.6], [-90, 56, 2], [0, 60, 2.4], [100, 56, 2.2], [190, 48, 2.6]]) cloudPuff(x, y, s); } }); } };

// ---------- ostacoli: gruppo 7 (Giungla di Mowgli) ----------
function jLeaf(x, y, s, a, c = '#3f9a3a') { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); V(SP('M0,0 Q10,-12 30,-10 Q42,-8 46,0 Q40,6 28,7 Q10,8 0,0Z'), c, 22, -2, 22, 1.2); L(SP('M2,0 Q20,-3 44,0'), dk(c, .3), 1); for (let i = 1; i < 5; i++) L(SP(`M${i * 9},-1 l4,-6 M${i * 9},0 l4,5`), dk(c, .22), .7); g.restore(); }
function palmJ(x, y, s, lean, col = '#3a8a34') {                                  // palma: tronco a anelli che si piega, ciuffo di foglie lunghe, noci di cocco
  const tx = x + lean * s, ty = y - 120 * s; L(SP(`M${x},${y} Q${x + lean * .2 * s},${y - 70 * s} ${tx},${ty}`), '#5a3e24', 9 * s); L(SP(`M${x},${y} Q${x + lean * .2 * s},${y - 70 * s} ${tx},${ty}`), '#8a6a44', 6 * s);
  for (let i = 1; i < 9; i++) { const t = i / 9, px = x + (lean * .2 * 2 * t * (1 - t) + lean * t * t) * s, py = y - (70 * 2 * t * (1 - t) + 120 * t * t) * s; L(SP(`M${px - 3.4 * s},${py} l${6.8 * s},${-1.4 * s}`), '#5a3e24', 1.2 * s); }
  for (const [a, l] of [[-2.9, 1], [-2.3, 1.1], [-1.7, .8], [-1.2, 1.1], [-.5, 1], [.1, .9], [-3.4, .8]]) { const ex = tx + Math.cos(a) * 46 * l * s, ey = ty + Math.sin(a) * 20 * s + 18 * l * s; L(SP(`M${tx},${ty} Q${tx + Math.cos(a) * 26 * l * s},${ty + Math.sin(a) * 30 * s - 6 * s} ${ex},${ey}`), dk(col, .35), 7 * s); L(SP(`M${tx},${ty} Q${tx + Math.cos(a) * 26 * l * s},${ty + Math.sin(a) * 30 * s - 6 * s} ${ex},${ey}`), col, 4.4 * s); }
  for (const [dx, dy] of [[-3, 4], [3, 5], [0, 7]]) V(E(tx + dx * s, ty + dy * s, 3.4 * s, 3.4 * s), '#6a4a2a', tx + dx * s, ty + dy * s, 3 * s, .8 * s); }
function crown(x, y, s, c) { for (const [dx, dy, r] of [[-16, 0, 16], [14, -2, 18], [0, -14, 20], [-6, 6, 14], [10, 8, 14]]) { const p = E(x + dx * s, y + dy * s, r * s, r * s * .86); F(p, c); g.save(); g.clip(p); F(E(x + (dx - r * .3) * s, y + (dy - r * .4) * s, r * .7 * s, r * .5 * s), 'rgba(255,255,200,.16)'); F(E(x + (dx + r * .3) * s, y + (dy + r * .6) * s, r * s, r * .5 * s), 'rgba(0,30,20,.25)'); g.restore(); } }
function jungleTree(x, y, s, c) { V(SP(`M${x - 5 * s},${y} Q${x - 3 * s},${y - 30 * s} ${x - 2 * s},${y - 56 * s} L${x + 3 * s},${y - 56 * s} Q${x + 4 * s},${y - 30 * s} ${x + 6 * s},${y}Z`), '#6a5038', x, y - 28 * s, 12 * s, 1.4 * s); crown(x, y - 64 * s, s * 1.1, c); }
function vineDrop(x, y, len, s = 1, c = '#3a8a34') { L(SP(`M${x},${y} q${4 * s},${len * .5} ${-2 * s},${len}`), dk(c, .3), 2.2 * s); for (let i = 1; i < 6; i++) { const yy = y + len * i / 6, xx = x + Math.sin(i * 1.3) * 2 * s; F(E(xx + (i % 2 ? 3 : -3) * s, yy, 3 * s, 1.6 * s, i % 2 ? .5 : -.5), c); } }
function fern(x, y, s, c = '#3f9a3a') { for (const a of [-2.6, -2.1, -1.6, -1.1, -.6]) { const ex = x + Math.cos(a) * 22 * s, ey = y + Math.sin(a) * 18 * s; L(SP(`M${x},${y} Q${x + Math.cos(a) * 12 * s},${y + Math.sin(a) * 18 * s - 4 * s} ${ex},${ey}`), dk(c, .3), 3 * s); L(SP(`M${x},${y} Q${x + Math.cos(a) * 12 * s},${y + Math.sin(a) * 18 * s - 4 * s} ${ex},${ey}`), c, 1.8 * s); } }
OBS.waingunga = { draw(k, W) {                                              // il fiume Waingunga: acqua verde-bruna, ninfee e fiori di loto, sassi per guadare, un tronco caduto e il coccodrillo che spia con gli occhi fuori dall'acqua
  const few = waterBody(k, W, { bank: '#8a7448', deep: '#2a5a4a', mid: '#4a8a6a', glint: '#f4f8dc' });
  for (const p of few.slice(0, 7)) { const s = k.ps(p.y); g.save(); g.translate(p.x, p.y); g.scale(s, s); V(SP('M0,0 L14,-2 A15,6 0 1 1 13,3Z'), '#4a9a3a', 0, 0, 15, 1.6); if (p.r > .4) { for (let i = 0; i < 7; i++) { g.save(); g.translate(2, -4); g.rotate(-1.6 + i * .5); V(SP('M0,0 Q-3,-6 0,-11 Q3,-6 0,0Z'), i % 2 ? '#f8a8c8' : '#ffd0e0', 0, -5, 4, .9); g.restore(); } F(E(2, -4, 2, 1.6), '#f2c040'); } g.restore(); }
  const st = k.pts(5, .5).sort((a, b) => a.x - b.x); for (const p of st) { const s = k.ps(p.y); boulder(p.x, p.y + 4, s * .9, '#8a8a78', 'rgba(90,160,70,.7)'); }
  const lx = k.cx + (k.x1 - k.cx) * .45, ly = k.cy + 6; g.save(); g.translate(lx, ly); g.rotate(-.12); V(SP('M-70,-8 L60,-10 Q68,-2 60,8 L-70,8 Q-76,0 -70,-8Z'), '#7a5a3a', -4, 0, 60, 2); L(E(62, -1, 5, 8), '#4a3420', 1.6); for (const x of [-40, -6, 30]) L(SP(`M${x},-8 q4,8 0,16`), '#5a4028', 1.2); fern(-50, -6, .8); fern(20, -8, .7); g.restore();
  const cx2 = k.cx - (k.cx - k.x0) * .3, cy2 = k.cy + 10; OBA = ((b) => () => { b(); const dx = Math.sin(T * .3) * 40, yy = cy2 + Math.sin(T * 1.4) * 1.2; g.save(); g.translate(cx2 + dx, yy); F(E(0, 2, 34, 4), 'rgba(20,50,40,.35)'); V(SP('M-28,0 Q-20,-5 -10,-4 L22,-3 Q30,-2 32,0 Q20,2 -28,0Z'), '#4a6a3a', 0, -2, 20, 1.2); for (const x of [-16, -8]) { V(E(x, -5, 3.4, 3), '#5a7a44', x, -5, 3, 1); F(E(x + .6, -5.6, 1.6, 1.4), '#f2d040'); F(E(x + .8, -5.6, .5, 1.2), '#1b1238'); } for (let i = 0; i < 4; i++) F(PL([-2 + i * 6, -3, 1 + i * 6, -7, 4 + i * 6, -3]), '#4a6a3a'); g.restore(); })(OBA); } };
OBS.rovine = { draw(k, W) {                                                 // le Tane Fredde: la città perduta, colonne spezzate, gradini di pietra, la grande testa di pietra mezza sepolta e ricoperta di liane, monete d'oro tra i sassi
  F(k.shape(1.04, 1, 2), 'rgba(20,40,20,.22)'); const ston = '#a8a088', sd = dk(ston, .3);
  const fl = k.shape(.92, .8); F(fl, '#8a8670'); g.save(); g.clip(fl); for (let y = k.yT; y < k.bot(k.cx) + 20; y += 12) for (let x = k.x0 + ((y / 12) % 2) * 14; x < k.x1; x += 28) L(SP(`M${x},${y} l24,0 l0,10`), 'rgba(40,40,30,.3)', 1.4); for (let i = 0; i < 16; i++) { const x = k.x0 + rr(0, k.x1 - k.x0), y = k.yT + rr(0, 60); F(E(x, y, rr(8, 20), rr(3, 6)), 'rgba(80,150,60,.45)'); } g.restore();
  const cols = k.pts(4, .84).sort((a, b) => a.y - b.y);
  for (const [i, p] of cols.entries()) { const s = k.ps(p.y) * 2.2, hh = (30 + (i * 17) % 30) * s; g.save(); g.translate(p.x, p.y + 4); V(SP(`M${-9 * s},0 L${9 * s},0 L${8 * s},${-6 * s} L${-8 * s},${-6 * s}Z`), sd, 0, -3 * s, 9 * s, 1.4); V(SP(`M${-6 * s},${-6 * s} L${6 * s},${-6 * s} L${6 * s},${-hh} L${2 * s},${-hh - 4 * s} L${-1 * s},${-hh + 2 * s} L${-6 * s},${-hh - 3 * s}Z`), ston, 0, -hh / 2, 8 * s, 1.4); for (const x of [-3, 0, 3]) L(SP(`M${x * s},${-8 * s} L${x * s},${-hh + 4 * s}`), 'rgba(60,50,30,.3)', 1); vineDrop(5 * s, -hh, hh * .7, s * .8); g.restore(); }
  const hx = k.cx - 20, hy = k.cy + 14, s = Math.min(1.6, (k.x1 - k.x0) / 300);
  g.save(); g.translate(hx, hy); g.scale(s, s); F(E(4, 4, 62, 10), 'rgba(20,30,20,.35)');
  const head = SP('M-46,4 Q-52,-40 -30,-62 Q0,-80 30,-62 Q52,-40 46,4Z'); V(head, ston, 0, -30, 50, 2); g.save(); g.clip(head);
  F(SP('M-30,-62 Q0,-80 30,-62 L26,-52 Q0,-66 -26,-52Z'), sd); for (let i = 0; i < 7; i++) F(E(-24 + i * 8, -62, 3.4, 4), sd);                        // la corona di pietra
  for (const s2 of [-1, 1]) { F(SP(`M${s2 * 22},-34 Q${s2 * 14},-42 ${s2 * 6},-34 Q${s2 * 14},-30 ${s2 * 22},-34Z`), '#3a3a2a'); L(SP(`M${s2 * 26},-42 Q${s2 * 14},-50 ${s2 * 4},-42`), sd, 2.4); }
  L(SP('M0,-36 L-4,-16 Q0,-12 4,-16'), sd, 2.4); L(SP('M-14,-6 Q0,0 14,-6'), sd, 2.6); L(SP('M-20,-70 L-8,-30 L-16,4'), 'rgba(40,30,20,.45)', 1.6);
  F(SP('M-46,-20 Q-36,-34 -24,-28 Q-30,-12 -46,0Z'), 'rgba(80,150,60,.6)'); F(SP('M46,-40 Q34,-56 20,-60 Q30,-44 46,-26Z'), 'rgba(80,150,60,.55)');
  if (TIME === 2) for (const s2 of [-1, 1]) { glowB(s2 * 14, -34, 8, 'rgba(120,255,140,.6)'); F(E(s2 * 14, -34, 2.4, 1.6), '#b8ffb0'); }
  g.restore(); for (const [x, l] of [[-34, 40], [-10, 30], [20, 46], [38, 26]]) vineDrop(x, -64, l, 1.2, '#4a9a3a'); for (const [x, a] of [[-44, Math.PI + .5], [44, -.4]]) jLeaf(x, 2, .9, a);
  for (const [x, y] of [[-30, 10], [-18, 12], [24, 9], [34, 13]]) { V(E(x, y, 4, 2.2), '#e8b830', x, y, 4, .9); }
  g.restore();
  OBA = () => { if (TIME !== 2 && Math.sin(T * 2.6) > .55) { const p = [hx + 24 * s, hy + 6 * s]; F(SP(`M${p[0]},${p[1] - 5} l1,4 l4,1 l-4,1 l-1,4 l-1,-4 l-4,-1 l4,-1Z`), '#fffbe0', '#ffe080'); } }; } };
OBS.fico = { draw(k, W) {                                                   // il grande fico della giungla: radici aeree che scendono come tende, radici enormi a terra, liane, la Rupe del Consiglio sotto; di notte le lucciole
  F(k.shape(1.04, 1, 2), 'rgba(20,40,20,.25)'); const bk = '#8a6a4a', bd = dk(bk, .3);
  for (const [i, p] of k.pts(26, 1.02, .8).entries()) { const s = k.ps(p.y); if (i % 3) fern(p.x, p.y + 2, s * (1 + p.r * .5)); else jLeaf(p.x, p.y, s * .8, i % 2 ? -2.6 : -.5, '#4aa040'); }
  const x = k.cx + 20, y = k.cy + 12, top = k.yT - 260, wd = Math.min(70, (k.x1 - k.x0) * .14);
  V(SP(`M${x - wd * 1.8},${y + 6} Q${x - wd},${y - 10} ${x - wd * .7},${y - 40} L${x - wd * .5},${top + 60} Q${x},${top + 40} ${x + wd * .5},${top + 60} L${x + wd * .6},${y - 40} Q${x + wd},${y - 10} ${x + wd * 1.9},${y + 8} Q${x},${y + 16} ${x - wd * 1.8},${y + 6}Z`), bk, x - wd * .3, y - 80, wd * 1.4, 3);
  for (const dx of [-.5, -.2, .15, .4]) L(SP(`M${x + dx * wd},${y} Q${x + dx * wd * 1.3},${y - 120} ${x + dx * wd * .9},${top + 60}`), bd, 2.4);
  for (const [dx, a] of [[-1.8, -1], [-1.2, -1], [1.3, 1], [1.9, 1]]) L(SP(`M${x + dx * wd * .5},${y - 20} Q${x + dx * wd * .8},${y - 4} ${x + dx * wd},${y + 8}`), bd, 6);
  crown(x - wd * 1.4, top + 40, 2.4, '#2f7a34'); crown(x + wd * 1.4, top + 30, 2.6, '#2a7030'); crown(x, top, 2.8, '#3a8a3a');
  for (let i = 0; i < 9; i++) { const rx = x - wd * 2.4 + i * wd * .6, ry = top + 70 + (i % 3) * 10; L(SP(`M${rx},${ry} Q${rx + 4},${(ry + y) / 2} ${rx + (i % 2 ? 3 : -3)},${y - 4 - (i % 4) * 14}`), '#8a7458', 2.2); }
  const rk = SP(`M${x - wd * 3.2},${y + 14} Q${x - wd * 3.2},${y - 10} ${x - wd * 2.2},${y - 14} L${x - wd * 1.4},${y - 12} Q${x - wd * 1.2},${y + 6} ${x - wd * 1.4},${y + 16}Z`); V(rk, '#8a8a78', x - wd * 2.2, y, wd, 2); F(SP(`M${x - wd * 3.1},${y - 4} Q${x - wd * 2.4},${y - 16} ${x - wd * 1.5},${y - 10} Q${x - wd * 2.3},${y - 8} ${x - wd * 3.1},${y - 4}Z`), 'rgba(110,170,80,.8)');
  for (const [dx, l] of [[-2, 120], [-1, 150], [1.2, 130], [2.1, 100]]) vineDrop(x + dx * wd, top + 50, l, 1.4, '#3f9a3a');
  OBA = () => { if (TIME === 2 || TIME === 1) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 10; i++) { const a = T * .4 + i * 2.1, fx = x + Math.cos(a) * wd * 2.4, fy = y - 60 + Math.sin(a * 1.3) * 50 - i * 6, b = .5 + .5 * Math.sin(T * 4 + i); F(E(fx, fy, 6, 6), `rgba(200,255,120,${.25 * b})`); F(E(fx, fy, 1.6, 1.6), `rgba(240,255,170,${.9 * b})`); } g.restore(); } }; } };

// ---------- i mondi: gruppo 7 ----------
WORLDS.giungla = { name: 'Giungla di Mowgli', seed: 191, ob: ['waingunga', 'rovine', 'fico'], night: 'rgba(6,30,30,.46)',
  sky: [['#3a94c8', '#78c0cc', '#c4e4c0', '#ecf4d0'], ['#2a1848', '#8a3a68', '#ee7a44', '#ffc86a'], ['#020a10', '#061a26', '#0c2a2e', '#163a36']],
  gr: ['#a8c060', '#6aa040', '#3a7a34', '#1e5228'], patch: ['rgba(255,240,150,.16)', 'rgba(10,40,20,.2)'], lane: 'rgba(210,170,100,.18)', bank: '#8a7448', rock: '#8a8a78', rockCap: 'rgba(90,160,70,.85)', grass: '#3f8a30', fg: ['#0c2814', '#123a1e'],
  skyFx(w) { if (TIME === 2) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const x = rr(60, w - 60), y = rr(30, 150); F(E(x, y, 1.4, 1.4), 'rgba(255,250,220,.85)'); } g.restore(); } },
  pfx(t) { for (let i = 0; i < 12; i++) { const k = (t * .06 + i / 12) % 1, x = ((i * 173.1 - cam * 1.1 + Math.sin(t + i) * 30) % (VW + 100) + VW + 100) % (VW + 100) - 50, y = 80 + k * 520; g.save(); g.translate(x, y); g.rotate(t * 2 + i); g.globalAlpha = .7 * Math.sin(k * Math.PI); g.fillStyle = i % 3 ? '#5aa03a' : '#c8a040'; g.beginPath(); g.ellipse(0, 0, 4, 1.8, 0, 0, 7); g.fill(); g.restore(); }
    if (TIME !== 0) for (let i = 0; i < 18; i++) { const x = ((i * 211.7 + Math.sin(t * .7 + i) * 40 - cam) % VW + VW) % VW, y = 300 + ((i * 53) % 260) + Math.sin(t * 1.3 + i * 2) * 14, b = .5 + .5 * Math.sin(t * 3 + i * 1.7); g.fillStyle = `rgba(200,255,120,${.22 * b})`; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.fillStyle = `rgba(240,255,170,${.9 * b})`; g.beginPath(); g.arc(x, y, 1.6, 0, 7); g.fill(); } },
  far(w) { clouds(w, 5, 50, 170);
    const m1 = ridge(240, 110, 130, w); F(m1, atm('#4a7a6a', .5)); shadeClip(m1, 130, 320, 'rgba(255,255,255,.1)', atm('#6a9a7a', .6));
    const wx = w * .3; F(SP(`M${wx - 8},150 L${wx + 8},150 L${wx + 14},262 L${wx - 14},262Z`), atm('#dff4f0', .35)); for (let i = 0; i < 4; i++) L(SP(`M${wx - 6 + i * 4},152 L${wx - 8 + i * 5},258`), atm('#ffffff', .3), 1.2); F(E(wx, 262, 26, 6), atm('#ffffff', .3));   // la cascata
    for (const [tx, ts] of [[w * .62, 1], [w * .7, .7], [w * .9, .85]]) { g.save(); g.translate(tx, 262); g.scale(ts, ts); const c = atm('#7a7a62', .5); F(SP('M-30,0 L-26,-30 L26,-30 L30,0Z'), c); F(SP('M-22,-30 L-18,-54 L18,-54 L22,-30Z'), c); F(SP('M-14,-54 Q-16,-80 0,-96 Q16,-80 14,-54Z'), c); F(SP('M-1.4,-96 L0,-110 L1.4,-96Z'), c); for (const x of [-40, 40]) F(SP(`M${x - 6},0 L${x - 6},-24 Q${x},-34 ${x + 6},-24 L${x + 6},0Z`), c); g.restore(); }   // le Tane Fredde lontane
    const m2 = ridge(280, 50, 90, w); F(m2, atm('#3a6a4a', .35)); for (let x = 0; x < w; x += rr(24, 50)) crown(x, rr(270, 286), rr(.6, .9), atm('#3a7044', .32));
    g.save(); g.globalAlpha = .45; for (let i = 0; i < 4; i++) F(E(rr(0, w), rr(270, 290), rr(120, 220), 10), atm('#ffffff', .2)); g.restore(); },
  hill(w) { const h1 = ridge(300, 34, 140, w); F(h1, atm('#2f6a3a', .12)); for (let x = 0; x < w; x += rr(30, 64)) crown(x, rr(292, 304), rr(.9, 1.3), mix(atm('#2a6a34', .1), '#4a8a3a', rnd() * .4));
    for (let x = 40; x < w; x += rr(140, 260)) palmJ(x, rr(318, 326), rr(.7, .95), rr(-30, 30), '#3a8a34');
    const h2 = ridge(318, 16, 160, w); F(h2, '#356e36'); rim(h2, TIME === 1 ? 'rgba(255,200,120,.5)' : 'rgba(220,255,180,.28)', 4); for (let x = 20; x < w; x += rr(40, 90)) fern(x, rr(318, 326), rr(.9, 1.3), '#3f8a34'); },
  groundFx(w) { for (let i = 0; i < 24; i++) { const x = rr(0, w), y = rr(HOR + 10, H), s = .6 + (y - HOR) / (H - HOR) * 1.2; g.save(); g.globalAlpha = TIME === 2 ? .05 : .14; F(E(x, y, 70 * s, 14 * s), '#fff4b0'); g.restore(); }   // macchie di sole tra le foglie
    for (let i = 0; i < 70; i++) { const x = rr(0, w), y = rr(HOR + 10, H), s = .5 + (y - HOR) / (H - HOR) * 1.2; g.save(); g.translate(x, y); g.rotate(rr(0, 6)); F(E(0, 0, 4 * s, 1.8 * s), ['#8a7a3a', '#6a8a34', '#a8843a', '#4a7a2a'][i % 4]); g.restore(); } },
  scatter(x, y, s, k, d, inLane) { if (k < .55) { g.strokeStyle = mix('#5aa040', '#2a6a30', d * .7 + rnd() * .3); grassTuft(x, y, s, g.strokeStyle); }
    else if (k < .72 && !inLane) fern(x, y, s * .7, mix('#3f9a3a', '#5ab048', rnd()));
    else if (k < .82 && !inLane) flower(x, y, s, ['#ff5a3a', '#ffa020', '#ff7ab0', '#f8e060'][Math.floor(rnd() * 4)]);
    else if (k < .9 && !inLane) jLeaf(x, y, s * .4, rnd() < .5 ? -2.8 : -.4, '#4a9a3a'); else if (!inLane) boulder(x, y, s * .7, '#8a8a78', 'rgba(90,160,70,.7)'); },
  lair() { lairRock({ rock: '#5a6a5a', hi: 'rgba(220,255,200,.22)', rim: 'rgba(200,255,180,.45)', arch: '#8a8a70', arch2: '#7a7a62', glow: [120, 255, 140], teeth: '#e8e4cc', skull: '#efe8d4',   // la tana: la grotta delle Tane Fredde, roccia muschiosa, liane, il tesoro del re che luccica all'ingresso
    top: () => { F(SP('M-170,-60 Q-150,-170 -96,-196 L-40,-212 L40,-208 Q92,-190 122,-128 Q100,-150 60,-176 Q10,-196 -40,-196 Q-110,-170 -150,-80Z'), 'rgba(70,140,60,.85)'); for (let i = 0; i < 14; i++) F(E(-140 + i * 20, -150 - Math.sin(i / 13 * Math.PI) * 60 + (i % 3) * 10, 12, 6), 'rgba(80,160,70,.7)'); },
    deco: () => { for (const [x, l] of [[-130, 110], [-90, 150], [-40, 120], [30, 90], [110, 120]]) vineDrop(x, -190 + Math.abs(x) * .3, l, 1.6, '#3f9a3a');
      for (const [x, y] of [[40, 40], [60, 44], [92, 42], [112, 46], [76, 48]]) V(E(x, y, 5, 2.6), '#e8b830', x, y, 5, 1); V(E(52, 36, 3, 2.4), '#3ac8a0', 52, 36, 3, .8); V(E(100, 37, 3, 2.4), '#d0203a', 100, 37, 3, .8);
      palmJ(-190, 50, 1.2, -30); for (const [x, y, s] of [[-160, 50, 1.6], [170, 52, 1.4], [-60, 56, 1.1]]) fern(x, y, s); for (const [x, a] of [[180, -.5], [-120, Math.PI + .4]]) jLeaf(x, 46, 1.3, a, '#4aa040'); } }); },
  castle() { castleStd({ st: '#d8c098', roof: '#c8603a', roof2: '#e8b830', spire: 'dome', gate: '#7a4a2a', shield: '#e88a20', cap: '#f4e4c0', flag: '#e88a20', flag2: '#3a9a4a',   // il castello della giungla: tempio di arenaria con le cupole, tetti di terracotta e cupola d'oro, liane sulle mura, palme e banani intorno
    wallDeco: () => { L(SP('M-90,-60 L114,-60'), '#b89060', 4); for (let i = 0; i < 8; i++) F(SP(`M${-84 + i * 26},-60 l6,-8 l6,8Z`), '#c8a070'); for (const [x, l] of [[-80, 50], [-30, 36], [60, 60], [100, 40]]) vineDrop(x, -74, l, 1.2, '#3f9a3a'); },
    deco: () => { palmJ(-200, 46, 1.3, 26); palmJ(220, 50, 1.2, -24); for (const [x, y, s] of [[-150, 50, 1.6], [170, 54, 1.5], [-70, 58, 1.2], [90, 60, 1.3]]) fern(x, y, s); for (const [x, a] of [[-120, -.4], [140, Math.PI + .4]]) jLeaf(x, 52, 1.2, a, '#4aa040'); } }); } };

// ---------- ostacoli: gruppo 8 (Isola degli Oni) ----------
function jPine(x, y, s, c = '#2a5a3a') {                                         // pino giapponese: tronco storto, chiome piatte a nuvoletta
  L(SP(`M${x},${y} Q${x - 10 * s},${y - 30 * s} ${x + 6 * s},${y - 50 * s} Q${x + 18 * s},${y - 64 * s} ${x + 4 * s},${y - 80 * s}`), '#4a3428', 6 * s); L(SP(`M${x},${y} Q${x - 10 * s},${y - 30 * s} ${x + 6 * s},${y - 50 * s} Q${x + 18 * s},${y - 64 * s} ${x + 4 * s},${y - 80 * s}`), '#7a5a40', 3.6 * s);
  for (const [dx, dy, w2] of [[4, -82, 26], [-14, -56, 22], [20, -60, 20], [-4, -36, 16]]) { const p = E(x + dx * s, y + dy * s, w2 * s, 7 * s); F(p, c); g.save(); g.clip(p); F(E(x + dx * s - 4 * s, y + dy * s - 4 * s, w2 * .8 * s, 4 * s), 'rgba(255,255,220,.18)'); g.restore(); } }
function sakura(x, y, s) {                                                        // ciliegio in fiore
  L(SP(`M${x},${y} Q${x + 4 * s},${y - 30 * s} ${x - 4 * s},${y - 50 * s} M${x - 1 * s},${y - 36 * s} Q${x + 14 * s},${y - 44 * s} ${x + 20 * s},${y - 58 * s}`), '#4a3030', 4 * s);
  for (const [dx, dy, r] of [[-8, -58, 16], [12, -62, 15], [2, -72, 14], [22, -54, 11], [-18, -48, 10]]) { const p = E(x + dx * s, y + dy * s, r * s, r * .82 * s); F(p, '#f8b8c8'); g.save(); g.clip(p); F(E(x + (dx - r * .3) * s, y + (dy - r * .4) * s, r * .6 * s, r * .4 * s), 'rgba(255,240,245,.55)'); F(E(x + (dx + r * .3) * s, y + (dy + r * .6) * s, r * s, r * .4 * s), 'rgba(200,90,130,.25)'); g.restore(); } }
function lanternJ(x, y, s, lit = 1) { L(SP(`M${x},${y - 30 * s} L${x},${y - 34 * s}`), '#3a2a20', 1.4 * s); const p = SP(`M${x - 6 * s},${y - 30 * s} Q${x - 9 * s},${y - 20 * s} ${x - 6 * s},${y - 10 * s} L${x + 6 * s},${y - 10 * s} Q${x + 9 * s},${y - 20 * s} ${x + 6 * s},${y - 30 * s}Z`); V(p, '#d8303a', x, y - 20 * s, 8 * s, 1.2 * s); for (const yy of [-24, -16]) L(SP(`M${x - 7.6 * s},${y + yy * s} L${x + 7.6 * s},${y + yy * s}`), 'rgba(60,20,20,.4)', .8 * s); F(SP(`M${x - 5 * s},${y - 10 * s} L${x + 5 * s},${y - 10 * s} L${x + 5 * s},${y - 8 * s} L${x - 5 * s},${y - 8 * s}Z`), '#2a1a1a'); if (lit) { const P = g.getTransform().transformPoint(new DOMPoint(x, y - 20 * s)); addLight(P.x / S, P.y / S, 34 * s, 'rgba(255,120,80,.45)'); } }
function toriiJ(x, y, s, c = '#d8402a') { for (const dx of [-26, 26]) V(SP(`M${x + (dx - 3.4) * s},${y} L${x + (dx - 2.4) * s},${y - 62 * s} L${x + (dx + 2.4) * s},${y - 62 * s} L${x + (dx + 3.4) * s},${y}Z`), c, x + dx * s, y - 30 * s, 5 * s, 1.4 * s);
  V(SP(`M${x - 34 * s},${y - 48 * s} L${x + 34 * s},${y - 48 * s} L${x + 34 * s},${y - 43 * s} L${x - 34 * s},${y - 43 * s}Z`), c, x, y - 46 * s, 34 * s, 1.2 * s);
  V(SP(`M${x - 40 * s},${y - 64 * s} Q${x},${y - 60 * s} ${x + 40 * s},${y - 64 * s} L${x + 38 * s},${y - 58 * s} Q${x},${y - 55 * s} ${x - 38 * s},${y - 58 * s}Z`), '#2a1a1a', x, y - 60 * s, 40 * s, 1.2 * s);
  V(SP(`M${x - 36 * s},${y - 58 * s} L${x + 36 * s},${y - 58 * s} L${x + 36 * s},${y - 54 * s} L${x - 36 * s},${y - 54 * s}Z`), c, x, y - 56 * s, 36 * s, 1 * s); }
OBS.torii = { draw(k, W) {                                                  // il torii nell'acqua: pozza di mare verde-azzurra, il grande portale rosso che ci sta dentro, lanterne di pietra sulla riva
  const few = waterBody(k, W, { bank: '#c8b48a', deep: '#2a6a7a', mid: '#4aa0a0' });
  toriiJ(k.cx + 10, k.cy + 16, Math.min(2.2, (k.x1 - k.x0) / 260));
  g.save(); g.clip(k.shape(.95, .8)); g.globalAlpha = .3; g.translate(0, (k.cy + 16) * 2); g.scale(1, -.5); toriiJ(k.cx + 10, k.cy + 16, Math.min(2.2, (k.x1 - k.x0) / 260)); g.restore();
  for (const [i, p] of k.pts(8, 1.04, .9).entries()) { const s = k.ps(p.y); if (i % 2) { V(SP(`M${p.x - 5 * s},${p.y} L${p.x + 5 * s},${p.y} L${p.x + 4 * s},${p.y - 4 * s} L${p.x + 7 * s},${p.y - 6 * s} L${p.x + 6 * s},${p.y - 14 * s} L${p.x - 6 * s},${p.y - 14 * s} L${p.x - 7 * s},${p.y - 6 * s} L${p.x - 4 * s},${p.y - 4 * s}Z`), '#a8a898', p.x, p.y - 7 * s, 7 * s, 1.2 * s); V(SP(`M${p.x - 9 * s},${p.y - 14 * s} L${p.x},${p.y - 20 * s} L${p.x + 9 * s},${p.y - 14 * s}Z`), '#8a8a7a', p.x, p.y - 16 * s, 8 * s, 1); F(E(p.x, p.y - 9 * s, 2 * s, 2 * s), TIME === 2 ? '#ffd080' : '#3a3a30'); } else boulder(p.x, p.y + 2, s * .8, '#8a8a7a', 'rgba(90,150,80,.6)'); } } };
OBS.sakura = { draw(k, W) {                                                 // il viale dei ciliegi: sentiero di pietre piatte, ciliegi in fiore, petali per terra, lanterne rosse
  F(k.shape(1.02, 1, 2), 'rgba(40,20,30,.18)'); const fl = k.shape(.95, .8); F(fl, '#d8c8a8'); g.save(); g.clip(fl); for (let i = 0; i < 60; i++) F(E(k.x0 + rr(0, k.x1 - k.x0), k.yT + rr(0, 80), rr(1.4, 3), rr(1, 2)), ['#f8b8c8', '#ffd8e0', '#f0a0b8'][i % 3]); g.restore();
  for (let i = 0; i < 9; i++) { const t = i / 8, x = k.x0 + 30 + t * (k.x1 - k.x0 - 60), y = k.cy + Math.sin(t * 5) * 8; V(E(x, y, 16, 6), '#a8a098', x, y, 16, 1.2); }
  const ts = k.pts(7, 1, .7).sort((a, b) => a.y - b.y); for (const p of ts) sakura(p.x, p.y + 4, k.ps(p.y) * 1.5);
  for (const [dx, dy] of [[-.4, 10], [.38, 12]]) lanternJ(k.cx + (k.x1 - k.x0) * dx, k.cy + dy + 10, 1.6);
  OBA = () => { for (let i = 0; i < 14; i++) { const a = (T * .3 + i / 14) % 1, x = k.x0 + ((i * 97) % (k.x1 - k.x0)) + Math.sin(T * 2 + i) * 14, y = k.yT - 60 + a * 120; g.save(); g.translate(x, y); g.rotate(T * 3 + i); g.globalAlpha = Math.sin(a * Math.PI) * .9; F(E(0, 0, 3, 1.6), '#ffc8d8'); g.restore(); } }; } };
OBS.onsen = { draw(k, W) {                                                  // la sorgente calda del vulcano: acqua lattiginosa che fuma, rocce scure, una scimmia di pietra, il vapore che sale
  const few = waterBody(k, W, { bank: '#6a6060', deep: '#5a9aa8', mid: '#a8d8d8', glint: '#ffffff' });
  for (const [i, p] of k.pts(26, 1.03, .9).entries()) { const s = k.ps(p.y); boulder(p.x, p.y + 2, s * (.8 + p.r * .5), '#5a5258', i % 4 ? null : 'rgba(255,255,255,.5)'); }
  const sx = k.cx + (k.x1 - k.cx) * .5, sy = k.cy - 2; g.save(); g.translate(sx, sy); g.scale(1.4, 1.4); V(SP('M-10,4 Q-12,-10 -4,-14 Q-8,-22 0,-24 Q8,-22 4,-14 Q12,-10 10,4Z'), '#8a8a80', 0, -8, 12, 1.4); F(E(0, -19, 3.6, 3), '#a8a8a0'); F(E(-1.4, -19.6, .8, .8), '#3a3a30'); F(E(1.4, -19.6, .8, .8), '#3a3a30'); g.restore();
  OBA = ((b) => () => { b(); g.save(); for (let i = 0; i < 10; i++) { const a = (T * .25 + i / 10) % 1, x = k.cx - 160 + ((i * 53) % 320) + Math.sin(T + i) * 10, y = k.cy - a * 110; g.globalAlpha = .35 * Math.sin(a * Math.PI); F(E(x, y, 18 + a * 26, 10 + a * 12), '#ffffff'); } g.restore(); })(OBA); } };

// ---------- i mondi: gruppo 8 ----------
WORLDS.oni = { name: 'Isola degli Oni', seed: 203, ob: ['torii', 'sakura', 'onsen'], night: 'rgba(20,20,70,.44)',
  sky: [['#2a7ad0', '#6ab0e8', '#c8e4f4', '#f4f0e0'], ['#2a1840', '#a03a5a', '#f86a3a', '#ffc070'], ['#040418', '#0c1236', '#1a2050', '#2a2a5a']],
  gr: ['#e8d8a8', '#a8b870', '#5a8a4a', '#2a5a34'], patch: ['rgba(255,240,180,.2)', 'rgba(30,40,30,.18)'], lane: 'rgba(210,180,120,.2)', bank: '#c8b48a', rock: '#6a6260', rockCap: 'rgba(90,150,80,.8)', grass: '#4a8a3a', fg: ['#1a2a24', '#22362c'],
  skyFx(w) { if (TIME === 1) { F(E(w * .62, 210, 46, 46), 'rgba(255,90,60,.85)'); } if (TIME === 2) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) F(E(rr(60, w - 60), rr(30, 150), 1.4, 1.4), 'rgba(255,250,220,.85)'); g.restore(); } },
  pfx(t) { for (let i = 0; i < 16; i++) { const k = (t * .05 + i / 16) % 1, x = ((i * 191.3 - cam * 1.1 + Math.sin(t * .8 + i) * 40) % (VW + 100) + VW + 100) % (VW + 100) - 50, y = 60 + k * 560; g.save(); g.translate(x, y); g.rotate(t * 2.4 + i); g.globalAlpha = .8 * Math.sin(k * Math.PI); g.fillStyle = i % 3 ? '#ffc0d0' : '#ffe0e8'; g.beginPath(); g.ellipse(0, 0, 3.4, 1.8, 0, 0, 7); g.fill(); g.restore(); } },
  far(w) { clouds(w, 6, 50, 170);
    const sea = new Path2D(); sea.rect(-20, 250, w + 40, 120); const sg = g.createLinearGradient(0, 250, 0, 330); sg.addColorStop(0, atm('#3a8ab8', .4)); sg.addColorStop(1, atm('#2a6a98', .2)); g.fillStyle = sg; g.fill(sea);   // il mare
    for (let i = 0; i < 26; i++) { const x = rr(0, w), y = rr(256, 300); L(SP(`M${x},${y} l${rr(10, 30)},0`), atm('#ffffff', .4), 1.4); }
    const vx = w * .7; F(SP(`M${vx - 220},262 L${vx - 50},120 Q${vx},104 ${vx + 50},120 L${vx + 230},262Z`), atm('#4a3a4a', .45)); F(SP(`M${vx - 50},120 Q${vx},104 ${vx + 50},120 L${vx + 34},134 Q${vx},120 ${vx - 34},134Z`), atm('#ff6a3a', .35));   // il vulcano dell'isola degli Oni
    g.save(); g.globalAlpha = .5; for (let i = 0; i < 4; i++) F(E(vx + i * 14, 96 - i * 22, 20 + i * 8, 12 + i * 4), atm('#6a6070', .4)); g.restore();
    for (const [px, ps] of [[w * .18, 1], [w * .26, .7]]) { g.save(); g.translate(px, 262); g.scale(ps, ps); const c = atm('#5a4a5a', .45); F(SP('M-6,0 L-6,-90 L6,-90 L6,0Z'), c); for (let i = 0; i < 4; i++) { const y = -18 - i * 20, ww = 30 - i * 5; F(SP(`M${-ww},${y} Q0,${y - 8} ${ww},${y} L${ww - 6},${y - 4} L${-ww + 6},${y - 4}Z`), c); } F(SP('M-1,-90 L0,-110 L1,-90Z'), c); g.restore(); }   // le pagode lontane
    for (const [ix, iw] of [[w * .42, 60], [w * .05, 90], [w * .95, 70]]) F(SP(`M${ix - iw},262 Q${ix - iw * .4},${262 - iw * .5} ${ix},${262 - iw * .55} Q${ix + iw * .5},${262 - iw * .4} ${ix + iw},262Z`), atm('#3a5a4a', .45)); },
  hill(w) { const h1 = ridge(300, 30, 150, w); F(h1, atm('#3a6a4a', .15)); for (let x = 10; x < w; x += rr(60, 120)) { if (rnd() < .6) jPine(x, rr(300, 312), rr(.7, 1), atm('#2a5a3a', .12)); else sakura(x, rr(302, 314), rr(.8, 1.1)); }
    const h2 = ridge(318, 14, 160, w); F(h2, '#4a7a44'); rim(h2, TIME === 1 ? 'rgba(255,190,120,.5)' : 'rgba(255,255,220,.3)', 4); for (let x = 30; x < w; x += rr(100, 200)) jPine(x, rr(318, 326), rr(.9, 1.2), '#2a5a3a'); },
  groundFx(w) { for (let i = 0; i < 50; i++) { const x = rr(0, w), y = rr(HOR + 10, H), s = .5 + (y - HOR) / (H - HOR) * 1.2; g.save(); g.translate(x, y); g.rotate(rr(0, 6)); F(E(0, 0, 3 * s, 1.6 * s), ['#f8b8c8', '#ffd8e0', '#e8a0b0'][i % 3]); g.restore(); } },
  scatter(x, y, s, k, d, inLane) { if (k < .55) { g.strokeStyle = mix('#7ab050', '#3a6a34', d * .7 + rnd() * .3); grassTuft(x, y, s, g.strokeStyle); }
    else if (k < .7 && !inLane) boulder(x, y, s * .7, '#6a6260', 'rgba(90,150,80,.6)'); else if (k < .82 && !inLane) flower(x, y, s, ['#f8b8c8', '#ffffff', '#ff7a5a'][Math.floor(rnd() * 3)]);
    else if (k < .88 && !inLane) { V(SP(`M${x - 6 * s},${y} Q${x},${y - 6 * s} ${x + 6 * s},${y}Z`), '#e8d0b0', x, y - 2 * s, 6 * s, .8 * s); L(SP(`M${x - 3 * s},${y - 1} L${x},${y - 4 * s} L${x + 3 * s},${y - 1}`), '#c8a890', .8 * s); } },   // conchiglie
  lair() { lairRock({ rock: '#4a3a40', hi: 'rgba(255,180,140,.22)', rim: 'rgba(255,140,90,.5)', arch: '#8a2a2a', arch2: '#6a2a2a', glow: [255, 110, 50], teeth: '#f4ecd8', skull: '#e8443a',   // la tana degli Oni: roccia vulcanica nera, lava nelle crepe, arco rosso laccato, lanterne rosse, mazze di ferro appoggiate
    top: () => { for (const p of ['M-90,-160 L-70,-90 L-110,-20', 'M-20,-168 L-10,-110 L-50,-60', 'M40,-170 L60,-120']) L(SP(p), 'rgba(255,110,50,.75)', 2.4); },
    deco: () => { for (const [x, y] of [[-120, 50], [176, 52]]) lanternJ(x, y - 30, 2.2);
      for (const [x, a] of [[-90, -.25], [-60, .2]]) { g.save(); g.translate(x, 48); g.rotate(a); V(SP('M-3,0 L-3,-14 Q-7,-50 -5,-60 L5,-60 Q7,-50 3,-14 L3,0Z'), '#4a4a5a', 0, -30, 26, 1.6); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) V(PL([s * 5, -18 - i * 11, s * 8, -21 - i * 11, s * 5, -24 - i * 11]), '#c8c8d8', s * 6, -21 - i * 11, 3, .8); g.restore(); }
      for (const [x, y] of [[40, 40], [62, 44], [94, 42], [116, 46]]) V(E(x, y, 5, 2.6), '#e8b830', x, y, 5, 1); jPine(-200, 50, 1.4); } }); },
  castle() {                                                                // il castello è la nave di Momotaro ancorata alla spiaggia: scafo di legno, grande vela con la pesca, stendardi, lanterne, onde intorno
    F(E(0, 30, 220, 30), 'rgba(16,10,40,.4)'); g.save(); g.scale(-1, 1);                   // la prua guarda verso l'isola (a sinistra)
    const sea = SP('M-230,20 Q-120,6 0,16 Q120,4 240,18 L240,60 L-230,60Z'); F(sea, '#3a8ab0'); g.save(); g.clip(sea); for (let i = 0; i < 10; i++) L(SP(`M${-220 + i * 48},${26 + (i % 2) * 8} q12,-6 24,0`), 'rgba(255,255,255,.6)', 2); g.restore();
    L(SP('M-30,-250 L-30,6'), '#4a3020', 8); L(SP('M-30,-250 L-30,6'), '#7a5030', 5);                                      // l'albero
    const sail = SP('M-120,-236 Q-30,-246 64,-236 L58,-90 Q-30,-80 -114,-90Z'); V(sail, '#f4ecd8', -28, -164, 90, 3); g.save(); g.clip(sail); for (const x of [-90, -60, -2, 30]) L(SP(`M${x},-240 L${x - 2},-80`), 'rgba(120,100,70,.35)', 2);
    const pr = 36, py = -164, px = -28; V(SP(`M${px},${py + pr} Q${px - pr * 1.2},${py + pr * .2} ${px - pr * .6},${py - pr * .6} Q${px},${py - pr * .9} ${px},${py - pr * 1.3} Q${px},${py - pr * .9} ${px + pr * .6},${py - pr * .6} Q${px + pr * 1.2},${py + pr * .2} ${px},${py + pr}Z`), '#ff9aa8', px, py, pr, 3); F(SP(`M${px},${py - pr * 1.2} q${pr * .9},${-pr * .5} ${pr * 1.3},${-pr * .1} q${-pr * .6},${pr * .5} ${-pr * 1.3},${pr * .1}Z`), '#5aa84a'); g.restore();
    L(SP('M-124,-238 L68,-238'), '#4a3020', 5); L(SP('M-118,-88 L62,-88'), '#4a3020', 4);
    const hull = SP('M-200,-40 L180,-50 Q200,-52 196,-36 L160,20 Q0,30 -160,20 Q-210,-20 -200,-40Z'); V(hull, '#8a5a34', -6, -14, 180, 3); g.save(); g.clip(hull);
    for (const y of [-30, -14, 2]) L(SP(`M-210,${y} Q0,${y + 8} 200,${y - 4}`), '#5a3a20', 2.4); F(SP('M-210,-46 L200,-56 L200,-38 Q0,-30 -210,-28Z'), '#c8302a'); for (let i = 0; i < 8; i++) V(E(-150 + i * 42, -38, 5, 5), '#e8b830', -150 + i * 42, -38, 5, 1); g.restore();
    V(SP('M150,-50 Q186,-80 204,-74 Q196,-56 178,-50Z'), '#8a5a34', 180, -62, 20, 2.4);                                    // la prua
    V(SP('M60,-46 L60,-110 L130,-110 L130,-48Z'), '#c8a070', 95, -78, 40, 2.4); V(SP('M52,-110 Q95,-130 138,-110Z'), '#2a3a4a', 95, -116, 40, 2);   // la cabina
    for (const x of [74, 112]) { const wn = SP(`M${x - 8},-96 L${x + 8},-96 L${x + 8},-80 L${x - 8},-80Z`); F(wn, '#ffd27a', '#ffb040'); L(wn, '#3a2a1a', 1.6); addLight(CX - x, BASE - 88, 34); }
    for (const [x, h, c] of [[-150, 120, '#f4ecd8'], [150, 140, '#d8303a']]) { L(SP(`M${x},-44 L${x},${-44 - h}`), '#3a2a20', 3); V(SP(`M${x},${-40 - h} L${x - 22},${-40 - h} L${x - 22},${-4 - h} L${x},${-4 - h}Z`), c, x - 11, -22 - h, 14, 1.6); }   // gli stendardi
    lanternJ(-176, -40, 1.8); lanternJ(170, -52, 1.8);
    addFlag(CX + 30, BASE - 250 - 6, '#d8303a');
    for (const [x, y] of [[-200, 46], [200, 48]]) { L(SP(`M${x - 30},${y} q15,-10 30,0 q15,-10 30,0`), 'rgba(255,255,255,.7)', 3); } g.restore(); } };

// --- i mondi nel gioco: lo sfondo si disegna una volta per ogni ora del giorno; tana e castello in fogli a parte (così tremano, sprofondano, si girano) ---
const NW_SX = 860 / 980;                                                     // 1 unità del prototipo = 0,8776 unità del gioco (tana→castello: 980 → 860)
let NWS = null, OBK = null, OBSD = 0, LO = [0, 0];
function nwApply(P) { ({ LX, CX, WW, VW, G0, HOR, BASE, DY, OY, H, S } = P); WORLD = P.th; OBK = P.ob; OBSD = P.sd || 0; }
function nwGround(w) {                                                       // il terreno del prototipo, senza tana e castello
  const W = WD();
  const gg = g.createLinearGradient(0, HOR, 0, H); W.gr.forEach((c, i) => gg.addColorStop([0, .16, .55, 1][i], c)); g.fillStyle = gg; g.fillRect(0, HOR, w, H - HOR);
  const pat = []; for (let i = 0; i < 12; i++) pat.push([rr(0, w), rr(G0 - 32, G0 + DY), rr(90, 190), i % 3 ? W.patch[0] : W.patch[1]]);   // le macchie d'ombra del prato: si decidono qui...
  if (W.groundFx) W.groundFx(w);
  OBG = { inside: () => false }; if (OBK && OBS[OBK]) { obGeo(); OBS[OBK].draw(OBG, W); }
  for (const [x, y, r, col] of pat) { if (OBG.inside(x, y, 1.25)) continue;   // ...e si stendono dopo l'ostacolo, così il suo bordo non le taglia (quelle sopra l'ostacolo no)
    const p = g.createRadialGradient(x, y, 0, x, y, r); p.addColorStop(0, col); p.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(0, y * .62); g.scale(1, .38); g.fillStyle = p; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }
  const items = []; for (let i = 0; i < 300 * w / 1300; i++) items.push([rr(0, w), HOR + 6 + Math.pow(rnd(), 1.4) * (H - HOR - 10), rnd()]);
  items.sort((a, b) => a[1] - b[1]);
  for (const [x, y, k] of items) { const d = (y - HOR) / (H - HOR), s = .35 + d * 1.1, pT = G0 + .78 * DEP(x, 0) * DY - 8, inLane = (y > pT && y < pT + .22 * DY + 22) || OBG.inside(x, y, 1.12) || (x < LX + 190 && y < BASE + 70) || (x > CX - 190 && y < BASE + 70);
    W.scatter(x, y, s, k, d, inLane); }
}
const nwFree = st => { for (const t in NW_MIX) { const m = NW_MIX[t]; if (st.sets.some(z => z && [z.bg, z.lair, z.castle].some(c => c === m.A || c === m.B))) { m.cv.width = m.cv.height = 0; delete NW_MIX[t]; } }   // anche i fogli già fusi di quel mondo
  for (const z of st.sets) if (z) for (const c of [z.bg, z.lair, z.castle]) c.width = c.height = 0; };
const nwSnap = () => ({ g, RAW, TIME, seed, LIGHTS, FLAMES, FLAGS, OBA, LITOK, S, H, WW, VW, HOR, LX, CX, BASE, G0, DY, OY });
const nwPut = o => { g = o.g; RAW = o.RAW; TIME = o.TIME; seed = o.seed; LIGHTS = o.LIGHTS; FLAMES = o.FLAMES; FLAGS = o.FLAGS; OBA = o.OBA; LITOK = o.LITOK; S = o.S; H = o.H; WW = o.WW; VW = o.VW; HOR = o.HOR; LX = o.LX; CX = o.CX; BASE = o.BASE; G0 = o.G0; DY = o.DY; OY = o.OY; };
function* nwPause(st) { st.mine = nwSnap(); nwPut(st.outer); yield; st.outer = nwSnap(); nwApply(st.P); nwPut(st.mine); }   // pausa: il gioco ritrova tutto com'era, poi si riprende da qui
function nwGrade(cv, t, opaque) {                                            // il colore dell'ora «cotto» nello sfondo una volta sola (soft-light): caldo di giorno, arancio-rosa al tramonto, freddo grigio-verde di notte
  const G = [['255,205,135', .22], ['255,100,70', .38], ['45,75,95', .36]][t]; if (!G || !cv || !cv.width) return;
  const x = cv.getContext('2d'); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); let keep = null;
  if (!opaque) { keep = document.createElement('canvas'); keep.width = cv.width; keep.height = cv.height; keep.getContext('2d').drawImage(cv, 0, 0); }
  x.globalCompositeOperation = 'soft-light'; x.fillStyle = `rgba(${G[0]},${G[1]})`; x.fillRect(0, 0, cv.width, cv.height);
  if (t === 1) { const gg = x.createLinearGradient(0, cv.height * .45, 0, cv.height); gg.addColorStop(0, 'rgba(90,40,120,0)'); gg.addColorStop(1, 'rgba(90,40,120,.34)'); x.fillStyle = gg; x.fillRect(0, 0, cv.width, cv.height); }   // ombre viola in basso
  if (keep) { x.globalCompositeOperation = 'destination-in'; x.drawImage(keep, 0, 0); keep.width = keep.height = 0; }
  x.restore();
}
function* nwBuildG(t, P) {                                                   // costruisce giorno, tramonto o notte a pezzi (un livello alla volta)
  const st = { outer: nwSnap(), P }; nwApply(P); TIME = t; const W = WD(); seed = W.seed || 7; LIGHTS = []; FLAMES = []; FLAGS = []; OBA = null; RAW = 1;
  try {
    const sky = layer(WW, skyLayer, 0); yield* nwPause(st); LITOK = 0; const far = layer(WW, w => W.far(w)); yield* nwPause(st); const hill = layer(WW, w => W.hill(w)); LITOK = 1; yield* nwPause(st);
    const gr = layer(WW, nwGround); yield* nwPause(st);
    const bg = document.createElement('canvas'); bg.width = sky.width; bg.height = sky.height; g = bg.getContext('2d'); g.scale(S, S); g.translate(0, -OY);
    for (const c of [sky, far, hill]) g.drawImage(c, 0, OY, WW, H - OY);
    const hzc = hex(W.sky[t][3]).join(','), hz = g.createLinearGradient(0, 210, 0, HOR + 30); hz.addColorStop(0, `rgba(${hzc},0)`); hz.addColorStop(.8, `rgba(${hzc},${t === 2 ? .2 : .36})`); hz.addColorStop(1, `rgba(${hzc},0)`); g.fillStyle = hz; g.fillRect(0, 200, WW, 160);
    g.drawImage(gr, 0, OY, WW, H - OY);
    for (const c of [sky, far, hill, gr]) c.width = c.height = 0;
    nwGrade(bg, t, true);
    yield* nwPause(st);
    const n0 = [LIGHTS.length, FLAMES.length, FLAGS.length];
    const S0 = S; S = Math.min(3, S * (P.spr || 1));                     // tana e castello si possono ingrandire: più definiti
    const lair = layer(WW, () => { g.save(); g.translate(LX, BASE); W.lair(); g.restore(); }, 1, [LX - 290, BASE - 420, LX + 330, BASE + 130]);
    yield* nwPause(st);
    const n1 = [LIGHTS.length, FLAMES.length, FLAGS.length];
    const castle = layer(WW, () => { g.save(); g.translate(CX, BASE); W.castle(); g.restore(); }, 1, [CX - 310, BASE - 660, CX + 330, BASE + 130]);
    S = S0; nwGrade(lair, t, false); nwGrade(castle, t, false);
    [LIGHTS, FLAMES, FLAGS].forEach((arr, j) => { for (let i = n0[j]; i < arr.length; i++) arr[i].own = i < n1[j] ? 'L' : 'C'; });
    return { bg, lair, castle, lights: LIGHTS, flames: FLAMES, flags: FLAGS, oba: OBA };
  } finally { const o = st.outer, keep = [LIGHTS, FLAMES, FLAGS, OBA]; nwPut(o); [LIGHTS, FLAMES, FLAGS, OBA] = keep; }   // luci, fiamme e bandiere restano quelle appena fatte, come prima
}
function nwBuild(t, P = NWS.P) { const it = nwBuildG(t, P); let r; while (!(r = it.next()).done); return r.value; }   // tutto in una volta (serve per il primo disegno)
const nwKey = v => [v.th, v.ob, v.sd || 0, Math.round(v.l), Math.round(v.r), Math.round(v.t), Math.round(v.b), Math.round(v.dy), Math.round(v.px * 100), Math.round((v.spr || 1) * 20)].join('|');
function nwMake(v, key) {                                                   // un mondo nuovo, ancora da disegnare
  const LXn = (70 - v.l) / NW_SX, ww = (v.r - v.l) / NW_SX;
  const P = { th: v.th, ob: v.ob, sd: v.sd || 0, LX: LXn, CX: LXn + 980, WW: ww, VW: ww, G0: 372, HOR: 318, BASE: 400, DY: Math.max(60, v.dy / NW_SX), OY: Math.min(0, 372 + v.t / NW_SX), H: Math.max(560, 372 + v.b / NW_SX), S: Math.min(2.2, v.px * NW_SX), spr: v.spr || 1, l: v.l };
  const fg = []; { let sd = 99; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let x = -40; x < ww + 120; x += 60 + r() * 110) fg.push([x, r(), r()]); }
  return { key, P, sets: [null, null, null], fg, ow: { L: [], C: [] } };
}
const nwFirst = p => p < .25 ? 0 : p < .75 ? 1 : 2;
function nwEnsure(v) {                                                       // v: mondo, ostacolo e riquadro visibile (in unità del gioco)
  if (!WORLDS[v.th]) return false;
  const key = nwKey(v);
  if (NWS && NWS.key === key) return true;
  if (NWS) { clearTimeout(NWS.tm); NWS.run = null; }
  let hit = NW_KEEP.find(z => z.key === key);                                  // già fatto poco fa (per esempio tornando al menu): si riusa
  if (hit) NW_KEEP.splice(NW_KEEP.indexOf(hit), 1);
  else if (NW_PREP && NW_PREP.key === key) { hit = NW_PREP; clearTimeout(hit.tm); hit.run = null; NW_PREP = null; }   // preparato mentre sceglievi la squadra
  if (NWS && NWS !== hit) nwKeep(NWS);
  NWS = hit || nwMake(v, key);
  NWS.first = nwFirst(v.p);
  if (!v.lazy && NWS.sets.some(z => !z)) { NWS.run = null; for (const i of [NWS.first, 0, 1, 2]) if (!NWS.sets[i]) NWS.sets[i] = nwBuild(i, NWS.P); }   // tutti e tre i momenti del giorno subito: dopo, in battaglia, niente pezzi che arrivano e niente scatti (all'apertura invece a pezzi, dietro la copertina)
  nwMore(NWS);
  return true;
}
let NW_PREP = null;
function nwPrep(v) {                                                         // prepara in anticipo, a pezzi, un mondo che servirà tra poco (la battaglia)
  if (!WORLDS[v.th]) return; const key = nwKey(v);
  if ((NWS && NWS.key === key) || NW_KEEP.some(z => z.key === key) || (NW_PREP && NW_PREP.key === key)) return;
  if (NW_PREP) clearTimeout(NW_PREP.tm);
  const me = NW_PREP = nwMake(v, key), f = nwFirst(v.p), order = [f, ...[0, 1, 2].filter(i => i !== f)];
  const step = () => {
    if (NW_PREP !== me) return;
    if (typeof inputBusy === 'function' && inputBusy()) { me.tm = setTimeout(step, 100); return; }   // hai appena toccato: prima rispondo a te
    if (!me.run) { const i = order.find(j => !me.sets[j]); if (i == null) { NW_PREP = null; nwKeep(me); return; } me.run = { i, it: nwBuildG(i, me.P) }; }
    const r = me.run.it.next(); if (r.done) { me.sets[me.run.i] = r.value; me.run = null; }
    me.tm = setTimeout(step, 30);
  };
  me.tm = setTimeout(step, 30);
}
const NW_KEEP = [];                                                          // gli ultimi mondi lasciati, per tornarci senza rifarli
function nwKeep(st) { NW_KEEP.unshift(st); while (NW_KEEP.length > 2) nwFree(NW_KEEP.pop()); }   // al massimo gli ultimi due (memoria del telefono)
function nwMore(me) {                                                        // gli altri momenti del giorno: un pezzo ogni 30 ms, senza bloccare
  const step = () => {
    if (NWS !== me) return;
    if (typeof inputBusy === 'function' && inputBusy()) { me.tm = setTimeout(step, 100); return; }   // hai appena toccato: prima rispondo a te
    if (!me.run) { const i = [me.first ?? 0, 0, 1, 2].find(j => !me.sets[j]); if (i == null) return; me.run = { i, it: nwBuildG(i, me.P) }; }
    const r = me.run.it.next(); if (r.done) { me.sets[me.run.i] = r.value; me.run = null; }
    me.tm = setTimeout(step, 30);
  };
  clearTimeout(me.tm); me.run = null; me.tm = setTimeout(step, me.sets.some(Boolean) ? 60 : 0);
}
function nwFinish(ms) {                                                       // all'apertura, dietro la copertina col drago: si finisce di preparare il mondo, ms alla volta
  const me = NWS; if (!me) return false; clearTimeout(me.tm); const t0 = performance.now();
  while (performance.now() - t0 < ms) {
    if (!me.run) { const i = [me.first ?? 0, 0, 1, 2].find(j => !me.sets[j]); if (i == null) return true; me.run = { i, it: nwBuildG(i, me.P) }; }
    const r = me.run.it.next(); if (r.done) { me.sets[me.run.i] = r.value; me.run = null; }
  }
  return !me.sets.some(z => !z);
}
function nwW(p) {                                                            // quanto pesa giorno, tramonto e notte (sfuma tra due)
  const w = [0, 0, 0]; if (p < .5) { const f = ease(Math.max(0, p) / .5); w[0] = 1 - f; w[1] = f; } else { const f = ease(Math.min(1, (p - .5) / .5)); w[1] = 1 - f; w[2] = f; }
  for (let i = 0; i < 3; i++) if (w[i] > 0 && !NWS.sets[i]) { const j = [i - 1, i + 1, i - 2, i + 2].find(j => j >= 0 && j < 3 && NWS.sets[j]); if (j != null) w[j] += w[i]; w[i] = 0; }
  return w;
}
const NW_MIX = {};                                                            // giorno+tramonto o tramonto+notte già fusi in un foglio solo: si rifà solo quando la sfumatura cambia di un passo (1/40)
function nwBlend(c, wts, pick, draw, tag) {
  const idx = [0, 1, 2].filter(i => wts[i] > .002 && NWS.sets[i]); if (!idx.length) return;
  const a0 = c.globalAlpha;
  if (idx[1] != null && tag) {                                               // due momenti insieme: prima si incollavano due fogli grandi a ogni fotogramma, ora uno
    const A = pick(NWS.sets[idx[0]]), B = pick(NWS.sets[idx[1]]), q = Math.round(wts[idx[1]] * 40) / 40; let m = NW_MIX[tag];
    if (!m || m.A !== A || m.B !== B || m.q !== q) {
      if (!m || m.A !== A || m.B !== B) { if (m) m.cv.width = m.cv.height = 0; m = NW_MIX[tag] = { cv: document.createElement('canvas') }; m.cv.width = A.width; m.cv.height = A.height; m.x = m.cv.getContext('2d'); m.cv.box = A.box; }
      m.A = A; m.B = B; m.q = q; const x = m.x; x.globalAlpha = 1; x.clearRect(0, 0, m.cv.width, m.cv.height); x.drawImage(A, 0, 0); x.globalAlpha = q; x.drawImage(B, 0, 0, m.cv.width, m.cv.height); x.globalAlpha = 1;
    }
    draw(m.cv); return;
  }
  draw(pick(NWS.sets[idx[0]])); if (idx[1] != null) { c.globalAlpha = a0 * wts[idx[1]]; draw(pick(NWS.sets[idx[1]])); c.globalAlpha = a0; }
}
const nwSet0 = () => NWS.sets.find(Boolean);
const nwNight = (c, n) => n > .05 && typeof c === 'string' && c[0] === '#' && c.length === 7 ? mix(c, '#141030', .38 * n) : c;   // di notte le bandiere si scuriscono
const NW_GL = {};                                                             // l'alone di ogni colore di luce, disegnato una volta sola
function nwGlow(col) { if (NW_GL[col]) return NW_GL[col]; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), rg = x.createRadialGradient(64, 64, 2, 64, 64, 64); rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = rg; x.fillRect(0, 0, 128, 128); return NW_GL[col] = c; }
const nwTime = p => p < .25 ? 0 : p < .75 ? 1 : 2;
function nwBack(c, p, t) {
  if (!NWS || !NWS.sets.some(Boolean)) return; nwApply(NWS.P); T = t; TIME = nwTime(p); const wts = nwW(p), W = WD(), s0 = nwSet0();
  g = c; RAW = 1; c.save(); c.translate(NWS.P.l, -G0 * NW_SX); c.scale(NW_SX, NW_SX);
  nwBlend(c, wts, z => z.bg, im => c.drawImage(im, 0, OY, WW, H - OY), 'bg');
  if (wts[1] > .02 && !W.noSun) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = wts[1]; const sx = VW * .6, sy = 262;           // i raggi del tramonto
    for (let i = 0; i < 6; i++) { const a = -2.5 + i * .38 + Math.sin(T * .2 + i) * .04, wd = .07 + (i % 2) * .04; const rg = c.createRadialGradient(sx, sy, 20, sx, sy, 520); rg.addColorStop(0, 'rgba(255,220,150,.16)'); rg.addColorStop(1, 'rgba(255,220,150,0)'); c.fillStyle = rg; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a - wd) * 620, sy + Math.sin(a - wd) * 620); c.lineTo(sx + Math.cos(a + wd) * 620, sy + Math.sin(a + wd) * 620); c.fill(); }
    c.restore(); }
  if (s0.oba) s0.oba();
  for (const f of s0.flames) if (!f.own) flame(f.x, f.y, T, f.s, f.c);
  for (const f of s0.flags) if (!f.own) flag(f.x, f.y, T, nwNight(f.c, wts[2]));
  if (W.anim) { if (wts[2] > .05) c.filter = `brightness(${1 - .38 * wts[2]}) saturate(${1 - .2 * wts[2]})`; W.anim(T); c.filter = 'none'; }
  c.restore(); g = null; RAW = 0; NWS.ow = { L: [], C: [] };
}
function nwOwned(c, who, p, t, o) {                                          // tana ('L') o castello ('C'); o: spostamento, scala, girata, crepe
  if (!NWS || !NWS.sets.some(Boolean)) return; nwApply(NWS.P); T = t; TIME = nwTime(p); const wts = nwW(p), s0 = nwSet0();
  const AX = who === 'L' ? LX : CX, TX = (o.at === 'C' ? CX : o.at === 'L' ? LX : AX) + (o.dx || 0) / NW_SX, sc = o.s || 1, sg = o.flip ? -1 : 1, dy = (o.dy || 0) / NW_SX;
  NWS.ow[who].push({ AX, TX, sc, sg, dy });
  g = c; RAW = 1; c.save(); c.translate(NWS.P.l, -G0 * NW_SX); c.scale(NW_SX, NW_SX); c.translate(TX, BASE + dy); c.scale(sg * sc, sc); c.translate(-AX, -BASE);
  nwBlend(c, wts, z => who === 'L' ? z.lair : z.castle, im => c.drawImage(im, im.box[0], im.box[1], im.box[2] - im.box[0], im.box[3] - im.box[1]), who);
  for (const f of s0.flames) if (f.own === who) flame(f.x, f.y, T, f.s, f.c);
  for (const f of s0.flags) if (f.own === who) flag(f.x, f.y, T, nwNight(f.c, wts[2]));
  if (o.cracks) { c.save(); c.translate(AX, BASE); c.strokeStyle = o.crackC || '#2a2140'; c.lineWidth = 3.4; c.lineJoin = c.lineCap = 'round'; c.beginPath();      // il castello si crepa
    c.moveTo(70, -66); c.lineTo(56, -36); c.lineTo(72, -14); c.lineTo(62, 6); c.moveTo(-64, -10); c.lineTo(-46, 10); c.lineTo(-56, 30);
    if (o.cracks > 1) { c.moveTo(4, -72); c.lineTo(-8, -40); c.lineTo(10, -20); c.lineTo(-2, 0); c.moveTo(-112, -90); c.lineTo(-100, -50); c.lineTo(-114, -20); c.moveTo(132, -70); c.lineTo(122, -40); }
    c.stroke(); c.restore(); }
  c.restore(); g = null; RAW = 0;
}
function nwPt(who, x, y) {                                                   // un punto vicino alla tana/castello (unità del prototipo, dall'àncora) → coordinate del gioco
  const o = NWS && NWS.ow[who][NWS.ow[who].length - 1]; if (!o) return { x: 0, y: 0, s: NW_SX };
  return { x: NWS.P.l + NW_SX * (o.TX + o.sg * o.sc * x), y: NW_SX * (BASE - G0 + o.dy + o.sc * y), s: NW_SX * o.sc };
}
function nwFront(c, p, t) {                                                  // davanti ai personaggi: luci della notte, pulviscolo, erba in primo piano
  if (!NWS || !NWS.sets.some(Boolean)) return; nwApply(NWS.P); T = t; TIME = nwTime(p); cam = 0; const wts = nwW(p), W = WD(), s0 = nwSet0();
  g = c; RAW = 1; c.save(); c.translate(NWS.P.l, -G0 * NW_SX); c.scale(NW_SX, NW_SX);
  if (wts[2] > .02) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = wts[2];
    for (const l of s0.lights) for (const o of l.own ? NWS.ow[l.own] : [null]) { let x = l.x, y = l.y, r = l.r; if (o) { x = o.TX + o.sg * o.sc * (l.x - o.AX); y = BASE + o.dy + o.sc * (l.y - BASE); r *= o.sc; }
      const r2 = r * (.85 + Math.sin(T * 7 + l.x) * .15); c.drawImage(nwGlow(l.c), x - r2, y - r2, r2 * 2, r2 * 2); }
    c.restore(); }
  c.save(); c.globalCompositeOperation = 'lighter';
  if (W.pfx) W.pfx(T);
  else if (W.frozen) for (let i = 0; i < 60; i++) { const x = ((i * 97.3 + Math.sin(T * .7 + i) * 20) % (VW + 40) + VW + 40) % (VW + 40) - 20, y = ((i * 53 + T * (24 + i % 4 * 8)) % (H + 20)) - 10; c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(x, y, 1 + (i % 3) * .7, 0, 7); c.fill(); }
  else for (let i = 0; i < 26; i++) { const x = ((i * 137.5 + T * (6 + i % 5)) % (VW + 40) + VW + 40) % (VW + 40) - 20, y = 300 + ((i * 71) % 220) + Math.sin(T * .8 + i) * 12, a = .25 + .25 * Math.sin(T * 1.7 + i * 2); c.fillStyle = `rgba(255,236,160,${a})`; c.beginPath(); c.arc(x, y, 1.2 + (i % 3) * .7, 0, 7); c.fill(); }
  c.restore();
  const nd = wts[2] * .45 + wts[1] * .15;                                      // l'erba davanti si scurisce con la sera
  if (!nwFgDraw(c, T, nd, W)) nwFgPaint(T, nd, W, c);
  c.restore(); g = null; RAW = 0;
}
function nwFgPaint(T, nd, W, c) {                                              // l'erba e i cespugli in primo piano (che ondeggiano)
  const fg0 = mix(W.fg[0], '#0d0a18', nd), fg1 = mix(W.fg[1], '#0d0a18', nd);
  for (const [x, a, b] of NWS.fg) { const sw = Math.sin(T * 1.2 + x) * 5;
    if (a < .55) { const n = 5 + Math.floor(b * 4); for (let i = 0; i < n; i++) { const o = (i - n / 2) * 9, hh = 46 + ((i * 53 + x) % 40), p = SP(`M${x + o - 5},${H + 4} Q${x + o - 2},${H - hh * .6} ${x + o + sw + o * .3},${H - hh} Q${x + o + 5},${H - hh * .5} ${x + o + 6},${H + 4}Z`); F(p, i % 2 ? fg0 : fg1); } }
    else { for (const [dx, r] of [[-26, 30], [22, 34], [0, 44]]) { const p = E(x + dx + sw * .3, H + 6 - r * .3, r, r * .9); F(p, dk(fg0, .1)); c.save(); c.clip(p); F(E(x + dx - r * .3, H - r * .9, r * .8, r * .5), 'rgba(120,180,90,.28)'); c.restore(); } } }
}
const NW_FGN = 24, NW_FG = { key: '', st: [], sil: [] };                     // l'erba davanti pronta in 24 momenti del suo ondeggiare (una striscia ciascuno)
function nwFgDraw(c, T, nd, W) {                                              // incolla la striscia giusta invece di ridisegnare cento fili d'erba a ogni fotogramma
  const tm = c.getTransform(), sc = Math.hypot(tm.a, tm.b); if (!(sc > 0)) return false;
  const key = NWS.key + '|' + Math.round(sc * 200); if (NW_FG.key !== key) { NW_FG.key = key; NW_FG.st = []; NW_FG.sil = []; }
  const PER = Math.PI * 2 / 1.2, i = Math.round((((T % PER) + PER) % PER) / PER * NW_FGN) % NW_FGN, x0 = -130, y0 = H - 96, w = WW + 340, h = 112;
  let st = NW_FG.st[i];
  if (!st) {
    st = document.createElement('canvas'); st.width = Math.max(1, Math.ceil(w * sc)); st.height = Math.max(1, Math.ceil(h * sc));
    const x = st.getContext('2d'), old = g; x.setTransform(sc, 0, 0, sc, -x0 * sc, -y0 * sc); g = x;
    try { nwFgPaint(i / NW_FGN * PER, 0, W, x); } finally { g = old; }
    NW_FG.st[i] = st;
  }
  c.drawImage(st, x0, y0, w, h);
  if (nd > .004) { let sl = NW_FG.sil[i];
    if (!sl) { sl = document.createElement('canvas'); sl.width = st.width; sl.height = st.height; const x = sl.getContext('2d'); x.drawImage(st, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#0d0a18'; x.fillRect(0, 0, sl.width, sl.height); NW_FG.sil[i] = sl; }
    const a0 = c.globalAlpha; c.globalAlpha = a0 * nd; c.drawImage(sl, x0, y0, w, h); c.globalAlpha = a0; }
  return true;
}

function nwLightList() {                                                      // le luci dello sfondo (torce, finestre, lava…) in coordinate del gioco: per il buio e gli aloni
  if (!NWS || !NWS.sets.some(Boolean)) return []; nwApply(NWS.P); const s0 = nwSet0(), out = [];
  for (const l of s0.lights) { if (!l.rgb) l.rgb = (String(l.c).match(/\d+\s*,\s*\d+\s*,\s*\d+/) || ['255,190,110'])[0].replace(/\s/g, '');
    for (const o of l.own ? NWS.ow[l.own] : [null]) { let x = l.x, y = l.y, r = l.r; if (o) { x = o.TX + o.sg * o.sc * (l.x - o.AX); y = BASE + o.dy + o.sc * (l.y - BASE); r *= o.sc; }
      out.push({ x: NWS.P.l + NW_SX * x, y: NW_SX * (y - G0), r: r * NW_SX, rgb: l.rgb }); } }
  return out;
}
function nwSunPos() {                                                         // dove sono il sole di giorno e quello del tramonto (come nel cielo disegnato)
  if (!NWS || !NWS.sets.some(Boolean)) return null; nwApply(NWS.P); const W = WD();
  return { day: { x: NWS.P.l + NW_SX * VW * .78, y: NW_SX * (70 - G0) }, set: { x: NWS.P.l + NW_SX * VW * .6, y: NW_SX * (262 - G0) }, moon: { x: NWS.P.l + NW_SX * VW * .72, y: NW_SX * (96 - G0) }, noSun: !!W.noSun };
}
// --- il draghetto comandante del prototipo, con le scene della storia: triste, occhiali che scendono, carica e fiammata ---
function dwing(x, y, a, col) { g.save(); g.translate(x, y); g.rotate(a); const p = SP('M0,0 Q-27,-40 -9,-64 Q-2,-44 18,-44 Q13,-20 0,0Z'); V(p, col, 0, -34, 32); g.save(); g.clip(p); L(SP('M0,0 Q-10,-34 -9,-62 M0,0 Q6,-26 16,-43'), dk(col, .4), 1.6); g.restore(); g.restore(); }
function ngDragon(c, o) {                                                    // o: t, rear, inflate, open, glasses (0-1), sad, blink; piedi in 0,0; restituisce la bocca
  const m = NG_MODE(); if (m !== 'normal') { PCOL = m === 'shadow' ? 'rgba(20,12,36,.22)' : NG_FLASH(); g = proxyOf(c); } else g = c;
  const t = o.t || 0, f = o.open || 0, gl = o.glasses == null ? 1 : o.glasses, sad = o.sad ? 1 : 0;
  const gr = '#3fae5a', gd = '#2b7a40', bel = '#cbeea0', yl = '#f2b33d', br = Math.sin(t * 2.2), wa = br * .18 + f * .3, rear = (o.rear || 0) + Math.sin(t * 1.1) * .06 * (1 - f) * (1 - sad), bob = Math.sin(t * 2.2) * 1.5 * (1 - f) - sad * 2;
  g.save();
  F(E(0, 1, 30, 5), 'rgba(16,10,40,.4)');
  const tl = chain([[-14, -12], [-38, -2], [-52, -20 + Math.sin(t * 2) * 4 * (1 - sad * .7)], [-72, -12 + Math.sin(t * 2 - 1) * 7 * (1 - sad * .7) + sad * 8]], 12, 11, 3.6, gr);
  const te = tl[tl.length - 1]; V(SP(`M${te[0] + 3},${te[1] - 6} L${te[0] - 13},${te[1]} L${te[0] + 3},${te[1] + 6}Z`), yl, te[0] - 4, te[1], 8, 2);
  dwing(-8, -40 + bob, -.5 + wa - sad * .35, gd);
  V(E(-9, -3, 10, 5.5), gd, -9, -3, 10, 2);
  g.save(); g.translate(0, -26 + bob); const inf = 1 + (o.inflate || 0) + f * .08; g.scale(inf, inf);
  for (const [x, y, a] of [[-19, -14, -1.0], [-24, -2, -1.4], [-21, 10, -1.9]]) { g.save(); g.translate(x, y); g.rotate(a); V(PL([-4, 0, 0, -8, 4, 0]), yl, 0, -4, 6, 1.6); g.restore(); }
  const body = E(0, 0, 25, 24); V(body, gr, 0, 0, 25); g.save(); g.clip(body); F(E(9, 6, 15, 17), bel); for (const y of [-2, 5, 12]) L(SP(`M-3,${y} Q9,${y + 4} 22,${y}`), dk(bel, .28), 1.4);
  const sh = g.createLinearGradient(0, 0, 14, 26); sh.addColorStop(0, 'rgba(27,14,60,0)'); sh.addColorStop(1, 'rgba(27,14,60,.34)'); g.fillStyle = sh; g.fillRect(-26, -4, 54, 30); g.restore(); rim(body, 'rgba(255,214,150,.5)', 2.6);
  g.restore();
  V(E(9, -3, 11, 6), gr, 9, -3, 11, 2); for (const x of [13, 17, 21]) V(PL([x - 2, -2, x + 3.4, 1.4, x - 1, 2]), '#fff6e0', x, 0, 3, 1.2);
  const ah = arm(12, -34 + bob, 8, 8, 5, f > 0 ? .1 : sad ? 1.2 : 1.9, f > 0 ? -.1 : sad ? -.6 : -1.9, gr); V(E(ah[0], ah[1], 3.6, 3.6), gr, ah[0], ah[1], 4, 1.6);
  g.save(); g.translate(16, -58 + bob); g.rotate(rear);
  V(PL([-12, -10, -7, -31, 0, -12]), yl, -6, -18, 9, 2); V(PL([0, -13, 8, -33, 11, -12]), yl, 6, -20, 9, 2);
  V(E(0, 0, 22, 18), gr, 0, 0, 21);
  if (f > .05) { V(SP(`M6,8 Q22,${10 + f * 3} 32,${8 + f * 2} Q30,${16 + f * 9} 18,${17 + f * 9} Q8,${16 + f * 6} 6,8Z`), dk(gr, .15), 19, 14, 14, 2); F(E(22, 12 + f * 4, 8, 3 + f * 4), '#6a1820'); F(E(24, 13 + f * 5, 7, 2 + f * 3), '#ffd35a', '#ff8a2a'); }
  V(E(19, 5, 15, 10.5), '#47b863', 19, 4, 14);
  F(E(29, 1, 1.5, 1.1), gd); F(E(24.6, .4, 1.5, 1.1), gd); F(E(-9, 8, 4.4, 2.6), sad ? 'rgba(150,170,255,.3)' : 'rgba(255,150,110,.35)');
  if (f < .05) { if (sad) L(SP('M11,15 Q20,10 31,13'), '#1b4a2a', 2); else { L(SP('M9,12 Q20,17 32,10'), '#1b4a2a', 2); F(PL([13, 13.6, 16.6, 14.6, 14.4, 18.4]), '#fffdf4'); L(SP('M31,8.6 Q34,9 33,12'), '#1b4a2a', 1.6); } }
  else for (const x of [12, 18, 24]) F(PL([x, 13.4, x + 2, 17.4, x + 4, 13.6]), '#fffdf4');
  if (gl < 1) {                                                              // senza occhiali si vedono gli occhi (tristi all'inizio della storia)
    const bl = Math.max(.12, o.blink == null ? 1 : o.blink) * (sad ? .62 : 1);
    for (const [x, y, rx, ry] of [[2, -6, 5.2, 6], [17, -6.4, 4.4, 5.4]]) { const ey = E(x, y + (1 - bl) * ry * .5, rx, ry * bl); V(ey, '#fffdf4', x, y, rx, 1.4); g.save(); g.clip(ey); F(E(x + 1.6, y + 1 + sad * 1.6, rx * .52, ry * .58), '#1b1238'); F(E(x + 2.4, y - 1 + sad * 1.6, rx * .18, ry * .18), '#ffffff'); g.restore(); }
    if (sad) { L(SP('M-4,-11 L7,-15.5'), gd, 2.4); L(SP('M13,-15.5 L23,-12'), gd, 2.4); if (Math.sin(t * .9) > .2) { const k = (t * .9 % (Math.PI * 2)) / 3; F(SP(`M-1,${1 + k * 14} q-2,4 0,5 q2,-1 0,-5Z`), 'rgba(150,200,255,.85)'); } }   // una lacrima
    else { const ba = .08; L(SP(`M-6,${-13.5 - ba * 6} L7,${-12 + ba * 4}`), gd, 2.6); L(SP(`M12,${-12.5 + ba * 3} L22,${-13 - ba * 2}`), gd, 2.4); }
  }
  if (gl > 0) {                                                              // gli occhiali scendono dall'alto e si posano
    const e = 1 - Math.pow(1 - gl, 3); g.save(); g.globalAlpha *= Math.min(1, gl * 3); g.translate(10, -(1 - e) * 70); g.rotate((1 - e) * -.7); g.translate(-10, 0);
    const ba = f > 0 ? .34 : .08; if (gl >= 1) { L(SP(`M-6,${-13.5 - ba * 6} L7,${-12 + ba * 4}`), gd, 2.6); L(SP(`M12,${-12.5 + ba * 3} L22,${-13 - ba * 2}`), gd, 2.4); }
    const gp = SP('M-8,-10 Q-8,-11.6 -6,-11.6 L24,-11.6 Q26,-11.6 26,-9.6 Q26,-2 19.6,-1.4 Q14,-1 12,-6 Q10,-6.8 8.6,-6 Q6,0 -1,-.4 Q-8,-1 -8,-10Z');
    L(gp, '#000', 2.4); F(gp, '#17141e'); g.save(); g.clip(gp); const gx = (t * 14 % 70) - 22; F(PL([gx, -13, gx + 5, -13, gx - 1, 1, gx - 6, 1]), 'rgba(255,255,255,.55)'); F(PL([gx + 8, -13, gx + 10, -13, gx + 4, 1, gx + 2, 1]), 'rgba(255,255,255,.4)');
    const lg = g.createLinearGradient(0, -12, 0, 0); lg.addColorStop(0, 'rgba(120,150,255,.28)'); lg.addColorStop(1, 'rgba(120,150,255,0)'); g.fillStyle = lg; g.fillRect(-9, -12, 36, 12); g.restore();
    L(SP('M-8,-9 L-18,-7'), '#17141e', 2.4); g.restore();
  }
  g.restore();
  dwing(-3, -44 + bob, -.25 - wa * 1.2 - sad * .3, '#37984f');
  g.restore(); g = null;
  const cr = Math.cos(rear), sr = Math.sin(rear);
  return [16 + 30 * cr - 13 * sr, -58 + bob + 30 * sr + 13 * cr, 16 + 10 * cr + 6 * sr, -58 + bob - 6 * cr + 10 * sr];   // bocca e occhiali
}
// --- immagini pronte (sprite): ogni posa si disegna una volta sola, poi si incolla; ombre e lampi di colore si ricavano dalla stessa immagine ---
let SPR_PROBE = null, SPR_FIX = 0, SPR_OFF = 0, SPR_RES = 1;   // SPR_RES: quanto la tela è più piccola del massimo (risoluzione automatica)
const SPR_DAY = { shadow: '#2a2140', amtC: .36, amtB: .55 };   // la luce fissa con cui si disegnano le immagini pronte
const TAU = Math.PI * 2, SPR = new Map(), KB = {}; let SPR_PX = 0, SPR_NEW = 0;
const SPR_MAX = 1.8e7, SPR_BUDGET = 8, SPR_MSMAX = 2.5; let SPR_MS = 0;
const SPR_ALT = new Map(), SPR_UL = new Map();                               // per ogni posa: le grandezze già pronte; per ogni personaggio: l'ultima immagine usata
function sprAlt(base, qi, ul) {                                              // un'immagine già pronta da usare al posto di quella che manca (per uno o due fotogrammi)
  const m = SPR_ALT.get(base); let best = null, bd = 1e9;
  if (m) for (const [q, key] of m) { const e = SPR.get(key); if (!e) { m.delete(q); continue; } const d = Math.abs(q - qi) + (q < qi ? .5 : 0); if (d < bd) { bd = d; best = e; } }
  if (best) return best; const k2 = SPR_UL.get(ul); return (k2 && SPR.get(k2)) || null;
}                                       // memoria massima (pixel) e pose nuove per fotogramma
function sprPose(k, o) {                                                    // la posa "arrotondata": pochi fotogrammi per camminata, respiro e attacco
  const a = o.arm || 0, u0 = a < 0 ? Math.min(1, -a / 1.5) : a > 0 ? -Math.min(1, a / 1.3) : 0, mood = o.hit ? 4 : a < -.3 ? 2 : a > .3 ? 3 : o.walking ? 1 : 0;
  let t, ph = 0, u = 0, blink = 1, fk;
  if (a) { u = Math.round(u0 * 4) / 4; t = .6; fk = 'a' + u; }
  else if (o.walking) { const f = Math.floor((((o.ph || 0) % TAU) + TAU) % TAU / TAU * 10) % 10; ph = f / 10 * TAU; t = f * .24; fk = 'w' + f; }
  else { const f = Math.floor((((o.t || 0) % 2.4) + 2.4) % 2.4 / .2) % 12; t = f * .2; blink = (o.blink ?? 1) < .5 ? .1 : 1; fk = 'i' + f + (blink < 1 ? 'b' : ''); }
  const p = { t, ph, walking: !!o.walking && !a, atk: a ? .5 : -1, u, mood, blink, id: o.id || 0, look: o.look, hpf: o.hpf == null ? o.hpf : Math.round(o.hpf * 3) / 3, hyde: typeof o.hyde === 'number' ? Math.round(o.hyde * 6) / 6 : o.hyde, van: typeof o.van === 'number' ? Math.round(o.van * 6) / 6 : o.van };
  return [p, fk + '|' + mood + '|' + (SUB[k] ? (o.id || 0) % 6 : '') + '|' + (o.look || '') + '|' + p.hpf + '|' + p.hyde + '|' + p.van];
}
function sprBox(k, o, fn) {                                                  // quanto spazio occupa il personaggio (provato in 4 pose, a bassa risoluzione)
  const id = k + '|' + (o.look || '') + '|' + (SUB[k] ? (o.id || 0) % 6 : ''); if (KB[id]) return KB[id];
  const q = .5, W = 480, Hh = 400, OX = 240, OY = 320, cv = SPR_PROBE || (SPR_PROBE = document.createElement('canvas')); cv.width = W * q; cv.height = Hh * q;   // un foglio solo, sempre lo stesso
  const g2 = cv.getContext('2d', { willReadFrequently: true }), old = g; g2.setTransform(1, 0, 0, 1, 0, 0); g2.clearRect(0, 0, cv.width, cv.height);   // letto dal processore: niente attese della scheda video
  g = g2; RAW = 1;
  try { for (const ps of [{ t: 1, ph: 0, walking: false, atk: -1, u: 0, mood: 0 }, { t: 1, ph: 1.6, walking: true, atk: -1, u: 0, mood: 1 }, { t: .6, ph: 0, walking: false, atk: .5, u: 1, mood: 2 }, { t: .6, ph: 0, walking: false, atk: .5, u: -1, mood: 3 }]) {
      g2.setTransform(q, 0, 0, q, OX * q, OY * q); fn(Object.assign({ blink: 1, id: o.id || 0, look: o.look, hpf: o.hpf, hyde: o.hyde, van: o.van }, ps)); } } finally { g = old; RAW = 0; }
  const d = g2.getImageData(0, 0, cv.width, cv.height).data; let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < cv.height; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const b = x1 < 0 ? [-60, -160, 60, 20] : [x0 / q - OX - 14, y0 / q - OY - 14, x1 / q - OX + 14, y1 / q - OY + 14];
  return KB[id] = b;
}
function sprSil(e, col) {                                                     // la sagoma piena di un colore (per ombre e lampi)
  let s = e.sil[col]; if (s) return s;
  s = document.createElement('canvas'); s.width = e.cv.width; s.height = e.cv.height; const x = s.getContext('2d'); x.drawImage(e.cv, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = `rgb(${col})`; x.fillRect(0, 0, s.width, s.height);
  SPR_PX += s.width * s.height; return e.sil[col] = s;
}
function sprDraw(k, c, o, fn) {
  if (SPR_OFF) return false;                                                   // icone: disegnate una volta sola, l'immagine pronta non serve
  const m = NG_MODE(), tm = c.getTransform(), sc = Math.hypot(tm.a, tm.b) / SPR_RES; if (!(sc > 0)) return false;   // le immagini pronte restano quelle a piena risoluzione
  const qi = Math.ceil(Math.log2(sc) * 3 - .15), qs = Math.pow(2, qi / 3), Lt = NG_LIGHT();   // 3 grandezze per raddoppio, sempre un po' più nitida del necessario: meno immagini da tenere
  const [p, pk] = sprPose(k, o), base = k + '|' + pk, key = base + '|' + qi, ul = k + '|' + (o.look || '') + '|' + (SUB[k] ? (o.id || 0) % 6 : '');   // la luce del momento NON entra nel nome: l'immagine resta buona dal giorno alla notte
  let e = SPR.get(key);
  if (e) { SPR.delete(key); SPR.set(key, e); }
  else if (m !== 'normal' || SPR_MS >= SPR_MSMAX || SPR_NEW >= SPR_BUDGET) { e = sprAlt(base, qi, ul); if (!e) return false; }   // tempo finito: si usa quella più vicina, la nuova arriva nei prossimi fotogrammi
  else {
    const t0 = performance.now(); SPR_NEW++; const b = sprBox(k, o, fn), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil((b[2] - b[0]) * qs)); cv.height = Math.max(1, Math.ceil((b[3] - b[1]) * qs));
    const g2 = cv.getContext('2d'), old = g; g2.setTransform(qs, 0, 0, qs, -b[0] * qs, -b[1] * qs); g = g2; SPR_FIX = 1; try { fn(p); } finally { g = old; SPR_FIX = 0; }   // sempre coi colori del giorno: di sera e di notte scurisce il velo delle luci
    e = { cv, b, sil: {}, key }; SPR.set(key, e); SPR_PX += cv.width * cv.height; SPR_MS += performance.now() - t0;
    let am = SPR_ALT.get(base); if (!am) SPR_ALT.set(base, am = new Map()); am.set(qi, key);
    for (const [k2, e2] of SPR) { if (SPR_PX <= SPR_MAX) break; SPR.delete(k2); SPR_PX -= e2.cv.width * e2.cv.height; for (const s of Object.values(e2.sil)) SPR_PX -= s.width * s.height; }
  }
  if (e.key) SPR_UL.set(ul, e.key);
  const b = e.b; c.save(); c.rotate((o.lean || 0) * .5); const sq = o.sq || 0; c.scale(1 + sq, 1 - sq);
  if (m === 'normal') c.drawImage(e.cv, b[0], b[1], b[2] - b[0], b[3] - b[1]);
  else { const [fc, fa] = NG_FC(), a0 = c.globalAlpha; c.globalAlpha = a0 * (m === 'shadow' ? .3 : fa); c.drawImage(sprSil(e, m === 'shadow' ? '20,12,36' : fc), b[0], b[1], b[2] - b[0], b[3] - b[1]); c.globalAlpha = a0; }
  c.restore(); return true;
}

// --- luce del gioco, ombre a terra e lampi di colore ---
const _F = F, _L = L, _V = V, _glowB = glowB, _rim = rim;
const tint = c => { if (RAW || typeof c !== 'string' || c.length !== 7 || c[0] !== '#') return c; const Lt = SPR_FIX ? SPR_DAY : NG_LIGHT(); return Lt.shadow ? mix(c, Lt.shadow, NG_CHAR() ? (Lt.amtC || 0) : (Lt.amtB || 0)) : c; };
F = (p, col, glow) => _F(p, tint(col), NG_LIGHT().dark > .5 ? glow : glow);
L = (p, col, w) => _L(p, tint(col), w);
V = (p, col, cx, cy, r, ow) => _V(p, tint(col), cx, cy, r, ow);
glowB = (x, y, r, c) => { if (NG_MODE() !== 'normal') return; _glowB(x, y, r, c); };
rim = (p, col, w) => { if (NG_MODE() !== 'normal') return; _rim(p, col, w); };
let REAL = null, PROXY = null, PCOL = '';
function proxyOf(c) { if (PROXY && REAL === c) return PROXY; REAL = c;
  const paint = name => (...a) => { const op = c.globalCompositeOperation; c.globalCompositeOperation = 'source-over'; if (name === 'stroke' || name === 'strokeRect' || name === 'strokeText') c.strokeStyle = PCOL; else c.fillStyle = PCOL; c[name](...a); c.globalCompositeOperation = op; };
  const over = { fill: paint('fill'), stroke: paint('stroke'), fillRect: paint('fillRect'), strokeRect: paint('strokeRect'), fillText: paint('fillText'), strokeText: paint('strokeText') };
  PROXY = new Proxy(c, { get(t, p) { if (over[p]) return over[p]; const v = t[p]; return typeof v === 'function' ? v.bind(t) : v; }, set(t, p, v) { t[p] = v; return true; } }); return PROXY; }
const SUB = { topo: o => topo1(o, (o.id || 0) % 4 * 1.3), scheletro: o => schel1(o, (o.id || 0) % 3), pipsciame: o => pip1(o, (o.id || 0) % 5), pipistrello: o => pip1(o, (o.id || 0) % 5), lupetto: o => cub1(o, (o.id || 0) % 3),
  scimmia: o => monkeyB(o, (o.id || 0) % 3), capoladroni: o => ladroneB(o, 0, 1), ladrone: o => ladroneB(o, 1 + (o.id || 0) % 3, 0), matrigna_m: o => matrignaB(o), sorella: o => sorellaB(o, (o.id || 0) % 2),
  reginacuori_q: o => reginaB(o), carta: o => cartaB(o, (o.id || 0) % 2), burattino: o => burattinoD(o, (o.id || 0) % 3), corvo: o => crowD(o), troll: o => DRAW.trollponte(o), gemello: o => gemelloD(o, (o.id || 0) % 2),
  bimbo: o => bimboD(o, (o.id || 0) % 2), miraggio: o => { g.save(); if (NG_MODE() !== 'shadow') g.globalAlpha *= .45; DRAW.morgana(o); g.restore(); },
  nani: o => { for (const [x, s2, v] of [[-22, .9, 1], [22, .9, 2], [0, 1, 0]]) { g.save(); g.translate(x, 0); g.scale(s2, s2); nanoD(Object.assign({}, o, { t: o.t + v, ph: o.ph + v })); g.restore(); } },
  bimbi: o => { for (const [x, v] of [[-14, 0], [14, 1]]) { g.save(); g.translate(x, 0); bimboD(Object.assign({}, o, { t: o.t + v, ph: o.ph + v }), v); g.restore(); } },
  guardie: o => { for (const [x, s2, v] of [[-22, .9, 1], [22, .9, 2], [0, 1, 0]]) { g.save(); g.translate(x, 0); g.scale(s2, s2); guardiaD(Object.assign({}, o, { t: o.t + v, ph: o.ph + v })); g.restore(); } },
  soldatineve: o => { for (const [x, s2, v] of [[-24, .9, 1], [24, .9, 2], [0, 1, 0]]) { g.save(); g.translate(x, 0); g.scale(s2, s2); pupazzonevD(Object.assign({}, o, { t: o.t + v, ph: o.ph + v })); g.restore(); } } };
function draw(k, c, o) {                                                    // o: i parametri del gioco (arm, lean, sq, walking, ph, t, blink, hit…)
  const fn = SUB[k] || DRAW[k]; if (!fn) return false;
  if (sprDraw(k, c, o, fn)) return true;
  const a = o.arm || 0, u = a < 0 ? Math.min(1, -a / 1.5) : a > 0 ? -Math.min(1, a / 1.3) : 0;
  const p = { t: o.t || 0, ph: o.ph || 0, walking: !!o.walking, atk: a ? .5 : -1, u, mood: o.hit ? 4 : a < -.3 ? 2 : a > .3 ? 3 : o.walking ? 1 : 0, blink: (o.blink ?? 1) < .5 ? .1 : 1, id: o.id || 0, look: o.look, hpf: o.hpf, hyde: o.hyde, van: o.van };
  const m = NG_MODE(); if (m === 'normal') g = c; else { PCOL = m === 'shadow' ? 'rgba(20,12,36,.22)' : NG_FLASH(); g = proxyOf(c); }
  c.save(); c.rotate((o.lean || 0) * .5); const sq = o.sq || 0; c.scale(1 + sq, 1 - sq); fn(p); c.restore(); g = null; return true;
}
return { draw, has: k => !!(SUB[k] || DRAW[k]), nw: { ensure: nwEnsure, prep: nwPrep, finish: nwFinish, ready: () => !!NWS && NWS.sets.some(Boolean), back: nwBack, owned: nwOwned, front: nwFront, pt: nwPt, lights: nwLightList, sun: nwSunPos }, sprOff: v => { SPR_OFF = v; }, setRes: v => { SPR_RES = v > 0 ? v : 1; }, dragon: ngDragon, skin: id => !!SKINS[id], frame: () => { SPR_NEW = 0; SPR_MS = 0; }, sprFree: () => { SPR_NEW = 0; SPR_MS = 0; }, sprInfo: () => ({ n: SPR.size, px: SPR_PX }) };
})();

const NG_H = {"goblin": 72, "orco": 158, "strega": 141, "cavaliere": 126, "arciere": 102, "fionda": 84, "topi": 48, "lupo": 113, "scheletri": 92, "trollponte": 112, "ragno": 50, "zombie": 101, "fuocofatuo": 79, "diavoletto": 82, "rospo": 36, "cornacchia": 77, "gargoyle": 86, "sciame": 90, "lupetti": 55, "scimmie": 115, "gattovolpe": 99, "gnomo": 86, "spaventapasseri": 122, "retopi": 112, "pandizenzero": 57, "mummia": 102, "pupazzo": 79, "matrigna": 138, "reginacuori": 122, "stregone": 147, "gothel": 122, "sirena": 94, "lumacone": 52, "fantasma": 97, "coccodrillo": 37, "ladroni": 105, "barbablu": 123, "omino": 80, "babajaga": 187, "stregamare": 106, "morgana": 109, "grifone": 107, "spirito": 177, "bestia": 86, "ciclope": 184, "senzatesta": 135, "dracula": 119, "medusa": 114, "pescecane": 73, "alberich": 71, "trollspecchio": 101, "mordred": 127, "lupomannaro": 115, "frankenstein": 133, "hyde": 126, "stregatto": 69, "stregaovest": 92, "sherekhan": 66, "krampus": 136, "jabberwocky": 127, "kraken": 141, "idra": 88, "bandersnatch": 83, "zucca": 116, "marzapane": 107, "gigantegh": 185, "uncino": 136, "mangiafuoco": 162, "tremotino": 82, "reginacattiva": 123, "reginanevi": 128, "basilisco": 120, "cavaliereverde": 162, "diavolo": 146, "dragonero": 120, "gigante": 185, "ecate": 120, "circe": 112, "minotauro": 196, "fenice": 119, "soldatino": 113, "principe": 109, "cacciatore": 128, "spiritista": 116, "porcellino": 88, "fata": 102, "re": 168, "bimbo": 55, "hanselgretel": 54, "nano": 69, "raperonzolo": 106, "pifferaio": 132, "musicanti": 127, "carrozza": 109, "ranocchio": 60, "peterpan": 123, "cappuccetto": 78, "robinhood": 122, "gattostivali": 78, "biancaneve": 104, "pinocchio": 100, "merlino": 146, "alice": 98, "wendy": 102, "giglio": 113, "cappellaio": 130, "brucaliffo": 115, "lepre": 99, "alibaba": 112, "sinbad": 135, "guardia": 139, "renna": 110, "fiammiferaia": 75, "pupazzoneve": 70, "cavcristallo": 124, "gemello": 102, "gemelli": 102, "pisello": 113, "tappeto": 94, "aladino": 113, "kai": 101, "gerda": 104, "pollicino": 57, "dragotempesta": 122, "jack": 113, "jackre": 121, "arpa": 98, "arpaincantata": 106, "gallina": 74, "cavnuvole": 136, "yeti": 154, "cobrabianco": 125, "mowgli": 106, "mowglire": 121, "baloo": 123, "bagheera": 64, "bagheerare": 64, "hathi": 102, "hathire": 102, "momotaro": 114, "momotarore": 139, "cane": 67, "canere": 69, "scimmiamomo": 71, "scimmiare": 71, "fagiano": 97, "reoni": 171, "reonifuria": 180, "topo": 38, "scheletro": 92, "pipsciame": 67, "pipistrello": 67, "lupetto": 46, "scimmia": 115, "capoladroni": 105, "ladrone": 71, "matrigna_m": 138, "sorella": 81, "reginacuori_q": 122, "carta": 95, "burattino": 40, "corvo": 77};
