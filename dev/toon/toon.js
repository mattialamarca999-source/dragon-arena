/* Dragon Arena — cattivi in stile cartone: figure a pezzi, mosse in modo continuo (nessun fotogramma fisso). Piedi in 0,0, guardano a destra. */
(function (G) {
'use strict';
const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const E = { io: k => k * k * (3 - 2 * k), o: k => 1 - Math.pow(1 - k, 3), i: k => k * k * k, back: k => { const c = 2.2, q = k - 1; return 1 + (c + 1) * q * q * q + c * q * q; }, el: k => k <= 0 ? 0 : k >= 1 ? 1 : 1 + Math.pow(2, -9 * k) * sin((k * 9 - .75) * TAU / 3.1) };
function K(t, ks) { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const a = ks[i - 1], b = ks[i]; return lerp(a[1], b[1], E[b[2] || 'io']((t - a[0]) / (b[0] - a[0]))); } return ks[ks.length - 1][1]; }
function mix(c, d, k) { const p = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)), a = p(c), b = p(d); return '#' + a.map((v, i) => Math.round(lerp(v, b[i], k)).toString(16).padStart(2, '0')).join(''); }
const INK = '#20122e';
const STY = { nero: { w: 4.2, c: () => INK, sh: .26 }, colore: { w: 4.5, c: f => mix(f, '#2a0a4a', .58), sh: .3 } };

// ---- attrezzi ----
function Pen(g, st) {
  const P = { g, st };
  P.shape = (fn, fill, shade, o) => { g.beginPath(); fn(g); g.fillStyle = fill; g.fill();
    if (shade) { g.save(); g.clip(); g.fillStyle = mix(fill, '#3a1a6a', st.sh); g.beginPath(); shade(g); g.fill(); g.restore(); g.beginPath(); fn(g); }
    if (o !== 0) { g.strokeStyle = st.c(fill); g.lineWidth = o || st.w; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); } };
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
function eye(P, x, y, a, b, p, o) {                          // occhio da cartone: bianco grande, pupilla, palpebra
  const g = P.g; o = o || {};
  if (p.hurt > .25) { P.line([x - a * .8, y - b * .6, x + a * .7, y, x + a * .7, y, x - a * .8, y + b * .6], INK, 6); return; }
  P.shape(h => h.ellipse(x, y, a, b, 0, 0, TAU), o.bg || '#ffffff', null, P.st.w * .8);
  g.save(); g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.clip();
  g.fillStyle = INK; const pr = (o.pr || a * .42) * (1 - p.brow * .22); g.beginPath(); g.ellipse(x + a * (o.px == null ? .32 : o.px), y + b * .1, pr, pr * 1.2, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + a * .2, y - b * .14, pr * .32, 0, TAU); g.fill();
  const lid = Math.max(p.blink * 2.1, (o.lid || 0) + p.brow * .22); if (lid > .01) { g.fillStyle = o.skin; g.beginPath(); g.rect(x - a * 1.3, y - b * 1.15, a * 2.6, b * lid * 1.1); g.fill(); P.line([x - a * 1.2, y - b * 1.15 + b * lid * 1.1, x + a * 1.2, y - b * 1.15 + b * lid * 1.1], P.st.c(o.skin), P.st.w * .75); }
  g.restore();
}
const body = (P, p, px, fn) => P.at(p.x, p.y, 0, () => P.at(0, px, p.lean, () => P.at(0, 0, 0, fn, p.sx, p.sy)));

