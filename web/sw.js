// Service worker mínimo: la app funciona sin conexión. Sube VERSION al cambiar los archivos.
const VERSION = 'mr-23';
const BASICOS = ['./', 'index.html', 'app.js', 'logica.js', 'estilo.css', 'manifest.json', 'icono.svg', 'data/datos.json'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASICOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// Red primero (datos frescos), caché si no hay conexión.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => {
    const copia = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copia)); return r;
  }).catch(() => caches.match(e.request)));
});
