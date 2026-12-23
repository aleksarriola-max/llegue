import { expect, test } from "vitest"
import { chain, path, standing } from "../src/engine/chain"
import { EXAMPLE, simulate } from "../src/engine/sim"

const row = (bus: boolean, id: Parameters<typeof chain>[4]["id"], days: number) => chain(EXAMPLE, bus, "fast", undefined, { id, days })
const fell = (c: ReturnType<typeof chain>) => c.links.filter((x) => x.falls).map((x) => x.id)

test("the row is what the first pay waits for, in order", () => {
  expect(path(EXAMPLE)).toEqual(["address", "permit", "road", "job"])
  expect(path({ ...EXAMPLE, drives: false })).toEqual(["job"])
  expect(path({ ...EXAMPLE, license: "convertible" })).toEqual(["address", "convert", "job"])
  expect(path({ ...EXAMPLE, workDoc: "no" })).toEqual([])
})
test("a permit three weeks late brings down everything after it, and the home", () => {
  const c = row(false, "permit", 21)
  expect(fell(c)).toEqual(["permit", "road", "job", "pay", "home"])
  expect(c.rent).toEqual({ day: 87, short: 785 })
})
test("the edge is exact: at that many days the home stands, one more and it falls", () => {
  const late = row(false, "permit", 21)
  const edge = 21 + late.spare
  expect(late.spare).toBeLessThan(0)
  expect(row(false, "permit", edge).rent).toBeNull()
  expect(row(false, "permit", edge).spare).toBe(0)
  expect(row(false, "permit", edge + 1).rent).not.toBeNull()
})
test("with a job that needs no driving the license falls alone", () => {
  const c = row(true, "permit", 21)
  expect(c.links.filter((x) => x.aside).map((x) => x.id)).toEqual(["address", "permit", "road"])
  expect(fell(c)).toEqual(["permit"])
  expect(c.rent).toBeNull()
})
test("that job can fall too, if it comes late enough", () => {
  expect(row(true, "job", 7).rent).toBeNull()
  expect(fell(row(true, "job", 70))).toEqual(["job", "pay", "home"])
})
test("doors and the simulator never disagree", () => {
  for (const id of ["address", "permit", "road", "job"] as const) for (let d = 1; d <= 42; d++) {
    const base = simulate(EXAMPLE), r = simulate(EXAMPLE, "fast", { notBefore: { [id]: base.tasks.find((x) => x.id === id)!.start! + d } }), c = row(false, id, d)
    expect(!!c.rent).toBe(r.doors.some((x) => x.id === "rent" && x.state === "missed" && x.day <= 90))
    // nothing falls behind a door that stands
    const i = c.links.findIndex((x) => x.falls), tail = c.links.slice(i).map((x) => x.falls)
    expect(tail.lastIndexOf(true) < (tail.indexOf(false) + 1 || 99)).toBe(true)
  }
})
test("the 200 futures say the same as everywhere else", () => { expect([standing(EXAMPLE, false, "fast", undefined), standing(EXAMPLE, true, "fast", undefined)]).toEqual([15, 200]); expect(standing(EXAMPLE, true, "fast", undefined, { id: "permit", days: 7 })).toBe(200) })
