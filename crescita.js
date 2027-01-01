/* Dragon Arena — crescita dei cattivi: livelli, frammenti, uova, negozio e premi. Stesso schema di Dragon War, adattato. Solo regole e numeri: niente schermo. */
(() => {
'use strict';
const A = typeof module !== 'undefined' && module.exports ? require('./sim.js') : window.ARENA, HE = A.HEROES, IDS = A.HERO_IDS;
const MAX = 10, INIZIO = ['lupo', 'orco', 'uncino'], RO = ['comune', 'raro', 'epico', 'leggendario'], rar = k => RO.indexOf(HE[k].rar);
const SBLOCCO = [10, 20, 40, 80];                                   // frammenti per trovare un cattivo, per rarità
const costo = lv => Math.round(150 * Math.pow(1.5, lv - 1) / 10) * 10;                                  // 150, 230, 340, 510… come in Dragon War
const serve = (k, lv) => lv < 5 ? 0 : Math.ceil((lv - 3) * [1, 1, 1.5, 2][rar(k)]);                      // dal livello 5 servono anche i frammenti
// uova: quanto è probabile ogni rarità e cosa c'è dentro
const UOVA = { base: { nome: 'Uovo di Drago', min: 0, prob: [55, 27, 14, 4], txt: 'Qualsiasi rarità' }, grande: { nome: 'Uovo Grande', min: 1, prob: [0, 55, 33, 12], txt: 'Almeno raro' }, legg: { nome: 'Uovo Leggendario', min: 2, prob: [0, 0, 70, 30], txt: 'Almeno epico' } };
const DENTRO = [{ oro: [40, 75], fr: 3, ru: 0, nuovo: 0 }, { oro: [75, 150], fr: 6, ru: 1, nuovo: 0 }, { oro: [150, 210], fr: 10, ru: 3, nuovo: .15 }, { oro: [350, 500], fr: 18, ru: 8, nuovo: .5 }];
const PREZZO = { base: { oro: 250 }, grande: { ru: 30 }, legg: { ru: 100 } }, GARANTITO = 10, TRAGUARDO = 25, RU_TRAGUARDO = 10;
const PREMIO = { vinta: { oro: 60, fr: 3 }, pari: { oro: 40, fr: 2 }, persa: { oro: 25, fr: 1 } };
const PESO = [40, 30, 20, 10];                                      // da chi arrivano i frammenti a caso

// il salvataggio: chi giocava già tiene tutti e 18 i cattivi; chi comincia ne ha 3
function prepara(s) {
  const vecchio = (s.games | 0) > 0 || (s.trophies | 0) > 0;
  if (!Array.isArray(s.miei)) s.miei = vecchio ? IDS.slice() : INIZIO.slice();
  s.miei = [...new Set(s.miei.filter(k => HE[k]))]; if (!s.miei.length) s.miei = INIZIO.slice();
  const num = (v, mx = 1e9) => Number.isFinite(v) && v > 0 ? Math.min(mx, Math.floor(v)) : 0;
  const liv = {}, fr = {}; for (const k of IDS) { const l = num((s.liv || {})[k], MAX); if (l > 1) liv[k] = l; const f = num((s.fr || {})[k]); if (f) fr[k] = f; } s.liv = liv; s.fr = fr;
  s.oro = num(s.oro); s.ru = num(s.ru); s.senza = num(s.senza, GARANTITO - 1); s.rec = Math.max(num(s.rec), s.trophies | 0); s.trag = num(s.trag);
  if (typeof s.uovoG !== 'string') s.uovoG = ''; if (!s.bott || typeof s.bott !== 'object' || !Array.isArray(s.bott.p)) s.bott = { g: '', p: [] };
  if (!s.miei.includes(s.pick)) s.pick = s.miei[0];
  return s;
}
const mio = (s, k) => s.miei.includes(k), liv = (s, k) => s.liv[k] || 1, fram = (s, k) => s.fr[k] || 0;
function stato(s, k) {                                               // cosa si può fare con questo cattivo
  if (!mio(s, k)) { const b = SBLOCCO[rar(k)]; return { mio: false, ha: fram(s, k), serve: b }; }
  const l = liv(s, k), max = l >= MAX, c = max ? 0 : costo(l), f = max ? 0 : serve(k, l); return { mio: true, liv: l, max, costo: c, ha: fram(s, k), serve: f, okFr: fram(s, k) >= f, okOro: s.oro >= c, pronto: !max && fram(s, k) >= f && s.oro >= c };
}
function potenzia(s, k) { const t = stato(s, k); if (!t.mio || !t.pronto) return false; s.oro -= t.costo; if (t.serve) s.fr[k] -= t.serve; s.liv[k] = t.liv + 1; return true; }
const valori = (k, lv) => { const H = HE[k], m = 1 + A.RULES.perLevel * (lv - 1), P = H.sup; return { vita: Math.round(H.hp * m), danno: Math.round(H.atk.dmg * m), colpi: H.atk.n || 1, sup: Math.round((P.dmg || P.heal || P.dps || 0) * m), supS: !P.dmg && !P.heal && !!P.dps }; };
function trova(s, k) { if (mio(s, k)) return false; s.miei.push(k); return true; }
const pesca = (l, w, rnd) => { let t = l.reduce((a, k) => a + w(k), 0) * rnd(); for (const k of l) { t -= w(k); if (t <= 0) return k; } return l[l.length - 1]; };
function daiFr(s, k, n, out) { s.fr[k] = fram(s, k) + n; const e = out.fr.find(x => x.k === k); if (e) e.n += n; else out.fr.push({ k, n }); if (!mio(s, k) && s.fr[k] >= SBLOCCO[rar(k)]) { s.fr[k] -= SBLOCCO[rar(k)]; if (!s.fr[k]) delete s.fr[k]; trova(s, k); out.nuovi.push(k); } }
function frCaso(s, n, parti, out, rnd) { const q = IDS.filter(k => !mio(s, k) || liv(s, k) < MAX); if (!q.length) return; for (let i = 0; i < parti; i++) { const c = Math.floor(n / parti) + (i < n % parti ? 1 : 0); if (c) daiFr(s, pesca(q, k => PESO[rar(k)] / q.filter(z => rar(z) === rar(k)).length, rnd), c, out); } }
const vuoto = () => ({ oro: 0, ru: 0, fr: [], nuovi: [] });
function apri(s, tipo, rnd = Math.random) {                          // apre un uovo (già pagato) e mette tutto nel salvataggio
  const P = UOVA[tipo].prob; let t = rnd() * 100, r = 0; for (r = 0; r < 4; r++) { t -= P[r]; if (t < 0) break; } r = Math.min(3, r);
  const D = DENTRO[r], out = Object.assign(vuoto(), { rar: r }); out.oro = Math.round(D.oro[0] + rnd() * (D.oro[1] - D.oro[0])); out.ru = D.ru; s.oro += out.oro; s.ru += out.ru;
  const manca = IDS.filter(k => !mio(s, k)); let nuovo = false;
  if (manca.length) { const giusti = manca.filter(k => rar(k) <= Math.max(r, 1)), gar = s.senza >= GARANTITO - 1;
    if (gar || (giusti.length && rnd() < D.nuovo)) { const l = giusti.length ? giusti : manca.filter(k => rar(k) === Math.min(...manca.map(rar))); const k = pesca(l, k => PESO[rar(k)], rnd); trova(s, k); out.nuovi.push(k); nuovo = true; } }
  frCaso(s, D.fr, D.fr > 6 ? 3 : D.fr > 3 ? 2 : 1, out, rnd);
  s.senza = out.nuovi.length || !IDS.some(k => !mio(s, k)) ? 0 : Math.min(GARANTITO - 1, s.senza + 1); return out;
}
const giorno = (d = new Date()) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
function compra(s, tipo, rnd) { const p = PREZZO[tipo]; if (!p || (p.oro && s.oro < p.oro) || (p.ru && s.ru < p.ru)) return null; s.oro -= p.oro || 0; s.ru -= p.ru || 0; return apri(s, tipo, rnd); }
const gratis = (s, g = giorno()) => s.uovoG !== g;
function uovoGratis(s, rnd, g = giorno()) { if (!gratis(s, g)) return null; s.uovoG = g; return apri(s, 'base', rnd); }
// bottega dei frammenti: quattro offerte che cambiano a mezzanotte, una volta l'una
function bottega(s, g = giorno()) {
  if (s.bott.g !== g) s.bott = { g, p: [] }; let h = 7; for (const c of g) h = (h * 131 + c.charCodeAt(0)) % 2147483647; const rnd = () => (h = h * 48271 % 2147483647) / 2147483647; rnd();
  const q = IDS.slice(); const due = [0, 1, 2, 3].map(i => { const l = q.filter(k => i < 2 ? rar(k) <= 1 : rar(k) >= 2), k = l[Math.floor(rnd() * l.length)]; q.splice(q.indexOf(k), 1); return k; });
  return due.map((k, i) => Object.assign({ i, k, preso: s.bott.p.includes(i) }, i < 2 ? { n: 10, oro: 300 } : i === 2 ? { n: 10, oro: 600 } : { n: 25, ru: 30 }));
}
function compraFr(s, i, g = giorno()) { const o = bottega(s, g)[i]; if (!o || o.preso || (o.oro && s.oro < o.oro) || (o.ru && s.ru < o.ru)) return null; s.oro -= o.oro || 0; s.ru -= o.ru || 0; s.bott.p.push(i); const out = vuoto(); daiFr(s, o.k, o.n, out); return out; }
// fine partita: esito 1 vinta, 0 pari, -1 persa (i trofei sono già stati aggiornati)
function premi(s, esito, rnd = Math.random) {
  const P = esito > 0 ? PREMIO.vinta : esito < 0 ? PREMIO.persa : PREMIO.pari, out = vuoto(); out.oro = P.oro; s.oro += P.oro; frCaso(s, P.fr, 1, out, rnd);
  s.rec = Math.max(s.rec, s.trophies); const t = Math.floor(s.rec / TRAGUARDO); if (t > s.trag) { out.ru = (t - s.trag) * RU_TRAGUARDO; s.ru += out.ru; s.trag = t; } return out;
}
// i bot crescono coi trofei, ma mai più di un livello sopra il cattivo che usi: provarne uno nuovo non è una punizione
const livBot = (s, k) => Math.max(1, Math.min(MAX, 1 + Math.floor(s.trophies / 60), liv(s, k) + 1));
const API = { MAX, INIZIO, RO, rar, SBLOCCO, costo, serve, UOVA, DENTRO, PREZZO, GARANTITO, TRAGUARDO, RU_TRAGUARDO, PREMIO, prepara, mio, liv, fram, stato, potenzia, valori, apri, compra, gratis, uovoGratis, bottega, compraFr, premi, livBot, giorno };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else window.CRESCITA = API;
})();
