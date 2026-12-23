import type { TaskId } from "../engine/rules"
import type { Door, Placed } from "../engine/sim"

export type Place = "home" | "school" | "health" | "bank" | "gov" | "market" | "legal" | "rmv" | "work"
/** Door positions. Two streets run left to right; an alley joins them. */
export const SPOT: Record<Place, { x: number; z: number; row: "front" | "back" }> = { // the same numbers as blender/street.py
  school: { x: -8.2, z: -5, row: "back" }, health: { x: -2.6, z: -5, row: "back" }, bank: { x: 2.2, z: -5, row: "back" }, gov: { x: 7.6, z: -5, row: "back" },
  home: { x: -9.4, z: 3, row: "front" }, market: { x: -4.6, z: 3, row: "front" }, legal: { x: -0.6, z: 3, row: "front" }, rmv: { x: 3.4, z: 3, row: "front" }, work: { x: 8, z: 3, row: "front" },
}
export const STREET = { front: 3.6, back: -4.5 }
const ALLEY = -7

export const WHERE: Record<TaskId, Place> = {
  address: "home", move: "home", legal: "legal", ssn: "gov", ar11: "gov", bank: "bank", health: "health", school: "school",
  wic: "market", permit: "rmv", road: "rmv", convert: "rmv", job: "work", i9: "work",
}

/** Where each deadline lives in the town. */
export const DOOR_AT: Record<Door["id"], Place> = { health: "health", i9: "work", ar11: "gov", rent: "home" }

type P = [number, number]
export function route(a: Place, b: Place): P[] {
  const A = SPOT[a], B = SPOT[b]
  const out: P[] = [[A.x, A.z], [A.x, STREET[A.row]]]
  if (A.row !== B.row) out.push([ALLEY, STREET[A.row]], [ALLEY, STREET[B.row]])
  out.push([B.x, STREET[B.row]], [B.x, B.z])
  return out
}
/** The point a fraction `f` of the way along a path. */
export function along(path: P[], f: number): { x: number; z: number; dx: number; dz: number } {
  const len = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i]![0], p[1] - path[i]![1]))
  let left = Math.max(0, Math.min(1, f)) * len.reduce((a, b) => a + b, 0)
  for (let i = 0; i < len.length; i++) {
    const [x1, z1] = path[i]!, [x2, z2] = path[i + 1]!
    if (left <= len[i]! || i === len.length - 1) {
      const k = len[i]! ? Math.min(1, left / len[i]!) : 0
      return { x: x1 + (x2 - x1) * k, z: z1 + (z2 - z1) * k, dx: x2 - x1, dz: z2 - z1 }
    }
    left -= len[i]!
  }
  return { x: path[0]![0], z: path[0]![1], dx: 0, dz: 1 }
}

export type Stop = { place: Place; from: number; to: number }
/** Where an adult is on every day: home, out on an errand, or at work on weekdays. */
export function stops(tasks: Placed[], who: 0 | 1): Stop[] {
  const out: Stop[] = [{ place: "home", from: -9, to: 0 }]
  const mine = tasks.filter((x) => x.who === who && x.start !== null && WHERE[x.id] !== "home" && x.id !== "i9").map((x) => ({ place: WHERE[x.id], day: x.id === "job" ? x.finish! : x.start! })).sort((a, b) => a.day - b.day)
  const job = tasks.find((x) => x.id === "job")
  if (who === 0 && job?.finish != null) for (let d = job.finish + 7; d < 98; d += 7) mine.push({ place: "work", day: d })
  mine.sort((a, b) => a.day - b.day)
  for (const m of mine) {
    const last = out.at(-1)!
    if (m.day - last.to > 7) out.push({ place: "home", from: last.to + 3, to: m.day - 3 })
    const stay = m.place === "work" ? 3 : 1.2
    out.push({ place: m.place, from: Math.max(m.day, out.at(-1)!.to + 0.6), to: Math.max(m.day, out.at(-1)!.to + 0.6) + stay })
  }
  out.push({ place: "home", from: out.at(-1)!.to + 3, to: 999 })
  return out
}
export function whereIs(list: Stop[], day: number) {
  for (let i = 0; i < list.length; i++) {
    const s = list[i]!
    if (day <= s.to) {
      if (day >= s.from || i === 0) return { ...along(route(s.place, s.place), 0), walking: false }
      const before = list[i - 1]!
      return { ...along(route(before.place, s.place), (day - before.to) / (s.from - before.to)), walking: true }
    }
  }
  return { ...along(route("home", "home"), 0), walking: false }
}

/** 0 in deep winter, 1 when the trees are full. Massachusetts, roughly. */
export function warmth(iso: string, day: number) {
  const date = new Date(Date.parse(iso) + day * 864e5)
  const n = (Date.UTC(2001, date.getUTCMonth(), date.getUTCDate()) - Date.UTC(2001, 0, 1)) / 864e5
  const ramp = (a: number, b: number) => Math.max(0, Math.min(1, (n - a) / (b - a)))
  return Math.min(ramp(50, 98), 1 - ramp(300, 335))
}
