/* Dragon Arena — cattivi in stile cartone: figure a pezzi, mosse in modo continuo (nessun fotogramma fisso). Piedi in 0,0, guardano a destra. */
(function (G) {
'use strict';
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const E = { io: k => k * k * (3 - 2 * k), o: k => 1 - Math.pow(1 - k, 3), i: k => k * k * k, back: k => { const c = 2.2, q = k - 1; return 1 + (c + 1) * q * q * q + c * q * q; }, el: k => k <= 0 ? 0 : k >= 1 ? 1 : 1 + Math.pow(2, -9 * k) * sin((k * 9 - .75) * TAU / 3.1) };
function K(t, ks) { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const a = ks[i - 1], b = ks[i]; return lerp(a[1], b[1], E[b[2] || 'io']((t - a[0]) / (b[0] - a[0]))); } return ks[ks.length - 1][1]; }
function mix(c, d, k) { if (Array.isArray(c)) c = c[1]; if (Array.isArray(d)) d = d[1]; if (c.length === 4) c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]; if (d.length === 4) d = '#' + d[1] + d[1] + d[2] + d[2] + d[3] + d[3]; const p = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)), a = p(c), b = p(d); return '#' + a.map((v, i) => Math.round(lerp(v, b[i], k)).toString(16).padStart(2, '0')).join(''); }
const INK = '#20122e';
function toH(c) { const [R, G2, B] = [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16) / 255), a = Math.max(R, G2, B), b = Math.min(R, G2, B), l = (a + b) / 2, d = a - b; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)); let h = a === R ? ((G2 - B) / d) % 6 : a === G2 ? (B - R) / d + 2 : (R - G2) / d + 4; return [(h * 60 + 360) % 360, s, l]; }
function hex(h, s, l) { const f = n => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); }
const verso = (h, t, k) => { const d = ((t - h + 540) % 360) - 180; return (h + Math.sign(d) * Math.min(Math.abs(d), k) + 360) % 360; };
const RC = new Map();
function ramp(f) { if (f.length === 4 && f[0] === '#') f = '#' + f[1] + f[1] + f[2] + f[2] + f[3] + f[3]; const key = Array.isArray(f) ? f.join() : f; let q = RC.get(key); if (q) return q; let l, b, d; if (Array.isArray(f)) [l, b, d] = f; else if (f[0] !== '#') return { l: f, b: f, d: f, h: f }; else { const [h, s, L] = toH(f), gr = s < .06; b = f; l = gr ? hex(45, .5, Math.min(.98, L + .07)) : hex(verso(h, 55, 16), Math.min(1, s * 1.05), Math.min(.95, L + (1 - L) * .3)); d = hex(gr ? 262 : verso(h, 262, 24), gr ? .22 : Math.min(1, s * 1.02), L * .62); }
  q = { l, b, d, h: mix(l, '#ffffff', .45) }; RC.set(key, q); return q; }   // luce calda, tinta piena, ombra fredda: ogni colore diventa una sfumatura
let BX, PT; const bb = (x, y) => { if (x < BX[0]) BX[0] = x; if (y < BX[1]) BX[1] = y; if (x > BX[2]) BX[2] = x; if (y > BX[3]) BX[3] = y; };
const REC = { moveTo(x, y) { bb(x, y); PT.moveTo(x, y); }, lineTo(x, y) { bb(x, y); PT.lineTo(x, y); }, quadraticCurveTo(a, b, x, y) { bb((a + x) / 2, (b + y) / 2); bb(x, y); PT.quadraticCurveTo(a, b, x, y); }, bezierCurveTo(a, b, c, d, x, y) { bb((a + c) / 2, (b + d) / 2); bb(x, y); PT.bezierCurveTo(a, b, c, d, x, y); }, closePath() { PT.closePath(); }, ellipse(x, y, a, b, r, i, j, k) { const m = r ? Math.max(a, b) : 0; bb(x - (m || a), y - (m || b)); bb(x + (m || a), y + (m || b)); PT.ellipse(x, y, a, b, r, i, j, k); }, arc(x, y, r, i, j, k) { bb(x - r, y - r); bb(x + r, y + r); PT.arc(x, y, r, i, j, k); }, rect(x, y, w, h) { bb(x, y); bb(x + w, y + h); PT.rect(x, y, w, h); }, roundRect(x, y, w, h, r) { bb(x, y); bb(x + w, y + h); PT.roundRect(x, y, w, h, r); } };
const rec = fn => { BX = [1e9, 1e9, -1e9, -1e9]; PT = new Path2D(); fn(REC); return [PT, BX]; };
const STY = { nero: { w: 4.2, c: () => INK, sh: .26 }, colore: { w: 4.5, c: f => mix(f, '#2a0a4a', .58), sh: .3 } };

// ---- attrezzi ----
function Pen(g, st) {
  const P = { g, st };
  P.shape = (fn, fill, shade, o, det) => { const [pt, B] = rec(fn), R = ramp(fill), w = B[2] - B[0], h = B[3] - B[1], big = w * h > 260 && R.l !== R.b;
    if (big) { const lg = g.createLinearGradient(B[0] + w * .8, B[1], B[0] + w * .14, B[3]); lg.addColorStop(0, R.l); lg.addColorStop(.46, R.b); lg.addColorStop(1, R.d); g.fillStyle = lg; } else g.fillStyle = R.b;
    g.fill(pt);
    if (big || shade || det) { g.save(); g.clip(pt);
      if (shade) { g.globalAlpha = .42; g.fillStyle = R.d; g.beginPath(); shade(g); g.fill(); g.globalAlpha = 1; }
      if (det) det(g);
      if (w * h > 700 && o !== 0) { const k = Math.min(7, 2 + Math.sqrt(w * h) * .035); for (const [a, b, c, al] of [[k * .8, -k * .6, R.d, .5], [-k * .62, k * .62, R.h, .8]]) { const q = new Path2D(); q.rect(B[0] - 20, B[1] - 20, w + 40, h + 40); q.addPath(pt, { a: 1, b: 0, c: 0, d: 1, e: a, f: b }); g.globalAlpha = al; g.fillStyle = c; g.fill(q, 'evenodd'); } g.globalAlpha = 1; }
      g.restore(); }
    if (o !== 0) { g.strokeStyle = st.c(fill); g.lineWidth = o || st.w; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(pt); } };
  P.limb = (x0, y0, x1, y1, b, w, col, w2) => {           // arto a «spaghetto»: curva morbida, contorno pulito
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, cx = mx - dy / L * b, cy = my + dx / L * b; w2 = w2 || w;
    const N = 12, A = [], B = []; for (let i = 0; i <= N; i++) { const k = i / N, q = 1 - k, x = q * q * x0 + 2 * q * k * cx + k * k * x1, y = q * q * y0 + 2 * q * k * cy + k * k * y1, tx = 2 * q * (cx - x0) + 2 * k * (x1 - cx), ty = 2 * q * (cy - y0) + 2 * k * (y1 - cy), l = Math.hypot(tx, ty) || 1, r = lerp(w, w2, k) / 2; A.push([x - ty / l * r, y + tx / l * r]); B.push([x + ty / l * r, y - tx / l * r]); }
    P.shape(h => { h.moveTo(...A[0]); for (const a of A) h.lineTo(...a); for (let i = N; i >= 0; i--) h.lineTo(...B[i]); h.closePath(); }, col);
    return [cx, cy]; };
  P.at = (x, y, r, fn, sx, sy) => { g.save(); g.translate(x, y); if (r) g.rotate(r); if (sx) g.scale(sx, sy == null ? sx : sy); fn(); g.restore(); };
  P.el = (x, y, a, b, fill, o, r) => P.shape(h => h.ellipse(x, y, a, b, r || 0, 0, TAU), fill, null, o);
  P.line = (pts, col, w) => { g.beginPath(); g.moveTo(pts[0], pts[1]); if (pts.length === 6) g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); else for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
  return P;
}

// ---- le pose: numeri che cambiano senza scatti ----
const DUR = { fermo: 0, corsa: 0, attacco: .62, super: 1.25, colpito: .55 };
function pose(anim, t, heavy) {
  const p = { y: 0, x: 0, sx: 1, sy: 1, lean: 0, head: 0, hy: 0, arm: .55, reach: 1, armB: .5, legs: null, open: .08, blink: 0, brow: 0, smear: 0, fx: 0, lag: 0, hurt: 0, wob: 0, hot: 0 };
  const br = sin(t * 2.7), bl = (t % 2.9); p.blink = bl > 2.72 ? sin((bl - 2.72) / .18 * Math.PI) : 0;
  if (anim === 'corsa') {
    const f = heavy ? 1.75 : 2.15, ph = t * f * TAU, up = Math.abs(sin(ph)); p.ph = ph; p.y = -up * (heavy ? 8 : 13); const q = cos(ph * 2); p.sy = 1 - q * (heavy ? .05 : .065); p.sx = 1 + q * (heavy ? .045 : .055);
    p.lean = heavy ? .1 : .17; p.head = -.08 + sin(ph * 2 - .9) * .06; p.hy = cos(ph * 2 - .7) * 3; p.arm = .55 + sin(ph) * .85; p.armB = .55 - sin(ph) * .85; p.legs = ph; p.open = .22 + .12 * sin(ph * 2); p.lag = sin(ph * 2 - 1.4); p.wob = 1;
  } else {
    p.sy = 1 + br * .022; p.sx = 1 - br * .018; p.hy = sin(t * 2.7 - .7) * 2; p.head = sin(t * 1.35) * .035; p.arm = .42 + sin(t * 2.7 - .5) * .07; p.armB = .42 - sin(t * 2.7 - .5) * .07; p.lag = sin(t * 2.7 - 1.3) * .5;
  }
  if (anim === 'attacco') { const D = DUR.attacco;           // caricamento, colpo secco, rimbalzo
    p.arm = K(t, [[0, .42], [.17, -2.5, 'o'], [.255, 1.35, 'i'], [.36, 1.75, 'o'], [D, .42, 'io']]); p.reach = K(t, [[0, 1], [.17, .82], [.25, 1.42, 'i'], [.36, 1.2], [D, 1]]);
    p.lean = K(t, [[0, 0], [.17, -.26, 'o'], [.25, .36, 'i'], [.38, .24], [D, 0, 'back']]); p.x = K(t, [[0, 0], [.17, -9, 'o'], [.25, 17, 'i'], [.4, 11], [D, 0]]); p.sy = K(t, [[0, 1], [.15, .88, 'o'], [.235, 1.12, 'i'], [.3, .9], [D, 1, 'el']]); p.sx = 2 - p.sy;
    p.armB = K(t, [[0, .42], [.17, 1.2], [.26, -.7], [D, .42]]); p.head = K(t, [[0, 0], [.17, -.2], [.26, .16, 'i'], [D, 0]]); p.open = K(t, [[0, .1], [.16, .15], [.24, 1, 'o'], [.42, .8], [D, .08]]); p.brow = K(t, [[0, 0], [.12, 1], [.45, 1], [D, 0]]); p.blink = 0;
    p.smear = t > .185 && t < .33 ? 1 - Math.abs(t - .245) / .085 : 0; p.smear = clamp(p.smear, 0, 1); p.lag = K(t, [[0, 0], [.17, 1], [.3, -1.6], [D, 0, 'el']]); p.k = t / D; p.at = t;
  } else if (anim === 'super') { const D = DUR.super;
    const sk = t > .12 && t < .42 ? sin(t * 95) * 2.6 * ((t - .12) / .3) : 0; p.x = sk; p.hot = K(t, [[0, 0], [.4, 1, 'o'], [.95, 1], [D, 0]]); p.fx = clamp((t - .45) / .55, 0, 1);
    p.y = K(t, [[0, 0], [.42, 0], [.62, -46, 'o'], [.8, 0, 'i'], [D, 0]]); p.sy = K(t, [[0, 1], [.4, .74, 'o'], [.52, 1.24, 'o'], [.78, 1.08], [.84, .72, 'o'], [D, 1, 'el']]); p.sx = 1 + (1 - p.sy) * .9;
    p.arm = K(t, [[0, .42], [.4, 1.5], [.54, -2.7, 'o'], [.78, -2.5], [.84, 1.2, 'i'], [D, .42]]); p.armB = K(t, [[0, .42], [.4, 1.3], [.54, -2.4, 'o'], [.78, -2.2], [.84, 1, 'i'], [D, .42]]); p.reach = K(t, [[0, 1], [.4, .7], [.54, 1.3, 'o'], [D, 1]]);
    p.head = K(t, [[0, 0], [.4, .22], [.55, -.3, 'o'], [.84, .16, 'i'], [D, 0]]); p.open = K(t, [[0, .08], [.42, .1], [.52, 1.15, 'o'], [.95, 1], [D, .08]]); p.brow = K(t, [[0, 0], [.2, 1], [1, 1], [D, 0]]); p.blink = 0; p.lag = K(t, [[0, 0], [.4, -.6], [.56, 2, 'o'], [.86, -2, 'i'], [D, 0, 'el']]); p.lean = K(t, [[0, 0], [.4, .1], [.6, -.08], [.84, .14], [D, 0]]);
  } else if (anim === 'colpito') { const D = DUR.colpito;
    p.hurt = K(t, [[0, 1], [.3, 1], [D, 0]]); p.x = K(t, [[0, 0], [.07, -17, 'o'], [D, 0, 'io']]); p.lean = K(t, [[0, 0], [.07, -.36, 'o'], [D, 0, 'el']]); p.sx = K(t, [[0, 1], [.05, .8, 'o'], [.13, 1.16], [D, 1, 'el']]); p.sy = 2 - p.sx; p.head = K(t, [[0, 0], [.09, -.4, 'o'], [D, 0, 'el']]); p.arm = K(t, [[0, .42], [.09, -1.3, 'o'], [D, .42]]); p.armB = K(t, [[0, .42], [.09, -1.0, 'o'], [D, .42]]); p.open = K(t, [[0, .3], [.06, .9], [D, .08]]); p.lag = K(t, [[0, 0], [.1, 2, 'o'], [D, 0, 'el']]); p.blink = 0; p.flash = t < .07 ? 1 : 0;
  }
  return p;
}
function feet(p, half, stride, lift) {                       // [piede dietro, piede davanti]
  if (p.legs == null) return [[-half + (p.x < 0 ? -2 : 0), 0, 0], [half, 0, 0]];
  return [p.legs + Math.PI, p.legs].map(q => [cos(q) * stride + 2, -Math.max(0, -sin(q)) * lift, sin(q) < 0 ? -.5 * -sin(q) * (cos(q) < 0 ? -1 : .6) : 0]);
}
function hand(sx, sy, ang, L) { return [sx + sin(ang) * L, sy + cos(ang) * L]; }
const punta = (P, x, y, r, w, h, c, k) => P.at(x, y, r, () => P.shape(q => { q.moveTo(-w / 2, 3); q.quadraticCurveTo(-w * .35, -h * .5, 0, -h); q.quadraticCurveTo(w * .4, -h * .45, w / 2, 3); q.closePath(); }, c, null, P.st.w * (k || .85)));
const macchie = (P, L, c, al) => { const g = P.g; g.save(); g.globalAlpha *= al || .55; g.fillStyle = c; for (const [x, y, a, b, r] of L) { g.beginPath(); g.ellipse(x, y, a, b || a * .8, r || 0, 0, TAU); g.fill(); } g.restore(); };
const luce = (P, x, y, r, c, al) => { const g = P.g, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c + 'cc'); q.addColorStop(.4, c + '55'); q.addColorStop(1, c + '00'); g.save(); g.globalAlpha *= al == null ? 1 : al; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
const teschio = (P, x, y, k) => P.at(x, y, 0, () => { P.shape(h => { h.moveTo(-8, 1); h.bezierCurveTo(-12, -14, 12, -14, 8, 1); h.lineTo(5, 3); h.lineTo(5, 8); h.lineTo(-5, 8); h.lineTo(-5, 3); h.closePath(); }, ['#ffffff', '#f3e6c8', '#b89a8c'], null, P.st.w * .7); P.g.fillStyle = INK; P.g.beginPath(); P.g.arc(-3.3, -2.5, 2.3, 0, TAU); P.g.arc(3.6, -2.5, 2.3, 0, TAU); P.g.fill(); }, k || 1);
const anello = (P, x, y, r, w) => { const g = P.g; for (const [c, z] of [[INK, (w || 3) + P.st.w * 1.1], ['#ffc93d', w || 3]]) { g.strokeStyle = c; g.lineWidth = z; g.beginPath(); g.arc(x, y, r, .2, 5.6); g.stroke(); } };
function eye(P, x, y, a, b, p, o) {                          // occhio da cartone: bianco grande, pupilla, palpebra
  const g = P.g; o = o || {};
  if (p.hurt > .25) { P.line([x - a * .8, y - b * .6, x + a * .7, y, x + a * .7, y, x - a * .8, y + b * .6], INK, 6); return; }
  P.shape(h => h.ellipse(x, y, a, b, 0, 0, TAU), o.bg || '#ffffff', null, P.st.w * .8);
  g.save(); g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.clip();
  { const cx = x + a * (o.px == null ? .3 : o.px), cy = y + b * .1, pr = (o.pr || a * .42) * (1 - p.brow * .22); g.fillStyle = 'rgba(60,20,90,.22)'; g.fillRect(x - a, y - b, a * 2, b * .62);
    if (p.iris) { const ir = Math.min(a * .82, pr * 1.75), q = g.createRadialGradient(cx, cy + ir * .5, 0, cx, cy, ir); q.addColorStop(0, ramp(p.iris).l); q.addColorStop(.55, ramp(p.iris).b); q.addColorStop(1, ramp(p.iris).d); g.fillStyle = q; g.beginPath(); g.ellipse(cx, cy, ir, ir * 1.12, 0, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke(); }
    g.fillStyle = INK; g.beginPath(); if (p.slit) g.ellipse(cx, cy, pr * .42, pr * 1.55, 0, 0, TAU); else g.ellipse(cx, cy, pr * (p.iris ? .82 : 1), pr * (p.iris ? .95 : 1.2), 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - pr * .5, cy - pr * .75, pr * .46, 0, TAU); g.arc(cx + pr * .6, cy + pr * .7, pr * .22, 0, TAU); g.fill(); }
  const lid = Math.max(p.blink * 2.1, (o.lid || 0) + p.brow * .22); if (lid > .01) { g.fillStyle = mix(o.skin, '#3a1a6a', .2); g.beginPath(); g.rect(x - a * 1.3, y - b * 1.15, a * 2.6, b * lid * 1.1); g.fill(); P.line([x - a * 1.2, y - b * 1.15 + b * lid * 1.1, x + a * 1.2, y - b * 1.15 + b * lid * 1.1], P.st.c(o.skin), P.st.w * .75); }
  g.restore();
}
const body = (P, p, px, fn) => P.at(p.x, p.y, 0, () => P.at(0, px, p.lean, () => P.at(0, 0, 0, fn, p.sx, p.sy)));

// ================= LUPO =================
function lupo(g, p, t, st) {
  const P = Pen(g, st), F = ['#8fd0ff', '#4c6fd6', '#2b2a86'], FD = ['#5f8fe0', '#3a4fae', '#221c68'], FL = ['#ffffff', '#ffe6d8', '#d79ac0'], R = ['#ff9a4a', '#f0304a', '#8d1457'], J = ['#6fd3d8', '#2c86a8', '#1d4676'], CR = ['#ff86d0', '#a033c9', '#4a1a86'], f = feet(p, 17, 30, 24), hx = p.x * .6, _ = (p.iris = ['#ffe34d', '#ff8a1f', '#b32a12'], p.slit = 1), hy = -58 * lerp(1, p.sy, .8) + p.y;
  const leg = (q, x, c) => { P.limb(hx + x, hy, q[0] + p.x * .15, q[1] - 9 + (p.legs == null ? p.y : p.y * .3), -13, 17, c, 11); { const x0 = hx + x, x1 = q[0] + p.x * .15, y1 = q[1] - 9 + (p.legs == null ? p.y : p.y * .3); P.limb(x0, hy - 2, lerp(x0, x1, .5) + 5, lerp(hy, y1, .5), -5, 25, J, 23); P.line([lerp(x0, x1, .5) - 5, lerp(hy, y1, .5) + 2, lerp(x0, x1, .5) - 1, lerp(hy, y1, .5) + 9], '#d9f6ff', 2.4); P.line([lerp(x0, x1, .5) + 9, lerp(hy, y1, .5) + 2, lerp(x0, x1, .5) + 10, lerp(hy, y1, .5) + 8], '#d9f6ff', 2.4); } P.at(q[0] + p.x * .15, q[1] + (p.legs == null ? p.y : p.y * .3), q[2], () => P.shape(h => { h.moveTo(-12, 0); h.quadraticCurveTo(-14, -16, 2, -15); h.quadraticCurveTo(24, -13, 25, 0); h.closePath(); }, c)); };
  leg(f[0], -10, FD);
  P.at(p.x, p.y, 0, () => { const s = p.lag * 9, y0 = -62 * p.sy;    // coda
    P.shape(h => { h.moveTo(-6, y0 - 8); h.bezierCurveTo(-34, y0 - 26 - s, -56, y0 - 14 - s, -92, y0 - 34 - s * 1.7); h.bezierCurveTo(-84, y0 + 8 - s, -52, y0 + 28 - s * .4, -6, y0 + 10); h.closePath(); }, F, h => { h.moveTo(-100, y0 + 4 - s); h.quadraticCurveTo(-50, y0 + 10 - s, 0, y0 + 4); h.lineTo(0, y0 + 50); h.lineTo(-100, y0 + 50); });
    P.shape(h => { h.moveTo(-92, y0 - 34 - s * 1.7); h.quadraticCurveTo(-78, y0 - 24 - s * 1.5, -66, y0 - 21 - s * 1.2); h.lineTo(-68, y0 - 6 - s); h.lineTo(-60, y0 + 5 - s); h.quadraticCurveTo(-82, y0 - 2 - s, -92, y0 - 34 - s * 1.7); }, FL); });
  body(P, p, 0, () => {
    const claw = (x, y, r, c) => P.at(x, y, r, () => { for (const a of [-.5, 0, .5]) P.at(0, 0, a, () => P.shape(h => { h.moveTo(-5, 8); h.lineTo(0, 30); h.lineTo(6, 8); h.closePath(); }, '#fff', null, st.w * .7)); P.el(0, 3, 13, 12, c); });
    { const [x, y] = hand(-14, -106, p.armB * -.6 - .35 + (p.armB - .42) * 1.3, 46); P.limb(-16, -106, x, y, 10, 15, FD, 13); claw(x, y, -p.armB * .5, FD); }
    for (const [x, y, a, k] of [[-14, -58, -2.1, .8], [-26, -76, -1.95, .95], [-32, -96, -1.6, 1.1], [-26, -116, -1.15, 1.2]]) punta(P, x + 6, y, a - p.lag * .1, 22 * k, 34 * k, CR);
    P.shape(h => { h.moveTo(-34, -116); h.quadraticCurveTo(0, -136, 40, -116); h.quadraticCurveTo(38, -80, 17, -52); h.quadraticCurveTo(0, -44, -17, -52); h.quadraticCurveTo(-34, -82, -34, -116); }, F, h => { h.moveTo(-50, -130); h.lineTo(-14, -126); h.quadraticCurveTo(-18, -80, 2, -40); h.lineTo(-50, -40); });
    P.shape(h => { h.moveTo(4, -112); h.lineTo(14, -100); h.lineTo(34, -108); h.quadraticCurveTo(30, -76, 14, -57); h.quadraticCurveTo(2, -76, 4, -112); }, FL, null, 0);
    for (const [x, y] of [[-20, -96], [-14, -84], [-20, -74]]) P.line([x, y, x + 5, y + 5, x + 9, y - 1], '#2b2a86', 2.6); for (const [x, y] of [[12, -92], [22, -86], [14, -78]]) P.line([x, y, x + 4, y + 5, x + 9, y], '#d79ac0', 2.6);
    P.shape(h => { h.moveTo(-22, -66); h.quadraticCurveTo(0, -56, 23, -66); h.lineTo(20, -48); h.quadraticCurveTo(0, -40, -20, -48); h.closePath(); }, J); P.line([-21, -61, 0, -52, 22, -61], '#5a2a1c', 6); P.shape(h => h.roundRect(4, -62, 13, 11, 3), '#ffd35a', null, st.w * .7);
    // foulard rosso
    const w = p.lag * 10; P.shape(h => { h.moveTo(-26, -118); h.quadraticCurveTo(-46, -122 - w, -72, -112 - w * 1.6); h.lineTo(-60, -100 - w * 1.2); h.lineTo(-66, -90 - w); h.quadraticCurveTo(-42, -100 - w * .5, -24, -106); h.closePath(); }, R); P.shape(h => { h.moveTo(-30, -122); h.quadraticCurveTo(4, -106, 40, -122); h.lineTo(34, -108); h.lineTo(14, -92); h.quadraticCurveTo(-14, -98, -32, -110); h.closePath(); }, R); g.fillStyle = '#ffe9c0'; for (const [x, y] of [[-18, -111], [-4, -106], [10, -103], [22, -108], [14, -97], [-44, -110 - w * .8], [-56, -106 - w]]) { g.beginPath(); g.arc(x, y, 2.3, 0, TAU); g.fill(); }
    P.at(20, -128 + p.hy, p.head - p.lean * .5, () => {
      const ear = (x, y, r, k, c) => P.at(x, y, r - p.lag * .16, () => { P.shape(h => { h.moveTo(-15, 6); h.quadraticCurveTo(-18, -30, -2, -56); h.quadraticCurveTo(18, -28, 17, 6); h.closePath(); }, c); P.shape(h => { h.moveTo(-6, 2); h.quadraticCurveTo(-8, -20, -1, -36); h.quadraticCurveTo(9, -18, 9, 2); h.closePath(); }, '#f79ab0', null, 0); }, k);
      ear(12, -46, .3, .92, FD);
      // mandibola
      P.at(-2, 6, p.open * .52, () => { P.shape(h => { h.moveTo(-14, -6); h.lineTo(70, -10); h.quadraticCurveTo(66, 18, 28, 20); h.quadraticCurveTo(-4, 22, -14, -6); }, FL); P.shape(h => { h.moveTo(0, -4); h.lineTo(62, -8); h.quadraticCurveTo(54, 9, 26, 10); h.quadraticCurveTo(6, 9, 0, -4); }, '#8c1238', h => h.ellipse(34, 12, 20, 9, 0, 0, TAU), 0); g.fillStyle = '#ff6f8f'; g.beginPath(); g.ellipse(34, 5, 19, 6, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 4; i++) { const x = 16 + i * 13; g.moveTo(x, -6); g.lineTo(x + 5, -17); g.lineTo(x + 10, -7); } g.fill(); });
      P.shape(h => { h.moveTo(-40, 4); h.lineTo(-52, -4); h.lineTo(-42, -12); h.lineTo(-53, -24); h.lineTo(-38, -28); h.bezierCurveTo(-34, -56, -6, -62, 14, -54); h.quadraticCurveTo(34, -46, 46, -34); h.quadraticCurveTo(76, -34, 92, -20); h.quadraticCurveTo(100, -4, 84, 0); h.quadraticCurveTo(50, 8, 14, 8); h.quadraticCurveTo(-18, 20, -40, 4); }, F, h => { h.moveTo(-70, -40); h.lineTo(-30, -36); h.quadraticCurveTo(-28, -6, 10, -2); h.lineTo(100, -5); h.lineTo(90, 30); h.lineTo(-70, 30); });
      P.shape(h => { h.moveTo(30, -10); h.quadraticCurveTo(60, -22, 86, -14); h.quadraticCurveTo(96, -3, 84, -1); h.quadraticCurveTo(56, 6, 24, 6); h.quadraticCurveTo(16, -2, 30, -10); }, FL, null, 0);
      g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 5; i++) { const x = 24 + i * 12.5, y = 6.5 - i * 1.3; g.moveTo(x, y - 2); g.lineTo(x + 6, y + 12); g.lineTo(x + 11, y - 3); } g.fill(); P.line([20, 7, 50, 8, 86, -1], st.c(F), st.w * .8);
      P.el(90, -21, 10.5, 8.5, INK, 0); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(88, -24, 3.6, 2.2, -.3, 0, TAU); g.fill();
      for (const [x, y, a, k] of [[-46, -8, -1.7, .75], [-46, -26, -1.35, .9], [-38, -42, -1.0, 1]]) punta(P, x + 7, y, a - p.lag * .12, 20 * k, 30 * k, CR); for (const [x, y, a, k] of [[8, -52, .35, .8], [-2, -54, .05, 1.1]]) punta(P, x, y, a - p.lag * .14, 17 * k, 30 * k, CR);
      ear(-20, -44, -.32, 1.06, F); anello(P, -30, -66 , 6.5, 3); P.at(-20, -44, -.32 - p.lag * .16, () => { P.shape(h => { h.moveTo(10, -32); h.lineTo(1, -29); h.lineTo(11, -21); h.closePath(); }, CR, null, st.w * .6); }, 1.06); macchie(P, [[-30, -12, 6, 4], [-22, -4, 5, 3], [-20, -18, 4, 3]], '#2b2a86', .35); macchie(P, [[52, -9, 1.9], [60, -11, 1.9], [57, -4, 1.9]], '#6a3a78', .9);
      eye(P, 36, -36, 9.5, 13, p, { bg: '#ffe34d', skin: F, lid: .3 }); eye(P, 12, -34, 13, 16, p, { bg: '#ffe34d', skin: F, lid: .3 });
      if (p.hurt < .3) { P.line([-8, -54 - p.brow * 2, 14, -50 + p.brow * 4, 25, -40 + p.brow * 5], INK, 7); P.line([4, -58, 7, -40, 3, -14], '#ffb0cc', 2.8); for (const y of [-53, -18]) P.line([0, y, 9, y - 2], '#ffb0cc', 2.2); }
    });
    { const a = p.arm, [x, y] = hand(16, -106, a, 52 * p.reach); P.limb(14, -106, x, y, -12, 18, F, 15); claw(x, y, -a, F); }
  });
  leg(f[1], 9, F);
  if (p.smear > .02) smear(P, p, 52, -100, 96, '#ffffff', 3);
}
function smear(P, p, x, y, R, col, n) { const g = P.g; g.save(); g.translate(p.x, p.y); g.globalAlpha = Math.min(1, p.smear * 1.3); g.fillStyle = col; for (let i = 0; i < n; i++) { const r = R + 6 - i * (n > 1 ? 17 : 0), w = n > 1 ? 9 : 34; g.beginPath(); g.arc(x + 8, y + 14, r, -1.15, .72 + i * .05); g.arc(x + 2 - w * .3, y + 14, r - w * .2, .72 + i * .05, -1.15, true); g.fill(); } g.restore(); }

