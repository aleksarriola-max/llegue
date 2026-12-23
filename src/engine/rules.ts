import type { Text } from "../i18n"

/** The day we read these pages, in copies saved during December. `enroll` and `fees` were read only in extracts. */
export const CHECKED = "2026-12-23"

export type Source = { name: string; url: string }

export const SOURCES = {
  ssa: { name: "Social Security (SSA), EN-05-10096", url: "https://www.ssa.gov/pubs/EN-05-10096.pdf" },
  enroll: { name: "Commonwealth of Massachusetts, 2027 Open Enrollment", url: "https://mass.gov/news/governor-healey-kicks-off-2027-health-connector-open-enrollment-encourages-residents-to-get-covered" },
  moved: { name: "Massachusetts Health Policy Commission, enrollment waivers", url: "https://masshpc.gov/opp/open-enrollment-waiver" },
  sixty: { name: "City of Boston, Health Connector enrollment", url: "https://www.boston.gov/node/16561461" },
  school: { name: "Massachusetts DESE, guide for families", url: "https://doe.mass.edu/commissioner/spec-advisories/families-students-guide.pdf" },
  wic: { name: "Mass.gov, apply for WIC", url: "https://mass.gov/how-to/apply-for-the-women-infants-children-wic-nutrition-program" },
  wicStatus: { name: "Massachusetts DESE, immigrant and refugee resources", url: "https://www.doe.mass.edu/ele/resources/immigrant-refugee.html" },
  bank: { name: "Consumer Financial Protection Bureau", url: "https://consumerfinance.gov/askcfpb/929/can-i-get-checking-account-without-social-security-number.html" },
  permit: { name: "Mass.gov, learner's permit documents", url: "https://www.mass.gov/doc/class-d-m-learners-permit-document-checklist/download" },
  permitHow: { name: "Mass.gov, apply for a learner's permit", url: "https://www.mass.gov/how-to/apply-for-a-passenger-class-d-learners-permit" },
  fees: { name: "Mass.gov, standard license fees", url: "https://www.mass.gov/news/registry-of-motor-vehicles-announces-pre-registration-available-july-1-in-preparation-for-work-and-family-mobility-act-allowing-all-residents-to-apply-for-a-standard-drivers-license-regardless-of-immigration-status-0" },
  convert: { name: "Mass.gov, transfer a foreign license", url: "https://www.mass.gov/how-to/transfer-your-drivers-license-from-a-foreign-country" },
  i9: { name: "USCIS, Handbook for Employers", url: "https://uscis.gov/i-9-central/form-i-9-resources/handbook-for-employers-m-274/40-completing-section-2-employer-review-and-verification" },
  ar11: { name: "USCIS Policy Manual, changes of address", url: "https://uscis.gov/es/node/98810" },
  deposit: { name: "Mass.gov, paying a security deposit", url: "https://www.mass.gov/info-details/learn-about-paying-a-security-deposit" },
  receipt: { name: "Mass.gov, security deposits and last month's rent", url: "https://www.mass.gov/info-details/security-deposits-and-last-months-rent" },
  legal: { name: "Mass.gov, immigration legal aid list", url: "https://www.mass.gov/doc/immigration-legal-aid-referral-list/download" },
  children: { name: "Mass.gov, Children's Medical Security Plan", url: "https://www.mass.gov/childrens-medical-security-plan" },
  retake: { name: "Mass.gov, learner's permit exam overview", url: "https://www.mass.gov/doc/learners-permit-exam-overview/download" },
  notario: { name: "Massachusetts Attorney General, notario fraud", url: "https://www.mass.gov/immigrationscams" },
  raft: { name: "Mass.gov, RAFT flyer", url: "https://www.mass.gov/doc/raft-printable-flyer/download" },
  sss: { name: "Selective Service System", url: "https://www.sss.gov" },
} satisfies Record<string, Source>

