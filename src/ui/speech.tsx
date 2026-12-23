import { useEffect, useRef, useState } from "react"
import type { Lang } from "../i18n"

export function speak(text: string, lang: "en-US" | "es-US") {
  if (!("speechSynthesis" in window)) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = lang
  u.rate = 0.92
  speechSynthesis.speak(u)
}
export function Say({ text, voice, lang }: { text: string; voice: "en-US" | "es-US"; lang: Lang }) {
  if (!("speechSynthesis" in window)) return null
  return (
    <button className="icon" onClick={() => speak(text, voice)} aria-label={(lang === "es" ? "Escuchar: " : "Listen: ") + text}>
      <svg viewBox="0 0 24 24" aria-hidden><path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" /><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
    </button>
  )
}

type Recognizer = { lang: string; interimResults: boolean; start(): void; stop(): void; abort(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null }
const Maker = () => { const w = window as unknown as Record<string, (new () => Recognizer) | undefined>; return w["SpeechRecognition"] ?? w["webkitSpeechRecognition"] }

export function Mic({ voice, lang, label, onText }: { voice: "en-US" | "es-US"; lang: Lang; label: string; onText: (s: string) => void }) {
  const [on, setOn] = useState(false)
  const [bad, setBad] = useState(false)
  const now = useRef<Recognizer | null>(null)
  useEffect(() => () => now.current?.abort(), [])
  const Make = Maker()
  if (!Make) return <p className="small">{lang === "es" ? "Este navegador no puede escuchar. Escribe abajo." : "This browser can't listen. Type below."}</p>
  const toggle = () => {
    if (on) return now.current?.stop()
    const r = new Make()
    now.current = r
    r.lang = voice
    r.interimResults = true
    r.onresult = (e) => onText(Array.from({ length: e.results.length }, (_, i) => e.results[i]![0]!.transcript).join(" "))
    r.onend = () => setOn(false)
    r.onerror = () => { setBad(true); setOn(false) }
    setBad(false)
    setOn(true)
    r.start()
  }
  return (
    <div>
      <button className={"mic" + (on ? " on" : "")} onClick={toggle} aria-pressed={on}>
        <svg viewBox="0 0 24 24" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        {on ? (lang === "es" ? "Te escucho. Toca para parar" : "Listening. Tap to stop") : label}
      </button>
      {bad && <p className="small" role="alert">{lang === "es" ? "No pude escuchar. Escribe abajo." : "I couldn't listen. Type below."}</p>}
    </div>
  )
}
