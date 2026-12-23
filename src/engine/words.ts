import type { Text } from "../i18n"
import type { TaskId } from "./rules"
import type { Door, Strategy } from "./sim"

export const DOORS: Record<Door["id"], Text> = {
  health: { es: "Último día para el seguro médico", en: "Last day for health insurance" },
  i9: { es: "Último día para enseñar tus papeles en el trabajo", en: "Last day to show your papers at work" },
  ar11: { es: "Último día para avisar tu nueva dirección", en: "Last day to report your new address" },
  rent: { es: "Día de pagar la renta", en: "Rent is due" },
}
export const PLANS: Record<Strategy, { name: Text; line: Text }> = {
  fast: { name: { es: "Rápido", en: "Fast" }, line: { es: "Un trámite detrás de otro, el dinero primero.", en: "One errand after another, money first." } },
  safe: { name: { es: "Con calma", en: "Steady" }, line: { es: "Los plazos primero, y días libres entre trámites.", en: "Deadlines first, with free days between errands." } },
  kids: { name: { es: "Niños primero", en: "Kids first" }, line: { es: "Escuela y comida antes que lo demás.", en: "School and food before the rest." } },
}
/** The few words that fit on a card. */
export const CARD: Record<TaskId, Text> = {
  address: { es: "Tu dirección", en: "Your address" }, legal: { es: "Ayuda legal", en: "Legal help" },
  ssn: { es: "Seguro Social", en: "Social Security" }, bank: { es: "Banco", en: "Bank" },
  health: { es: "Seguro médico", en: "Insurance" }, school: { es: "Escuela", en: "School" },
  wic: { es: "Comida (WIC)", en: "Food (WIC)" }, permit: { es: "Permiso", en: "Permit" },
  road: { es: "Licencia", en: "License" }, convert: { es: "Licencia", en: "License" },
  job: { es: "Buscar trabajo", en: "Find a job" }, i9: { es: "Papeles I-9", en: "I-9 papers" },
  move: { es: "Mudanza", en: "Move" }, ar11: { es: "Avisar a USCIS", en: "Tell USCIS" },
}