// ================= LUPO =================
function lupo(g, p, t, st) {
  const P = Pen(g, st), F = '#5f76a8', FD = '#46588a', FL = '#dbe6f7', R = '#f0304a', f = feet(p, 17, 30, 24), hx = p.x * .6, hy = -58 * lerp(1, p.sy, .8) + p.y;
  const leg = (q, x, c) => { P.limb(hx + x, hy, q[0] + p.x * .15, q[1] - 9 + (p.legs == null ? p.y : p.y * .3), -13, 17, c, 11); P.at(q[0] + p.x * .15, q[1] + (p.legs == null ? p.y : p.y * .3), q[2], () => P.shape(h => { h.moveTo(-12, 0); h.quadraticCurveTo(-14, -16, 2, -15); h.quadraticCurveTo(24, -13, 25, 0); h.closePath(); }, c)); };
  leg(f[0], -10, FD);
  P.at(p.x, p.y, 0, () => { const s = p.lag * 9, y0 = -62 * p.sy;    // coda
    P.shape(h => { h.moveTo(-6, y0 - 8); h.bezierCurveTo(-34, y0 - 26 - s, -56, y0 - 14 - s, -92, y0 - 34 - s * 1.7); h.bezierCurveTo(-84, y0 + 8 - s, -52, y0 + 28 - s * .4, -6, y0 + 10); h.closePath(); }, F, h => { h.moveTo(-100, y0 + 4 - s); h.quadraticCurveTo(-50, y0 + 10 - s, 0, y0 + 4); h.lineTo(0, y0 + 50); h.lineTo(-100, y0 + 50); });
    P.shape(h => { h.moveTo(-92, y0 - 34 - s * 1.7); h.quadraticCurveTo(-78, y0 - 24 - s * 1.5, -66, y0 - 21 - s * 1.2); h.lineTo(-68, y0 - 6 - s); h.lineTo(-60, y0 + 5 - s); h.quadraticCurveTo(-82, y0 - 2 - s, -92, y0 - 34 - s * 1.7); }, FL); });
  body(P, p, 0, () => {
    const claw = (x, y, r, c) => P.at(x, y, r, () => { for (const a of [-.5, 0, .5]) P.at(0, 0, a, () => P.shape(h => { h.moveTo(-5, 8); h.lineTo(0, 30); h.lineTo(6, 8); h.closePath(); }, '#fff', null, st.w * .7)); P.el(0, 3, 13, 12, c); });
    { const [x, y] = hand(-14, -106, p.armB * -.6 - .35 + (p.armB - .42) * 1.3, 46); P.limb(-16, -106, x, y, 10, 15, FD, 13); claw(x, y, -p.armB * .5, FD); }
    P.shape(h => { h.moveTo(-34, -116); h.quadraticCurveTo(0, -136, 40, -116); h.quadraticCurveTo(38, -80, 17, -52); h.quadraticCurveTo(0, -44, -17, -52); h.quadraticCurveTo(-34, -82, -34, -116); }, F, h => { h.moveTo(-50, -130); h.lineTo(-14, -126); h.quadraticCurveTo(-18, -80, 2, -40); h.lineTo(-50, -40); });
    P.shape(h => { h.moveTo(4, -112); h.lineTo(14, -100); h.lineTo(34, -108); h.quadraticCurveTo(30, -76, 14, -57); h.quadraticCurveTo(2, -76, 4, -112); }, FL, null, 0);
    // foulard rosso
    const w = p.lag * 10; P.shape(h => { h.moveTo(-26, -118); h.quadraticCurveTo(-46, -122 - w, -72, -112 - w * 1.6); h.lineTo(-60, -100 - w * 1.2); h.lineTo(-66, -90 - w); h.quadraticCurveTo(-42, -100 - w * .5, -24, -106); h.closePath(); }, R);
    P.at(20, -128 + p.hy, p.head - p.lean * .5, () => {
      const ear = (x, y, r, k, c) => P.at(x, y, r - p.lag * .16, () => { P.shape(h => { h.moveTo(-15, 6); h.quadraticCurveTo(-18, -30, -2, -56); h.quadraticCurveTo(18, -28, 17, 6); h.closePath(); }, c); P.shape(h => { h.moveTo(-6, 2); h.quadraticCurveTo(-8, -20, -1, -36); h.quadraticCurveTo(9, -18, 9, 2); h.closePath(); }, '#f79ab0', null, 0); }, k);
      ear(12, -46, .3, .92, FD);
      // mandibola
      P.at(-2, 6, p.open * .52, () => { P.shape(h => { h.moveTo(-14, -6); h.lineTo(70, -10); h.quadraticCurveTo(66, 18, 28, 20); h.quadraticCurveTo(-4, 22, -14, -6); }, FL); P.shape(h => { h.moveTo(0, -4); h.lineTo(62, -8); h.quadraticCurveTo(54, 9, 26, 10); h.quadraticCurveTo(6, 9, 0, -4); }, '#8c1238', h => h.ellipse(34, 12, 20, 9, 0, 0, TAU), 0); g.fillStyle = '#ff6f8f'; g.beginPath(); g.ellipse(34, 5, 19, 6, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 4; i++) { const x = 16 + i * 13; g.moveTo(x, -6); g.lineTo(x + 5, -17); g.lineTo(x + 10, -7); } g.fill(); });
      P.shape(h => { h.moveTo(-40, 4); h.lineTo(-52, -4); h.lineTo(-42, -12); h.lineTo(-53, -24); h.lineTo(-38, -28); h.bezierCurveTo(-34, -56, -6, -62, 14, -54); h.quadraticCurveTo(34, -46, 46, -34); h.quadraticCurveTo(76, -34, 92, -20); h.quadraticCurveTo(100, -4, 84, 0); h.quadraticCurveTo(50, 8, 14, 8); h.quadraticCurveTo(-18, 20, -40, 4); }, F, h => { h.moveTo(-70, -40); h.lineTo(-30, -36); h.quadraticCurveTo(-28, -6, 10, -2); h.lineTo(100, -5); h.lineTo(90, 30); h.lineTo(-70, 30); });
      P.shape(h => { h.moveTo(30, -10); h.quadraticCurveTo(60, -22, 86, -14); h.quadraticCurveTo(96, -3, 84, -1); h.quadraticCurveTo(56, 6, 24, 6); h.quadraticCurveTo(16, -2, 30, -10); }, FL, null, 0);
      g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 5; i++) { const x = 24 + i * 12.5, y = 6.5 - i * 1.3; g.moveTo(x, y - 2); g.lineTo(x + 6, y + 12); g.lineTo(x + 11, y - 3); } g.fill(); P.line([20, 7, 50, 8, 86, -1], st.c(F), st.w * .8);
      P.el(90, -21, 10.5, 8.5, INK, 0); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(88, -24, 3.6, 2.2, -.3, 0, TAU); g.fill();
      ear(-20, -44, -.32, 1.06, F);
      eye(P, 36, -36, 9.5, 13, p, { bg: '#ffe34d', skin: F, lid: .3 }); eye(P, 12, -34, 13, 16, p, { bg: '#ffe34d', skin: F, lid: .3 });
      if (p.hurt < .3) P.line([-8, -54 - p.brow * 2, 14, -50 + p.brow * 4, 25, -40 + p.brow * 5], INK, 7);
    });
    { const a = p.arm, [x, y] = hand(16, -106, a, 52 * p.reach); P.limb(14, -106, x, y, -12, 18, F, 15); claw(x, y, -a, F); }
  });
  leg(f[1], 9, F);
  if (p.smear > .02) smear(P, p, 52, -100, 96, '#ffffff', 3);
}
function smear(P, p, x, y, R, col, n) { const g = P.g; g.save(); g.translate(p.x, p.y); g.globalAlpha = Math.min(1, p.smear * 1.3); g.fillStyle = col; for (let i = 0; i < n; i++) { const r = R + 6 - i * (n > 1 ? 17 : 0), w = n > 1 ? 9 : 34; g.beginPath(); g.arc(x + 8, y + 14, r, -1.15, .72 + i * .05); g.arc(x + 2 - w * .3, y + 14, r - w * .2, .72 + i * .05, -1.15, true); g.fill(); } g.restore(); }

