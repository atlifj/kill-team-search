// Newest version when online, saved copy when offline.
const CACHE = "search-v8";
const FILES = ["./", "style.css", "index.json", "manifest.json", "icon.svg", "vendor/pdf.min.mjs", "vendor/pdf.worker.min.mjs",
  ...["app", "admin", "backend", "config", "data", "game-state", "game-view", "games", "library", "parser", "pdf", "roster", "search-view", "store", "ui"].map(f => `js/${f}.js`),
  ...["saira-condensed-latin-700", "source-sans-3-latin-400", "source-sans-3-latin-600"].map(f => `fonts/${f}-normal.woff2`)];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("search-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin || new URL(e.request.url).pathname.startsWith("/local/")) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try { const fresh = await fetch(e.request); if (fresh.ok) e.waitUntil(cache.put(e.request, fresh.clone())); return fresh; }
    catch (error) { const saved = await cache.match(e.request, { ignoreSearch: true }); if (saved) return saved; throw error; }
  })());
});
