/* The AI Fluent module library (edition 2): every module the library can
 * hold, in one place. Data only, safe on the server and the client.
 *
 * Saved progress is keyed by module number, so a number never changes its
 * meaning: 1 to 9 stay edition 1's nine modules for ever, and the library
 * numbers by group: core 101 to 105, skills 201 to 212, jobs 301 to 353,
 * the finish 401. A new module takes the next free number in its group.
 *
 * Only modules marked `available` are ever shown to a learner. A module is
 * marked available in the same change that adds its manifest. Outside
 * production a developer can see every module (libraryPreview in
 * app/lib/fluentLibrary.ts); that switch never works on the live site. */

export type LibraryGroup = "core" | "skill" | "job" | "finish";

/* The job families the picker browses by. Skills are for any job, so they
 * have no family. */
export type JobFamily =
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
  | "care"
  | "public";

export const JOB_FAMILIES: readonly { id: JobFamily; title: string }[] = [
  { id: "office", title: "Office, admin and front desk" },
  { id: "finance", title: "Finance and accounts" },
  { id: "law", title: "Law, compliance and governance" },
  { id: "people", title: "People, HR and training" },
  { id: "projects", title: "Projects, buying and leading" },
  { id: "customers", title: "Customers, sales and marketing" },
  { id: "tech", title: "IT and digital" },
  { id: "build", title: "Engineering and construction" },
  { id: "trades", title: "Trades and your own business" },
  { id: "making", title: "Factories, buildings and labs" },
  { id: "frontline", title: "Shops, hospitality and logistics" },
  { id: "care", title: "Health and care" },
  { id: "public", title: "Schools, public service and charities" },
];

export interface LibraryModule {
  n: number;
  title: string;
  /* One line on what the learner can do after it. */
  promise: string;
  minutes: number;
  group: LibraryGroup;
  /* Job modules only. */
  family?: JobFamily;
  /* Built for a phone first: short steps, voice and camera. */
  phoneFirst: boolean;
  /* When the tool facts in it were last checked against the vendors' pages. */
  lastChecked: string;
  /* Where it was written for, when that is narrower than the whole UK. */
  nations?: string;
  /* A plan or licence note, when a feature it teaches is not on every plan. */
  needs?: string;
  /* The edition 1 modules whose ground it covers. */
  replaces?: number[];
  /* Shown to learners. False until its manifest exists. */
  available: boolean;
}

const CHECKED = "December 2026";

type Row = Omit<LibraryModule, "group" | "lastChecked" | "available" | "phoneFirst"> & { phoneFirst?: boolean };

const core = (r: Row): LibraryModule => ({ phoneFirst: false, ...r, group: "core", lastChecked: CHECKED, available: false });
const skill = (r: Row): LibraryModule => ({ phoneFirst: false, ...r, group: "skill", lastChecked: CHECKED, available: false });
const job = (family: JobFamily, r: Row): LibraryModule => ({ phoneFirst: false, ...r, family, group: "job", lastChecked: CHECKED, available: false });
const finish = (r: Row): LibraryModule => ({ phoneFirst: false, ...r, group: "finish", lastChecked: CHECKED, available: false });

const GB_EMPLOYMENT = "Employment law here is for Great Britain. Northern Ireland has its own.";