// ================= ORCO =================
function orco(g, p, t, st) {
  const P = Pen(g, st), S = '#7cb342', SD = '#5b8f33', SL = '#c5e17a', B = '#8a4b2a', f = feet(p, 32, 27, 17), hy = -44 * p.sy + p.y;
  const leg = (q, x, c) => { const ox = q[0] + p.x * .15, oy = q[1] + (p.legs == null ? p.y : p.y * .3); P.limb(p.x * .7 + x, hy, ox, oy - 10, -5, 31, c, 27); P.at(ox, oy, q[2] * .7, () => { P.shape(h => { h.moveTo(-20, 0); h.quadraticCurveTo(-22, -20, 4, -20); h.quadraticCurveTo(31, -17, 32, 0); h.closePath(); }, c); for (const i of [10, 20, 29]) P.shape(h => h.ellipse(i, -4, 5, 5, 0, 0, TAU), '#fff3d0', null, st.w * .55); }); };
  const fist = (x, y, r, c) => P.at(x, y, r, () => { P.shape(h => { h.moveTo(-18, -8); h.quadraticCurveTo(-24, 18, -4, 23); h.quadraticCurveTo(20, 26, 21, 4); h.quadraticCurveTo(18, -16, -18, -8); }, c); P.line([-6, 9, -5, 20], st.c(c), st.w * .6); P.line([6, 10, 7, 21], st.c(c), st.w * .6); });
  leg(f[0], -28, SD);
  body(P, p, 0, () => {
    { const a = -p.armB * .5 - .45 + (p.armB - .42) * .9, [x, y] = hand(-52, -132, a, 74); P.limb(-50, -132, x, y, 16, 26, SD, 35); fist(x, y, -a * .4, SD); }
    P.shape(h => { h.moveTo(-64, -64); h.bezierCurveTo(-84, -150, -54, -204, 4, -204); h.bezierCurveTo(66, -204, 84, -150, 68, -64); h.quadraticCurveTo(50, -32, 0, -32); h.quadraticCurveTo(-52, -32, -64, -64); }, S, h => { h.moveTo(-100, -210); h.lineTo(-34, -210); h.bezierCurveTo(-56, -140, -44, -60, 10, -30); h.lineTo(-100, -20); });
    P.shape(h => { h.moveTo(-10, -88); h.quadraticCurveTo(28, -104, 64, -88); h.quadraticCurveTo(66, -56, 40, -46); h.quadraticCurveTo(-4, -46, -10, -88); }, SL, null, 0); P.line([26, -66, 29, -62, 32, -66], st.c(S), st.w * .7);
    // gonnellino e cintura
    const w = p.lag * 6; P.shape(h => { h.moveTo(-64, -62); h.quadraticCurveTo(0, -46, 68, -62); h.lineTo(63 - w * .3, -24); h.lineTo(46 - w, -34); h.lineTo(30 - w, -17); h.lineTo(10 - w, -32); h.lineTo(-10 - w, -17); h.lineTo(-30 - w, -32); h.lineTo(-52 - w, -20); h.closePath(); }, B, h => { h.moveTo(-90, -70); h.lineTo(-24, -60); h.lineTo(-22, 0); h.lineTo(-90, 0); });
    P.shape(h => { h.moveTo(-66, -70); h.quadraticCurveTo(0, -54, 70, -70); h.lineTo(68, -56); h.quadraticCurveTo(0, -40, -64, -56); h.closePath(); }, '#4a2a3a', null, st.w * .8); P.shape(h => h.roundRect(16, -65, 23, 19, 5), '#ffcf4a', null, st.w * .7);
    // testa nel corpo
    P.at(18, -146 + p.hy * .6, p.head * .5, () => {
      P.shape(h => { h.moveTo(-52, -20); h.quadraticCurveTo(-84, -40, -92, -28 - p.lag * 4); h.quadraticCurveTo(-82, -4, -52, 2); h.closePath(); }, S); P.shape(h => h.ellipse(-80, -13 - p.lag * 2, 7, 7, 0, 0, TAU), 'rgba(0,0,0,0)', null, 0); g.strokeStyle = '#ffcf4a'; g.lineWidth = 4; g.beginPath(); g.arc(-79, -12 - p.lag * 2, 7, .4, 5.2); g.stroke();
      P.at(4, 8, p.open * .16, () => { const d = p.open * 20;   // mascellone
        P.shape(h => { h.moveTo(-36, -2); h.lineTo(58, -2); h.lineTo(54, 14 + d); h.lineTo(-28, 14 + d); }, '#7a1236', null, st.w * .8); g.fillStyle = '#ff6f8f'; g.beginPath(); g.ellipse(18, 14 + d, 24, 9, 0, 0, TAU); g.fill();
        P.shape(h => { h.moveTo(-42, 0 + d * .6); h.quadraticCurveTo(-28, 12 + d, 14, 10 + d); h.quadraticCurveTo(50, 10 + d, 63, -4 + d * .7); h.quadraticCurveTo(76, 30 + d, 46, 40 + d); h.quadraticCurveTo(8, 48 + d, -30, 36 + d); h.quadraticCurveTo(-50, 24 + d, -42, 0 + d * .6); }, SL, h => { h.moveTo(-60, 26 + d); h.quadraticCurveTo(10, 40 + d, 80, 20 + d); h.lineTo(80, 60 + d); h.lineTo(-60, 60 + d); });
        for (const [x, y, k] of [[-18, 9 + d, 1], [42, 8 + d, 1.12]]) P.shape(h => { h.moveTo(x - 9 * k, y + 3); h.quadraticCurveTo(x - 7 * k, y - 20 * k, x + 3 * k, y - 29 * k); h.quadraticCurveTo(x + 11 * k, y - 12 * k, x + 9 * k, y + 3); h.closePath(); }, '#fffbe8', null, st.w * .8); });
      P.shape(h => { h.moveTo(14, -18); h.quadraticCurveTo(44, -24, 50, -8); h.quadraticCurveTo(50, 6, 32, 5); h.quadraticCurveTo(10, 5, 14, -18); }, S, h => h.ellipse(26, 6, 24, 7, 0, 0, TAU)); g.fillStyle = INK; g.beginPath(); g.ellipse(26, -1, 3.5, 2.4, 0, 0, TAU); g.ellipse(39, -1, 3.5, 2.4, 0, 0, TAU); g.fill();
      eye(P, 42, -27, 11, 12, p, { bg: '#fff', skin: S, lid: .5 }); eye(P, 12, -27, 14, 14, p, { bg: '#fff', skin: S, lid: .5 });
      if (p.hurt < .3) { const b = 2 + p.brow * 6; P.shape(h => { h.moveTo(-10, -47 - b * .5); h.lineTo(24, -42 + b * .7); h.lineTo(29, -42 + b * .7); h.lineTo(58, -47 - b * .5); h.lineTo(57, -39 - b * .5); h.quadraticCurveTo(28, -29 + b * .8, -8, -38 - b * .4); h.closePath(); }, '#3b2430', null, st.w * .55); }
      // ciuffo
      P.at(-10, -56, p.lag * .14, () => { P.shape(h => { h.moveTo(-9, 4); h.quadraticCurveTo(-34, -20, -30, -44); h.quadraticCurveTo(-12, -30, 0, -40); h.quadraticCurveTo(2, -26, 20, -28); h.quadraticCurveTo(12, -10, 10, 4); h.closePath(); }, '#3b2430'); P.shape(h => h.roundRect(-13, -5, 27, 10, 4), '#f0304a', null, st.w * .7); });
    });
    { const a = p.arm * .92 + .12, L = 70 * lerp(1, p.reach, .7), [x, y] = hand(62, -104, a, L);   // braccio con la clava
      P.at(x, y, -a + 2.2 + (p.at != null ? K(p.at, [[0, 0], [.17, -.5], [.25, -.55, 'i'], [.62, 0]]) : 0), () => { P.shape(h => { h.moveTo(-8, 20); h.lineTo(-9, -24); h.quadraticCurveTo(-25, -62, -21, -96); h.quadraticCurveTo(0, -116, 21, -96); h.quadraticCurveTo(25, -62, 9, -24); h.lineTo(8, 20); h.closePath(); }, '#b8713a', h => { h.rect(-40, -130, 34, 160); }); P.line([4, -56, 8, -66, 4, -76], '#7a4220', 4); for (const [a, b, r] of [[-23, -72, -1.5], [23, -84, 1.5], [22, -58, 1.6], [0, -106, 0]]) P.at(a, b, r, () => P.shape(h => { h.moveTo(-7, 2); h.lineTo(0, -16); h.lineTo(7, 2); h.closePath(); }, '#eef2f7', null, st.w * .7)); });
      P.limb(60, -106, x, y, -12, 29, S, 39); fist(x, y, -a, S); }
  });
  leg(f[1], 27, S);
  if (p.smear > .02) smear(P, p, 40, -110, 150, '#fff2b8', 1);
}

