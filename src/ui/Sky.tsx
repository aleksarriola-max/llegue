import { useEffect, useRef } from "react"
import { CARD } from "../engine/words"
import { HORIZON, type Door, type Future } from "../engine/sim"
import { money, t, type Lang, type Text } from "../i18n"
import type { Fate } from "../town/lanterns"

export type Flight = { runs: Future[]; fates: Fate[]; bus: boolean }
const PUT_OUT: Record<Door["id"], Text> = {
  rent: { es: "la renta", en: "the rent" }, health: { es: "el seguro médico", en: "health insurance" },
  i9: { es: "los papeles del trabajo", en: "the job papers" }, ar11: { es: "el aviso de dirección", en: "the address notice" },
}
type Props = { flight: Flight; cursor: number; near: number | null; lang: Lang; day: (n: number) => string; canBus: boolean; onNear: (i: number | null) => void; onFly: (bus: boolean) => void; onSkip: () => void; onClose: () => void }
/** What the lanterns are saying, in words. */
export function Sky({ flight, cursor, near, lang, day, canBus, onNear, onFly, onSkip, onClose }: Props) {
  const es = lang === "es", done = cursor >= HORIZON, total = flight.runs.length
  const up = flight.runs.filter((x) => !x.door || x.door.day > cursor).length
  const lost = (Object.keys(PUT_OUT) as Door["id"][]).map((id) => ({ id, n: flight.runs.filter((x) => x.door?.id === id && x.door.day <= cursor).length })).filter((x) => x.n).sort((a, b) => b.n - a.n)
  const head = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (done) head.current?.focus({ preventScroll: true }) }, [done, near])

  if (near !== null) {
    const { door, late, pay } = flight.runs[near]!, out = door && door.day <= cursor
    const step = (by: number) => onNear((near + by + total) % total)
    const other = flight.runs.findIndex((x, i) => i > near && !x.door !== !door), jump = other >= 0 ? other : flight.runs.findIndex((x) => !x.door !== !door)
    return (
      <div className="moment sky">
        <h2 ref={head} tabIndex={-1}>{es ? "Farol" : "Lantern"} {near + 1}</h2>
        <p><b>{out ? (es ? `Se apagó el ${day(door.day)}.` : `Went out on ${day(door.day)}.`) : done ? (es ? "Llegó al día 90." : "Reached day 90.") : es ? "Sigue en el aire." : "Still in the air."}</b></p>
        <ul>
          {late && <li>{es ? "Lo que más se atrasó: " : "What ran latest: "}<b>{t(CARD[late.id], lang)}</b>, {es ? `${late.days} ${late.days === 1 ? "día" : "días"} más` : `${late.days} more ${late.days === 1 ? "day" : "days"}`}</li>}
          {pay !== null && <li>{es ? "Primer pago: " : "First pay: "}<b>{day(pay)}</b></li>}
          {out && door.short ? <li>{es ? "Para la renta faltaron " : "The rent was short by "}<b>{money(door.short)}</b></li> : null}
        </ul>
        <div className="row"><button onClick={() => step(-1)} aria-label={es ? "Farol anterior" : "Previous lantern"}>‹</button><button onClick={() => step(1)} aria-label={es ? "Farol siguiente" : "Next lantern"}>›</button>
          {jump >= 0 && <button onClick={() => onNear(jump)}>{door ? (es ? "Uno que llegó" : "One that made it") : es ? "Uno que se apagó" : "One that went out"}</button>}
          <button className="main" onClick={() => onNear(null)}>{es ? "Ver todos" : "See them all"}</button></div>
      </div>
    )
  }
  if (!cursor) return (
    <div className="moment sky">
      <h2>{es ? `Una familia, ${total} futuros` : `One family, ${total} futures`}</h2>
      <p>{flight.bus ? (es ? "Los mismos, con un trabajo al que no hay que manejar." : "The same people, with a job that needs no driving.") : es ? "En cada farol van ellos. Solo cambia la suerte: citas que se adelantan o se atrasan." : "They are on every lantern. Only luck changes: appointments that come early or late."}</p>
    </div>
  )
  return (
    <div className="moment sky">
      <h2 ref={head} tabIndex={-1}><span className="lit">{up}</span> {done ? (es ? `de ${total} llegan al día 90` : `of ${total} reach day 90`) : es ? `de ${total} siguen en el aire` : `of ${total} still in the air`}</h2>
      {lost.length > 0 && <p>{es ? "Los apagó " : "Put out by "}{lost.map((x, i) => <span key={x.id}>{i ? ", " : ""}{t(PUT_OUT[x.id], lang)}: <b>{x.n}</b></span>)}.</p>}
      {done && <>
        <p>{up === total ? (es ? "Juntos dibujan su casa completa." : "Together they draw the whole house.") : up ? (es ? "Entre todos dibujaban su casa. Cada hueco es un farol que se apagó." : "Together they were drawing their house. Each gap is a lantern that went out.") : es ? "Iban a dibujar su casa. No quedó ninguno." : "They were going to draw their house. None are left."}</p>
        <p className="small">{es ? "Toca un farol para ver qué le pasó." : "Tap a lantern to see what happened to it."}</p>
      </>}
      <div className="row">
        {done ? <>
          {canBus && <button className="main" onClick={() => onFly(!flight.bus)}>{flight.bus ? (es ? "Volver a verlos manejando" : "See them with the driving job") : es ? "¿Y con un trabajo sin manejar?" : "And with a job without driving?"}</button>}
          <button onClick={() => onNear(Math.max(0, flight.runs.findIndex((x) => x.door)))}>{es ? "Ver uno de cerca" : "See one up close"}</button>
          <button className="plainbtn" onClick={onClose}>{es ? "Cerrar" : "Close"}</button>
        </> : <button onClick={onSkip}>{es ? "Saltar al día 90" : "Skip to day 90"}</button>}
      </div>
    </div>
  )
}
