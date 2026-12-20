/* The AI Fluent module library (edition 2): every module the library can
 * hold, in one place. Data only, safe on the server and the client.
 *
 * Saved progress is keyed by module number, so a number never changes its
 * meaning: 1 to 9 stay edition 1's nine modules for ever, and the library
 * numbers by group: core 101 to 105, skills 201 to 212, jobs 301 to 355,
 * the finish 401. A new module takes the next free number in its group.
 *
 * Only modules marked `available` are ever shown to a learner. A module is
 * marked available in the same change that adds its manifest. Outside
 * production a developer can see every module (libraryPreview in
 * app/lib/fluentLibrary.ts); that switch never works on the live site. */

export type LibraryGroup = "core" | "skill" | "job" | "finish";

/* What a person does at work (BUILD-SPEC section 9): the picker groups
 * every skill and job module by kind of work, never by job role. Each
 * choosable module sits in exactly one group. */
export type WorkGroup = "write" | "meetings" | "numbers" | "research" | "drawings" | "fix" | "computers" | "customers" | "shifts" | "care" | "more";

export const WORK_GROUPS: readonly { id: WorkGroup; title: string }[] = [
  { id: "write", title: "Write, read and reply" },
  { id: "meetings", title: "Meetings, plans and reports" },
  { id: "numbers", title: "Numbers, money and buying" },
  { id: "research", title: "Research, rules and contracts" },
  { id: "drawings", title: "Drawings, sites and buildings" },
  { id: "fix", title: "Fix, make and maintain" },
  { id: "computers", title: "Computers, code and data" },
  { id: "customers", title: "Customers, sales and publicity" },
  { id: "shifts", title: "Shifts, stock and small business" },
  { id: "care", title: "Care, teaching and people" },
  { id: "more", title: "Get more from your AI" },
];

export interface LibraryModule {
  n: number;
  title: string;
  /* One line on what the learner can do after it. */
  promise: string;
  minutes: number;
  group: LibraryGroup;
  /* Skills and jobs: the kind of work it is grouped under in the picker,
   * and what the person does, in their own words ("I send quotes to
   * customers"). The core and the finish have neither. */
  work?: WorkGroup;
  does?: string;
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
  /* Shown to learners: true once its manifest exists (AVAILABLE). */
  available: boolean;
}

const CHECKED = "December 2026";

/* The modules whose manifest exists (manifests/library.ts): shown to
 * learners. Add a number here in the same change as its manifest. */
export const AVAILABLE: ReadonlySet<number> = new Set([101, 102, 103, 104, 105, 201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 301, 302, 303, 304, 305, 306, 307, 308, 309, 310, 311, 312, 313, 314, 315, 316, 317, 318, 319, 320, 321, 322, 323, 324, 325, 326, 327, 328, 329, 330, 331, 332, 333, 334, 335, 336, 337, 338, 339, 340, 341, 342, 343, 344, 345, 346, 347, 348, 349, 350, 351, 352, 353, 354, 355, 401]);

type Row = Omit<LibraryModule, "group" | "lastChecked" | "available" | "phoneFirst"> & { phoneFirst?: boolean };

const core = (r: Row): LibraryModule => ({ phoneFirst: false, ...r, group: "core", lastChecked: CHECKED, available: AVAILABLE.has(r.n) });
const skill = (work: WorkGroup, does: string, r: Row): LibraryModule => ({ phoneFirst: false, ...r, work, does, group: "skill", lastChecked: CHECKED, available: AVAILABLE.has(r.n) });
const job = (work: WorkGroup, does: string, r: Row): LibraryModule => ({ phoneFirst: false, ...r, work, does, group: "job", lastChecked: CHECKED, available: AVAILABLE.has(r.n) });
const finish = (r: Row): LibraryModule => ({ phoneFirst: false, ...r, group: "finish", lastChecked: CHECKED, available: AVAILABLE.has(r.n) });

