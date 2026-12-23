import { addDays } from "../src/engine/dates"
import { healthWindow, HORIZON, simulate } from "../src/engine/sim"
import { readLetter } from "../src/letters/read"
import type { Case } from "./letters"
import { DECISIONS, PROFILES, profileOf } from "./profiles"

export function scoreProfiles() {
  return PROFILES.map((c) => {
    const p = profileOf(c)
    const r = simulate(p)
    const at = new Map(r.tasks.map((x) => [x.id, x]))
    const wrong: string[] = []
    for (const id of c.has) if (!at.has(id)) wrong.push(`missing ${id}`)
    for (const id of c.hasnt) if (at.has(id)) wrong.push(`extra ${id}`)
    if (healthWindow(p.arrival) !== c.health) wrong.push(`health ${healthWindow(p.arrival)}`)
    for (const [a, b] of c.order) {
      const first = at.get(a)?.finish, then = at.get(b)?.start
      if (first == null || then == null || first > then) wrong.push(`${b} before ${a}`)
    }
    return { name: c.name, wrong }
  })
}
export function scoreDecisions() {
  return DECISIONS.map((c) => {
    const p = profileOf({ p: c.p } as never)
    const r = simulate(p, "fast", c.wait === "nothing" ? { nothing: true } : { notBefore: { [c.wait[0]]: c.wait[1] } })
    const lost = r.doors.filter((d) => d.state === "missed" && d.day <= HORIZON)
    const ok = c.closes === null ? lost.length === 0 : lost.some((d) => d.id === c.closes && addDays(p.arrival, d.day) === c.on)
    return { name: c.name, ok, lost: lost.map((d) => `${d.id} ${addDays(p.arrival, d.day)}`).join(", ") || "nothing" }
  })
}
export function scoreLetters(set: Case[]) {
  const rows = set.map((c) => {
    const r = readLetter(c.text)
    const got = r.deadline?.day ?? null
    return { name: c.name, want: c.day, got, day: got === c.day, kind: r.kind === c.kind, shown: r.others.some((o) => o.day === c.day) }
  })
  return { rows, days: rows.filter((x) => x.day).length, kinds: rows.filter((x) => x.kind).length, missed: rows.filter((x) => !x.day && x.got === null).length, wrong: rows.filter((x) => !x.day && x.got !== null).length }
}

