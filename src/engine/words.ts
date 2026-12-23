import type { Text } from "../i18n"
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
