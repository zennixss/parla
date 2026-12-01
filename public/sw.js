// Parla service worker: keeps the app working offline. API calls always go to the network.
const CACHE = "parla-0.2.3";
const VOICE = "parla-voice"; // natural-voice clips; kept across app versions
const SHELL = [
  "/", "/index.html", "/css/app.css", "/manifest.webmanifest", "/icon.svg", "/icon-192.png", "/icon-512.png", "/apple-touch-icon.png",
  "/js/app.js", "/js/content.js", "/js/icons.js", "/js/rules.js",
  "/fonts/nunito-800.woff2", "/js/words/a1.js", "/js/words/a2.js", "/js/words/b1.js", "/js/words/b2.js", "/js/words/c1.js", "/js/words/c2.js",
];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== VOICE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method === "GET" && url.origin === location.origin && url.pathname === "/api/tts") {
    // Clips never change: play from the device when we have it, so repeats are free and work offline.
    e.respondWith(caches.open(VOICE).then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
      if (res.ok) c.put(e.request, res.clone());
      return res;
    }))));
    return;
  }
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  // Network first so updates arrive quickly; fall back to the cache when offline.
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then((hit) => hit || (e.request.mode === "navigate" ? caches.match("/index.html") : Response.error())))
  );
});
