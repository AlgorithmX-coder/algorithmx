/* Two invented websites for Module 13, "Show what you can do": Roleways, a
 * jobs site (search, filters, adverts, Apply with a CV, Report this job,
 * your profile), and Fernley Recruitment, an agency's test page (a typing
 * test and an Excel test). Neither copies a real site: sites like Indeed
 * and LinkedIn work the same way. Pure: addresses, adverts, search and
 * filters, and the typing test's sums. No React, no DOM. Unit-tested. */

/* ---------- Roleways, the jobs site ---------- */

export const RW_HOST = "www.roleways.example";
export const RW_HOME = `https://${RW_HOST}/`;
export const RW_JOBS = `${RW_HOME}jobs`;
export const RW_PROFILE = `${RW_HOME}profile`;
export const RW_FROM = { name: "Roleways", address: "applications@roleways.example" };

export const isJobsUrl = (url: string) => url.startsWith(RW_HOME);

export type JobType = "Full-time" | "Part-time" | "Temporary";
export const JOB_TYPES: JobType[] = ["Full-time", "Part-time", "Temporary"];
/** Distances the filter offers, in miles from the town searched. */
export const MILES = [5, 10, 25];

export interface Job {
  id: string;
  title: string;
  employer: string;
  town: string;
  /** Miles from the middle of Leicester. */
  miles: number;
  type: JobType;
  pay: string;
  hours: string;
  /** Posted, as the list says it ("2 days ago"). */
  posted: string;
  /** Words a search for it might use. */
  words: string[];
  /** One line for the results list. */
  blurb: string;
  /** The advert, paragraph by paragraph. */
  about: string[];
  /** "What we're looking for". */
  asks: string[];
  /** "What we offer". */
  offers: string[];
  scam?: boolean;
}

/** The advert Jordan applies for. */
export const TARGET = "marlowe-office-admin";
/** The fake one. */
export const SCAM = "quickstart-admin";

