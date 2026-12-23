import { t, type Lang } from "../i18n"
import { addDays } from "./dates"
import { RULES, SOURCES } from "./rules"
import type { Profile, Result } from "./sim"
import { DOORS } from "./words"

export type Extra = { day: string; title: string }
const clean = (s: string) => s.replace(/([\\;,])/g, "\\$1").replace(/\r?\n/g, "\\n")

/** RFC 5545 wants lines of at most 75 bytes. */
function fold(line: string) {
  const bytes = new TextEncoder()
  const out: string[] = []
  let part = ""
  for (const ch of line) {
    if (bytes.encode(part + ch).length > 73) {
      out.push(part)
      part = " "
    }
    part += ch
  }
  return [...out, part].join("\r\n")
}

/** The plan as a calendar file. It lives in the person's own phone; we keep nothing. */
export function calendar(p: Profile, r: Result, extras: Extra[], lang: Lang, stamp = new Date()) {
  const now = stamp.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z"
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//LLEGUE//ES", "CALSCALE:GREGORIAN"]
  const event = (uid: string, day: string, title: string, note: string, warnDays: number) =>
    lines.push(
      "BEGIN:VEVENT", `UID:${uid}@llegue`, `DTSTAMP:${now}`, `DTSTART;VALUE=DATE:${day.replaceAll("-", "")}`,
      `SUMMARY:${clean(title)}`, `DESCRIPTION:${clean(note)}`,
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${clean(title)}`, `TRIGGER:-P${warnDays}D`, "END:VALARM", "END:VEVENT",
    )
  for (const x of r.tasks) {
    if (x.start === null) continue
    const rule = RULES[x.id]
    event(x.id, addDays(p.arrival, x.start), t(rule.title, lang),
      `${rule.bring.map((b) => "- " + t(b, lang)).join("\n")}\n${SOURCES[rule.sources[0]!].url}`, 1)
  }
  for (const d of r.doors) event(`door-${d.id}-${d.day}`, addDays(p.arrival, d.day), "⏰ " + t(DOORS[d.id], lang), "", 7)
  extras.forEach((e, i) => event(`letter-${i}-${e.day}`, e.day, "✉️ " + e.title, "", 3))
  return [...lines, "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n"
}
