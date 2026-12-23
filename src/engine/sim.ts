import { addBusinessDays, addDays, daysBetween } from "./dates"
import { GUESS, OFFICIAL, type TaskId } from "./rules"

export type Profile = {
  arrival: string
  adults: 1 | 2
  kids: number[]
  workDoc: "yes" | "no" | "unsure"
  drives: boolean
  license: "none" | "convertible" | "other"
  housing: "rent" | "family"
  rent: number
  living: number // every other cost of a month
  savings: number
  pay: number // a month
}

export type Strategy = "fast" | "safe" | "kids"
export type Edits = { notBefore?: Partial<Record<TaskId, number>>; takes?: Partial<Record<TaskId, number>>; nothing?: boolean
  more?: Partial<Record<TaskId, number>> // days lost on top of `takes`
  cash?: { day: number; amount: number }[]
  offer?: { day: number; pay: number } // a job that needs no driving
}

export type Placed = {
  id: TaskId
  who: 0 | 1
  needs: TaskId[]
  start: number | null
  finish: number | null
  earliest: number
}
export type Door = {
  id: "health" | "i9" | "ar11" | "rent"
  day: number
  state: "made" | "missed"
  short?: number
}
export type Result = {
  tasks: Placed[]
  doors: Door[]
  cash: number[]
  firstPay: number | null
  settled: number | null
  fees: number
  moveIn: number | null
  schoolDaysLost: number
}

export const HORIZON = 90
const FAR = 240
const OFFER_STARTS_IN = 3

export function healthWindow(arrival: string) {
  const own = addDays(arrival, OFFICIAL.healthWindowDays)
  const open = OFFICIAL.openEnrollment
  return arrival <= open.to && open.to > own ? open.to : own
}

/** Which steps this family has, who does them and what each one waits for. */
export function steps(p: Profile): { id: TaskId; who: 0 | 1; needs: TaskId[]; earliest: number }[] {
  const helper = (p.adults === 2 ? 1 : 0) as 0 | 1
  const out: { id: TaskId; who: 0 | 1; needs: TaskId[]; earliest: number }[] = []
  const add = (id: TaskId, who: 0 | 1, needs: TaskId[] = [], earliest = 0) => out.push({ id, who, needs, earliest })
  const works = p.workDoc === "yes"
  add("address", 0)
  if (!works) add("legal", 0)
  add("health", helper)
  if (p.kids.some((age) => age >= 5 && age < 18)) add("school", helper)
  if (p.kids.some((age) => age < 5)) add("wic", helper, ["address"])
  add("bank", helper, ["address"])
  if (works) add("ssn", 0, [], OFFICIAL.ssnWaitDays)
  let car: TaskId | null = null
  if (p.drives && p.license === "convertible") {
    add("convert", 0, ["address"])
    car = "convert"
  } else if (p.drives) {
    add("permit", 0, ["address"])
    add("road", 0, ["permit"])
    car = "road"
  }
  if (works) {
    add("job", 0, car ? [car] : [])
    add("i9", 0, ["job"])
  }
  if (p.housing === "family") {
    add("move", 0, works ? ["job"] : [])
    add("ar11", helper, ["move"])
  }
  return out
}

const ORDER: Record<Strategy, TaskId[]> = {
  fast: ["i9", "ar11", "address", "job", "permit", "convert", "road", "ssn", "bank", "legal", "health", "school", "wic", "move"],
  safe: ["i9", "ar11", "legal", "health", "address", "school", "wic", "ssn", "permit", "convert", "road", "job", "bank", "move"],
  kids: ["i9", "ar11", "school", "address", "wic", "health", "legal", "ssn", "permit", "convert", "road", "job", "bank", "move"],
}
/** Days an adult rests between errands. The safe plan leaves room for a bad week. */
const GAP: Record<Strategy, number> = { fast: 1, safe: 4, kids: 2 }

