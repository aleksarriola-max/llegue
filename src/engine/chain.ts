import type { TaskId } from "./rules"
import { badLuck, HORIZON, simulate, type Edits, type Profile, type Result, type Strategy } from "./sim"

export type LinkId = TaskId | "pay" | "home"
/** One door of the row. `aside`: nobody waits for it any more. */
export type Link = { id: LinkId; day: number | null; was: number | null; falls: boolean; aside: boolean }
export type Push = { id: TaskId; days: number }
export type Chain = {
  links: Link[]
  rent: { day: number; short: number } | null // the rent that isn't paid, if any
  spare: number // how many more days it could slip before the rent is lost; negative: how many it is over
}

const need = (r: Result, id: TaskId) => r.tasks.find((x) => x.id === id)
const lost = (r: Result) => r.doors.find((d) => d.id === "rent" && d.state === "missed" && d.day <= HORIZON) ?? null
const day = (r: Result, id: LinkId) => (id === "pay" ? r.firstPay : id === "home" ? null : need(r, id)?.start ?? null)

/** What has to happen, one thing after another, before the first pay. Empty if no pay can come. */
export function path(p: Profile, takes?: Edits["takes"]): TaskId[] {
  const r = simulate(p, "fast", { takes }), out: TaskId[] = []
  for (let at: TaskId | undefined = p.workDoc === "yes" ? "job" : undefined; at; at = need(r, at)!.needs[0]) out.unshift(at)
  return out
}

/** The same plan with one errand started `days` later. */
const slipped = (p: Profile, s: Strategy, takes: Edits["takes"], push: Push, base: Result) =>
  simulate(p, s, { takes, notBefore: { [push.id]: (need(base, push.id)?.start ?? 0) + push.days } })

/**
 * The row of doors: every errand holds up the next, and the last door is the family's home.
 * A door falls when its day really moves, and the home when a rent can't be paid. The simulator decides, nothing here does.
 */
export function chain(asked: Profile, noDriving: boolean, strategy: Strategy, takes: Edits["takes"], push: Push): Chain {
  const p = noDriving ? { ...asked, drives: false } : asked, base = simulate(p, strategy, { takes }), now = slipped(p, strategy, takes, push, base)
  const waits = path(p, takes), rent = lost(now)
  const links: Link[] = [...path(asked, takes), "pay" as const, "home" as const].map((id) => {
    const aside = id !== "pay" && id !== "home" && !waits.includes(id), was = day(base, id), then = day(now, id)
    return { id, aside, was, day: id === "home" ? rent?.day ?? null : then, falls: id === "home" ? !!rent : id === push.id || (!aside && was !== null && (then === null || then > was)) }
  })
  // how far from the edge: one day at a time until the rent answers differently
  let spare = 0
  if (rent) { spare = -1; while (spare > -push.days && lost(slipped(p, strategy, takes, { ...push, days: push.days + spare }, base))) spare-- }
  else while (spare < HORIZON && !lost(slipped(p, strategy, takes, { ...push, days: push.days + spare + 1 }, base))) spare++
  return { links, rent: rent && { day: rent.day, short: rent.short! }, spare }
}

/** Of 200 futures with appointments that run early or late, on top of that one delay, the ones that make every deadline. */
export function standing(asked: Profile, noDriving: boolean, strategy: Strategy, takes: Edits["takes"], push?: Push) {
  const p = noDriving ? { ...asked, drives: false } : asked, start = push && need(simulate(p, strategy, { takes }), push.id)?.start
  return Math.round(badLuck(p, strategy, { takes, ...(push && start != null ? { notBefore: { [push.id]: start + push.days } } : {}) }) * 200)
}
