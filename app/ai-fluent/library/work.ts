import { WORK_GROUPS, type LibraryModule, type WorkGroup } from "./catalogue";
import { PROFILES, searchJobs } from "./jobs";

/* The picker's "What do you do at work?" list (BUILD-SPEC section 9): the
 * skills and jobs grouped by kind of work, and the one search box over
 * them. Plain functions, safe on the server and the client.
 *
 * Search matches what a person would type: a task, a file, a piece of
 * software or an everyday word, in the module's "I..." line, title,
 * promise or the hidden words below. A job title typed in still finds
 * sensible modules, through the job map (jobs.ts), but the screen never
 * shows the job. */

/* Hidden search words: tasks, files and software people name, that the
 * "I..." line, title and promise do not already say. */
export const SEARCH_WORDS: Record<number, string> = {
  201: "email emails outlook gmail calendar diary inbox reply schedule appointments",
  202: "pdf pdfs report reports summary summarise policy policies several files compare documents",
  203: "excel sheets google sheets formula formulas totals budget numbers csv data",
  204: "word powerpoint slides deck presentation letter document report proposal",
  205: "teams zoom google meet minutes actions notes recording transcript",
  206: "research sources citations web search references evidence",
  207: "memory instructions preferences style tone custom instructions",
  208: "helper assistant ai agent agents agent builder copilot studio gpt gpts custom gpt gem gems project projects knowledge faq policy questions files documents answers",
  209: "weekly monday schedule scheduled task tasks repeat routine automate automation automations ai agent agents cowork switch off stop pause",
  210: "ai agent agents agent mode browser computer use cowork clicking forms websites booking portal automation",
  211: "photo photos camera picture whiteboard handwriting handwritten scan label",
  212: "phone mobile voice voice note app text message whatsapp on the go",
  301: "diary inbox priorities plan week schedule organise",
  302: "reception visitors phone calls enquiries front desk signing in give answer callers fast",
  303: "invoice invoices purchase order po supplier payments accounts payable fraud bank details clear faster paying fraudster",
  304: "month end variance commentary management accounts forecast budget write",
  305: "bookkeeping invoice invoices payroll pay vat expenses xero sage quickbooks transactions code coding changes payday second pair eyes",
  306: "audit sampling controls testing evidence risk",
  307: "case law court citations legal research authorities",
  308: "contract contracts clauses terms nda legal review",
  309: "conveyancing property sale purchase searches title completion",
  310: "hiring recruitment cv cvs interview job advert shortlist candidates",
  311: "grievance complaint hr investigation disciplinary",
  312: "training course e-learning lesson induction slides expert knows what know-how transcript recording interview quiz steps standards trainer",
  313: "project status report rag risks progress update programme write shows trouble early",
  314: "quotes tender tenders procurement buying suppliers bids compare",
  315: "minutes board committee governors trustees agenda notes meeting meetings directors chair company secretary go will approve approval sign record",
  316: "leadership leader manager director decisions decide strategy board papers paper team challenge better choose belongs proposal questions where ai use pilot",
  317: "regulation regulations compliance new rules law changes guidance",
  318: "client work references sources fact check consultancy",
  319: "customer letters decisions complaints plain english",
  320: "drawing drawings cad dwg dxf autocad revit bim plans pdf drawings schedules",
  321: "calculations calcs engineering design checks loads understand independent estimate units sum volume concrete",
  322: "quantities take off bill of quantities cost report estimate estimating level quotes fast",
  323: "survey site visit inspection photos report notes draft word damp asbestos condition dictated did not see seen",
  324: "site diary rfi queries actions daily report paperwork finish leave notes revision meeting",
  325: "risk assessment rams method statement toolbox talk safety missed never sign use hazards site visit competent hse",
  326: "quote quotes estimate job price customer message photo voice note",
  327: "self employed sole trader invoices invoice chasing chasers payments cash forecast small business quotes quote price list bank balance sorted afternoon week",
  328: "manual manuals fault faults error code repair diagnose machine equipment dishwasher engineer know stop page faster",
  329: "downtime defects breakdowns work instructions production line maintenance pareto scrap 8d root cause messy shop floor records action",
  330: "repairs contractors building records facilities compliance certificates stay top slip hazard damp mould gas register quotes letting lettings",
  331: "lab laboratory results experiments papers research data sop raw file blank missing reference citation traceable faster keep every work result",
  332: "sales meeting prospect pitch proposal follow up crm",
  333: "social media posts adverts advertising marketing newsletter",
  334: "design images music art writing creative copyright",
  335: "property listing listings estate agency descriptions particulars",
  336: "customer service replies tickets records notes call notes faster still true",
  337: "error errors error message logs log read it support helpdesk tickets ticket fault faults troubleshooting computer computers printer printing password secrets cause command reply person answer understand plain words",
  338: "deliveries delivery note stock logistics orders late orders warehouse handover handovers stock count gaps system export dock returns sorted minutes",
  339: "rotas rota shifts shift reviews review reply team messages message phone rest breaks allergens allergen chart hospitality cafe pub restaurant shop supervisor",
  340: "clinic letters nhs referrals papers minutes patients health teams inside rules admin administrator physiotherapy caldicott appointment",
  341: "say it check it then record it care notes note carer care worker home care visit medicines medicine mar chart declined bruise safeguarding records true",
  342: "assessment case notes reports social work therapy write-ups writeups write ups handing over judgement social worker needs assessment records",
  343: "lessons lesson plans planning school reports report comments marking markbook pupils pupil students teacher teaching resources adapt adapting coursework better every child details kept safe worksheets",
  344: "briefing letters public council government foi",
  345: "fundraising bids grants appeals charity donors",
  346: "instructions instruction understand report reports a problem problems team message phone shop floor factory line packing translate translation language plain steps photo speak say voice",
  347: "kitchen food prep prep list menu menus menu wording orders order allergens allergen allergy answer label labels recipes supplier deli cafe chef cook",
  348: "incident incidents report reports write down what happened in order without adding a thing you did not see security officer guard door steward notes cctv camera statement",
  349: "patients letters leaflets clinical notes health",
  350: "mortgage pensions insurance loans savings financial advice",
  351: "plans plan records record paperwork for outdoor work with labels label and rules checked farm farming spray spraying pesticide pesticides sprayer medicine medicines sheep livestock animals withdrawal period crops land plants grower gardener groundsman",
  352: "bookings appointments reviews salon clients diary",
  353: "new job first job training learning apprenticeship starter new starter induction cheat sheet quiz process doc learn faster still able yourself shadowing",
  354: "script scripts code coding python powershell javascript sql vba macros macro test testing write small rename files automate before anyone relies",
  355: "data query queries sql database dashboard report analysis power bi turn question prove answer share total totals join filter formula spreadsheet",
};

