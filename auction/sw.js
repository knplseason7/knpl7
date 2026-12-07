/* KNPL-7 XBID – keeps player photos, team logos and page pictures on the device.
   Only pictures are kept (never pages, scripts or auction data), so the auction itself is always live.
   Pictures come from the phone's memory first; the Wi-Fi is used only for the ones not yet saved. */
var C = 'knpl-img-v1';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('knpl-img-') === 0 && k !== C; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
function isPic(u) { return u.origin === location.origin && (/\/(spa\/p|spa\/t|bidcast|auction\/m)\/[^/]+\.(jpe?g|png|webp|svg)$/i.test(u.pathname) || /\/auction\/xl\/[^/]+\.(xlsx|json)$/i.test(u.pathname)); }
function key(u) { return u.origin + u.pathname + u.search; }
function keep(c, k, r) { var t = r.headers.get('content-type') || ''; if (r.ok && (t.indexOf('image/') === 0 || t.indexOf('spreadsheet') >= 0 || t.indexOf('octet-stream') >= 0 || t.indexOf('json') >= 0)) return c.put(k, r.clone()); }
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var u = new URL(e.request.url); if (!isPic(u)) return;
  var k = key(u);
  e.respondWith(caches.open(C).then(function (c) {
    return c.match(k).then(function (hit) {
      return hit || fetch(e.request).then(function (r) { keep(c, k, r); return r; });
    });
  }).catch(function () { return fetch(e.request); }));
});
/* the page sends small batches of pictures to save while nobody is bidding; reply = how many are saved now */
self.addEventListener('message', function (e) {
  var d = e.data || {}, port = e.ports && e.ports[0]; if (!d.warm) return;
  e.waitUntil(caches.open(C).then(function (c) {
    return Promise.all(d.warm.map(function (p) {
      var u = new URL(p, self.registration.scope), k = key(u);
      return c.match(k).then(function (hit) { if (hit) return 1; return fetch(u.href).then(function (r) { return keep(c, k, r); }).then(function () { return 1; }, function () { return 0; }); });
    }));
  }).then(function (r) { if (port) port.postMessage({ ok: r.length }); }, function () { if (port) port.postMessage({ ok: 0 }); }));
});
