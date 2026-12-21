// IgleLabs · service worker. Sube el número de VERSION cada vez que publiques cambios.
const VERSION = 'iglelabs-v32';
const INDEX = new URL('index.html', self.registration.scope).href;
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon.png', 'icons/ilabs-file-256.png', 'icons/ilabs-file-512.png'];
const EXTRA = ['https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'];
const FONT_CSS = 'fonts.googleapis.com', FONT_FILES = 'fonts.gstatic.com';

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(CORE);
    await Promise.all(EXTRA.map(u => c.add(new Request(u, { mode: 'cors' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if ((k.startsWith('iglelabs-')||k.startsWith('multijicc-')) && k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

const ok = r => r && (r.ok || r.type === 'opaque');
async function put(req, res) { if (ok(res)) { try { (await caches.open(VERSION)).put(req, res.clone()); } catch (e) {} } return res; }

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);

  // Página: primero la red (para recibir actualizaciones); sin internet, la copia guardada.
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(res => put(INDEX, res)).catch(async () => (await caches.match(INDEX)) || Response.error()));
    return;
  }
  // Tipografías de Google: se guardan al usarlas y funcionan sin internet después.
  if (u.hostname === FONT_FILES) {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => put(r, res)).catch(() => Response.error())));
    return;
  }
  if (u.hostname === FONT_CSS || u.hostname === 'cdnjs.cloudflare.com') {
    e.respondWith(caches.match(r).then(hit => {
      const net = fetch(r).then(res => put(r, res)).catch(() => hit || Response.error());
      return hit || net;
    }));
    return;
  }
  // Archivos de la propia app: copia guardada y se refresca por detrás.
  if (u.origin === location.origin) {
    e.respondWith(caches.match(r).then(hit => {
      const net = fetch(r).then(res => put(r, res)).catch(() => hit || Response.error());
      return hit || net;
    }));
  }
});
