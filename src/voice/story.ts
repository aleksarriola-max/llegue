import { addDays, isIso } from "../engine/dates"
import type { Profile } from "../engine/sim"
import { plain } from "./plain"

const N: Record<string, number> = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 }
const M = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
const num = (w: string) => (/^\d+$/.test(w) ? +w : N[w])
const word = `(\\d+|${Object.keys(N).join("|")})`

/** Pulls what it can from a spoken story. The person sees every answer and confirms it before anything runs. */
export function story(said: string, today: string): Partial<Profile> {
  const s = plain(said.replace(/(\d)[.,](\d{3})\b/g, "$1$2"))
  const out: Partial<Profile> = {}
  const date = s.match(new RegExp(`\\b${word} de (${M.join("|")})(?: (?:de|del) (\\d{4}))?`))
  if (date) {
    const make = (y: number) => `${y}-${String(M.indexOf(date[2]!) + 1).padStart(2, "0")}-${String(num(date[1]!)).padStart(2, "0")}`
    let day = make(date[3] ? +date[3] : +today.slice(0, 4))
    if (!date[3] && day > today) day = make(+today.slice(0, 4) - 1)
    if (isIso(day)) out.arrival = day
  } else {
    const ago = s.match(new RegExp(`\\bhace ${word} (dias?|semanas?)`))
    if (ago) out.arrival = addDays(today, -num(ago[1]!)! * (ago[2]!.startsWith("s") ? 7 : 1))
    else if (/\b(llegue|llegamos) (hoy|ayer)\b/.test(s)) out.arrival = addDays(today, /ayer/.test(s) ? -1 : 0)
  }
  if (/\b(esposa|esposo|marido|mujer|pareja|novi[oa]|wife|husband)\b/.test(s)) out.adults = 2
  else if (/\b(vine sol[oa]|estoy sol[oa]|madre soltera|padre soltero)\b/.test(s)) out.adults = 1
  const ages = [...s.matchAll(new RegExp(`\\b${word}(?: (?:y|and|a) ${word})? (?:anos|years)`, "g"))].flatMap((m) => [m[1], m[2]]).filter(Boolean).map((w) => num(w!)!).filter((n) => n < 18)
  if (/\b(hij[oa]s?|nin[oa]s?|bebe|kids?|child|children)\b/.test(s)) {
    if (ages.length) out.kids = ages
  } else if (/\b(sin hijos|no tengo hijos)\b/.test(s)) out.kids = []
  if (/\bno (tengo|tenemos) (el )?(permiso|papeles)\b/.test(s)) out.workDoc = "no"
  else if (/\b(permiso de trabajo|puedo trabajar|green card|residencia)\b/.test(s)) out.workDoc = "yes"
  if (/\bno (necesito|necesitamos) (carro|manejar)\b/.test(s)) out.drives = false
  else if (/\b(necesito|tengo que) (el |un )?(manejar|carro)\b/.test(s)) out.drives = true
  if (/\b(con (mi|un|una) (familia|prim[oa]|herman[oa]|ti[oa]|amig[oa])|en casa de)\b/.test(s)) out.housing = "family"
  const rent = s.match(/\$? ?(\d{3,5})(?: dolares)? (?:de|por la|al mes de) (?:renta|alquiler)/) ?? s.match(/\b(?:renta|alquiler)(?: (?:es|son|de|cuesta|pago|pagamos))* \$? ?(\d{3,5})\b/)
  if (rent) { out.rent = +rent[1]!; out.housing ??= "rent" }
  const saved = s.match(/\b(?:tengo|tenemos|ahorrad[oa]s?|ahorros)[a-z ]{0,20}\$? ?(\d{3,6})\b/) ?? s.match(/\$? ?(\d{3,6})(?: dolares)? (?:ahorrad|en ahorros)/)
  if (saved) out.savings = +saved[1]!
  const thousand = s.match(new RegExp(`\\b(?:tengo|tenemos|ahorros de)[a-z ]{0,12} ${word} mil\\b`))
  if (thousand) out.savings = num(thousand[1]!)! * 1000
  return out
}
