/*
 * MY LITTLE UNIVERSE offline app shell.
 *
 * The app is local-first: projects and assets already live in IndexedDB.
 * This worker keeps the HTML/JS/CSS shell available offline so the installed
 * PWA can open without a network connection. Navigation requests are
 * network-first; hashed Next.js assets are cache-first.
 *
 * All paths are resolved against the worker scope so the same file works at
 * the domain root and under a GitHub Pages project path such as
 * /my-little-universe/.
 */
const CACHE_PREFIX = "mlu-pwa-";
const CACHE_VERSION = "v3";
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`;

const SCOPE_URL = new URL("./", self.location.href);
const SCOPE_PATH = SCOPE_URL.pathname;
const OFFLINE_URL = new URL("offline.html", SCOPE_URL).href;

/* Static page shells produced by `next build` (trailingSlash: true). */
const CORE_ROUTES = [
  "",
  "projects/",
  "templates/",
  "assets/",
  "settings/",
  "studio/",
  "preview/",
];

const PRECACHE_ASSETS = [
  "offline.html",
  "manifest.webmanifest",
  "favicon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png",
  "fonts/playfair-display-latin-400-normal.woff2",
  "fonts/playfair-display-latin-700-normal.woff2",
  "fonts/playfair-display-latin-900-normal.woff2",
  "fonts/dm-sans-latin-400-normal.woff2",
  "fonts/dm-sans-latin-500-normal.woff2",
  "fonts/dm-sans-latin-600-normal.woff2",
  "fonts/dm-sans-latin-700-normal.woff2",
  "fonts/caveat-latin-400-normal.woff2",
  "fonts/caveat-latin-700-normal.woff2",
  "fonts/ibm-plex-mono-latin-400-normal.woff2",
  "fonts/ibm-plex-mono-latin-600-normal.woff2",
];

function resolvePath(path) {
  return new URL(path, SCOPE_URL).href;
}

async function cacheResponse(cache, request, response) {
  if (!response || !response.ok) return;
  try {
    await cache.put(request, response.clone());
  } catch {
    // Opaque or partial responses cannot always be stored; ignore those.
  }
}

async function precacheStaticResponses(cache) {
  for (const path of PRECACHE_ASSETS) {
    try {
      const url = resolvePath(path);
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
      const url = resolvePath(route);
      const response = await fetch(url, { cache: "reload" });
      if (!response.ok) continue;
      const html = await response.clone().text();
      await cacheResponse(cache, url, response);
      // Next's App Router fetches a static flight payload from `index.txt`
      // for client-side navigation. Cache the query-independent shell so a
      // project opened from the shelf still works offline.
      try {
        const rscUrl = resolvePath(`${route}index.txt`);
        const rscResponse = await fetch(rscUrl, { cache: "reload" });
        await cacheResponse(cache, rscUrl, rscResponse);
      } catch {
        // Navigation can still use the pre-cached HTML document.
      }
      for (const match of html.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+)"/g)) {
        try {
          const assetUrl = new URL(match[1], url);
          if (assetUrl.pathname.startsWith(SCOPE_PATH) && assetUrl.pathname.includes("/_next/static/")) {
            assetUrls.add(assetUrl.href);
          }
        } catch {
          // Ignore malformed links in the document.
        }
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

function scopeRelativePath(url) {
  if (!url.pathname.startsWith(SCOPE_PATH)) return null;
  return url.pathname.slice(SCOPE_PATH.length);
}

function isStaticAsset(url) {
  const path = scopeRelativePath(url);
  if (path === null) return false;
  return (
    path.startsWith("_next/static/") ||
    path.startsWith("fonts/") ||
    path.startsWith("icons/") ||
    path === "favicon.svg" ||
    path === "manifest.webmanifest"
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
  if (url.pathname === new URL("sw.js", SCOPE_URL).pathname) return;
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
