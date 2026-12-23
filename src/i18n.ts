export type Lang = "es" | "en"
/** Every sentence a person reads exists in both languages, side by side. */
export type Text = { es: string; en: string }
export const t = (text: Text, lang: Lang) => text[lang]
export const money = (n: number) => (n < 0 ? "-$" : "$") + Math.abs(Math.round(n)).toLocaleString("en-US")