const GB_EMPLOYMENT = "Employment law here is for Great Britain. Northern Ireland has its own.";
/** HSE regulates in Great Britain (hse.gov.uk, How HSE regulates); HSENI is the lead body in Northern Ireland. */
const HSE_GB = "HSE regulates health and safety in Great Britain. In Northern Ireland, HSENI does.";

export const LIBRARY: readonly LibraryModule[] = [
  /* The core: everyone takes all five. */
  core({ n: 101, title: "What your AI can do now", minutes: 20, promise: "Know what your AI can do this week, which version you are in, and which jobs to give it, keep, or check." }),
  core({ n: 102, title: "Ask, look, fix", minutes: 20, promise: "Ask for what you need, look at the answer against your request, and fix the request, not the output.", replaces: [1, 2, 3] }),
  core({ n: 103, title: "Give it the right material", minutes: 20, promise: "Hand it the right files, the right version and nothing that must not go in, then check what it read." }),
  core({ n: 104, title: "Check it", minutes: 20, promise: "Check any answer in four moves before it goes anywhere: count it, open it, trace it, ask them.", replaces: [8] }),
  core({ n: 105, title: "Hand over a whole job", minutes: 25, promise: "Hand your AI a job with several steps, and stay in charge of it from the brief to the finished file." }),

  /* Skills: for any job. */
  skill("write", "I deal with a busy inbox and diary", { n: 201, title: "Email and calendar", minutes: 20, promise: "Clear the inbox and plan the week with AI doing the sorting.", needs: "Gemini in Gmail needs smart features switched on, and in the UK they start off." }),
  skill("write", "I read long documents and reports", { n: 202, title: "Long documents and several files", minutes: 20, promise: "Get one answer from several documents and show where it came from.", replaces: [4] }),
  skill("numbers", "I work with spreadsheets and figures", { n: 203, title: "Spreadsheets you can trust", minutes: 20, promise: "Let AI do the sums and still know they are right.", replaces: [6] }),
  skill("write", "I write documents and slides to send", { n: 204, title: "Documents and slides you can send", minutes: 20, promise: "Get a finished document or deck you would put your name to.", replaces: [5], needs: "In ChatGPT, slides made inside the chat need a paid plan. The Word and PowerPoint add-ins are on every plan, with limits on free ones." }),
  skill("meetings", "I run meetings and write up the notes", { n: 205, title: "Meetings", minutes: 20, promise: "Decide when to record, and fix the notes before anyone relies on them.", needs: "A Teams meeting recap needs Teams Premium or a Microsoft 365 Copilot licence." }),
  skill("research", "I look things up and need real sources", { n: 206, title: "Research with real sources", minutes: 20, promise: "Research a question and open every source that matters.", replaces: [7] }),
  skill("more", "I repeat the same instructions to my AI", { n: 207, title: "Save your way of working", minutes: 20, promise: "Teach your AI how you like things once, test it, and keep what it remembers up to date." }),
  skill("more", "I answer the same questions from our documents", { n: 208, title: "Build a helper that knows your documents", minutes: 20, promise: "Give your AI the right documents so it answers your team's questions, and know what it may give away." }),
  skill("more", "I do the same task every week", { n: 209, title: "Work that runs on Mondays", minutes: 20, promise: "Set your AI to do a weekly job for you, and know how to check it, keep a person in charge, and pause it.", replaces: [8], needs: "Scheduled tasks depend on your plan: Copilot needs a paid licence and Claude a paid plan. On ChatGPT's free plan, a repeating task runs once a day at most." }),
  skill("more", "I click through websites and fill in forms", { n: 210, title: "AI that clicks for you", minutes: 20, promise: "Let your AI fill in a website for you, and stay the one who signs in, checks the total and presses the last button.", needs: "Mostly on paid plans, and your company can switch it off." }),
  skill("more", "I work from photos and handwritten notes", { n: 211, title: "Photos, pictures and handwriting", minutes: 15, promise: "Turn a photo, a whiteboard or a handwritten note into something you can use.", phoneFirst: true }),
  skill("more", "I work mostly from my phone", { n: 212, title: "On your phone", minutes: 15, promise: "Speak it, snap it, check names, numbers and promises, then send.", phoneFirst: true }),

  /* Jobs. */
  job("meetings", "I juggle a week that keeps changing", { n: 301, title: "Sort out a messy week", minutes: 20, promise: "Turn a messy inbox and diary into a clear plan, and catch what the AI missed before anything goes out." }),
  job("write", "I answer visitors and callers", { n: 302, title: "Front desk, calm and correct", minutes: 20, promise: "Answers for visitors and callers, each one checked against your approved sheet." }),
  job("numbers", "I check and pay invoices", { n: 303, title: "Match it, query it, do not pay it yet", minutes: 25, promise: "Match and query invoices with AI, and check any change of bank details before anything is paid." }),
  job("numbers", "I explain the numbers at month end", { n: 304, title: "Month end: the why behind the number", minutes: 25, promise: "Draft commentary where every reason has a source." }),
  job("numbers", "I do the books or run payroll", { n: 305, title: "Bookkeeping and payroll checks", minutes: 25, promise: "Spot pay and coding mistakes before anything is paid or filed." }),
  job("numbers", "I check records for an audit", { n: 306, title: "Audit: a summary is not evidence", minutes: 25, promise: "Use AI on long records without missing the risk." }),
  job("research", "I check case law before court", { n: 307, title: "Does this case exist?", minutes: 25, promise: "Check every authority before it goes near a court.", nations: "Written for the courts of England and Wales." }),
  job("research", "I review contracts against our rules", { n: 308, title: "Contract review with a playbook", minutes: 25, promise: "Find what matters in a contract against your own rules." }),
  job("research", "I handle property sales and purchases", { n: 309, title: "The conveyancing file", minutes: 25, promise: "Keep a property file moving with nothing lost.", nations: "Written for England and Wales. Scotland and Northern Ireland differ." }),
  job("care", "I help choose who we hire", { n: 310, title: "Hire fairly with AI", minutes: 25, promise: "Use AI in hiring while people still make the decisions.", nations: GB_EMPLOYMENT }),
  job("care", "I deal with complaints from staff", { n: 311, title: "The 40-page grievance", minutes: 25, promise: "Find the real issues in a long complaint, and the ones hidden in it.", nations: GB_EMPLOYMENT }),
  job("care", "I turn know-how into training", { n: 312, title: "From expert to lesson", minutes: 25, promise: "Turn what an expert knows into a lesson and a quiz with AI: the expert's steps, in their order, with their standards, checked by the expert before anyone is trained.", nations: "Works in any UK nation: the steps and standards here are the expert's own." }),
  job("meetings", "I report on how a project is going", { n: 313, title: "The honest status report", minutes: 25, promise: "Draft a status report with AI, then check its colour, dates, costs and decisions against your plan and updates." }),
  job("numbers", "I compare quotes and run tenders", { n: 314, title: "Fair quotes, clean tenders", minutes: 25, promise: "Compare bids on equal terms and keep the award with a person." }),
  job("meetings", "I take minutes for a board or committee", { n: 315, title: "Minutes a board can sign", minutes: 25, promise: "Turn your notes into draft minutes a board can approve and its chair can sign, checked against your notes and the agenda.", nations: "Written from the Companies Act 2006, which applies across the UK, for meetings of a company's directors. Charities and academy trusts set up as companies are covered too, and have extra rules. Other charities, councils and maintained schools have their own." }),
  job("meetings", "I lead a team and make the calls", { n: 316, title: "Lead with AI, decide yourself", minutes: 25, promise: "Use AI to question a paper and sort where AI belongs in your team's work, then make the call yourself, with every figure checked against the paper.", nations: "Written from the Companies Act 2006, which applies across the UK, for company directors. If you are not a director, the call is still yours as your company gives it." }),
  job("research", "I keep up with new rules", { n: 317, title: "What changed, and does it touch us?", minutes: 25, promise: "Follow new rules without chasing rumours." }),
  job("write", "I use sources and references in client work", { n: 318, title: "Every reference opened", minutes: 25, promise: "Send client work you can defend, line by line.", nations: GB_EMPLOYMENT }),
  job("write", "I write to customers about decisions", { n: 319, title: "Clear words, right decisions", minutes: 25, promise: "Write to customers clearly and keep a person in charge of the decision." }),
  job("drawings", "I read drawings and CAD files", { n: 320, title: "Drawings and CAD files", minutes: 20, promise: "Get the right information out of a drawing with your AI, without trusting it to count from a picture or measure." }),
  job("drawings", "I check engineering calculations", { n: 321, title: "Calculations: question, never sign off", minutes: 20, promise: "Question an AI's sum: estimate it first, make it show its units and assumptions, and never let it sign off." }),
  job("numbers", "I work out quantities and costs", { n: 322, title: "Tenders, quantities and cost reports", minutes: 25, promise: "Level quotes with AI, and know where its quantities go wrong." }),
  job("drawings", "I write reports after a site visit", { n: 323, title: "Survey notes and photos to report", minutes: 20, promise: "Turn site notes and photos into a draft report that says only what was seen, never a cause, inspection or all-clear nobody made." }),
  job("drawings", "I keep the site diary and queries", { n: 324, title: "Site diary, queries and actions", minutes: 20, promise: "Turn rough site notes into the diary, a query and the actions before you leave, and check each one first." }),
  job("drawings", "I write risk assessments and toolbox talks", { n: 325, title: "Risk assessments and toolbox talks", minutes: 20, promise: "Use AI to find what a risk assessment missed, stop for anything unsafe, and leave the writing and signing to the competent person and the crew.", nations: HSE_GB }),
  job("shifts", "I send quotes to customers", { n: 326, title: "Quote, message, done", minutes: 15, promise: "Turn your site notes into a quote and a message you would send, from your phone, with every price still yours.", phoneFirst: true }),
  job("shifts", "I run my own small business", { n: 327, title: "The one-person business", minutes: 20, promise: "Quotes, payment chasers and a cash forecast with AI, from your phone, each checked against your own prices, bank and balance.", phoneFirst: true }),
  job("fix", "I find faults using manuals", { n: 328, title: "Manuals and fault finding, safely", minutes: 20, promise: "Use AI to find the right page of the right manual, and stop where the manual says stop." }),
  job("fix", "I track breakdowns and defects", { n: 329, title: "Downtime, defects and work instructions", minutes: 25, promise: "Use AI to turn shop-floor records into a chart and a clear instruction, with one name per fault, causes the team proves and every number kept." }),
  job("drawings", "I look after repairs and building records", { n: 330, title: "Repairs, contractors and building records", minutes: 20, promise: "Let AI sort repairs and read the registers, and never let it bury a hazard or call a certificate current." }),
  job("fix", "I keep lab records and write papers", { n: 331, title: "Lab records and papers", minutes: 25, promise: "Use AI to summarise results, papers and SOP changes, with every blank left blank, every reference read and the raw file untouched." }),
  job("customers", "I prepare for sales meetings", { n: 332, title: "Win the meeting", minutes: 25, promise: "Walk in prepared, and leave with a follow-up you can stand behind." }),
  job("customers", "I write posts and adverts", { n: 333, title: "Publish without regret", minutes: 25, promise: "Turn one story into a week of posts, each claim checked against the advertising rules." }),
  job("customers", "I make designs, pictures or music", { n: 334, title: "Create with AI, keep it yours", minutes: 25, promise: "Use AI for rough ideas, make the final yourself, and tell the client how you worked." }),
  job("customers", "I write property listings", { n: 335, title: "Honest listings", minutes: 25, promise: "Property copy that sells, with every claim checked against the file.", nations: "Written for homes in England and Wales. The 2024 Act covers the whole UK, but selling a home in Scotland works differently: there the seller first gets a Home Report." }),
  job("write", "I reply to customers and keep records", { n: 336, title: "The reply and the record", minutes: 25, promise: "Notes and replies to customers, each one checked against the call and the policy in force." }),
  job("computers", "I sort out computer problems for people", { n: 337, title: "Find the fault and explain it", minutes: 25, promise: "Read an error or a log with AI, back every cause with the log, run nothing you cannot explain, and give the person an answer they understand." }),
  job("shifts", "I keep deliveries and stock moving", { n: 338, title: "Keep it moving", minutes: 25, promise: "Handover actions, late orders and stock gaps with AI, each checked against the handover, the delivery note and the count." }),
  job("shifts", "I run shifts and write rotas", { n: 339, title: "Run the shift", minutes: 15, promise: "A weekend rota, a review reply and a team message with AI, from your phone, each checked against your rules and the allergen chart.", phoneFirst: true, nations: "Allergen guidance: one set for England, Wales and Northern Ireland, another for Scotland." }),
  job("care", "I do letters and papers for a clinic", { n: 340, title: "Behind the clinic", minutes: 25, promise: "Minutes, a short paper and letters for a health team with AI, from your own notes: nothing clinical added, and only the information the job needs.", nations: "Written from the Caldicott Principles, which apply to health and social care in England. Elsewhere in the UK, follow your own organisation's rules." }),
  job("care", "I write care notes after visits", { n: 341, title: "Care notes that are true", minutes: 15, promise: "A care note with AI, from your phone: what you saw, did and heard, with every medicine as the MAR chart (medicines administration record) shows it.", phoneFirst: true, nations: "Written from CQC's rules for England and NICE guidance. The other nations have their own." }),
  job("care", "I write up assessments and case notes", { n: 342, title: "Think first, then draft", minutes: 25, promise: "Use AI for assessments and case notes without handing over your judgement: yours written first, the person's words kept, and every risk as it is.", nations: "Written from Social Work England's professional standards, for social workers in England. Other professions, and the other UK nations, have their own regulators." }),
  job("care", "I plan lessons and write reports", { n: 343, title: "Plan, adapt, report", minutes: 25, promise: "Use AI to plan lessons, adapt resources and draft reports, with pupil details only as your school allows, and every line checked against your own records.", nations: "Written from Department for Education guidance and Ofqual, which apply in England. For coursework, your exam board's rules decide. Elsewhere in the UK, follow your own nation's guidance and your school's policy." }),
  job("research", "I write briefings and letters for the public", { n: 344, title: "Serve the public, show your sources", minutes: 25, promise: "Briefings and letters with every figure traced to its source." }),
  job("customers", "I write bids and fundraising appeals", { n: 345, title: "Raise it right", minutes: 25, promise: "Warm bids and appeals, with every claim checked against your records and the Code.", nations: "The Fundraising Regulator covers England, Wales and Northern Ireland. In Scotland, complaints about Scottish-registered charities working there go to the Scottish Fundraising Adjudication Panel." }),
  /* Added 15 December 2026 so every job has one (BUILD-SPEC section 8). Minutes are placeholders. */
  job("fix", "I follow instructions and report problems", { n: 346, title: "Read it, say it, report it", minutes: 15, promise: "Put an instruction into plain steps and speak or type a report with AI, on your phone, then check that nothing was lost or added.", phoneFirst: true, nations: HSE_GB }),
  job("shifts", "I prep food and write menus", { n: 347, title: "Kitchen and counter", minutes: 15, promise: "Prep lists, orders and menu wording with AI, from your phone, with every allergen taken from today's label.", phoneFirst: true, nations: "Labelling guidance: the FSA's for England, Wales and Northern Ireland, Food Standards Scotland's for Scotland." }),
  job("shifts", "I write incident reports", { n: 348, title: "The incident report", minutes: 15, promise: "An incident report with AI, from your phone: what happened, in order, without adding a thing you did not see.", phoneFirst: true, nations: "The SIA regulates private security across the UK. Its standards quoted here are written for security operatives." }),
  job("care", "I answer patients' letters and questions", { n: 349, title: "Between patients", minutes: 25, promise: "Plain letters, leaflets and replies to check, and no clinical answers from a chat window.", nations: "Written for people's health care in England, from CQC and NHS England guidance. Wales, Scotland and Northern Ireland have their own regulators. In a vet practice the same checks help, under that practice's own procedures." }),
  job("numbers", "I explain money products to people", { n: 350, title: "Advice on money, in plain words", minutes: 25, promise: "Explain a product or a decision clearly, and keep the advice yours." }),
  job("shifts", "I work outdoors with land, plants or animals", { n: 351, title: "Land, plants and animals", minutes: 20, promise: "A spray record, a medicine record and a plan with AI, from your phone, each checked against the label and your notes.", phoneFirst: true, nations: "The pesticide guidance quoted is HSE's, which talks about Great Britain; Northern Ireland has its own pages, from DAERA. The medicine record rules quoted apply across the UK." }),
  job("customers", "I take bookings and answer reviews", { n: 352, title: "Clients, bookings and reviews", minutes: 15, promise: "Fill the diary, answer messages and reply to reviews in your own voice.", phoneFirst: true }),
  job("more", "I am learning a new job", { n: 353, title: "New to the job", minutes: 20, promise: "Learn a new job with AI: a cheat sheet and a quiz from your company's own process doc, checked against it, until you can do it yourself.", nations: "Works in any UK nation: the rules here are your company's own, from its process doc." }),

  /* Computers, split by task, not role (BUILD-SPEC section 9). Minutes are placeholders. */
  job("computers", "I write small scripts or code", { n: 354, title: "Write a script and check it", minutes: 20, promise: "Write small scripts with AI, read every line in plain words, and test them on a copy before anyone relies on them." }),
  job("computers", "I pull answers out of data", { n: 355, title: "Ask your data a question", minutes: 20, promise: "Turn a question into a query with AI, and prove the answer against the source before you share it." }),

  /* The finish: everyone takes it last. */
  finish({ n: 401, title: "Your own job", minutes: 30, promise: "One real piece of your own work, from brief to checked result, then the final assessment.", replaces: [9] }),
];

