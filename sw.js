const CACHE_NAME = "mansarifati-pwa-1797052419676";
const BASE_PATH = "/mansarifati-spending-compass/";
const SHARED_RECEIPT_URL = new URL(BASE_PATH + "__shared-receipt", self.location.origin).toString();
const PRECACHE_URLS = [
  "/mansarifati-spending-compass/404.html",
  "/mansarifati-spending-compass/assets/index-CrNJAD_e.js",
  "/mansarifati-spending-compass/assets/ocr-DAA3UoUw.js",
  "/mansarifati-spending-compass/assets/src-CLm32k3C.js",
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

self.addEventListener("message", (event) => {
  if (event.data?.type === "clear-shared-receipt") {
    event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.delete(SHARED_RECEIPT_URL)));
  }
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.method === "POST") {
    event.respondWith((async () => {
      try {
        const form = await request.formData();
        const file = form.get("receipt");
        if (file instanceof Blob && file.type.startsWith("image/")) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(SHARED_RECEIPT_URL, new Response(file, {
            headers: { "Content-Type": file.type },
          }));
        }
      } catch {
        // Redirect to the app even if the shared payload cannot be read.
      }
      return Response.redirect(new URL(BASE_PATH + "?shared=receipt", request.url), 303);
    })());
    return;
  }

  if (request.method !== "GET") return;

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
