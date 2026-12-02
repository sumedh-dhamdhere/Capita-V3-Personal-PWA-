/* Capita Personal PWA — offline cache and safe runtime caching. */
const CACHE_VERSION = "capita-pwa-v1.0.0";
const APP_SHELL = [
  "./",
  "./index.html",
  "./style.css",
  "./responsive.css",
  "./data.js",
  "./ui.js",
  "./app.js",
  "./manifest.json",
  "./assets/capita-grid-dark.png",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon-maskable-512.png",
  "./assets/savisto-dark.png",
  "./assets/savisto-mark-dark.png"
];
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;
const EXTERNAL_ASSETS = [
  "https://cdnjs.cloudflare.com/ajax/libs/Chart.js/3.9.1/chart.min.js"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    await cache.addAll(APP_SHELL);
    // Cache the chart library for offline use after the first online install.
    const runtime = await caches.open(RUNTIME_CACHE);
    await Promise.all(EXTERNAL_ASSETS.map(async url => {
      try {
        const response = await fetch(url, { mode: "cors", cache: "no-cache" });
        if (response.ok) await runtime.put(url, response.clone());
      } catch (error) {
        // The app remains usable without charts when the library is not reachable.
        console.info("Capita could not pre-cache an optional online library.", error);
      }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("capita-pwa-") && !key.startsWith(CACHE_VERSION)).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.origin !== self.location.origin) {
    const isRateApi = url.hostname === "api.frankfurter.dev";
    const isRuntimeAsset = url.hostname === "cdnjs.cloudflare.com" || url.hostname.endsWith("googleapis.com") || url.hostname.endsWith("gstatic.com") || url.hostname === "api.fontshare.com" || isRateApi;
    if (!isRuntimeAsset) return;
    if (isRateApi) {
      event.respondWith((async () => {
        const cache = await caches.open(RUNTIME_CACHE);
        try {
          const response = await fetch(request);
          if (response && response.ok) await cache.put(request, response.clone());
          return response;
        } catch (error) {
          const saved = await cache.match(request, { ignoreVary: true });
          return saved || new Response("Offline: no saved reference rate is available yet.", { status: 503, headers: { "Content-Type": "text/plain" } });
        }
      })());
      return;
    }
    const networkUpdate = caches.open(RUNTIME_CACHE).then(cache => fetch(request).then(async response => {
      if (response && response.ok) await cache.put(request, response.clone());
      return response;
    }));
    event.waitUntil(networkUpdate.catch(() => {}));
    event.respondWith((async () => {
      const cache = await caches.open(RUNTIME_CACHE);
      const cached = await cache.match(request, { ignoreVary: true });
      if (cached) return cached;
      try { return await networkUpdate; }
      catch (error) { return new Response("Offline: this resource is not cached yet.", { status: 503, headers: { "Content-Type": "text/plain" } }); }
    })());
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        const cache = await caches.open(CACHE_VERSION);
        cache.put("./index.html", response.clone()).catch(() => {});
        return response;
      } catch (error) {
        return (await caches.match("./index.html")) || new Response("Capita is offline. Reopen the app after connecting once to install its offline files.", { status: 503, headers: { "Content-Type": "text/plain" } });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_VERSION);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok) {
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      return new Response("Offline resource unavailable.", { status: 503, headers: { "Content-Type": "text/plain" } });
    }
  })());
});
