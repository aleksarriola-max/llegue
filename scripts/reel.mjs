// Films the town frame by frame: node scripts/reel.mjs out.mp4 [sky] (needs ffmpeg)
import { spawn } from "node:child_process"
import puppeteer from "puppeteer-core"
const FPS = 24, W = 960, H = 540, base = "http://localhost:4177/"
// seconds, day at the start, day at the end, what is on stage
const { runs } = process.argv[3] ? JSON.parse(process.env.FATES) : {}
const sky = (near) => ({ futures: runs, near })
const SHOTS = runs ? [[3.4, 0, 0, sky(null)], [4.2, 0, 21, sky(null)], [8, 21, 86, sky(null)], [6, 86, 91, sky(null)], [3.4, 90, 90, sky(runs.findIndex((x) => x))], [3.4, 90, 90, sky(runs.findIndex((x) => !x))]] : [[3, 0, 4, null], [3.4, 12, 12, { event: "letter", pick: null }], [2.4, 12, 12, { event: "letter", pick: 0 }], [3.4, 30, 30, { event: "notario", pick: null }], [2.8, 30, 30, { event: "notario", pick: 1 }], [2.8, 36, 36, { event: "offer", pick: 0 }], [3, 86, 86, { event: "rent", pick: 1 }], [4.5, 20, 90, null], [3, 90, 90, { end: 0 }]]
const server = spawn("npx", ["vite", "preview", "--port", "4177", "--strictPort"], { stdio: "ignore", detached: true })
for (let i = 0; i < 40; i++) { try { await fetch(base); break } catch { await new Promise((r) => setTimeout(r, 250)) } }
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", protocolTimeout: 600000, args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] })
const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(FPS), "-i", "-", "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", process.argv[2] ?? "reel.mp4"], { stdio: ["pipe", "inherit", "inherit"] })
try {
  const page = await browser.newPage(); await page.setViewport({ width: W, height: H })
  await page.evaluateOnNewDocument(() => { sessionStorage.setItem("llegue-tier", "2"); const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => (window.llegueFilm?.pause(true), raf(f)) })
  await page.goto(base); await page.waitForSelector(".town.ready", { timeout: 120000 })
  await page.addStyleTag({ content: `.town{position:fixed!important;inset:0;height:${H}px!important;margin:0!important;z-index:99}.town>:not(canvas){display:none}` }); await new Promise((r) => setTimeout(r, 1500))
  let first = true
  for (const [secs, a, b, act] of SHOTS) {
    const n = Math.round(secs * FPS)
    await page.evaluate((a, act, first) => { const f = window.llegueFilm; f.pause(true); f.setDay(a); if (act?.futures) { window.keep ??= act.futures; act = { futures: window.keep, near: act.near } } if (first) f.advance(3); f.setAct(act, false) }, a, act, first); first = false
    for (let i = 0; i < n; i++) {
      const url = await page.evaluate((d, dt) => { const f = window.llegueFilm; f.setDay(d); f.frame(dt); return document.querySelector(".town canvas").toDataURL("image/jpeg", 0.92) }, a + ((b - a) * i) / n, 1 / FPS)
      if (!ff.stdin.write(Buffer.from(url.split(",")[1], "base64"))) await new Promise((r) => ff.stdin.once("drain", r))
    }
  }
  ff.stdin.end(); await new Promise((r) => ff.on("close", r))
} finally { await browser.close(); process.kill(-server.pid) }
