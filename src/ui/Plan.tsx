import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react"
import { calendar } from "../engine/calendar"
import { addDays, showDate } from "../engine/dates"
import { CHECKED, GUESS, NOTES, RULES, SOURCES, type TaskId } from "../engine/rules"
import { chain, path, standing, type Push } from "../engine/chain"
import { busiestWeek, changes, badLuck, HORIZON, simulate, type Edits, type Profile, type Result, type Strategy } from "../engine/sim"
import { livedEdits, nextEvent } from "../engine/story"
import { CARD, DOORS, PLANS } from "../engine/words"
import { money, t, type Lang } from "../i18n"
import { PLACES } from "../places"
import { Questions } from "./Questions"
import { Say } from "./speech"
import type { Letter } from "./store"
import { START, Story, type StoryState } from "./Story"
import { Timeline } from "./Timeline"
import type { Act } from "../town/scene"
import { Row, type RowState } from "./Row"
import { Town } from "./Town"
import { safe, wake } from "../town/sound"

type Props = { profile: Profile; mine: boolean; letters: Letter[]; lang: Lang; onProfile: (p: Profile) => void; onForget: () => void; open: TaskId | null; setOpen: (id: TaskId | null) => void }

export function Plan({ profile: asked, mine, letters, lang, onProfile, onForget, open, setOpen }: Props) {
  const es = lang === "es"
  const [strategy, setStrategy] = useState<Strategy>("fast")
  const [edits, setEdits] = useState<Edits>({})
  const [byBus, setByBus] = useState(false)
  const [playing, setPlaying] = useState<number | null>(null)
  const [stuck, setStuck] = useState<TaskId | null>(null)
  const [cursor, setCursor] = useState(0)
  const [scrubbed, setScrubbed] = useState(false)
  const [story, setStory] = useState<StoryState | null>(null)
  const [row, setRow] = useState<RowState | null>(null)
  const timer = useRef(0), soon = useRef(0)
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches

  const profile = useMemo(() => (byBus ? { ...asked, drives: false } : asked), [asked, byBus])
  const base = useMemo(() => simulate(asked, strategy, { takes: edits.takes }), [asked, strategy, edits.takes])
  const now = useMemo(() => simulate(profile, strategy, story ? livedEdits(profile, story.picks, strategy, edits.takes) : edits), [profile, strategy, edits, story?.picks])
  const diff = useMemo(() => changes(base, now), [base, now])
  const day = (n: number, long = false) => showDate(addDays(asked.arrival, n), lang, long)
  const later = useDeferredValue(edits)
  const luck = useMemo(() => (later.nothing || story ? null : Math.round(badLuck(profile, strategy, later) * 200)), [profile, strategy, later, !!story])
  const touched = byBus || edits.nothing || Object.keys(edits.notBefore ?? {}).length > 0
  const licence = base.tasks.find((x) => x.id === "permit" || x.id === "convert")

  const stop = () => { clearInterval(timer.current); clearTimeout(soon.current); setPlaying(null); setScrubbed(false) }
  /** Lets the days pass from `from`, calling `each` on every one. It stops when `each` says so. */
  const play = (from: number, ms: number, each: (d: number) => boolean) => {
    clearInterval(timer.current)
    let d = from
    timer.current = window.setInterval(() => {
      d += 1
      setCursor(Math.min(d, HORIZON))
      if (d > HORIZON || !each(d)) clearInterval(timer.current)
    }, ms)
  }
  /** Shows a whole future quickly after a decision. */
  const sweep = (ms = 70) => {
    if (calm) return setCursor(HORIZON)
    setCursor(0)
    setPlaying(0)
    play(0, ms, (d) => { setPlaying(d >= HORIZON ? null : d); return d < HORIZON })
  }
  const live = (state: StoryState, from: number) => {
    const r = simulate(asked, strategy, livedEdits(asked, state.picks, strategy, edits.takes))
    const next = nextEvent(asked, r, state.picks, from)
    const arrive = () => { setPlaying(null); if (next) setStory({ ...state, just: null, event: next.event }); else setStory({ ...state, just: null, over: true }) }
    const goal = next?.day ?? HORIZON
    setStory({ ...state, just: null, event: null })
    if (calm || goal <= from) { setCursor(goal); return arrive() }
    play(from, 300, (d) => { if (d >= goal) arrive(); return d < goal })
  }
  const begin = () => { reset(); setCursor(0); live(START, 0); document.querySelector(".town")?.scrollIntoView({ block: "start" }) }
  const pick = (i: 0 | 1) => { if (story?.event) setStory({ picks: { ...story.picks, [story.event.id]: i }, event: null, just: { event: story.event, pick: i, before: now }, over: false }) }
  useEffect(() => () => { clearInterval(timer.current); clearTimeout(soon.current) }, [])
  const reset = () => { stop(); setStory(null); setRow(null); setCursor(0); setEdits((e) => ({ takes: e.takes })); setByBus(false); setStuck(null) }
  const moveTask = (id: TaskId, to: number) => {
    stop()
    setStory(null); setRow(null)
    const next: Edits = { ...edits, nothing: false, notBefore: { ...edits.notBefore, [id]: to } }
    const got = simulate(profile, strategy, next).tasks.find((x) => x.id === id)?.start ?? null
    setStuck(got !== null && got > to ? id : null)
    setEdits(next)
    const lost = simulate(profile, strategy, next).doors.find((d) => d.state === "missed" && d.day <= HORIZON)
    setCursor(lost ? lost.day : Math.min(HORIZON, got ?? 0))
  }
  const nothing = () => {
    reset()
    setEdits((e) => ({ takes: e.takes, nothing: true }))
    sweep(100)
  }
  /** The row of doors: which errand slips, by how much, and whether it has been let go. */
  const line = useMemo(() => path(asked, edits.takes), [asked, edits.takes])
  const canBus = asked.drives && asked.workDoc === "yes"
  const links = useMemo(() => row && chain(asked, row.bus, strategy, edits.takes, row.push), [asked, row?.bus, row?.push, strategy, edits.takes])
  const odds = useMemo(() => row?.go ? { luck: standing(asked, row.bus, strategy, edits.takes, row.push), before: standing(asked, false, strategy, edits.takes, row.push) } : { luck: 0, before: 0 }, [asked, row?.bus, row?.push, row?.go, strategy, edits.takes])
  const stand = (next: RowState) => { // up again, waiting for a push
    clearInterval(timer.current); clearTimeout(soon.current)
    setPlaying(null); setScrubbed(false); setStory(null); setStuck(null); setCursor(0)
    setEdits((e) => ({ takes: e.takes })); setByBus(next.bus); setRow({ ...next, go: false, done: false })
  }
  const letGo = (bus: boolean, push: Push) => {
    wake()
    const start = simulate(bus ? { ...asked, drives: false } : asked, strategy, { takes: edits.takes }).tasks.find((x) => x.id === push.id)?.start ?? 0
    setEdits((e) => ({ takes: e.takes, notBefore: { [push.id]: start + push.days } })); setByBus(bus); setRow({ bus, push, go: true, done: false })
  }
  const openRow = () => { wake(); stand({ bus: byBus && line.length > 1, push: { id: line.find((x) => x === "permit" || x === "convert") ?? "job", days: 7 }, go: false, done: false }); document.querySelector(".town")?.scrollIntoView({ block: "start" }) }
  /** The date runs along with the doors: each one falls on its own day. */
  const fell = (id: string) => {
    const x = links?.links.find((k) => k.id === id)
    runTo(Math.min(HORIZON, x?.day ?? 0, links?.rent?.day ?? HORIZON))
  }
  const runTo = (to: number) => {
    clearInterval(timer.current)
    if (calm) return setCursor(to)
    timer.current = window.setInterval(() => setCursor((c) => { if (c >= to) { clearInterval(timer.current); return c } return c + 1 }), 28)
  }
  const act = useMemo<Act>(() => row && links ? { row: { links: links.links, spare: links.spare, push: row.push.id, go: row.go } } : !story ? null : story.over ? { end: now.doors.some((d) => d.state === "missed" && d.day <= HORIZON) ? 1 : 0 } : story.event ? { event: story.event.id, pick: null } : story.just ? { event: story.just.event.id, pick: story.just.pick } : null, [story, now, links, row?.go])
  /** Before anybody plays, the family's doors already stand in the street, facing you. */
  const street = useMemo(() => (line.length ? { links: chain(asked, false, strategy, edits.takes, { id: line[0]!, days: 1 }).links.map((x) => ({ ...x, falls: false })), spare: 0, push: "", go: false, parade: true } : null), [asked, line, strategy, edits.takes])
  const save = () => {
    const url = URL.createObjectURL(new Blob([calendar(profile, now, letters, lang)], { type: "text/calendar" }))
    Object.assign(document.createElement("a"), { href: url, download: "llegue.ics" }).click()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }

  return (
    <>
      <Town living={!!story || !!row} profile={profile} result={now} day={cursor} act={act} street={street} date={day} onDoor={(id) => row && !row.go && letGo(row.bus, { ...row.push, id: id as TaskId })} onFall={fell} onQuiet={() => { setRow((r) => r && { ...r, done: true }); if (!links?.rent) { safe(); runTo(HORIZON) } }} lang={lang} onOpen={setOpen}>
      <div className="intro">
        <h1>{es ? <>Un trámite tarde te puede <em>costar la renta.</em></> : <>One late errand <em>can cost you the rent.</em></>}</h1>
        <p>{mine ? (es ? "Estos son tus primeros 90 días. Cada puerta es un trámite: atrasa uno y mira qué cae." : "These are your first 90 days. Every door is an errand: make one late and see what falls.")
          : es ? "LLEGUÉ simula los primeros 90 días de una familia que llega a Massachusetts. Cada puerta es un trámite: atrasa uno y mira qué cae." : "LLEGUÉ simulates a family's first 90 days in Massachusetts. Every door is an errand: make one late and see what falls."}</p>
        {!story && !row && <div className="row">{line.length > 0 && <button className="main topple" onClick={openRow}>{es ? "Atrasa un trámite" : "Make one errand late"}</button>}<button className={"live" + (line.length ? "" : " main")} onClick={begin}>{es ? "Vive los 90 días" : "Live the 90 days"}</button></div>}
      </div>
      {row && links && <Row {...{ state: row, chain: links, ...odds, canBus: canBus && line.length > 1, lang, day }} onDays={(days) => setRow({ ...row, push: { ...row.push, days } })} onPush={() => letGo(row.bus, row.push)}
        onBus={(bus) => { stand({ ...row, bus }); soon.current = window.setTimeout(() => bus && letGo(bus, row.push), calm ? 0 : 2600) }} onUp={() => stand(row)} onClose={reset} />}
      {story && <Story state={story} profile={asked} now={now} strategy={strategy} takes={edits.takes} lang={lang} day={day} onPick={pick} onGo={() => live(story, cursor)} onAgain={begin} onLeave={reset} />}
      <div className="hud">
        <b className="date">{day(cursor)}</b>
        <input type="range" min={0} max={HORIZON} value={cursor} disabled={!!story || !!row} aria-label={es ? "Día" : "Day"} aria-valuetext={day(cursor, true)}
          onChange={(e) => { stop(); setScrubbed(true); setCursor(+e.target.value) }} />
        <b className={"purse" + (now.cash[cursor]! < 0 ? " red" : "")}>{money(now.cash[cursor]!)}</b>
        {story && !story.over && <button className="plainbtn" onClick={reset}>{es ? "Salir" : "Leave"}</button>}
      </div>
      </Town>

      <section className="sim" aria-label={es ? "Simulador" : "Simulator"}>
        {!story && <div className="choices">
          <span>{es ? "¿Y si…" : "What if they…"}</span>
          {licence && <button aria-pressed={!edits.nothing && edits.notBefore?.[licence.id] === licence.start! + 21} onClick={() => { reset(); setEdits((e) => ({ takes: e.takes, notBefore: { [licence.id]: licence.start! + 21 } })); sweep() }}>{es ? "espero 3 semanas para la licencia?" : "wait 3 weeks for the license?"}</button>}
          {asked.drives && asked.workDoc === "yes" && <button aria-pressed={byBus} onClick={() => { reset(); setByBus(true); sweep() }}>{es ? "busco un trabajo sin manejar?" : "find a job without driving?"}</button>}
          <button className="danger" aria-pressed={!!edits.nothing} onClick={nothing}>{es ? "no hago nada?" : "do nothing?"}</button>
          {touched && <button className="plainbtn" onClick={reset}>{es ? "Volver al plan" : "Back to the plan"}</button>}
        </div>}
        {!story && <div className="result">
        <Outcome {...{ base, now, diff, touched: !!touched, nothing: !!edits.nothing, playing, stuck, lang, day }} />
        {luck !== null && !edits.nothing && !story && <Luck good={luck} lang={lang} onFly={line.length > 0 ? openRow : null} />}
        </div>}
        <Timeline profile={asked} base={base} now={now} letters={letters} lang={lang} playing={story ? cursor : playing ?? (scrubbed ? cursor : null)} onMove={moveTask} onOpen={setOpen} />
        <p className="small legend">{es ? "Las puertas son plazos: las que cierran se ponen rojas. Los días que tarda cada trámite son cálculos nuestros. Toca una tarjeta para cambiarlos." : "Doors are deadlines: the ones that close turn red. How long each step takes is our guess. Tap a card to change it."}</p>
      </section>

      <Compare profile={asked} edits={edits} strategy={strategy} setStrategy={(s) => { reset(); setStrategy(s) }} lang={lang} day={day} />
      <Week profile={profile} now={now} lang={lang} onOpen={setOpen} onSave={save} />
      <Questions key={JSON.stringify(asked)} profile={asked} mine={mine} lang={lang} onDone={(p) => { reset(); onProfile(p); scrollTo({ top: 0 }) }} onForget={() => { reset(); onForget() }} />

      <section>
        <h2>{es ? "Dos cosas que te van a decir" : "Two things people will tell you"}</h2>
        <div className="notes">
          {NOTES.map((n) => <article key={n.source}><h3>{t(n.title, lang)}</h3><p>{t(n.body, lang)}</p><a href={SOURCES[n.source].url} target="_blank" rel="noreferrer">{SOURCES[n.source].name}</a></article>)}
        </div>
      </section>

      {open && <Detail key={open} id={open} now={now} takes={edits.takes?.[open] ?? GUESS[open]} lang={lang} day={day}
        onTakes={(n) => setEdits((e) => ({ ...e, takes: { ...e.takes, [open]: n } }))} onMove={moveTask} onClose={() => setOpen(null)} />}
    </>
  )
}

