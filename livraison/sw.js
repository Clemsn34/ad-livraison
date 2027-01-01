// Page de l'appli : toujours la dernière version en ligne, copie gardée seulement pour l'absence de réseau (jamais les données)
const CACHE = 'ad-livraison-v1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', 'index.html', 'logo.png', 'manifest.json'].map(f => new Request(f, { cache: 'reload' }))).catch(() => {}))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => /^ad-livraison-/.test(x) && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then(n => { if (n && n.ok) { const cl = n.clone(); caches.open(CACHE).then(c => c.put(u.pathname, cl)); } return n; })
    .catch(() => caches.open(CACHE).then(c => c.match(u.pathname, { ignoreSearch: true })).then(r => r || Response.error())));
});
