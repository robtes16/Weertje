/* Weertje: bewaart de app zelf, zodat hij ook opent zonder of met slecht internet.
   Altijd eerst de nieuwste versie van internet; lukt dat niet binnen 4 seconden, dan de bewaarde. Weergegevens gaan hier niet langs. */
const NAAM = 'weertje-app';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(NAAM).then(c => c.addAll(['./', 'maplibre-gl.js', 'maplibre-gl.css', 'font-public-sans.woff2', 'moon.webp']).catch(() => {}))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope) || u.pathname.includes('/historie/')) return; // de historie bewaart de app zelf
  e.respondWith((async () => {
    const c = await caches.open(NAAM), oud = async () => await c.match(r) || await c.match(r, { ignoreSearch: true });
    const net = fetch(r.mode === 'navigate' ? r.url : r, { cache: 'no-cache' }).then(async a => {
      if (a.ok) { const k = a.clone(); for (const q of await c.keys()) if (new URL(q.url).pathname === u.pathname && q.url !== r.url) await c.delete(q); await c.put(r.url, k); }
      return a;
    });
    net.catch(() => {});
    const o = await oud();
    if (!o) return net;
    return Promise.race([net.then(a => a.ok ? a : o).catch(() => o), new Promise(k => setTimeout(() => k(o), 4000))]);
  })());
});
