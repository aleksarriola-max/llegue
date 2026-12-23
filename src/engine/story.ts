import type { Text } from "../i18n"
import { OFFICIAL, type SOURCES, type TaskId } from "./rules"
import { HORIZON, healthWindow, simulate, type Edits, type Profile, type Result, type Strategy } from "./sim"
import { daysBetween } from "./dates"

/** Lives the 90 days. Things go wrong the way they do in life, and each one has two answers. */
export type EventId = "letter" | "exam" | "notario" | "offer" | "rent"
export type Picks = Partial<Record<EventId, 0 | 1>>
export type StoryEvent = {
  id: EventId
  at: TaskId // the building where it happens
  title: Text
  body: (p: Profile, r: Result) => Text
  options: [Text, Text]
  /** What each answer turned into, in one sentence. */
  after: [Text, Text]
  truth: Text
  source: keyof typeof SOURCES
  day: (p: Profile, r: Result) => number | null
}

const at = (r: Result, id: TaskId) => r.tasks.find((x) => x.id === id)
const shortRent = (r: Result) => r.doors.find((d) => d.id === "rent" && d.state === "missed" && d.day <= HORIZON)
export const offerPay = (p: Profile) => Math.round((p.pay * 0.8) / 100) * 100
const OFFER_DAY = 36
const NOTARIO_FEE = 900

export const EVENTS: StoryEvent[] = [
  {
    id: "letter", at: "health",
    title: { es: "Llega una carta en inglés", en: "A letter comes in English" },
    body: () => ({ es: "Es del seguro médico. Nadie en la casa la entiende bien. Parece importante.", en: "It's about health insurance. Nobody at home quite understands it. It looks important." }),
    options: [{ es: "Leerla hoy con LLEGUÉ", en: "Read it today with LLEGUÉ" }, { es: "Guardarla para después", en: "Put it away for later" }],
    after: [{ es: "Pedían una prueba de ingresos. La mandaron a tiempo.", en: "They wanted proof of income. The family sent it in time." }, { es: "Pedían un papel. Cuando la abrieron, la ventana del seguro ya se había cerrado.", en: "They wanted a document. By the time it was opened, the insurance window had closed." }],
    truth: { es: "Mudarte desde otro país te abre la puerta al seguro, pero no para siempre.", en: "Moving from another country opens the door to insurance, but not forever." },
    source: "moved",
    day: (p, r) => {
      const done = at(r, "health")?.finish
      return done != null && done + 9 < daysBetween(p.arrival, healthWindow(p.arrival)) ? done + 9 : null
    },
  },
  {
    id: "exam", at: "permit",
    title: { es: "No pasó el examen escrito", en: "The written test didn't go well" },
    body: () => ({ es: "Le faltaron dos respuestas. Repetirlo cuesta $30 otra vez.", en: "Two answers short. Taking it again costs another $30." }),
    options: [{ es: "Practicar en español y repetir en una semana", en: "Practice in Spanish, retake in a week" }, { es: "Esperar un mes, con más calma", en: "Wait a month, with less pressure" }],
    after: [{ es: "Pasó a la segunda. Perdieron una semana.", en: "Passed the second time. They lost a week." }, { es: "Pasó, pero todo lo que viene después se movió un mes.", en: "Passed, but everything after it moved a month." }],
    truth: { es: "El examen se puede hacer en español. Si no pasas, pagas otros $30 y lo repites.", en: "You can take the test in Spanish. If you don't pass, you pay another $30 and take it again." },
    source: "retake",
    day: (_, r) => at(r, "permit")?.finish ?? null,
  },
  {
    id: "notario", at: "legal",
    title: { es: "Un «notario» ofrece arreglar los papeles", en: "A “notario” offers to fix their papers" },
    body: () => ({ es: `Un conocido lo recomienda. Cobra $${NOTARIO_FEE} en efectivo y pide firmar una hoja en blanco.`, en: `A friend recommends him. He wants $${NOTARIO_FEE} in cash and a signature on a blank form.` }),
    options: [{ es: "Ir a ayuda legal gratis", en: "Go to free legal help" }, { es: "Pagarle, urge", en: "Pay him, it's urgent" }],
    after: [{ es: "Una abogada revisó el caso sin cobrar.", en: "A lawyer looked at the case for free." }, { es: `Se fue con los $${NOTARIO_FEE}. No era abogado.`, en: `He left with the $${NOTARIO_FEE}. He wasn't a lawyer.` }],
    truth: { es: "Aquí un notario no es abogado. Los formularios de migración son gratis. Nunca firmes una hoja en blanco. Para denunciar: 617-963-2917.", en: "Here a notary isn't a lawyer. Immigration forms are free. Never sign a blank form. To report it: 617-963-2917." },
    source: "notario",
    day: () => 30,
  },
  {
    id: "offer", at: "job",
    title: { es: "Hay un trabajo a diez minutos a pie", en: "There's a job ten minutes away on foot" },
    body: (p) => ({ es: `Paga menos: $${offerPay(p).toLocaleString("en-US")} al mes en vez de $${p.pay.toLocaleString("en-US")}. No hay que manejar. Empieza en tres días.`, en: `It pays less: $${offerPay(p).toLocaleString("en-US")} a month instead of $${p.pay.toLocaleString("en-US")}. No driving. It starts in three days.` }),
    options: [{ es: "Tomarlo ya", en: "Take it now" }, { es: "Esperar la licencia y ganar más", en: "Wait for the license and earn more" }],
    after: [{ es: "El primer pago llega semanas antes.", en: "The first pay comes weeks sooner." }, { es: "Siguen esperando. Los ahorros bajan.", en: "They keep waiting. The savings go down." }],
    truth: { es: "Al empezar, enseñas tus papeles en 3 días hábiles. Tú eliges cuáles de la lista.", en: "When you start, you show your papers within 3 business days. You choose which ones from the list." },
    source: "i9",
    day: (p, r) => {
      const job = at(r, "job")
      return p.drives && job && (job.start === null || job.start > OFFER_DAY) ? OFFER_DAY : null
    },
  },
  {
    id: "rent", at: "move",
    title: { es: "La renta que viene no alcanza", en: "The next rent won't be covered" },
    body: (_, r) => ({ es: `Van a faltar $${(shortRent(r)?.short ?? 0).toLocaleString("en-US")}. Todavía faltan días para el primero.`, en: `They'll be $${(shortRent(r)?.short ?? 0).toLocaleString("en-US")} short. There are still days before the first.` }),
    options: [{ es: "Pedir ayuda y avisar al casero", en: "Ask for help and tell the landlord" }, { es: "No decir nada y ver qué pasa", en: "Say nothing and see" }],
    after: [{ es: "En esta historia la ayuda se aprueba a tiempo. En la vida puede tardar: pídela pronto.", en: "In this story the help is approved in time. In life it can take a while: ask early." }, { es: "Llegó el primero y no hubo con qué pagar.", en: "The first came and there was nothing to pay with." }],
    truth: { es: "El programa RAFT puede ayudar con la renta. No mira tu estatus migratorio. Hay límite de ingresos y el casero también llena su parte.", en: "The RAFT program can help with rent. It doesn't look at immigration status. There's an income limit, and the landlord fills out a part too." },
    source: "raft",
    day: (_, r) => { const d = shortRent(r)?.day; return d === undefined ? null : Math.max(1, d - 14) },
  },
]

