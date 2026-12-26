/**
 * sw.js — araçlar sayfasının çevrimdışı çalışması (PWA)
 * - Sayfalar: önce ağ, ağ yoksa önbellek (içerik hep güncel kalır)
 * - CSS/JS/görsel ve CDN dosyaları: önbellekten hemen ver, arkada güncelle
 * - /admin ve /php (API) istekleri asla önbelleğe alınmaz
 * Dosyalar değişince CACHE ve V sürümünü (ve araclar.html içindeki ?v=) birlikte artır.
 */
const CACHE = 'araclar-v5';
const V = '?v=5';   // araclar.html içindeki sürümle aynı olmalı
const CORE = [
  'araclar.html', ...['css/tools.css', 'js/vendor/qrcode.min.js', 'js/tools.js', 'js/tools-extra.js', 'js/tools-more.js', 'js/tools-convert.js'].map(f => f + V),
  'img/logo.svg', 'img/favicon.svg', 'img/icon-192.png', 'manifest.webmanifest',
];
const CDN = /^https:\/\/(cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === location.origin;
  if (same && /\/(admin|php)\//.test(url.pathname)) return;      // panel ve API: dokunma
  if (!same && !CDN.test(req.url)) return;                        // diğer siteler (döviz, hava durumu API'leri)

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => {
      if (res.ok && /araclar\.html$/.test(url.pathname)) caches.open(CACHE).then(c => c.put('araclar.html', res.clone()));
      return res;
    }).catch(async () => (await caches.match(req, { ignoreSearch: true })) || caches.match('araclar.html')));
    return;
  }
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req, { ignoreSearch: same && !url.searchParams.has('v') });   // ?v= sürümlü dosyalar birbirinin yerine verilmez
    const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  }));
});
