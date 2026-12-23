// Takes stills of the town: node scripts/film.mjs desk|phone name[:day[:event:pick]] ...
import { spawn } from "node:child_process"
import { mkdirSync, writeFileSync } from "node:fs"
import puppeteer from "puppeteer-core"
const out = process.env.SHOTS ?? "shots", [kind, ...shots] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const server = spawn("npx", ["vite", "preview", "--port", "4188", "--strictPort"], { stdio: "ignore", detached: true })
const base = "http://localhost:4188/", sleep = (ms) => new Promise((r) => setTimeout(r, ms))
for (let i = 0; i < 40; i++) { try { await fetch(base); break } catch { await sleep(250) } }
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", protocolTimeout: 600000, args: ["--no-sandbox", "--lang=es", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] })
try {
  const page = await browser.newPage()
  page.on("pageerror", (e) => console.log("ERROR", e.message)); page.on("console", (m) => /error|warn/.test(m.type()) && console.log(m.type(), m.text().slice(0, 1500)))
  await page.setViewport(kind === "phone" ? { width: 390, height: 844, isMobile: true, hasTouch: true } : { width: 1366, height: 860 })
  await page.evaluateOnNewDocument((t) => { sessionStorage.setItem("llegue-tier", t); localStorage.setItem("llegue-lang", "es"); const raf = window.requestAnimationFrame.bind(window); let n = 0; window.requestAnimationFrame = (f) => (window.llegueFilm?.pause(true), raf(f)) }, process.env.TIER ?? "2")
  await page.goto(base); await page.waitForSelector(".town.ready", { timeout: 120000 })
  for (const s of shots) {
    const [name, day = "0", event, pick, secs = "4"] = s.split(":"), t0 = Date.now()
    const info = await page.evaluate((day, event, pick, secs) => { const f = window.llegueFilm; f.pause(true); f.setDay(+day); f.setAct(!event ? null : event === "end" ? { end: +pick } : { event, pick: pick === "" || pick === undefined ? null : +pick }, !!event); f.advance(+secs); const url = document.querySelector(".town canvas").toDataURL("image/jpeg", 0.93); return { ...f.info(), url } }, day, event, pick, secs)
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(info.url.split(",")[1], "base64")); console.log(name, info.calls, "calls", info.triangles, "triangles", Date.now() - t0, "ms")
  }
} finally { await browser.close(); process.kill(-server.pid) }
