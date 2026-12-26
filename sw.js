const VERSION = "raton-bombero-v1.29.0";
const CORE_CACHE = `${VERSION}-core`;
const RUNTIME_CACHE = `${VERSION}-runtime`;
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icons/favicon-32.png", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-512.png", "./images/momo-hero.png"];
const OFFLINE_RESPONSE = () => new Response('<!doctype html><meta charset="utf-8"><title>Sin conexión</title><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#17110d;color:#f5ecda;font-family:system-ui"><p style="padding:1rem;text-align:center">Patitas al Rescate está sin conexión. Recarga y continuaremos tu turno local.</p>', {
  headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
});

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CORE_CACHE).then((cache) => cache.addAll(CORE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  const current = [CORE_CACHE, RUNTIME_CACHE];
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key.startsWith("raton-bombero-") && !current.includes(key)).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (request.mode === "navigate") {
    event.respondWith(caches.match("./index.html").then((cached) => cached && navigator.onLine
      ? fetch(request).then((response) => {
          if (response) caches.open(RUNTIME_CACHE).then((cache) => cache.put("./index.html", response.clone()));
          return response;
        }).catch(() => cached)
      : fetch(request).catch(() => cached || OFFLINE_RESPONSE())));
    return;
  }
  if (url.origin === self.location.origin || url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok || response.type === "opaque") {
          const copy = response.clone();
          caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      }).catch(() => url.origin === self.location.origin && request.destination === "document" ? caches.match("./index.html") : Response.error());
    }));
  }
});