// ================= ORCO =================
function orco(g, p, t, st) {
  const P = Pen(g, st), S = ['#dff25a', '#6cb22f', '#12604f'], SD = ['#9ccf4a', '#458f35', '#0f4a4a'], SL = ['#fff8b0', '#d5e86a', '#7fb04a'], B = ['#e88a4a', '#93401f', '#451533'], FE = ['#ffffff', '#93a0bd', '#3f3f74'], RO = '#e8283f', f = feet(p, 32, 27, 17), hy = -44 * p.sy + p.y; p.iris = ['#ffd34a', '#e2471f', '#701033'];
  const leg = (q, x, c) => { const ox = q[0] + p.x * .15, oy = q[1] + (p.legs == null ? p.y : p.y * .3); P.limb(p.x * .7 + x, hy, ox, oy - 10, -5, 31, c, 27); P.at(ox, oy, q[2] * .7, () => { P.shape(h => { h.moveTo(-20, 0); h.quadraticCurveTo(-22, -20, 4, -20); h.quadraticCurveTo(31, -17, 32, 0); h.closePath(); }, c); for (const i of [10, 20, 29]) P.shape(h => h.ellipse(i, -4, 5, 5, 0, 0, TAU), '#fff3d0', null, st.w * .55); }); };
  const fist = (x, y, r, c) => P.at(x, y, r, () => { P.shape(h => { h.moveTo(-18, -8); h.quadraticCurveTo(-24, 18, -4, 23); h.quadraticCurveTo(20, 26, 21, 4); h.quadraticCurveTo(18, -16, -18, -8); }, c); P.line([-6, 9, -5, 20], st.c(c), st.w * .6); P.line([6, 10, 7, 21], st.c(c), st.w * .6); });
  leg(f[0], -28, SD);
  body(P, p, 0, () => {
    { const a = -p.armB * .5 - .45 + (p.armB - .42) * .9, [x, y] = hand(-52, -132, a, 74); P.limb(-50, -132, x, y, 16, 26, SD, 35); fist(x, y, -a * .4, SD); }
    P.shape(h => { h.moveTo(-64, -64); h.bezierCurveTo(-84, -150, -54, -204, 4, -204); h.bezierCurveTo(66, -204, 84, -150, 68, -64); h.quadraticCurveTo(50, -32, 0, -32); h.quadraticCurveTo(-52, -32, -64, -64); }, S, h => { h.moveTo(-100, -210); h.lineTo(-34, -210); h.bezierCurveTo(-56, -140, -44, -60, 10, -30); h.lineTo(-100, -20); });
    macchie(P, [[-50, -120, 8, 6], [-40, -104, 5], [-56, -98, 4], [-34, -178, 7, 5], [-22, -188, 4], [58, -120, 5], [-46, -150, 5]], '#12604f', .5);
    P.shape(h => { h.moveTo(-10, -88); h.quadraticCurveTo(28, -104, 64, -88); h.quadraticCurveTo(66, -56, 40, -46); h.quadraticCurveTo(-4, -46, -10, -88); }, SL, null, 0); P.line([26, -66, 29, -62, 32, -66], st.c(S), st.w * .7); P.line([42, -90, 48, -82, 50, -70], '#a8476a', 3.4); for (const [x, y] of [[42, -86], [46, -79], [49, -72]]) P.line([x - 4, y + 2, x + 5, y - 2], '#a8476a', 2.6);
    // gonnellino e cintura
    const w = p.lag * 6; P.shape(h => { h.moveTo(-64, -62); h.quadraticCurveTo(0, -46, 68, -62); h.lineTo(63 - w * .3, -24); h.lineTo(46 - w, -34); h.lineTo(30 - w, -17); h.lineTo(10 - w, -32); h.lineTo(-10 - w, -17); h.lineTo(-30 - w, -32); h.lineTo(-52 - w, -20); h.closePath(); }, B, h => { h.moveTo(-90, -70); h.lineTo(-24, -60); h.lineTo(-22, 0); h.lineTo(-90, 0); });
    P.shape(h => { h.moveTo(-66, -70); h.quadraticCurveTo(0, -54, 70, -70); h.lineTo(68, -56); h.quadraticCurveTo(0, -40, -64, -56); h.closePath(); }, '#4a2a3a', null, st.w * .8); teschio(P, 28, -56, 1.5); P.at(-34, -52, .1 + p.lag * .1, () => { P.line([0, -8, 0, 4], INK, 3); teschio(P, 0, 10, .8); });
    // cinghia di cuoio
    P.shape(h => { h.moveTo(-58, -172); h.lineTo(-44, -184); h.quadraticCurveTo(14, -112, 66, -84); h.lineTo(67, -70); h.quadraticCurveTo(0, -104, -58, -172); }, ['#c4683a', '#7a3324', '#3d1433']); for (const [x, y] of [[-40, -164], [-22, -143], [50, -86]]) ball(P, x, y, 3.4, FE);
    // testa nel corpo
    P.at(18, -146 + p.hy * .6, p.head * .5, () => {
      P.shape(h => { h.moveTo(-52, -20); h.quadraticCurveTo(-84, -40, -92, -28 - p.lag * 4); h.quadraticCurveTo(-82, -4, -52, 2); h.closePath(); }, S); P.shape(h => h.ellipse(-80, -13 - p.lag * 2, 7, 7, 0, 0, TAU), 'rgba(0,0,0,0)', null, 0); g.strokeStyle = '#ffcf4a'; g.lineWidth = 4; g.beginPath(); g.arc(-79, -12 - p.lag * 2, 7, .4, 5.2); g.stroke();
      P.at(4, 8, p.open * .16, () => { const d = p.open * 20;   // mascellone
        P.shape(h => { h.moveTo(-36, -2); h.lineTo(58, -2); h.lineTo(54, 14 + d); h.lineTo(-28, 14 + d); }, '#7a1236', null, st.w * .8); g.fillStyle = '#ff6f8f'; g.beginPath(); g.ellipse(18, 14 + d, 24, 9, 0, 0, TAU); g.fill();
        P.shape(h => { h.moveTo(-42, 0 + d * .6); h.quadraticCurveTo(-28, 12 + d, 14, 10 + d); h.quadraticCurveTo(50, 10 + d, 63, -4 + d * .7); h.quadraticCurveTo(76, 30 + d, 46, 40 + d); h.quadraticCurveTo(8, 48 + d, -30, 36 + d); h.quadraticCurveTo(-50, 24 + d, -42, 0 + d * .6); }, SL, h => { h.moveTo(-60, 26 + d); h.quadraticCurveTo(10, 40 + d, 80, 20 + d); h.lineTo(80, 60 + d); h.lineTo(-60, 60 + d); });
        for (const [x, y, k] of [[-18, 9 + d, 1], [42, 8 + d, 1.12]]) P.shape(h => { h.moveTo(x - 9 * k, y + 3); h.quadraticCurveTo(x - 7 * k, y - 20 * k, x + 3 * k, y - 29 * k); h.quadraticCurveTo(x + 11 * k, y - 12 * k, x + 9 * k, y + 3); h.closePath(); }, ['#ffffff', '#ffeec0', '#c98a6a'], null, st.w * .8); { const d2 = p.open * 20; P.shape(h => { h.moveTo(35, -4 + d2); h.lineTo(52, -2 + d2); h.lineTo(52, 5 + d2); h.lineTo(34, 3 + d2); h.closePath(); }, '#ffc93d', null, st.w * .7); } });
      P.shape(h => { h.moveTo(14, -18); h.quadraticCurveTo(44, -24, 50, -8); h.quadraticCurveTo(50, 6, 32, 5); h.quadraticCurveTo(10, 5, 14, -18); }, S, h => h.ellipse(26, 6, 24, 7, 0, 0, TAU)); g.fillStyle = INK; g.beginPath(); g.ellipse(26, -1, 3.5, 2.4, 0, 0, TAU); g.ellipse(39, -1, 3.5, 2.4, 0, 0, TAU); g.fill();
      { g.save(); g.globalAlpha = .9; for (const [a, b, c, d, e, f2] of [[-34, -34, -20, -20, -30, -4], [-22, -36, -9, -20, -18, -2]]) P.line([a, b, c, d, e, f2], RO, 6.5); g.restore(); }
      eye(P, 42, -27, 11, 12, p, { bg: '#fff', skin: S, lid: .5 }); eye(P, 12, -27, 14, 14, p, { bg: '#fff', skin: S, lid: .5 });
      if (p.hurt < .3) { const b = 2 + p.brow * 6; P.shape(h => { h.moveTo(-10, -47 - b * .5); h.lineTo(24, -42 + b * .7); h.lineTo(29, -42 + b * .7); h.lineTo(58, -47 - b * .5); h.lineTo(57, -39 - b * .5); h.quadraticCurveTo(28, -29 + b * .8, -8, -38 - b * .4); h.closePath(); }, '#3b2430', null, st.w * .55); }
      // ciuffo
      P.at(-10, -56, p.lag * .14, () => { P.shape(h => { h.moveTo(-9, 4); h.quadraticCurveTo(-34, -20, -30, -44); h.quadraticCurveTo(-12, -30, 0, -40); h.quadraticCurveTo(2, -26, 20, -28); h.quadraticCurveTo(12, -10, 10, 4); h.closePath(); }, ['#ffb03f', '#e2341f', '#6a1040'], null, 0 || st.w, () => { P.line([-2, 2, -14, -16, -20, -34], '#ffd98a', 2.6); P.line([4, 2, 4, -14, 2, -30], '#ffd98a', 2.6); }); P.shape(h => h.roundRect(-13, -5, 27, 10, 4), '#f0304a', null, st.w * .7); });
    });
    { const a = p.arm * .92 + .12, L = 70 * lerp(1, p.reach, .7), [x, y] = hand(62, -104, a, L);   // braccio con la clava
      P.at(x, y, -a + 2.2 + (p.at != null ? K(p.at, [[0, 0], [.17, -.5], [.25, -.55, 'i'], [.62, 0]]) : 0), () => { P.shape(h => { h.moveTo(-8, 20); h.lineTo(-9, -24); h.quadraticCurveTo(-25, -62, -21, -96); h.quadraticCurveTo(0, -116, 21, -96); h.quadraticCurveTo(25, -62, 9, -24); h.lineTo(8, 20); h.closePath(); }, ['#ffc27a', '#b0622c', '#54203a'], h => { h.rect(-40, -130, 34, 160); }, 0 || st.w, () => { P.line([-6, -40, -12, -66, -8, -92], '#6b2f22', 3); P.line([10, -48, 14, -70, 10, -94], '#6b2f22', 3); }); for (const y of [-40, -84]) P.shape(h => { h.moveTo(-20, y); h.quadraticCurveTo(0, y + 8, 20, y); h.lineTo(20, y + 9); h.quadraticCurveTo(0, y + 17, -20, y + 9); h.closePath(); }, FE, null, st.w * .8); P.shape(h => h.roundRect(-10, 6, 20, 15, 3), '#7a3324', null, st.w * .7); P.line([4, -56, 8, -66, 4, -76], '#7a4220', 4); for (const [a, b, r] of [[-23, -72, -1.5], [23, -84, 1.5], [22, -58, 1.6], [0, -106, 0]]) P.at(a, b, r, () => P.shape(h => { h.moveTo(-7, 2); h.lineTo(0, -16); h.lineTo(7, 2); h.closePath(); }, '#eef2f7', null, st.w * .7)); });
      P.limb(60, -106, x, y, -12, 29, S, 39); { const mx = lerp(60, x, .55), my = lerp(-106, y, .55); P.at(mx, my, -a, () => { for (const k of [-7, 3]) P.line([-13, k, 0, k + 6, 14, k], RO, 5); }); P.at(lerp(60, x, .86), lerp(-106, y, .86), -a, () => P.shape(h => h.roundRect(-21, -9, 42, 15, 4), ['#c4683a', '#7a3324', '#3d1433'])); } fist(x, y, -a, S);
      // spallaccio di ferro
      P.at(68, -108, .42 - a * .12, () => { for (const [q, z] of [[-.75, 0], [0, -5], [.75, 0]]) P.at(0, z, q, () => punta(P, 0, -20, 0, 14, 22, ['#ffffff', '#ffe9c0', '#b07a70'])); P.shape(h => { h.moveTo(-29, 12); h.bezierCurveTo(-30, -32, 30, -32, 29, 12); h.quadraticCurveTo(0, 2, -29, 12); }, FE); for (const q of [-18, 0, 18]) ball(P, q, 1 - (q ? 0 : 3), 3, '#ffc93d'); }, .82); }
  });
  leg(f[1], 27, S);
  if (p.smear > .02) smear(P, p, 40, -110, 150, '#fff2b8', 1);
}

