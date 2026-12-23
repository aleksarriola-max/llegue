/** Works without a signal after the first visit. If the browser refuses, the page is the same, only online. */
export function keepOffline() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return
  addEventListener("load", async () => {
    try {
      await navigator.serviceWorker.register("/sw.js")
      await document.fonts.ready
      const { FILES } = await import("./town/scene")
      const files = [...new Set([...FILES.map((f) => new URL(f, location.href).href), ...performance.getEntriesByType("resource").map((r) => r.name).filter((n) => n.startsWith(location.origin + "/assets/"))])]
      const cache = await caches.open("llegue")
      await cache.addAll(["/", ...files])
      for (const old of await cache.keys()) if (old.url.includes("/assets/") && !files.includes(old.url)) await cache.delete(old)
    } catch { /* stays online only */ }
  })
}
