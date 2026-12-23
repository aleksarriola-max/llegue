import { useState } from "react"
import { addDays, showDate } from "../engine/dates"
import { RULES, type TaskId } from "../engine/rules"
import { simulate, type Profile } from "../engine/sim"
import { t, type Lang } from "../i18n"
import { ask } from "../voice/ask"
import { HELPFUL, hear } from "../voice/office"
import { Mic, Say, speak } from "./speech"

export function Office({ profile, lang, onOpen }: { profile: Profile; lang: Lang; onOpen: (id: TaskId) => void }) {
  const es = lang === "es"
  const [q, setQ] = useState("")
  const [heard, setHeard] = useState("")
  const [asked, setAsked] = useState<string | null>(null)
  const tasks = simulate(profile).tasks
  const id = asked ? ask(asked, tasks) : null
  const task = tasks.find((x) => x.id === id)
  const reply = asked === null ? null
    : id === null ? (es ? "No sé contestar eso. Llama a alguien de la página de Ayuda." : "I can't answer that. Call someone from the Help page.")
    : `${t(RULES[id].title, lang)}. ${task?.start != null ? (es ? `En tu plan: ${showDate(addDays(profile.arrival, task.start), lang)}. ` : `In your plan: ${showDate(addDays(profile.arrival, task.start), lang)}. `) : ""}${es ? "Lleva" : "Bring"}: ${RULES[id].bring.map((b) => t(b, lang)).join("; ")}.`
  const hits = heard ? hear(heard) : []
  return (
    <section className="page">
      <h1>{es ? "En la oficina" : "At the office"}</h1>
      <div className="two">
        <div>
          <h2>{es ? "Enséñale esto a la persona" : "Show this to the person"}</h2>
          <ul className="phrases">{HELPFUL.map((h) => <li key={h.en}><span lang="en">{h.en}<small lang="es">{h.es}</small></span><Say text={h.en} voice="en-US" lang={lang} /></li>)}</ul>
        </div>
        <div>
          <h2>{es ? "¿Qué te dijo?" : "What did they say?"}</h2>
          <Mic voice="en-US" lang={lang} label={es ? "Escuchar a la persona" : "Listen to the person"} onText={setHeard} />
          <p className="small">{es ? "Pide permiso antes de escuchar. Tu navegador puede mandar la voz a su empresa para volverla texto." : "Ask permission before listening. Your browser may send the voice to its maker to turn it into text."}</p>
          <textarea rows={2} lang="en" value={heard} onChange={(e) => setHeard(e.target.value)} aria-label={es ? "Lo que dijo en inglés" : "What they said in English"} placeholder="I need your passport and a proof of address." />
          <div aria-live="polite">{heard && (hits.length ? <ul className="hits">{hits.map((h) => <li key={h.en}>{t(h, lang)}</li>)}</ul> : <p>{es ? "No entendí qué te pide. Enséñale: " : "I didn't catch what they want. Show them: "}<b lang="en">Could you write that down, please?</b></p>)}</div>

          <h2>{es ? "Pregúntame por un trámite" : "Ask me about a step"}</h2>
          <Mic voice={es ? "es-US" : "en-US"} lang={lang} label={es ? "Preguntar" : "Ask"} onText={setQ} />
          <div className="row"><input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && q.trim() && setAsked(q)} aria-label={es ? "Tu pregunta" : "Your question"} placeholder={es ? "¿Qué necesito para la licencia?" : "What do I need for a license?"} />
            <button disabled={!q.trim()} onClick={() => setAsked(q)}>{es ? "Preguntar" : "Ask"}</button></div>
          <div aria-live="polite">{reply && <div className="answer"><p>{reply}</p><div className="row"><button onClick={() => speak(reply, es ? "es-US" : "en-US")}>{es ? "Escuchar" : "Listen"}</button>{task && id && <button onClick={() => onOpen(id)}>{es ? "Ver el trámite" : "See the step"}</button>}{!task && <a href="#/ayuda">{es ? "Ver ayuda" : "See help"}</a>}</div></div>}</div>
        </div>
      </div>
    </section>
  )
}
