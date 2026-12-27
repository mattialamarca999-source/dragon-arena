/* PUPAZZI: la base comune per tutti i cattivi e per il campo. Ogni cattivo è un foglio di fotogrammi (pup-NOME.webp) più una riga in PUPD:
   an = { fer: fermo, cor: corsa, att: attacco, sup: Super, col: colpito } → [primo fotogramma, quanti]. Chi non ha ancora il foglio resta disegnato come prima. */
const PUP = (() => {
  const IM = {}, SC = new Map(), TN = new Map(), TINTA = { giorno: null, oro: '#ffc890', notte: '#4a649e' };
  const load = (k, src) => new Promise(ok => { const i = new Image(); i.onload = () => { IM[k] = i; ok(); }; i.onerror = () => ok(); i.src = src; });
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const ready = Promise.all([load('campo', 'pup-campo.webp'), load('erba', 'pup-erba.webp'), load('sabbia', 'pup-sabbia.webp'), ...Object.keys(PUPD.c).map(k => load('c:' + k, PUPD.c[k].src))]);
  // il foglio già rimpicciolito alla misura della partita (una volta sola): poi a ogni fotogramma si copia e basta
  function sheet(k, f, white) {
    const D = PUPD.c[k], w = Math.max(8, Math.round(D.w * f)), h = Math.round(w * D.h / D.w), key = k + w + (white ? 'W' : ''); let c = SC.get(key); if (c) return c;
    const n = D.cols, rows = Math.ceil(Object.values(D.an).reduce((a, [i, m]) => Math.max(a, i + m), 0) / n), src = IM['c:' + k]; c = mk(w * n, h * rows); const b = c.getContext('2d'); b.imageSmoothingQuality = 'high';
    b.drawImage(src, 0, 0, c.width, c.height); if (white) { b.globalCompositeOperation = 'source-in'; b.fillStyle = white; b.fillRect(0, 0, c.width, c.height); }
    c._w = w; c._h = h; SC.set(key, c); if (SC.size > 24) SC.delete(SC.keys().next().value); return c;
  }
  function frameOf(D, o) {                                 // che fotogramma serve adesso
    const an = D.an, at = (n, q) => an[n][0] + Math.max(0, Math.min(an[n][1] - 1, Math.floor(q * an[n][1]))), loop = (n, q) => an[n][0] + Math.floor((q - Math.floor(q)) * an[n][1]) % an[n][1], u = o.u;
    if (u) {
      if (u.air) return at('sup', .12 + .62 * Math.min(1, u.air.t / u.air.T));
      const ta = u.supT - (u.H.sup.time || 0); if (ta >= 0 && ta < .22) return at('sup', .74 + .26 * ta / .22);
      if (u.atkT < .34) return at('att', .2 + .8 * u.atkT / .34);
      if (u.hitT > .1) u._col = o.now; const c = o.now - (u._col == null ? -9 : u._col); if (c >= 0 && c < .2) return at('col', c / .2);
      if (u.moving) return loop('cor', u.ph * 2 / 6.2832);
    }
    return loop('fer', (o.t || 0) / 2.4);
  }
  function draw(c, k, x, y, hPx, o, flip, white, px) {     // piedi in x,y; px = quanti pixel veri vale un'unità del foglio c
    const D = PUPD.c[k]; if (!D || !IM['c:' + k]) return false; const f = hPx / D.alt, i = frameOf(D, o), cx = i % D.cols, cy = i / D.cols | 0;
    c.save(); c.translate(x, y); if (flip) c.scale(-1, 1);
    if (f * (px || 1) > .8) { c.imageSmoothingQuality = 'high'; if (!white) c.drawImage(IM['c:' + k], cx * D.w, cy * D.h, D.w, D.h, -D.ax * f, -D.ay * f, D.w * f, D.h * f); }
    else { const s = sheet(k, f * (px || 1), white); c.drawImage(s, cx * s._w, cy * s._h, s._w, s._h, -D.ax * f, -D.ay * f, D.w * f, D.h * f); }
    c.restore(); return true;
  }
  // i pezzi del campo, con la luce del momento già dentro
  function pezzo(p, tema, extra) {
    const key = p + tema + (extra || ''); let c = TN.get(key); if (c) return c; const z = PUPD.pz[p], im = IM[z ? 'campo' : p]; if (!im) return null; const [sx, sy, w, h] = z || [0, 0, im.width, im.height];
    c = mk(w, h); const b = c.getContext('2d'); b.drawImage(im, sx, sy, w, h, 0, 0, w, h);
    for (const t of [TINTA[tema], extra]) if (t) { b.globalCompositeOperation = 'multiply'; b.fillStyle = t; b.fillRect(0, 0, w, h); b.globalCompositeOperation = 'destination-in'; b.drawImage(im, sx, sy, w, h, 0, 0, w, h); b.globalCompositeOperation = 'source-over'; }
    TN.set(key, c); return c;
  }
  const trama = (b, p, tema, u) => { const c = pezzo(p, tema), q = b.createPattern(c, 'repeat'); q.setTransform(new DOMMatrix().scale(u / c.width)); return q; };
  return { ready, draw, pezzo, trama, has: k => !!(PUPD.c[k] && IM['c:' + k]), campo: () => !!(IM.campo && IM.erba && IM.sabbia), prep: (k, hPx, px) => { if (IM['c:' + k]) { const f = hPx / PUPD.c[k].alt * px; if (f <= .8) { sheet(k, f); sheet(k, f, '#fff'); } } } };
})();
