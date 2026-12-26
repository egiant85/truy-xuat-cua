// Bộ nhớ đệm để mở app khi mất sóng. Không lưu dữ liệu API.
const CACHE = 'txc-v6';
const SHELL = [
  '/app', '/static/app.css', '/static/fonts.css', '/static/app.js', '/static/ui.js', '/static/admin.js', '/static/scan.js', '/static/queue.js',
  '/static/vendor/jsQR.js', '/static/vendor/exifr.js', '/static/icons/icon.svg', '/static/icons/icon-192.png', '/manifest.webmanifest',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // Trang app: lấy mới, mất mạng thì dùng bản đã lưu.
  if (req.mode === 'navigate' && (url.pathname === '/app' || url.pathname.startsWith('/app/'))) {
    e.respondWith(fetch(req).then((r) => {
      const copy = r.clone();
      if (r.ok) caches.open(CACHE).then((c) => c.put('/app', copy));
      return r;
    }).catch(() => caches.match('/app')));
    return;
  }
  // Tệp tĩnh: dùng bản đã lưu, cập nhật ngầm.
  if (url.pathname.startsWith('/static/') || url.pathname === '/manifest.webmanifest') {
    e.respondWith(caches.open(CACHE).then(async (c) => {
      const hit = await c.match(req);
      const net = fetch(req).then((r) => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
  }
});