/** Turns the answers so far into changes the simulator understands. */
export function livedEdits(p: Profile, picks: Picks, strategy: Strategy, takes?: Edits["takes"]): Edits {
  const edits: Edits = { takes, more: {}, cash: [] }
  const run = () => simulate(p, strategy, edits)
  if (picks.letter === 1) edits.more!.health = 75
  if (picks.exam !== undefined) {
    const day = at(run(), "permit")?.finish
    if (day != null) edits.cash!.push({ day, amount: -OFFICIAL.feePermit })
    edits.more!.permit = picks.exam === 0 ? 7 : 30
  }
  if (picks.notario === 1) edits.cash!.push({ day: 30, amount: -NOTARIO_FEE })
  if (picks.offer === 0) edits.offer = { day: OFFER_DAY, pay: offerPay(p) }
  if (picks.rent === 0) {
    const short = shortRent(run())
    if (short) edits.cash!.push({ day: short.day, amount: short.short! + 1 })
  }
  return edits
}

/** The next thing that happens after `after`, or null when the days end quietly. */
export function nextEvent(p: Profile, r: Result, picks: Picks, after: number): { event: StoryEvent; day: number } | null {
  const waiting = EVENTS.filter((e) => picks[e.id] === undefined)
    .map((event) => ({ event, day: event.day(p, r) }))
    .filter((x): x is { event: StoryEvent; day: number } => x.day !== null && x.day <= HORIZON)
    .map((x) => ({ ...x, day: Math.max(x.day, after) }))
  // An event whose day already went by when a decision created it still happens; one that is simply past does not.
  return waiting.sort((a, b) => a.day - b.day)[0] ?? null
}

export type Path = { picks: Picks; missed: number; settled: number; low: number }
export const judge = (picks: Picks, r: Result): Path => ({
  picks,
  missed: r.doors.filter((d) => d.state === "missed" && d.day <= HORIZON).length,
  settled: r.settled ?? 999,
  low: Math.min(...r.cash.slice(0, HORIZON + 1)),
})
const better = (a: Path, b: Path) => a.missed - b.missed || a.settled - b.settled || b.low - a.low

/** Every way these 90 days could have gone, best first. */
export function allPaths(p: Profile, strategy: Strategy, takes?: Edits["takes"]): Path[] {
  const out: Path[] = []
  const walk = (picks: Picks, day: number) => {
    const r = simulate(p, strategy, livedEdits(p, picks, strategy, takes))
    const next = nextEvent(p, r, picks, day)
    if (!next) return void out.push(judge(picks, r))
    for (const pick of [0, 1] as const) walk({ ...picks, [next.event.id]: pick }, next.day)
  }
  walk({}, 1)
  return out.sort(better)
}
export const placeOf = (mine: Path, all: Path[]) => all.findIndex((x) => better(mine, x) <= 0) + 1
