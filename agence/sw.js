// Coquille de l'appli gardée sur le téléphone (jamais les données ni les appels au serveur)
// Page de l'appli : toujours la dernière version en ligne (copie gardée seulement si pas de réseau)
const CACHE = 'ad-agence-v116';
const FICHIERS = ['./', 'index.html', 'logo.png', 'manifest.json', 'devis-pc.js', 'devis-pc.css', 'classeurs.js', 'ameliorer.js', 'recensement.js', 'renouveler.js', 'showroom.js', '../consommable/prets.js', '../consommable/devis-rep.js', '../questionnaire/envoi.js', '../dicter/devis-sav.js'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' }))).catch(() => {}))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const page = e.request.mode === 'navigate' || /\/(index\.html)?$/.test(u.pathname);
  if (page) {
    e.respondWith(fetch(e.request, { cache: 'no-store' }).then(n => { if (n && n.ok) { const cl = n.clone(); caches.open(CACHE).then(c => c.put('index.html', cl)); } return n; })
      .catch(() => caches.open(CACHE).then(c => c.match('index.html'))));
    return;
  }
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }).then(r => {
    const net = fetch(e.request).then(n => { if (n && n.ok) c.put(e.request, n.clone()); return n; }).catch(() => r);
    return r || net;
  })));
});
