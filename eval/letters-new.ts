import type { Case } from "./letters"
/** Written after the second round of repairs. The reader has not been changed since. */
export const NEW: Case[] = [
  { name: "clinic bill help", kind: "money", day: "2027-06-04", text: `Riverside Clinic\nMay 5, 2027\nYou still owe $85. If you need a payment plan, call our office before June 4, 2027.` },
  { name: "court online", kind: "immigration", day: "2027-07-08", text: `Immigration Court Boston\nDate: 05/20/2027\nYour hearing will be held by video on July 8, 2027 at 1:30 PM. If you do not appear, a judge can order you removed.` },
  { name: "moved interview", kind: "immigration", day: "2027-06-22", text: `USCIS\nMay 3, 2027\nYour interview on June 1, 2027 has been moved to June 22, 2027 at 9:40 AM.` },
  { name: "snap report", kind: "benefits", day: "2027-07-10", text: `Department of Transitional Assistance\nNotice date: June 10, 2027\nFill out the SNAP report and send it back no later than July 10, 2027. Include pay stubs from the last four weeks.` },
  { name: "masshealth decision", kind: "health", day: "2027-08-09", text: `MassHealth\nDate: June 10, 2027\nWe denied your application. You can ask for a fair hearing within 60 days from the date of this notice.` },
  { name: "spanish school", kind: "school", day: "2027-05-14", text: `Escuela Guilmette\n3 de mayo de 2027\nEstimada familia: la reunión con la maestra es el viernes 14 de mayo a las 4:00 PM.` },
  { name: "spanish rent", kind: "unknown", day: "2027-07-01", text: `1 de junio de 2027\nEstimado inquilino:\nPor favor pague la renta atrasada a más tardar el 1 de julio de 2027.` },
  { name: "heat help", kind: "utility", day: "2027-04-30", text: `Fuel assistance program\nDate: April 2, 2027\nThe last day to apply for help with your gas or electric bill is April 30, 2027.` },
  { name: "rmv card", kind: "rmv", day: null, text: `Registry of Motor Vehicles\nJune 8, 2027\nYour new driver's license is enclosed. Destroy your old card.` },
  { name: "ssa call", kind: "ssa", day: "2027-05-19", text: `Social Security Administration\nMay 6, 2027\nWe will call you on May 19, 2027 about your Social Security number application. Have your passport ready.` },
  { name: "vaccine clinic", kind: "school", day: null, text: `School Health Office\nFree vaccines every Thursday from 3 to 5 PM. No insurance needed.` },
  { name: "lease renewal", kind: "unknown", day: "2027-07-15", text: `June 14, 2027\nDear tenant,\nYour lease ends August 31, 2027. Tell us by July 15, 2027 if you plan to stay.` },
  { name: "court answer", kind: "eviction", day: "2027-06-21", text: `Eastern Housing Court\nSummary process\nDate: June 7, 2027\nYou have 14 days to file an answer with the court.` },
  { name: "wic change", kind: "benefits", day: "2027-05-27", text: `WIC\nWe had to change your appointment. The new date is May 27, 2027 at 10:15 AM.` },
  { name: "water works", kind: "utility", day: null, text: `City Water and Sewer\nWork on your street began on June 1, 2027. You may see brown water for a few hours. No action is needed.` },
]
