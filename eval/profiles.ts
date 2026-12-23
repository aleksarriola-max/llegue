import type { TaskId } from "../src/engine/rules"
import { EXAMPLE, type Profile } from "../src/engine/sim"

/** 20 invented families. What each one should see was worked out by hand from the official pages, not from the program. */
type Case = { name: string; p: Partial<Profile>; has: TaskId[]; hasnt: TaskId[]; health: string; order: [TaskId, TaskId][] }
const base = EXAMPLE
export const profileOf = (c: Case): Profile => ({ ...base, ...c.p })
const car: [TaskId, TaskId][] = [["address", "permit"], ["permit", "road"], ["road", "job"], ["job", "i9"]]
export const PROFILES: Case[] = [
  { name: "the example", p: {}, has: ["ssn", "permit", "road", "school", "wic", "i9"], hasnt: ["convert", "legal", "move", "ar11"], health: "2027-03-05", order: car },
  { name: "arrived before Christmas", p: { arrival: "2026-12-20" }, has: ["health"], hasnt: ["legal"], health: "2027-02-18", order: car },
  { name: "arrived when enrollment opened", p: { arrival: "2026-10-23" }, has: ["health"], hasnt: [], health: "2027-01-23", order: car },
  { name: "arrived November 24", p: { arrival: "2026-11-24" }, has: ["health"], hasnt: [], health: "2027-01-23", order: car },
  { name: "arrived November 25", p: { arrival: "2026-11-25" }, has: ["health"], hasnt: [], health: "2027-01-24", order: car },
  { name: "spring arrival", p: { arrival: "2027-04-10" }, has: ["health"], hasnt: [], health: "2027-06-09", order: car },
  { name: "alone, no kids", p: { adults: 1, kids: [] }, has: ["ssn", "job"], hasnt: ["school", "wic"], health: "2027-03-05", order: car },
  { name: "only a baby", p: { kids: [1] }, has: ["wic"], hasnt: ["school"], health: "2027-03-05", order: [["address", "wic"]] },
  { name: "only teenagers", p: { kids: [13, 16] }, has: ["school"], hasnt: ["wic"], health: "2027-03-05", order: car },
  { name: "turning five", p: { kids: [5] }, has: ["school"], hasnt: ["wic"], health: "2027-03-05", order: car },
  { name: "adult son", p: { kids: [18] }, has: ["ssn"], hasnt: ["school", "wic"], health: "2027-03-05", order: car },
  { name: "no work document", p: { workDoc: "no" }, has: ["legal", "permit", "school"], hasnt: ["ssn", "job", "i9"], health: "2027-03-05", order: [["address", "permit"], ["permit", "road"]] },
  { name: "not sure about work", p: { workDoc: "unsure" }, has: ["legal"], hasnt: ["ssn", "job", "i9"], health: "2027-03-05", order: [["address", "permit"]] },
  { name: "license that transfers", p: { license: "convertible" }, has: ["convert"], hasnt: ["permit", "road"], health: "2027-03-05", order: [["address", "convert"], ["convert", "job"]] },
  { name: "never drove", p: { license: "none" }, has: ["permit", "road"], hasnt: ["convert"], health: "2027-03-05", order: car },
  { name: "takes the bus", p: { drives: false }, has: ["job", "i9"], hasnt: ["permit", "road", "convert"], health: "2027-03-05", order: [["job", "i9"]] },
  { name: "staying with a cousin", p: { housing: "family", drives: false, savings: 9000 }, has: ["move", "ar11"], hasnt: ["permit"], health: "2027-03-05", order: [["job", "move"], ["move", "ar11"]] },
  { name: "with a cousin, no work document", p: { housing: "family", workDoc: "no", savings: 9000 }, has: ["legal", "move", "ar11"], hasnt: ["job", "ssn"], health: "2027-03-05", order: [["move", "ar11"]] },
  { name: "single mother, transfer", p: { adults: 1, kids: [3, 7], license: "convertible" }, has: ["convert", "school", "wic"], hasnt: ["permit"], health: "2027-03-05", order: [["address", "wic"], ["convert", "job"]] },
  { name: "leap year window", p: { arrival: "2028-01-10" }, has: ["health"], hasnt: [], health: "2028-03-10", order: car },
]

/** One decision each. `closes` is the door that decision should shut, or null when nothing should be lost. */
export const DECISIONS: { name: string; p: Partial<Profile>; wait: [TaskId, number] | "nothing"; closes: "rent" | "health" | null; on?: string }[] = [
  { name: "start the permit on time", p: {}, wait: ["permit", 5], closes: null },
  { name: "wait one week for the permit", p: {}, wait: ["permit", 12], closes: "rent", on: "2027-04-01" },
  { name: "wait three weeks for the permit", p: {}, wait: ["permit", 26], closes: "rent", on: "2027-04-01" },
  { name: "wait three weeks, more savings", p: { savings: 9700 }, wait: ["permit", 26], closes: null },
  { name: "health on day 57", p: {}, wait: ["health", 57], closes: null },
  { name: "health on day 58", p: {}, wait: ["health", 58], closes: "health", on: "2027-03-05" },
  { name: "wait on school", p: {}, wait: ["school", 40], closes: null },
  { name: "wait on the bank", p: {}, wait: ["bank", 60], closes: null },
  { name: "wait on work, by bus", p: { drives: false }, wait: ["job", 60], closes: "rent", on: "2027-04-01" },
  { name: "do nothing", p: {}, wait: "nothing", closes: "health", on: "2027-03-05" },
]
