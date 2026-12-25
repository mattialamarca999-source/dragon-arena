// Dragon Arena: service worker del sito /dragon-arena/ (repository tutto suo, separato da Dragon War).
// Con internet scarica sempre l'ultima versione; senza, usa quella salvata. Il nome cambia a ogni versione (lo scrive build.py).
const CACHE = 'dragon-arena-badbe9901e';
const FILES = ['./', './manifest.webmanifest?v=2', './icon-192.png?v=2', './icon-512.png?v=2', './fonts/lilita-one.woff', './fonts/nunito.woff'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {}))))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('dragon-arena-') && k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return; const u = new URL(r.url); if (u.origin !== location.origin) return;
  if (!u.pathname.startsWith('/dragon-arena/') || u.pathname.includes('/audio/')) return;   // musica ed effetti: li tiene il browser come sempre
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(res => { if (res.status === 200) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); } return res; })
    .catch(() => caches.match(r).then(hit => hit || (r.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