const FEES: Partial<Record<TaskId, number>> = {
  permit: OFFICIAL.feePermit,
  road: OFFICIAL.feeRoadTest + OFFICIAL.feeLicense,
  convert: OFFICIAL.feeConvert,
}

/**
 * Lives the days one by one. An adult can begin one errand at a time, a step waits for the
 * steps before it, and money moves on the day it would really move.
 */
export function simulate(p: Profile, strategy: Strategy = "fast", edits: Edits = {}, until = FAR): Result {
  const plan = steps(p)
  const tasks = new Map<TaskId, Placed>(plan.map((s) => [s.id, { ...s, start: null, finish: null }]))
  const free = [0, 0]
  const doors: Door[] = []
  const cash: number[] = []
  let balance = p.savings
  let fees = 0
  let moveIn: number | null = null
  let renting = p.housing === "rent"
  let wage = p.pay
  const takes = (id: TaskId) => (edits.takes?.[id] ?? GUESS[id]) + (edits.more?.[id] ?? 0)
  const jobStart = () => tasks.get("job")?.finish ?? null
  const firstPay = () => (jobStart() === null ? null : jobStart()! + GUESS.firstPayAfter)

  for (let day = 0; day <= until; day++) {
    const date = addDays(p.arrival, day)
    const paid = firstPay()
    if (paid !== null && day >= paid && (day - paid) % 14 === 0) balance += (wage * 12) / 26
    if (day > 0) balance -= p.living / 30
    for (const c of edits.cash ?? []) if (c.day === day) balance += c.amount
    const job = tasks.get("job")
    if (edits.offer?.day === day && job?.start === null) {
      job.start = day
      job.finish = day + OFFER_STARTS_IN
      wage = edits.offer.pay
    }
    if (renting && day > 0 && date.endsWith("-01") && moveIn !== day) {
      const short = p.rent - balance
      doors.push({ id: "rent", day, state: short > 0.5 ? "missed" : "made", ...(short > 0.5 ? { short: Math.round(short) } : {}) })
      balance -= p.rent
    }
    if (!edits.nothing) {
      for (const id of ORDER[strategy]) {
        const task = tasks.get(id)
        if (!task || task.start !== null) continue
        const ready =
          day >= task.earliest &&
          day >= (edits.notBefore?.[id] ?? 0) &&
          task.needs.every((n) => tasks.get(n)!.finish !== null && tasks.get(n)!.finish! <= day)
        if (!ready) continue
        const urgent = id === "i9" || id === "ar11" // too quick to need a free day
        if (!urgent && free[task.who]! > day) continue
        if (id === "move") {
          const upfront = p.rent * OFFICIAL.moveInRents
          if (balance < upfront) continue
          balance -= upfront
          moveIn = day
          renting = true
        }
        task.start = day
        task.finish = day + takes(id)
        if (!urgent) free[task.who] = day + GAP[strategy]
        const fee = FEES[id] ?? 0
        balance -= fee
        fees += fee
      }
    }
    cash.push(balance)
  }

  const close = (id: Door["id"], day: number, done: number | null) =>
    doors.push({ id, day, state: done !== null && done <= day ? "made" : "missed" })
  close("health", daysBetween(p.arrival, healthWindow(p.arrival)), tasks.get("health")!.finish)
  const job = jobStart()
  if (job !== null) {
    const limit = addBusinessDays(addDays(p.arrival, job), OFFICIAL.i9BusinessDays)
    close("i9", daysBetween(p.arrival, limit), tasks.get("i9")!.finish)
  }
  const moved = tasks.get("move")?.finish ?? null
  if (moved !== null) close("ar11", moved + OFFICIAL.addressChangeDays, tasks.get("ar11")!.finish)

  const must = [...tasks.values()].filter((x) => x.id !== "move" && x.id !== "ar11")
  const ends = must.map((x) => x.finish)
  const pay = firstPay()
  const needsPay = p.workDoc === "yes"
  const settled =
    ends.some((e) => e === null) || (needsPay && pay === null) ? null : Math.max(...(ends as number[]), pay ?? 0)

  const school = tasks.get("school")
  let schoolDaysLost = 0
  if (school) {
    for (let d = 0; d < Math.min(school.finish ?? HORIZON, HORIZON); d++) {
      if (new Date(addDays(p.arrival, d)).getUTCDay() % 6 !== 0) schoolDaysLost++
    }
  }
  return {
    tasks: [...tasks.values()],
    doors: doors.sort((a, b) => a.day - b.day),
    cash, firstPay: pay, settled, fees, moveIn, schoolDaysLost,
  }
}

