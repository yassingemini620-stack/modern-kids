const CACHE = 'mk-v120';
const SHELL = ['./', './index.html', './styles.css?v=120', './core.js?v=120', './print.js?v=120', './pages-sales.js?v=120', './pages-stock.js?v=120', './pages-admin.js?v=120', './pages-customer.js?v=120', './ta.js?v=120', './pages-prep.js?v=120', './vendor/qrcode.min.js', './vendor/xlsx.full.min.js', './vendor/jsqr.js', './app.js?v=120', './assets/logo.png', './manifest.webmanifest','./version.json'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()).catch(() => {}));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});
