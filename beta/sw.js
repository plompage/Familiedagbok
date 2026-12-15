// Betaen er avviklet: denne service workeren rydder bort seg selv og sitt mellomlager.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('pluridiary-beta')).map((k) => caches.delete(k)));
    await self.registration.unregister();
    const clients = await self.clients.matchAll({ type: 'window' });
    clients.forEach((c) => c.navigate('../' + new URL(c.url).search + new URL(c.url).hash));
  })());
});
