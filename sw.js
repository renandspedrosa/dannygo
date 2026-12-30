/* ============================================================================
   MUNDO DO DANNY GO! — SERVICE WORKER (PWA + OFFLINE)
   ============================================================================ */
uym
const CACHE_NAME = "danny-go-v10";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./game.js",
  "./glow-genius.js",
  "./lava-boat.js",
  "./edu-games.js",
  "./hub.js",
  "./manifest.webmanifest",
  "./assets/favicon.svg",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/apple-touch-icon.png",
  "./assets/danny-jump.png",
  "./assets/danny-run.png",
  "./assets/danny-run-0.png",
  "./assets/danny-run-1.png",
  "./assets/danny-run-2.png",
  "./assets/danny-run-3.png",
  "./assets/danny-run-4.png",
  "./assets/danny-run-5.png",
  "./assets/danny-glow-idle.png",
  "./assets/danny-glow-hit.png",
  "./assets/danny-glow-groove-0.png",
  "./assets/danny-glow-groove-1.png",
  "./assets/danny-glow-groove-2.png",
  "./assets/danny-glow-groove-3.png",
  "./assets/danny-glow-windup-l.png",
  "./assets/danny-glow-windup-r.png",
  "./assets/danny-glow-hit-l.png",
  "./assets/danny-glow-hit-r.png",
  "./assets/danny-glow-hit-c.png",
  "./assets/danny-glow-cheer.png",
  "./assets/danny-boat.png",
  "./assets/kent-elephant.png",
  "./assets/music/chao-e-lava.mp3",
  "./assets/characters/pap-pap.png",
  "./assets/characters/bearhead.svg",
  "./assets/characters/mindy-mango.svg",
  "./assets/characters/gerald.svg",
  "./assets/characters/urso.svg",
  "./assets/characters/sabre.svg",
  "./assets/characters/dino.svg",
  "./assets/characters/tubarao.svg",
  "./assets/characters/robo.svg",
  "./assets/characters/foguete.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Network-first for HTML/JS/CSS so updates appear quickly, with offline cache fallback
  const isAppShell =
    req.mode === "navigate" ||
    url.pathname.endsWith(".html") ||
    url.pathname.endsWith(".js") ||
    url.pathname.endsWith(".css") ||
    url.pathname.endsWith(".webmanifest");

  if (isAppShell) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match("./index.html")))
    );
    return;
  }

  // Cache-first for images & voice WAV clips (saves mobile data & works offline!)
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      });
    })
  );
});
