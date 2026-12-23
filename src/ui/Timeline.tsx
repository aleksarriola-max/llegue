import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { addDays, showDate } from "../engine/dates"
import { RULES, type TaskId } from "../engine/rules"
import { HORIZON, type Placed, type Profile, type Result } from "../engine/sim"
import { CARD as WORDS, DOORS } from "../engine/words"
import { money, t, type Lang, type Text } from "../i18n"
import type { Letter } from "./store"

const SPAN = 98
const CARD = 156
const ROW = 58
const SHORT: Record<string, Text> = {
  health: { es: "Seguro", en: "Insurance" }, i9: { es: "Papeles del trabajo", en: "Work papers" },
  ar11: { es: "Nueva dirección", en: "New address" }, rent: { es: "Renta", en: "Rent" }, letter: { es: "Carta", en: "Letter" },
}

/** The steps that lead to pay go on top. The base plan decides the rows, so cards slide sideways and never jump. */
function rows(tasks: Placed[], dayW: number) {
  const ends: [number, number][][] = []
  const at = new Map<TaskId, number>()
  const path: TaskId[] = ["address", "permit", "convert", "road", "job", "i9"]
  const rank = (x: Placed) => (path.includes(x.id) ? 0 : 1000) + (x.start ?? 0)
  for (const x of [...tasks].sort((a, b) => rank(a) - rank(b))) {
    const left = (x.start ?? 0) * dayW
    const right = left + Math.max(CARD, ((x.finish ?? 0) - (x.start ?? 0)) * dayW)
    let row = ends.findIndex((taken) => taken.every(([a, b]) => right + 10 <= a || left >= b + 10))
    if (row < 0) row = ends.push([]) - 1
    ends[row]!.push([left, right])
    at.set(x.id, row)
  }
  return { at, count: ends.length }
}

function DoorMark({ shut }: { shut: boolean }) {
  return (
    <svg className={"door" + (shut ? " shut" : "")} viewBox="0 0 34 44" aria-hidden>
      <path className="frame" d="M4 42V3h26v39" />
      <rect className="light" x="6" y="5" width="22" height="37" />
      <g className="leaf"><rect x="6" y="5" width="22" height="37" /><circle cx="24" cy="24" r="1.8" /></g>
    </svg>
  )
}

