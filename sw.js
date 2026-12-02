/* Test oral au pupitre : fonctionnement hors ligne */
const CACHE = 'pupitre-v1-1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
function timeout(ms){ return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)); }
self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  if(url.hostname === 'ntfy.sh') return;
  // page : réseau d'abord (pour recevoir les mises à jour), copie locale si le réseau est lent ou absent
  if(req.mode === 'navigate'){
    e.respondWith(Promise.race([fetch(req), timeout(3500)]).then(r => {
      if(r && r.ok){ const cp = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', cp)); }
      return r;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  // fichiers de l'application et police : copie locale d'abord
  if(url.origin === location.origin || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com'){
    e.respondWith(caches.match(req).then(m => m || fetch(req).then(r => {
      if(r && (r.ok || r.type === 'opaque')){ const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
      return r;
    })));
  }
});
