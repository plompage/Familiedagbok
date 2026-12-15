// PluriDiary – service worker.
// Sider: nett først (alltid nyeste versjon), mellomlager som reserve uten nett.
// Filer med versjonsnummer i navnet (assets/): mellomlager først, de endres aldri.
// Data fra Supabase går alltid rett til nettet og lagres aldri her.
const CACHE = 'pluridiary-v4';
// Bare selve appen håndteres; /gammel/ og /beta/ går rett til nettet
const ROOT = new URL('./', self.location).pathname;
const isApp = (p) => p === ROOT || p === ROOT + 'index.html' || p.startsWith(ROOT + 'assets/') || p.startsWith(ROOT + 'icons/');

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './index.html'])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('pluridiary') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (!isApp(url.pathname)) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put('./index.html', copy)); return res; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok && (url.pathname.includes('/assets/') || url.pathname.includes('/icons/'))) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    }))
  );
});
