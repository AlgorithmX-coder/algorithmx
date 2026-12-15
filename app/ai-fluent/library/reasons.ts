import type { ProfileKey } from "./jobs";

/* The one-line reason under each suggested module in the picker. Short
 * (eight words or so), tied to the job, and never a claim about the
 * person we cannot know. Looked up most specific first: the job title,
 * then its profile, then its group of jobs, then the module itself (job
 * modules only). No honest reason means no reason line. Data only, safe
 * on the client. */

type Reasons = Partial<Record<number, string>>;

type Group =
  | "office"
  | "finance"
  | "law"
  | "people"
  | "projects"
  | "customers"
  | "tech"
  | "build"
  | "trades"
  | "making"
  | "frontline"
  | "hands"
  | "guard"
  | "care"
  | "public";

const GROUPS: Record<Group, readonly ProfileKey[]> = {
  office: ["pa", "admin", "officeManager", "reception", "medReception", "newStarter"],
  finance: ["financeAssistant", "payables", "creditControl", "mgmtAccountant", "financeLead", "bookkeeper", "payroll", "audit", "tax", "treasury", "insurance", "moneyAdvice", "actuary"],
  law: ["solicitor", "litigator", "paralegal", "conveyancer", "inhouse", "compliance", "dataProtection", "cosec", "contracts"],
  people: ["hr", "recruiter", "learning"],
  projects: ["pm", "analyst", "buyer", "leader", "consultant", "teamLeader"],
  customers: ["sales", "bid", "marketing", "comms", "creative", "journalist", "support", "success", "estate", "complaints", "travel"],
  tech: ["developer", "itSupport", "data", "product", "itLeader"],
  build: ["structural", "civil", "services", "architect", "cad", "qs", "surveyor", "site", "safety", "planner"],
  trades: ["trade", "ownTrade", "builder", "mechanic", "soleTrader", "smallBusiness", "freelanceCreative", "grower", "farm", "personalService", "tutor", "funeral"],
  making: ["maintenance", "production", "quality", "facilities", "housing", "lab", "scientist", "energy"],
  frontline: ["warehouse", "warehouseOp", "logistics", "driver", "shopManager", "shopFloor", "hospitality", "kitchen", "tableService", "venue", "events"],
  hands: ["operative", "labourer", "goodsOperative", "cleaning", "kitchenPorter", "cleaningLead", "farmWorker"],
  guard: ["security", "securityLead", "enforcement", "cabinCrew", "passengerDriver"],
  care: ["clinicAdmin", "clinician", "nurse", "paramedic", "alliedHealth", "healthOther", "pharmacyCounter", "careWorker", "careManager", "social", "therapist"],
  public: ["teacher", "schoolSupport", "schoolOffice", "schoolLeader", "lecturer", "earlyYears", "civilService", "council", "police", "policeStaff", "fire", "forces", "charity", "volunteer", "faith"],
};

const GROUP_OF = new Map<ProfileKey, Group>(
  (Object.entries(GROUPS) as [Group, readonly ProfileKey[]][]).flatMap(([g, ps]) => ps.map((p) => [p, g] as [ProfileKey, Group])),
);