export const LIBRARY: readonly LibraryModule[] = [
  /* The core: everyone takes all five. */
  core({ n: 101, title: "What your AI can do now", minutes: 20, promise: "Know what your AI can do for you today, and which version you are in." }),
  core({ n: 102, title: "Ask, look, fix", minutes: 20, promise: "Ask for what you need and fix the request, not the output.", replaces: [1, 2, 3] }),
  core({ n: 103, title: "Give it the right material", minutes: 20, promise: "Hand it the right files, the right version, and nothing that must not go in." }),
  core({ n: 104, title: "Check it", minutes: 20, promise: "Count it, open it, trace it, ask them: catch what it got wrong.", replaces: [8] }),
  core({ n: 105, title: "Hand over a whole job", minutes: 20, promise: "Brief a job, read the plan, approve the steps, and check what comes back." }),

  /* Skills: for any job. */
  skill({ n: 201, title: "Email and calendar", minutes: 20, promise: "Clear the inbox and plan the week with AI doing the sorting.", needs: "Gemini in Gmail needs smart features switched on, and in the UK they start off." }),
  skill({ n: 202, title: "Long documents and several files", minutes: 20, promise: "Get one answer from several documents and show where it came from.", replaces: [4] }),
  skill({ n: 203, title: "Spreadsheets you can trust", minutes: 20, promise: "Let AI do the sums and still know they are right.", replaces: [6] }),
  skill({ n: 204, title: "Documents and slides you can send", minutes: 20, promise: "Get a finished document or deck you would put your name to.", replaces: [5], needs: "On ChatGPT, a finished file needs a paid plan." }),
  skill({ n: 205, title: "Meetings", minutes: 20, promise: "Decide when to record, and fix the notes before anyone relies on them.", needs: "A Teams meeting recap needs Teams Premium or a Microsoft 365 Copilot licence." }),
  skill({ n: 206, title: "Research with real sources", minutes: 20, promise: "Research a question and open every source that matters.", replaces: [7] }),
  skill({ n: 207, title: "Save your way of working", minutes: 20, promise: "Teach it how you like things once, so you stop repeating yourself." }),
  skill({ n: 208, title: "Build a helper that knows your documents", minutes: 20, promise: "Make a helper that answers from your files and says when it cannot." }),
  skill({ n: 209, title: "Work that runs on Mondays", minutes: 20, promise: "Set up a weekly job, check it, and switch it off.", replaces: [8], needs: "Scheduled tasks are not on every plan. Do not count on them on a free plan." }),
  skill({ n: 210, title: "AI that clicks for you", minutes: 20, promise: "Let it do the steps while you keep your hand on the brake.", needs: "Mostly on paid plans, and your company can switch it off." }),
  skill({ n: 211, title: "Photos, pictures and handwriting", minutes: 15, promise: "Turn a photo, a whiteboard or a handwritten note into something you can use.", phoneFirst: true }),
  skill({ n: 212, title: "On your phone", minutes: 15, promise: "Speak it, snap it, check names, numbers and promises, then send.", phoneFirst: true }),

  /* Jobs. */
  job("office", { n: 301, title: "Run the manager's week", minutes: 25, promise: "Turn a messy inbox and diary into a clear plan." }),
  job("office", { n: 302, title: "Front desk, calm and correct", minutes: 20, promise: "Give visitors and callers the right answer, fast." }),
  job("finance", { n: 303, title: "Match it, query it, do not pay it yet", minutes: 25, promise: "Clear invoices faster without paying a fraudster." }),
  job("finance", { n: 304, title: "Month end: the why behind the number", minutes: 25, promise: "Write commentary where every reason has a source." }),
  job("finance", { n: 305, title: "Bookkeeping and payroll checks", minutes: 25, promise: "Code transactions and spot pay changes before payday, with AI as a second pair of eyes." }),
  job("finance", { n: 306, title: "Audit: a summary is not evidence", minutes: 25, promise: "Use AI on long records without missing the risk." }),
  job("law", { n: 307, title: "Does this case exist?", minutes: 25, promise: "Check every authority before it goes near a court.", nations: "Written for the courts of England and Wales." }),
  job("law", { n: 308, title: "Contract review with a playbook", minutes: 25, promise: "Find what matters in a contract against your own rules." }),
  job("law", { n: 309, title: "The conveyancing file", minutes: 25, promise: "Keep a property file moving with nothing lost.", nations: "Written for England and Wales. Scotland and Northern Ireland differ." }),
  job("people", { n: 310, title: "Hire fairly with AI", minutes: 25, promise: "Use AI in hiring while people still make the decisions.", nations: GB_EMPLOYMENT }),
  job("people", { n: 311, title: "The 40-page grievance", minutes: 25, promise: "Find the real issues in a long complaint, and the ones hidden in it.", nations: GB_EMPLOYMENT }),
  job("people", { n: 312, title: "From expert to lesson", minutes: 25, promise: "Turn what an expert knows into training that is right." }),
  job("projects", { n: 313, title: "The honest status report", minutes: 25, promise: "Write a report that shows trouble early." }),
  job("projects", { n: 314, title: "Fair quotes, clean tenders", minutes: 25, promise: "Compare bids on equal terms and keep the award with a person." }),
  job("law", { n: 315, title: "Minutes a board can sign", minutes: 25, promise: "Go from notes to minutes a board will approve." }),
  job("projects", { n: 316, title: "Lead with AI, decide yourself", minutes: 25, promise: "Challenge papers better and choose where AI belongs in your team." }),
  job("law", { n: 317, title: "What changed, and does it touch us?", minutes: 25, promise: "Follow new rules without chasing rumours." }),
  job("projects", { n: 318, title: "Every reference opened", minutes: 25, promise: "Send client work you can defend, line by line." }),
  job("customers", { n: 319, title: "Clear words, right decisions", minutes: 25, promise: "Write to customers clearly and keep a person in charge of the decision." }),
  job("build", { n: 320, title: "Drawings and CAD files", minutes: 25, promise: "Get the right information out of a drawing without trusting it to measure." }),
  job("build", { n: 321, title: "Calculations: question, never sign off", minutes: 25, promise: "Use AI to understand a calculation and plan an independent check." }),
  job("build", { n: 322, title: "Tenders, quantities and cost reports", minutes: 25, promise: "Level quotes fast and know where AI quantities go wrong." }),
  job("build", { n: 323, title: "Survey notes and photos to report", minutes: 25, promise: "Turn a site visit into a draft without a word you did not see." }),
  job("build", { n: 324, title: "Site diary, queries and actions", minutes: 25, promise: "Finish the paperwork before you leave site." }),
  job("build", { n: 325, title: "Risk assessments and toolbox talks", minutes: 25, promise: "Use AI to find what you missed, never to sign your risk assessment." }),
  job("trades", { n: 326, title: "Quote, message, done", minutes: 15, promise: "Turn a photo and a voice note into a quote you would send.", phoneFirst: true }),
  job("trades", { n: 327, title: "The one-person business", minutes: 20, promise: "Quotes, chasers and cash sorted in one afternoon a week.", phoneFirst: true }),
  job("trades", { n: 328, title: "Manuals and fault finding, safely", minutes: 20, promise: "Get to the right page faster, and know when to stop." }),
  job("making", { n: 329, title: "Downtime, defects and work instructions", minutes: 25, promise: "Turn messy shop-floor records into action." }),
  job("making", { n: 330, title: "Repairs, contractors and building records", minutes: 25, promise: "Stay on top of repairs without letting a hazard slip." }),
  job("making", { n: 331, title: "Lab records and papers", minutes: 25, promise: "Work faster and keep every result traceable." }),
  job("customers", { n: 332, title: "Win the meeting", minutes: 25, promise: "Walk in prepared, and leave with a follow-up you can stand behind." }),
  job("customers", { n: 333, title: "Publish without regret", minutes: 25, promise: "Turn one story into a week of posts that pass the advertising rules." }),
  job("customers", { n: 334, title: "Create with AI, keep it yours", minutes: 25, promise: "Use AI for rough ideas without losing your rights, style or trust." }),
  job("customers", { n: 335, title: "Honest listings", minutes: 25, promise: "Property copy that sells and stands up to challenge." }),
  job("customers", { n: 336, title: "The reply and the record", minutes: 25, promise: "Faster notes and replies that are still true." }),
  job("tech", { n: 337, title: "Fix it, explain it, script it", minutes: 25, promise: "Support people and write small scripts, safely." }),
  job("frontline", { n: 338, title: "Keep it moving", minutes: 25, promise: "Handovers, late orders and stock gaps sorted in minutes." }),
  job("frontline", { n: 339, title: "Run the shift", minutes: 15, promise: "Rotas, reviews and team messages from your phone.", phoneFirst: true }),
  job("care", { n: 340, title: "Behind the clinic", minutes: 25, promise: "Letters, minutes and papers for health teams, inside the rules.", nations: "Written from NHS England guidance. The other nations have their own." }),
  job("care", { n: 341, title: "Care notes that are true", minutes: 15, promise: "Say it, check it, then record it.", phoneFirst: true, nations: "Written from guidance for England. The other nations have their own." }),
  job("care", { n: 342, title: "Think first, then draft", minutes: 25, promise: "Use AI for write-ups without handing over your judgement." }),
  job("public", { n: 343, title: "Plan, adapt, report", minutes: 25, promise: "Better resources and reports, with every child's details kept safe.", nations: "Exam rules are JCQ's, for England, Wales and Northern Ireland. Scotland differs." }),
  job("public", { n: 344, title: "Serve the public, show your sources", minutes: 25, promise: "Briefings and letters that survive a challenge." }),
  job("public", { n: 345, title: "Raise it right", minutes: 25, promise: "Bids and appeals that are true, warm and allowed." }),
  /* Added 15 December 2026 so every job has one (BUILD-SPEC section 8). Minutes are placeholders. */
  job("making", { n: 346, title: "Read it, say it, report it", minutes: 15, promise: "Understand an instruction, report a problem and message the team, from your phone.", phoneFirst: true }),
  job("frontline", { n: 347, title: "Kitchen and counter", minutes: 15, promise: "Prep lists, orders and menu wording, with every allergy answer from the label.", phoneFirst: true }),
  job("frontline", { n: 348, title: "The incident report", minutes: 15, promise: "Write down what happened, in order, without adding a thing you did not see.", phoneFirst: true }),
  job("care", { n: 349, title: "Between patients", minutes: 25, promise: "Plain letters, leaflets and notes to check, and no clinical answers from a chat window." }),
  job("finance", { n: 350, title: "Advice on money, in plain words", minutes: 25, promise: "Explain a product or a decision clearly, and keep the advice yours." }),
  job("trades", { n: 351, title: "Land, plants and animals", minutes: 20, promise: "Plans, records and paperwork for outdoor work, with labels and rules checked.", phoneFirst: true }),
  job("trades", { n: 352, title: "Clients, bookings and reviews", minutes: 15, promise: "Fill the diary, answer messages and reply to reviews in your own voice.", phoneFirst: true }),
  job("office", { n: 353, title: "New to the job", minutes: 20, promise: "Learn faster with AI, and still be able to do it yourself." }),

  /* The finish: everyone takes it last. */
  finish({ n: 401, title: "Your own job", minutes: 30, promise: "One real piece of your own work, from brief to checked result, then the final assessment.", replaces: [9] }),
];

const BY_N = new Map(LIBRARY.map((m) => [m.n, m]));

export function libraryModule(n: number): LibraryModule | null {
  return BY_N.get(n) ?? null;
}

export const CORE_MODULES: readonly number[] = LIBRARY.filter((m) => m.group === "core").map((m) => m.n);
export const FINISH_MODULE = 401;
/* The skills and jobs a learner chooses from. */
export const CHOOSABLE: readonly number[] = LIBRARY.filter((m) => m.group === "skill" || m.group === "job").map((m) => m.n);
export const isChoosable = (n: number) => CHOOSABLE.includes(n);

/* Edition 2's completion rule: every core module, the finish, and at least
 * this many passed from the skills and jobs. */
export const MIN_CHOSEN_PASSED = 4;

/* The final assessment draws its questions from these modules only. */
export const FINAL_DRAWS_FROM: readonly number[] = CORE_MODULES;

/* The library with each module's `available` worked out: as marked, or
 * every module when the developer preview is on (never in production; the
 * server decides `preview`). */
export function libraryFor(preview: boolean): LibraryModule[] {
  return LIBRARY.map((m) => (preview && !m.available ? { ...m, available: true } : m));
}
