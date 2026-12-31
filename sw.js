const CACHE = 'mk-v119';
const SHELL = ['./', './index.html', './styles.css?v=119', './core.js?v=119', './print.js?v=119', './pages-sales.js?v=119', './pages-stock.js?v=119', './pages-admin.js?v=119', './pages-customer.js?v=119', './ta.js?v=119', './pages-prep.js?v=119', './vendor/qrcode.min.js', './vendor/xlsx.full.min.js', './vendor/jsqr.js', './app.js?v=119', './assets/logo.png', './manifest.webmanifest','./version.json'];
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