/* Each job module, said for anyone it is suggested to. */
export const MODULE_REASON: Reasons = {
  301: "You keep the diary and inbox moving",
  302: "You deal with visitors and callers",
  303: "You handle supplier invoices",
  304: "You explain the numbers each month",
  305: "You keep the books or the payroll",
  306: "You test records and evidence",
  307: "You rely on case law",
  308: "You review contracts",
  309: "You run property files",
  310: "You help choose who gets hired",
  311: "You handle complaints and grievances",
  312: "You turn know-how into training",
  313: "You report on progress",
  314: "You buy, quote or tender",
  315: "You take or approve minutes",
  316: "You lead people and make the calls",
  317: "You track rules that affect your work",
  318: "Clients rely on your references",
  319: "You write to customers about decisions",
  320: "You work from drawings",
  321: "You work with calculations",
  322: "You price, measure or report costs",
  323: "You survey and write it up",
  324: "You run or report on a site",
  325: "You deal with safety on site",
  326: "You quote for jobs",
  327: "You run your own business",
  328: "You find faults and fix kit",
  329: "You keep production running",
  330: "You look after buildings and repairs",
  331: "You keep lab records",
  332: "You meet clients and prospects",
  333: "You write for the public",
  334: "You make creative work",
  335: "You write property listings",
  336: "You answer customers and keep records",
  337: "You support systems or write code",
  338: "You move goods or run deliveries",
  339: "You run shifts on the floor",
  340: "You work in a health service",
  341: "You write care notes",
  342: "You write up cases and assessments",
  343: "You plan, teach or support learning",
  344: "You serve the public",
  345: "You raise money or support a cause",
  346: "You take instructions and report problems",
  347: "You work with food and allergens",
  348: "You write down what happened",
  349: "You work with patients",
  350: "You explain money products or decisions",
  351: "You work outdoors with land, plants or animals",
  352: "You look after clients and bookings",
  353: "You are learning a new job",
};

/* The skills, said for a group of jobs. A skill a group never gets has no line. */
const GROUP_REASON: Record<Group, Reasons> = {
  office: {
    201: "Your day runs through the inbox and diary",
    203: "Lists, logs and trackers live in spreadsheets",
    204: "You send letters, notices and documents",
    205: "You organise meetings and their follow-up",
    208: "The same questions come in again and again",
    209: "The same jobs come round every week",
    212: "Messages to take and pass on quickly",
  },
  finance: {
    201: "Invoices and queries arrive by email",
    202: "Statements, policies and reports run long",
    203: "Your numbers live in spreadsheets",
    204: "You send reports others rely on",
    206: "Rules and rates need a real source",
    209: "The same reports come round each month",
    210: "Invoice entry means a lot of clicking",
  },
  law: {
    201: "Clients and files run through email",
    202: "Bundles, contracts and files run long",
    203: "Figures and schedules must add up",
    204: "Your advice goes out in writing",
    205: "Meetings need an accurate record",
    206: "Every point needs a source you can cite",
    208: "People ask the same policy questions",
  },
  people: {
    201: "Candidates and staff write in by email",
    202: "Policies, cases and CVs run long",
    204: "You write guides, letters and slides",
    205: "Interviews and meetings need fair notes",
    208: "Staff ask the same policy questions",
  },
  projects: {
    201: "Your week runs through the inbox and diary",
    202: "You read long papers and bids",
    203: "Plans, budgets and trackers live in spreadsheets",
    204: "Your papers and slides go to others",
    205: "Meetings drive your actions and decisions",
    206: "Advice needs evidence you can show",
    209: "Reports are due every week",
  },
  customers: {
    201: "Customers and leads come in by email",
    202: "Tenders and briefs run long",
    203: "Pipelines and figures live in spreadsheets",
    204: "You send proposals, copy and decks",
    205: "Calls and meetings set your next steps",
    206: "Claims need sources you can show",
    207: "Your words should sound like you",
    208: "Customers ask the same questions",
    211: "Photos and visuals are part of the work",
    212: "Viewings and visits happen away from a desk",
  },
  tech: {
    201: "Tickets and requests arrive by email",
    203: "Data and reports live in spreadsheets",
    204: "You write up designs and decisions",
    205: "Stand-ups and reviews set the work",
    206: "Fixes and docs need a real source",
    208: "The same questions come in every week",
    209: "Checks and reports repeat every week",
    210: "Admin work is screen after screen",
    211: "People send screenshots of the problem",
  },
  build: {
    202: "Specs, reports and standards run long",
    203: "Schedules and quantities live in spreadsheets",
    204: "You issue reports others rely on",
    205: "Site meetings set the actions",
    206: "Policy and guidance need a real source",
    208: "The same standards come up again and again",
    211: "Site photos and sketches carry the detail",
    212: "Site visits happen away from a desk",
  },
  trades: {
    201: "Customers book and chase by email",
    203: "Prices, costs and cash in one place",
    204: "You send quotes and proposals",
    207: "Quotes and messages in your own words",
    211: "Photos of the job say it best",
    212: "Quotes and messages happen on the move",
  },
  making: {
    201: "Contractors and tenants write in by email",
    202: "Manuals, specs and records run long",
    203: "Logs and readings live in spreadsheets",
    204: "You write reports others rely on",
    205: "Shift meetings set the actions",
    206: "Results need a source you can cite",
    209: "Checks and reports repeat every week",
    211: "Readings, labels and paper logs to capture",
    212: "Jobs come in while you are out",
  },
  frontline: {
    201: "Suppliers and orders come in by email",
    203: "Stock and rotas live in spreadsheets",
    204: "Plans and briefs go to others",
    207: "Messages to customers in your own words",
    209: "Orders and reports repeat every week",
    211: "Delivery notes and labels to read fast",
    212: "You work away from a desk",
  },
  hands: {
    201: "Rotas and notices come by email",
    203: "Rotas and checklists live in spreadsheets",
    207: "Messages to the team in your own words",
    211: "Labels, notices and forms to read fast",
    212: "You work away from a desk",
  },
  guard: {
    203: "Logs and rotas live in spreadsheets",
    207: "Reports in your own words, every time",
    211: "Photos and paper logs to capture",
    212: "You work away from a desk",
  },
  care: {
    201: "Referrals and queries come by email",
    202: "Guidance and records run long",
    204: "You write letters and reports",
    205: "Meetings need careful minutes",
    206: "Clinical answers need a real source",
    207: "Notes in your own words, every time",
    211: "Forms and notes are often on paper",
    212: "You work away from a desk",
  },
  public: {
    201: "Requests come in by email",
    202: "Policies and guidance run long",
    203: "Records and returns live in spreadsheets",
    204: "You make resources, letters and reports",
    205: "Meetings need a fair record",
    206: "Facts need a source you can show",
    207: "Notes in your own words, every time",
    211: "Boards, worksheets and paper forms to capture",
    212: "You work away from a desk",
  },
};