// ================= STREGA =================
function strega(g, p, t, st) {
  const P = Pen(g, st), S = ['#f2ff8a', '#8fd64a', '#1f8a7a'], V = ['#d06bff', '#6a2fc4', '#24146e'], VD = ['#8a4ae0', '#43208f', '#1c0f54'], H = ['#ffd84a', '#ff6a2e', '#c41a7a'], f = feet(p, 13, 23, 20), hy = -40 * p.sy + p.y; p.iris = ['#c8ff6a', '#1fb86a', '#0c4f5a'];
  const leg = (q, x) => { const ox = q[0] + p.x * .15, oy = q[1] + (p.legs == null ? p.y : p.y * .3); const [cx, cy] = P.limb(p.x * .7 + x, hy, ox, oy - 14, -7, 11, '#fff0dc', 10); for (let i = 1; i < 5; i++) { const k = i / 5, m = 1 - k, X = m * m * (p.x * .7 + x) + 2 * m * k * cx + k * k * ox, Y = m * m * hy + 2 * m * k * cy + k * k * (oy - 14); g.strokeStyle = '#e0246a'; g.lineWidth = 4; g.beginPath(); g.moveTo(X - 4.5, Y); g.lineTo(X + 4.5, Y + .5); g.stroke(); }
    P.at(ox, oy, q[2], () => { P.shape(h => { h.moveTo(-9, 0); h.lineTo(-10, -20); h.lineTo(8, -20); h.quadraticCurveTo(10, -10, 26, -10); h.quadraticCurveTo(36, -14, 33, -21); h.quadraticCurveTo(43, -4, 28, 0); h.closePath(); }, VD); P.shape(h => h.roundRect(-12, -24, 23, 8, 3), '#ffcf4a', null, st.w * .7); }); };
  leg(f[0], -8); leg(f[1], 12);
  body(P, p, 0, () => {
    const w = p.lag * 9;
    // capelli dietro
    P.at(4, -122 + p.hy, p.head, () => P.shape(h => { h.moveTo(-6, -44); h.bezierCurveTo(-40, -44, -44, -6, -58 - w * .8, 26 - w); h.lineTo(-42 - w * .5, 22 - w * .6); h.lineTo(-44 - w * .4, 46 - w); h.lineTo(-28 - w * .3, 30 - w * .5); h.lineTo(-22, 48 - w * .5); h.quadraticCurveTo(-6, 20, 4, -10); h.closePath(); }, H, h => { h.moveTo(-70, 40); h.quadraticCurveTo(-30, 0, 0, -20); h.lineTo(6, 60); h.lineTo(-70, 70); }));
    { const a = -p.armB * .6 - .2 + (p.armB - .42) * 1.1, [x, y] = hand(-8, -100, a, 42); P.limb(-8, -100, x, y, 8, 11, VD, 22); P.at(x, y, -a, () => P.el(0, 6, 8, 8, S)); }
    P.shape(h => { h.moveTo(-12, -112); h.quadraticCurveTo(8, -122, 24, -111); h.quadraticCurveTo(28, -72, 52 - w * .3, -28); h.lineTo(40 - w * .6, -35); h.lineTo(28 - w * .7, -21); h.lineTo(12 - w * .7, -33); h.lineTo(-4 - w * .7, -20); h.lineTo(-20 - w * .8, -33); h.lineTo(-44 - w, -24); h.quadraticCurveTo(-24, -70, -12, -112); }, V, h => { h.moveTo(-60, -10); h.lineTo(-20, -120); h.lineTo(2, -116); h.quadraticCurveTo(-8, -66, -2 - w * .7, -10); });
    for (const [x, y, q] of [[2, -46, 5.5], [24, -56, 4.5], [36 - w * .4, -36, 5], [14 - w * .4, -28, 3.6], [-12 - w * .4, -36, 4], [18, -40, 3], [12, -96, 3.6], [2, -88, 3]]) stella(P, x, y, q, '#ffe27a', .2); P.shape(h => { h.moveTo(-6, -58); h.quadraticCurveTo(-16, -52, -8, -42); h.quadraticCurveTo(-22, -42, -20, -53); h.quadraticCurveTo(-16, -62, -6, -58); }, '#ffe27a', null, st.w * .4);
    P.shape(h => { h.moveTo(-21, -78); h.quadraticCurveTo(8, -68, 31, -80); h.lineTo(34, -69); h.quadraticCurveTo(8, -56, -25, -66); h.closePath(); }, '#ffcf4a', null, st.w * .8); for (const [x, c, a] of [[-12, '#ff4f8a', .1], [2, '#4fd0ff', 0], [16, '#ffb52e', -.1]]) P.at(x, -64, a + p.lag * .1, () => { P.shape(h => { h.moveTo(-3, 0); h.lineTo(-3, 5); h.bezierCurveTo(-10, 9, -8, 19, 0, 19); h.bezierCurveTo(8, 19, 10, 9, 3, 5); h.lineTo(3, 0); h.closePath(); }, c, null, st.w * .65); P.line([-3, 0, 3, 0], '#8a5a30', 3.4); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(2.5, 10, 1.7, 0, TAU); g.fill(); });
    P.at(8, -120 + p.hy, p.head - p.lean * .4, () => {
      const o = p.open;
      P.shape(h => { h.moveTo(-28, -10); h.bezierCurveTo(-36, -46, -6, -62, 20, -54); h.quadraticCurveTo(36, -44, 34, -22); h.quadraticCurveTo(30, -12, 34, -6); h.lineTo(36, 0 + o * 12); h.quadraticCurveTo(58, -4 + o * 12, 60, 8 + o * 12); h.quadraticCurveTo(48, 26 + o * 13, 18, 20 + o * 11); h.quadraticCurveTo(-20, 16, -28, -10); }, S, h => { h.moveTo(-50, -60); h.lineTo(-14, -50); h.bezierCurveTo(-20, -8, 0, 10, 62, 8 + o * 13); h.lineTo(60, 50); h.lineTo(-50, 40); });
      if (o > .2) { P.shape(h => { h.moveTo(4, -7); h.quadraticCurveTo(20, -3, 35, -7); h.quadraticCurveTo(38, 4 + o * 11, 22, 8 + o * 10); h.quadraticCurveTo(6, 6 + o * 7, 4, -7); }, '#7a1236', null, st.w * .7); g.fillStyle = '#fff'; g.fillRect(22, -5, 6, 6); g.fillStyle = '#ff6f8f'; g.beginPath(); g.ellipse(21, 5 + o * 8, 9, 4, 0, 0, TAU); g.fill(); }
      else { P.line([2, -3, 18, 9, 36, -3], st.c(S), st.w * .85); P.line([-1, -6, 2, -3, 3, 0], st.c(S), st.w * .7); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(20, 2); g.lineTo(26, 1); g.lineTo(24, 9); g.closePath(); g.fill(); }
      eye(P, 34, -38, 9, 12, p, { bg: '#fff', skin: '#9a5be0', lid: .45 }); eye(P, 8, -36, 14, 16, p, { bg: '#fff', skin: '#9a5be0', lid: .45 });
      macchie(P, [[-18, -14, 4.5], [-12, -4, 3], [-20, -28, 3]], '#1f8a7a', .5); macchie(P, [[-2, -14, 7, 4]], '#ff7a6a', .45); ball(P, 42, 14 + p.open * 12, 3.2, '#4f9a5a');
      P.shape(h => { h.moveTo(20, -30); h.quadraticCurveTo(46, -40, 62, -24); h.quadraticCurveTo(74, -12, 66, 2 + p.lag * 2); h.quadraticCurveTo(56, -10, 42, -11); h.quadraticCurveTo(24, -10, 20, -30); }, ['#fff08a', '#c6de5a', '#5aa84a'], h => { h.moveTo(18, -18); h.quadraticCurveTo(48, -20, 66, 4); h.lineTo(40, 4); h.lineTo(16, -6); }); P.el(52, -31, 4.5, 4, '#7fa83a', st.w * .55); P.line([31, -15, 34, -19, 38, -16], st.c(S), st.w * .55);
      // cappello
      P.at(-2, -57, -.13 + p.lag * .035, () => { const q = p.lag * 12;
        P.shape(h => { h.moveTo(-30, 0); h.bezierCurveTo(-22, -34, -14, -52, -20 - q * .3, -68 - q * .1); h.quadraticCurveTo(-38 - q * .8, -76, -58 - q, -62 + q * .5); h.quadraticCurveTo(-40 - q * .8, -104, -2 - q * .4, -96); h.bezierCurveTo(16, -84, 22, -40, 40, 0); h.closePath(); }, V, h => { h.moveTo(-70, 0); h.lineTo(-60 - q, -90); h.quadraticCurveTo(-6, -90, -8, -60); h.quadraticCurveTo(-10, -30, -2, 4); });
        P.at(-10, -46, -.15, () => { P.shape(h => h.rect(-7, -7, 15, 14), ['#ff9ad0', '#d82a7c', '#6a1060'], null, st.w * .6); for (const [a, b] of [[-7, -3], [-7, 4], [8, -3], [8, 4]]) P.line([a - 3, b, a + 3, b], '#ffe9c0', 2); }); for (const [x, y, z] of [[6, -58, 5], [16, -36, 4], [-4, -78, 3.6], [22, -50, 2.6]]) stella(P, x - q * .2, y, z, '#ffe27a', .4); P.at(-58 - q, -58 + q * .5, p.lag * .5, () => { P.line([0, 0, 0, 10], INK, 2.4); P.shape(h => { h.moveTo(3, 10); h.quadraticCurveTo(-10, 14, -1, 27); h.quadraticCurveTo(-16, 26, -13, 15); h.quadraticCurveTo(-8, 7, 3, 10); }, '#ffd23f', null, st.w * .6); });
        P.shape(h => { h.moveTo(-31, -4); h.lineTo(-26, -22); h.quadraticCurveTo(8, -12, 33, -20); h.lineTo(39, -4); h.closePath(); }, H, null, st.w * .85); P.shape(h => h.roundRect(4, -20, 20, 17, 4), '#ffcf4a', null, st.w * .75);
        P.shape(h => { h.moveTo(-62, 4 - q * .2); h.quadraticCurveTo(-20, -14, 14, -9); h.quadraticCurveTo(50, -10, 68, -4 + q * .3); h.quadraticCurveTo(50, 14, 8, 12); h.quadraticCurveTo(-34, 14, -62, 4 - q * .2); }, VD); P.at(-40, -3 - Math.max(0, p.lag) * 4 - (p.hot ? p.hot * 5 : 0), -.12, () => rana(P, p, t)); });
    });
    { const a = p.arm, L = 48 * p.reach, [x, y] = hand(18, -100, a, L); const has = p.at == null || p.at < .235 || p.at > .5, gk = p.at != null && p.at > .5 ? clamp((p.at - .5) / .1, 0, 1) : 1;
      if (has) P.at(x, y, -a * .55 + .15, () => bottle(P, t, st), gk);
      P.limb(18, -100, x, y, -9, 12, V, 25); P.at(x, y, -a, () => { P.el(0, 7, 8.5, 9, S); }); }
  });
}
function rana(P, p, t) { const g = P.g, st = P.st, gf = 1 + Math.max(0, sin(t * 3.3)) * .16, C = ['#ffe34a', '#ff8a2a', '#c4264a']; for (const x of [-11, 11]) P.shape(h => h.ellipse(x, 0, 6, 5, x > 0 ? .4 : -.4, 0, TAU), C, null, st.w * .7); P.shape(h => { h.moveTo(-14, 1); h.bezierCurveTo(-17, -17, 17, -17, 14, 1); h.quadraticCurveTo(0, 6, -14, 1); }, C, null, st.w * .85); P.shape(h => h.ellipse(1, -3, 8 * gf, 5 * gf, 0, 0, TAU), '#fff0c0', null, 0); for (const x of [-7, 8]) { P.shape(h => h.arc(x, -13, 5.2, 0, TAU), '#ffffff', null, st.w * .7); g.fillStyle = INK; g.beginPath(); g.arc(x + 1.4, -13, 2.4, 0, TAU); g.fill(); } P.line([-7, -6, 1, -3.4, 9, -6], INK, 2.2); }
function bottle(P, t, st) { const g = P.g; luce(P, 0, 34, 44, '#7dff6a', .8); P.shape(h => { h.moveTo(-5, 4); h.lineTo(-5, 14); h.bezierCurveTo(-26, 24, -22, 52, 0, 52); h.bezierCurveTo(22, 52, 26, 24, 5, 14); h.lineTo(5, 4); h.closePath(); }, '#d8f6ff', null, st.w * .85); g.save(); g.beginPath(); g.ellipse(0, 34, 15, 14, 0, 0, TAU); g.clip(); g.fillStyle = '#5ff06a'; g.fillRect(-20, 30 + sin(t * 7) * 1.5, 40, 30); g.fillStyle = '#d6ffce'; for (let i = 0; i < 3; i++) { const k = (t * 1.1 + i / 3) % 1; g.beginPath(); g.arc(-6 + i * 6, 47 - k * 17, 2.4 * (1 - k * .5), 0, TAU); g.fill(); } g.restore(); P.shape(h => h.roundRect(-7, 0, 14, 7, 2), '#b8713a', null, st.w * .6); }


// attrezzi in comune
const oyOf = (q, p) => q[1] + (p.legs == null ? p.y : p.y * .3), oxOf = (q, p) => q[0] + p.x * .15;
function boot(P, x, y, r, c, k, top) { P.at(x, y, r, () => { P.shape(h => { h.moveTo(-10, 0); h.lineTo(-11, -20); h.lineTo(9, -20); h.quadraticCurveTo(10, -13, 20, -12); h.quadraticCurveTo(28, -9, 27, 0); h.closePath(); }, c); if (top) P.shape(h => h.roundRect(-14, -27, 27, 11, 4), top, null, P.st.w * .85); }, k); }
function ball(P, x, y, r, c) { P.shape(h => h.ellipse(x, y, r, r, 0, 0, TAU), c); }
function bomb(P, t) { const g = P.g; P.line([4, -14, 10, -26, 18, -22], '#8a5a30', 4.5); P.shape(h => h.arc(0, 0, 16, 0, TAU), '#3c3556', h => h.ellipse(-6, 8, 18, 14, 0, 0, TAU)); P.at(4, -14, .3, () => P.shape(h => h.roundRect(-6, -5, 12, 8, 2), '#8d86a8', null, P.st.w * .7)); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(6, -6, 4, 3, .6, 0, TAU); g.fill(); const f = 5 + sin(t * 40) * 2; g.fillStyle = '#ff9a2e'; g.beginPath(); g.arc(18, -23, f, 0, TAU); g.fill(); g.fillStyle = '#fff3a0'; g.beginPath(); g.arc(18, -23, f * .5, 0, TAU); g.fill(); }
function pot(P) { P.shape(h => { h.moveTo(-26, -12); h.quadraticCurveTo(-36, 22, 0, 24); h.quadraticCurveTo(36, 22, 26, -12); h.closePath(); }, '#4a4560', h => { h.rect(-40, -20, 24, 50); }); P.shape(h => h.ellipse(0, -13, 29, 9, 0, 0, TAU), '#6d6788'); P.shape(h => h.ellipse(0, -13, 21, 5.5, 0, 0, TAU), '#ff7a2e', null, P.st.w * .6); }
function spindle(P) { P.shape(h => h.roundRect(-3.5, -32, 7, 64, 3), '#a8692e', null, P.st.w * .8); P.shape(h => { h.moveTo(-5, -20); h.quadraticCurveTo(-21, 0, -5, 20); h.lineTo(5, 20); h.quadraticCurveTo(21, 0, 5, -20); h.closePath(); }, '#ffd23f', h => { h.rect(-30, -30, 24, 60); }); for (const y of [-9, 0, 9]) P.line([-11, y + 3, 0, y - 2, 11, y - 4], '#b87a12', 2.6); }

// ================= UNCINO =================
function uncino(g, p, t, st) {
  const P = Pen(g, st), C = '#1fa3a0', CD = '#15777c', SK = '#f6b88a', R = '#9c2350', M = '#ff8a2b', G2 = '#ffcf4a', f = feet(p, 15, 27, 21), hy = -52 * p.sy + p.y;
  const leg = (q, x, c) => { P.limb(p.x * .7 + x, hy, oxOf(q, p), oyOf(q, p) - 18, -10, 14, '#f3ead6', 12); boot(P, oxOf(q, p), oyOf(q, p), q[2], c, 1, c); };
  leg(f[0], -8, '#3a2440');
  body(P, p, 0, () => { const w = p.lag * 9;
    { const [x, y] = hand(-16, -112, -p.armB * .6 - .3 + (p.armB - .42) * 1.1, 44); P.limb(-16, -112, x, y, 9, 15, CD, 20); P.at(x, y, -p.armB * .4, () => { P.shape(h => h.roundRect(-11, -3, 22, 11, 4), G2, null, st.w * .85); g.lineCap = 'round'; for (const [c, z] of [[INK, 6 + st.w * 1.7], ['#e8edf5', 6]]) { g.strokeStyle = c; g.lineWidth = z; g.beginPath(); g.moveTo(0, 12); g.lineTo(0, 19); g.arc(9, 23, 10, Math.PI, .1, true); g.stroke(); } }); }
    P.shape(h => { h.moveTo(-26, -122); h.quadraticCurveTo(4, -134, 30, -120); h.quadraticCurveTo(28, -80, 32, -56); h.lineTo(20 - w * .2, -40); h.lineTo(-4 - w * .5, -44); h.lineTo(-20 - w, -24); h.lineTo(-44 - w, -30); h.quadraticCurveTo(-26, -76, -26, -122); }, C, h => { h.moveTo(-70, -10); h.lineTo(-40, -130); h.lineTo(-10, -128); h.quadraticCurveTo(-8, -80, -16 - w, -20); });
    P.shape(h => { h.moveTo(6, -122); h.lineTo(28, -118); h.quadraticCurveTo(25, -84, 28, -62); h.lineTo(12, -60); h.quadraticCurveTo(6, -90, 6, -122); }, '#fff4df', null, st.w * .7); for (const y of [-100, -84]) ball(P, 2, y, 3.6, G2);
    P.shape(h => { h.moveTo(-32, -72); h.quadraticCurveTo(2, -62, 32, -72); h.lineTo(33, -60); h.quadraticCurveTo(0, -49, -33, -59); h.closePath(); }, '#3a2440', null, st.w * .85); P.shape(h => h.roundRect(12, -71, 17, 15, 3), G2, null, st.w * .8);
    P.at(8, -126 + p.hy, p.head - p.lean * .4, () => {
      P.shape(h => { h.moveTo(-18, -34); h.bezierCurveTo(-44 - w * .3, -26, -30 - w * .5, 0, -46 - w, 16); h.quadraticCurveTo(-26 - w * .4, 26, -8, 8); h.closePath(); }, M);
      P.at(12, 0, p.open * .3, () => P.shape(h => { h.moveTo(-22, -10); h.lineTo(24, -10); h.quadraticCurveTo(26, 14, 8, 15); h.quadraticCurveTo(-16, 14, -22, -10); }, SK));
      P.shape(h => { h.moveTo(-24, -10); h.bezierCurveTo(-28, -48, 0, -56, 26, -48); h.quadraticCurveTo(38, -36, 36, -14); h.quadraticCurveTo(34, -2, 14, -2); h.quadraticCurveTo(-14, 0, -24, -10); }, SK, h => { h.rect(-40, -60, 28, 70); });
      if (p.open > .25) P.shape(h => h.ellipse(20, 0, 10, 4 + p.open * 6, 0, 0, TAU), '#7a1236', null, st.w * .7);
      P.shape(h => { h.moveTo(22, -28); h.quadraticCurveTo(50, -34, 52, -20); h.quadraticCurveTo(50, -8, 30, -12); h.closePath(); }, mix(SK, '#ff5a5a', .22));
      P.shape(h => { const q = p.lag * 3; h.moveTo(28, -14); h.bezierCurveTo(44, -16, 52, -2, 66, -12 + q); h.quadraticCurveTo(66, 12, 44, 8); h.quadraticCurveTo(32, 6, 26, -5); h.bezierCurveTo(16, 10, -10, 12, -16, -8 + q); h.bezierCurveTo(-4, 0, 6, -16, 28, -14); }, M);
      eye(P, 32, -34, 8, 10, p, { skin: SK, lid: .3 });
      P.line([-22, -44, 6, -34, 34, -46], INK, 4); P.shape(h => { h.moveTo(-5, -42); h.lineTo(18, -44); h.quadraticCurveTo(18, -24, 6, -23); h.quadraticCurveTo(-6, -26, -5, -42); }, '#2b1a38');
      P.at(4, -46, -.06 + p.lag * .03, () => { P.shape(h => { const q = p.lag * 9; h.moveTo(-22, -14); h.bezierCurveTo(-44 - q, -30, -66 - q, -28, -80 - q * 1.4, -12); h.bezierCurveTo(-66 - q, -46, -40 - q * .5, -52, -14, -30); h.closePath(); }, '#fff4df');
        P.shape(h => { h.moveTo(-26, 0); h.quadraticCurveTo(-24, -36, 6, -38); h.quadraticCurveTo(34, -36, 34, 0); h.closePath(); }, R); P.shape(h => { h.moveTo(-46, -20); h.quadraticCurveTo(-30, -2, 4, -6); h.quadraticCurveTo(38, -4, 56, -22); h.quadraticCurveTo(54, 6, 6, 7); h.quadraticCurveTo(-42, 8, -46, -20); }, R, h => { h.moveTo(-60, 0); h.quadraticCurveTo(0, 6, 60, -6); h.lineTo(60, 20); h.lineTo(-60, 20); }); P.line([-43, -14, -26, 3, 6, -1, 38, 1, 53, -16], G2, 3.4);
        P.shape(h => { h.arc(8, -17, 7.5, 0, TAU); }, '#fff', null, st.w * .6); g.fillStyle = INK; g.beginPath(); g.arc(5.5, -18, 1.9, 0, TAU); g.arc(11, -18, 1.9, 0, TAU); g.fill(); });
    });
    { const ar = p.at != null ? K(p.at, [[0, .55], [.17, 1.25, 'o'], [.235, 1.5, 'i'], [.3, 2.35, 'o'], [.62, .55]]) : p.arm, L = p.at != null ? K(p.at, [[0, 50], [.17, 40], [.235, 62, 'i'], [.3, 46, 'o'], [.62, 50]]) : 50, [x, y] = hand(20, -110, ar, L);
      P.at(x, y, -ar + 1.35, () => { P.shape(h => { h.moveTo(-10, 12); h.quadraticCurveTo(-8, -2, 2, -7); h.lineTo(48, -9); h.lineTo(48, 3); h.lineTo(10, 5); h.lineTo(2, 17); h.closePath(); }, '#8a4b2a'); P.shape(h => h.roundRect(14, -12, 38, 11, 3), '#c9d2de'); P.shape(h => h.roundRect(48, -14, 8, 15, 3), G2, null, st.w * .85); });
      P.limb(20, -110, x, y, -10, 16, C, 21); P.at(x, y, -ar, () => { P.shape(h => h.roundRect(-13, -8, 26, 10, 4), '#fff4df', null, st.w * .85); ball(P, 0, 8, 9.5, SK); }); }
  });
  leg(f[1], 12, '#4d3056');
  if (p.at > .235 && p.at < .33) { const k = (p.at - .235) / .095; P.at(p.x + 146, -124, 0, () => { g.globalAlpha = 1 - k; P.shape(h => { for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, q = (i % 2 ? 13 : 30) * (.7 + k * .6); h.lineTo(cos(a) * q, sin(a) * q); } h.closePath(); }, '#ffe14d'); g.globalAlpha = 1; }); }
}

