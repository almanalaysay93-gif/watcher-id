const CACHE_NAME = 'skti-watcher-id-v1';

const PRECACHE_PATHS = [
  './',
  './index.html',
  './brand/spmc-skti-logo.jpg',
  './manifest.webmanifest',
];

function resolveFromScope(relativePath) {
  return new URL(relativePath, self.registration.scope).href;
}

function getScopeInfo() {
  const scopeUrl = new URL(self.registration.scope);
  const scopePath = scopeUrl.pathname.endsWith('/')
    ? scopeUrl.pathname
    : `${scopeUrl.pathname}/`;
  return {
    origin: scopeUrl.origin,
    scopePath,
    assetsPrefix: `${scopePath}assets/`,
    brandPrefix: `${scopePath}brand/`,
    manifestPath: `${scopePath}manifest.webmanifest`,
    indexUrl: resolveFromScope('./index.html'),
  };
}

function isAppsScriptHost(hostname) {
  return (
    hostname === 'script.google.com' ||
    hostname === 'script.googleusercontent.com' ||
    hostname.endsWith('.googleusercontent.com')
  );
}

function isCacheableResponse(response) {
  return Boolean(
    response &&
      response.ok &&
      response.status === 200 &&
      (response.type === 'basic' || response.type === 'default'),
  );
}

self.addEventListener('install', (event) => {
  const urls = PRECACHE_PATHS.map((path) => resolveFromScope(path));
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(urls))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

async function networkFirstNavigation(request, indexUrl) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (isCacheableResponse(response)) {
      cache.put(indexUrl, response.clone());
    }
    return response;
  } catch {
    const cachedIndex = await cache.match(indexUrl);
    if (cachedIndex) return cachedIndex;
    const cachedRequest = await cache.match(request);
    if (cachedRequest) return cachedRequest;
    return Response.error();
  }
}

async function staleWhileRevalidate(request, event) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);

  const networkPromise = fetch(request)
    .then((response) => {
      if (isCacheableResponse(response)) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => null);

  if (cached) {
    event.waitUntil(networkPromise);
    return cached;
  }

  const networkResponse = await networkPromise;
  return networkResponse || Response.error();
}

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') {
    return;
  }

  let requestUrl;
  try {
    requestUrl = new URL(request.url);
  } catch {
    return;
  }

  if (isAppsScriptHost(requestUrl.hostname)) {
    return;
  }

  const scope = getScopeInfo();
  if (requestUrl.origin !== scope.origin) {
    return;
  }

  if (!requestUrl.pathname.startsWith(scope.scopePath)) {
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request, scope.indexUrl));
    return;
  }

  if (
    requestUrl.pathname.startsWith(scope.assetsPrefix) ||
    requestUrl.pathname.startsWith(scope.brandPrefix) ||
    requestUrl.pathname === scope.manifestPath
  ) {
    event.respondWith(staleWhileRevalidate(request, event));
  }
});
