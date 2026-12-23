import type { Text } from "../i18n"
import { plain } from "./plain"

/** What people behind a counter usually ask for. Anything else is shown in English and never guessed. */
const HEARD: [RegExp, Text][] = [
  [/\b(don t need|do not need|not necessary|no need)\b/, { es: "Dice que algo no hace falta. Pídele que lo escriba.", en: "They say something isn't needed. Ask them to write it down." }],
  [/\b(proof of (your )?(address|residen\w+)|utility bill|copy of (the|your) lease|something with your address)\b/, { es: "Te pide una prueba de tu dirección: contrato, recibo o carta.", en: "They want proof of your address: lease, bill or letter." }],
  [/\b(passport|photo id|identification|some id|your id)\b/, { es: "Te pide tu pasaporte o una identificación.", en: "They want your passport or an ID." }],
  [/\bbirth certificate\b/, { es: "Te pide el acta de nacimiento.", en: "They want a birth certificate." }],
  [/\b(vaccin\w+|immuni[sz]ation|shot records?)\b/, { es: "Te pide las vacunas.", en: "They want vaccine records." }],
  [/\b(social security (number|card)|your social)\b/, { es: "Te pregunta por tu número de Seguro Social. Si no tienes, dilo.", en: "They ask for your Social Security number. If you have none, say so." }],
  [/\b(work permit|employment authorization|work authorization|green card)\b/, { es: "Te pide el papel que te permite trabajar.", en: "They want the document that lets you work." }],
  [/\b(pay ?stubs?|proof of income|how much do you (make|earn))\b/, { es: "Te pregunta por tus ingresos.", en: "They ask about your income." }],
  [/\b(translat\w+)\b/, { es: "Habla de una traducción. Pregunta qué papel hay que traducir.", en: "They mention a translation. Ask which paper needs it." }],
  [/\b(original)\b/, { es: "Quiere el papel original, no una copia.", en: "They want the original, not a copy." }],
  [/\b(fill (this |it |that )?(out|in)|complete (this|the) form)\b/, { es: "Tienes que llenar un formulario.", en: "You need to fill out a form." }],
  [/\b(sign (here|this|it)|signature)\b/, { es: "Te pide que firmes. Puedes pedir tiempo para leer antes.", en: "They want you to sign. You can ask for time to read first." }],
  [/\b(come back|return (on|next|tomorrow)|another day)\b/, { es: "Tienes que volver otro día. Pide que te escriba la fecha.", en: "You need to come back. Ask them to write the date." }],
  [/\b(make|made|have|need) an appointment\b/, { es: "Pregunta por una cita, o dice que hace falta una.", en: "It's about an appointment." }],
  [/\b(in the mail|by mail|mail it)\b/, { es: "Te va a llegar por correo.", en: "It will come by mail." }],
  [/\b(have a seat|take a seat|wait (here|over)|your number|call your name)\b/, { es: "Espera tu turno.", en: "Wait for your turn." }],
  [/\b(fee|pay|costs?|dollars|cash|credit card)\b/, { es: "Habla de un pago. Pide que te escriba cuánto.", en: "It's about a payment. Ask them to write how much." }],
  [/\b(interpreter|speak spanish)\b/, { es: "Habla de un intérprete. Di que sí.", en: "They mention an interpreter. Say yes." }],
]
export function hear(english: string): Text[] {
  const said = plain(english)
  return HEARD.filter(([re]) => re.test(said)).map(([, text]) => text)
}

export const HELPFUL: { es: string; en: string }[] = [
  { es: "Hablo español. ¿Hay un intérprete?", en: "I speak Spanish. Is there an interpreter?" },
  { es: "¿Me lo puede escribir, por favor?", en: "Could you write that down, please?" },
  { es: "Más despacio, por favor.", en: "More slowly, please." },
  { es: "¿Qué papel me falta?", en: "Which paper am I missing?" },
  { es: "¿Cuándo es el último día?", en: "What is the last day to do this?" },
  { es: "¿Me puede dar un papel que diga que vine hoy?", en: "Can you give me something that shows I came today?" },
]
