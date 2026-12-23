import { useEffect, useRef } from "react"
import type { Chain, Link, LinkId, Push } from "../engine/chain"
import { CARD } from "../engine/words"
import { money, t, type Lang, type Text } from "../i18n"

export type RowState = { bus: boolean; push: Push; go: boolean; done: boolean }
const NAME: Partial<Record<LinkId, Text>> = { pay: { es: "Primer pago", en: "First pay" }, home: { es: "Su casa", en: "Their home" }, job: { es: "Trabajo", en: "Job" } }
export const doorName = (id: LinkId, lang: Lang) => t(NAME[id] ?? CARD[id as keyof typeof CARD], lang)
export const canPush = (x: Link) => x.id !== "pay" && x.id !== "home"
const MOST = 28

type Props = { state: RowState; chain: Chain; luck: number; before: number; canBus: boolean; lang: Lang; day: (n: number) => string; onDays: (n: number) => void; onPush: () => void; onBus: (bus: boolean) => void; onUp: () => void; onClose: () => void }
/** What the doors are saying, in words. */
export function Row({ state, chain, luck, before, canBus, lang, day, onDays, onPush, onBus, onUp, onClose }: Props) {
  const es = lang === "es", { push, bus, go, done } = state, name = doorName(push.id, lang), { rent, spare } = chain
  const pay = chain.links.find((x) => x.id === "pay")!, alone = chain.links.filter((x) => x.falls).length === 1
  const days = (n: number) => `${n} ${es ? (n === 1 ? "día" : "días") : n === 1 ? "day" : "days"}`
  const head = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (done) head.current?.focus({ preventScroll: true }) }, [done])

  if (go && !done) return <div className="moment rowbox thin" aria-live="polite"><p>{es ? <><b>{name}</b> se atrasa {days(push.days)}…</> : <><b>{name}</b> slips {days(push.days)}…</>}</p></div>
  if (done) return (
    <div className={"moment rowbox" + (rent ? " bad" : "")}>
      <h2 ref={head} tabIndex={-1}>{rent ? (es ? "Se quedaron sin la renta" : "They can't pay the rent") : es ? "La casa sigue en pie" : "The home still stands"}</h2>
      {rent ? <p>{es ? <>{name}, {days(push.days)} tarde. El {day(rent.day)} faltan <b>{money(rent.short)}</b>.</> : <>{name}, {days(push.days)} late. On {day(rent.day)} they're <b>{money(rent.short)}</b> short.</>}</p>
        : alone && bus ? <p>{es ? "Esa puerta cae sola: el trabajo ya no la espera." : "That door falls alone: the job no longer waits for it."}</p>
        : <p>{es ? "El primer pago llega a tiempo" : "The first pay comes in time"}{pay.day !== null && <>, {es ? "el " : "on "}<b>{day(pay.day)}</b></>}. {spare === 0 ? (es ? "Un día más y no llegaban." : "One more day and they wouldn't make it.") : spare < 60 ? (es ? `Aún aguanta ${days(spare)} más.` : `It could still take ${days(spare)} more.`) : ""}</p>}
      <p className="odds"><b>{luck}</b> {es ? "de 200 futuros terminan bien si además hay retrasos al azar." : "of 200 futures work out once random delays are added."}{bus && before < luck && <> {es ? `Manejando eran ${before}.` : `With driving it was ${before}.`}</>}</p>
      <div className="row">
        {canBus && !bus && <button className="main" onClick={() => onBus(true)}>{es ? "¿Y con un trabajo sin manejar?" : "And with a job without driving?"}</button>}
        <button className={bus || !canBus ? "main" : ""} onClick={onUp}>{es ? "Levantar las puertas" : "Stand them up again"}</button>
        {bus && <button onClick={() => onBus(false)}>{es ? "Volver a manejar" : "Back to driving"}</button>}
        <button className="plainbtn" onClick={onClose}>{es ? "Cerrar" : "Close"}</button>
      </div>
    </div>
  )
  return (
    <div className="moment rowbox">
      <h2>{es ? "Cada trámite es una puerta" : "Every errand is a door"}</h2>
      <p>{bus ? (es ? "Al trabajo ya no llegan manejando. La licencia sale de la cadena." : "They no longer drive to work. The license leaves the chain.") : es ? "Si una se atrasa, empuja a la que sigue. La última es su casa." : "When one runs late, it pushes the next. The last one is their home."}</p>
      <label><span>{name}: <b>{days(push.days)}</b> {es ? "tarde" : "late"}</span>
        <input type="range" min={1} max={MOST} value={push.days} onChange={(e) => onDays(+e.target.value)} aria-valuetext={days(push.days)} /></label>
      <div className="row"><button className="main" onClick={onPush}>{es ? "Dejarla caer" : "Let it fall"}</button><button className="plainbtn" onClick={onClose}>{es ? "Cerrar" : "Close"}</button></div>
      <p className="small">{es ? "O toca otra puerta." : "Or tap another door."}</p>
    </div>
  )
}
