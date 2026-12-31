/* فيمَ أفنيت؟ — service worker
   Strategy: always try the network first for the app shell, so a new deploy
   shows up on the next open. The cache is only a fallback for offline use. */
var VERSION = 'waqti-2026-12-31-40';
var SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './done.mp3', './covers/money.svg?v=2026-12-31-36', './covers/deen.svg?v=2026-12-31-36', './covers/work.svg?v=2026-12-31-36', './covers/growth.svg?v=2026-12-31-36', './covers/family.svg?v=2026-12-31-36', './covers/health.svg?v=2026-12-31-36', './covers/company.svg?v=2026-12-31-36', './covers/wasel.svg?v=2026-12-31-36', './covers/masjid.svg?v=2026-12-31-36'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return c.addAll(SHELL).catch(function () {});
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== VERSION; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  var isShell = (req.mode === 'navigate' && !url.pathname.endsWith('/privacy.html')) ||
    url.pathname.endsWith('/waqti/') ||
    url.pathname.endsWith('/index.html');

  if (isShell) {
    e.respondWith(
      fetch(req, { cache: 'no-store' }).then(function (res) {
        var copy = res.clone();
        caches.open(VERSION).then(function (c) { c.put('./index.html', copy); });
        return res;
      }).catch(function () {
        return caches.match('./index.html').then(function (r) { return r || caches.match('./'); });
      })
    );
    return;
  }

  if (url.pathname.indexOf('/covers/') >= 0) {
    e.respondWith(
      fetch(req, { cache: 'no-store' }).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(VERSION).then(function (c) { c.put(req, copy); });
        }
        return res;
      });
    })
  );
});

self.addEventListener('message', function (e) {
  if (e.data === 'skip-waiting') self.skipWaiting();
});
