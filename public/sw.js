/* Service worker "Castellón Ahora"
 * - App shell + página offline precacheadas.
 * - Páginas: network-first con fallback a caché/offline.
 * - Estáticos (_next/static, iconos): cache-first.
 * - NUNCA se cachean de forma persistente: /api/weather, /api/transport, /api/promotions
 *   ni páginas de tiempo/transporte (datos perecederos).
 */
const VERSION = "v2";
const SHELL_CACHE = `shell-${VERSION}`;
const PAGES_CACHE = `pages-${VERSION}`;
const STATIC_CACHE = `static-${VERSION}`;
const OFFLINE_URL = "/offline";
const PRECACHE = ["/", OFFLINE_URL, "/favoritos", "/manifest.webmanifest", "/icons/icon-192.png"];
const NEVER_CACHE = [/^\/api\/weather/, /^\/api\/transport/, /^\/api\/promotions/, /^\/api\/admin/, /^\/tiempo/, /^\/transporte/, /^\/admin/];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE).catch(() => undefined))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.endsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (NEVER_CACHE.some((re) => re.test(url.pathname))) return;

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        const res = await fetch(request);
        if (res.ok) cache.put(request, res.clone());
        return res;
      }),
    );
    return;
  }

  if (request.mode === "navigate" || request.headers.get("accept")?.includes("text/html")) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok && (url.pathname.startsWith("/lugares/") || url.pathname.startsWith("/alquileres/") || url.pathname === "/")) {
            caches.open(PAGES_CACHE).then((cache) => cache.put(request, res.clone()));
          }
          return res;
        })
        .catch(async () => (await caches.match(request)) || (await caches.match(OFFLINE_URL)) || Response.error()),
    );
  }
});

// Web push: notificaciones con opt-in del usuario (ver /cuenta)
self.addEventListener("push", (event) => {
  let data = { title: "Castellón Ahora", body: "", url: "/" };
  try {
    data = { ...data, ...event.data.json() };
  } catch {
    /* payload no JSON */
  }
  event.waitUntil(self.registration.showNotification(data.title, { body: data.body, icon: "/icons/icon-192.png", badge: "/icons/icon-192.png", data: { url: data.url } }));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/";
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    const existing = list.find((c) => "focus" in c);
    return existing ? existing.navigate(url).then((c) => c && c.focus()) : self.clients.openWindow(url);
  }));
});
