// Coquille de l'appli gardée sur le téléphone (jamais les données ni les appels au serveur)
const CACHE = 'ad-dicter-v95';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', 'index.html', 'devis-sav.js', 'bon-sav.js', 'veille.js', 'livraison.js', '../consommable/prets.js', '../agence/ameliorer.js', '../consommable/devis-rep.js', '../questionnaire/envoi.js', 'manifest.json', 'icone-192.png'].map(u => new Request(u, { cache: 'reload' }))).catch(() => {}))); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true }).then(r => {
    const net = fetch(e.request.url, { cache: 'no-cache' }).then(n => { if (n && n.ok) c.put(e.request, n.clone()); return n; }).catch(() => r);
    return r || net;
  })));
});
// Notifications « Ma journée » et « Nouveau rendez-vous » (VeilleTech.gs) : une par sujet, rien n'est gardé
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.titre || 'Alternative Dentaire', { body: d.corps || 'Ouvre Dictée pour voir ta journée.', icon: 'icone-192.png', badge: 'icone-192.png', data: { jour: d.jour || '' }, requireInteraction: true }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const u = './?jour=' + encodeURIComponent((e.notification.data || {}).jour || '');
  e.waitUntil(self.clients.openWindow(new URL(u, self.registration.scope).href));
});