type Props = {
  profile: Profile; base: Result; now: Result; letters: Letter[]; lang: Lang; playing: number | null
  onMove: (id: TaskId, day: number) => void; onOpen: (id: TaskId) => void
}
export function Timeline({ profile, base, now, letters, lang, playing, onMove, onOpen }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(1100)
  useEffect(() => {
    const see = new ResizeObserver(([e]) => setWidth(e!.contentRect.width))
    see.observe(box.current!)
    return () => see.disconnect()
  }, [])
  const dayW = Math.max(9.5, width / SPAN)
  const full = dayW * SPAN
  const { at, count } = rows(base.tasks, dayW)
  const x = (day: number) => Math.min(day, HORIZON + 1) * dayW
  const top = (id: TaskId) => (at.get(id) ?? 0) * ROW + 8
  const day = (n: number) => showDate(addDays(profile.arrival, n), lang)
  const drag = useRef<{ id: TaskId; from: number; start: number; moved: boolean } | null>(null)
  const justDragged = useRef(false)

  const down = (e: PointerEvent, task: Placed) => {
    justDragged.current = false
    if (task.start === null || e.button !== 0) return
    if (e.pointerType !== "mouse" && !(e.target as Element).closest(".grip")) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: task.id, from: e.clientX, start: task.start, moved: false }
  }
  const move = (e: PointerEvent) => {
    const d = drag.current
    if (!d) return
    const by = Math.round((e.clientX - d.from) / dayW)
    if (by !== 0) d.moved = true
    if (d.moved) onMove(d.id, Math.max(0, Math.min(HORIZON, d.start + by)))
  }
  const up = () => { justDragged.current = drag.current?.moved ?? false; drag.current = null }
  const key = (e: KeyboardEvent, task: Placed) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
    if (!by || task.start === null) return
    e.preventDefault()
    onMove(task.id, Math.max(0, Math.min(HORIZON, task.start + by * (e.shiftKey ? 7 : 1))))
  }

  const seen = playing ?? HORIZON + 7
  const doors = [
    ...now.doors.filter((d) => d.day <= HORIZON).map((d) => ({ key: `${d.id}${d.day}`, kind: d.id as string, day: d.day, missed: d.state === "missed", title: t(DOORS[d.id], lang) })),
    ...letters.map((l, i) => ({ key: `l${i}`, kind: "letter", day: Math.round((Date.parse(l.day) - Date.parse(profile.arrival)) / 864e5), missed: false, title: l.title })).filter((l) => l.day >= 0 && l.day <= HORIZON),
  ].sort((a, b) => a.day - b.day)
  let lastX = -999, level = 0
  const placed = doors.map((d) => {
    level = d.day * dayW - lastX < 78 ? (level + 1) % 2 : 0
    lastX = d.day * dayW
    return { ...d, level }
  })

  // On a phone the lost door can be off screen, so the timeline goes to it.
  const firstMissed = doors.find((d) => d.missed)
  const lookAt = playing ?? firstMissed?.day ?? null
  useEffect(() => {
    if (lookAt === null || drag.current || full <= width + 1) return
    box.current?.scrollTo({ left: lookAt * dayW - width * 0.7, behavior: playing === null && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "auto" })
  }, [lookAt, playing, full, width, dayW])

  const cash = now.cash.slice(0, SPAN)
  const hi = Math.max(1, ...base.cash.slice(0, SPAN), ...cash), lo = Math.min(0, ...cash, ...base.cash.slice(0, SPAN))
  const H = 104
  const y = (v: number) => 8 + ((hi - v) / (hi - lo)) * (H - 16)
  const line = (c: number[]) => c.map((v, i) => `${i ? "L" : "M"}${(i * dayW).toFixed(1)} ${y(v).toFixed(1)}`).join("")
  const shown = cash.slice(0, Math.min(SPAN, seen + 1))
  const baseStart = new Map(base.tasks.map((b) => [b.id, b.start]))
  const low = cash.findIndex((v, i) => i <= HORIZON && v < 0)

  return (
    <div className="scroller" ref={box} tabIndex={0} role="group" aria-label={lang === "es" ? "Línea de 90 días. Se mueve hacia los lados." : "90-day timeline. Scrolls sideways."}>
      <div className="line" style={{ width: full }}>
        <div className="ruler" aria-hidden>
          {Array.from({ length: 13 }, (_, w) => <span key={w} style={{ left: w * 7 * dayW }}>{day(w * 7)}</span>)}
        </div>
        <ul className="doors" aria-label={lang === "es" ? "Plazos" : "Deadlines"}>
          {placed.map((d) => {
            const shut = d.missed && d.day <= seen
            return (
              <li key={d.key} className={`l${d.level}` + (shut ? " missed" : "")} style={{ left: d.day * dayW }} title={d.title}>
                <span className="doorname"><b>{t(SHORT[d.kind]!, lang)}</b> {day(d.day)}</span>
                <DoorMark shut={shut} />
                <span className="sr">{shut ? (lang === "es" ? "Perdido" : "Missed") : ""}</span>
              </li>
            )
          })}
        </ul>
        <div className="cards" style={{ height: count * ROW + 14 }}>
          <svg className="cables" width={full} height={count * ROW + 14} aria-hidden>
            {now.tasks.flatMap((task) => task.needs.map((n) => {
              const from = now.tasks.find((k) => k.id === n)
              if (!from || from.finish === null || task.start === null || from.finish > HORIZON) return null
              const x1 = x(from.finish), y1 = top(n) + 46, x2 = x(task.start) + 3, y2 = top(task.id) + 22
              const gap = Math.max(0, x2 - x1)
              const sag = Math.max(5, 34 - gap / 3) // a long wait pulls the cable tight
              const pushed = (baseStart.get(task.id) ?? 0) < task.start
              return <path key={n + task.id} className={pushed ? "pushed" : ""} d={`M${x1} ${y1}C${x1} ${y1 + sag} ${x2 - 30} ${y2 + sag / 3} ${x2} ${y2}`} />
            }))}
          </svg>
          {now.tasks.map((task) => {
            const was = baseStart.get(task.id) ?? null
            const lost = task.start === null
            const start = task.start ?? was ?? 0
            const late = !lost && was !== null && start > was
            const title = t(WORDS[task.id], lang)
            const when = lost ? (lang === "es" ? "sin hacer" : "not done") : start > HORIZON ? (lang === "es" ? "después del día 90" : "after day 90") : day(start)
            return (
              <div key={task.id}>
                {late && <i className="ghost" style={{ left: x(was!), top: top(task.id) }} />}
                <button
                  className={`card ${RULES[task.id].area}` + (late ? " late" : "") + (lost && start <= seen ? " lost" : "")}
                  style={{ left: Math.min(x(start), full - CARD), top: top(task.id), width: CARD }}
                  onPointerDown={(e) => down(e, task)} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
                  onKeyDown={(e) => key(e, task)}
                  onClick={() => { if (!justDragged.current) onOpen(task.id); justDragged.current = false }}
                  aria-label={`${title} ${when}. ${lang === "es" ? "Flechas para mover, Enter para abrir." : "Arrow keys to move, Enter to open."}`}
                >
                  <b>{title}</b>{" "}
                  <span>{when}</span>
                  <i className="grip" aria-hidden />
                </button>
                {!lost && <i className={"bar " + RULES[task.id].area} style={{ left: x(start), top: top(task.id) + 45, width: Math.max(4, x(task.finish!) - x(start)) }} />}
              </div>
            )
          })}
        </div>
        <div className="cash">
          <svg width={full} height={H} role="img" aria-label={(lang === "es" ? "Dinero de la familia. Punto más bajo: " : "Family money. Lowest point: ") + money(Math.min(...now.cash.slice(0, HORIZON + 1)))}>
            <defs><clipPath id="above"><rect width={full} height={y(0)} /></clipPath><clipPath id="below"><rect y={y(0)} width={full} height={H} /></clipPath></defs>
            <path className="before" d={line(base.cash.slice(0, SPAN))} />
            {(["above", "below"] as const).map((side) => <path key={side} className={side} clipPath={`url(#${side})`} d={`${line(shown)}L${(shown.length - 1) * dayW} ${y(0)}L0 ${y(0)}Z`} />)}
            <line x1="0" x2={full} y1={y(0)} y2={y(0)} />
            {now.firstPay !== null && now.firstPay <= HORIZON && <g className="pay"><circle cx={x(now.firstPay)} cy={y(now.cash[now.firstPay]!)} r="5" /><text x={x(now.firstPay) - 9} y={Math.max(16, y(now.cash[now.firstPay]!) - 8)} textAnchor="end">{lang === "es" ? "primer pago" : "first pay"} {day(now.firstPay)}</text></g>}
          </svg>
          <span className="cashlabel">{lang === "es" ? "Dinero de la familia" : "Family money"}: {money(cash[0]!)}{low >= 0 && low <= seen ? (lang === "es" ? `. Se acaba el ${day(low)}` : `. Runs out ${day(low)}`) : ""}</span>
        </div>
        {playing !== null && <i className="hand" style={{ left: playing * dayW }}><b>{day(playing)}</b></i>}
      </div>
    </div>
  )
}