// ================= GOBLIN =================
function goblin(g, p, t, st) {
  const P = Pen(g, st), S = ['#d9ff6a', '#35c98a', '#0b6f86'], SD = ['#7fdc8a', '#1f9a84', '#0c4f70'], SL = ['#fffbd0', '#d8f59a', '#7fcf8a'], V = ['#ffa05a', '#b34a24', '#5a1c3a'], OT = ['#ffe58a', '#d99a2e', '#7d4420'], CR = ['#ffd23f', '#ff5a2a', '#c01a6a'], f = feet(p, 14, 24, 20), hy = -34 * p.sy + p.y; p.iris = ['#ff9ad0', '#e0246a', '#6a0f4a'];
  const leg = (q, x, c) => { P.limb(p.x * .7 + x, hy, oxOf(q, p), oyOf(q, p) - 8, -8, 12, c, 10); P.at(oxOf(q, p), oyOf(q, p), q[2], () => P.shape(h => { h.moveTo(-10, 0); h.quadraticCurveTo(-12, -13, 4, -13); h.quadraticCurveTo(16, -13, 34, -5); h.quadraticCurveTo(36, 0, 30, 0); h.closePath(); }, c)); };
  leg(f[0], -8, SD);
  body(P, p, 0, () => {
    // zaino pieno di bombe
    P.at(-34, -58, -.16 + p.lag * .05, () => { for (const [x, y, k, a] of [[-14, -32, .74, -.3], [8, -36, .82, .15]]) P.at(x, y, a, () => bomb(P, t + x), k); P.at(-2, -30, .1, () => { for (const x of [-9, 0]) P.shape(h => h.roundRect(x, -18, 8, 26, 2), '#e8283f', null, st.w * .7); }); P.shape(h => { h.moveTo(-25, -30); h.quadraticCurveTo(-33, -4, -23, 26); h.quadraticCurveTo(0, 33, 23, 26); h.quadraticCurveTo(31, -4, 23, -30); h.quadraticCurveTo(0, -24, -25, -30); }, ['#e8a45a', '#a3622e', '#4f2438'], null, 0 || st.w, () => { for (const x of [-12, 2, 14]) P.line([x, -34, x * 1.25, 0, x, 32], '#6b3420', 2.6); }); for (const y of [-19, 14]) P.shape(h => { h.moveTo(-29, y - 1); h.quadraticCurveTo(0, y + 6, 28, y - 1); h.lineTo(28, y + 7); h.quadraticCurveTo(0, y + 14, -28, y + 7); h.closePath(); }, OT, null, st.w * .8); teschio(P, 0, 3, .95); });
    { const a = -p.armB * .7 - .3 + (p.armB - .42) * 1.2, [x, y] = hand(-14, -74, a, 38); P.limb(-14, -74, x, y, 9, 10, SD, 9); ball(P, x, y + 3, 8.5, SD); }
    P.shape(h => { h.moveTo(-19, -84); h.quadraticCurveTo(2, -92, 22, -84); h.quadraticCurveTo(34, -52, 24, -32); h.quadraticCurveTo(0, -22, -22, -32); h.quadraticCurveTo(-30, -56, -19, -84); }, S); P.shape(h => h.ellipse(12, -50, 15, 18, 0, 0, TAU), SL, null, 0);
    P.shape(h => { h.moveTo(-20, -86); h.lineTo(2, -88); h.quadraticCurveTo(-6, -58, 2, -28); h.lineTo(-25, -26); h.quadraticCurveTo(-32, -56, -20, -86); }, V, h => { h.rect(-50, -100, 30, 90); }); for (const y of [-74, -62, -50, -38]) P.line([-3, y, -9, y + 1], '#ffd9a0', 2.4); P.at(-15, -46, .15, () => { P.shape(h => h.rect(-6, -6, 13, 12), ['#8ff0ff', '#3fa9d8', '#245a9a'], null, st.w * .6); }); P.shape(h => { h.moveTo(18, -87); h.lineTo(27, -80); h.quadraticCurveTo(36, -54, 28, -32); h.lineTo(20, -30); h.quadraticCurveTo(26, -58, 18, -87); }, V, null);
    P.line([-22, -80, 4, -58, 26, -40], '#4a2030', 8); for (const [x, y] of [[-10, -70], [2, -60], [14, -50]]) P.at(x, y, .6, () => { P.shape(h => h.roundRect(-3.5, -9, 8, 17, 2), ['#ff9a7a', '#e8283f', '#7d1040'], null, st.w * .65); P.line([-2, -3, 3, -3], '#fff', 2); });
    P.at(8, -92 + p.hy, p.head - p.lean * .4, () => { const o = p.open;
      const ear = (x, y, k, r, c) => P.at(x, y, r + p.lag * .16, () => { P.shape(h => { h.moveTo(8, -14); h.quadraticCurveTo(-34, -34, -72, -20); h.lineTo(-58, -12); h.lineTo(-62, -2); h.quadraticCurveTo(-28, 16, 8, 14); h.closePath(); }, c); P.shape(h => { h.moveTo(2, -7); h.quadraticCurveTo(-28, -22, -54, -16); h.quadraticCurveTo(-26, 6, 2, 7); h.closePath(); }, ['#ffc0a0', '#f0608a', '#8d2470'], null, 0); if (k > 0) { P.shape(h => { h.moveTo(-40, 9); h.lineTo(-36, 0); h.lineTo(-30, 13); h.closePath(); }, SD, null, st.w * .6); anello(P, -57, 2, 6, 3); anello(P, -48, 8, 5, 2.6); } }, k, Math.abs(k));
      ear(36, -26, -.72, .25, SD);
      P.shape(h => { h.moveTo(-34, -20); h.bezierCurveTo(-36, -62, 8, -72, 38, -54); h.bezierCurveTo(58, -40, 56, -8 + o * 5, 40, 6 + o * 15); h.quadraticCurveTo(14, 20 + o * 15, -14, 10 + o * 8); h.quadraticCurveTo(-32, 2, -34, -20); }, S, h => { h.moveTo(-60, -70); h.lineTo(-20, -70); h.quadraticCurveTo(-30, -10, 44, 4 + o * 14); h.lineTo(40, 40); h.lineTo(-60, 40); });
      ear(-26, -26, 1, -.06, S);
      P.shape(h => { h.moveTo(-14, -14); h.quadraticCurveTo(20, 2, 48, -18); h.quadraticCurveTo(52, 4 + o * 14, 26, 8 + o * 16); h.quadraticCurveTo(-4, 9 + o * 12, -14, -14); }, '#7a1236'); g.fillStyle = '#ff6f8f'; g.beginPath(); g.ellipse(22, 7 + o * 12, 14, 5 + o * 3, 0, 0, TAU); g.save(); g.clip(); g.fill(); g.restore();
      g.fillStyle = '#fffbe8'; g.beginPath(); for (let i = 0; i < 5; i++) { const x = -5 + i * 10.5, y = -9 + [0, 3, 3.5, 1.5, -4][i]; g.moveTo(x, y); g.lineTo(x + 5, y + 10); g.lineTo(x + 9.5, y - 1); } g.fill(); P.line([-14, -14, -14, -14, 5, -5, 22, -4, 36, -9, 48, -18], st.c(S), st.w * .8);
      macchie(P, [[-22, -34, 4.5], [-15, -44, 3], [-24, -22, 3], [44, -2, 2.6], [-16, 0, 4], [-8, 5, 2.6]], '#0b6f86', .5); P.shape(h => { h.moveTo(26.5, -4); h.lineTo(30, 7); h.lineTo(35, -6); h.closePath(); }, '#ffc93d', null, st.w * .5);
      P.shape(h => { h.moveTo(26, -34); h.quadraticCurveTo(58, -40, 70, -22); h.quadraticCurveTo(56, -16, 32, -18); h.quadraticCurveTo(20, -24, 26, -34); }, mix(S, '#ffffff', .16));
      eye(P, 34, -44, 9.5, 11, p, { bg: '#ffef6b', skin: S, lid: .18, pr: 4 }); eye(P, 6, -40, 17, 19, p, { bg: '#ffef6b', skin: S, lid: .16, pr: 6 }); if (p.hurt < .3) P.line([-14, -64 - p.brow * 2, 10, -64 + p.brow * 4, 23, -53 + p.brow * 5], INK, 5.5);
      for (const [x, y, a, k] of [[-28, -50, -1.0, .8], [-18, -60, -.65, 1], [-4, -66, -.3, 1.25], [12, -66, .02, 1.05]]) punta(P, x, y, a - p.lag * .16, 17 * k, 32 * k, CR);
      // occhialoni d'ottone sulla fronte
      P.line([-33, -42, -10, -62, 40, -58], INK, 11.5); P.line([-33, -42, -10, -62, 40, -58], '#7a3a2c', 6.5); for (const [x, y, q] of [[6, -64, 12], [33, -59, 9.5]]) { P.shape(h => h.ellipse(x, y, q, q * .86, .1, 0, TAU), OT); P.shape(h => h.ellipse(x + 1, y, q * .66, q * .56, .1, 0, TAU), ['#e8ffff', '#59d8f0', '#2456b0'], null, st.w * .6); P.line([x - 2, y - 4, x + 2, y - 5], '#ffffff', 2.6); }
    });
    { const a = p.arm, [x, y] = hand(20, -74, a, 42 * p.reach), has = p.at == null || p.at < .235 || p.at > .5; if (has) P.at(x + sin(a) * 15, y + cos(a) * 15, 0, () => bomb(P, t), p.at > .5 ? clamp((p.at - .5) / .1, 0, 1) : 1); P.limb(20, -74, x, y, -9, 11, S, 10); ball(P, x, y + 2, 9, S); }
  });
  leg(f[1], 9, S);
}

// ================= BABA JAGA (nel paiolo con le zampe di gallina) =================
function babajaga(g, p, t, st) {
  const P = Pen(g, st), SK = '#e9c2a0', R = '#e0304e', W = '#a5673a', WD = '#7b4627', Y = '#ffb52e', f = feet(p, 17, 27, 25), hy = -58 * p.sy + p.y, q = p.lag * 8;
  const leg = (z, x, c) => { P.limb(p.x * .7 + x, hy, oxOf(z, p), oyOf(z, p) - 6, 15, 9, c, 8); P.at(oxOf(z, p), oyOf(z, p), z[2], () => { for (const [a, L] of [[-.12, 25], [.28, 21], [Math.PI + .1, 14]]) P.limb(0, -5, cos(a) * L, -4 + Math.abs(sin(a)) * 3, 2, 7, c, 5); }); };
  leg(f[0], -14, '#d98a1c');
  body(P, p, 0, () => {
    { const a = -p.armB * .8 - .5 + (p.armB - .42) * 1.1, [x, y] = hand(-20, -122, a, 40);   // pestello
      P.at(x, y, .5 - a * .2, () => P.shape(h => { h.moveTo(-5, -34); h.lineTo(5, -34); h.lineTo(6, 26); h.quadraticCurveTo(16, 34, 12, 52); h.quadraticCurveTo(0, 60, -12, 52); h.quadraticCurveTo(-16, 34, -6, 26); h.closePath(); }, '#d9a066', h => { h.rect(-20, -40, 16, 110); })); P.limb(-20, -122, x, y, 8, 14, '#5c3a86', 18); ball(P, x, y + 3, 8.5, SK); }
    P.shape(h => { h.moveTo(-30, -84); h.quadraticCurveTo(-36, -128, -4, -138); h.quadraticCurveTo(34, -136, 36, -84); h.closePath(); }, '#7d4fb0', h => { h.rect(-60, -140, 42, 70); });
    P.shape(h => { h.moveTo(-4, -130); h.quadraticCurveTo(26, -120, 34, -96); h.lineTo(26, -84); h.lineTo(-6, -84); h.closePath(); }, '#fff0dc', null, st.w * .7);
    P.shape(h => { h.moveTo(-46, -92); h.quadraticCurveTo(-46, -44, -24, -36); h.quadraticCurveTo(2, -30, 28, -36); h.quadraticCurveTo(50, -46, 50, -92); h.closePath(); }, W, h => { h.moveTo(-60, -100); h.lineTo(-20, -100); h.quadraticCurveTo(-18, -50, 4, -30); h.lineTo(-60, -20); });
    P.line([-10, -78, -12, -60, -6, -42], WD, 3.5); P.line([22, -78, 24, -60, 18, -42], WD, 3.5); P.shape(h => h.roundRect(-52, -99, 108, 17, 8), '#c78348'); P.shape(h => { h.moveTo(-45, -62); h.quadraticCurveTo(2, -50, 48, -62); h.lineTo(46, -52); h.quadraticCurveTo(2, -40, -42, -52); h.closePath(); }, '#8d86a8', null, st.w * .85);
    P.at(12, -132 + p.hy, p.head - p.lean * .4, () => { const o = p.open;
      P.shape(h => { h.moveTo(-26, -6); h.quadraticCurveTo(-54 - q, 0, -58 - q * 1.5, 22 - q); h.quadraticCurveTo(-34 - q * .5, 22, -14, 10); h.closePath(); }, R);
      P.at(8, 4, o * .32, () => { P.shape(h => { h.moveTo(-16, -8); h.lineTo(26, -8); h.quadraticCurveTo(48, -6, 46, 8); h.quadraticCurveTo(26, 22, 2, 15); h.quadraticCurveTo(-14, 8, -16, -8); }, SK); if (o > .2) P.shape(h => h.ellipse(14, -4, 13, 6, 0, 0, TAU), '#7a1236', null, 0); g.fillStyle = '#fffbe8'; g.fillRect(16, -11 + o * 2, 6, 8); });
      P.shape(h => { h.moveTo(-28, -8); h.bezierCurveTo(-36, -50, 0, -58, 24, -48); h.quadraticCurveTo(38, -36, 34, -14); h.quadraticCurveTo(28, 0, 6, 0); h.quadraticCurveTo(-20, 2, -28, -8); }, SK, h => { h.rect(-40, -60, 24, 70); });
      P.line([-12, -6, -4, -2, 4, -5], st.c(SK), 2.8); P.line([-14, -26, -10, -22, -12, -16], st.c(SK), 2.6);
      eye(P, 32, -32, 8, 10, p, { skin: SK, lid: .4 }); eye(P, 10, -30, 13, 14, p, { skin: SK, lid: .4 }); if (p.hurt < .3) P.line([-4, -48 - p.brow * 2, 14, -46 + p.brow * 4, 25, -39 + p.brow * 5], '#f4f0ea', 6.5);
      P.shape(h => { h.moveTo(20, -27); h.quadraticCurveTo(42, -34, 54, -18); h.quadraticCurveTo(62, -4, 48, -2 + p.lag); h.quadraticCurveTo(40, -1, 34, -7); h.quadraticCurveTo(20, -10, 20, -27); }, mix(SK, '#ff6a5a', .22)); ball(P, 41, -27, 3.6, '#b9705a');
      P.shape(h => { h.moveTo(-32, -2); h.bezierCurveTo(-52, -60, -2, -80, 32, -52); h.quadraticCurveTo(38, -44, 34, -40); h.quadraticCurveTo(2, -54, -10, -26); h.quadraticCurveTo(-14, -10, -10, 8); h.quadraticCurveTo(-24, 12, -32, -2); }, R, h => { h.moveTo(-60, -70); h.lineTo(-20, -66); h.quadraticCurveTo(-34, -30, -20, 14); h.lineTo(-60, 20); }); g.fillStyle = '#ffd9a0'; for (const [x, y] of [[-14, -46], [8, -58], [-26, -22], [-20, -4]]) { g.beginPath(); g.arc(x, y, 3.6, 0, TAU); g.fill(); }
    });
    { const a = p.arm + .25, [x, y] = hand(24, -118, a, 44 * p.reach), has = p.at == null ? 0 : p.at > .03 && p.at < .235; if (has) P.at(x, y - 14, 0, () => pot(P), clamp((p.at - .03) / .08, 0, 1)); P.limb(24, -118, x, y, -9, 14, '#7d4fb0', 19); ball(P, x, y + 3, 9, SK); }
  });
  leg(f[1], 14, Y);
}

// ================= TREMOTINO =================
function tremotino(g, p, t, st) {
  const P = Pen(g, st), SK = '#ffc49a', C = '#d8247c', CD = '#a0145c', B = '#ffd23f', H = '#2f6fe0', f = feet(p, 13, 22, 18), hy = -28 * p.sy + p.y, q = p.lag * 10;
  const leg = (z, x, c) => { P.limb(p.x * .7 + x, hy, oxOf(z, p), oyOf(z, p) - 12, -6, 12, '#fff0dc', 11); P.at(oxOf(z, p), oyOf(z, p), z[2], () => { P.shape(h => { h.moveTo(-10, 0); h.lineTo(-10, -15); h.lineTo(8, -15); h.quadraticCurveTo(14, -7, 26, -9); h.quadraticCurveTo(35, -13, 32, -20); h.quadraticCurveTo(42, -5, 28, 0); h.closePath(); }, c); ball(P, 33, -20, 4, B); }); };
  leg(f[0], -8, '#3a2470');
  body(P, p, 0, () => {
    { const a = -p.armB * .7 - .4 + (p.armB - .42) * 1.2, [x, y] = hand(-18, -70, a, 34); P.limb(-18, -70, x, y, 8, 12, CD, 17); ball(P, x, y + 3, 8.5, SK); }
    P.shape(h => { h.moveTo(-22, -82); h.quadraticCurveTo(2, -92, 24, -82); h.quadraticCurveTo(38, -50, 32, -24); h.quadraticCurveTo(2, -12, -30, -24); h.quadraticCurveTo(-34, -56, -22, -82); }, C, h => { h.moveTo(-60, -90); h.lineTo(-14, -90); h.quadraticCurveTo(-20, -50, -6, -10); h.lineTo(-60, -10); }); P.shape(h => { h.moveTo(-32, -44); h.quadraticCurveTo(0, -34, 35, -44); h.lineTo(35, -33); h.quadraticCurveTo(0, -22, -32, -33); h.closePath(); }, '#3a2440', null, st.w * .85); P.shape(h => h.roundRect(8, -44, 17, 15, 3), B, null, st.w * .8);
    P.at(8, -86 + p.hy, p.head - p.lean * .4, () => { const o = p.open;
      P.shape(h => { h.moveTo(-28, -12); h.bezierCurveTo(-32, -46, 0, -54, 24, -46); h.quadraticCurveTo(40, -34, 36, -8); h.quadraticCurveTo(10, 8, -28, -12); }, SK, h => { h.rect(-40, -60, 26, 70); });
      P.shape(h => { h.moveTo(-24, -20); h.quadraticCurveTo(-48, -28, -46, -14); h.quadraticCurveTo(-42, -4, -24, -8); h.closePath(); }, SK);
      P.shape(h => { h.moveTo(-26, -14); h.quadraticCurveTo(-6, -12, 6, -14); h.quadraticCurveTo(24, -16, 40, -12); h.bezierCurveTo(46, 18 + o * 6, 36 - q * .4, 38, 22 - q, 64 + q * .4); h.quadraticCurveTo(12 - q * .5, 54, 2 - q * .5, 52); h.bezierCurveTo(-14, 34, -28, 14, -26, -14); }, B, h => { h.moveTo(-40, -20); h.quadraticCurveTo(-14, 10, 16 - q * .6, 60); h.lineTo(-30, 60); }); P.line([8, 14, 10, 28, 14 - q * .5, 44], '#d99a16', 3); P.line([22, 12, 24, 24, 22 - q * .5, 36], '#d99a16', 3);
      P.shape(h => h.ellipse(20, -4 + o * 4, 9 + o * 3, 3 + o * 9, 0, 0, TAU), '#7a1236', null, st.w * .7);
      P.shape(h => { h.moveTo(22, -14); h.quadraticCurveTo(38, -18, 52, -6 + p.lag * 2); h.quadraticCurveTo(40, 2, 24, -5); h.quadraticCurveTo(8, 2, -10, -4 + p.lag * 2); h.quadraticCurveTo(4, -18, 22, -14); }, B);
      eye(P, 34, -32, 8.5, 11, p, { skin: SK, lid: .1 }); eye(P, 10, -31, 13, 15, p, { skin: SK, lid: .1 }); P.shape(h => h.ellipse(32, -17, 14, 11, .1, 0, TAU), '#ff8f7a', h => h.ellipse(26, -8, 16, 8, 0, 0, TAU)); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(37, -22, 3.6, 2.4, .4, 0, TAU); g.fill();
      if (p.hurt < .3) P.line([-6, -50 - p.brow * 2, 12, -52 + p.brow * 5, 24, -43 + p.brow * 6], '#d99a16', 6.5);
      P.at(0, -44, -.08 + p.lag * .04, () => { P.shape(h => { h.moveTo(-30, 2); h.bezierCurveTo(-28, -34, -22, -54, -40 - q * .5, -70); h.quadraticCurveTo(-58 - q, -74, -72 - q * 1.3, -54 + q * .5); h.quadraticCurveTo(-64 - q, -100, -28 - q * .4, -98); h.bezierCurveTo(8, -92, 26, -40, 34, 0); h.closePath(); }, H, h => { h.moveTo(-90, 10); h.lineTo(-90, -80); h.quadraticCurveTo(-24, -92, -18, -56); h.quadraticCurveTo(-12, -30, -8, 6); }); ball(P, -73 - q * 1.3, -50 + q * .5, 9, B); P.shape(h => h.roundRect(-35, -8, 74, 15, 7), '#fff4df'); });
    });
    { const a = p.at != null || p.hot || p.hurt ? p.arm + .5 * (1 - clamp(Math.abs(p.arm - .42), 0, 1)) : p.arm + .5, [x, y] = hand(24, -70, a, 42 * p.reach), has = p.at == null || p.at < .235 || p.at > .5; if (has) P.at(x + 7, y - 6, .35, () => spindle(P), p.at > .5 ? clamp((p.at - .5) / .1, 0, 1) : 1); P.limb(22, -70, x, y, -8, 12, C, 17); ball(P, x, y + 3, 9, SK); }
  });
  leg(f[1], 9, '#4b2f8f');
}







/*<rari.txt>*/
function braccio(P, p, sx, sy, ang, L, bend, w, col, w2, fn) { const [x, y] = hand(sx, sy, ang, L); if (fn && fn.dietro) P.at(x, y, -ang, fn.dietro); if (w >= 21) P.shape(h => h.arc(sx, sy, w / 2, 0, TAU), col); P.limb(sx, sy, x, y, bend, w, col, w2); if (w >= 21) { P.g.fillStyle = col; P.g.beginPath(); P.g.arc(sx, sy, w / 2 - P.st.w * .5, 0, TAU); P.g.fill(); } if (fn && fn.mano) P.at(x, y, -ang, fn.mano); return [x, y]; }
const angB = (p, k) => -p.armB * .6 - .3 + (p.armB - .42) * (k || 1.1);
function pugno(P, c, k) { P.at(0, 6, 0, () => { P.shape(h => { h.moveTo(-17, -10); h.quadraticCurveTo(-23, 16, -4, 21); h.quadraticCurveTo(19, 24, 20, 3); h.quadraticCurveTo(17, -16, -17, -10); }, c); for (const x of [-7, 1, 9]) P.line([x, 8, x + 1, 18], P.st.c(c), P.st.w * .65); }, k || 1); }
function roccia(P) { P.shape(h => { h.moveTo(-34, 4); h.lineTo(-28, -22); h.lineTo(-6, -34); h.lineTo(20, -30); h.lineTo(36, -8); h.lineTo(30, 18); h.lineTo(8, 30); h.lineTo(-20, 26); h.closePath(); }, '#9aa3b8', h => { h.moveTo(-50, -10); h.lineTo(-10, -4); h.lineTo(4, 40); h.lineTo(-50, 40); }); P.line([6, -22, 12, -10, 12, -10, 6, -2], '#5e6680', 3.4); P.line([-18, 6, -10, 10], '#5e6680', 3.4); P.shape(h => { h.moveTo(-28, -20); h.quadraticCurveTo(-18, -34, -4, -33); h.quadraticCurveTo(-6, -22, -16, -22); h.quadraticCurveTo(-20, -12, -28, -20); }, '#74c04a', null, P.st.w * .7); }

