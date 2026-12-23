import type { Case } from "./letters"
/** A last set, written after the repairs. The reader was not changed for it, so this is the number to trust. */
export const LAST: Case[] = [
  { name: "camp form", kind: "school", day: "2027-05-07", text: `East Boston School\n4/26/2027\nHello! If your child wants a spot in summer school, the form has to be back in the office by Friday, May 7th.` },
  { name: "hospital aid", kind: "money", day: "2027-04-14", text: `Harbor Hospital Billing\nDate: March 15, 2027\nYou can ask for help with this bill. Applications must reach us within thirty days of the date of this letter. Balance due: $1,204.00` },
  { name: "lease end", kind: "unknown", day: "2027-06-15", text: `June 1, 2027\nHello Marta,\nYour lease is over on August 31. Let me know by June 15 if you want to stay another year.` },
  { name: "visit window", kind: "utility", day: "2027-03-05", text: `Bay Electric Company\nFebruary 24, 2027\nA technician will visit on March 5, 2027 between 8 and 12 to change your electric meter. An adult must be home.` },
  { name: "spanish health", kind: "health", day: "2027-03-30", text: `MassHealth\nFecha: 28 de febrero de 2027\nTiene 30 días desde la fecha de este aviso para mandar los documentos.` },
  { name: "eoir move", kind: "immigration", day: "2027-04-27", text: `EOIR\nNotice of hearing in removal proceedings\nMarch 11, 2027\nThe hearing set for April 13, 2027 has been rescheduled to April 27, 2027 at 9:00 AM.` },
  { name: "wic food", kind: "benefits", day: "2027-02-28", text: `WIC\nYour food benefits for February expire on 02/28/2027. Unused food does not carry over.` },
  { name: "photo date", kind: "rmv", day: "2027-05-01", text: `REGISTRY OF MOTOR VEHICLES\nDate: O4/O1/2027\nReturn this form no later than O5/O1/2027 or your permit application will be closed.` },
  { name: "last day to sue", kind: "eviction", day: "2027-04-12", text: `Housing Court\nSummary Process Summons\nYour eviction case was entered on 03/29/2027. You must file your answer on or before 04/12/2027.` },
  { name: "deadline passed", kind: "benefits", day: null, text: `Department of Transitional Assistance\nDate: March 9, 2027\nWe did not get the papers that were due March 4, 2027. Your SNAP case is closed.` },
  { name: "survey", kind: "school", day: null, text: `Dear Families,\nWe would love to hear from you. Please fill out our short school survey when you have a moment.` },
  { name: "two weeks", kind: "health", day: "2027-05-25", text: `Health Connector\nMay 11, 2027\nPlease reply within two weeks so your health insurance does not stop.` },
  { name: "payment plan", kind: "utility", day: "2027-03-15", text: `City Water and Sewer\n3/1/2027\nYour payment plan starts March 15, 2027. The first payment of $40 must be made that day.` },
  { name: "bring back", kind: "ssa", day: "2027-04-19", text: `Social Security Administration\nMarch 5, 2027\nWe will hold your application for a Social Security number for 45 days. Bring your birth record before April 19, 2027.` },
  { name: "start of school", kind: "school", day: "2027-09-02", text: `Student Enrollment Center\nAugust 20, 2027\nYour student is enrolled. Please come to the main door on September 2, 2027 at 8:00 AM for the first day.` },
]