/* Hidden search words for the core modules, which everyone takes and the
 * list does not show. A search that finds one says so, so nobody hunts the
 * list for a module they already have. */
export const CORE_SEARCH_WORDS: Record<number, string> = {
  101: "today version versions",
  104: "count open trace",
  105: "ai agent agents agent mode cowork copilot studio delegate hand over whole job plan approve steps brief read check comes back",
};

/* Names that are also the start of everyday words, matched only when typed
 * whole: "dot" and "dots" (ChatGPT's assistant that keeps working between
 * chats) find these, and "do" or "dotted" do not. */
export const WHOLE_WORDS: Record<number, string[]> = {
  105: ["dot", "dots"],
  209: ["dot", "dots"],
  210: ["dot", "dots"],
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9&+ ]+/g, " ").replace(/\s+/g, " ").trim();

/* Every typed word starts a word of the text or is one of its whole
 * words, or the whole phrase is in the text. */
function matches(q: string, text: string, whole: readonly string[] = []): boolean {
  const words = norm(text).split(" ");
  const joined = ` ${words.join(" ")} `;
  return q.split(" ").every((t) => whole.includes(t) || words.some((w) => w.startsWith(t))) || (q.includes(" ") && joined.includes(` ${q}`));
}

/* The modules in each group, in the order the picker shows them. Groups
 * with nothing in `modules` are left out. */
export function groupsOf(modules: readonly LibraryModule[]): { id: WorkGroup; title: string; modules: LibraryModule[] }[] {
  return WORK_GROUPS.map((g) => ({ ...g, modules: modules.filter((m) => m.work === g.id) })).filter((g) => g.modules.length > 0);
}

/* The module numbers in `modules` that match what was typed: every word of
 * it starts a word in the module's own text or hidden words, or it names
 * a job (exactly, or else the two best matches when the words found
 * nothing), whose own job modules it finds (not their skills, which would
 * crowd the list). An empty query matches
 * nothing. */
export function searchModules(query: string, modules: readonly LibraryModule[]): Set<number> {
  const q = norm(query);
  const out = new Set<number>();
  if (q.length < 2) return out;
  for (const m of modules) if (matches(q, `${m.does ?? ""} ${m.title} ${m.promise} ${SEARCH_WORDS[m.n] ?? ""}`, WHOLE_WORDS[m.n])) out.add(m.n);
  const offered = new Set(modules.map((m) => m.n));
  /* a job named exactly ("nurse") stands alone; a part of a job title
   * ("engin") takes the best two, but only when the words found nothing
   * themselves, so "agent" finds the agent modules and not estate agents */
  const jobs = searchJobs(query, 2);
  const exact = jobs.find((j) => norm(j.title) === q || (j.also ?? []).some((x) => norm(x) === q));
  const viaJobs = exact ? [exact] : out.size ? [] : jobs;
  for (const job of viaJobs) for (const n of PROFILES[job.profile].jobs) if (offered.has(n)) out.add(n);
  return out;
}

/* The core modules a search names by their hidden words only ("agent"
 * finds "Hand over a whole job"), so the picker can say everyone takes them. */
export function coreMatches(query: string, core: readonly LibraryModule[]): LibraryModule[] {
  const q = norm(query);
  if (q.length < 2) return [];
  return core.filter((m) => CORE_SEARCH_WORDS[m.n] && matches(q, CORE_SEARCH_WORDS[m.n], WHOLE_WORDS[m.n]));
}
