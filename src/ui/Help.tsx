import { useState } from "react"
import { t, type Lang } from "../i18n"
import { PLACES } from "../places"
import { mapLink } from "./Plan"

export function Help({ lang }: { lang: Lang }) {
  const es = lang === "es"
  const [town, setTown] = useState("")
  const towns = [...new Set(PLACES.map((p) => p.town).filter((x) => x !== "*"))]
  const show = PLACES.filter((p) => !town || p.town === town || p.town === "*")
  return (
    <section className="page">
      <h1>{es ? "Gente que ayuda" : "People who help"}</h1>
      <p>{es ? "Todos salen en páginas oficiales o en su propia página. Llama antes de ir: los horarios cambian." : "All of them appear on official pages or their own. Call before you go: hours change."}</p>
      <div className="samples"><button aria-pressed={!town} onClick={() => setTown("")}>{es ? "Todos" : "All"}</button>{towns.map((x) => <button key={x} aria-pressed={town === x} onClick={() => setTown(x)}>{x}</button>)}</div>
      <ul className="places">{show.map((p) => (
        <li key={p.name}><h2>{p.name}</h2><p>{t(p.does, lang)}</p>
          <div className="row">{p.phone && <a className="btn" href={`tel:${p.phone}`}>{es ? "Llamar" : "Call"} {p.phone}</a>}{p.address && <a className="btn" href={mapLink(p.address)} target="_blank" rel="noreferrer">{es ? "Cómo llegar" : "Directions"}</a>}{p.url && <a className="btn" href={p.url} target="_blank" rel="noreferrer">{es ? "Abrir" : "Open"}</a>}</div>
          <p className="small">{p.address ?? (es ? "Todo Massachusetts" : "All of Massachusetts")} · <a href={p.source} target="_blank" rel="noreferrer">{es ? "fuente" : "source"}</a></p></li>))}</ul>
    </section>
  )
}
