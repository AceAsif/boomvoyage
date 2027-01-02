// Offline support for the installed app. NETWORK FIRST: while online every
// visit loads the site fresh, so a new deploy is seen at once (the reason the
// site had no service worker before). Each file fetched is also kept; with no
// internet the kept copy is used, so the app opens and plays fully offline.
// tests/site.test.js checks that FILES names every file the site needs.
const CACHE = 'boomvoyage-offline';
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'js/audio.js',
  'js/engine.js',
  'js/fireworks.js',
  'js/life.js',
  'js/lifesound.js',
  'js/link.js',
  'js/main.js',
  'js/newyear.js',
  'js/particles.js',
  'js/postcard.js',
  'js/quality.js',
  'js/schedule.js',
  'js/show.js',
  'js/stats.js',
  'js/teleport.js',
  'js/touch.js',
  'js/voice.js',
  'js/volume.js',
  'js/voyage.js',
  'js/wakelock.js',
  'js/scenes/dubai.js',
  'js/scenes/hongkong.js',
  'js/scenes/index.js',
  'js/scenes/kit.js',
  'js/scenes/london.js',
  'js/scenes/newyork.js',
  'js/scenes/paris.js',
  'js/scenes/sydney.js',
  'js/scenes/tokyo.js',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'audio/next-stop-dubai.mp3',
  'audio/next-stop-hongkong.mp3',
  'audio/next-stop-london.mp3',
  'audio/next-stop-newyork.mp3',
  'audio/next-stop-paris.mp3',
  'audio/next-stop-sydney.mp3',
  'audio/next-stop-tokyo.mp3',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        // Kept without its ?query, so shared links (?seed=...) do not fill the store with copies.
        if (res.ok) { const copy = res.clone(); const key = new URL(req.url); key.search = ''; caches.open(CACHE).then((c) => c.put(key.href, copy)); }
        return res;
      })
      // Offline: the kept copy. A link such as ?scene=paris uses the kept page.
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || Response.error())),
  );
});
