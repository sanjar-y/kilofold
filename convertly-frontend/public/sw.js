// Network-first service worker: a new deploy is always picked up, while visited pages and tools keep working offline.
const VERSION = 'v2';
const PAGES = `kilofold-pages-${VERSION}`;
const ASSETS = `kilofold-assets-${VERSION}`;
const SKIP = ['/api/', '/actuator/', '/sitemap.xml', '/robots.txt', '/ads.txt'];

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== PAGES && k !== ASSETS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const networkFirst = async (req, cacheName, fallbackUrl) => {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    return (await cache.match(req)) || (fallbackUrl && (await cache.match(fallbackUrl))) || Promise.reject(err);
  }
};

const cacheFirst = async (req) => {
  const cache = await caches.open(ASSETS);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
};

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || SKIP.some((p) => url.pathname.startsWith(p))) return;

  if (req.mode === 'navigate') e.respondWith(networkFirst(req, PAGES, '/'));
  else if (url.pathname.startsWith('/assets/')) e.respondWith(cacheFirst(req));
  else if (url.pathname !== '/sw.js') e.respondWith(networkFirst(req, ASSETS));
});
