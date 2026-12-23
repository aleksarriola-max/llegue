import { useState } from "react"
import type { Profile } from "../engine/sim"
import type { Lang } from "../i18n"
import { story } from "../voice/story"
import { Mic } from "./speech"
import { validProfile } from "./store"

export function Questions({ profile, mine, lang, onDone, onForget }: { profile: Profile; mine: boolean; lang: Lang; onDone: (p: Profile) => void; onForget: () => void }) {
  const es = lang === "es"
  const [p, set] = useState(profile)
  const [kids, setKids] = useState(profile.kids.join(", "))
  const [said, setSaid] = useState("")
  const [heard, setHeard] = useState<number | null>(null)
  const [bad, setBad] = useState(false)
  const put = (part: Partial<Profile>) => set((old) => ({ ...old, ...part }))
  const pick = <K extends keyof Profile>(k: K, options: [Profile[K], string][]) => (
    <div className="pick">{options.map(([v, label]) => <label key={String(v)}><input type="radio" name={k} checked={p[k] === v} onChange={() => put({ [k]: v } as Partial<Profile>)} /><span>{label}</span></label>)}</div>
  )
  const cash = (k: "rent" | "living" | "savings" | "pay", label: string) => (
    <label className="cashin"><span>{label}</span><span className="dollar">$<input type="number" inputMode="numeric" min={0} max={1000000} value={Number.isNaN(p[k]) ? "" : p[k]} onChange={(e) => put({ [k]: e.target.valueAsNumber })} /></span></label>
  )
  const listen = () => {
    const got = story(said, new Date().toISOString().slice(0, 10))
    put(got)
    if (got.kids) setKids(got.kids.join(", "))
    setHeard(Object.keys(got).length)
  }
  const done = () => {
    const ages = kids.split(/[^\d]+/).filter(Boolean).map(Number)
    const next = { ...p, kids: ages }
    if (!validProfile(next)) return setBad(true)
    setBad(false)
    onDone(next)
  }
  return (
    <section id="tuyo" className="ask">
      <h2>{es ? "Ahora con tu familia" : "Now with your family"}</h2>
      <p>{es ? "Seis preguntas. No pedimos tu nombre ni tu estatus migratorio, y las respuestas se quedan en este teléfono." : "Six questions. We don't ask your name or immigration status, and your answers stay on this phone."}</p>
      <details>
        <summary>{es ? "Prefiero contarlo hablando" : "I'd rather say it out loud (in Spanish)"}</summary>
        <Mic voice="es-US" lang={lang} label={es ? "Hablar" : "Speak"} onText={setSaid} />
        <textarea rows={3} value={said} onChange={(e) => setSaid(e.target.value)} aria-label={es ? "Tu historia" : "Your story, in Spanish"} placeholder="Llegué hace dos semanas con mi esposa y mis hijos de 4 y 9 años…" />
        <button disabled={!said.trim()} onClick={listen}>{es ? "Llenar las preguntas" : "Fill in the questions"}</button>
        {heard !== null && <p role="status">{heard ? (es ? `Entendí ${heard} respuestas. Revísalas abajo: las demás siguen como estaban.` : `I understood ${heard} answers. Check them below: the rest stay as they were.`) : es ? "No entendí ninguna respuesta. Llena las preguntas abajo." : "I didn't understand any answers. Fill in the questions below."}</p>}
        <p className="small">{es ? "Al hablar, tu navegador puede mandar tu voz a su empresa para volverla texto. Si no quieres, escribe." : "When you speak, your browser may send your voice to its maker to turn it into text. If you'd rather not, type."}</p>
      </details>
      <ol className="six">
        <li><h3>{es ? "¿Qué día llegaste a Massachusetts?" : "What day did you arrive in Massachusetts?"}</h3><input type="date" value={p.arrival} onChange={(e) => put({ arrival: e.target.value })} aria-label={es ? "Día de llegada" : "Arrival day"} /></li>
        <li><h3>{es ? "¿Quiénes son?" : "Who came?"}</h3>{pick("adults", [[1, es ? "Un adulto" : "One adult"], [2, es ? "Dos adultos" : "Two adults"]])}
          <label className="kids">{es ? "Edad de los niños" : "Kids' ages"}<input value={kids} onChange={(e) => setKids(e.target.value)} placeholder="4, 9" inputMode="text" /></label></li>
        <li><h3>{es ? "¿Tienes un papel que te permite trabajar?" : "Do you have a document that lets you work?"}</h3>{pick("workDoc", [["yes", es ? "Sí" : "Yes"], ["no", es ? "No" : "No"], ["unsure", es ? "No sé" : "Not sure"]])}</li>
        <li><h3>{es ? "¿Necesitas manejar para trabajar?" : "Do you need to drive to work?"}</h3>{pick("drives", [[true, es ? "Sí" : "Yes"], [false, "No"]])}
          {p.drives && pick("license", [["convertible", es ? "Tengo licencia de México, Canadá, Francia, Alemania, Corea del Sur o Taiwán" : "I have a license from Mexico, Canada, France, Germany, South Korea or Taiwan"], ["other", es ? "Tengo licencia de otro país" : "I have one from another country"], ["none", es ? "No tengo licencia" : "I have no license"]])}</li>
        <li><h3>{es ? "¿Dónde duermes ahora?" : "Where do you sleep now?"}</h3>{pick("housing", [["rent", es ? "Rento" : "I rent"], ["family", es ? "Con familia o amigos" : "With family or friends"]])}
          {cash("rent", p.housing === "rent" ? (es ? "Renta al mes" : "Rent a month") : es ? "Renta que piensas pagar después" : "Rent you expect to pay later")}</li>
        <li><h3>{es ? "¿Cómo está el dinero?" : "How is the money?"}</h3>{cash("savings", es ? "Ahorros" : "Savings")}{cash("living", es ? "Lo demás que gastas al mes" : "Everything else you spend a month")}{p.workDoc === "yes" && cash("pay", es ? "Lo que esperas ganar al mes" : "What you expect to earn a month")}</li>
      </ol>
      {bad && <p role="alert" className="alert">{es ? "Falta algo: revisa la fecha, las edades y el dinero." : "Something is missing: check the date, the ages and the money."}</p>}
      <div className="row"><button className="main" onClick={done}>{es ? "Ver mis 90 días" : "See my 90 days"}</button>
        {mine && <button className="plainbtn" onClick={onForget}>{es ? "Borrar todo lo mío" : "Erase everything of mine"}</button>}</div>
    </section>
  )
}