export const JOBS: Job[] = [
  {
    id: TARGET,
    title: "Office Administrator",
    employer: "Marlowe Property Services",
    town: "Leicester LE1",
    miles: 1.5,
    type: "Full-time",
    pay: "£24,500 a year",
    hours: "Monday to Friday, 9am to 5pm",
    posted: "2 days ago",
    words: ["office", "administrator", "admin", "administration", "receptionist", "clerk"],
    blurb: "Answer tenants, keep our records up to date and book repair jobs for 400 rented homes.",
    about: [
      "We look after 400 rented homes across Leicester. Our office administrator is the first person tenants speak to, and keeps the office running.",
      "You'll answer the phone and the team inbox, book repair jobs with our contractors, and keep tenant records and files up to date. Full training is given in how lettings work.",
    ],
    asks: [
      "Experience helping customers, face to face or on the phone",
      "Confident with Outlook, Word and Excel",
      "Organised, with care for records and files",
      "Able to book appointments and keep a calendar up to date",
      "Able to start in January",
    ],
    offers: ["25 days' holiday plus bank holidays", "Workplace pension", "Free parking on site. A driving licence is not needed."],
  },
  {
    id: SCAM,
    title: "Office Administrator, start this week",
    employer: "QuickStart Admin Group",
    town: "Leicester (work from home)",
    miles: 0,
    type: "Full-time",
    pay: "£42,000 a year for 25 hours a week",
    hours: "Choose your own hours",
    posted: "Just posted",
    words: ["office", "administrator", "admin", "administration", "data", "entry", "remote", "home"],
    blurb: "No experience needed. Pre-selected candidates start this week. Earn £42,000 from home.",
    about: [
      "Congratulations, you have been pre-selected! No experience or interview needed. Work from home, choose your own hours and earn £42,000 a year.",
      "To secure your place, pay £49.99 for your DBS check and training pack today. Places are limited.",
      "Then message our hiring manager, Kerry, on WhatsApp on 07700 900914. Do not reply through this site: we are quicker on WhatsApp.",
    ],
    asks: ["A phone that can use WhatsApp", "£49.99 for your DBS check and training pack"],
    offers: ["£42,000 a year for 25 hours a week", "Start this week, no interview"],
    scam: true,
  },
  {
    id: "belgrave-admin",
    title: "Admin Assistant",
    employer: "Belgrave Builders Merchants",
    town: "Leicester LE4",
    miles: 3,
    type: "Full-time",
    pay: "£23,400 a year",
    hours: "Monday to Friday, 8am to 4.30pm",
    posted: "5 days ago",
    words: ["admin", "assistant", "administration", "office", "clerk", "sales"],
    blurb: "Take trade orders on the phone, raise invoices and keep the yard's delivery diary.",
    about: ["A busy builders merchant needs an admin assistant to take trade orders by phone and email, raise invoices and keep the delivery diary.", "Training is given on our ordering system."],
    asks: ["Good on the phone", "Happy with Excel and email", "Careful with numbers"],
    offers: ["Staff discount", "Pension"],
  },
  {
    id: "fernley-data",
    title: "Data Entry Clerk, 3 months",
    employer: "Fernley Recruitment",
    town: "Leicester LE1",
    miles: 1,
    type: "Temporary",
    pay: "£13.10 an hour",
    hours: "Monday to Friday, 37.5 hours a week",
    posted: "1 week ago",
    words: ["data", "entry", "clerk", "admin", "office", "typing"],
    blurb: "Our client needs a data entry clerk for a busy order office. Typing and Excel tests first.",
    about: ["Our client, a food wholesaler, needs a data entry clerk for a busy order office for three months.", "You'll take our typing and Excel tests before we put you forward."],
    asks: ["Accurate typing", "Excel: sorting, filters and simple formulas"],
    offers: ["Weekly pay", "Could become permanent"],
  },
  {
    id: "hollies-reception",
    title: "Receptionist",
    employer: "The Hollies Dental Practice",
    town: "Wigston",
    miles: 4,
    type: "Part-time",
    pay: "£12.60 an hour",
    hours: "25 hours a week, some Saturdays",
    posted: "3 days ago",
    words: ["receptionist", "reception", "admin", "front", "desk", "office"],
    blurb: "Greet patients, answer the phone and book appointments for a friendly dental practice.",
    about: ["Greet patients, answer the phone and book appointments for a friendly family dental practice.", "Full training on our booking system."],
    asks: ["A warm manner with people", "Organised", "Can work some Saturdays"],
    offers: ["Free dental check-ups", "Pension"],
  },
  {
    id: "oadby-admin",
    title: "Admin Assistant, part-time",
    employer: "Oadby Community Centre",
    town: "Oadby",
    miles: 4.5,
    type: "Part-time",
    pay: "£12.40 an hour",
    hours: "20 hours a week, mornings",
    posted: "4 days ago",
    words: ["admin", "assistant", "administration", "office", "bookings"],
    blurb: "Take room bookings, answer emails and keep the centre's diary up to date.",
    about: ["Take room bookings, answer emails and keep the centre's diary up to date."],
    asks: ["Friendly on the phone", "Confident with email and a shared calendar"],
    offers: ["Mornings only"],
  },
  {
    id: "melton-admin",
    title: "Office Administrator",
    employer: "Vale Farm Foods",
    town: "Melton Mowbray",
    miles: 15,
    type: "Full-time",
    pay: "£24,000 a year",
    hours: "Monday to Friday, 8.30am to 5pm",
    posted: "1 week ago",
    words: ["office", "administrator", "admin", "administration"],
    blurb: "Keep orders and deliveries moving for a family food business.",
    about: ["Keep orders and deliveries moving for a family food business."],
    asks: ["Office experience", "Excel"],
    offers: ["Free lunch on Fridays"],
  },
  {
    id: "lutterworth-office",
    title: "Office Junior",
    employer: "Swift Lane Logistics",
    town: "Lutterworth",
    miles: 14,
    type: "Full-time",
    pay: "£22,800 a year",
    hours: "Monday to Friday, 9am to 5.30pm",
    posted: "6 days ago",
    words: ["office", "junior", "admin", "administration", "logistics"],
    blurb: "Help our transport office with paperwork, phones and filing.",
    about: ["Help our transport office with paperwork, phones and filing."],
    asks: ["Willing to learn"],
    offers: ["Training", "Pension"],
  },
];

export const jobById = (id: string) => JOBS.find((j) => j.id === id);

export type JobsPage = "home" | "results" | "job" | "apply" | "applied" | "report" | "reported" | "profile";

export interface JobsQuery {
  what: string;
  where: string;
  jobType: JobType | "";
  miles: number;
}

