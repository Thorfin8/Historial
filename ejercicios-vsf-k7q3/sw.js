// ✈️ Catálogo sin conexión (Victor, 20/12/2026, para el vuelo a México).
// El botón «📥 Avión» de la página guarda página, listas y vídeos en la caché "vsf-cat-avion".
// Página y listas: primero la red (para que lleguen los cambios) y, sin red, la copia guardada.
// Vídeos: primero la copia guardada, troceada por rangos (el iPhone no reproduce un vídeo de caché sin eso).
const CACHE = 'vsf-cat-avion';
const VERSION = 'v5 · 20/12';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const clave = u.origin + u.pathname;
  e.respondWith(u.pathname.includes('/previews/') ? video(e.request, clave) : redOCopia(e.request, clave));
});
async function redOCopia(req, clave){
  try {
    // sin la caché del navegador (GitHub la guarda 10 min y el móvil se quedaba con la versión vieja, 20/12/2026)
    const r = await Promise.race([fetch(clave, {cache: 'no-store'}), new Promise((_, ko) => setTimeout(() => ko('lenta'), 6000))]);
    if (r.ok){ const c = await caches.open(CACHE); await c.put(clave, r.clone()); }
    return r;
  } catch (e) {
    const g = await caches.match(clave, {ignoreSearch: true});
    return g || new Response('Sin conexión y sin copia guardada', {status: 503});
  }
}
async function video(req, clave){
  const g = await caches.match(clave, {ignoreSearch: true});
  if (!g) return fetch(req);
  const rango = req.headers.get('range');
  if (!rango) return g;
  const buf = await g.arrayBuffer(), tot = buf.byteLength, m = /bytes=(\d*)-(\d*)/.exec(rango) || [];
  let ini = m[1] ? +m[1] : 0, fin = m[2] ? +m[2] : tot - 1;
  if (!m[1] && m[2]){ ini = tot - +m[2]; fin = tot - 1; }
  fin = Math.min(fin, tot - 1);
  return new Response(buf.slice(ini, fin + 1), {status: 206, headers: {'Content-Type': 'video/mp4',
    'Content-Range': `bytes ${ini}-${fin}/${tot}`, 'Content-Length': String(fin - ini + 1), 'Accept-Ranges': 'bytes'}});
}
