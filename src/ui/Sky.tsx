import { useEffect, useRef } from "react"
import { HORIZON, type Door } from "../engine/sim"
import type { Lang, Text } from "../i18n"
import { t } from "../i18n"
import type { Fate } from "../town/lanterns"

export type Flight = { runs: (Door | null)[]; fates: Fate[]; bus: boolean }
const PUT_OUT: Record<Door["id"], Text> = {
  rent: { es: "la renta", en: "the rent" }, health: { es: "el seguro médico", en: "health insurance" },
  i9: { es: "los papeles del trabajo", en: "the job papers" }, ar11: { es: "el aviso de dirección", en: "the address notice" },
}
/** What the lanterns are saying, in words. */
export function Sky({ flight, cursor, lang, canBus, onFly, onClose }: { flight: Flight; cursor: number; lang: Lang; canBus: boolean; onFly: (bus: boolean) => void; onClose: () => void }) {
  const es = lang === "es", done = cursor >= HORIZON, total = flight.runs.length
  const up = flight.runs.filter((x) => !x || x.day > cursor).length
  const lost = (Object.keys(PUT_OUT) as Door["id"][]).map((id) => ({ id, n: flight.runs.filter((x) => x?.id === id && x.day <= cursor).length })).filter((x) => x.n).sort((a, b) => b.n - a.n)
  const head = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (done) head.current?.focus({ preventScroll: true }) }, [done])
  return (
    <div className="moment sky">
      <h2 ref={head} tabIndex={-1}><span className="lit">{up}</span> {done ? (es ? `de ${total} llegan al día 90` : `of ${total} reach day 90`) : es ? `de ${total} siguen en el aire` : `of ${total} still in the air`}</h2>
      <p>{flight.bus ? (es ? "La misma familia, con un trabajo al que no hay que manejar." : "The same family, with a job that needs no driving.")
        : es ? "Cada farol es la misma familia, con citas que se adelantan o se atrasan." : "Each lantern is the same family, with appointments that come early or late."}</p>
      {lost.length > 0 && <p>{es ? "Los apagó " : "Put out by "}{lost.map((x, i) => <span key={x.id}>{i ? ", " : ""}{t(PUT_OUT[x.id], lang)}: <b>{x.n}</b></span>)}.</p>}
      {done && <div className="row">
        {canBus && <button className="main" onClick={() => onFly(!flight.bus)}>{flight.bus ? (es ? "Volver a verlos manejando" : "See them with the driving job") : es ? "¿Y con un trabajo sin manejar?" : "And with a job without driving?"}</button>}
        <button onClick={onClose}>{es ? "Cerrar" : "Close"}</button>
      </div>}
    </div>
  )
}
