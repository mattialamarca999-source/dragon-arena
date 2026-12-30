// Dragon Arena: service worker del sito /dragon-arena/ (repository tutto suo, separato da Dragon War).
// Con internet scarica sempre l'ultima versione; senza, usa quella salvata. Il nome cambia a ogni versione (lo scrive build.py).
const CACHE = 'dragon-arena-c994a03adc';
const FILES = ['./', './manifest.webmanifest?v=2', './icon-192.png?v=2', './icon-512.png?v=2', './fonts/lilita-one.woff', './fonts/nunito.woff', './ng.js?v=678d23ccee', './sim.js?v=188eb05f55', './pup-dati.js?v=d127c21ad7', './pup.js?v=088183f4cf', './g3-dati.js?v=d0a4a858e9', './g3-drago.js?v=c32991606e', './g3-catt.js?v=274d838348', './g3.js?v=06faef3177', './game.js?v=460de00eca', './g3-fiori.webp', './g3-legno.webp', './g3-pompon.webp', './pup-campo.webp', './pup-erba.webp', './pup-erbaG.webp', './pup-lupo.webp', './pup-sabbia.webp'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {}))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('dragon-arena-') && k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return; const u = new URL(r.url); if (u.origin !== location.origin) return;
  if (!u.pathname.startsWith('/dragon-arena/') || u.pathname.includes('/audio/')) return;   // musica ed effetti: li tiene il browser come sempre
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => { if (res.status === 200) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; })
    .catch(() => caches.match(r).then(hit => hit || (r.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
