// Network first for the page, saved copy first for files whose name changes with their content.
self.addEventListener("install", () => self.skipWaiting())
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()))
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== "GET" || url.origin !== location.origin) return
  if (e.request.mode === "navigate") e.respondWith(fetch(e.request).catch(() => caches.match("/").then((r) => r ?? Response.error())))
  else if (url.pathname.startsWith("/assets/")) e.respondWith(caches.match(e.request).then((r) => r ?? fetch(e.request)))
})