function Outcome({ base, now, diff, touched, nothing, playing, stuck, lang, day }: { base: Result; now: Result; diff: ReturnType<typeof changes>; touched: boolean; nothing: boolean; playing: number | null; stuck: TaskId | null; lang: Lang; day: (n: number, long?: boolean) => string }) {
  const es = lang === "es"
  const low = Math.min(...now.cash.slice(0, HORIZON + 1))
  const gone = now.doors.filter((d) => d.state === "missed" && d.day <= HORIZON)
  const doorLine = (d: Result["doors"][number]) => d.id === "rent"
    ? es ? `Para la renta del ${day(d.day)} faltan ${money(d.short!)}.` : `The ${day(d.day)} rent is short by ${money(d.short!)}.`
    : `${t(DOORS[d.id], lang)}: ${day(d.day)}. ${es ? "Se pasó." : "Missed."}`

  if (nothing) {
    const seen = playing ?? HORIZON
    const events: { day: number; text: string; upTo?: number }[] = []
    if (base.schoolDaysLost !== now.schoolDaysLost) {
      const d = Math.round((seen / HORIZON) * now.schoolDaysLost)
      events.push({ day: 0, upTo: seen, text: es ? `Los niños llevan hasta ${d} días sin clase.` : `The kids have missed up to ${d} school days.` })
    }
    if (now.firstPay === null && base.firstPay !== null) events.push({ day: base.firstPay, text: es ? `El ${day(base.firstPay)} debía llegar el primer pago. No llega.` : `The first pay was due ${day(base.firstPay)}. It doesn't come.` })
    for (const d of gone) events.push({ day: d.day, text: doorLine(d) })
    return (
      <div className="outcome bad">
        <h2>{es ? "Si no hacen nada" : "If they do nothing"}</h2>
        <ol aria-live={playing === null ? "polite" : "off"}>{events.filter((e) => e.day <= seen).sort((a, b) => a.day - b.day).map((e, i) => <li key={i}><b>{es ? "Semana" : "Week"} {Math.floor(e.day / 7) + 1}{e.upTo !== undefined && e.upTo >= 7 && (es ? " a " : " to ") + (Math.floor(e.upTo / 7) + 1)}</b> {e.text}</li>)}</ol>
      </div>
    )
  }
  if (!touched) return (
    <div className="outcome" aria-live="polite">
      <h2>{now.settled === null ? (es ? "Con estos números, el plan no se completa" : "With these numbers, the plan doesn't finish") : es ? `Lo básico queda listo el ${day(now.settled)}` : `The basics are done by ${day(now.settled)}`}</h2>
      {gone.length ? <ul>{gone.map((d) => <li key={d.id + d.day}>{doorLine(d)}</li>)}</ul>
        : <p>{es ? `Llegan a todos los plazos. En el peor día les quedan ${money(low)}.` : `They make every deadline. On the worst day they have ${money(low)} left.`}</p>}
    </div>
  )
  const same = !diff.moved.length && !diff.newlyMissed.length && now.settled === base.settled
  const pushed = diff.moved.filter((m) => m.from !== null && m.to !== null)
  return (
    <div className={"outcome" + (diff.newlyMissed.length ? " bad" : "")} aria-live="polite">
      <h2>{diff.newlyMissed.length ? doorLine(diff.newlyMissed[0]!) : same ? (es ? "Eso no cambia nada" : "That changes nothing") : gone.length ? doorLine(gone[0]!) : now.settled !== null && (base.settled === null || now.settled < base.settled) ? (es ? `Lo básico queda listo antes, el ${day(now.settled)}` : `The basics are done sooner, by ${day(now.settled)}`) : es ? "Aun así llegan a todos los plazos" : "They still make every deadline"}</h2>
      {diff.newlyMissed.length > 1 && <ul>{diff.newlyMissed.slice(1).map((d) => <li key={d.id + d.day}>{doorLine(d)}</li>)}</ul>}
      {pushed.length > 0 && (
        <ul className="chain" aria-label={es ? "Lo que se movió" : "What moved"}>
          {pushed.map((m) => <li key={m.id} className={m.to! > m.from! ? "later" : "sooner"}><b>{m.id === "pay" ? (es ? "Primer pago" : "First pay") : t(CARD[m.id], lang)}</b> <s>{day(m.from!)}</s> {day(m.to!)}</li>)}
        </ul>
      )}
      {stuck && <p>{es ? "No puede ser antes: " : "It can't be sooner: "}{t(RULES[stuck].title, lang)} {es ? "espera a otro trámite, a un día libre o a que alcance el dinero." : "is waiting for another step, a free day or enough money."}</p>}
    </div>
  )
}

