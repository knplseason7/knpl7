/* KNPL Spending Ledger - keeps the page and its helper scripts on the phone so it opens fast, even on weak internet. Never touches the API (POST). */
const V = 'spend-v5';
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.hostname.endsWith('workers.dev')) return;
  e.respondWith(caches.open(V).then((c) => c.match(r).then((hit) => {
    const net = fetch(r).then((res) => { if (res && (res.ok || res.type === 'opaque')) c.put(r, res.clone()); return res; }).catch(() => hit);
    return hit || net;      // show the saved copy at once, refresh it quietly in the background
  })));
});
