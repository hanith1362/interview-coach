// Made by tools/offline.py. Keeps the whole app on the phone, so it opens without internet.
const NAME = "coach-8c7e8348de", FILES = ["app.js", "catalog.json", "extra.json", "fonts/red-hat-display-latin-700-normal.woff2", "fonts/red-hat-display-latin-800-normal.woff2", "fonts/red-hat-mono-latin-400-normal.woff2", "fonts/red-hat-text-latin-400-normal.woff2", "fonts/red-hat-text-latin-600-normal.woff2", "handbook.json", "highlight.js", "icon-180.png", "icon-192.png", "icon-512.png", "icon-maskable.png", "index.html", "lessons.json", "manifest.webmanifest", "projects.json", "python.json", "sql.json", "tables.json", "topics.json"];
self.addEventListener("install", e => e.waitUntil(caches.open(NAME).then(c => c.addAll(["./", ...FILES].map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("coach-") && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(NAME).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