const BY_N = new Map(LIBRARY.map((m) => [m.n, m]));

/* What a learner is told about one module: where it was written for, then
 * any plan note. Shown as one quiet line on its picker card and on its first
 * Learn screen; the wording lives only in the rows above. */
export function moduleNotes(m: Pick<LibraryModule, "nations" | "needs"> | null | undefined): string[] {
  return m ? [m.nations, m.needs].filter((s): s is string => !!s) : [];
}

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

/* The most skills and jobs a learner may have ticked at one time (the
 * picker and /api/ai-fluent/plan). Choosing is 4 to 10; passing more than
 * four still counts, and unticking never takes a pass away. */
export const MAX_CHOSEN = 10;

/* The final assessment draws its questions from these modules only. */
export const FINAL_DRAWS_FROM: readonly number[] = CORE_MODULES;

/* Edition 2's completion rule: all five core modules, the finish, and at
 * least four passed from the skills and jobs. Passed is a module with a
 * completion date. Every passed skill or job counts, ticked or not. */
export function editionTwoComplete(passed: Iterable<number>): boolean {
  const done = new Set(passed);
  if (!CORE_MODULES.every((n) => done.has(n))) return false;
  if (!done.has(FINISH_MODULE)) return false;
  let chosen = 0;
  for (const n of done) if (isChoosable(n)) chosen++;
  return chosen >= MIN_CHOSEN_PASSED;
}

/* The library with each module's `available` worked out: as marked, or
 * every module when the developer preview is on (never in production; the
 * server decides `preview`). */
export function libraryFor(preview: boolean): LibraryModule[] {
  return LIBRARY.map((m) => (preview && !m.available ? { ...m, available: true } : m));
}