/** Numbers that come from an official page. Nothing else may be called a deadline. */
export const OFFICIAL = {
  ssnWaitDays: 10,
  // Two pages together: one says moving here counts as a life event, the other gives 60 days after a life event.
  healthWindowDays: 60,
  openEnrollment: { from: "2026-10-23", to: "2027-01-23" },
  i9BusinessDays: 3,
  addressChangeDays: 10,
  depositReceiptDays: 30,
  moveInRents: 3, // first month, last month and a deposit of up to one more
  feePermit: 30,
  feeRoadTest: 35,
  feeLicense: 50,
  feeConvert: 115,
} as const

/** Our own guesses. The screen calls them guesses and lets the person change them. */
export const GUESS = {
  address: 5, legal: 1, ssn: 14, bank: 1, health: 3, school: 7, wic: 14,
  permit: 14, road: 28, convert: 14, job: 21, i9: 1, move: 1, ar11: 1,
  firstPayAfter: 14,
} as const

export type TaskId = Exclude<keyof typeof GUESS, "firstPayAfter">
export type Area = "papers" | "work" | "home" | "kids"

export type Rule = {
  area: Area
  title: Text
  why: Text
  bring: Text[]
  sources: (keyof typeof SOURCES)[]
  say: Text
}

const passport: Text = { es: "Pasaporte", en: "Passport" }
const proof: Text = { es: "Un papel con tu nombre y tu dirección", en: "A paper with your name and address" }

