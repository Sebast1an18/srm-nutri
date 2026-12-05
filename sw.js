// Service worker: permite usar la app sin internet
const CACHE = 'srm-nutri-v19';
const FILES = [
  './', './index.html', './css/styles.css', './js/data.js', './js/data-chile.js', './js/data-extra.js', './js/data-recetas.js', './js/data-marcas.js', './js/data-marcas2.js', './js/data-off.js', './js/data-web.js', './js/data-web2.js', './js/data-rapida.js', './js/data-micro.js', './js/data-ejercicio.js', './js/demos.js', './js/app.js',
  './manifest.webmanifest', './icons/srm_icono_claro.svg', './icons/srm_icono_dorado.svg', './icons/srm_logo_claro.svg', './icons/srm_logo_dorado.svg', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Red primero (para recibir actualizaciones), caché si no hay internet
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
