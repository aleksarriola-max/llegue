import { describe, expect, it } from "vitest"
import { calendar } from "../src/engine/calendar"
import { addBusinessDays, addDays, isIso } from "../src/engine/dates"
import { RULES, SOURCES, type TaskId } from "../src/engine/rules"
import { badLuck, changes, futures, HORIZON, EXAMPLE, simulate, steps, type Profile, type Strategy } from "../src/engine/sim"

const PLANS: Strategy[] = ["fast", "safe", "kids"]
const families: Profile[] = []
for (const adults of [1, 2] as const) for (const workDoc of ["yes", "no"] as const) for (const drives of [true, false]) for (const license of ["other", "convertible"] as const)
  for (const housing of ["rent", "family"] as const) for (const kids of [[], [3], [9], [2, 12]]) families.push({ ...EXAMPLE, adults, workDoc, drives, license, housing, kids })

describe("the simulator", () => {
  it("never starts a step before the ones it waits for, in any family or plan", () => {
    for (const p of families) for (const s of PLANS) {
      const r = simulate(p, s)
      const at = new Map(r.tasks.map((x) => [x.id, x]))
      for (const x of r.tasks) {
        if (x.start === null) continue
        expect(x.start).toBeGreaterThanOrEqual(x.earliest)
        for (const n of x.needs) expect(at.get(n)!.finish).toBeLessThanOrEqual(x.start)
      }
    }
  })
  it("never suggests work or a Social Security number without a work document", () => {
    for (const p of families.filter((f) => f.workDoc !== "yes")) {
      const ids = steps(p).map((x) => x.id)
      expect(ids).toContain("legal")
      expect(ids).not.toContain("job")
      expect(ids).not.toContain("ssn")
      expect(simulate(p).firstPay).toBeNull()
    }
  })
  it("waiting for the license moves the job, the pay and the rent", () => {
    const before = simulate(EXAMPLE), after = simulate(EXAMPLE, "fast", { notBefore: { permit: 26 } })
    const d = changes(before, after)
    expect(d.moved.map((m) => m.id)).toEqual(["permit", "road", "job", "i9", "pay"])
    expect(d.newlyMissed).toEqual([{ id: "rent", day: 87, state: "missed", short: 785 }])
  })
  // An adult does one errand at a time, so putting off one that work doesn't need can bring work sooner.
  it("starting something that work waits for later never brings the first pay sooner", () => {
    for (const p of families.filter((f) => f.workDoc === "yes" && f.drives)) for (const id of ["address", "job"] as TaskId[]) {
      const a = simulate(p).firstPay!, b = simulate(p, "fast", { notBefore: { [id]: 30 } }).firstPay!
      expect(b).toBeGreaterThanOrEqual(a)
    }
  })
  it("counts money by hand the same way", () => {
    const r = simulate({ ...EXAMPLE, workDoc: "no", drives: false })
    expect(r.cash[0]).toBe(8800)
    expect(r.cash[87]).toBeCloseTo(8800 - 87 * (1300 / 30) - 3 * 1900, 5)
  })
  it("only moves a family when it can pay three rents", () => {
    const r = simulate({ ...EXAMPLE, housing: "family", drives: false, savings: 2000 })
    expect(r.moveIn).not.toBeNull()
    expect(r.cash[r.moveIn!]).toBeGreaterThanOrEqual(0)
    expect(simulate({ ...EXAMPLE, housing: "family", workDoc: "no", savings: 2000 }).moveIn).toBeNull()
  })
  it("gives the same luck every time", () => {
    expect(badLuck(EXAMPLE, "fast")).toBe(badLuck(EXAMPLE, "fast"))
    expect(badLuck({ ...EXAMPLE, savings: 0 }, "fast")).toBe(0)
    const runs = futures(EXAMPLE, "fast")
    expect(runs.filter((x) => !x.door).length / runs.length).toBe(badLuck(EXAMPLE, "fast"))
    for (const { door: x } of runs) if (x) { expect(x.state).toBe("missed"); expect(x.day).toBeLessThanOrEqual(HORIZON) }
  })
})

describe("dates and sources", () => {
  it("skips weekends and rejects days that don't exist", () => {
    expect(addBusinessDays("2027-01-08", 3)).toBe("2027-01-13")
    expect(addDays("2028-02-28", 2)).toBe("2028-03-01")
    expect(isIso("2027-02-30")).toBe(false)
  })
  it("every step has a source on https and something to bring, in both languages", () => {
    for (const r of Object.values(RULES)) {
      expect(r.sources.length).toBeGreaterThan(0)
      for (const s of r.sources) expect(SOURCES[s].url).toMatch(/^https:/)
      for (const x of [r.title, r.why, r.say, ...r.bring]) { expect(x.es).toBeTruthy(); expect(x.en).toBeTruthy() }
    }
  })
  it("makes a calendar phones accept", () => {
    const file = calendar(EXAMPLE, simulate(EXAMPLE), [{ day: "2027-02-24", title: "Escuela; vacunas, hoy" }], "es", new Date("2027-01-04T12:00:00Z"))
    for (const line of file.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
    expect(file).toContain("DTSTART;VALUE=DATE:20270224")
    expect(file).toContain("Escuela\\; vacunas\\, hoy")
    expect(file.match(/BEGIN:VEVENT/g)!.length).toBe(file.match(/END:VEVENT/g)!.length)
  })
})