export const RULES: Record<TaskId, Rule> = {
  address: {
    area: "home",
    title: { es: "Un papel con tu dirección", en: "Proof of your address" },
    why: { es: "Lo piden para la licencia y para WIC. Sirve un contrato, un recibo de luz o una carta que te llegó.", en: "You need it for a license and for WIC. A lease, a utility bill or mail sent to you can work." },
    bring: [{ es: "Contrato, recibo o carta a tu nombre", en: "Lease, bill or letter in your name" }],
    sources: ["wic", "permit"],
    say: { es: "Necesito una prueba de mi dirección.", en: "I need proof of my address." },
  },
  legal: {
    area: "papers",
    title: { es: "Habla con ayuda legal", en: "Talk to legal help" },
    why: { es: "Algunos trámites de migración tienen su propio plazo. LLEGUÉ no los calcula. Una persona de ayuda legal sí puede ver tu caso.", en: "Some immigration steps have their own deadlines. LLEGUÉ doesn't work them out. A legal aid worker can look at your case." },
    bring: [{ es: "Todos tus papeles de migración", en: "All your immigration papers" }],
    sources: ["legal"],
    say: { es: "Quiero una cita con ayuda legal de inmigración.", en: "I would like an appointment for immigration legal help." },
  },
  ssn: {
    area: "papers",
    title: { es: "Número de Seguro Social", en: "Social Security number" },
    why: { es: "Es gratis. El Seguro Social recomienda esperar 10 días después de llegar, para que ya puedan ver tus datos. Si lo pediste con tu permiso de trabajo o tu visa, no lo pidas otra vez.", en: "It's free. Social Security recommends waiting 10 days after you arrive, so they can find your records. If you asked for it with your work permit or visa, don't apply again." },
    bring: [{ es: "Pasaporte vigente, original", en: "Current passport, the original" }, { es: "Papel que te permite trabajar, original", en: "Document that lets you work, the original" }, { es: "Acta de nacimiento, si la tienes. No sirven copias", en: "Birth certificate, if you have it. Copies don't count" }],
    sources: ["ssa"],
    say: { es: "Quiero pedir un número de Seguro Social.", en: "I would like to apply for a Social Security number." },
  },
  bank: {
    area: "work",
    title: { es: "Cuenta de banco", en: "Bank account" },
    why: { es: "No necesitas Seguro Social para abrirla. Muchos creen que sí y esperan semanas. Cada banco decide qué otros papeles acepta.", en: "You don't need a Social Security number to open one. Many people think so and wait for weeks. Each bank decides which other papers it takes." },
    bring: [passport, proof],
    sources: ["bank"],
    say: { es: "Quiero abrir una cuenta. Todavía no tengo Seguro Social.", en: "I would like to open an account. I don't have a Social Security number yet." },
  },
  health: {
    area: "papers",
    title: { es: "Seguro médico", en: "Health insurance" },
    why: { es: "Mudarte desde otro país te abre una ventana para entrar. Son 60 días: confírmalos con el Health Connector, porque pueden pedirte prueba. Pregunta también por MassHealth. Hay un plan para menores de 19 años con cualquier ingreso.", en: "Moving here from another country opens a window to sign up. It's 60 days: confirm it with the Health Connector, since they may ask for proof. Ask about MassHealth too. There is a plan for children under 19 at any income." },
    bring: [{ es: "Fecha en que llegaste", en: "The date you arrived" }, { es: "Ingresos de la familia", en: "Family income" }, { es: "Papeles de migración, si los tienes", en: "Immigration papers, if you have them" }],
    sources: ["moved", "sixty", "enroll", "children"],
    say: { es: "Me acabo de mudar a Massachusetts y quiero seguro médico.", en: "I just moved to Massachusetts and I would like health insurance." },
  },
  school: {
    area: "kids",
    title: { es: "Escuela de los niños", en: "School for the kids" },
    why: { es: "La escuela tiene que inscribirlos sin importar su estatus. No pueden pedirte papeles de migración. Si vives con familia y no tienes contrato, primero inscriben y después te ayudan.", en: "The school must enroll them whatever their status. It can't ask for immigration papers. If you share a home and have no lease, they enroll first and help you after." },
    bring: [{ es: "Algo que muestre la edad", en: "Something that shows their age" }, { es: "Dónde viven", en: "Where you live" }, { es: "Vacunas, si las tienes", en: "Vaccine records, if you have them" }],
    sources: ["school"],
    say: { es: "Quiero inscribir a mi hijo en la escuela.", en: "I would like to enroll my child in school." },
  },
  wic: {
    area: "kids",
    title: { es: "Comida con WIC", en: "Food from WIC" },
    why: { es: "Ayuda con comida para embarazadas y niños menores de 5 años. No pregunta por tu estatus migratorio. Hay un límite de ingresos.", en: "Helps with food during pregnancy and for children under 5. It doesn't ask about immigration status. There is an income limit." },
    bring: [{ es: "Identificación", en: "ID" }, proof, { es: "Prueba de ingresos", en: "Proof of income" }],
    sources: ["wic", "wicStatus"],
    say: { es: "Quiero pedir WIC para mi hijo.", en: "I would like to apply for WIC for my child." },
  },
  permit: {
    area: "work",
    title: { es: "Examen para aprender a manejar", en: "Learner's permit test" },
    why: { es: "Es el primer paso de la licencia. El examen se puede hacer en español: 25 preguntas, pasas con 18. La licencia estándar no pide probar tu estatus migratorio.", en: "The first step to a license. You can take the test in Spanish: 25 questions, 18 to pass. A standard license doesn't ask you to prove immigration status." },
    bring: [{ es: "Pasaporte o identificación consular", en: "Passport or consular ID" }, { es: "Un segundo papel: acta de nacimiento, cédula o licencia de tu país", en: "A second paper: birth certificate, national ID or license from your country" }, { es: "Traducción certificada de lo que no esté en inglés", en: "Certified translation of anything not in English" }, proof, { es: "Seguro Social, o la declaración de que no tienes", en: "Social Security number, or the form that says you have none" }],
    sources: ["permit", "permitHow", "fees"],
    say: { es: "Tengo una cita para el permiso de aprendizaje.", en: "I have an appointment for a learner's permit." },
  },
  road: {
    area: "work",
    title: { es: "Examen de manejo y licencia", en: "Road test and license" },
    why: { es: "Con el permiso practicas y después haces el examen en la calle.", en: "With the permit you practice, then take the test on the road." },
    bring: [{ es: "Permiso de aprendizaje", en: "Learner's permit" }, { es: "Una persona con licencia que cumpla los requisitos", en: "A licensed driver who meets the rules" }],
    sources: ["fees"],
    say: { es: "Vengo a mi examen de manejo.", en: "I am here for my road test." },
  },
  convert: {
    area: "work",
    title: { es: "Cambia tu licencia", en: "Transfer your license" },
    why: { es: "Con licencias de algunos países se cambia sin examen escrito ni de manejo. Cuesta $115.", en: "Licenses from some countries transfer with no written or road test. It costs $115." },
    bring: [{ es: "Tu licencia original, vigente", en: "Your original license, not expired" }, passport, proof],
    sources: ["convert"],
    say: { es: "Quiero cambiar mi licencia de otro país.", en: "I would like to transfer my foreign license." },
  },
  job: {
    area: "work",
    title: { es: "Buscar trabajo y empezar", en: "Find a job and start" },
    why: { es: "Aquí empieza a entrar dinero. Tú dijiste si necesitas manejar para llegar.", en: "This is when money starts coming in. You told us if you need to drive to get there." },
    bring: [{ es: "Papel que te permite trabajar", en: "Document that lets you work" }],
    sources: ["i9"],
    say: { es: "¿Cuándo puedo empezar a trabajar?", en: "When can I start working?" },
  },
  i9: {
    area: "work",
    title: { es: "Enseña tus papeles en el trabajo", en: "Show your papers at work" },
    why: { es: "Es el formulario I-9. El patrón revisa tus papeles en los 3 días hábiles después de que empiezas. Tú eliges qué papeles de la lista enseñar.", en: "This is Form I-9. Your employer checks your papers within 3 business days of your start. You choose which papers from the list to show." },
    bring: [{ es: "Papeles de la lista del I-9, originales", en: "Original papers from the I-9 list" }],
    sources: ["i9"],
    say: { es: "Estos son mis papeles para el I-9.", en: "These are my documents for the I-9." },
  },
  move: {
    area: "home",
    title: { es: "Múdate a tu casa", en: "Move to your own place" },
    why: { es: "Al entrar solo te pueden cobrar el primer mes, el último, un depósito de hasta un mes y la cerradura. En 10 días te deben dar una hoja con los daños que ya tenía la casa. Revísala y devuélvela firmada en 15 días, para que no te los cobren. En 30 días, el recibo del banco del depósito.", en: "To move in, they can only charge first month, last month, a deposit of up to one month, and a new lock. Within 10 days they must give you a list of damage already there. Check it and return it signed within 15 days, so you aren't charged for it. Within 30 days, the bank receipt for your deposit." },
    bring: [{ es: "Dinero para entrar", en: "Move-in money" }, passport],
    sources: ["deposit", "receipt"],
    say: { es: "Quiero un recibo por el depósito, por favor.", en: "I would like a receipt for the deposit, please." },
  },
  ar11: {
    area: "papers",
    title: { es: "Avisa que te mudaste", en: "Report your new address" },
    why: { es: "Casi toda persona que no es ciudadana debe avisar a USCIS dentro de los 10 días de mudarse. Se hace en internet. Avisar al correo no cuenta.", en: "Almost everyone who isn't a citizen must tell USCIS within 10 days of moving. You can do it online. Telling the post office doesn't count." },
    bring: [{ es: "Dirección vieja y nueva", en: "Old and new address" }],
    sources: ["ar11"],
    say: { es: "Quiero avisar que cambié de dirección.", en: "I would like to report a change of address." },
  },
}

/** Things people will hear about that are out of date or that we could not confirm. */
export const NOTES: { title: Text; body: Text; source: keyof typeof SOURCES }[] = [
  {
    title: { es: "Hombres de 18 a 25: Servicio Selectivo", en: "Men 18 to 25: Selective Service" },
    body: { es: "Antes había que registrarse en 30 días. La ley cambió el 18 de diciembre de 2026: ahora el gobierno los registra solo. Como es muy nuevo, confirma en sss.gov que apareces.", en: "You used to have 30 days to register. The law changed on December 18, 2026: the government now does it by itself. It's very new, so check on sss.gov that you're listed." },
    source: "sss",
  },
  {
    title: { es: "«Tienes 30 días para sacar la licencia»", en: "“You have 30 days to get a license”" },
    body: { es: "Lo repiten varias universidades, pero no lo encontramos en Mass.gov. No lo contamos como plazo. Mass.gov dice que puedes manejar con tu licencia extranjera como visitante.", en: "Several universities say it, but we didn't find it on Mass.gov. We don't count it as a deadline. Mass.gov says you may drive on a foreign license as a visitor." },
    source: "convert",
  },
]