/** Which page an address shows, its advert, and its search. */
export function jobsRoute(url: string): { page: JobsPage; job: string | null; q: JobsQuery } | null {
  if (!isJobsUrl(url)) return null;
  const [path, query = ""] = url.slice(RW_HOME.length).split("?");
  const parts = path.replace(/\/+$/, "").split("/");
  const params = new URLSearchParams(query);
  const t = params.get("type") ?? "";
  const q: JobsQuery = { what: params.get("q") ?? "", where: params.get("l") ?? "", jobType: (JOB_TYPES as string[]).includes(t) ? (t as JobType) : "", miles: Number(params.get("miles")) || 25 };
  const head = parts[0];
  const job = parts[1] ? decodeURIComponent(parts[1]) : null;
  const page: JobsPage = head === "jobs" ? "results" : head === "job" ? "job" : head === "apply" ? "apply" : head === "applied" ? "applied" : head === "report" ? "report" : head === "reported" ? "reported" : head === "profile" ? "profile" : "home";
  return { page, job, q };
}

export function searchUrl(q: JobsQuery): string {
  const p = new URLSearchParams();
  p.set("q", q.what.trim());
  p.set("l", q.where.trim());
  if (q.jobType) p.set("type", q.jobType);
  if (q.miles !== 25) p.set("miles", String(q.miles));
  return `${RW_JOBS}?${p.toString()}`;
}
export const jobUrl = (id: string) => `${RW_HOME}job/${id}`;
export const applyUrl = (id: string) => `${RW_HOME}apply/${id}`;
export const appliedUrl = (id: string) => `${RW_HOME}applied/${id}`;
export const reportUrl = (id: string) => `${RW_HOME}report/${id}`;
export const reportedUrl = (id: string) => `${RW_HOME}reported/${id}`;

export function jobsTitle(url: string): string {
  const r = jobsRoute(url);
  if (!r) return url;
  const j = r.job ? jobById(r.job) : undefined;
  switch (r.page) {
    case "results":
      return `${r.q.what || "Jobs"} jobs${r.q.where ? ` in ${r.q.where}` : ""} - Roleways`;
    case "job":
      return j ? `${j.title} - ${j.employer} - Roleways` : "Job not found - Roleways";
    case "apply":
      return j ? `Apply: ${j.title} - Roleways` : "Apply - Roleways";
    case "applied":
      return "Application sent - Roleways";
    case "report":
    case "reported":
      return "Report this job - Roleways";
    case "profile":
      return "Your profile - Roleways";
    default:
      return "Roleways - Find your next job";
  }
}

const low = (s: string) => s.trim().toLowerCase();
/** Leicester, or a Leicester postcode (LE1 to LE19). */
export const nearLeicester = (where: string) => /\bleicester\b|\ble\d{1,2}\b/i.test(where);

/** The adverts a search finds, nearest first. Words of three letters or more count. */
export function search(q: JobsQuery): Job[] {
  const words = low(q.what)
    .split(/[^a-z]+/)
    .filter((w) => w.length >= 3);
  if (!words.length || !nearLeicester(q.where)) return [];
  return JOBS.filter((j) => words.some((w) => j.words.some((x) => x.startsWith(w) || w.startsWith(x)) || low(j.title).includes(w)))
    .filter((j) => j.miles <= q.miles && (!q.jobType || j.type === q.jobType))
    .sort((a, b) => a.miles - b.miles);
}

/* ---------- the application ---------- */

export const REPORT_REASONS = [
  { k: "pay", label: "It asks me to pay for something" },
  { k: "offsite", label: "It asks me to talk off this site, on a messaging app" },
  { k: "tooGood", label: "The pay or the promises look too good to be true" },
  { k: "other", label: "Something else" },
] as const;

export function applicationEmail(j: Job, file: string): { subject: string; body: string } {
  return {
    subject: `Application sent: ${j.title} at ${j.employer}`,
    body: `Hi Jordan,\n\nYour application for ${j.title} at ${j.employer} has been sent.\n\nYou attached: ${file}\n\n${j.employer} will see your CV and your covering message. If they want to talk to you, they'll get in touch by email or phone. Most employers reply within two weeks.\n\nGood luck!\n\nRoleways\n\nYou are getting this email because you applied for a job on Roleways.`,
  };
}

