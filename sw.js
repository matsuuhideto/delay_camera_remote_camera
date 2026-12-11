// 遅延カメラ Service Worker
// 更新時は VERSION を上げる → 古いキャッシュは自動削除され、アプリ内に「更新があります」と表示される
const VERSION = 'v1.2.0';
const CACHE = 'delaycam-' + VERSION;
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './vendor/peerjs.min.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('delaycam-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;

  // ページ本体：ネット優先（最新版を取得）、オフライン時はキャッシュ
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); return res; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // アイコン等：キャッシュ優先
  e.respondWith(caches.match(req).then(hit => hit || fetch(req)));
});
