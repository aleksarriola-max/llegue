import type { TaskId } from "../engine/rules"
import type { Placed } from "../engine/sim"
import { plain } from "./plain"

const WORDS: [RegExp, TaskId[]][] = [
  [/\b(licencia|manejar|conducir|carro|rmv|license|drive|driving|permiso de aprendizaje|permit)\b/, ["permit", "convert", "road"]],
  [/\b(seguro social|social security|ssn|numero social)\b/, ["ssn"]],
  [/\b(seguro medico|seguro de salud|doctor|medico|salud|masshealth|health|insurance|hospital)\b/, ["health"]],
  [/\b(escuela|colegio|clases|school|inscribir|enroll)\b/, ["school"]],
  [/\b(wic|leche|formula|comida|food|milk)\b/, ["wic"]],
  [/\b(banco|cuenta|bank|account)\b/, ["bank"]],
  [/\b(cambie de direccion|mude|mudanza|new address|moved|uscis)\b/, ["ar11", "move"]],
  [/\b(rentar|departamento|apartamento|apartment|deposito|deposit|rent)\b/, ["move"]],
  [/\b(prueba de direccion|direccion|address)\b/, ["address"]],
  [/\b(i 9|i9|papeles del trabajo)\b/, ["i9"]],
  [/\b(trabajo|trabajar|empleo|job|work)\b/, ["job", "legal"]],
  [/\b(abogado|legal|asilo|migracion|inmigracion|lawyer|asylum|immigration|corte|court|visa)\b/, ["legal"]],
]

/** Picks the step of this family's own plan that a spoken question is about. Null when unsure. */
export function ask(question: string, tasks: Placed[]): TaskId | "legal" | null {
  const q = plain(question)
  for (const [re, ids] of WORDS) {
    if (!re.test(q)) continue
    const mine = ids.find((id) => tasks.some((x) => x.id === id))
    if (mine) return mine
    if (ids.includes("legal")) return "legal"
  }
  return null
}
