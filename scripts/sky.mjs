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
  const fly = async (tag) => {
    await sleep(300); await page.waitForFunction(() => document.querySelector(".sky .row"), { timeout: 60000 })
    for (const d of [14, 50, 89, 90]) {
      await page.evaluate((d) => { const i = document.querySelector(".hud input"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, d); i.dispatchEvent(new Event("input", { bubbles: true })) }, d)
      await sleep(200); await page.evaluate((d) => window.llegueFilm.advance(d === 90 ? 6 : 4), d); await page.screenshot({ path: `${out}/${kind}-${tag}-${d}.png` })
    }
    console.log(tag, await page.$eval(".sky", (e) => e.innerText.replace(/\n+/g, " | ")), await page.evaluate(() => window.llegueTown().calls))
  }
  await page.evaluate(() => document.querySelectorAll(".intro .row button")[1].click()); await fly("car")
  await page.click(".sky .main"); await fly("bus")
} finally { await browser.close(); process.kill(-server.pid) }
