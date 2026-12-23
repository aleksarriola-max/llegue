import "@fontsource-variable/gabarito"
import "@fontsource/atkinson-hyperlegible-next/400.css"
import "@fontsource/atkinson-hyperlegible-next/700.css"
import { StrictMode } from "react"
import { // Works without a signal after the first visit. If the browser refuses, the page is the same, only online.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  addEventListener("load", async () => {
    try {
      await navigator.serviceWorker.register("/sw.js")
      const files = performance.getEntriesByType("resource").map((r) => r.name).filter((n) => n.startsWith(location.origin + "/assets/"))
      const cache = await caches.open("llegue")
      await cache.addAll(["/", ...new Set(files)])
      for (const old of await cache.keys()) if (old.url.includes("/assets/") && !files.includes(old.url)) await cache.delete(old)
    } catch { /* stays online only */ }
  })
}

createRoot } from "react-dom/client"
import { App } from "./ui/App"
import "./styles.css"

// Works without a signal after the first visit. If the browser refuses, the page is the same, only online.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  addEventListener("load", async () => {
    try {
      await navigator.serviceWorker.register("/sw.js")
      const files = performance.getEntriesByType("resource").map((r) => r.name).filter((n) => n.startsWith(location.origin + "/assets/"))
      const cache = await caches.open("llegue")
      await cache.addAll(["/", ...new Set(files)])
      for (const old of await cache.keys()) if (old.url.includes("/assets/") && !files.includes(old.url)) await cache.delete(old)
    } catch { /* stays online only */ }
  })
}

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>)
