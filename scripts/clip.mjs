// Films the row of doors with its words, frame by frame: node scripts/clip.mjs out.mp4 (needs ffmpeg)
import { spawn } from "node:child_process"
import puppeteer from "puppeteer-core"
const FPS = 20, base = "http://localhost:4155/", sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const server = spawn("npx", ["vite", "preview", "--port", "4155", "--strictPort"], { stdio: "ignore", detached: true })
for (let i = 0; i < 40; i++) { try { await fetch(base); break } catch { await sleep(250) } }
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", protocolTimeout: 600000, args: ["--no-sandbox", "--lang=es", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] })
const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", "-movflags", "+faststart", process.argv[2] ?? "clip.mp4"], { stdio: ["pipe", "inherit", "inherit"] })
try {
  const page = await browser.newPage(); await page.setViewport({ width: 1120, height: 630 })
  await page.evaluateOnNewDocument(() => { // the page's clock follows the film
    sessionStorage.setItem("llegue-tier", "2"); localStorage.setItem("llegue-lang", "es")
    const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => (window.llegueFilm?.pause(true), raf(f))
    let now = 0, id = 1e6; const jobs = new Map(), real = [window.setInterval, window.setTimeout, window.clearInterval, window.clearTimeout].map((f) => f.bind(window))
    window.setInterval = (f, ms) => (window.filming ? (jobs.set(++id, { f, at: now + ms, ms }), id) : real[0](f, ms)); window.setTimeout = (f, ms = 0) => (window.filming && ms > 100 ? (jobs.set(++id, { f, at: now + ms }), id) : real[1](f, ms))
    window.clearInterval = window.clearTimeout = (i) => { jobs.delete(i); real[2](i); real[3](i) }
    window.tickClock = (ms) => { now += ms; for (const [i, j] of [...jobs]) while (jobs.has(i) && j.at <= now) { if (j.ms) j.at += j.ms; else jobs.delete(i); j.f() } }
  })
  await page.goto(base); await page.waitForSelector(".town.ready", { timeout: 120000 })
  await page.addStyleTag({ content: ".town{position:fixed!important;inset:0;height:100vh!important;margin:0!important;z-index:99} *{animation:none!important;transition:none!important}" }); await sleep(1500)
  await page.evaluate(() => { window.filming = true; window.llegueFilm.pause(true) })
  const press = (t) => page.evaluate((t) => [...document.querySelectorAll(".town button")].find((b) => b.textContent.includes(t)).click(), t), late = (n) => page.evaluate((n) => { const i = document.querySelector(".rowbox input"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, n); i.dispatchEvent(new Event("input", { bubbles: true })) }, n)
  const roll = async (secs, each) => { for (let i = 0; i < secs * FPS; i++) { await each?.(i); await page.evaluate((dt) => { window.tickClock(dt * 1000); window.llegueFilm.frame(dt) }, 1 / FPS); const shot = await page.screenshot({ type: "jpeg", quality: 92 }); if (!ff.stdin.write(shot)) await new Promise((r) => ff.stdin.once("drain", r)) } }
  await page.evaluate(() => window.llegueFilm.advance(1)); await press("se atrasa"); await sleep(200); await late(1); await sleep(100); await page.evaluate(() => window.llegueFilm.advance(5))
  await roll(2.6, (i) => i >= 16 && i % 5 === 0 && i <= 36 && late(2 + (i - 16) / 5)); await roll(0.5)
  await late(6); await roll(0.8); await press("Dejarla caer"); await roll(8.5)
  await press("sin manejar"); await roll(9.5)
  ff.stdin.end(); await new Promise((r) => ff.on("close", r))
} finally { await browser.close(); process.kill(-server.pid) }
