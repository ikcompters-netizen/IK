/*
 * Offline shell for IK Laptops.
 *
 * Lessons learned: an earlier version precached /index.html. After the next
 * deploy that cached document still pointed at CSS and JS that no longer
 * existed, so visitors saw an unstyled page. This version never precaches HTML:
 * a navigation is always fetched from the network with the HTTP cache bypassed,
 * and a copy is only kept so that a genuinely offline visit has something to
 * show. Static assets are safe to cache because their names contain a content
 * hash, so a changed file is a different URL.
 *
 * The catalogue API, auth and orders are never cached: a stale price or stock
 * figure is worse than no page at all.
 */

const CACHE = "ik-shell-v3";
const OFFLINE = "/offline-shell";

self.addEventListener("install", (event) => {
  // Nothing to precache: taking over immediately is the whole job.
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Drop every older cache, including the one that held stale HTML.
      for (const key of await caches.keys()) {
        if (key !== CACHE) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          // `no-store` matters: a cached document can outlive its assets.
          const response = await fetch(request, { cache: "no-store" });
          if (response.ok) {
            const cache = await caches.open(CACHE);
            cache.put(OFFLINE, response.clone());
          }
          return response;
        } catch {
          const hit = await caches.match(OFFLINE);
          return hit || Response.error();
        }
      })(),
    );
    return;
  }

  const cacheable =
    url.pathname.startsWith("/assets/") ||
    /\.(css|js|mjs|woff2?|webp|png|jpg|jpeg|svg)$/i.test(url.pathname);

  if (!cacheable) return;

  event.respondWith(
    caches.match(request).then(
      (hit) =>
        hit ||
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        }),
    ),
  );
});
