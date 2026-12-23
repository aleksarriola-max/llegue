import type { Text } from "../i18n"
import { addBusinessDays, addDays, isIso } from "../engine/dates"

export type Kind = "eviction" | "immigration" | "health" | "school" | "utility" | "rmv" | "ssa" | "benefits" | "money" | "unknown"
export type Found = { day: string; quote: string; how: "written" | "counted"; meeting: boolean }
export type Reading = { kind: Kind; sentDay: string | null; deadline: Found | null; doubt: "none" | "no-date" | "no-letter-date" | "several"; others: Found[]; lines: [Text, Text, Text]; help: Text | null }

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"]
const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)"
const LONG = new RegExp(`\\b${MONTH}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?![\\d:])(?:,?\\s+(\\d{4})\\b)?`, "gi")
const DAY_FIRST = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}\\.?,?\\s+(\\d{4})\\b`, "gi")
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
const SPANISH = new RegExp(`\\b(\\d{1,2})\\s+de\\s+(${MESES.join("|")})(?:\\s+(?:de|del)\\s+(\\d{4}))?`, "gi")
const ISO = /\b(\d{4})-(\d{2})-(\d{2})\b/g
const SHORT = /\b(\d{1,2})[/-](\d{1,2})[/-](\d{4}|\d{2})\b/g
const NUMBERS: Record<string, number> = { three: 3, five: 5, seven: 7, ten: 10, fourteen: 14, fifteen: 15, twenty: 20, twentyone: 21, thirty: 30, fortyfive: 45, sixty: 60, ninety: 90 }
const WEEKS = /\bwithin\s+(one|two|three|four|[1-8])\s+weeks?\b/i
const COUNTED = /\b(?:within|you have|dentro de(?: los)?|tiene)\s+(?:the\s+next\s+)?(?:([a-z]+(?:-[a-z]+)?)\s*)?\(?(\d{1,3})?\)?\s*(calendar\s+|business\s+|working\s+)?(?:days?|días?)\b/i

const DUE = /\b(by|before|no later than|not later than|on or before|deadline|due|must|expires?|last day|until|respond|return|reply|renew|within|postmarked|will (?:end|stop|close)|you have \d+|tiene \d+|antes del?|a más tardar|fecha límite|vence|dentro de)\b/i
const MEETING = /\b(appointment|scheduled|hearing|interview|conference|please (?:come|appear|arrive)|appear|meeting|biometrics|will visit|visitar[áa]|cita|audiencia|entrevista)\b/i
/** «Set for April 13, moved to April 27»: only the new date counts. */
const MOVED = /\b(reschedul\w+|moved|changed|postponed|reprogramad[ao]|cambiad[ao])\b[^.]{0,40}\b(to|for|para)\b/i
const OFF = /\b(cancel+ed|you missed|no longer|cancelad[ao])\b/i
const PAST = /\b(dated|was (?:sent|mailed|received|issued)|born|date of birth|dob|since|we received|last payment|previous|service period|statement period|billing period|effective|on file)\b/i

const iso = (y: number, m: number, d: number) => {
  const s = `${y < 100 ? 2000 + y : y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`
  return isIso(s) ? s : null
}

/** A date with no year means the next one after the letter was sent. */
const nextOne = (month: number, d: number, after: string | null) => {
  if (!after) return null
  const year = +after.slice(0, 4)
  const day = iso(year, month, d)
  return day && day < after ? iso(year + 1, month, d) : day
}

function datesIn(s: string, after: string | null = null): string[] {
  const out: { at: number; day: string }[] = []
  for (const m of s.matchAll(LONG)) {
    const month = MONTHS.findIndex((x) => x.startsWith(m[1]!.toLowerCase().slice(0, 3))) + 1
    const day = m[3] ? iso(+m[3], month, +m[2]!) : nextOne(month, +m[2]!, after)
    if (day) out.push({ at: m.index, day })
  }
  for (const m of s.matchAll(DAY_FIRST)) {
    const day = iso(+m[3]!, MONTHS.findIndex((x) => x.startsWith(m[2]!.toLowerCase().slice(0, 3))) + 1, +m[1]!)
    if (day) out.push({ at: m.index, day })
  }
  for (const m of s.matchAll(SPANISH)) {
    const month = MESES.indexOf(m[2]!.toLowerCase()) + 1
    const day = m[3] ? iso(+m[3], month, +m[1]!) : nextOne(month, +m[1]!, after)
    if (day) out.push({ at: m.index, day })
  }
  for (const m of s.matchAll(ISO)) {
    const day = iso(+m[1]!, +m[2]!, +m[3]!)
    if (day) out.push({ at: m.index, day })
  }
  for (const m of s.matchAll(SHORT)) {
    const day = iso(+m[3]!, +m[1]!, +m[2]!)
    if (day) out.push({ at: m.index, day })
  }
  return out.sort((a, b) => a.at - b.at).map((x) => x.day)
}

/** Joins lines that a printed page broke in half, then splits into sentences. */
function sentences(text: string) {
  return text
    .replace(/\r/g, "")
    .replace(/\b[O0-9]{1,2}\/[O0-9]{1,2}\/[O0-9]{2,4}\b/g, (d) => d.replaceAll("O", "0")) // a photo reads 0 as O
    .replace(/([^\n.:!?])\n(?=[a-z0-9(])/g, "$1 ")
    .split(/\n+|(?<=[.!?])\s+(?=[A-Z])/)
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter(Boolean)
}

function sentOn(lines: string[]): string | null {
  for (const s of lines) if (/^(date|notice date|letter date|mailed|date mailed|date of (?:this )?notice|b[i1]ll date|invoice date|issued|fecha)\s*:?\s/i.test(s)) return datesIn(s)[0] ?? null
  for (const s of lines.slice(0, 8)) {
    const [day] = datesIn(s)
    if (day && s.length < 30 && !DUE.test(s)) return day
  }
  return null
}

const KINDS: [Kind, RegExp][] = [
  ["eviction", /notice to quit|vacate|terminat\w+ (?:of )?(?:your )?tenancy|eviction|summary process/i],
  ["immigration", /uscis|citizenship and immigration|biometrics|immigration court|form i-\d+|eoir|request for evidence/i],
  ["ssa", /social security administration|social security card|social security number application/i],
  ["health", /masshealth|health connector|health insurance|health coverage|connectorcare/i],
  ["benefits", /\bsnap\b|\bwic\b|\btafdc\b|transitional assistance/i],
  ["rmv", /registry of motor vehicles|\brmv\b|driver'?s license|learner'?s permit|road test/i],
  ["school", /school|escuela|student|immunization|principal|enrollment office/i],
  ["utility", /electric|\bgas\b|utility|water and sewer|disconnect|shut ?off/i],
  ["money", /balance due|amount due|collection|payment|invoice|past due/i],
]

const ABOUT: Record<Kind, Text> = {
  eviction: { es: "Tu casero quiere terminar la renta. Esta carta no te saca de tu casa: solo un juez puede hacerlo.", en: "Your landlord wants to end the tenancy. This letter doesn't put you out: only a judge can." },
  immigration: { es: "Es sobre un trámite de migración.", en: "It's about an immigration matter." },
  health: { es: "Es sobre tu seguro médico.", en: "It's about your health insurance." },
  school: { es: "Es de la escuela.", en: "It's from the school." },
  utility: { es: "Es sobre la luz, el gas o el agua.", en: "It's about electricity, gas or water." },
  rmv: { es: "Es sobre tu licencia o tu permiso de manejar.", en: "It's about your license or permit." },
  ssa: { es: "Es del Seguro Social.", en: "It's from Social Security." },
  benefits: { es: "Es sobre una ayuda, como comida o dinero.", en: "It's about a benefit, like food or cash help." },
  money: { es: "Es sobre un pago.", en: "It's about a payment." },
  unknown: { es: "No supe de qué trata esta carta.", en: "I couldn't tell what this letter is about." },
}
const LEGAL: Text = { es: "Llama hoy a ayuda legal. Es gratis para muchas familias. No faltes a ninguna cita.", en: "Call legal aid today. It's free for many families. Don't miss any appointment." }
const ACTIONS: [RegExp, Text][] = [
  [/\b(send|submit|return|provide|upload|mail us|bring)\b[^.]{0,80}\b(proof|documents?|form|copy|copies|records?|paperwork|evidence|information)\b/i, { es: "Te piden mandar o llevar papeles.", en: "They want you to send or bring papers." }],
  [/\b(pay|payment|amount due|balance)\b/i, { es: "Te piden un pago.", en: "They want a payment." }],
  [/\b(appointment|appear|interview|hearing|biometrics|conference|road test)\b/i, { es: "Tienes una cita.", en: "You have an appointment." }],
  [/\b(renew|complete|fill out|sign)\b/i, { es: "Te piden llenar o renovar algo.", en: "They want you to fill out or renew something." }],
  [/\b(call|contact)\b/i, { es: "Te piden que llames.", en: "They want you to call." }],
]

export function readLetter(text: string): Reading {
  const lines = sentences(text)
  const sentDay = sentOn(lines)
  const found: Found[] = []
  let lostCount = false
  for (const s of lines) {
    if (OFF.test(s) && !/reschedul|new (?:date|hearing|appointment)|unless|will be cancel/i.test(s)) continue
    const weeks = s.match(WEEKS)
    if (weeks && sentDay) {
      const n = { one: 1, two: 2, three: 3, four: 4 }[weeks[1]!.toLowerCase()] ?? +weeks[1]!
      found.push({ day: addDays(sentDay, n * 7), quote: s, how: "counted", meeting: false })
      continue
    }
    const counted = s.match(COUNTED)
    if (counted && DUE.test(s)) {
      const n = counted[2] ? +counted[2] : NUMBERS[(counted[1] ?? "").toLowerCase().replace("-", "")]
      if (n) {
        const written = datesIn(s)[0]
        const from = /date (?:of|on) this|receiv|receipt|this (?:letter|notice)|from today|the next/i.test(s) || !written ? sentDay : written
        if (from) found.push({ day: /business|working/i.test(counted[3] ?? "") ? addBusinessDays(from, n) : addDays(from, n), quote: s, how: "counted", meeting: false })
        else lostCount = true
        continue
      }
    }
    const meeting = MEETING.test(s)
    if ((DUE.test(s) || meeting) && !(PAST.test(s) && !/\b(by|no later than|on or before|before)\b/i.test(s))) {
      const days = datesIn(s, sentDay).filter((d) => sentDay === null || d > sentDay)
      const day = MOVED.test(s) ? days.at(-1) : days[0]
      if (day) found.push({ day, quote: s, how: "written", meeting })
    }
  }
  const unique = found.filter((f, i) => found.findIndex((g) => g.day === f.day) === i)
  // With several dates we show the first one that arrives and list the others. Early is the safe mistake.
  const sorted = [...unique].sort((a, b) => a.day.localeCompare(b.day))
  const deadline = sorted[0] ?? null
  const kind = KINDS.find(([, re]) => re.test(text))?.[0] ?? "unknown"
  const legal = kind === "eviction" || kind === "immigration"
  const action = ACTIONS.find(([re]) => re.test(text))?.[1] ?? { es: "No supe qué te piden. Pide que alguien la lea contigo.", en: "I couldn't tell what they want. Ask someone to read it with you." }
  const when: Text = deadline
    ? deadline.how === "counted"
      ? { es: "Conté los días desde la fecha de la carta. Confírmalo.", en: "I counted the days from the letter's date. Check it." }
      : { es: "La fecha está escrita en la carta.", en: "The date is written in the letter." }
    : lostCount
      ? { es: "Hay un plazo en días, pero la carta no dice desde cuándo. No lo adivino: llama.", en: "It gives a number of days but not from when. I won't guess: call them." }
      : { es: "No encontré una fecha límite. Eso no quiere decir que no haya: revisa la carta.", en: "I found no deadline. That doesn't mean there isn't one: check the letter." }
  return {
    kind, sentDay, deadline, others: sorted.slice(1),
    doubt: deadline ? (sorted.length > 1 ? "several" : "none") : lostCount ? "no-letter-date" : "no-date",
    lines: [ABOUT[kind], action, when], help: legal ? LEGAL : null,
  }
}
