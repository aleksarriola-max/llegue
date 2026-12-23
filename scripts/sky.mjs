// Stills of the 200 lanterns: node scripts/sky.mjs desk|phone
import { spawn } from "node:child_process"
import { mkdirSync } from "node:fs"
import puppeteer from "puppeteer-core"
const out = process.env.SHOTS ?? "shots", kind = process.argv[2] ?? "desk", base = "http://localhost:4166/", sleep = (ms) => new Promise((r) => setTimeout(r, ms))
mkdirSync(out, { recursive: true })
const server = spawn("npx", ["vite", "preview", "--port", "4166", "--strictPort"], { stdio: "ignore", detached: true })
for (let i = 0; i < 40; i++) { try { await fetch(base); break } catch { await sleep(250) } }
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", protocolTimeout: 600000, args: ["--no-sandbox", "--lang=es", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] })
try {
  const page = await browser.newPage(); page.on("pageerror", (e) => console.log("ERROR", e.message)); page.on("console", (m) => m.type() === "error" && console.log(m.text().slice(0, 900)))
  await page.setViewport(kind === "phone" ? { width: 390, height: 844, isMobile: true, hasTouch: true } : { width: 1366, height: 900 })
  await page.evaluateOnNewDocument((t) => { sessionStorage.setItem("llegue-tier", t); localStorage.setItem("llegue-lang", "es") }, kind === "phone" ? "1" : "2")
  await page.goto(base); await page.waitForSelector(".town.ready", { timeout: 120000 }); await page.evaluate(() => window.llegueFilm.pause(true))
  const go = async (d, secs, name) => {
    await page.evaluate((d) => { const i = document.querySelector(".hud input"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, d); i.dispatchEvent(new Event("input", { bubbles: true })) }, d)
    await sleep(150); await page.evaluate((s) => window.llegueFilm.advance(s), secs); await page.screenshot({ path: `${out}/${kind}-${name}.png` })
  }
  await page.evaluate(() => document.querySelectorAll(".intro .row button")[1].click()); await sleep(200)
  await page.evaluate(() => window.llegueFilm.advance(3)); await page.screenshot({ path: `${out}/${kind}-1.png` })
  for (let d = 1; d <= 5; d++) await go(d, 0.25, "2"); for (let d = 6; d <= 15; d++) await go(d, 0.25, "3"); await go(34, 4, "4"); await go(84, 5, "5"); await go(90, 1.6, "6"); await go(90, 6, "7")
  const near = async (text, name) => { await page.evaluate((t) => [...document.querySelectorAll(".sky button")].find((b) => b.textContent.includes(t)).click(), text); await sleep(150); await page.evaluate(() => window.llegueFilm.advance(4)); await page.screenshot({ path: `${out}/${kind}-${name}.png` }) }
  await near("Ver uno", "8"); await near("Uno que lleg", "9"); console.log(await page.$eval(".sky", (e) => e.innerText.replace(/\n+/g, " | ")))
} finally { await browser.close(); process.kill(-server.pid) }
