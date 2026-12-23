import { useEffect, useState } from "react"
import { isIso } from "../engine/dates"
import { EXAMPLE, type Profile } from "../engine/sim"
import type { Lang } from "../i18n"

export type Letter = { day: string; title: string }
type Saved = { profile: Profile; mine: boolean; letters: Letter[] }
const KEY = "llegue"
const fresh = (): Saved => ({ profile: EXAMPLE, mine: false, letters: [] })

const whole = (n: unknown, max: number) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= max
export const validProfile = (p: Profile) =>
  isIso(p.arrival) && (p.adults === 1 || p.adults === 2) && Array.isArray(p.kids) && p.kids.length <= 8 && p.kids.every((k) => whole(k, 21)) &&
  ["yes", "no", "unsure"].includes(p.workDoc) && ["none", "convertible", "other"].includes(p.license) && ["rent", "family"].includes(p.housing) &&
  typeof p.drives === "boolean" && [p.rent, p.living, p.savings, p.pay].every((n) => whole(n, 1_000_000))

function load(): Saved {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null
    if (saved && validProfile(saved.profile) && Array.isArray(saved.letters)) return saved
  } catch { /* a full or blocked store only means we start fresh */ }
  return fresh()
}

/** Everything stays in this browser. There is no account and no server. */
export function useSaved() {
  const [saved, set] = useState(load)
  useEffect(() => {
    try {
      if (saved.mine || saved.letters.length) localStorage.setItem(KEY, JSON.stringify(saved))
      else localStorage.removeItem(KEY)
    } catch { /* same */ }
  }, [saved])
  return { saved, set, forget: () => set(fresh()) }
}

export function useLang() {
  const [lang, set] = useState<Lang>(() => {
    try { const l = localStorage.getItem("llegue-lang"); if (l === "es" || l === "en") return l } catch { /* same */ }
    return navigator.language.toLowerCase().startsWith("es") ? "es" : "en"
  })
  useEffect(() => {
    document.documentElement.lang = lang
    try { localStorage.setItem("llegue-lang", lang) } catch { /* same */ }
  }, [lang])
  return [lang, set] as const
}

const page = () => location.hash.replace(/^#\/?/, "") || "plan"
export function usePage() {
  const [now, set] = useState(page)
  useEffect(() => {
    const go = () => { set(page()); scrollTo(0, 0) }
    addEventListener("hashchange", go)
    return () => removeEventListener("hashchange", go)
  }, [])
  return now
}