/** One small door for every future. The person sees what a decision does to all of them at once. */
function Luck({ good, lang, onFly }: { good: number; lang: Lang; onFly: (() => void) | null }) {
  const es = lang === "es"
  return (
    <div className="futures">
      <p><b>{es ? `${good} de 200 futuros salen bien` : `${good} of 200 futures work out`}</b> {es ? "cuando los trámites se atrasan." : "when errands run late."}</p>
      <div aria-hidden>{Array.from({ length: 200 }, (_, i) => <i key={i} className={i < good ? "open" : ""} />)}</div>
      {onFly && <button className="plainbtn" onClick={onFly}>{es ? "Ver cómo un atraso tumba lo demás" : "See how one delay brings down the rest"}</button>}
    </div>
  )
}

function Compare({ profile, edits, strategy, setStrategy, lang, day }: { profile: Profile; edits: Edits; strategy: Strategy; setStrategy: (s: Strategy) => void; lang: Lang; day: (n: number) => string }) {
  const es = lang === "es"
  const all = useMemo(() => (Object.keys(PLANS) as Strategy[]).map((s) => {
    const r = simulate(profile, s, { takes: edits.takes })
    return { s, r, luck: badLuck(profile, s, { takes: edits.takes }), school: r.tasks.find((x) => x.id === "school")?.finish ?? null }
  }), [profile, edits.takes])
  const bus = useMemo(() => {
    if (!profile.drives || profile.workDoc !== "yes") return null
    const n = Math.round(badLuck({ ...profile, drives: false }, strategy, { takes: edits.takes }) * 200)
    return n > Math.round(Math.max(...all.map((a) => a.luck)) * 200) ? n : null
  }, [profile, edits.takes, strategy, all])
  return (
    <section>
      <h2>{es ? "Tres maneras de hacerlo" : "Three ways to do it"}</h2>
      <p>{es ? "Los trámites casi nunca tardan lo que dicen. Por eso cada plan pasa por 200 futuros donde todo sale más rápido o hasta el doble de lento." : "Errands almost never take as long as they say. So each plan goes through 200 futures where everything is a bit faster or up to twice as slow."}</p>
      <div className="plans">
        {all.map(({ s, r, luck, school }) => (
          <button key={s} aria-pressed={s === strategy} onClick={() => setStrategy(s)}>
            <h3>{t(PLANS[s].name, lang)}</h3>
            <p>{t(PLANS[s].line, lang)}</p>
            <dl>
              <div><dt>{es ? "Lo básico, listo" : "Basics done"}</dt><dd>{r.settled === null ? "–" : day(r.settled)}</dd></div>
              {school !== null && <div><dt>{es ? "Niños en la escuela" : "Kids in school"}</dt><dd>{day(school)}</dd></div>}
              <div><dt>{es ? "Trámites en la peor semana" : "Errands in the busiest week"}</dt><dd>{busiestWeek(r)}</dd></div>
              <div><dt>{es ? "Costo de los trámites" : "Fees we know of"}</dt><dd>{money(r.fees)}</dd></div>
              <div className="luck"><dt>{es ? "Futuros sin perder ningún plazo" : "Futures with no missed deadline"}</dt><dd>{Math.round(luck * 200)} {es ? "de" : "of"} 200</dd></div>
            </dl>
          </button>
        ))}
      </div>
      {bus !== null && <p className="aha">{es ? <>Si consiguen un trabajo con el mismo sueldo <b>sin tener que manejar, son {bus} de 200.</b> La licencia es lo que más tarda.</> : <>If they find a job with the same pay and <b>no driving, it's {bus} of 200.</b> The license takes the longest.</>}</p>}
    </section>
  )
}

function Week({ profile, now, lang, onOpen, onSave }: { profile: Profile; now: Result; lang: Lang; onOpen: (id: TaskId) => void; onSave: () => void }) {
  const es = lang === "es"
  const [w, setW] = useState(0)
  const mine = (who: 0 | 1) => now.tasks.filter((x) => x.who === who && x.start !== null && x.start >= w * 7 && x.start < w * 7 + 7).sort((a, b) => a.start! - b.start!)
  const day = (n: number) => showDate(addDays(profile.arrival, n), lang)
  return (
    <section>
      <h2>{es ? "Quién hace qué" : "Who does what"}</h2>
      <div className="weekbar">
        <button className="icon" disabled={w === 0} onClick={() => setW(w - 1)} aria-label={es ? "Semana anterior" : "Week before"}>‹</button>
        <b aria-live="polite">{es ? "Semana" : "Week"} {w + 1}, {day(w * 7)} – {day(w * 7 + 6)}</b>
        <button className="icon" disabled={w === 12} onClick={() => setW(w + 1)} aria-label={es ? "Semana siguiente" : "Next week"}>›</button>
      </div>
      <div className="people">
        {(profile.adults === 2 ? [0, 1] as const : [0] as const).map((who) => (
          <div key={who}>
            <h3>{es ? "Adulto" : "Adult"} {who + 1}</h3>
            {mine(who).length ? <ul>{mine(who).map((x) => <li key={x.id}><button onClick={() => onOpen(x.id)}><b>{day(x.start!)}</b> {t(RULES[x.id].title, lang)}</button></li>)}</ul>
              : <p className="small">{es ? "Nada nuevo que empezar." : "Nothing new to start."}</p>}
          </div>
        ))}
      </div>
      <button className="main" onClick={onSave}>{es ? "Poner el plan en mi calendario" : "Put the plan in my calendar"}</button>
      <p className="small">{es ? "Tu teléfono te avisa un día antes de cada trámite y una semana antes de cada plazo. No guardamos nada." : "Your phone reminds you a day before each step and a week before each deadline. We keep nothing."}</p>
    </section>
  )
}

function Detail({ id, now, takes, lang, day, onTakes, onMove, onClose }: { id: TaskId; now: Result; takes: number; lang: Lang; day: (n: number, long?: boolean) => string; onTakes: (n: number) => void; onMove: (id: TaskId, day: number) => void; onClose: () => void }) {
  const es = lang === "es"
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  const rule = RULES[id]
  const task = now.tasks.find((x) => x.id === id)
  const start = task?.start ?? null
  const places = PLACES.filter((p) => p.for.includes(id))
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current.close() }} aria-labelledby="what">
      <div className="sheet">
        <button className="icon close" onClick={() => ref.current?.close()} aria-label={es ? "Cerrar" : "Close"}>×</button>
        <h2 id="what">{t(rule.title, lang)}</h2>
        {start !== null && (
          <div className="when">
            <button className="icon" onClick={() => onMove(id, Math.max(0, start - 7))} aria-label={es ? "Una semana antes" : "One week sooner"}>‹</button>
            <b aria-live="polite">{day(start, true)}</b>
            <button className="icon" onClick={() => onMove(id, Math.min(HORIZON, start + 7))} aria-label={es ? "Una semana después" : "One week later"}>›</button>
          </div>
        )}
        <p>{t(rule.why, lang)}</p>
        <h3>{es ? "Lleva" : "Bring"}</h3>
        <ul className="bring">{rule.bring.map((b) => <li key={b.en}>{t(b, lang)}</li>)}</ul>
        <h3>{es ? "Di esto" : "Say this"}</h3>
        <p className="phrase"><span lang="en">{rule.say.en}<small lang="es">{rule.say.es}</small></span><Say text={rule.say.en} voice="en-US" lang={lang} /></p>
        {places.length > 0 && <><h3>{es ? "Dónde" : "Where"}</h3><ul className="where">{places.map((p) => <li key={p.name}>{p.url ? <a href={p.url} target="_blank" rel="noreferrer">{p.name}</a> : <a href={mapLink(p.address ?? p.name)} target="_blank" rel="noreferrer">{p.name}, {p.town}</a>}{p.phone && <> · <a href={`tel:${p.phone}`}>{p.phone}</a></>}</li>)}</ul></>}
        <label className="takes">{es ? "¿Cuántos días te dijeron que tarda?" : "How many days did they tell you it takes?"}
          <input type="number" inputMode="numeric" min={1} max={120} value={takes} onChange={(e) => { const n = Math.round(+e.target.value); if (n >= 1 && n <= 120) onTakes(n) }} />
        </label>
        <p className="small">{es ? "Fuente" : "Source"}: {rule.sources.map((s, i) => <span key={s}>{i > 0 && ", "}<a href={SOURCES[s].url} target="_blank" rel="noreferrer">{SOURCES[s].name}</a></span>)}. {es ? "Leída el" : "Read on"} {showDate(CHECKED, lang)}. {es ? "Confírmala antes de ir." : "Check it before you go."} {es ? "Es información general, no asesoría legal." : "General information, not legal advice."}</p>
      </div>
    </dialog>
  )
}
export const mapLink = (address: string) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`
