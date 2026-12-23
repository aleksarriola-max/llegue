// Opens the built site like a visitor would. Usage: npm run build && npm run look
import axe from "axe-core"
import { spawn } from "node:child_process"
import { mkdirSync } from "node:fs"
import puppeteer from "puppeteer-core"
const out = process.env.SHOTS ?? "shots"
mkdirSync(out, { recursive: true })
const server = spawn("npx", ["vite", "preview", "--port", "4199", "--strictPort"], { stdio: "ignore", detached: true })
const base = "http://localhost:4199/"
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
for (let i = 0; i < 40; i++) { try { await fetch(base); break } catch { await sleep(250) } }
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox", "--lang=es", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] })
const problems = []
let offline = false
const check = (name, ok) => { console.log(ok ? "ok  " : "FAIL", name); if (!ok) problems.push(name) }
try {
  for (const [name, w, h] of [["desk", 1366, 900], ["phone", 390, 844]]) {
    const page = await browser.newPage()
    page.on("pageerror", (e) => check("page error: " + e.message, false))
    page.on("console", (m) => m.type() === "error" && !(offline && /(favicon\.svg|sw\.js|:4199\/)$/.test(m.location().url ?? "")) && check("console: " + m.text() + " " + m.location().url, false))
    await page.setViewport({ width: w, height: h, deviceScaleFactor: 1, hasTouch: name === "phone", isMobile: name === "phone" })
    await page.evaluateOnNewDocument(() => { sessionStorage.setItem("llegue-tier", "1"); if (!localStorage.getItem("llegue-lang")) localStorage.setItem("llegue-lang", "es") })
    const settle = () => page.evaluate(() => { const f = window.llegueFilm; if (f) { f.pause(true); f.advance(4); } })
    const shot = async (n, fullPage = false) => { if (!/^[5-9]/.test(n) && await page.$(".town.ready")) await settle(); await page.screenshot({ path: `${out}/${name}-${n}.png`, fullPage }) }
    const text = () => page.$eval(".outcome", (e) => e.textContent)
    const audit = async (where) => {
      await page.evaluate(axe.source)
      const bad = await page.evaluate(async () => (await window.axe.run()).violations.map((v) => v.id + " " + v.nodes.slice(0, 2).map((n) => n.target).join(" | ")))
      check(`${name} ${where} accessibility ${bad.join("; ")}`, !bad.length)
      check(`${name} ${where} fits the screen`, await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    }
    await page.goto(base); await page.waitForSelector(".card"); await page.evaluate(() => document.fonts.ready); await page.waitForSelector(".town.ready", { timeout: 90000 }); await sleep(1000)
    await shot("1-plan"); await shot("1-full", true); await audit("plan")
    { // live the 90 days, always taking the second answer, then the first
      const drawn = await page.evaluate(() => window.llegueTown().calls); check(`the town draws in ${drawn} calls`, drawn > 10 && drawn < 120)
      for (const pick of [2, 1]) {
        await page.evaluate((again) => document.querySelector(again ? ".ending .main" : ".live").click(), pick === 1)
        const seen = []
        while (seen.length < 8) {
          await page.waitForSelector(".answers, .ending:not(.old)", { timeout: 60000 })
          if (await page.$(".ending")) break
          seen.push(await page.$eval(".moment h2", (e) => e.textContent)); await sleep(1200)
          await shot(`story${pick}-${seen.length}`)
          await page.click(`.answers button:nth-child(${pick})`); await page.waitForSelector(".after"); await sleep(700); await shot(`story${pick}-${seen.length}b`)
          await page.click(".after .main"); await sleep(300)
        }
        await sleep(1500); await shot(`story${pick}-end`)
        const end = await page.$eval(".ending", (e) => e.textContent)
        check(`answers ${pick}: ${seen.length} surprises, ${end.slice(0, 40)}`, pick === 2 ? seen.length === 5 && /cerraron 2/.test(end) : seen.length === 4 && /lugar 1\./.test(end))
        if (pick === 2) await audit("ending")
      }
      await page.evaluate(() => [...document.querySelectorAll(".ending button")].find((b) => /Ver el plan/.test(b.textContent)).click()); await sleep(300)
      check("leaving the story brings the plan back", !(await page.$(".moment")))
      const press = (words) => page.evaluate((w) => [...document.querySelectorAll(".rowbox button")].find((b) => b.textContent.includes(w)).click(), words), said = () => page.$eval(".rowbox", (e) => e.textContent), settled = async () => { await page.evaluate(() => window.llegueFilm.advance(14)); await page.waitForSelector(".odds", { timeout: 90000 }) }
      const late = (n) => page.evaluate((n) => { const i = document.querySelector(".rowbox input"); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, n); i.dispatchEvent(new Event("input", { bubbles: true })) }, n)
      await page.click(".topple"); await page.waitForSelector(".rowbox input"); await shot("doors-1"); await audit("doors")
      check("six doors in the street", (await page.$$(".plates button")).length === 6)
      await late(5); await press("Dejarla caer"); await settled(); check("five days late, the home stands", /sigue en pie.*Un día más y no llegaban/.test(await said())); await shot("doors-5days")
      await press("Levantar"); await sleep(200); await late(6); await press("Dejarla caer"); await settled(); check("six days late, the rent is lost", /sin la renta.*faltan \$785/.test(await said())); await audit("lost"); await shot("doors-6days")
      await press("sin manejar"); await page.waitForSelector(".thin", { timeout: 20000 }); await settled(); check("without driving that door falls alone", /cae sola.*200 de 200/.test(await said())); await shot("doors-bus")
      await press("Cerrar"); check("closing the doors brings the plan back", !(await page.$(".rowbox")))
      await page.evaluate(() => document.querySelector(".sim").scrollIntoView()); await sleep(300)
    }
    if (name === "desk") {
      const card = await page.evaluateHandle(() => [...document.querySelectorAll(".card")].find((c) => /Permiso/.test(c.textContent)))
      const b = await card.boundingBox()
      await page.mouse.move(b.x + 40, b.y + 20); await page.mouse.down(); await page.mouse.move(b.x + 150, b.y + 22, { steps: 8 }); await page.mouse.move(b.x + 310, b.y + 22, { steps: 12 }); await page.mouse.up(); await sleep(300)
      check("dragging shows the lost rent: " + (await text()).slice(0, 60), /1.*abr.*faltan \$785/.test(await text()))
      check("dragging does not open the card", !(await page.$("dialog")))
      await shot("2-drag")
    } else {
      await page.click(".choices button"); await sleep(300); check("the first choice loses the rent", /faltan \$785/.test(await text())); await shot("2-choice")
    }
    const luck = async () => { await sleep(500); return Number((await page.$eval(".futures b", (e) => e.textContent)).split(" ")[0]) }
    await page.click(".choices .plainbtn"); const before = await luck()
    await page.click(".choices button:nth-of-type(2)"); check(`the 200 futures answer the decision: ${before} to ${await luck()}`, before < 40 && (await luck()) === 200); await shot("2-bus")
    await page.click(".choices .danger"); await sleep(6900); await shot("3-nothing-week9"); await sleep(3600); await shot("4-nothing-end")
    check("doing nothing closes health", /seguro médico/.test(await text()))
    await page.click(".choices .plainbtn"); await sleep(100)
    await page.click(".card"); await page.waitForSelector("dialog[open]"); await sleep(200); await shot("5-detail"); await audit("detail"); await page.keyboard.press("Escape")
    await page.click(".lang"); await sleep(150); await shot("6-english"); await page.click(".lang")
    await page.goto(base + "#/cartas"); await page.waitForSelector(".samples")
    if (name === "desk") {
      const paper = await browser.newPage(); await paper.setViewport({ width: 900, height: 700 })
      await paper.setContent(`<body style="font:22px/1.6 Georgia;padding:60px;background:#f4f1ea;transform:rotate(.6deg)">Massachusetts Health Connector<br>Date: February 13, 2027<br><br>Dear Member,<br>We need more information about your health coverage. Please send proof of income by March 15, 2027. If we do not hear from you, your coverage may end.</body>`)
      await paper.screenshot({ path: `${out}/letter.jpg`, type: "jpeg", quality: 70 }); await paper.close(); await page.bringToFront()
      const asked = []; page.on("request", (r) => { if (!r.url().startsWith(base) && !/^(blob|data):/.test(r.url())) asked.push(r.url()) })
      await (await page.$("input[type=file]")).uploadFile(`${out}/letter.jpg`)
      await page.waitForSelector(".bigday, .alert", { timeout: 60000 }).catch(() => {})
      const day = await page.$eval(".bigday", (e) => e.textContent).catch(() => "none")
      check("a photo of a letter gives its date: " + day, /15 de marzo/.test(day)); check("the photo goes to no other site " + asked, !asked.length)
    } else await (await page.$$(".samples button"))[2].click()
    await sleep(200); await shot("7-letters", true); await audit("letters")
    if (name === "desk") { await page.click(".reading .main"); await page.goto(base + "#/plan"); await sleep(300); check("the letter becomes a door", /Carta/.test(await page.$eval(".doors", (e) => e.textContent))) }
    await page.goto(base + "#/oficina"); await page.waitForSelector(".phrases")
    await page.type("textarea", "I need your passport and a proof of address"); await page.type(".two input", "¿Qué necesito para la licencia?"); await page.keyboard.press("Enter"); await sleep(200)
    await shot("8-office", true); await audit("office")
    await page.goto(base + "#/ayuda"); await sleep(300); await shot("9-help"); await audit("help")
    if (name === "phone") {
      await page.goto(base); await sleep(1500); offline = true; await page.setOfflineMode(true); await page.reload(); await sleep(500)
      check("opens with no signal", (await page.$$(".card")).length > 5); await page.setOfflineMode(false)
    }
    await page.close()
  }
} finally { await browser.close(); process.kill(-server.pid) }
console.log(problems.length ? `${problems.length} problems` : "all good")
process.exit(problems.length ? 1 : 0)
