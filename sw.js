/* Offline support: keeps Veytra working without internet once it has loaded.
   Bump VERSION whenever you change any file so devices pick up the update. */
var VERSION = 'veytra-v18';
// The drum recordings rarely change, so they keep their own cache and aren't downloaded again on every update.
var SOUNDS = 'veytra-sounds-v1';
var SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'css/styles.css',
  'js/core.js', 'js/storage.js', 'js/input.js', 'js/audio.js',
  'js/band.js', 'js/lessons.js', 'js/songs.js', 'js/beat.js', 'js/songpages.js', 'js/engine.js', 'js/highway.js', 'js/play.js', 'js/results.js', 'js/setup.js', 'js/progress.js', 'js/app.js',
  'js/pianolessons.js', 'js/pianosound.js', 'js/pianoengine.js', 'js/pianoroll.js', 'js/pianopages.js', 'js/pianosongs.js', 'js/pianocourse.js', 'js/chords.js',
  'js/touch.js', 'js/jams.js', 'js/rewards.js', 'js/pads.js', 'js/padcourse.js', 'js/padpages.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'fonts/inter-latin-wght-normal.woff2'
];

var KIT = [
  'kick-1', 'kick-2', 'kick-3', 'kick-4', 'snare-1', 'snare-2', 'snare-3', 'snare-4', 'snare-5',
  'hihat-1', 'hihat-2', 'hihat-3', 'hihat-4', 'hihat-5', 'hihat-6', 'hihat-open-1', 'hihat-open-2',
  'tom-high-1', 'tom-high-2', 'tom-high-3', 'tom-low-1', 'tom-low-2', 'tom-low-3',
  'crash-1', 'crash-2', 'ride-1', 'ride-2', 'ride-3'
].map(function (n) { return 'sounds/kit/' + n + '.mp3'; });

self.addEventListener('install', function (e) {
  e.waitUntil(Promise.all([
    caches.open(VERSION).then(function (c) { return c.addAll(SHELL.map(function (u) { return new Request(u, { cache: 'reload' }); })); }),
    // If a recording fails to download, the app still installs and that drum is synthesised instead.
    caches.open(SOUNDS).then(function (c) {
      return Promise.all(KIT.map(function (u) {
        return c.match(u).then(function (hit) { return hit || c.add(u); }).catch(function () {});
      }));
    })
  ]).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION && k !== SOUNDS; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// Network first (so updates arrive), falling back to the cache when offline.
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // Drum recordings: straight from their cache, so they load at once and work offline.
  if (url.pathname.indexOf('/sounds/') >= 0) {
    e.respondWith(caches.open(SOUNDS).then(function (c) {
      return c.match(req).then(function (hit) {
        return hit || fetch(req).then(function (res) {
          if (res.ok) c.put(req, res.clone());
          return res;
        });
      });
    }));
    return;
  }
  // Always ask the server whether a file has changed, so an update never mixes old files with new ones.
  e.respondWith(fetch(req.mode === 'navigate' ? req : new Request(req, { cache: 'no-cache' })).then(function (res) {
    if (res.ok) {
      var copy = res.clone();
      caches.open(VERSION).then(function (c) { c.put(req, copy); });
    }
    return res;
  }).catch(function () {
    return caches.match(req).then(function (hit) { return hit || caches.match('index.html'); });
  }));
});
