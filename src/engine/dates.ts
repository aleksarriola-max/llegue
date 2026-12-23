import type { Lang } from "../i18n"

const DAY = 86_400_000
const parse = (iso: string) => Date.parse(iso + "T00:00:00Z")

export const isIso = (s: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(parse(s)) && new Date(parse(s)).toISOString().slice(0, 10) === s
export const addDays = (iso: string, n: number) => new Date(parse(iso) + n * DAY).toISOString().slice(0, 10)
export const daysBetween = (a: string, b: string) => Math.round((parse(b) - parse(a)) / DAY)
export const weekday = (iso: string) => new Date(parse(iso)).getUTCDay()

/** Skips Saturdays and Sundays. Federal holidays are not skipped, so the result is never later than the real one. */
export function addBusinessDays(iso: string, n: number) {
  let day = iso
  for (let left = n; left > 0; ) {
    day = addDays(day, 1)
    if (weekday(day) % 6 !== 0) left--
  }
  return day
}

export const showDate = (iso: string, lang: Lang, long = false) =>
  new Intl.DateTimeFormat(lang === "es" ? "es-US" : "en-US", {
    timeZone: "UTC", day: "numeric", month: long ? "long" : "short", ...(long ? { weekday: "long" as const } : {}),
  }).format(parse(iso))
