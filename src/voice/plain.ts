/** Lowercase, no accents, no punctuation: the way we compare what people say. */
export const plain = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9$ ]+/g, " ").replace(/\s+/g, " ").trim()
