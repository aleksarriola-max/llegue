import { describe, expect, it } from "vitest"
import { LETTERS } from "../eval/letters"
import { HARD } from "../eval/letters-hard"
import { LAST } from "../eval/letters-last"
import { NEW } from "../eval/letters-new"
import { LAST_TEST } from "../src/letters/score"
import { scoreDecisions, scoreLetters, scoreProfiles } from "../eval/score"
import { EXAMPLE, simulate } from "../src/engine/sim"
import { readLetter } from "../src/letters/read"
import { ask } from "../src/voice/ask"
import { hear } from "../src/voice/office"
import { story } from "../src/voice/story"

describe("what we publish stays true", () => {
  it("families and decisions", () => {
    expect(scoreProfiles().filter((x) => x.wrong.length)).toEqual([])
    expect(scoreDecisions().filter((x) => !x.ok)).toEqual([])
  })
  it("the letter score on the screen is the one we measured", () => {
    expect([LETTERS, HARD, LAST].map((s) => scoreLetters(s).days)).toEqual([30, 20, 14])
    expect(LAST_TEST).toEqual({ right: scoreLetters(NEW).days, of: NEW.length })
    expect(scoreLetters(NEW).wrong).toBe(0)
  })
})
describe("letters", () => {
  it("does not guess when the letter has no starting date", () => {
    const r = readLetter("NOTICE TO QUIT\nYou must vacate within 14 days of receipt of this notice.")
    expect(r.deadline).toBeNull()
    expect(r.doubt).toBe("no-letter-date")
    expect(r.help).not.toBeNull()
  })
  it("survives empty, long and odd text", () => {
    for (const s of ["", "a".repeat(50_000), "99/99/2027 by 13/45/2027", "<script>alert(1)</script> by"]) expect(readLetter(s).deadline).toBeNull()
  })
})
describe("moved dates", () => {
  it("uses the new court date, not the old one", () => {
    for (const s of ["The hearing set for April 13, 2027 has been rescheduled to April 27, 2027.", "Your interview on June 1, 2027 has been moved to June 22, 2027."])
      expect(readLetter("USCIS\nMarch 1, 2027\n" + s).deadline!.day).toMatch(/04-27|06-22/)
  })
})
describe("speech", () => {
  const tasks = simulate(EXAMPLE).tasks
  it("finds the step a question is about", () => {
    expect(ask("oye, ¿qué necesito para la licencia?", tasks)).toBe("permit")
    expect(ask("¿Cómo meto a mi hijo a la escuela?", tasks)).toBe("school")
    expect(ask("Quiero pedir asilo", tasks)).toBe("legal")
    expect(ask("¿Quién ganó el partido?", tasks)).toBeNull()
  })
  it("sends work questions to legal help when there is no work document", () => {
    expect(ask("¿Cómo consigo trabajo?", simulate({ ...EXAMPLE, workDoc: "no" }).tasks)).toBe("legal")
  })
  it("hears what the office asks for and stays quiet otherwise", () => {
    expect(hear("I need your passport and proof of address").length).toBe(2)
    expect(hear("Lovely weather today")).toEqual([])
    expect(hear("You don't need a birth certificate").map((x) => x.en).join()).toMatch(/isn't needed/)
  })
  it("fills the questions from a story", () => {
    expect(story("Llegué hace dos semanas con mi esposa y mis hijos de 4 y 9 años. Pagamos 1,900 de renta, tenemos ahorrados 6,500 dólares y necesito manejar", "2027-01-18"))
      .toEqual({ arrival: "2027-01-04", adults: 2, kids: [4, 9], drives: true, rent: 1900, housing: "rent", savings: 6500 })
    expect(story("hola", "2027-01-18")).toEqual({})
  })
})
