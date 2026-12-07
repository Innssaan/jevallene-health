// Offline support: pages are network-first (fresh when online, cached copy when not);
// hashed build assets never change, so they are cache-first.
const CACHE = "jevallene-v3";
const SHELL = ["/", "/workout", "/workout/tutorial", "/running", "/running/live", "/nutrition", "/health", "/schedule", "/progress", "/settings", "/onboarding"];

// Cache every page plus every build asset its HTML references, so pages never visited still open offline.
self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then(async (c) => {
        const assets = new Set();
        await Promise.all(
          SHELL.map(async (path) => {
            const res = await fetch(path);
            if (!res.ok) return;
            const html = await res.clone().text();
            await c.put(path, res);
            for (const m of html.matchAll(/\/_next\/static\/[^"'\s)\\]+/g)) assets.add(m[0]);
          }),
        );
        await Promise.all([...assets].map((u) => c.add(u).catch(() => {})));
      })
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

// The first visit loads its JS/CSS before this worker controls the page; the app sends those URLs so they work offline too.
self.addEventListener("message", (e) => {
  if (e.data?.type !== "precache" || !Array.isArray(e.data.urls)) return;
  const urls = e.data.urls.filter((u) => typeof u === "string" && new URL(u, location.origin).origin === location.origin);
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(urls.map((u) => c.match(u).then((hit) => hit || c.add(u).catch(() => {}))))));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return; // map tiles etc. go straight to the network

  if (url.pathname.startsWith("/_next/static/") || /\.(svg|png|ico|woff2?)$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()));
            return res;
          }),
      ),
    );
    return;
  }

  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match("/"))),
  );
});
