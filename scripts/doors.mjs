// Stills of the row of doors: node scripts/doors.mjs desk|phone|square
import { spawn } from "node:child_process"
import { mkdirSync } from "node:fs"
import puppeteer from "puppeteer-core"
const out = process.env.SHOTS ?? "shots", kind = process.argv[2] ?? "desk", only = process.argv[3], base = "http://localhost:4166/", sleep = (ms) => new Promise((r) => setTimeout(r, ms))
mkdirSync(out, { recursive: true })
const server = spawn("npx", ["vite", "preview", "--port", "4166", "--strictPort"], { stdio: "ignore", detached: true })
for (let i = 0; i < 40; i++) { try { await fetch(base); break } catch { await sleep(250) } }
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", protocolTimeout: 600000, args: ["--no-sandbox", "--lang=es", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] })
try {
  const page = await browser.newPage(); page.on("pageerror", (e) => console.log("ERROR", e.message)); page.on("console", (m) => m.type() === "error" && console.log(m.text().slice(0, 900)))
  await page.setViewport(kind === "phone" ? { width: 390, height: 844, isMobile: true, hasTouch: true } : { width: kind === "square" ? 980 : 1366, height: 900 })
  await page.evaluateOnNewDocument((t) => { sessionStorage.setItem("llegue-tier", t); localStorage.setItem("llegue-lang", "es"); const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => (window.llegueFilm?.pause(true), raf(f)) }, kind === "phone" ? "1" : "2")
  await page.goto(base); await page.waitForSelector(".town.ready", { timeout: 120000 }); await page.evaluate(() => window.llegueFilm.pause(true))
  let n = 0
  const go = async (secs, name) => { await page.evaluate((s) => window.llegueFilm.advance(s), secs); await sleep(1200); await page.evaluate(() => window.llegueFilm.advance(0.05)); await page.screenshot({ path: `${out}/${kind}-${++n}-${name}.png` }) }
  const press = (text) => page.evaluate((t) => [...document.querySelectorAll(".town button")].find((b) => b.textContent.includes(t)).click(), text)
  await go(4, "first"); await press("Atrasa un"); await sleep(200); await go(5, "stand")
  await press("Dejarla caer"); await sleep(100)
  for (const s of [1.6, 0.9, 0.9, 0.9]) await go(s, "fall")
  await go(6, "lost"); await page.waitForSelector(".odds"); await page.evaluate(() => window.llegueFilm.advance(3)); await go(0.1, "end"); console.log(await page.$eval(".rowbox", (e) => e.innerText.replace(/\n+/g, " | ")))
  await press("sin manejar"); await sleep(100); await page.evaluate(() => window.llegueFilm.advance(2.4)); await page.waitForSelector(".thin", { timeout: 20000 }); await go(1.8, "bus"); await go(6, "saved"); await page.waitForSelector(".odds"); await go(4, "safe"); console.log(await page.$eval(".rowbox", (e) => e.innerText.replace(/\n+/g, " | ")))
} finally { await browser.close(); process.kill(-server.pid) }