// ================= GIGANTE (quello del fagiolo) =================
function gigante(g, p, t, st) {
  const P = Pen(g, st), SK = '#f2a878', SD = '#d98a5e', G1 = '#f0b429', T = '#3f6fc4', TD = '#2f5599', f = feet(p, 34, 28, 17), hy = -52 * p.sy + p.y;
  const leg = (q, x, c, s) => { P.limb(p.x * .7 + x, hy, oxOf(q, p), oyOf(q, p) - 12, -5, 38, c, 31); P.at(oxOf(q, p), oyOf(q, p), q[2] * .7, () => { P.shape(h => { h.moveTo(-20, 0); h.quadraticCurveTo(-22, -17, 4, -17); h.quadraticCurveTo(36, -16, 37, 0); h.closePath(); }, s); P.shape(h => { h.arc(31, -7, 6, 0, TAU); }, s, null, st.w * .75); for (const i of [20, 11]) P.shape(h => { h.arc(i, -4.5, 4.4, 0, TAU); }, s, null, st.w * .65); }); };
  leg(f[0], -27, TD, SD);
  body(P, p, 0, () => { const w = p.lag * 6;
    braccio(P, p, -56, -146, -p.armB * .5 - .4 + (p.armB - .42) * .9, 84, 16, 30, SD, 43, { mano: () => pugno(P, SD, 1.42) });
    P.shape(h => { h.moveTo(-62, -62); h.bezierCurveTo(-92, -130, -76, -190, -20, -196); h.bezierCurveTo(44, -200, 88, -160, 74, -62); h.quadraticCurveTo(40, -40, 4, -40); h.quadraticCurveTo(-40, -40, -62, -62); }, G1, h => { h.moveTo(-110, -200); h.lineTo(-40, -200); h.bezierCurveTo(-62, -140, -48, -70, 6, -40); h.lineTo(-110, -30); });
    P.shape(h => { h.moveTo(-68, -86); h.quadraticCurveTo(4, -66, 77, -88); h.lineTo(70, -54); h.quadraticCurveTo(4, -28, -60, -54); h.closePath(); }, T, h => { h.rect(-100, -100, 62, 80); }); P.shape(h => { h.moveTo(18, -76); h.lineTo(36, -79); h.lineTo(30, -166); h.lineTo(12, -188); h.lineTo(0, -192); h.closePath(); }, T); ball(P, 27, -82, 5.5, '#ffe27a');
    P.at(48, -112, .1, () => { P.shape(h => h.rect(-10, -10, 21, 20), '#d8543a', null, st.w * .7); for (const [a, b] of [[-10, -4], [-10, 5], [11, -4], [11, 5]]) P.line([a - 3, b, a + 3, b], '#fff0c8', 2.4); });
    P.at(26, -188 + p.hy * .6, p.head * .7 - p.lean * .3, () => { const o = p.open;
      P.at(6, 4, o * .22, () => { P.shape(h => { h.moveTo(-26, -12); h.lineTo(40, -12); h.quadraticCurveTo(50, 10 + o * 12, 30, 20 + o * 12); h.quadraticCurveTo(0, 26 + o * 12, -20, 12); h.closePath(); }, SK, h => { h.rect(-40, 8 + o * 10, 100, 40); }); g.fillStyle = 'rgba(70,40,70,.35)'; for (const [a, b] of [[-8, 11], [2, 15], [13, 15], [24, 12], [32, 6]]) { g.beginPath(); g.arc(a, b + o * 11, 1.8, 0, TAU); g.fill(); } });
      P.shape(h => { h.moveTo(-28, 0); h.bezierCurveTo(-34, -46, -4, -56, 20, -50); h.bezierCurveTo(42, -44, 46, -20, 42, -4); h.quadraticCurveTo(10, 4, -28, 0); }, SK, h => { h.rect(-50, -60, 30, 80); });
      if (o > .25) P.shape(h => { h.moveTo(4, -2); h.lineTo(40, -3); h.quadraticCurveTo(36, 8 + o * 9, 22, 8 + o * 9); h.quadraticCurveTo(8, 8 + o * 7, 4, -2); }, '#7a1236', null, st.w * .7); else P.line([4, 3, 20, 9, 38, 2], st.c(SK), st.w * .85); g.fillStyle = '#fff'; g.fillRect(16, -1, 7, 7); g.fillRect(27, -1, 6, 6);
      P.shape(h => { h.moveTo(-20, -22); h.quadraticCurveTo(-38, -30, -37, -15); h.quadraticCurveTo(-34, -4, -20, -9); h.closePath(); }, SK);
      // il germoglio di fagiolo magico dietro l'orecchio
      P.at(-26, -26, -.25 + p.lag * .2, () => { P.line([0, 0, -8, -18, -2, -32], '#20122e', 4 + st.w); P.line([0, 0, -8, -18, -2, -32], '#4fb03c', 4); for (const [r, k] of [[-1.0, 1], [.75, 1.1]]) P.at(-2, -31, r, () => P.shape(h => { h.moveTo(0, 2); h.quadraticCurveTo(-13, -10, 0, -25); h.quadraticCurveTo(13, -10, 0, 2); }, '#6bd052', null, st.w * .8), k); });
      eye(P, 34, -27, 7.5, 9, p, { skin: SK, lid: .42 }); eye(P, 13, -27, 10, 11, p, { skin: SK, lid: .42 }); if (p.hurt < .3) { const b = p.brow * 5; P.line([0, -41 - b * .3, 20, -38 + b, 26, -37 + b, 42, -40 - b * .2], '#8a3f22', 8); }
      P.shape(h => h.ellipse(32, -13, 13, 10, .1, 0, TAU), mix(SK, '#ff5a5a', .3)); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(35, -17, 3.4, 2.2, .3, 0, TAU); g.fill();
      P.at(8, -50, p.lag * .18, () => { for (const a of [-.55, -.1, .4]) P.at(0, 0, a, () => P.shape(h => { h.moveTo(-5, 4); h.quadraticCurveTo(-9, -12, 3, -20); h.quadraticCurveTo(8, -8, 5, 4); h.closePath(); }, '#8a3f22', null, st.w * .7)); });
    });
    braccio(P, p, 66, -138, p.arm * .92 + .14, 84 * lerp(1, p.reach, .85), -14, 33, SK, 47, { mano: () => { pugno(P, SK, 1.55); } });
  });
  leg(f[1], 28, T, SK);
  if (p.smear > .02) smear(P, p, 62, -118, 128, '#ffffff', 1);
}

// ================= BARBABLÙ =================
function chiave(P) {           // schioppo a forma di chiave
  P.shape(h => { h.moveTo(-12, -6); h.lineTo(58, -9); h.lineTo(58, 7); h.lineTo(-8, 7); h.closePath(); }, '#ffcf4a', h => { h.rect(-20, 1, 100, 20); }); for (const [x, l] of [[30, 17], [44, 22]]) P.shape(h => h.rect(x, 5, 9, l - 5), '#ffcf4a', null, P.st.w * .85); P.shape(h => { h.moveTo(56, -11); h.lineTo(72, -17); h.lineTo(72, 15); h.lineTo(56, 9); h.closePath(); }, '#f2a52a');
  P.at(-20, 1, 0, () => { P.g.beginPath(); P.g.arc(0, 0, 13, 0, TAU); P.g.strokeStyle = INK; P.g.lineWidth = 9 + P.st.w * 1.8; P.g.stroke(); P.g.strokeStyle = '#ffcf4a'; P.g.lineWidth = 9; P.g.stroke(); }); }
function barbablu(g, p, t, st) {
  const P = Pen(g, st), SK = '#f3b78e', B = '#1f7bff', C = '#7a2fb0', CD = '#5a2088', f = feet(p, 20, 26, 20), hy = -48 * p.sy + p.y;
  const leg = (q, x, c) => { P.limb(p.x * .7 + x, hy, oxOf(q, p), oyOf(q, p) - 18, -8, 19, '#f4ecdc', 15); boot(P, oxOf(q, p), oyOf(q, p), q[2], c, 1.12, c); };
  leg(f[0], -13, '#2d1d3f');
  body(P, p, 0, () => { const w = p.lag * 9;
    P.shape(h => { h.moveTo(-34, -132); h.bezierCurveTo(-52, -100, -48 - w, -66, -72 - w * 1.3, -22); h.lineTo(-46 - w, -28); h.lineTo(-28 - w * .5, -14); h.quadraticCurveTo(-8, -60, -6, -120); h.closePath(); }, '#b3224f');
    braccio(P, p, -30, -122, angB(p), 50, 10, 21, CD, 27, { mano: () => { P.shape(h => h.roundRect(-14, -8, 28, 11, 4), '#fff4df', null, st.w * .85); ball(P, 0, 9, 10.5, SK); } });
    P.shape(h => { h.moveTo(-38, -124); h.quadraticCurveTo(2, -146, 42, -124); h.quadraticCurveTo(56, -84, 44, -46); h.quadraticCurveTo(2, -30, -38, -46); h.quadraticCurveTo(-52, -84, -38, -124); }, C, h => { h.moveTo(-70, -140); h.lineTo(-22, -140); h.quadraticCurveTo(-34, -80, -10, -34); h.lineTo(-70, -30); }); P.shape(h => { h.moveTo(-43, -66); h.quadraticCurveTo(2, -52, 50, -66); h.lineTo(47, -53); h.quadraticCurveTo(2, -39, -41, -53); h.closePath(); }, '#2d1d3f', null, st.w * .85); P.shape(h => h.roundRect(20, -65, 20, 17, 4), '#ffcf4a', null, st.w * .8);
    P.at(12, -134 + p.hy, p.head - p.lean * .4, () => { const o = p.open;
      // gorgiera
      P.shape(h => { for (let i = 0; i <= 8; i++) { const x = -40 + i * 9.6; if (!i) h.moveTo(x, 2); else h.quadraticCurveTo(x - 4.8, i % 2 ? 18 : 16, x, 3); } h.quadraticCurveTo(0, -18, -40, 2); }, '#fff4df', null, st.w * .85);
      P.shape(h => { h.moveTo(-27, -14); h.bezierCurveTo(-34, -56, -2, -66, 22, -56); h.quadraticCurveTo(38, -46, 36, -14); h.quadraticCurveTo(6, 0, -27, -14); }, SK, h => { h.rect(-50, -70, 32, 80); }); P.shape(h => { h.moveTo(-22, -28); h.quadraticCurveTo(-38, -34, -37, -22); h.quadraticCurveTo(-34, -12, -22, -16); h.closePath(); }, SK);
      // la barba
      P.shape(h => { h.moveTo(-28, -28); h.quadraticCurveTo(-16, -14, 0, -18); h.quadraticCurveTo(20, -26, 42, -16); h.bezierCurveTo(62, 6 + o * 8, 54 - w * .3, 26, 60 - w * .6, 44); h.quadraticCurveTo(46 - w * .5, 42, 40 - w * .5, 38); h.quadraticCurveTo(38 - w * .6, 60, 26 - w * .8, 72); h.quadraticCurveTo(16 - w * .6, 58, 14 - w * .5, 50); h.quadraticCurveTo(0 - w * .5, 58, -12 - w * .5, 56); h.quadraticCurveTo(-6, 42, -10, 34); h.bezierCurveTo(-30, 20, -36, -4, -28, -28); }, B, h => { h.moveTo(-50, -30); h.quadraticCurveTo(-14, 6, 0 - w * .4, 70); h.lineTo(-50, 60); }); P.line([10, 14, 16, 26, 14 - w * .3, 40], '#1555c4', 3.2); P.line([28, 10, 36, 22, 34 - w * .4, 36], '#1555c4', 3.2); P.line([-8, 8, -4, 18, -6, 28], '#1555c4', 3.2);
      P.shape(h => h.ellipse(22, -6 + o * 5, 11 + o * 3, 3 + o * 10, 0, 0, TAU), '#7a1236', null, st.w * .7); if (o < .5) { g.fillStyle = '#fff'; g.fillRect(16, -8 + o * 2, 13, 4); }
      P.shape(h => { const q = p.lag * 3; h.moveTo(24, -18); h.bezierCurveTo(40, -22, 50, -10, 64, -20 + q); h.quadraticCurveTo(58, 2, 38, -4); h.quadraticCurveTo(24, -4, 22, -10); h.bezierCurveTo(12, 0, -10, 0, -20, -16 + q); h.bezierCurveTo(-4, -10, 6, -22, 24, -18); }, B);
      P.shape(h => { h.moveTo(22, -36); h.quadraticCurveTo(46, -40, 48, -26); h.quadraticCurveTo(44, -16, 26, -19); h.closePath(); }, mix(SK, '#ff5a5a', .25));
      eye(P, 32, -41, 7.5, 9.5, p, { skin: SK, lid: .42 }); eye(P, 11, -40, 11, 13, p, { skin: SK, lid: .42 }); if (p.hurt < .3) P.line([-6, -56 - p.brow * 2, 14, -54 + p.brow * 4, 25, -47 + p.brow * 5], '#123f9e', 7);
      // cappello con penna
      P.at(2, -56, -.1 + p.lag * .03, () => { const q = p.lag * 9; P.shape(h => { h.moveTo(-10, -20); h.bezierCurveTo(-36 - q, -52, -62 - q, -40, -76 - q * 1.3, -20); h.bezierCurveTo(-58 - q, -24, -36, -4, -14, -6); h.closePath(); }, '#ff5a7a'); P.shape(h => { h.moveTo(-26, 0); h.lineTo(-22, -30); h.quadraticCurveTo(4, -40, 30, -29); h.lineTo(32, 0); h.closePath(); }, CD, h => { h.rect(-40, -50, 28, 60); }); P.shape(h => { h.moveTo(-27, -3); h.lineTo(-25, -14); h.quadraticCurveTo(4, -6, 31, -13); h.lineTo(32, -2); h.closePath(); }, '#ffcf4a', null, st.w * .85); P.shape(h => { h.moveTo(-46, 2); h.quadraticCurveTo(0, -12, 50, 0); h.quadraticCurveTo(46, 11, 4, 10); h.quadraticCurveTo(-42, 12, -46, 2); }, CD); });
    });
    { const ar = p.at != null ? K(p.at, [[0, .7], [.17, 1.2, 'o'], [.235, 1.5, 'i'], [.3, 2.2, 'o'], [.62, .7]]) : p.arm + .25, L = p.at != null ? K(p.at, [[0, 46], [.17, 36], [.235, 58, 'i'], [.3, 40, 'o'], [.62, 46]]) : 46, [x, y] = hand(34, -116, ar, L); P.at(x, y, -ar + 1.45, () => chiave(P)); P.limb(34, -116, x, y, -9, 22, C, 28); P.at(x, y, -ar, () => { P.shape(h => h.roundRect(-15, -8, 30, 11, 4), '#fff4df', null, st.w * .85); ball(P, 0, 9, 11, SK); }); }
  });
  leg(f[1], 15, '#43305a');
  if (p.at > .235 && p.at < .34) { const k = (p.at - .235) / .105; P.at(p.x + 206, -130, 0, () => { g.globalAlpha = 1 - k; P.shape(h => { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, q = (i % 2 ? 16 : 38) * (.7 + k * .6); h.lineTo(cos(a) * q, sin(a) * q); } h.closePath(); }, '#ffe14d'); g.globalAlpha = 1; }); }
}

// ================= CICLOPE =================
function ciclope(g, p, t, st) {
  const P = Pen(g, st), S = '#ee7b45', SD = '#c85a30', SL = '#ffb483', f = feet(p, 27, 27, 18), hy = -48 * p.sy + p.y;
  const leg = (q, x, c) => { P.limb(p.x * .7 + x, hy, oxOf(q, p), oyOf(q, p) - 10, -6, 27, c, 21); P.at(oxOf(q, p), oyOf(q, p), q[2] * .7, () => { P.shape(h => { h.moveTo(-17, 0); h.quadraticCurveTo(-18, -17, 3, -17); h.quadraticCurveTo(29, -14, 30, 0); h.closePath(); }, c); for (const i of [11, 20, 27]) P.shape(h => h.ellipse(i, -4, 4.2, 4.2, 0, 0, TAU), '#fff3d0', null, st.w * .6); }); };
  leg(f[0], -22, SD);
  const A = p.at, su = p.at == null ? 0 : 1, lift = A == null ? 0 : K(A, [[0, 0], [.15, 1, 'o'], [.22, 1], [.28, 0, 'i'], [.62, 0]]);
  body(P, p, 0, () => {
    const aB = A != null ? K(A, [[0, .42], [.15, 2.75, 'o'], [.25, 1.2, 'i'], [.62, .42]]) : null;
    if (aB == null) braccio(P, p, -46, -134, -p.armB * .55 - .38 + (p.armB - .42) * 1, 66, 14, 23, SD, 30, { mano: () => pugno(P, SD, 1.05) }); else braccio(P, p, -34, -138, aB + .12, 66, 12, 23, SD, 29, { mano: () => pugno(P, SD, 1) });
    P.shape(h => { h.moveTo(-54, -142); h.quadraticCurveTo(4, -172, 60, -140); h.quadraticCurveTo(58, -90, 36, -50); h.quadraticCurveTo(2, -36, -32, -50); h.quadraticCurveTo(-52, -96, -54, -142); }, S, h => { h.moveTo(-90, -170); h.lineTo(-24, -170); h.quadraticCurveTo(-26, -90, 0, -40); h.lineTo(-90, -30); });
    P.line([4, -118, 14, -110, 26, -116], SD, 4); P.line([28, -116, 40, -110, 50, -118], SD, 4); P.line([26, -104, 26, -78], SD, 4); 
    P.shape(h => { h.moveTo(-60, -138); h.quadraticCurveTo(-34, -146, -22, -160); h.lineTo(-4, -158); h.quadraticCurveTo(24, -104, 40, -64); h.lineTo(38, -44); h.quadraticCurveTo(14, -100, -54, -112); h.closePath(); }, '#ffc93c', h => { h.moveTo(-80, -120); h.quadraticCurveTo(0, -110, 40, -40); h.lineTo(-80, -40); });
    { const w = p.lag * 6; P.shape(h => { h.moveTo(-38, -70); h.quadraticCurveTo(2, -56, 44, -70); h.lineTo(50 - w * .4, -30); h.lineTo(34 - w, -40); h.lineTo(20 - w, -24); h.lineTo(2 - w, -38); h.lineTo(-16 - w, -24); h.lineTo(-30 - w, -38); h.lineTo(-46 - w, -28); h.closePath(); }, '#ffc93c', h => { h.rect(-80, -80, 58, 70); }); g.fillStyle = '#8a4a1c'; for (const [a, b] of [[-28, -52], [-6, -46], [14, -54], [32, -46], [-22, -128], [-2, -138], [2, -118], [18, -94]]) { g.beginPath(); g.ellipse(a, b, 4.5, 3.4, a, 0, TAU); g.fill(); } }
    P.at(16, -152 + p.hy * .7, p.head * .8 - p.lean * .35, () => { const o = p.open;
      P.shape(h => { h.moveTo(-28, -26); h.quadraticCurveTo(-52, -36, -54, -22 - p.lag * 3); h.quadraticCurveTo(-46, -8, -28, -10); h.closePath(); }, S);
      P.at(6, 6, o * .2, () => { P.shape(h => { h.moveTo(-34, -14); h.lineTo(44, -14); h.quadraticCurveTo(52, 14 + o * 13, 28, 22 + o * 13); h.quadraticCurveTo(-4, 26 + o * 12, -26, 12); h.closePath(); }, SL, h => { h.rect(-50, 10 + o * 12, 120, 40); }); P.shape(h => { h.moveTo(-14, -8); h.lineTo(38, -8); h.quadraticCurveTo(36, 6 + o * 14, 18, 7 + o * 14); h.quadraticCurveTo(-8, 6 + o * 12, -14, -8); }, '#7a1236', null, st.w * .75); g.fillStyle = '#fffbe8'; for (const [x, k] of [[-6, 1], [25, 1.1]]) P.shape(h => { h.moveTo(x - 5 * k, 6 + o * 9); h.lineTo(x, -10 + o * 8); h.lineTo(x + 6 * k, 6 + o * 9); h.closePath(); }, '#fffbe8', null, st.w * .65); });
      P.shape(h => { h.moveTo(-34, -6); h.bezierCurveTo(-44, -66, -6, -78, 18, -72); h.bezierCurveTo(50, -66, 60, -30, 50, -6); h.quadraticCurveTo(8, 6, -34, -6); }, S, h => { h.moveTo(-60, -80); h.lineTo(-18, -76); h.quadraticCurveTo(-30, -20, 0, 6); h.lineTo(-60, 10); });
      eye(P, 21, -36, 23, 23, p, { bg: '#fffdf2', skin: S, lid: .22, pr: 10, px: .24 }); if (p.hurt < .3) { const b = p.brow * 6; P.shape(h => { h.moveTo(-6, -58 - b * .2); h.quadraticCurveTo(22, -68 + b * 1.4, 50, -56 - b * .2); h.quadraticCurveTo(50, -48, 44, -47); h.quadraticCurveTo(22, -57 + b * 1.4, 0, -48); h.closePath(); }, '#5a2416', null, st.w * .6); }
      P.shape(h => { h.ellipse(42, -10, 10, 7.5, 0, 0, TAU); }, mix(S, '#ff3a3a', .25)); P.shape(h => { h.moveTo(4, -70); h.quadraticCurveTo(12, -92, 30, -104); h.quadraticCurveTo(34, -86, 30, -70); h.quadraticCurveTo(18, -64, 4, -70); }, '#fff0c8', h => { h.moveTo(0, -60); h.lineTo(12, -110); h.lineTo(18, -60); }); P.line([14, -80, 28, -80], '#d9b77a', 3);
    });
    const aF = A != null ? K(A, [[0, .55], [.15, 2.85, 'o'], [.25, 1.3, 'i'], [.4, 1.1], [.62, .55]]) : p.arm * .95 + .12, L = 66 * lerp(1, p.reach, .5);
    if (A != null ? (A > .04 && A < .235) : 0) { const [x, y] = hand(20, -140, 2.95, 74); const e = clamp((A - .04) / .1, 0, 1); P.at(lerp(60, x - 4, e), lerp(-70, y - 28, e), A * 3, () => roccia(P), lerp(.4, 1.12, e)); }
    braccio(P, p, 52, -130, aF, L, -12, 25, S, 32, { mano: () => pugno(P, S, 1.12) });
  });
  leg(f[1], 23, S);
}

// ================= FANTASMA =================
function fantasma(g, p, t, st) {
  const P = Pen(g, st), S = '#eef0ff', L = '#8f7bff', run = p.legs != null; const y = -20 + sin(t * 3.1) * 5 + p.y * .6, w = p.lag * 8, bend = run ? -34 : 0;
  P.at(p.x, y, 0, () => P.at(0, 0, p.lean * .8, () => P.at(0, 0, 0, () => {
    const o = p.open, wa = i => sin(t * (run ? 13 : 6) + i * 1.25) * 6;
    // catena e palla
    { const bx = -58 + bend * .7 - w * .8, by = 6 + sin(t * 3.1 - 1) * 5; for (let i = 0; i < 4; i++) { const k = (i + .5) / 4; P.shape(h => h.ellipse(lerp(-22 + bend * .4, bx + 8, k), lerp(-16, by - 8, k) + sin(k * Math.PI) * 9, 6, 4, i % 2 ? .9 : -.3, 0, TAU), '#a9afc9', null, st.w * .85); } P.shape(h => h.arc(bx, by, 16, 0, TAU), '#4b4666', h => h.ellipse(bx - 6, by + 8, 18, 14, 0, 0, TAU)); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(bx + 6, by - 6, 4, 3, .6, 0, TAU); g.fill(); }
    { const a = angB(p, 1.3) - .3, [x, yy] = hand(-30, -96, a, 40); P.limb(-26, -96, x, yy, 9, 20, mix(S, L, .25), 15); }
    P.shape(h => { h.moveTo(-42, -96); h.bezierCurveTo(-46, -164, -12, -184, 12, -182); h.bezierCurveTo(46, -178, 58, -136, 50, -92); h.bezierCurveTo(50, -60, 46 + bend * .5, -30, 44 + bend + wa(0), -4); h.quadraticCurveTo(36 + bend, 2, 30 + bend * 1.05 + wa(1) * .5, -14); h.quadraticCurveTo(22 + bend * 1.1, 8 + wa(1), 12 + bend * 1.15, 4 + wa(1)); h.quadraticCurveTo(6 + bend * 1.15, 0, 2 + bend * 1.2, -13); h.quadraticCurveTo(-6 + bend * 1.25, 8 + wa(2), -16 + bend * 1.3, 4 + wa(2)); h.quadraticCurveTo(-22 + bend * 1.3, 0, -24 + bend * 1.3, -13); h.quadraticCurveTo(-34 + bend * 1.4, 4 + wa(3), -46 + bend * 1.6, -2 + wa(3)); h.bezierCurveTo(-46 + bend, -36, -42, -60, -42, -96); }, S, h => { h.moveTo(-80, -200); h.lineTo(-20, -180); h.bezierCurveTo(-34, -110, -18, -50, -4 + bend, 20); h.lineTo(-110, 20); });
    P.at(4, -130 + p.hy, p.head * .6, () => {
      if (p.hurt > .25) { eye(P, 28, -12, 11, 13, p); eye(P, 0, -12, 13, 15, p); } else { g.fillStyle = INK; const bl = Math.max(.08, 1 - p.blink * 1.2) * (1 - p.brow * .15); for (const [x, a, b] of [[29, 9.5, 14], [2, 12, 17]]) { g.fillStyle = INK; g.beginPath(); g.ellipse(x, -12, a, b * bl, 0, 0, TAU); g.fill(); g.save(); g.clip(); g.fillStyle = L; g.beginPath(); g.ellipse(x, 2, a, 9, 0, 0, TAU); g.fill(); g.restore(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x + a * .3, -17, a * .3, b * .22 * bl, 0, 0, TAU); g.fill(); } const b = p.brow * 5; P.line([-13, -34 - b * .3, 3, -34 + b, 12, -29 + b], INK, 5); P.line([24, -29 + b, 31, -33 + b * .6, 39, -33 - b * .3], INK, 5); }
      P.shape(h => { h.ellipse(20, 14 + o * 8, 8 + o * 8, 5 + o * 16, 0, 0, TAU); }, '#3a1a6a', null, st.w * .7); g.fillStyle = '#ff7ab0'; g.beginPath(); g.ellipse(20, 18 + o * 18, 5 + o * 5, 2 + o * 5, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,120,170,.4)'; g.beginPath(); g.ellipse(-14, 6, 7, 4, 0, 0, TAU); g.ellipse(41, 6, 5, 4, 0, 0, TAU); g.fill();
    });
    { const a = p.arm + .45, [x, yy] = hand(34, -78, a, 42 * p.reach); if (p.at > .03 && p.at < .235) P.at(x + 6, yy - 4, 0, () => fuoco(P, t), clamp((p.at - .03) / .1, 0, 1)); P.limb(28, -82, x, yy, -10, 23, S, 16); }
  }, p.sx, p.sy)));
}
function fuoco(P, t) { const s = sin(t * 22) * 3; P.shape(h => { h.moveTo(18, 0); h.bezierCurveTo(16, 16, -10, 18, -18, 6); h.quadraticCurveTo(-30, 4, -44 + s, 8 - s); h.quadraticCurveTo(-32, -2, -36 - s, -12); h.quadraticCurveTo(-22, -8, -12, -14); h.bezierCurveTo(0, -20, 18, -14, 18, 0); }, '#6fe3ff'); P.shape(h => h.ellipse(2, 0, 9, 8, 0, 0, TAU), '#f2feff', null, 0); }
/*</rari.txt>*/
/*<epici.txt>*/
function gonna(P, y0, a, b, x1, x2, y1, c, w, n, sh) { P.shape(h => { h.moveTo(a, y0); h.lineTo(b, y0); h.bezierCurveTo(b + 6, y0 + (y1 - y0) * .5, x2 - w * .2, y0 + (y1 - y0) * .62, x2 - w * .5, y1); for (let i = 1; i <= n * 2; i++) { const k = i / (n * 2); h.lineTo(lerp(x2 - w * .5, x1 - w, k), y1 + (i % 2 ? -11 : 0)); } h.bezierCurveTo(x1 * .6 - w * .4, y0 + (y1 - y0) * .6, a - 4, y0 + (y1 - y0) * .45, a, y0); h.closePath(); }, c, sh || (h => { h.moveTo(-120, y0 - 5); h.lineTo(a + 8, y0 - 5); h.quadraticCurveTo(a, (y0 + y1) / 2, lerp(x1, x2, .42) - w, y1 + 10); h.lineTo(-120, y1 + 10); })); }
function stella(P, x, y, r, c, a) { const g = P.g; g.fillStyle = c; g.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * .36 : r, u = i / 8 * TAU + (a || 0); g.lineTo(x + cos(u) * q, y + sin(u) * q); } g.closePath(); g.fill(); }
const corona = (P, y, a, b, n, h0, c) => P.shape(h => { h.moveTo(a, y); for (let i = 0; i <= n; i++) { const x = lerp(a - 3, b + 3, i / n); h.lineTo(x, y - h0 * (i % n === 0 ? .85 : i === n / 2 ? 1.25 : 1)); if (i < n) h.lineTo(lerp(a, b, (i + .5) / n), y - h0 * .42); } h.lineTo(b, y); h.closePath(); }, c);

