// Kuntosaliapuri – offline-tuki
const V = 'ksa-v2', RT = 'ksa-rt';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== RT).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // Sovelluksen omat tiedostot: verkko ensin (päivitykset tulevat heti), välimuisti varalla
  if (u.origin === location.origin) {
    e.respondWith(fetch(r).then(res => { const c = res.clone(); caches.open(V).then(ca => ca.put(r, c)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match('./index.html'))));
    return;
  }
  // Fontit ja liikekuvat: välimuisti ensin (liikekannan JSON tallennetaan sovelluksessa erikseen)
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.host) || (u.host === 'raw.githubusercontent.com' && !u.pathname.endsWith('.json'))) {
    e.respondWith(caches.open(RT).then(async c => {
      const m = await c.match(r); if (m) return m;
      const res = await fetch(r); if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res;
    }));
  }
});