/* ---------- Fernley Recruitment, the agency's tests ---------- */

export const FR_HOST = "www.fernleyrecruitment.example";
export const FR_HOME = `https://${FR_HOST}/`;
export const FR_TESTS = `${FR_HOME}tests`;
export const FR_TYPING = `${FR_HOME}tests/typing`;
export const FR_EXCEL = `${FR_HOME}tests/excel`;

export const isAgencyUrl = (url: string) => url.startsWith(FR_HOME);
export type AgencyPage = "tests" | "typing" | "excel";
export function agencyRoute(url: string): AgencyPage | null {
  if (!isAgencyUrl(url)) return null;
  const p = url.slice(FR_HOME.length).split("?")[0].replace(/\/+$/, "");
  return p === "tests/typing" ? "typing" : p === "tests/excel" ? "excel" : "tests";
}
export function agencyTitle(url: string): string {
  const r = agencyRoute(url);
  return r === "typing" ? "Typing test - Fernley Recruitment" : r === "excel" ? "Excel test - Fernley Recruitment" : "Your tests - Fernley Recruitment";
}

/** The passage to copy. Short, so it is fair at any steady speed. */
export const PASSAGE = "Please find attached this week's delivery report. Two orders arrived late, and one was short by four boxes. I have asked the supplier for a credit note.";
export const PASS_MARK = 95;

/** Levenshtein distance, two rows. */
export function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

/** Accuracy (whole per cent, rounded down) and speed (words of five
 *  characters a minute). Spaces at the ends and doubled spaces do not count
 *  against you; every other slip, and anything left out, does. */
export function scoreTyping(typed: string, ms: number, passage = PASSAGE): { accuracy: number; wpm: number } {
  const t = typed.replace(/\s+/g, " ").trim();
  const d = editDistance(t, passage);
  const accuracy = Math.max(0, Math.floor((1 - d / passage.length) * 100));
  const minutes = Math.max(ms, 1000) / 60_000;
  const wpm = Math.round(t.length / 5 / minutes);
  return { accuracy, wpm };
}

/** The Excel test: ten minutes on the clock, which never fails anyone. */
export const EXCEL_MINUTES = 10;
export const EXCEL_FILE = "Fernley Excel test.xlsx";
export const EXCEL_PATH = `Downloads/${EXCEL_FILE}`;
/** What it must be saved as, in Documents. */
export const EXCEL_SAVE_NAME = "Jordan Miles Excel test";
export const EXCEL_SAVED = `Documents/${EXCEL_SAVE_NAME}.xlsx`;

/** The orders in the test workbook: order, customer, region, amount. */
export const EXCEL_ROWS: [string, string, string, number][] = [
  ["T-101", "Patel Stores", "North", 148.5],
  ["T-102", "Green Leaf Cafe", "South", 92],
  ["T-103", "Bright Bakes", "North", 210.75],
  ["T-104", "Ashby Deli", "East", 64.2],
  ["T-105", "Corner Kitchen", "North", 133],
  ["T-106", "Mill House Hotel", "West", 385.4],
  ["T-107", "Fosse Farm Shop", "South", 57.9],
  ["T-108", "Daisy's Tearoom", "North", 76.35],
  ["T-109", "Canal Street Cafe", "East", 119.6],
  ["T-110", "Hinckley Pantry", "West", 98.45],
];
export const EXCEL_TOTAL = Math.round(EXCEL_ROWS.reduce((a, r) => a + r[3], 0) * 100) / 100;
export const EXCEL_NORTH = EXCEL_ROWS.filter((r) => r[2] === "North").length;

export const EXCEL_TASKS = [
  "In D13, total the Amount column with a formula.",
  "Sort the orders by Customer, A to Z.",
  "In G1, count the North orders with COUNTIF.",
  "Format D2 to D13 as currency: a £ sign and 2 decimal places.",
  "Filter the Region column to show only North.",
  `Save it in Documents as ${EXCEL_SAVE_NAME}.`,
];

/** The countdown: minutes and seconds left, and whether time is up (it never fails anyone). */
export function countdown(startedAt: number, now: number, minutes = EXCEL_MINUTES): { text: string; up: boolean } {
  const left = Math.max(0, startedAt + minutes * 60_000 - now);
  const s = Math.ceil(left / 1000);
  return { text: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`, up: left <= 0 };
}