// ================= FATA MORGANA =================
function morgana(g, p, t, st) {
  const P = Pen(g, st), SK = '#d9c2ff', D = '#3b3fc4', DD = '#2a2a93', H = '#1f1a5c', O = '#ffd76a', w = p.lag * 9, run = p.legs != null, fy = -9 + sin(t * 2.7) * 4;
  P.at(0, fy, 0, () => body(P, p, 0, () => {
    // ali di fata
    const fl = sin(t * 17) * .13; for (const [r, k, c] of [[-.35 + fl, 1.12, '#8ff0ff'], [-1.05 - fl, .82, '#c3a6ff']]) P.at(-14, -120, r, () => { g.globalAlpha = .82; P.shape(h => { h.moveTo(0, 0); h.bezierCurveTo(-18, -44, -66, -66, -88, -40); h.bezierCurveTo(-96, -8, -48, 10, 0, 0); }, c); g.globalAlpha = 1; P.line([-8, -6, -40, -26, -70, -34], '#ffffff', 3); }, k);
    // capelli
    P.at(6, -140 + p.hy, p.head, () => P.shape(h => { h.moveTo(-2, -44); h.bezierCurveTo(-48, -44, -34, 0, -52 - w * .5, 34); h.quadraticCurveTo(-58 - w, 64, -84 - w * 1.4, 72 - w * .4); h.quadraticCurveTo(-46 - w, 88, -26 - w * .5, 58); h.quadraticCurveTo(-24 - w * .4, 76, -36 - w * .8, 90); h.quadraticCurveTo(-2, 74, 2, 20); h.closePath(); }, H, h => { h.moveTo(-90, 90); h.quadraticCurveTo(-30, 40, -24, -20); h.lineTo(10, -10); h.lineTo(10, 100); }));
    braccio(P, p, -10, -116, angB(p), 44, 8, 10, DD, 24, { mano: () => ball(P, 0, 5, 7.5, SK) });
    gonna(P, -78, -14, 22, run ? -70 : -48, run ? 34 : 50, -8, D, w, 5); for (const [x, y, r] of [[2, -50, 6], [22, -34, 5], [-14, -28, 5], [10, -22, 4], [28, -56, 4]]) stella(P, x - w * .4 - (run ? 14 * (y + 78) / 60 : 0), y, r, O, t);
    P.shape(h => { h.moveTo(-14, -124); h.quadraticCurveTo(6, -134, 25, -123); h.quadraticCurveTo(20, -98, 23, -76); h.quadraticCurveTo(4, -68, -15, -76); h.quadraticCurveTo(-8, -98, -14, -124); }, D, h => { h.moveTo(-40, -140); h.lineTo(-4, -140); h.quadraticCurveTo(-2, -100, -6, -60); h.lineTo(-40, -60); }); P.shape(h => { h.moveTo(-16, -82); h.quadraticCurveTo(4, -74, 24, -82); h.lineTo(25, -73); h.quadraticCurveTo(4, -64, -17, -73); h.closePath(); }, O, null, st.w * .85);
    P.shape(h => h.rect(1, -138, 11, 16), SK); 
    P.at(8, -138 + p.hy, p.head - p.lean * .4, () => { const o = p.open;
      P.shape(h => { h.moveTo(-22, -20); h.bezierCurveTo(-26, -56, 34, -60, 36, -24); h.quadraticCurveTo(46, -16, 36, -12); h.quadraticCurveTo(34, 2 + o * 6, 16, 6 + o * 7); h.quadraticCurveTo(-14, 2, -22, -20); }, SK, h => { h.moveTo(-40, -60); h.lineTo(-12, -60); h.quadraticCurveTo(-14, -6, 20, 2 + o * 6); h.lineTo(10, 30); h.lineTo(-40, 20); });
      P.shape(h => { h.moveTo(-10, -26); h.quadraticCurveTo(-32, -40, -36, -30); h.quadraticCurveTo(-28, -14, -12, -14); h.closePath(); }, SK);
      eye(P, 28, -24, 7.5, 11, p, { skin: '#8a5be8', lid: .34, pr: 4.4 }); eye(P, 7, -23, 11, 14, p, { skin: '#8a5be8', lid: .34, pr: 5.6 }); for (const [x, y] of [[-5, -34], [-7, -29]]) P.line([x + 1, y + 2, x - 7, y - 3], INK, 3.4); if (p.hurt < .3) { P.line([-4, -42 - p.brow * 2, 8, -44 + p.brow * 5, 17, -38 + p.brow * 5], H, 4.4); }
      if (o > .2) P.shape(h => h.ellipse(24, -3 + o * 3, 6 + o * 2, 3 + o * 6, 0, 0, TAU), '#7a1236', null, st.w * .7); else P.line([15, -4, 23, 1, 31, -6], '#8d1f6b', 4.4);
      P.shape(h => { h.moveTo(-26, -14); h.bezierCurveTo(-38, -62, 30, -74, 38, -34); h.quadraticCurveTo(20, -50, 4, -44); h.quadraticCurveTo(-12, -40, -14, -10); h.closePath(); }, H, h => { h.moveTo(-60, -70); h.lineTo(-20, -60); h.lineTo(-20, 0); h.lineTo(-60, 0); });
      P.at(12, -54, .1, () => { P.shape(h => { h.moveTo(-19, -30); h.bezierCurveTo(-26, 8, 26, 8, 19, -30); h.bezierCurveTo(14, -9, -14, -9, -19, -30); h.closePath(); }, O); stella(P, 0, -27, 7.5, '#fff', t * 1.5); });
    });
    { const a = p.arm + .3, L = 46 * p.reach, [x, y] = hand(20, -114, a, L);
      P.at(x, y, -a + 2.35 + (p.at != null ? K(p.at, [[0, 0], [.17, .5], [.25, -.7, 'i'], [.62, 0]]) : 0), () => { P.shape(h => h.roundRect(-3, -44, 6, 60, 3), '#fff4df', null, st.w * .85); P.at(0, -54, 0, () => { g.globalAlpha = .35; g.fillStyle = '#fff3a0'; g.beginPath(); g.arc(0, 0, 21 + sin(t * 8) * 2, 0, TAU); g.fill(); g.globalAlpha = 1; P.shape(h => { for (let i = 0; i < 10; i++) { const q = i % 2 ? 6.5 : 15, u = i / 10 * TAU - Math.PI / 2; h.lineTo(cos(u) * q, sin(u) * q); } h.closePath(); }, O); }); });
      P.limb(20, -114, x, y, -9, 11, D, 26); P.at(x, y, -a, () => ball(P, 0, 6, 8, SK)); }
  }));
}

// ================= MANGIAFUOCO =================
function mangiafuoco(g, p, t, st) {
  const P = Pen(g, st), SK = '#f0a27c', R = '#d92b3a', RD = '#a31c33', B = '#2c2440', O = '#ffcf4a', f = feet(p, 24, 26, 18), hy = -46 * p.sy + p.y;
  const leg = (q, x, c) => { P.limb(p.x * .7 + x, hy, oxOf(q, p), oyOf(q, p) - 18, -6, 24, c, 19); boot(P, oxOf(q, p), oyOf(q, p), q[2], '#3a2440', 1.2, O); };
  leg(f[0], -18, '#e8dcc4');
  body(P, p, 0, () => { const w = p.lag * 8;
    // burattino di legno appeso alla mano dietro
    braccio(P, p, -46, -130, -p.armB * .6 - .55 + (p.armB - .42) * .9, 58, 12, 24, RD, 30, { mano: () => { ball(P, 0, 8, 12, SK); } });
    { const a = -p.armB * .6 - .55 + (p.armB - .42) * .9, [x, y] = hand(-46, -130, a, 66); const s = sin(t * 3 + 1) * .12 + p.lag * .3; P.at(x, y + 4, s, () => { P.line([-7, 0, -8, 26], '#fff4df', 2); P.line([7, 0, 8, 26], '#fff4df', 2); P.shape(h => h.roundRect(-13, -4, 26, 7, 3), '#a8692e', null, st.w * .8); P.line([-4, 44, -9, 60 + sin(t * 9) * 3], INK, 4.5 + st.w * .5); P.line([4, 44, 9, 60 - sin(t * 9) * 3], INK, 4.5 + st.w * .5); P.line([-8, 26, -5, 38], INK, 6); P.line([8, 26, 5, 38], INK, 6); P.shape(h => h.roundRect(-7, 33, 14, 15, 4), '#3fa9f5', null, st.w * .8); P.shape(h => h.arc(0, 26, 9.5, 0, TAU), '#e8b06a', null, st.w * .8); g.fillStyle = INK; g.beginPath(); g.arc(-1, 24, 1.7, 0, TAU); g.arc(5, 24, 1.7, 0, TAU); g.fill(); P.line([0, 29, 3, 31, 6, 29], INK, 1.8); P.shape(h => { h.moveTo(-10, 20); h.quadraticCurveTo(-6, 6, 9, 19); h.closePath(); }, '#7bd04a', null, st.w * .7); }); }
    P.shape(h => { h.moveTo(-52, -134); h.quadraticCurveTo(2, -160, 56, -134); h.quadraticCurveTo(76, -88, 58, -42); h.lineTo(40 - w * .3, -26); h.quadraticCurveTo(0, -18, -36 - w * .4, -24); h.lineTo(-58 - w * .6, -34); h.quadraticCurveTo(-72, -90, -52, -134); }, R, h => { h.moveTo(-100, -160); h.lineTo(-32, -160); h.quadraticCurveTo(-54, -90, -22, -10); h.lineTo(-100, -10); }); P.line([22, -146, 34, -92, 26, -26], O, 5); P.line([-46, -36, -10, -26, 26, -28], O, 5);
    P.shape(h => { h.moveTo(-62, -78); h.quadraticCurveTo(2, -60, 66, -78); h.lineTo(66, -64); h.quadraticCurveTo(2, -46, -62, -64); h.closePath(); }, '#3a2440', null, st.w * .85); P.shape(h => h.roundRect(28, -76, 23, 19, 4), O, null, st.w * .8);
    P.at(18, -142 + p.hy, p.head * .9 - p.lean * .35, () => { const o = p.open;
      P.shape(h => { h.moveTo(-32, -10); h.bezierCurveTo(-38, -56, 0, -64, 26, -54); h.quadraticCurveTo(44, -44, 42, -8); h.quadraticCurveTo(4, 6, -32, -10); }, SK);
      // barba enorme fino alla cintura
      P.shape(h => { h.moveTo(-36, -34); h.quadraticCurveTo(-22, -14, 0, -16); h.quadraticCurveTo(24, -22, 47, -16); h.bezierCurveTo(74, 10 + o * 8, 60 - w * .4, 50, 66 - w * .9, 76); h.quadraticCurveTo(50 - w * .8, 72, 44 - w * .8, 62); h.quadraticCurveTo(42 - w, 92, 26 - w * 1.2, 106); h.quadraticCurveTo(14 - w, 92, 10 - w * .8, 74); h.quadraticCurveTo(0 - w * .7, 90, -18 - w * .8, 90); h.quadraticCurveTo(-10, 70, -16, 54); h.quadraticCurveTo(-26, 64, -38 - w * .4, 60); h.bezierCurveTo(-28, 30, -44, 4, -36, -34); }, B, h => { h.moveTo(-60, -40); h.quadraticCurveTo(-20, 20, -2 - w, 110); h.lineTo(-60, 100); }); for (const q of [[6, 18, 14, 36, 12 - w * .5, 60], [28, 14, 38, 34, 32 - w * .6, 60], [-14, 10, -6, 26, -10, 42]]) P.line(q, '#544a72', 3.4);
      P.shape(h => h.ellipse(22, -2 + o * 5, 14 + o * 4, 4 + o * 11, 0, 0, TAU), '#7a1236', null, st.w * .7); g.fillStyle = '#fff'; g.fillRect(12, -6 + o * 1, 8, 5); g.fillStyle = O; g.fillRect(22, -6 + o * 1, 8, 5);
      P.shape(h => { const q = p.lag * 3; h.moveTo(24, -18); h.bezierCurveTo(44, -24, 58, -14, 74, -34 + q); h.quadraticCurveTo(76, -2, 44, -4); h.quadraticCurveTo(28, -4, 22, -9); h.bezierCurveTo(12, 2, -16, 0, -26, -28 + q); h.bezierCurveTo(-8, -10, 6, -22, 24, -18); }, B);
      P.shape(h => h.ellipse(36, -28, 12, 10, 0, 0, TAU), mix(SK, '#ff3a3a', .4)); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(39, -32, 3.4, 2.2, .3, 0, TAU); g.fill();
      eye(P, 35, -44, 8, 9.5, p, { bg: '#ffef9a', skin: SK, lid: .38 }); eye(P, 12, -42, 12, 13, p, { bg: '#ffef9a', skin: SK, lid: .38 }); if (p.hurt < .3) { const b = p.brow * 6; P.shape(h => { h.moveTo(-12, -64 - b * .3); h.lineTo(24, -54 + b * .7); h.lineTo(50, -62 - b * .3); h.lineTo(48, -53 - b * .3); h.quadraticCurveTo(26, -44 + b * .6, -9, -54 - b * .2); h.closePath(); }, B, null, st.w * .4); }
      P.at(4, -56, -.1 + p.lag * .025, () => { P.shape(h => { h.moveTo(-30, 0); h.quadraticCurveTo(-22, -30, -30, -56); h.quadraticCurveTo(6, -68, 42, -54); h.quadraticCurveTo(32, -30, 38, 0); h.closePath(); }, B, h => { h.rect(-60, -80, 46, 90); }); P.shape(h => { h.moveTo(-29, -4); h.lineTo(-27, -19); h.quadraticCurveTo(6, -10, 36, -18); h.lineTo(38, -3); h.closePath(); }, R, null, st.w * .85); P.shape(h => { h.moveTo(-54, -4); h.quadraticCurveTo(0, -12, 62, -8); h.quadraticCurveTo(58, 9, 4, 9); h.quadraticCurveTo(-50, 11, -54, -4); }, B); });
    });
    { const a = p.arm + .2, [x, y] = hand(48, -126, a, 58 * lerp(1, p.reach, .7));   // frusta
      const s = p.at != null ? K(p.at, [[0, 0], [.17, -1, 'o'], [.27, 1, 'i'], [.4, .75], [.62, 0]]) : 0, q = sin(t * 4) * 6; const col = '#8a4b2a'; for (const [c, z] of [[INK, 6 + st.w * 1.8], [col, 6]]) { g.strokeStyle = c; g.lineWidth = z; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); if (s > .05) g.bezierCurveTo(x + 50 * s, y - 60 * s, x + 90 * s, y + 30 * s, x + 30 + 130 * s, y - 20 * s); else if (s < -.05) g.bezierCurveTo(x - 30, y - 50, x - 90, y - 40, x - 110, y + 10); else g.bezierCurveTo(x + 40, y + 6 + q, x + 44, y + 40, x + 14, y + 36 - q * .4); g.stroke(); }
      P.at(x, y, -a + 1.2, () => P.shape(h => h.roundRect(-14, -5, 26, 10, 4), O, null, st.w * .85)); braccio(P, p, 48, -126, a, 58 * lerp(1, p.reach, .7), -11, 25, R, 31, { mano: () => { P.shape(h => h.roundRect(-17, -9, 34, 11, 4), O, null, st.w * .85); ball(P, 0, 9, 12, SK); } }); }
  });
  leg(f[1], 20, '#fff0d8');
}

