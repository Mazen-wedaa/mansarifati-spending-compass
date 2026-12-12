import { access, copyFile, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const distDir = path.resolve("dist");
const base = process.env.VITE_BASE_PATH || "/";

await access(path.join(distDir, "index.html"));
await copyFile(path.join(distDir, "index.html"), path.join(distDir, "404.html"));

async function collectFiles(directory, prefix = "") {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await collectFiles(fullPath, relative)));
    else if (entry.name !== "sw.js") files.push(relative);
  }
  return files;
}

const files = (await collectFiles(distDir)).sort();
const urls = files.map((file) => `${base}${file}`);
const cacheName = `mansarifati-pwa-${Date.now()}`;
const sw = `const CACHE_NAME = ${JSON.stringify(cacheName)};
const BASE_PATH = ${JSON.stringify(base)};
const SHARED_RECEIPT_URL = new URL(BASE_PATH + "__shared-receipt", self.location.origin).toString();
const PRECACHE_URLS = ${JSON.stringify(urls, null, 2)};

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
`;

await writeFile(path.join(distDir, "sw.js"), sw);
console.log(`GitHub Pages SPA fallback created: dist/404.html`);
console.log(`PWA service worker created with ${files.length} precached files.`);