// ================= STREGA =================
function strega(g, p, t, st) {
  const P = Pen(g, st), S = '#b5e05a', V = '#7a35c9', VD = '#4e1f8f', H = '#ff7a2e', f = feet(p, 13, 23, 20), hy = -40 * p.sy + p.y;
  const leg = (q, x) => { const ox = q[0] + p.x * .15, oy = q[1] + (p.legs == null ? p.y : p.y * .3); const [cx, cy] = P.limb(p.x * .7 + x, hy, ox, oy - 14, -7, 11, '#fff0dc', 10); for (let i = 1; i < 5; i++) { const k = i / 5, m = 1 - k, X = m * m * (p.x * .7 + x) + 2 * m * k * cx + k * k * ox, Y = m * m * hy + 2 * m * k * cy + k * k * (oy - 14); g.strokeStyle = H; g.lineWidth = 4; g.beginPath(); g.moveTo(X - 4.5, Y); g.lineTo(X + 4.5, Y + .5); g.stroke(); }
    P.at(ox, oy, q[2], () => { P.shape(h => { h.moveTo(-9, 0); h.lineTo(-10, -20); h.lineTo(8, -20); h.quadraticCurveTo(10, -10, 26, -10); h.quadraticCurveTo(36, -14, 33, -21); h.quadraticCurveTo(43, -4, 28, 0); h.closePath(); }, VD); P.shape(h => h.roundRect(-12, -24, 23, 8, 3), '#ffcf4a', null, st.w * .7); }); };
  leg(f[0], -8); leg(f[1], 12);
  body(P, p, 0, () => {
    const w = p.lag * 9;
    // capelli dietro
    P.at(4, -122 + p.hy, p.head, () => P.shape(h => { h.moveTo(-6, -44); h.bezierCurveTo(-40, -44, -44, -6, -58 - w * .8, 26 - w); h.lineTo(-42 - w * .5, 22 - w * .6); h.lineTo(-44 - w * .4, 46 - w); h.lineTo(-28 - w * .3, 30 - w * .5); h.lineTo(-22, 48 - w * .5); h.quadraticCurveTo(-6, 20, 4, -10); h.closePath(); }, H, h => { h.moveTo(-70, 40); h.quadraticCurveTo(-30, 0, 0, -20); h.lineTo(6, 60); h.lineTo(-70, 70); }));
    { const a = -p.armB * .6 - .2 + (p.armB - .42) * 1.1, [x, y] = hand(-8, -100, a, 42); P.limb(-8, -100, x, y, 8, 11, VD, 22); P.at(x, y, -a, () => P.el(0, 6, 8, 8, S)); }
    P.shape(h => { h.moveTo(-12, -112); h.quadraticCurveTo(8, -122, 24, -111); h.quadraticCurveTo(28, -72, 52 - w * .3, -28); h.lineTo(40 - w * .6, -35); h.lineTo(28 - w * .7, -21); h.lineTo(12 - w * .7, -33); h.lineTo(-4 - w * .7, -20); h.lineTo(-20 - w * .8, -33); h.lineTo(-44 - w, -24); h.quadraticCurveTo(-24, -70, -12, -112); }, V, h => { h.moveTo(-60, -10); h.lineTo(-20, -120); h.lineTo(2, -116); h.quadraticCurveTo(-8, -66, -2 - w * .7, -10); });
    P.shape(h => { h.moveTo(-21, -78); h.quadraticCurveTo(8, -68, 31, -80); h.lineTo(34, -69); h.quadraticCurveTo(8, -56, -25, -66); h.closePath(); }, '#ffcf4a', null, st.w * .8);
    P.at(8, -120 + p.hy, p.head - p.lean * .4, () => {
      const o = p.open;
      P.shape(h => { h.moveTo(-28, -10); h.bezierCurveTo(-36, -46, -6, -62, 20, -54); h.quadraticCurveTo(36, -44, 34, -22); h.quadraticCurveTo(30, -12, 34, -6); h.lineTo(36, 0 + o * 12); h.quadraticCurveTo(58, -4 + o * 12, 60, 8 + o * 12); h.quadraticCurveTo(48, 26 + o * 13, 18, 20 + o * 11); h.quadraticCurveTo(-20, 16, -28, -10); }, S, h => { h.moveTo(-50, -60); h.lineTo(-14, -50); h.bezierCurveTo(-20, -8, 0, 10, 62, 8 + o * 13); h.lineTo(60, 50); h.lineTo(-50, 40); });
      if (o > .2) { P.shape(h => { h.moveTo(4, -7); h.quadraticCurveTo(20, -3, 35, -7); h.quadraticCurveTo(38, 4 + o * 11, 22, 8 + o * 10); h.quadraticCurveTo(6, 6 + o * 7, 4, -7); }, '#7a1236', null, st.w * .7); g.fillStyle = '#fff'; g.fillRect(22, -5, 6, 6); g.fillStyle = '#ff6f8f'; g.beginPath(); g.ellipse(21, 5 + o * 8, 9, 4, 0, 0, TAU); g.fill(); }
      else { P.line([2, -3, 18, 9, 36, -3], st.c(S), st.w * .85); P.line([-1, -6, 2, -3, 3, 0], st.c(S), st.w * .7); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(20, 2); g.lineTo(26, 1); g.lineTo(24, 9); g.closePath(); g.fill(); }
      eye(P, 34, -38, 9, 12, p, { bg: '#fff', skin: '#9a5be0', lid: .45 }); eye(P, 8, -36, 14, 16, p, { bg: '#fff', skin: '#9a5be0', lid: .45 });
      P.shape(h => { h.moveTo(20, -30); h.quadraticCurveTo(46, -40, 62, -24); h.quadraticCurveTo(74, -12, 66, 2 + p.lag * 2); h.quadraticCurveTo(56, -10, 42, -11); h.quadraticCurveTo(24, -10, 20, -30); }, mix(S, '#ffffff', .12), h => { h.moveTo(18, -18); h.quadraticCurveTo(48, -20, 66, 4); h.lineTo(40, 4); h.lineTo(16, -6); }); P.el(52, -31, 4.5, 4, '#7fa83a', st.w * .55); P.line([31, -15, 34, -19, 38, -16], st.c(S), st.w * .55);
      // cappello
      P.at(0, -50, -.1 + p.lag * .035, () => { const q = p.lag * 12;
        P.shape(h => { h.moveTo(-30, 0); h.bezierCurveTo(-22, -34, -14, -52, -20 - q * .3, -68 - q * .1); h.quadraticCurveTo(-38 - q * .8, -76, -58 - q, -62 + q * .5); h.quadraticCurveTo(-40 - q * .8, -104, -2 - q * .4, -96); h.bezierCurveTo(16, -84, 22, -40, 40, 0); h.closePath(); }, V, h => { h.moveTo(-70, 0); h.lineTo(-60 - q, -90); h.quadraticCurveTo(-6, -90, -8, -60); h.quadraticCurveTo(-10, -30, -2, 4); });
        P.shape(h => { h.moveTo(-31, -4); h.lineTo(-26, -22); h.quadraticCurveTo(8, -12, 33, -20); h.lineTo(39, -4); h.closePath(); }, H, null, st.w * .85); P.shape(h => h.roundRect(4, -20, 20, 17, 4), '#ffcf4a', null, st.w * .75);
        P.shape(h => { h.moveTo(-62, 4 - q * .2); h.quadraticCurveTo(-20, -14, 14, -9); h.quadraticCurveTo(50, -10, 68, -4 + q * .3); h.quadraticCurveTo(50, 14, 8, 12); h.quadraticCurveTo(-34, 14, -62, 4 - q * .2); }, VD); });
    });
    { const a = p.arm, L = 48 * p.reach, [x, y] = hand(18, -100, a, L); const has = p.at == null || p.at < .235 || p.at > .5, gk = p.at != null && p.at > .5 ? clamp((p.at - .5) / .1, 0, 1) : 1;
      if (has) P.at(x, y, -a * .55 + .15, () => bottle(P, t, st), gk);
      P.limb(18, -100, x, y, -9, 12, V, 25); P.at(x, y, -a, () => { P.el(0, 7, 8.5, 9, S); }); }
  });
}
function bottle(P, t, st) { const g = P.g; P.shape(h => { h.moveTo(-5, 4); h.lineTo(-5, 14); h.bezierCurveTo(-26, 24, -22, 52, 0, 52); h.bezierCurveTo(22, 52, 26, 24, 5, 14); h.lineTo(5, 4); h.closePath(); }, '#d8f6ff', null, st.w * .85); g.save(); g.beginPath(); g.ellipse(0, 34, 15, 14, 0, 0, TAU); g.clip(); g.fillStyle = '#5ff06a'; g.fillRect(-20, 30 + sin(t * 7) * 1.5, 40, 30); g.fillStyle = '#d6ffce'; for (let i = 0; i < 3; i++) { const k = (t * 1.1 + i / 3) % 1; g.beginPath(); g.arc(-6 + i * 6, 47 - k * 17, 2.4 * (1 - k * .5), 0, TAU); g.fill(); } g.restore(); P.shape(h => h.roundRect(-7, 0, 14, 7, 2), '#b8713a', null, st.w * .6); }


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
  const P = Pen(g, st), S = '#2fc4a2', SD = '#1d9484', SL = '#a8f0d2', V = '#a3512c', f = feet(p, 14, 24, 20), hy = -34 * p.sy + p.y;
  const leg = (q, x, c) => { P.limb(p.x * .7 + x, hy, oxOf(q, p), oyOf(q, p) - 8, -8, 12, c, 10); P.at(oxOf(q, p), oyOf(q, p), q[2], () => P.shape(h => { h.moveTo(-10, 0); h.quadraticCurveTo(-12, -13, 4, -13); h.quadraticCurveTo(16, -13, 34, -5); h.quadraticCurveTo(36, 0, 30, 0); h.closePath(); }, c)); };
  leg(f[0], -8, SD);
  body(P, p, 0, () => {
    { const a = -p.armB * .7 - .3 + (p.armB - .42) * 1.2, [x, y] = hand(-14, -74, a, 38); P.limb(-14, -74, x, y, 9, 10, SD, 9); ball(P, x, y + 3, 8.5, SD); }
    P.shape(h => { h.moveTo(-19, -84); h.quadraticCurveTo(2, -92, 22, -84); h.quadraticCurveTo(34, -52, 24, -32); h.quadraticCurveTo(0, -22, -22, -32); h.quadraticCurveTo(-30, -56, -19, -84); }, S); P.shape(h => h.ellipse(12, -50, 15, 18, 0, 0, TAU), SL, null, 0);
    P.shape(h => { h.moveTo(-20, -86); h.lineTo(2, -88); h.quadraticCurveTo(-6, -58, 2, -28); h.lineTo(-25, -26); h.quadraticCurveTo(-32, -56, -20, -86); }, V, h => { h.rect(-50, -100, 30, 90); }); P.shape(h => { h.moveTo(18, -87); h.lineTo(27, -80); h.quadraticCurveTo(36, -54, 28, -32); h.lineTo(20, -30); h.quadraticCurveTo(26, -58, 18, -87); }, V, null);
    P.at(8, -92 + p.hy, p.head - p.lean * .4, () => { const o = p.open;
      const ear = (x, y, k, r, c) => P.at(x, y, r + p.lag * .16, () => { P.shape(h => { h.moveTo(8, -14); h.quadraticCurveTo(-34, -34, -72, -20); h.lineTo(-58, -12); h.lineTo(-62, -2); h.quadraticCurveTo(-28, 16, 8, 14); h.closePath(); }, c); P.shape(h => { h.moveTo(2, -7); h.quadraticCurveTo(-28, -22, -54, -16); h.quadraticCurveTo(-26, 6, 2, 7); h.closePath(); }, '#f79ab0', null, 0); }, k, Math.abs(k));
      ear(36, -26, -.72, .25, SD);
      P.shape(h => { h.moveTo(-34, -20); h.bezierCurveTo(-36, -62, 8, -72, 38, -54); h.bezierCurveTo(58, -40, 56, -8 + o * 5, 40, 6 + o * 15); h.quadraticCurveTo(14, 20 + o * 15, -14, 10 + o * 8); h.quadraticCurveTo(-32, 2, -34, -20); }, S, h => { h.moveTo(-60, -70); h.lineTo(-20, -70); h.quadraticCurveTo(-30, -10, 44, 4 + o * 14); h.lineTo(40, 40); h.lineTo(-60, 40); });
      ear(-26, -26, 1, -.06, S);
      P.shape(h => { h.moveTo(-14, -14); h.quadraticCurveTo(20, 2, 48, -18); h.quadraticCurveTo(52, 4 + o * 14, 26, 8 + o * 16); h.quadraticCurveTo(-4, 9 + o * 12, -14, -14); }, '#7a1236'); g.fillStyle = '#ff6f8f'; g.beginPath(); g.ellipse(22, 7 + o * 12, 14, 5 + o * 3, 0, 0, TAU); g.save(); g.clip(); g.fill(); g.restore();
      g.fillStyle = '#fffbe8'; g.beginPath(); for (let i = 0; i < 5; i++) { const x = -5 + i * 10.5, y = -9 + [0, 3, 3.5, 1.5, -4][i]; g.moveTo(x, y); g.lineTo(x + 5, y + 10); g.lineTo(x + 9.5, y - 1); } g.fill(); P.line([-14, -14, -14, -14, 5, -5, 22, -4, 36, -9, 48, -18], st.c(S), st.w * .8);
      P.shape(h => { h.moveTo(26, -34); h.quadraticCurveTo(58, -40, 70, -22); h.quadraticCurveTo(56, -16, 32, -18); h.quadraticCurveTo(20, -24, 26, -34); }, mix(S, '#ffffff', .16));
      eye(P, 34, -44, 9.5, 11, p, { bg: '#ffef6b', skin: S, lid: .18, pr: 4 }); eye(P, 6, -40, 17, 19, p, { bg: '#ffef6b', skin: S, lid: .16, pr: 6 }); if (p.hurt < .3) P.line([-14, -64 - p.brow * 2, 10, -64 + p.brow * 4, 23, -53 + p.brow * 5], INK, 5.5);
      P.at(-4, -62, p.lag * .2, () => { for (const a of [-.5, 0, .45]) P.at(0, 0, a, () => P.shape(h => { h.moveTo(-4, 4); h.quadraticCurveTo(-6, -14, 2, -24); h.quadraticCurveTo(7, -10, 5, 4); h.closePath(); }, '#2b1a38', null, st.w * .6)); });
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

const DRAW = { lupo, orco, strega, uncino, goblin, babajaga, tremotino }, HGT = { lupo: 200, orco: 212, strega: 222, uncino: 216, goblin: 160, babajaga: 206, tremotino: 184 }, HEAVY = { orco: 1 };
G.TOON = { DUR, HGT, INK, bottle, bomb, pot, spindle, Pen, STY, draw(k, g, anim, t, sty) { const p = pose(anim, t, HEAVY[k]), st = STY[sty || 'nero']; DRAW[k](g, p, t, st); return p; } };
})(typeof window !== 'undefined' ? window : globalThis);