// ================= DRACULA =================
function dracula(g, p, t, st) {
  const P = Pen(g, st), SK = ['#f4fff4', '#b9cdf0', '#6f62b8'], C = ['#8d7ae0', '#3b2e7c', '#181040'], R = ['#ff9a3a', '#e0213f', '#5a0a4a'], OR = ['#fff0a0', '#f0a92e', '#8a3f2a'], f = feet(p, 13, 26, 21), hy = -62 * p.sy + p.y, _ = (p.iris = ['#ffb04a', '#f0213f', '#5a0a3a'], p.slit = 1), w = p.lag * 10, run = p.legs != null, op = clamp(p.hot * (p.y < -8 ? 1 : .35), 0, 1);
  const cape = () => P.at(p.x, p.y, p.lean * .9, () => { const e = op * 46, k = run ? 34 : 0; P.shape(h => { h.moveTo(-22, -132 * p.sy); h.bezierCurveTo(-52 - e, -112, -48 - k - w - e, -60, -66 - k - w * 1.4 - e * 1.5, -8 - k * .5 - e * .6); h.quadraticCurveTo(-50 - k - w - e, -18, -40 - k * .8 - w - e * .8, -4 - k * .3); h.quadraticCurveTo(-24 - k * .6, -18, -12 - k * .5 - w * .6, -4 - k * .2); h.quadraticCurveTo(2 - k * .3, -18, 14 - k * .2 - w * .4 + e * .4, -5); h.quadraticCurveTo(24 + e * .6, -18, 36 - w * .3 + e * 1.5, -8 - e * .6); h.bezierCurveTo(38 + e, -60, 40 + e, -110, 26, -132 * p.sy); h.closePath(); }, R, h => { h.moveTo(-160, 10); h.lineTo(-20 - k * .7, 10); h.quadraticCurveTo(-26 - k * .4, -70, -8, -140); h.lineTo(-160, -140); }, 0 || st.w, () => { for (const [a, b] of [[-52, -8], [-34, -3], [-14, -3], [14, -4]]) P.line([a * .22 + 2, -122 * p.sy, a * .7 - k * .5 - w * .6 - e * .5, -60, a - k * .8 - w - e * (a < 0 ? .9 : -.5), b], '#5a0a4a', 3); }); });
  { const u = t * 1.7, bx = -52 + sin(u) * 16 + p.x, by = -196 + cos(u * 1.6) * 9 + p.y * .5; P.at(bx, by, sin(u) * .15, () => pipistrello(P, t), .8); }
  cape();
  const leg = (q, x, c) => { P.limb(p.x * .7 + x, hy, oxOf(q, p), oyOf(q, p) - 9, -11, 14, c, 10); P.at(oxOf(q, p), oyOf(q, p), q[2], () => P.shape(h => { h.moveTo(-9, 0); h.lineTo(-9, -12); h.lineTo(6, -13); h.quadraticCurveTo(12, -8, 28, -5); h.quadraticCurveTo(31, 0, 26, 0); h.closePath(); }, c)); };
  leg(f[0], -7, '#1f1838');
  body(P, p, 0, () => {
    const claw = c => { for (const a of [-.45, 0, .45]) P.at(0, 3, a, () => P.shape(h => { h.moveTo(-3.5, 3); h.lineTo(0, 18); h.lineTo(4, 3); h.closePath(); }, '#fff', null, st.w * .7)); ball(P, 0, 4, 8, c); };
    braccio(P, p, -16, -122, angB(p) - op * 1.2, 50, 9, 13, '#1f1838', 15, { mano: () => { P.shape(h => h.roundRect(-9, -6, 18, 8, 3), '#fff', null, st.w * .8); claw(SK); } });
    P.shape(h => { h.moveTo(-22, -134); h.quadraticCurveTo(4, -146, 30, -134); h.quadraticCurveTo(28, -96, 16, -56); h.quadraticCurveTo(2, -50, -12, -56); h.quadraticCurveTo(-22, -96, -22, -134); }, C, h => { h.moveTo(-50, -150); h.lineTo(-8, -150); h.lineTo(-2, -50); h.lineTo(-50, -50); }); P.shape(h => { h.moveTo(6, -136); h.lineTo(27, -133); h.quadraticCurveTo(24, -102, 14, -78); h.quadraticCurveTo(6, -104, 6, -136); }, ['#ff7a8a', '#b3123f', '#4a0a3a'], null, st.w * .7, () => { for (const [x, y] of [[13, -112], [21, -106], [12, -98], [20, -92], [14, -86]]) { P.line([x - 4, y, x, y - 4, x + 4, y], '#ffcf6a', 2); P.line([x - 4, y, x, y + 4, x + 4, y], '#ffcf6a', 2); } }); P.shape(h => { h.moveTo(5, -136); h.lineTo(26, -134); h.lineTo(22, -118); h.lineTo(17, -124); h.lineTo(13, -114); h.lineTo(9, -124); h.closePath(); }, '#ffffff', null, st.w * .7); P.line([-14, -90, -8, -74, 4, -78], '#ffcf6a', 2.6); P.shape(h => { h.moveTo(14, -128); h.lineTo(5, -135); h.lineTo(5, -120); h.closePath(); h.moveTo(14, -128); h.lineTo(24, -134); h.lineTo(23, -119); h.closePath(); }, R, null, st.w * .8); P.shape(h => h.ellipse(14, -126, 6, 7, 0, 0, TAU), OR, null, st.w * .7); P.shape(h => h.ellipse(14, -126, 3.2, 4, 0, 0, TAU), ['#ffb0c0', '#ff1f4a', '#7a0a3a'], null, 0); for (const y of [-68, -76]) ball(P, 6, y, 2.6, OR);
    // colletto alto
    P.shape(h => { h.moveTo(-24, -122); h.quadraticCurveTo(-40, -152, -44 - p.lag * 3, -186); h.quadraticCurveTo(-22, -168, -4, -128); h.closePath(); }, R); 
    P.at(8, -144 + p.hy, p.head - p.lean * .4, () => { const o = p.open;
      P.at(6, 2, o * .34, () => { P.shape(h => { h.moveTo(-18, -14); h.lineTo(28, -14); h.quadraticCurveTo(32, 6, 20, 15); h.quadraticCurveTo(-6, 12, -18, -14); }, SK, h => { h.rect(-30, -20, 22, 50); }); });
      P.shape(h => { h.moveTo(-26, -14); h.bezierCurveTo(-30, -58, 2, -62, 24, -54); h.quadraticCurveTo(38, -42, 36, -18); h.quadraticCurveTo(34, -6, 14, -6); h.quadraticCurveTo(-12, -4, -26, -14); }, SK, h => { h.rect(-50, -70, 32, 80); });
      if (o > .16) { P.shape(h => { h.moveTo(4, -9); h.lineTo(33, -10); h.quadraticCurveTo(32, 4 + o * 9, 18, 5 + o * 9); h.quadraticCurveTo(6, 2 + o * 7, 4, -9); }, '#7a1236', null, st.w * .7); } else P.line([2, -7, 16, 0, 34, -9], st.c(SK), st.w * .8);
      for (const x of [9, 26]) P.shape(h => { h.moveTo(x - 3.5, -9); h.lineTo(x + .5, 5); h.lineTo(x + 4, -9); h.closePath(); }, '#fff', null, st.w * .6);
      P.shape(h => { h.moveTo(28, -34); h.lineTo(50, -18); h.quadraticCurveTo(46, -11, 30, -15); h.closePath(); }, SK);
      macchie(P, [[-2, -14, 8, 5, .5]], '#6f62b8', .5); luce(P, 14, -33, 26, '#ff3a4a', .45);
      eye(P, 32, -34, 7, 9.5, p, { bg: '#ffe9a0', skin: '#8d7fc0', lid: .4 }); eye(P, 11, -33, 11, 13, p, { bg: '#ffe9a0', skin: '#8d7fc0', lid: .4 }); if (p.hurt < .3) P.line([-6, -53 - p.brow * 3, 14, -46 + p.brow * 4, 25, -39 + p.brow * 5], INK, 5.5);
      // capelli a punta
      P.shape(h => { h.moveTo(-28, -8); h.bezierCurveTo(-46, -66, 8, -84, 34, -56); h.lineTo(38, -46); h.quadraticCurveTo(26, -56, 20, -40); h.quadraticCurveTo(8, -58, -8, -50); h.quadraticCurveTo(-18, -40, -18, -14); h.closePath(); }, ['#5a6ad0', '#1f1746', '#0c0720']); P.shape(h => { h.moveTo(26, -58); h.quadraticCurveTo(4, -74, -20, -58); h.quadraticCurveTo(-32, -46, -30, -24); h.quadraticCurveTo(-22, -48, -8, -56); h.quadraticCurveTo(8, -64, 24, -52); h.closePath(); }, ['#ffffff', '#dfe6ff', '#8f8ad0'], null, st.w * .5);
      P.shape(h => { h.moveTo(-10, -22); h.quadraticCurveTo(-28, -44, -34, -40); h.quadraticCurveTo(-32, -18, -14, -10); h.closePath(); }, SK); P.shape(h => { h.moveTo(-15, -20); h.quadraticCurveTo(-24, -32, -29, -33); h.quadraticCurveTo(-26, -20, -15, -14); h.closePath(); }, '#d86a9a', null, 0); anello(P, -20, -9, 5, 2.6);
    });
    { const a = p.arm + op * .4; braccio(P, p, 20, -122, a, 50 * p.reach, -10, 14, C, 16, { mano: () => { P.shape(h => h.roundRect(-10, -7, 20, 9, 3), '#fff', null, st.w * .8); claw(SK); } }); }
  });
  leg(f[1], 9, C);
  if (p.smear > .02) smear(P, p, 40, -122, 84, '#ff5a70', 2);
}

function pipistrello(P, t) { const g = P.g, f = sin(t * 19), C = ['#8a6ae0', '#3a2470', '#160c38']; for (const s of [-1, 1]) { g.save(); g.scale(s, 1); P.at(5, 0, -f * .55, () => P.shape(h => { h.moveTo(0, 2); h.quadraticCurveTo(12, -20, 36, -14); h.quadraticCurveTo(31, -8, 32, 1); h.quadraticCurveTo(25, -3, 21, 5); h.quadraticCurveTo(14, 0, 9, 8); h.closePath(); }, C)); g.restore(); } for (const x of [-5, 5]) punta(P, x, -7, x * .05, 8, 11, C); P.shape(h => h.ellipse(0, 0, 10.5, 10, 0, 0, TAU), C); g.fillStyle = '#ffd23f'; for (const x of [-3.2, 4.2]) { g.beginPath(); g.arc(x, -2, 2.9, 0, TAU); g.fill(); } g.fillStyle = INK; for (const x of [-2.6, 4.8]) { g.beginPath(); g.arc(x, -2, 1.3, 0, TAU); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-3, 4); g.lineTo(-1.6, 8); g.lineTo(0, 4); g.moveTo(1.5, 4); g.lineTo(3, 8); g.lineTo(4.4, 4); g.fill(); }
// ================= REGINA CATTIVA =================
function mela(P) { P.shape(h => { h.moveTo(0, -11); h.bezierCurveTo(10, -20, 24, -12, 20, 4); h.quadraticCurveTo(14, 20, 0, 15); h.quadraticCurveTo(-14, 20, -20, 4); h.bezierCurveTo(-24, -12, -10, -20, 0, -11); }, '#8dff3a', h => { h.moveTo(-30, -20); h.lineTo(-8, -20); h.quadraticCurveTo(-10, 6, 6, 24); h.lineTo(-30, 24); }); P.line([0, -11, 1, -19, 5, -23], '#5a3018', 4); P.shape(h => { h.moveTo(4, -17); h.quadraticCurveTo(12, -29, 22, -22); h.quadraticCurveTo(15, -13, 4, -17); }, '#2fa04a', null, P.st.w * .75); P.g.fillStyle = 'rgba(255,255,255,.8)'; P.g.beginPath(); P.g.ellipse(10, -6, 4, 3, .6, 0, TAU); P.g.fill(); }
function reginacattiva(g, p, t, st) {
  const P = Pen(g, st), SK = '#ffd9c7', D = '#0f8f5f', DD = '#0b6a4c', H = '#8e1f3f', O = '#ffcf4a', w = p.lag * 9, run = p.legs != null; if (run) { const f = feet(p, 10, 20, 12); for (const q of f) P.at(oxOf(q, p), oyOf(q, p), q[2], () => P.shape(h => { h.moveTo(-9, 0); h.lineTo(-8, -10); h.lineTo(8, -9); h.lineTo(27, -3); h.lineTo(25, 0); h.closePath(); }, H)); }
  body(P, p, 0, () => {
    P.shape(h => { h.moveTo(-14, -128); h.bezierCurveTo(-40, -90, -46 - w, -40, -78 - w * 1.4, -6); h.lineTo(-48 - w, -10); h.lineTo(-20, -4); h.lineTo(0, -110); h.closePath(); }, H, h => { h.moveTo(-120, 0); h.lineTo(-30, 0); h.quadraticCurveTo(-22, -70, -8, -130); h.lineTo(-120, -130); });
    braccio(P, p, -12, -118, angB(p), 42, 8, 11, DD, 21, { mano: () => ball(P, 0, 6, 7.5, SK) });
    gonna(P, -80, -14, 22, -50, 58, -3, D, w, 5); P.shape(h => { h.moveTo(4, -80); h.lineTo(18, -80); h.quadraticCurveTo(26, -44, 42 - w * .5, -14); h.lineTo(26 - w * .6, -3); h.lineTo(8 - w * .7, -14); h.quadraticCurveTo(6, -46, 4, -80); }, '#b7f06a', null, st.w * .7);
    P.shape(h => { h.moveTo(-15, -126); h.quadraticCurveTo(6, -136, 27, -125); h.quadraticCurveTo(20, -100, 23, -78); h.quadraticCurveTo(4, -70, -15, -78); h.quadraticCurveTo(-8, -100, -15, -126); }, D, h => { h.moveTo(-40, -140); h.lineTo(-4, -140); h.quadraticCurveTo(-2, -100, -6, -60); h.lineTo(-40, -60); }); P.shape(h => { h.moveTo(-16, -84); h.quadraticCurveTo(4, -76, 24, -84); h.lineTo(26, -73); h.quadraticCurveTo(4, -64, -18, -73); h.closePath(); }, O, null, st.w * .85); P.line([4, -122, 14, -110, 4, -100, 14, -90], O, 3);
    // collare a ventaglio
    P.shape(h => { h.moveTo(-18, -120); h.quadraticCurveTo(-56, -146, -52, -182 - p.lag * 2); h.lineTo(-40, -168); h.lineTo(-30, -186); h.lineTo(-20, -166); h.quadraticCurveTo(-4, -146, 8, -124); h.closePath(); }, O, h => { h.moveTo(-70, -190); h.lineTo(-46, -190); h.quadraticCurveTo(-42, -146, -10, -118); h.lineTo(-70, -110); });
    P.shape(h => h.rect(2, -140, 11, 17), SK);
    P.at(8, -138 + p.hy, p.head - p.lean * .4, () => { const o = p.open;
      P.shape(h => { h.moveTo(-22, -20); h.bezierCurveTo(-26, -56, 34, -58, 36, -26); h.lineTo(46, -14); h.quadraticCurveTo(44, -9, 34, -10); h.quadraticCurveTo(36, 0 + o * 6, 22, 8 + o * 8); h.quadraticCurveTo(-14, 2, -22, -20); }, SK, h => { h.moveTo(-40, -60); h.lineTo(-12, -60); h.quadraticCurveTo(-14, -6, 22, 4 + o * 7); h.lineTo(10, 30); h.lineTo(-40, 20); });
      eye(P, 29, -26, 7.5, 9.5, p, { skin: '#2fae7a', lid: .5, pr: 4 }); eye(P, 7, -25, 11.5, 12.5, p, { skin: '#2fae7a', lid: .5, pr: 5 }); P.line([-5, -29, -13, -35], INK, 3.6); P.line([-4, -25, -13, -28], INK, 3.6); if (p.hurt < .3) P.line([-9, -50 - p.brow * 3, 10, -45 + p.brow * 4, 20, -37 + p.brow * 5], H, 4.6);
      if (o > .2) P.shape(h => h.ellipse(24, -1 + o * 3, 7 + o * 2, 3 + o * 7, 0, 0, TAU), '#e0213f', h => h.ellipse(24, 0 + o * 3, 4 + o * 2, 1 + o * 5, 0, 0, TAU), st.w * .7); else P.shape(h => { h.moveTo(13, -4); h.quadraticCurveTo(22, -7, 33, -6); h.quadraticCurveTo(26, 5, 13, -4); }, '#e0213f', null, st.w * .6); g.fillStyle = H; g.beginPath(); g.arc(11, 1, 1.9, 0, TAU); g.fill();
      // acconciatura a torre
      P.at(0, -40, -.06 + p.lag * .05, () => { P.shape(h => { h.moveTo(-26, 26); h.bezierCurveTo(-46, 4, -42, -18, -30, -26); h.bezierCurveTo(-44, -44, -32, -66, -14, -64); h.bezierCurveTo(-6, -84, 32, -80, 28, -56); h.bezierCurveTo(46, -46, 42, -24, 32, -18); h.quadraticCurveTo(44, -6, 38, 6); h.quadraticCurveTo(18, -8, 0, 2); h.quadraticCurveTo(-14, 8, -14, 28); h.closePath(); }, H, h => { h.moveTo(-60, 30); h.lineTo(-20, 30); h.quadraticCurveTo(-26, -40, 2, -80); h.lineTo(-60, -80); }); P.line([-26, -26, 0, -16, 28, -20], '#5f1230', 3.4); P.line([-14, -60, 6, -48, 26, -54], '#5f1230', 3.4); P.shape(h => { h.moveTo(22, -76); h.quadraticCurveTo(8, -52, 26, -34); h.quadraticCurveTo(16, -20, 28, -8); h.quadraticCurveTo(36, -22, 32, -34); h.quadraticCurveTo(26, -54, 30, -66); h.closePath(); }, '#f2e6ff', null, st.w * .5); });
      P.at(6, -114, -.06 + p.lag * .06, () => { corona(P, 0, -17, 21, 4, 21, O); for (const [x, c] of [[-8, '#e0213f'], [2, '#8dff3a'], [12, '#e0213f']]) ball(P, x, -5, 2.6, c); });
    });
    { const a = p.arm + .4, L = 44 * p.reach, [x, y] = hand(20, -116, a, L), has = p.at == null || p.at < .235 || p.at > .5; if (has) P.at(x + 5, y - 15, 0, () => mela(P), p.at > .5 ? clamp((p.at - .5) / .1, 0, 1) : 1); P.limb(20, -116, x, y, -9, 12, D, 23); P.at(x, y, -a, () => ball(P, 0, 4, 8, SK)); }
  });
}
/*</epici.txt>*/
/*<leggendari.txt>*/
function ghiacciolo(P) { P.shape(h => { h.moveTo(28, 0); h.lineTo(4, -10); h.lineTo(-24, -6); h.lineTo(-16, 0); h.lineTo(-24, 7); h.lineTo(4, 10); h.closePath(); }, '#bff3ff', h => { h.rect(-40, 1, 90, 20); }); P.line([-6, -3, 12, -2], '#ffffff', 3); }
function fiocco(P, r, c, a) { const g = P.g; for (const [col, z] of [[INK, 5 + P.st.w * 1.8], [c, 5]]) { g.strokeStyle = col; g.lineWidth = z; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 6; i++) { const u = i / 6 * TAU + a, X = cos(u), Y = sin(u); g.moveTo(0, 0); g.lineTo(X * r, Y * r); for (const s of [-.6, .6]) { g.moveTo(X * r * .58, Y * r * .58); g.lineTo(X * r * .58 + cos(u + s) * r * .36, Y * r * .58 + sin(u + s) * r * .36); } } g.stroke(); } }

// ================= REGINA DELLE NEVI =================
function reginanevi(g, p, t, st) {
  const P = Pen(g, st), SK = '#a9d8ff', D = '#3fb6f2', DD = '#2a86cf', H = '#f4fbff', M = '#e6f0ff', w = p.lag * 9, run = p.legs != null;
  P.at(0, -4 + sin(t * 2.7) * 1.5, 0, () => body(P, p, 0, () => {
    // mantello di ghiaccio
    P.shape(h => { h.moveTo(-12, -132); h.bezierCurveTo(-44, -96, -48 - w, -46, -86 - w * 1.4, -14); h.lineTo(-62 - w * 1.2, -14); h.lineTo(-58 - w, 4); h.lineTo(-38 - w * .8, -8); h.lineTo(-24, 2); h.lineTo(4, -110); h.closePath(); }, '#7a8cf0', h => { h.moveTo(-130, 10); h.lineTo(-40, 10); h.quadraticCurveTo(-26, -70, -6, -134); h.lineTo(-130, -134); });
    braccio(P, p, -12, -120, angB(p), 42, 8, 11, DD, 22, { mano: () => ball(P, 0, 6, 7.5, SK) });
    gonna(P, -82, -14, 22, run ? -58 : -44, run ? 44 : 54, 0, D, w, 6); P.at(20 - w * .4 - (run ? 8 : 0), -34, 0, () => { g.globalAlpha = .9; g.strokeStyle = '#e8fbff'; g.lineWidth = 2.6; g.beginPath(); for (let i = 0; i < 3; i++) { const u = i / 3 * Math.PI; g.moveTo(cos(u) * 9, sin(u) * 9); g.lineTo(-cos(u) * 9, -sin(u) * 9); } g.stroke(); g.beginPath(); for (let i = 0; i < 3; i++) { const u = i / 3 * Math.PI; g.moveTo(-26 + cos(u) * 6, 12 + sin(u) * 6); g.lineTo(-26 - cos(u) * 6, 12 - sin(u) * 6); } g.stroke(); g.globalAlpha = 1; });
    P.shape(h => { h.moveTo(-14, -128); h.quadraticCurveTo(6, -136, 25, -127); h.quadraticCurveTo(20, -102, 23, -80); h.quadraticCurveTo(4, -72, -15, -80); h.quadraticCurveTo(-8, -102, -14, -128); }, D, h => { h.moveTo(-40, -140); h.lineTo(-4, -140); h.quadraticCurveTo(-2, -100, -6, -60); h.lineTo(-40, -60); }); P.shape(h => { h.moveTo(-16, -86); h.lineTo(4, -78); h.lineTo(24, -86); h.lineTo(25, -76); h.lineTo(4, -64); h.lineTo(-17, -76); h.closePath(); }, H, null, st.w * .85);
    P.shape(h => h.rect(1, -142, 11, 16), SK);
    // collo di pelliccia
    P.shape(h => { h.moveTo(-26, -124); for (const [x, y] of [[-32, -134], [-20, -142], [-8, -138], [4, -132], [16, -138], [28, -136], [36, -126], [28, -116], [16, -114], [4, -110], [-8, -114], [-20, -112], [-30, -116]]) h.quadraticCurveTo(x - 4, y + 2, x, y); h.closePath(); }, '#ffffff', h => { h.rect(-50, -122, 100, 30); });
    P.at(8, -142 + p.hy, p.head - p.lean * .4, () => { const o = p.open;
      P.shape(h => { h.moveTo(-10, -40); h.bezierCurveTo(-46, -46, -40, -6, -62 - w, 14); h.lineTo(-46 - w * .6, 12); h.lineTo(-54 - w * .8, 40); h.lineTo(-34 - w * .5, 24); h.lineTo(-34 - w * .5, 50); h.lineTo(-16, 20); h.lineTo(0, -10); h.closePath(); }, H, h => { h.moveTo(-90, 60); h.quadraticCurveTo(-34, 10, -18, -30); h.lineTo(6, 0); h.lineTo(0, 60); });
      P.shape(h => { h.moveTo(-22, -20); h.bezierCurveTo(-26, -56, 34, -58, 35, -26); h.lineTo(46, -15); h.quadraticCurveTo(44, -10, 34, -11); h.quadraticCurveTo(35, 0 + o * 6, 20, 8 + o * 8); h.quadraticCurveTo(-14, 2, -22, -20); }, SK, h => { h.moveTo(-40, -60); h.lineTo(-12, -60); h.quadraticCurveTo(-14, -6, 20, 4 + o * 7); h.lineTo(10, 30); h.lineTo(-40, 20); });
      eye(P, 29, -26, 7.5, 9, p, { skin: '#6f9cf5', lid: .56, pr: 3.8 }); eye(P, 8, -25, 11, 12, p, { skin: '#6f9cf5', lid: .56, pr: 5 }); P.line([-4, -28, -13, -33], INK, 3.4); if (p.hurt < .3) P.line([-7, -47 - p.brow * 3, 10, -44 + p.brow * 4, 20, -37 + p.brow * 5], '#ffffff', 5);
      if (o > .2) P.shape(h => h.ellipse(24, -1 + o * 3, 7 + o * 2, 3 + o * 7, 0, 0, TAU), '#2b3f9e', null, st.w * .7); else P.shape(h => { h.moveTo(14, -3); h.quadraticCurveTo(22, -7, 32, -5); h.quadraticCurveTo(26, 4, 14, -3); }, '#4a55d8', null, st.w * .5);
      P.shape(h => { h.moveTo(-26, -8); h.bezierCurveTo(-40, -58, 6, -80, 36, -44); h.lineTo(30, -36); h.quadraticCurveTo(14, -52, 2, -38); h.quadraticCurveTo(-12, -34, -12, -4); h.closePath(); }, H, h => { h.moveTo(-60, -70); h.lineTo(-18, -66); h.lineTo(-22, 0); h.lineTo(-60, 0); });
      // corona di ghiaccioli
      P.at(6, -56, -.05 + p.lag * .02, () => { for (const [x, a, hh] of [[-22, -.38, 30], [-10, -.18, 42], [24, .34, 30], [14, .16, 42], [2, 0, 56]]) P.at(x, 6, a, () => P.shape(h => { h.moveTo(-7, 0); h.lineTo(-6, -hh * .55); h.lineTo(0, -hh); h.lineTo(6, -hh * .55); h.lineTo(7, 0); h.closePath(); }, '#8fe6ff', h => { h.rect(-12, -60, 12, 70); }, st.w * .9)); P.shape(h => { h.moveTo(-28, 0); h.quadraticCurveTo(2, -10, 30, 1); h.lineTo(29, 11); h.quadraticCurveTo(2, 0, -27, 10); h.closePath(); }, '#4a66e8', null, st.w * .85); });
    });
    { const ar = p.at != null ? p.arm * .72 + .3 : p.arm + .35, L = 44 * p.reach, [x, y] = hand(20, -118, ar, L);
      P.at(x, y, (p.at != null ? K(p.at, [[0, .3], [.17, -.75, 'o'], [.25, .95, 'i'], [.38, .7], [.62, .3]]) : run ? .3 + p.lag * .05 : .3 - .6 * p.hot + p.hurt * .4), () => { P.shape(h => h.roundRect(-3.5, -72, 7, 132, 3), '#dff6ff', h => { h.rect(-10, -80, 9, 160); }, st.w * .9); P.at(0, -86, 0, () => { g.globalAlpha = .3; g.fillStyle = '#dffaff'; g.beginPath(); g.arc(0, 0, 29 + sin(t * 6) * 2, 0, TAU); g.fill(); g.globalAlpha = 1; fiocco(P, 20, '#eafcff', t * .8 + (p.at != null ? p.at * 9 : 0)); }); });
      P.limb(20, -118, x, y, -9, 12, D, 24); P.at(x, y, -ar, () => ball(P, 0, 2, 8, SK)); }
  }));
}

