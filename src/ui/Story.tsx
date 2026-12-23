import { useEffect, useMemo, useRef } from "react"
import { CARD } from "../engine/words"
import { RULES, SOURCES } from "../engine/rules"
import { changes, HORIZON, type Edits, type Profile, type Result, type Strategy } from "../engine/sim"
import { allPaths, EVENTS, judge, placeOf, type Picks, type StoryEvent } from "../engine/story"
import { money, t, type Lang } from "../i18n"
import { Say } from "./speech"

export type StoryState = { picks: Picks; event: StoryEvent | null; just: { event: StoryEvent; pick: 0 | 1; before: Result } | null; over: boolean }
export const START: StoryState = { picks: {}, event: null, just: null, over: false }

type Props = {
  state: StoryState; profile: Profile; now: Result; strategy: Strategy; takes: Edits["takes"]; lang: Lang; day: (n: number) => string
  onPick: (i: 0 | 1) => void; onGo: () => void; onAgain: () => void; onLeave: () => void
}
export function Story({ state, profile, now, strategy, takes, lang, day, onPick, onGo, onAgain, onLeave }: Props) {
  const es = lang === "es"
  const head = useRef<HTMLHeadingElement>(null)
  const key = state.over ? "over" : (state.event?.id ?? state.just?.event.id + "!")
  useEffect(() => { head.current?.focus({ preventScroll: true }) }, [key])

  if (state.over) return <Ending {...{ state, profile, now, strategy, takes, lang, day, onAgain, onLeave }} head={head} />
  if (state.event) {
    const e = state.event, body = t(e.body(profile, now), lang)
    return (
      <div className="moment" key={e.id}>
        <h2 ref={head} tabIndex={-1}>{t(e.title, lang)}</h2>
        <p>{body}</p>
        <Say text={`${t(e.title, lang)}. ${body}`} voice={es ? "es-US" : "en-US"} lang={lang} />
        <div className="answers">{e.options.map((o, i) => <button key={i} onClick={() => onPick(i as 0 | 1)}>{t(o, lang)}</button>)}</div>
      </div>
    )
  }
  if (state.just) {
    const { event, pick, before } = state.just
    const d = changes(before, now)
    const pay = d.moved.find((m) => m.id === "pay" && m.from !== null && m.to !== null)
    const low = (r: Result) => Math.min(...r.cash.slice(0, HORIZON + 1))
    const lost = low(now) - low(before)
    return (
      <div className={"moment after" + (d.newlyMissed.length ? " bad" : "")} key={event.id + "!"}>
        <h2 ref={head} tabIndex={-1}>{t(event.after[pick], lang)}</h2>
        <ul>
          {pay && <li>{es ? "Primer pago" : "First pay"} <s>{day(pay.from!)}</s> <b>{day(pay.to!)}</b></li>}
          {d.newlyMissed.filter((x) => x.id === "rent").map((x) => <li key={x.day}>{es ? `Van a faltar ${money(x.short!)} para la renta del ${day(x.day)}` : `The ${day(x.day)} rent will be ${money(x.short!)} short`}</li>)}
          {!pay && Math.abs(lost) >= 1 && <li>{es ? "En el peor día" : "On the worst day"} <b>{money(low(now))}</b></li>}
        </ul>
        <p className="truth">{t(event.truth, lang)} <a href={SOURCES[event.source].url} target="_blank" rel="noreferrer">{SOURCES[event.source].name}</a></p>
        <button className="main" onClick={onGo}>{es ? "Seguir" : "Go on"}</button>
      </div>
    )
  }
  return null
}

function Ending({ state, profile, now, strategy, takes, lang, day, onAgain, onLeave, head }: Omit<Props, "onPick" | "onGo"> & { head: React.RefObject<HTMLHeadingElement | null> }) {
  const es = lang === "es"
  const all = useMemo(() => allPaths(profile, strategy, takes), [profile, strategy, takes])
  const mine = judge(state.picks, now), place = placeOf(mine, all), best = all[0]!
  const wrong = EVENTS.filter((e) => state.picks[e.id] !== undefined && best.picks[e.id] !== undefined && state.picks[e.id] !== best.picks[e.id])
  return (
    <div className={"moment ending" + (mine.missed ? " bad" : "")}>
      <h2 ref={head} tabIndex={-1}>{mine.missed ? (es ? `Se cerraron ${mine.missed} ${mine.missed === 1 ? "puerta" : "puertas"}` : `${mine.missed} ${mine.missed === 1 ? "door" : "doors"} closed`) : es ? "Llegaron a todos los plazos" : "They made every deadline"}</h2>
      <p>{now.settled === null || now.settled > HORIZON ? (es ? "A los 90 días todavía les falta algo." : "At 90 days something is still missing.") : es ? `Lo básico quedó listo el ${day(now.settled)}.` : `The basics were done by ${day(now.settled)}.`} {es ? `En el peor día tuvieron ${money(mine.low)}.` : `On the worst day they had ${money(mine.low)}.`}</p>
      {all.length > 1 && <>
        <p><b>{es ? `Había ${all.length} caminos. El tuyo quedó en el lugar ${place}.` : `There were ${all.length} ways this could go. Yours came in number ${place}.`}</b></p>
        <div className="paths" aria-hidden>{all.map((p, i) => <i key={i} className={(p.missed ? "shut" : "") + (i === place - 1 ? " you" : "")} />)}</div>
      </>}
      {wrong.length > 0 && <><p>{es ? "El mejor camino decidió distinto aquí:" : "The best one chose differently here:"}</p><ul>{wrong.map((e) => <li key={e.id}>{t(CARD[e.at] ?? RULES[e.at].title, lang)}: <b>{t(e.options[best.picks[e.id]!], lang)}</b></li>)}</ul></>}
      <div className="row"><button className="main" onClick={onAgain}>{es ? "Vivirlos otra vez" : "Live them again"}</button><button onClick={onLeave}>{es ? "Ver el plan" : "See the plan"}</button><a className="btn" href="#tuyo" onClick={(e) => { e.preventDefault(); onLeave(); document.getElementById("tuyo")?.scrollIntoView() }}>{es ? "Hacerlo con mi familia" : "Do it with my family"}</a></div>
      <p className="small">{es ? "Las sorpresas y sus montos son inventados. Los datos con enlace son reales." : "The surprises and their amounts are invented. The facts with a link are real."}</p>
    </div>
  )
}
