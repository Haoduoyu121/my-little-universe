/*
 * MY LITTLE UNIVERSE offline app shell.
 *
 * The app is local-first: projects and assets already live in IndexedDB.
 * This worker keeps the HTML/JS/CSS shell available offline so the installed
 * PWA can open without a network connection. Navigation requests are
 * network-first; hashed Next.js assets are cache-first.
 */
const CACHE_PREFIX = "mlu-pwa-";
const CACHE_VERSION = "v2";
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`;
const OFFLINE_URL = "/offline.html";
const CORE_ROUTES = ["/", "/projects", "/templates", "/assets", "/settings"];
const PRECACHE_ASSETS = [
  OFFLINE_URL,
  "/manifest.webmanifest",
  "/favicon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
  "/fonts/playfair-display-latin-400-normal.woff2",
  "/fonts/playfair-display-latin-700-normal.woff2",
  "/fonts/playfair-display-latin-900-normal.woff2",
  "/fonts/dm-sans-latin-400-normal.woff2",
  "/fonts/dm-sans-latin-500-normal.woff2",
  "/fonts/dm-sans-latin-600-normal.woff2",
  "/fonts/dm-sans-latin-700-normal.woff2",
  "/fonts/caveat-latin-400-normal.woff2",
  "/fonts/caveat-latin-700-normal.woff2",
  "/fonts/ibm-plex-mono-latin-400-normal.woff2",
  "/fonts/ibm-plex-mono-latin-600-normal.woff2",
];

async function cacheResponse(cache, request, response) {
  if (!response || !response.ok) return;
  try {
    await cache.put(request, response.clone());
  } catch {
    // Opaque or partial responses cannot always be stored; ignore those.
  }
}

async function precacheStaticResponses(cache) {
  for (const url of PRECACHE_ASSETS) {
    try {
      const response = await fetch(url, { cache: "reload" });
      await cacheResponse(cache, url, response);
    } catch {
      // A single missing asset should not block the whole installation.
    }
  }
}

async function precacheCoreRoutes(cache) {
  const assetUrls = new Set();
  for (const route of CORE_ROUTES) {
    try {
      const response = await fetch(route, { cache: "reload" });
      if (!response.ok) continue;
      const html = await response.clone().text();
      await cacheResponse(cache, route, response);
      for (const match of html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)) {
        assetUrls.add(match[1]);
      }
    } catch {
      // The app can still install and fill the cache on later navigations.
    }
  }
  for (const url of assetUrls) {
    try {
      const response = await fetch(url, { cache: "reload" });
      await cacheResponse(cache, url, response);
    } catch {
      // Runtime caching will pick this asset up on the next visit.
    }
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await precacheStaticResponses(cache);
      await precacheCoreRoutes(cache);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/fonts/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/favicon.svg" ||
    url.pathname === "/manifest.webmanifest"
  );
}

async function networkFirst(request, offlineFallback, ignoreVary = false) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    await cacheResponse(cache, request, response);
    return response;
  } catch {
    const cached = await cache.match(request, { ignoreSearch: true, ignoreVary });
    if (cached) return cached;
    if (offlineFallback) {
      const fallback = await cache.match(OFFLINE_URL);
      if (fallback) return fallback;
    }
    return new Response("Offline", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    await cacheResponse(cache, request, response);
    return response;
  } catch {
    return new Response("Offline", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then(async (response) => {
      await cacheResponse(cache, request, response);
      return response;
    })
    .catch(() => null);
  if (cached) {
    network.catch(() => undefined);
    return cached;
  }
  const response = await network;
  return (
    response ??
    new Response("Offline", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    })
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/sw.js") return;
  if (request.headers.has("range")) return;

  const isRsc =
    request.headers.get("RSC") === "1" ||
    request.headers.get("Next-Router-Prefetch") === "1" ||
    url.searchParams.has("_rsc");
  if (isRsc) {
    // Next's RSC requests include a cache-busting `_rsc` query and several
    // Vary headers. A cached flight payload for the same route is still a
    // useful offline fallback even when those values differ.
    event.respondWith(networkFirst(request, false, true));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, true));
    return;
  }

  if (isStaticAsset(url)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  event.respondWith(staleWhileRevalidate(request));
});
