import { describe, expect, it } from "vitest"
import { SOURCES } from "../src/engine/rules"
import { EXAMPLE, HORIZON, simulate, type Profile } from "../src/engine/sim"
import { allPaths, EVENTS, judge, livedEdits, nextEvent, placeOf, type Picks } from "../src/engine/story"
import { route, SPOT, stops, warmth, whereIs, type Place } from "../src/town/map"

const liveAll = (p: Profile, pick: 0 | 1) => {
  let picks: Picks = {}, day = 1
  const seen: string[] = [], days: number[] = []
  for (;;) {
    const r = simulate(p, "fast", livedEdits(p, picks, "fast"))
    const next = nextEvent(p, r, picks, day)
    if (!next) return { seen, days, picks, r }
    seen.push(next.event.id); days.push(next.day)
    picks = { ...picks, [next.event.id]: pick }
    day = next.day
  }
}
describe("living the 90 days", () => {
  it("good answers open every door and bad ones shut two", () => {
    const good = liveAll(EXAMPLE, 0), bad = liveAll(EXAMPLE, 1)
    expect(good.seen).toEqual(["letter", "exam", "notario", "offer"])
    expect(bad.seen).toEqual(["letter", "exam", "notario", "offer", "rent"])
    expect(judge(good.picks, good.r).missed).toBe(0)
    expect(judge(bad.picks, bad.r).missed).toBe(2)
  })
  it("ranks every path, best first", () => {
    const all = allPaths(EXAMPLE, "fast")
    expect(all.length).toBe(24)
    const good = liveAll(EXAMPLE, 0), bad = liveAll(EXAMPLE, 1)
    expect(placeOf(judge(good.picks, good.r), all)).toBe(1)
    expect(placeOf(judge(bad.picks, bad.r), all)).toBe(24)
  })
  it("ends for every kind of family, with days in order", () => {
    for (const adults of [1, 2] as const) for (const workDoc of ["yes", "no"] as const) for (const drives of [true, false]) for (const housing of ["rent", "family"] as const) for (const savings of [0, 5000, 30000]) for (const pick of [0, 1] as const) {
      const { days, seen } = liveAll({ ...EXAMPLE, adults, workDoc, drives, housing, savings }, pick)
      expect(days).toEqual([...days].sort((a, b) => a - b))
      expect(days.every((d) => d <= HORIZON)).toBe(true)
      if (workDoc === "no") expect(seen).not.toContain("offer")
    }
  })
  it("help with the rent covers the rent", () => {
    const picks: Picks = { letter: 0, exam: 0, notario: 0, offer: 1, rent: 0 }
    expect(judge(picks, simulate(EXAMPLE, "fast", livedEdits(EXAMPLE, picks, "fast"))).missed).toBe(0)
  })
  it("every surprise teaches something with a source", () => {
    for (const e of EVENTS) { expect(SOURCES[e.source].url).toMatch(/^https:/); expect(e.truth.es && e.truth.en).toBeTruthy() }
  })
})
describe("the town", () => {
  it("takes people to every door and never loses them", () => {
    for (const a of Object.keys(SPOT) as Place[]) for (const b of Object.keys(SPOT) as Place[]) {
      const path = route(a, b)
      expect(path[0]).toEqual([SPOT[a].x, SPOT[a].z])
      expect(path.at(-1)).toEqual([SPOT[b].x, SPOT[b].z])
    }
    for (const who of [0, 1] as const) {
      const list = stops(simulate(EXAMPLE).tasks, who)
      for (let d = 0; d <= 95; d += 0.1) { const p = whereIs(list, d); expect(Math.abs(p.x) < 14 && Math.abs(p.z) < 9).toBe(true) }
    }
  })
  it("has snow in January and leaves in April", () => {
    expect(warmth("2027-01-04", 0)).toBe(0)
    expect(warmth("2027-01-04", 92)).toBeGreaterThan(0.8)
    expect(warmth("2027-07-01", 0)).toBe(1)
  })
})
