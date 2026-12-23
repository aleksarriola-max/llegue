import { useRef, useState } from "react"
import { showDate } from "../engine/dates"
import { t, type Lang } from "../i18n"
import { LAST_TEST } from "../letters/score"
import { readLetter, type Reading } from "../letters/read"
import { Say } from "./speech"
import type { Letter } from "./store"

const SAMPLES: { es: string; en: string; text: string }[] = [
  { es: "Seguro médico", en: "Health insurance", text: "Massachusetts Health Connector\nDate: January 25, 2027\n\nDear Member,\n\nWe need more information about your health coverage. You must send proof of income within 30 days of the date of this notice. If we do not hear from you, your coverage may end." },
  { es: "Escuela", en: "School", text: "Public Schools, Office of Student Health\nFebruary 8, 2027\n\nDear Parent or Guardian,\n\nOur records show your child is missing two vaccines. Please provide immunization records to the school nurse by Friday, February 26, 2027." },
  { es: "Casero", en: "Landlord", text: "NOTICE TO QUIT\nMarch 5, 2027\n\nYou owe rent in the amount of $1,900.00. You are hereby notified to vacate the premises within fourteen (14) days of receipt of this notice." },
]

async function readPhoto(file: File, onStep: (n: number) => void) {
  const { createWorker } = await import("tesseract.js")
  const worker = await createWorker("eng", 1, {
    workerPath: "/ocr/worker.min.js", corePath: "/ocr", langPath: "/ocr", workerBlobURL: false, cacheMethod: "none",
    logger: (m) => { if (m.status === "recognizing text") onStep(m.progress) },
  })
  try { return (await worker.recognize(file)).data.text } finally { await worker.terminate() }
}

export function Letters({ lang, letters, onAdd, onRemove }: { lang: Lang; letters: Letter[]; onAdd: (l: Letter) => void; onRemove: (i: number) => void }) {
  const es = lang === "es"
  const [text, setText] = useState("")
  const [reading, setReading] = useState<Reading | null>(null)
  const [step, setStep] = useState<number | null>(null)
  const [bad, setBad] = useState(false)
  const out = useRef<HTMLDivElement>(null)
  const read = (s: string) => { setText(s); setReading(s.trim() ? readLetter(s) : null); setTimeout(() => out.current?.scrollIntoView({ block: "nearest" }), 30) }
  const photo = async (file?: File) => {
    if (!file) return
    setBad(false); setReading(null); setStep(0)
    try {
      const got = await readPhoto(file, setStep)
      if (got.trim().length < 20) setBad(true)
      else read(got)
    } catch { setBad(true) } finally { setStep(null) }
  }
  const added = reading?.deadline && letters.some((l) => l.day === reading.deadline!.day && l.title === t(reading.lines[0], lang))
  return (
    <section className="page">
      <h1>{es ? "¿Qué dice esta carta?" : "What does this letter say?"}</h1>
      <p>{es ? "Toma una foto de una carta en inglés. La leemos aquí mismo, en tu teléfono: la foto no sale de él y no se guarda." : "Take a photo of a letter in English. We read it right here on your phone: the photo never leaves it and isn't saved."}</p>
      <div className="two">
        <div>
          <label className="main file">{es ? "Foto de la carta" : "Photo of the letter"}<input type="file" accept="image/*" capture="environment" onChange={(e) => { void photo(e.target.files?.[0]); e.target.value = "" }} /></label>
          {step !== null && <p role="status">{es ? "Leyendo la foto" : "Reading the photo"}… {Math.round(step * 100)}%</p>}
          {bad && <p role="alert" className="alert">{es ? "No pude leer la foto. Prueba con más luz y la hoja derecha, o escribe el texto." : "I couldn't read the photo. Try more light and a straight page, or type the text."}</p>}
          <p className="samples">{es ? "O prueba una carta inventada:" : "Or try an invented letter:"} {SAMPLES.map((s) => <button key={s.en} onClick={() => read(s.text)}>{es ? s.es : s.en}</button>)}</p>
          <textarea className="letter" rows={11} value={text} onChange={(e) => { setText(e.target.value); setReading(null) }} aria-label={es ? "Texto de la carta" : "Letter text"} placeholder={es ? "O pega aquí el texto" : "Or paste the text here"} />
          <button disabled={!text.trim()} onClick={() => read(text)}>{es ? "Leer el texto" : "Read the text"}</button>
        </div>
        <div ref={out} aria-live="polite">
          {reading && (
            <div className={"reading" + (reading.help ? " urgent" : "")}>
              {reading.lines.map((l) => <p key={l.en}>{t(l, lang)}</p>)}
              <Say text={reading.lines.map((l) => t(l, lang)).join(" ")} voice={es ? "es-US" : "en-US"} lang={lang} />
              {reading.deadline && <>
                <p className="bigday">{showDate(reading.deadline.day, lang, true)}</p>
                <blockquote lang="en">{reading.deadline.quote}</blockquote>
                {reading.others.length > 0 && <p>{es ? "También habla de: " : "It also mentions: "}{reading.others.map((o) => showDate(o.day, lang)).join(", ")}.</p>}
                <button className="main" disabled={!!added} onClick={() => onAdd({ day: reading.deadline!.day, title: t(reading.lines[0], lang) })}>{added ? (es ? "Ya está en tu plan" : "It's in your plan") : es ? "Poner la fecha en mi plan" : "Add the date to my plan"}</button>
              </>}
              {reading.help && <p className="legal">{t(reading.help, lang)} <a href="#/ayuda">{es ? "Ver a quién llamar" : "See who to call"}</a></p>}
              <p className="small">{es ? `En nuestra última prueba encontró bien la fecha en ${LAST_TEST.right} de ${LAST_TEST.of} cartas nuevas. Compara siempre con la carta.` : `In our last test it found the right date in ${LAST_TEST.right} of ${LAST_TEST.of} new letters. Always compare with the letter.`}</p>
            </div>
          )}
          {letters.length > 0 && <><h2>{es ? "Cartas en tu plan" : "Letters in your plan"}</h2><ul className="mine">{letters.map((l, i) => <li key={i}><span><b>{showDate(l.day, lang)}</b> {l.title}</span><button onClick={() => onRemove(i)}>{es ? "Quitar" : "Remove"}</button></li>)}</ul></>}
        </div>
      </div>
    </section>
  )
}
