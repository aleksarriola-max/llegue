import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { RULES, type TaskId } from "../engine/rules"
import { HORIZON, type Profile, type Result } from "../engine/sim"
import { t, type Lang, type Text } from "../i18n"
import { isMuted, setMuted, wake } from "../town/sound"
import { stops, WHERE, type Place } from "../town/map"
import { STAGE } from "../town/stage"
import type { Act, Look, TownScene } from "../town/scene"
import { canPush, doorName } from "./Row"

const NAMES: Record<Place, Text> = {
  home: { es: "Casa", en: "Home" }, school: { es: "Escuela", en: "School" }, health: { es: "Seguro médico", en: "Insurance" },
  bank: { es: "Banco", en: "Bank" }, gov: { es: "Seguro Social", en: "Social Security" }, market: { es: "Comida (WIC)", en: "Food (WIC)" },
  legal: { es: "Ayuda legal", en: "Legal help" }, rmv: { es: "Licencia (RMV)", en: "License (RMV)" }, work: { es: "Trabajo", en: "Work" },
}

function lookOf(p: Profile, r: Result, doors: Look["doors"]): Look {
  const open: Look["open"] = { home: 0 }, shut: Look["shut"] = {}
  for (const x of r.tasks) {
    const place = WHERE[x.id], day = x.id === "job" ? x.finish : x.start
    if (day !== null && place !== "home") open[place] = Math.min(open[place] ?? 999, day)
  }
  const missed = (id: string) => r.doors.find((d) => d.id === id && d.state === "missed" && d.day <= HORIZON)
  const health = missed("health"), i9 = missed("i9"), rent = missed("rent")
  if (health) shut.health = health.day
  if (i9) shut.work = i9.day
  if (rent) shut.home = rent.day
  const license = r.tasks.find((x) => x.id === "road" || x.id === "convert")
  return {
    arrival: p.arrival, adults: (p.adults === 2 ? [0, 1] as const : [0] as const).map((w) => stops(r.tasks, w)),
    kids: Math.min(4, p.kids.length), schoolFrom: r.tasks.find((x) => x.id === "school")?.finish ?? null,
    doors, open, shut, broke: rent?.day ?? null, car: license?.finish ?? null,
  }
}

type Props = { living: boolean; profile: Profile; result: Result; day: number; act: Act; street: Look["doors"]; onDoor: (id: string) => void; onFall: (id: string) => void; onQuiet: () => void; date: (day: number) => string; lang: Lang; onOpen: (id: TaskId) => void; children: ReactNode }
/** The family's town. It draws the simulation and decides nothing, so the page works the same without it. */
export function Town({ living, profile, result, day, act, street, onDoor, onFall, onQuiet, date, lang, onOpen, children }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null)
  const labels = useRef<Partial<Record<Place, HTMLButtonElement | null>>>({})
  const plates = useRef<(HTMLButtonElement | null)[]>([])
  const [quiet, setQuiet] = useState(isMuted)
  const [scene, setScene] = useState<TownScene | null>(null)
  const look = useMemo(() => lookOf(profile, result, street), [profile, result, street])
  useEffect(() => {
    let made: TownScene | null = null, left = false
    import("../town/scene").then(async ({ createScene, loadTown }) => {
      const parts = await loadTown((part) => box.current?.style.setProperty("--loaded", String(part)))
      if (left || !canvas.current) return
      try { made = createScene(canvas.current, matchMedia("(prefers-reduced-motion: reduce)").matches, parts) } catch { return box.current?.classList.add("flat") }
      made.onFrame((project, gloom, doors) => {
        doors.forEach((d, i) => { const el = plates.current[i]; if (!el) return; el.style.transform = `translate(${d.x.toFixed(1)}px, ${d.y.toFixed(1)}px) translate(-50%, -100%)`; el.classList.toggle("down", d.down) })
        box.current?.classList.toggle("dusk", gloom > 0.5)
        for (const [name, el] of Object.entries(labels.current) as [Place, HTMLButtonElement | null][]) {
          if (!el) continue
          const p = project(name)
          el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)`
        }
      })
      Object.assign(window, { llegueTown: made.info, llegueFilm: made })
      setScene(made)
    }).catch(() => box.current?.classList.add("flat"))
    return () => { left = true; made?.dispose() }
  }, [])
  useEffect(() => scene?.setLook(look), [scene, look])
  useEffect(() => scene?.setDay(day), [scene, day])
  useEffect(() => scene?.onRow(onFall, onQuiet))
  useEffect(() => scene?.setAct(act, living), [scene, act, living])

  const row = act && "row" in act ? act.row : null
  const here = act && "event" in act ? STAGE[act.event].ask.place : null
  const used = [...new Set(result.tasks.map((x) => x.id).map((id) => WHERE[id]))]
  return (
    <div className={"town" + (scene ? " ready" : "") + (act ? " near" : "") + (living ? " living" : "")} ref={box}>
      <canvas ref={canvas} aria-hidden onClick={(e) => { const b = e.currentTarget.getBoundingClientRect(), i = row ? scene?.doorAt(e.clientX - b.left, e.clientY - b.top) : null, hit = i != null ? row!.links[i] : undefined; if (hit && canPush(hit)) onDoor(hit.id) }} />
      <div className="signs">
        {used.map((name) => {
          const first = result.tasks.find((x) => WHERE[x.id] === name) !
          const shut = look.shut[name] !== undefined && day >= look.shut[name]
          const busy = result.tasks.some((x) => WHERE[x.id] === name && x.start !== null && day >= x.start && day < x.start + 4)
          return (
            <button key={name} ref={(el) => { labels.current[name] = el }} className={(shut ? "shut" : busy ? "busy" : "") + (here === name ? " here" : "")}
              onClick={() => onOpen(first.id)} title={t(RULES[first.id].title, lang)}>{t(NAMES[name], lang)}</button>
          )
        })}
      </div>
      {row && <div className="plates">
        {row.links.map((x, i) => (
          <button key={x.id} style={{ zIndex: row.links.length - i }} ref={(el) => { plates.current[i] = el }} disabled={!canPush(x) || row.go} className={(x.id === row.push ? "chosen" : "") + (x.aside ? " aside" : "")} onClick={() => onDoor(x.id)}>
            <b>{doorName(x.id, lang)}</b>{x.aside ? <span>{lang === "es" ? "puede esperar" : "can wait"}</span> : x.day !== null && x.id !== "home" ? <span>{date(x.day)}</span> : null}</button>
        ))}
      </div>}
      <button className="mute" aria-pressed={quiet} onClick={() => { setMuted(!quiet); setQuiet(!quiet); wake() }} aria-label={lang === "es" ? "Silenciar" : "Mute"}><svg viewBox="0 0 24 24" aria-hidden><path d="M4 9v6h4l5 4V5L8 9z" />{quiet ? <path className="l" d="M16.5 9.5l5 5m0-5l-5 5" /> : <path className="l" d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11" />}</svg></button>
      {children}
    </div>
  )
}
