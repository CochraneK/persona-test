const CACHE = 'persona-test-v8';
const APP_SHELL = [
  './',
  './index.html',
  './play.html',
  './manifest.webmanifest',
  './assets/icon.svg',
  './assets/home.css',
  './assets/growth.css',
  './assets/home.js',
  './assets/app.css',
  './assets/content-pack.css',
  './assets/interaction-pack.css',
  './assets/app.js',
  './assets/data/test-data.js',
  './assets/data/content-pack.js',
  './assets/data/interaction-pack.js',
  './assets/core/ui.js',
  './assets/core/router.js',
  './assets/core/result.js',
  './assets/core/share.js',
  './assets/core/history.js',
  './assets/renderers/grid.js',
  './assets/renderers/mbti.js',
  './assets/renderers/chair.js',
  './assets/renderers/balloon.js',
  './assets/renderers/cyberball.js',
  './assets/renderers/rank.js',
  './assets/renderers/binary.js',
  './assets/renderers/allocate.js',
  './assets/renderers/challenge.js',
  './assets/renderers/mirror.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});

// Cache Storage is shared by all projects on this origin.
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const old = keys.filter((key) => /^persona-test-v\d+$/.test(key) && key !== CACHE);
    await Promise.all(old.map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

async function serve(request) {
  const cache = await caches.open(CACHE).catch(() => null);
  if (!cache) return fetch(request);

  const navigation = request.mode === 'navigate';
  if (!navigation) {
    const cached = await cache.match(request);
    if (cached) return cached;
  }

  let response;
  try {
    response = await fetch(request);
  } catch (error) {
    if (!navigation) throw error;
    // Queries select a test or carry a challenge. Only the HTML shell is shared.
    return (await cache.match(request, { ignoreSearch: true })) ||
      (await cache.match('./play.html')) || (await cache.match('./index.html')) || Response.error();
  }

  if (response.ok && response.type === 'basic' && !response.redirected && !new URL(request.url).search) {
    await cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(serve(request));
});
