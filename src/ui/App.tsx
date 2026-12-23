import { useState } from "react"
import type { TaskId } from "../engine/rules"
import { Help } from "./Help"
import { Letters } from "./Letters"
import { Office } from "./Office"
import { Plan } from "./Plan"
import { useLang, usePage, useSaved } from "./store"

export function App() {
  const [lang, setLang] = useLang()
  const page = usePage()
  const { saved, set, forget } = useSaved()
  const [open, setOpen] = useState<TaskId | null>(null)
  const es = lang === "es"
  const tabs = [["plan", es ? "Mi plan" : "My plan"], ["cartas", es ? "Cartas" : "Letters"], ["oficina", es ? "En la oficina" : "At the office"], ["ayuda", es ? "Ayuda" : "Help"]] as const
  const here = tabs.some(([k]) => k === page) ? page : "plan"
  return (
    <>
      <header>
        <a className="brand" href="#/plan">LLEGUÉ</a>
        <nav aria-label={es ? "Páginas" : "Pages"}>{tabs.map(([k, name]) => <a key={k} href={`#/${k}`} aria-current={here === k ? "page" : undefined}>{name}</a>)}</nav>
        <button className="lang" lang={es ? "en" : "es"} onClick={() => setLang(es ? "en" : "es")}>{es ? "English" : "Español"}</button>
      </header>
      <main>
        {here === "plan" && <Plan profile={saved.profile} mine={saved.mine} letters={saved.letters} lang={lang} open={open} setOpen={setOpen}
          onProfile={(profile) => set((s) => ({ ...s, profile, mine: true }))} onForget={forget} />}
        {here === "cartas" && <Letters lang={lang} letters={saved.letters} onAdd={(l) => set((s) => ({ ...s, letters: [...s.letters, l] }))} onRemove={(i) => set((s) => ({ ...s, letters: s.letters.filter((_, n) => n !== i) }))} />}
        {here === "oficina" && <Office profile={saved.profile} lang={lang} onOpen={(id) => { setOpen(id); location.hash = "#/plan" }} />}
        {here === "ayuda" && <Help lang={lang} />}
      </main>
      <footer><p>{es ? "Información general de Massachusetts, no asesoría legal. Ninguna familia recién llegada ha probado LLEGUÉ todavía." : "General information for Massachusetts, not legal advice. No newly arrived family has tried LLEGUÉ yet."}</p></footer>
    </>
  )
}