export type Change = { id: TaskId | "pay"; from: number | null; to: number | null }
/** What moved between two futures, in the order it would happen. */
export function changes(before: Result, after: Result): { moved: Change[]; newlyMissed: Door[]; saved: Door[] } {
  const was = new Map(before.tasks.map((x) => [x.id, x]))
  const moved: Change[] = after.tasks
    .filter((x) => was.has(x.id) && was.get(x.id)!.start !== x.start)
    .map((x) => ({ id: x.id, from: was.get(x.id)!.start, to: x.start }))
  if (before.firstPay !== after.firstPay) moved.push({ id: "pay", from: before.firstPay, to: after.firstPay })
  moved.sort((a, b) => (a.to ?? 999) - (b.to ?? 999))
  const missed = (r: Result) => r.doors.filter((d) => d.state === "missed" && d.day <= HORIZON)
  const key = (d: Door) => (d.id === "rent" ? `rent${d.day}` : d.id)
  const old = new Set(missed(before).map(key))
  const now = new Set(missed(after).map(key))
  return {
    moved,
    newlyMissed: missed(after).filter((d) => !old.has(key(d))),
    saved: missed(before).filter((d) => !now.has(key(d))),
  }
}

/** An invented family. It is the example a visitor sees first. */
export const EXAMPLE: Profile = {
  arrival: "2027-01-04", adults: 2, kids: [4, 9], workDoc: "yes", drives: true, license: "other",
  housing: "rent", rent: 1900, living: 1300, savings: 8800, pay: 3600,
}

/** A small repeatable random source, so everyone sees the same number. */
function dice(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296
  }
}

/** Runs the same plan with appointments that come early or late (0.7 to 2 times our guess). `door` is the first one that closes, `late` the errand that slipped the most. */
export type Future = { door: Door | null; late: { id: TaskId; days: number } | null; pay: number | null }
export function futures(p: Profile, strategy: Strategy, edits: Edits = {}, runs = 200): Future[] {
  const roll = dice(90)
  return Array.from({ length: runs }, () => {
    const takes: Edits["takes"] = {}
    for (const { id } of steps(p)) takes[id] = Math.max(1, Math.round((edits.takes?.[id] ?? GUESS[id]) * (0.7 + roll() * 1.3)))
    const r = simulate(p, strategy, { ...edits, takes }, HORIZON + 1)
    let late: Future["late"] = null
    for (const { id } of steps(p)) { const days = takes[id]! - (edits.takes?.[id] ?? GUESS[id]); if (days > (late?.days ?? 0)) late = { id, days } }
    return { door: r.doors.find((d) => d.state === "missed" && d.day <= HORIZON) ?? null, late, pay: r.firstPay }
  })
}
/** The share of those runs where every deadline is met. */
export const badLuck = (p: Profile, strategy: Strategy, edits: Edits = {}, runs = 200) => futures(p, strategy, edits, runs).filter((x) => !x.door).length / runs

/** Most errands begun in any seven days. */
export const busiestWeek = (r: Result) =>
  Math.max(0, ...Array.from({ length: HORIZON }, (_, d) => r.tasks.filter((x) => x.start !== null && x.start >= d && x.start < d + 7).length))
