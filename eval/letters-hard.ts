import type { Case } from "./letters"
/** Written after the reader was finished, to break it. The first score is kept in eval/REPORT.md. */
export const HARD: Case[] = [
  { name: "no year", kind: "school", day: "2027-03-12", text: `Date: March 1, 2027\nDear Parent,\nPlease return the field trip form to your child's school by March 12.` },
  { name: "day before month", kind: "health", day: "2027-04-15", text: `MassHealth\nDate: April 1, 2027\nSend us the form by the 15th of April, 2027.` },
  { name: "one week", kind: "money", day: "2027-02-15", text: `February 8, 2027\nYour balance due is $90. Please pay within one week of the date of this letter.` },
  { name: "photo noise", kind: "utility", day: "2027-04-06", text: `Bay Electr1c Company\nB1ll date: 03/23/2027\nTo avoid shutoff, pay $214.80 by O4/06/2027.` },
  { name: "spanish letter", kind: "school", day: "2027-02-26", text: `Escuelas Públicas de Lawrence\n8 de febrero de 2027\nPor favor entregue las vacunas de su hijo antes del 26 de febrero de 2027.` },
  { name: "appeal and pay", kind: "benefits", day: "2027-03-10", text: `Department of Transitional Assistance\nDate: February 8, 2027\nYour SNAP will stop. To keep it while you appeal, ask for a hearing by March 10, 2027. You have 90 days from the date of this notice to appeal.` },
  { name: "effective end", kind: "health", day: "2027-05-31", text: `Massachusetts Health Connector\nMay 10, 2027\nYour coverage will end May 31, 2027 unless you act.` },
  { name: "must appear weekday", kind: "immigration", day: "2027-06-03", text: `USCIS\nInterview Notice\nYou are scheduled for an interview on: Thursday, June 3, 2027, 9:15 AM.` },
  { name: "past appointment", kind: "rmv", day: null, text: `Registry of Motor Vehicles\nDate: March 9, 2027\nYou missed your road test appointment on March 2, 2027. You can book a new one online.` },
  { name: "table layout", kind: "utility", day: "2027-03-22", text: `Merrimack Gas\nAccount 4471\nDue Date\n03/22/2027\nAmount\n$77.12` },
  { name: "deadline above", kind: "health", day: "2027-04-09", text: `MassHealth\nDate: March 10, 2027\nRESPOND BY: 04/09/2027\nWe need proof that you live in Massachusetts.` },
  { name: "ten business days", kind: "benefits", day: "2027-03-22", text: `WIC Program\nDate: March 8, 2027\nPlease call us within ten business days of the date of this letter.` },
  { name: "court date moved", kind: "immigration", day: "2027-08-17", text: `Immigration Court\nDate: 04/02/2027\nYour hearing on 05/11/2027 has been canceled. Your new hearing is scheduled for 08/17/2027 at 1:00 PM.` },
  { name: "ad trap", kind: "money", day: null, text: `CONGRATULATIONS! You are pre-approved for a loan. No payment for 90 days. Call today.` },
  { name: "quit from receipt", kind: "eviction", day: null, text: `NOTICE TO QUIT\nYou must vacate the premises within fourteen (14) days after you receive this notice.` },
  { name: "comma month", kind: "ssa", day: "2027-02-18", text: `Social Security Administration\nDate: January 19, 2027\nYou must reply before February 18 2027.` },
  { name: "iso", kind: "money", day: "2027-03-30", text: `Invoice\nIssued 2027-03-02\nPayment due 2027-03-30` },
  { name: "month end words", kind: "school", day: null, text: `Dear Families,\nPlease send vaccine records to the school before the end of the month.` },
  { name: "sixty days", kind: "health", day: "2027-05-07", text: `Massachusetts Health Connector\nDate: March 8, 2027\nYou have 60 days from the date of this notice to pick a health plan.` },
  { name: "two meetings", kind: "school", day: "2027-03-16", text: `School Enrollment Office\nMarch 1, 2027\nYour language test is scheduled for March 16, 2027. A meeting with the teacher is scheduled for March 23, 2027.` },
]