/* Where a profile needs its own words. */
const PROFILE_REASON: Partial<Record<ProfileKey, Reasons>> = {
  officeManager: { 314: "You buy services for the office" },
  medReception: { 340: "You work in a health setting" },
  bookkeeper: { 327: "Helps if you work for yourself" },
  tax: { 317: "Tax rules keep changing" },
  insurance: { 319: "You write to customers about claims" },
  actuary: { 304: "You explain what the numbers mean" },
  complaints: { 202: "Complaint files run long", 311: "Some complaints run to many pages", 211: "Letters and forms often arrive on paper", 212: "You work away from a desk" },
  travel: { 211: "Tickets and documents to read fast", 212: "Bookings and changes on the go" },
  shopFloor: { 339: "Rotas and team messages come by phone" },
  kitchen: { 207: "Menus and notices in your own words" },
  police: { 211: "Notebooks and paper forms to capture" },
  policeStaff: { 211: "Notebooks and paper forms to capture" },
  forces: { 211: "Notebooks and paper forms to capture" },
  newStarter: { 202: "New policies and guides to take in" },
  kitchenPorter: { 347: "You work in a kitchen" },
  cleaningLead: { 330: "You report repairs and building faults" },
  venue: { 336: "Guests write in and leave reviews", 330: "You look after the building" },
  securityLead: { 339: "You run shifts and rotas", 325: "You assess risks on site" },
  cabinCrew: { 339: "You work rotas and shifts" },
  clinician: { 340: "You write clinic letters" },
  paramedic: { 348: "You record what happened on scene" },
  grower: { 327: "Helps if you work for yourself" },
  farm: { 327: "Helps if you run the business", 203: "Yields, costs and records in one place", 211: "Labels, tags and records to capture", 212: "You work away from a desk" },
  personalService: { 327: "Helps if you work for yourself" },
  tutor: { 327: "Helps if you work for yourself", 343: "You plan lessons and report progress", 204: "You make worksheets and reports", 211: "Worksheets and handwritten work to capture", 212: "Bookings and messages on the go" },
  funeral: { 352: "You look after families and arrangements", 204: "You write notices and letters", 211: "Forms and paper records to capture", 212: "Calls and messages happen on the move" },
  leader: { 313: "You read and send status reports", 315: "You sit on or report to a board" },
  consultant: { 316: "You advise leaders on decisions" },
  teamLeader: { 316: "You lead a team" },
  analyst: { 318: "Your findings must stand up" },
  bid: { 314: "You write and price tenders", 332: "Bids end in a pitch meeting" },
  comms: { 318: "Every claim needs a source" },
  journalist: { 318: "Every claim needs a source" },
  creative: { 333: "Your work gets published" },
  success: { 332: "You meet customers to grow accounts" },
  support: { 302: "You are the first point of contact" },
  structural: {
    202: "Specs, codes and reports run long",
    203: "Your schedules and loads live in spreadsheets",
    211: "Site photos and marked-up sketches",
  },
  qs: { 320: "You measure from drawings" },
  cad: { 320: "You produce and check drawings" },
  planner: { 320: "You read plans and drawings", 344: "Your decisions must survive a challenge" },
  site: { 313: "You report progress on site" },
  safety: { 317: "Safety rules keep changing" },
  mechanic: { 326: "You quote for repairs" },
  smallBusiness: { 316: "You make the calls in your business" },
  production: { 325: "Safety is part of every shift" },
  quality: { 317: "Standards and rules keep changing" },
  facilities: { 314: "You get quotes from contractors" },
  housing: { 344: "You serve tenants and the public" },
  scientist: { 318: "Your papers must cite real sources" },
  logistics: { 314: "You book carriers and suppliers" },
  shopManager: { 338: "You manage deliveries and stock" },
  hospitality: { 338: "You manage deliveries and stock" },
  events: { 333: "You promote events", 339: "You run staff on the day" },
  pharmacyCounter: { 339: "You serve customers at a counter" },
  careManager: { 339: "You run rotas and shifts" },
  schoolSupport: { 343: "You support children's learning" },
  earlyYears: { 343: "You plan and record children's learning" },
  lecturer: { 312: "You turn know-how into courses" },
  fire: { 325: "You assess risk for a living", 211: "Notebooks and paper forms to capture" },
};