// ================= DRAGO NERO =================
function dragonero(g, p, t, st) {
  const P = Pen(g, st), S = ['#b98cff', '#5a34ba', '#1c0f55'], SD = ['#7d5ad8', '#3c2288', '#150b42'], BL = ['#fff07a', '#ff7a2a', '#b3123f'], W = ['#ffb03a', '#d8245c', '#4a0f6a'], HN = ['#fffbe0', '#ffc98a', '#c4385a'], FE = ['#ffffff', '#93a0bd', '#3f3f74'], f = feet(p, 26, 28, 19), hy = -46 * p.sy + p.y, run = p.legs != null, w = p.lag * 8, pu = .65 + sin(t * 3.4) * .25 + p.hot * .3; p.iris = ['#ffffff', '#5af0ff', '#1a6ad8']; p.slit = 1;
  const leg = (q, x, c) => { P.limb(p.x * .7 + x, hy, oxOf(q, p), oyOf(q, p) - 10, -10, 30, c, 19); P.at(oxOf(q, p), oyOf(q, p), q[2] * .8, () => { P.shape(h => { h.moveTo(-14, 0); h.quadraticCurveTo(-16, -17, 4, -17); h.quadraticCurveTo(28, -14, 29, 0); h.closePath(); }, c); for (const i of [10, 20, 29]) P.shape(h => { h.moveTo(i - 5, 0); h.lineTo(i + 6, 1); h.lineTo(i - 2, -9); h.closePath(); }, HN, null, st.w * .65); }); };
  const fl = run ? sin(t * 13) : p.hot ? sin(t * 20) * p.hot : sin(t * 2.7) * .3, ala = (x, y, r, k, c) => P.at(x, y, r - fl * .38, () => { P.shape(h => { h.moveTo(6, 4); h.lineTo(-22, -62); h.quadraticCurveTo(-66, -70, -112, -44); h.quadraticCurveTo(-92, -38, -88, -18); h.quadraticCurveTo(-66, -26, -58, -2); h.quadraticCurveTo(-36, -12, -26, 14); h.quadraticCurveTo(-10, 8, 6, 4); }, W, h => { h.moveTo(-120, -30); h.quadraticCurveTo(-60, -40, 10, -6); h.lineTo(0, 30); h.lineTo(-120, 30); }, 0 || st.w, () => { g.globalAlpha = .75; for (const q of [[-22, -58, -50, -50, -76, -34], [-22, -58, -40, -36, -50, -16], [-50, -51, -60, -40, -58, -30]]) P.line(q, '#ffe07a', 2); g.globalAlpha = 1; }); g.fillStyle = INK; for (const [x, y, a, b, r] of [[-78, -34, 6, 4, .5], [-44, -18, 5, 3.4, -.4], [-68, -20, 3, 2.4, 0]]) { g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); } for (const [a, b] of [[-88, -18], [-58, -2]]) P.line([-22, -60, (a - 22) / 2 - 4, (b - 60) / 2 - 4, a, b], c, 4.5); P.limb(4, 2, -22, -62, -5, 12, c, 8); P.limb(-22, -62, -112, -44, 9, 9, c, 3); P.shape(h => { h.moveTo(-28, -60); h.lineTo(-24, -80); h.lineTo(-15, -61); h.closePath(); }, HN, null, st.w * .75); }, k);
  P.at(p.x, p.y, 0, () => { P.at(0, 0, p.lean, () => ala(8, -124 * p.sy, .36, .88, SD));
    const s = w, y0 = -58 * p.sy; P.shape(h => { h.moveTo(-16, y0 - 22); h.bezierCurveTo(-60, y0 - 8 - s, -76, y0 + 44 - s, -122, y0 + 16 - s * 1.7); h.bezierCurveTo(-96, y0 + 74 - s, -44, y0 + 62, -8, y0 + 24); h.closePath(); }, S, h => { h.moveTo(-130, y0 + 32 - s * 1.5); h.quadraticCurveTo(-70, y0 + 52 - s, -10, y0 + 6); h.lineTo(0, y0 + 80); h.lineTo(-130, y0 + 90); }); P.shape(h => { h.moveTo(-116, y0 + 24 - s * 1.7); h.lineTo(-146, y0 + 22 - s * 2); h.lineTo(-128, y0 - 10 - s * 2.1); h.lineTo(-112, y0 + 6 - s * 1.7); h.closePath(); }, W); for (const [k, x, y] of [[1, -44, 2], [.85, -68, 20], [.7, -90, 24]]) P.at(x, y0 + y - s * (.4 + (1 - k)), -.6, () => P.shape(h => { h.moveTo(-9, 4); h.lineTo(-2, -15); h.lineTo(9, 4); h.closePath(); }, HN, null, st.w * .8), k); });
  leg(f[0], -20, SD);
  body(P, p, 0, () => {
    braccio(P, p, -18, -108, angB(p) - .1, 36, 9, 14, SD, 13, { mano: () => { for (const a of [-.45, 0, .45]) P.at(0, 3, a, () => P.shape(h => { h.moveTo(-4, 4); h.lineTo(0, 20); h.lineTo(4, 4); h.closePath(); }, HN, null, st.w * .7)); ball(P, 0, 4, 9, SD); } });
    P.shape(h => { h.moveTo(-26, -126); h.quadraticCurveTo(10, -144, 34, -122); h.quadraticCurveTo(58, -84, 42, -46); h.quadraticCurveTo(4, -28, -36, -46); h.quadraticCurveTo(-52, -90, -26, -126); }, S, h => { h.moveTo(-70, -140); h.lineTo(-10, -140); h.quadraticCurveTo(-34, -80, -4, -34); h.lineTo(-70, -30); });
    { g.save(); g.strokeStyle = '#120a3a'; g.globalAlpha = .55; g.lineWidth = 2.6; for (const [x, y] of [[-26, -108], [-14, -100], [-30, -90], [-18, -82], [-32, -72], [-20, -64], [-8, -92], [-8, -72], [-14, -52]]) { g.beginPath(); g.arc(x, y, 6.5, .3, 2.7); g.stroke(); } g.restore(); }
    luce(P, 22, -84, 34, '#ff8a2a', pu * .7);
    P.shape(h => { h.moveTo(14, -128); h.quadraticCurveTo(42, -122, 47, -82); h.quadraticCurveTo(46, -54, 34, -44); h.quadraticCurveTo(14, -38, 0, -42); h.quadraticCurveTo(8, -86, 14, -128); }, BL, null, st.w * .7); for (const [x, y, x1, y1] of [[11, -108, 39, -108], [8, -88, 46, -86], [5, -68, 44, -64]]) P.line([x, y, (x + x1) / 2, y + 6, x1, y1], '#7a1030', 4); { g.save(); g.globalAlpha = pu; P.line([26, -118, 20, -104, 28, -92], '#fff6b0', 3); P.line([28, -92, 36, -84, 26, -74], '#fff6b0', 3); P.line([26, -74, 18, -64, 26, -52], '#fff6b0', 3); g.restore(); }
    // collare spezzato con la catena
    P.shape(h => { h.moveTo(-18, -132); h.quadraticCurveTo(14, -116, 42, -128); h.lineTo(42, -114); h.quadraticCurveTo(14, -101, -20, -118); h.closePath(); }, FE); for (const x of [-8, 8, 24]) ball(P, x, -114 + Math.abs(x - 8) * -.12, 3, '#ffc93d'); P.at(34, -112, .2 + p.lag * .35, () => { for (let i = 0; i < 4; i++) P.at(0, 6 + i * 10, i % 2 ? .5 : -.35, () => { for (const [c, z] of [[INK, 4 + st.w], ['#aab4d0', 3.6]]) { g.strokeStyle = c; g.lineWidth = z; g.beginPath(); g.ellipse(0, 0, 4.4, 6.4, 0, 0, TAU); g.stroke(); } }); });
    ala(-22, -122, -.02, 1.1, S);
    P.at(18, -128 + p.hy, p.head * 1.1 - p.lean * .45, () => { const o = p.open;
      for (const [x, y, r] of [[-26, -8, -1.1], [-30, -26, -.9], [-24, -42, -.6]]) P.at(x, y, r - p.lag * .1, () => P.shape(h => { h.moveTo(-8, 4); h.lineTo(0, -17); h.lineTo(8, 4); h.closePath(); }, BL, null, st.w * .8));
      P.shape(h => { h.moveTo(14, -44); h.quadraticCurveTo(14, -78, -4, -96 - p.lag * 2); h.quadraticCurveTo(28, -84, 30, -44); h.closePath(); }, HN);
      P.at(-2, 2, o * .5, () => { P.shape(h => { h.moveTo(-14, -14); h.lineTo(66, -12); h.quadraticCurveTo(68, 12, 34, 16); h.quadraticCurveTo(-6, 18, -14, -14); }, S, h => { h.rect(-20, 4, 100, 20); }); P.shape(h => { h.moveTo(2, -10); h.lineTo(60, -9); h.quadraticCurveTo(54, 6, 30, 7); h.quadraticCurveTo(8, 5, 2, -10); }, '#7a1236', null, 0); g.fillStyle = '#ff8a3a'; g.beginPath(); g.ellipse(32, 0, 19, 5, 0, 0, TAU); g.fill(); g.fillStyle = '#fffbe8'; g.beginPath(); for (let i = 0; i < 4; i++) { const x = 18 + i * 12; g.moveTo(x, -9); g.lineTo(x + 4.5, -19); g.lineTo(x + 9, -9); } g.fill(); });
      P.shape(h => { h.moveTo(-28, -2); h.bezierCurveTo(-38, -54, -4, -66, 20, -56); h.quadraticCurveTo(38, -50, 44, -36); h.quadraticCurveTo(66, -44, 80, -30); h.quadraticCurveTo(92, -14, 78, -7); h.quadraticCurveTo(44, 2, 10, 0); h.quadraticCurveTo(-12, 12, -28, -2); }, S, h => { h.moveTo(-60, -60); h.lineTo(-14, -60); h.quadraticCurveTo(-24, -8, 20, -10); h.lineTo(90, -12); h.lineTo(90, 20); h.lineTo(-60, 20); });
      g.fillStyle = '#fffbe8'; g.beginPath(); for (let i = 0; i < 5; i++) { const x = 20 + i * 12, y = -1.5 - i * 1.2; g.moveTo(x, y - 1); g.lineTo(x + 5, y + 11); g.lineTo(x + 10, y - 2); } g.fill(); P.line([14, 0, 44, 1, 79, -7], st.c(S), st.w * .85);
      { g.save(); g.strokeStyle = '#120a3a'; g.globalAlpha = .5; g.lineWidth = 2.4; for (const [x, y] of [[-16, -22], [-6, -12], [-18, -8], [50, -30], [58, -22], [-2, -26]]) { g.beginPath(); g.arc(x, y, 5, .3, 2.7); g.stroke(); } g.restore(); }
      g.fillStyle = INK; g.beginPath(); g.ellipse(72, -28, 5, 3.4, -.4, 0, TAU); g.fill(); { const k = (t * .8) % 1; g.globalAlpha = (1 - k) * .75; g.fillStyle = '#d9cfe8'; g.beginPath(); g.arc(80 + k * 16, -36 - k * 26, 4 + k * 7, 0, TAU); g.fill(); g.globalAlpha = 1; }
      luce(P, 24, -38, 34, '#5af0ff', .5);
      eye(P, 38, -40, 8.5, 11, p, { bg: '#eafcff', skin: S, lid: .34, pr: 3.6 }); eye(P, 14, -38, 13, 15, p, { bg: '#eafcff', skin: S, lid: .34, pr: 5 }); if (p.hurt < .3) P.line([-8, -60 - p.brow * 2, 16, -56 + p.brow * 4, 28, -46 + p.brow * 5], INK, 7);
      P.shape(h => { h.moveTo(-12, -48); h.quadraticCurveTo(-18, -84, -42, -98 - p.lag * 3); h.quadraticCurveTo(-4, -96, 10, -54); h.closePath(); }, HN, h => { h.moveTo(-60, -110); h.lineTo(-30, -100); h.quadraticCurveTo(-10, -84, -2, -46); h.lineTo(-40, -40); }); P.line([-20, -80, -8, -84], '#d9a468', 3); P.line([-13, -66, 2, -70], '#d9a468', 3);
      if (p.at > .2 && p.at < .56) { const e = clamp((p.at - .2) / .09, 0, 1) * clamp((.56 - p.at) / .13, 0, 1); P.at(74, 4 + o * 8, .06 - p.lean * .55 - p.head * 1.1, () => fiamma(P, t, e)); }
    });
    braccio(P, p, 26, -106, p.at != null ? .5 + p.lean : p.arm, 38 * p.reach, -9, 15, S, 14, { mano: () => { for (const a of [-.45, 0, .45]) P.at(0, 3, a, () => P.shape(h => { h.moveTo(-4, 4); h.lineTo(0, 20); h.lineTo(4, 4); h.closePath(); }, HN, null, st.w * .7)); ball(P, 0, 4, 9.5, S); } });
  });
  leg(f[1], 18, S);
}
function fiamma(P, t, e) { const g = P.g, L = 150 * e, q = i => sin(t * 38 + i * 2) * 7; const s = (k, c, o) => P.shape(h => { h.moveTo(0, -7 * k); h.bezierCurveTo(L * .3, -26 * k + q(0) * .5, L * .7, -48 * k + q(1), L * k, -40 * k + q(2)); h.quadraticCurveTo(L * k * .9, -22 * k, L * k * 1.12, -10 * k + q(3)); h.quadraticCurveTo(L * k * .92, 0, L * k * 1.1, 18 * k + q(4)); h.quadraticCurveTo(L * k * .8, 24 * k, L * k * .84, 42 * k + q(5)); h.bezierCurveTo(L * .5, 30 * k, L * .3, 18 * k, 0, 7 * k); h.closePath(); }, c, null, o); s(1, '#ff5a2a'); s(.74, '#ffb02e', 0); s(.46, '#fff3a0', 0); }

// ================= MEDUSA =================
function medusa(g, p, t, st) {
  const P = Pen(g, st), S = '#7fd06a', SD = '#4d9a4c', TL = '#1f9e78', D = '#ff8a5b', O = '#ffcf4a', w = p.lag * 8, run = p.legs != null, sl = i => sin(t * (run ? 9 : 2.6) - i * 1.1) * (run ? 6 : 3);
  // coda di serpente
  P.at(p.x * .5, p.y * .25, 0, () => { const seg = (pts, col) => { for (const [c, z] of [[INK, st.w * 2], [col, 0], [mix(col, '#3a1a6a', st.sh), -1]]) { g.lineCap = 'round'; for (let i = 0; i < pts.length; i++) { const [x, y, r] = pts[i]; g.fillStyle = c; g.beginPath(); if (z === -1) g.arc(x - r * .1, y + r * .42, r * .52, 0, TAU); else g.arc(x, y, r + z / 2, 0, TAU); g.fill(); } } };
    const A = []; for (let i = 0; i <= 46; i++) { const k = i / 46, x = lerp(10, -96, k), y = -13 - Math.max(0, sin(k * 5.2 - .5)) * 11 * (1 - k * .4) + sl(k * 5) * k; A.push([x, Math.min(y, -4 - 15 * (1 - k)) + p.y * .75 * Math.pow(1 - k, 2.2), lerp(20, 3.5, Math.pow(k, 1.15))]); } seg(A.reverse(), TL); 
    P.at(-97, -8 + sl(5), -.5 + sl(5) * .05, () => { for (let i = 0; i < 3; i++) P.shape(h => h.ellipse(-3 - i * 6, -i * 5, 6.5 - i, 5.5 - i, -.7, 0, TAU), O, null, st.w * .75); }); for (const [i, r] of [[36, 5], [28, 5], [20, 4], [12, 3]]) { const a = A[i]; g.fillStyle = '#b7f06a'; g.beginPath(); g.ellipse(a[0], a[1] - a[2] * .35, r * 1.2, r * .8, 0, 0, TAU); g.fill(); } });
  body(P, p, 0, () => {
    P.shape(h => { h.moveTo(-15, -82); h.lineTo(25, -82); h.bezierCurveTo(38, -58, 42, -34, 36 - p.x * .4, -12); h.quadraticCurveTo(14 - p.x * .4, 4, -16 - p.x * .4, -8); h.bezierCurveTo(-28, -30, -24, -58, -15, -82); }, TL, h => { h.moveTo(-50, -90); h.lineTo(-6, -90); h.quadraticCurveTo(-14, -40, 4, 6); h.lineTo(-50, 6); }); P.shape(h => { h.moveTo(8, -80); h.lineTo(23, -80); h.quadraticCurveTo(38, -44, 33 - p.x * .4, -12); h.quadraticCurveTo(22, -4, 10 - p.x * .4, -6); h.quadraticCurveTo(16, -44, 8, -80); }, '#e6f59a', null, st.w * .7); for (const y of [-64, -48, -32, -18]) P.line([14 + (y + 80) * .06, y, 24, y + 4, 31 + (y + 80) * .06, y - 1], '#a8bf52', 3);
    braccio(P, p, -13, -124, angB(p), 46, 9, 12, SD, 10, { dietro: null, mano: () => { P.shape(h => h.roundRect(-8, -13, 16, 8, 3), O, null, st.w * .8); ball(P, 0, 4, 8, SD); } });
    P.shape(h => { h.moveTo(-16, -132); h.quadraticCurveTo(6, -140, 26, -131); h.quadraticCurveTo(21, -106, 25, -82); h.quadraticCurveTo(4, -74, -16, -82); h.quadraticCurveTo(-9, -106, -16, -132); }, S, h => { h.moveTo(-40, -140); h.lineTo(-5, -140); h.quadraticCurveTo(-2, -100, -8, -70); h.lineTo(-40, -70); });
    P.shape(h => { h.moveTo(-17, -132); h.lineTo(-6, -136); h.quadraticCurveTo(8, -120, 24, -124); h.lineTo(22, -106); h.quadraticCurveTo(4, -98, -12, -106); h.closePath(); }, D); P.shape(h => { h.moveTo(-18, -88); h.quadraticCurveTo(4, -80, 27, -88); h.lineTo(29, -77); h.quadraticCurveTo(4, -66, -19, -76); h.closePath(); }, O, null, st.w * .85); ball(P, 13, -78, 5, '#e0213f');
    P.shape(h => h.rect(1, -146, 11, 16), S); P.shape(h => h.roundRect(-3, -139, 19, 7, 3), O, null, st.w * .8);
    P.at(8, -146 + p.hy, p.head - p.lean * .4, () => { const o = p.open;
      const snake = (a, L, i, front) => { const wv = sin(t * 3.6 + i * 1.7) * .32 + p.lag * -.12 + p.brow * .12, x0 = 4 + sin(a) * 22, y0 = -34 - cos(a) * 18, a1 = a + wv * .5, x1 = x0 + sin(a1) * L, y1 = y0 - cos(a1) * L, c = i % 2 ? '#3fb86a' : '#8fdc4a'; P.limb(x0, y0, x1, y1, sin(t * 3.6 + i * 1.7 + 1) * 11, 11, c, 9); P.at(x1, y1, a1 + (a < 0 ? -1 : 1) * .75 + wv, () => { P.line([0, -14, 0, -21], '#ff3a5a', 2.4); P.line([0, -21, -3, -25, -3, -25, 0, -21], '#ff3a5a', 2.2); P.line([0, -21, 3, -25, 3, -25, 0, -21], '#ff3a5a', 2.2); P.shape(h => { h.moveTo(-7, 5); h.quadraticCurveTo(-12, -7, 0, -16); h.quadraticCurveTo(12, -7, 7, 5); h.closePath(); }, c); g.fillStyle = '#fff'; for (const x of [-4.5, 4.5]) { g.beginPath(); g.arc(x, -5, 3, 0, TAU); g.fill(); } g.fillStyle = INK; for (const x of [-4.5, 4.5]) { g.beginPath(); g.arc(x, -6, 1.5, 0, TAU); g.fill(); } }); };
      [[-1.75, 34], [-1.25, 40], [-.75, 44], [-.25, 46], [.28, 42], [.8, 34]].forEach(([a, L], i) => snake(a, L, i));
      P.shape(h => { h.moveTo(-24, -20); h.bezierCurveTo(-30, -58, 34, -62, 36, -27); h.lineTo(46, -15); h.quadraticCurveTo(44, -10, 34, -11); h.quadraticCurveTo(36, 0 + o * 6, 20, 8 + o * 8); h.quadraticCurveTo(-14, 2, -24, -20); }, S, h => { h.moveTo(-40, -70); h.lineTo(-14, -60); h.quadraticCurveTo(-16, -6, 20, 4 + o * 7); h.lineTo(10, 30); h.lineTo(-40, 20); });
      const gl = p.at != null ? K(p.at, [[0, 0], [.2, 1, 'o'], [.42, 1], [.62, 0]]) : p.hot; const bg = mix('#ffe14d', '#ff4fd8', clamp(gl, 0, 1));
      eye(P, 30, -28, 8.5, 11, p, { bg, skin: '#2f8f62', lid: .3, pr: 3 }); eye(P, 7, -26, 13, 15, p, { bg, skin: '#2f8f62', lid: .3, pr: 4.2 }); for (const q of [[-6, -33, -15, -39], [-7, -28, -17, -31]]) P.line(q, INK, 3.4); if (p.hurt < .3) P.line([-8, -50 - p.brow * 3, 10, -46 + p.brow * 4, 21, -38 + p.brow * 5], '#1d6b46', 5);
      if (o > .2) { P.shape(h => h.ellipse(23, -1 + o * 3, 8 + o * 2, 3 + o * 7, 0, 0, TAU), '#7a1236', null, st.w * .7); g.fillStyle = '#fff'; for (const x of [18, 27]) { g.beginPath(); g.moveTo(x - 2.5, -4 - o * 2); g.lineTo(x, 4); g.lineTo(x + 2.5, -4 - o * 2); g.fill(); } } else { P.shape(h => { h.moveTo(12, -3); h.quadraticCurveTo(22, -7, 33, -6); h.quadraticCurveTo(26, 6, 12, -3); }, '#d8245c', null, st.w * .5); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(25, -4); g.lineTo(27, 4); g.lineTo(30, -5); g.fill(); }
      P.shape(h => { h.arc(-20, -12, 6, 0, TAU); }, O, null, st.w * .8); P.shape(h => { h.moveTo(-26, -26); h.quadraticCurveTo(-10, -62, 34, -42); h.lineTo(34, -34); h.quadraticCurveTo(0, -50, -20, -20); h.closePath(); }, O, null, st.w * .85); ball(P, 18, -44, 4, '#e0213f');
    });
    { const a = p.arm + .12; braccio(P, p, 21, -122, a, 48 * p.reach, -9, 13, S, 11, { mano: () => { P.shape(h => h.roundRect(-8, -13, 16, 8, 3), O, null, st.w * .8); ball(P, 0, 4, 8.5, S); } }); }
  });
}
/*</leggendari.txt>*/
const DRAW = { lupo, orco, strega, uncino, goblin, babajaga, tremotino, gigante, barbablu, ciclope, fantasma, morgana, mangiafuoco, dracula, reginacattiva, reginanevi, dragonero, medusa }, HGT = { reginanevi: 248, dragonero: 214, medusa: 236, morgana: 214, mangiafuoco: 240, dracula: 214, reginacattiva: 262, gigante: 236, barbablu: 232, ciclope: 232, fantasma: 196, lupo: 200, orco: 212, strega: 222, uncino: 216, goblin: 160, babajaga: 206, tremotino: 184 }, HEAVY = { orco: 1, gigante: 1, ciclope: 1, mangiafuoco: 1, dragonero: 1 };
G.TOON = { DUR, HGT, INK, bottle, bomb, pot, spindle, roccia, fuoco, mela, stella, ghiacciolo, fiamma, Pen, STY, draw(k, g, anim, t, sty) { const p = pose(anim, t, HEAVY[k]), st = STY[sty || 'nero']; DRAW[k](g, p, t, st); return p; } };
})(typeof window !== 'undefined' ? window : globalThis);
