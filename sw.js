const CACHE_NAME = "mansarifati-pwa-1797051601756";
const BASE_PATH = "/mansarifati-spending-compass/";
const PRECACHE_URLS = [
  "/mansarifati-spending-compass/404.html",
  "/mansarifati-spending-compass/assets/index-DqRF03gv.js",
  "/mansarifati-spending-compass/assets/ocr-CSAZ9WrF.js",
  "/mansarifati-spending-compass/assets/src-BadUF6_a.js",
  "/mansarifati-spending-compass/assets/styles-lgDjJDHq.css",
  "/mansarifati-spending-compass/favicon.ico",
  "/mansarifati-spending-compass/icons/icon-192.png",
  "/mansarifati-spending-compass/icons/icon-512.png",
  "/mansarifati-spending-compass/index.html",
  "/mansarifati-spending-compass/manifest.webmanifest",
  "/mansarifati-spending-compass/robots.txt"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(BASE_PATH + "index.html")),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    }),
  );
});