/* Where one title needs its own words. Keep this short. */
const TITLE_REASON: Record<string, Reasons> = {
  "Self-employed electrician": { 328: "You find faults and fix installations" },
};

/* The phone and photo skills for someone on their feet, when their job has no line of its own. */
export const ON_FEET_REASON: Reasons = {
  212: "You work away from a desk",
  211: "Handy for notes and photos on the move",
};

export function reasonFor(title: string | null, profile: ProfileKey | null, n: number): string | null {
  if (title && TITLE_REASON[title]?.[n]) return TITLE_REASON[title][n] ?? null;
  if (!profile) return null;
  const own = PROFILE_REASON[profile]?.[n];
  if (own) return own;
  const group = GROUP_OF.get(profile);
  const byGroup = group ? GROUP_REASON[group][n] : undefined;
  if (byGroup) return byGroup;
  return MODULE_REASON[n] ?? null;
}

/* For the tests: every line, so their length and wording can be checked. */
export function everyReason(): string[] {
  return [
    ...Object.values(MODULE_REASON),
    ...Object.values(GROUP_REASON).flatMap((r) => Object.values(r)),
    ...Object.values(PROFILE_REASON).flatMap((r) => Object.values(r ?? {})),
    ...Object.values(TITLE_REASON).flatMap((r) => Object.values(r)),
    ...Object.values(ON_FEET_REASON),
  ].filter((s): s is string => typeof s === "string");
}

/* For the tests: every profile in a group, so none is left without lines. */
export const GROUPED_PROFILES: readonly ProfileKey[] = [...GROUP_OF.keys()];
