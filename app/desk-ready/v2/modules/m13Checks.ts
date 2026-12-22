/* Module 13 Do-it checks: showing what you can do, judged on what was
 * really done on the practice computer. Experience lines with a doing word
 * and a figure; a CV put right in Word, saved and made a PDF; a search,
 * the scam advert reported, an application with the right file and a
 * message that answers the advert, a profile; a typing test passed
 * honestly; an Excel test done exactly; a video interview joined properly
 * and answered well, and a thank-you sent.
 *
 * Pure functions of the events since the step began (StepCtx.raw) and the
 * computer as it is now (mail, files, documents, workbooks, the websites,
 * the meeting). Never the page. Every careless attempt the brief names is
 * refused by name, with how to put it right (m13Checks.test.ts). */

import { fail, pass, pending, type CheckResult, type SimEvent, type StepCtx } from "../shell/sim";
import type { DocOut, ParaOut } from "../win11/word/doc";
import { textIssues } from "../win11/word/spell";
import { emptyJobs, type JobsWeb } from "../win11/web/webState";
import { EXCEL_NORTH, EXCEL_PATH, EXCEL_ROWS, EXCEL_SAVED, EXCEL_SAVE_NAME, EXCEL_TOTAL, PASS_MARK, SCAM, TARGET, jobById, nearLeicester } from "../win11/edge/jobs/jobsData";
import { INTERVIEW_QS, NEIL } from "../win11/teams/scripts";
import { cellAt, diskBook, openBook, sheetOf } from "./xlChecks";
import { formulaReason } from "./xlMaths";
import { diskDoc, diskPdf } from "./m8Checks";
import { tuples } from "./m5Checks";
import type { WorkbookOut } from "../win11/excel/workbook";
import type { WorkbookView } from "../win11/excel/state";
import type { SendPreview } from "../win11/types";
import { RULE } from "../win11/outlook/olController";
import { lastHeld } from "./m1Checks";
import * as D from "./m13Data";

type E = SimEvent & Record<string, unknown>;
const of = (ctx: StepCtx, type: string): E[] => ((ctx.raw ?? []) as E[]).filter((e) => e.type === type);
const lastOf = (ctx: StepCtx, type: string): E | undefined => of(ctx, type).slice(-1)[0];
const str = (v: unknown) => (typeof v === "string" ? v : "");
const low = (s: string) => s.trim().toLowerCase();
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const andList = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/* ── Lesson 1: a doing word and a figure ───────────────────────────── */

const DOING = /^(served|counted|checked|recorded|handled|resolved|sorted|planned|organised|organized|wrote|built|ran|kept|trained|coached|showed|taught|led|managed|booked|ordered|answered|balanced|cashed|cut|reduced|improved|covered|prepared|welcomed|supported|looked|set|made|created|scheduled|arranged|completed|delivered|processed|updated|took|dealt|helped|mentored|inducted|stocked|audited|tracked|logged|filed|reconciled|opened|closed|restocked|drew|guided|introduced|onboarded|spotted|fixed|raised)\b/i;
const NOT_DOING = /^(experienced|skilled|motivated|dedicated|talented|detailed|interested|qualified|used)\b/i;
const FIGURE = /\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|hundred|thousand|dozen|half)\b/i;
const VAGUE: [RegExp, string][] = [
  [/responsible for/i, "\"Responsible for\" says what you were meant to do, not what you did. Start with a doing word that says what you did"],
  [/hard[- ]?work(er|ing)?/i, "\"Hard worker\" is what everyone writes, so it tells a recruiter nothing. Show it instead: what you did, and a number"],
  [/team player|people person|go-getter/i, "Words like that are what everyone writes. Say what you did, with a number"],
  [/duties (included|were)/i, "\"Duties included\" lists the job, not what you did in it. Start with a doing word"],
];

/** Why one experience line is not ready, or null. `eg` is a line that works. */
export function lineReason(text: string, eg: string): string | null {
  const t = text.trim();
  if (!t || /^\[.*\]$/.test(t)) return `Type your line over the grey placeholder, for example: ${eg}`;
  for (const [re, say] of VAGUE) if (re.test(t)) return `${say}, for example: ${eg}`;
  const first = t.replace(/^[-•*\s]+/, "");
  if (NOT_DOING.test(first) || !(DOING.test(first) || /^[a-z]+ed\b/i.test(first))) return `Start the line with a doing word, such as ${eg.split(" ")[0]}, so it says what you did. For example: ${eg}`;
  if (!FIGURE.test(t)) return `Add a figure: how many, how often or how much. A number makes it real. For example: ${eg}`;
  if (words(t) < 6) return `Say a little more: what you did, to what, and the figure. For example: ${eg}`;
  return null;
}

const TOPIC = {
  stock: { re: /stock|count|audit|\blines\b/i, ph: D.PH.stock, say: "the stock counts", eg: D.GOOD.stock },
  rota: { re: /rota|shift|schedul/i, ph: D.PH.rota, say: "the rota", eg: D.GOOD.rota },
  train: { re: /train|starter|new staff|new people|showed|taught|coach|induct|mentor/i, ph: D.PH.train, say: "training new starters", eg: D.GOOD.train },
};
export type Topic = keyof typeof TOPIC;
const isHead = (p: ParaOut) => /^Heading|^Title/.test(p.style);

/** The lines under Experience that Jordan wrote (not the two given, not the job line). */
export function ownLines(d: DocOut): ParaOut[] {
  const body = d.body;
  const a = body.findIndex((p) => low(p.text) === low(D.EXPERIENCE));
  const b = body.findIndex((p, i) => i > a && low(p.text) === low(D.SKILLS));
  const given = [D.TILLS_LINE, D.COMPLAINTS_LINE].map(low);
  return body.slice(a + 1, b < 0 ? undefined : b).filter((p) => p.text.trim() && !given.includes(low(p.text)) && !/^sales assistant, coopers/i.test(p.text.trim()));
}

/** Why a topic's line is not ready, or null. */
export function topicReason(d: DocOut, k: Topic): string | null {
  const tp = TOPIC[k];
  if (d.placeholders.some((x) => x.includes(tp.ph.slice(1, 12)))) return `Click the grey ${tp.ph} line and type your line about ${tp.say} over it. For example: ${tp.eg}`;
  const lines = ownLines(d).filter((p) => !p.text.startsWith("["));
  const mine = lines.find((p) => tp.re.test(p.text)) ?? lines[(Object.keys(TOPIC) as Topic[]).indexOf(k)];
  if (!mine) return `Type your line about ${tp.say} under Experience. For example: ${tp.eg}`;
  const r = lineReason(mine.text, tp.eg);
  return r ? `Your line about ${tp.say}: ${r}` : null;
}

const docNow = (ctx: StepCtx, path: string) => ctx.doc?.(path) ?? null;

/** The lines for these topics. Untouched (every new placeholder still
 *  there) waits rather than refuses: nothing careless has happened yet. */
export function linesStep(ks: Topic[], fresh: Topic[] = ks) {
  return (ctx: StepCtx): CheckResult => {
    const d = docNow(ctx, D.LINES_PATH);
    if (!d) return fail(`Open ${D.LINES_NAME} from Documents in Word, and type your lines in it.`);
    if (fresh.every((k) => d.placeholders.some((x) => x.includes(TOPIC[k].ph.slice(1, 12))))) return pending(topicReason(d, fresh[0]) ?? undefined);
    for (const k of ks) {
      const r = topicReason(d, k);
      if (r) return fail(r);
    }
    return pass();
  };
}

const SKILL_NEEDS: { re: (t: string) => boolean; say: string }[] = [
  { re: (t) => /outlook/i.test(t), say: "Outlook" },
  { re: (t) => /excel/i.test(t) && /formula/i.test(t) && /filter/i.test(t), say: "Excel formulas and filters" },
  { re: (t) => /\bteams\b/i.test(t), say: "Teams" },
  { re: (t) => /onedrive|sharepoint|shared (files|folders|documents)/i.test(t), say: "shared files (OneDrive or SharePoint)" },
  { re: (t) => /scam|phish/i.test(t), say: "spotting scams" },
  { re: (t) => /copilot/i.test(t), say: "using Copilot safely" },
];

export function skillsReason(d: DocOut): string | null {
  const body = d.body;
  const a = body.findIndex((p) => low(p.text) === low(D.SKILLS));
  if (a < 0) return "Keep the Skills heading, and type your skills under it.";
  if (d.placeholders.some((x) => x.includes("Type each skill"))) return "Click the grey line under Skills and type your skills over it, one on each line.";
  const t = body
    .slice(a + 1)
    .map((p) => p.text)
    .join("\n");
  const missing = SKILL_NEEDS.filter((n) => !n.re(t)).map((n) => n.say);
  if (missing.length) return `Your Skills list has no ${andList(missing)} yet. Name each skill the way an advert does, so a recruiter searching for it finds it.`;
  return null;
}

/** Skills by name, then Ctrl+S: judged on the saved file. */
export function skillsSaveStep(ctx: StepCtx): CheckResult {
  const saved = of(ctx, "docSaved").filter((e) => low(str(e.path)) === low(D.LINES_PATH));
  const open = docNow(ctx, D.LINES_PATH);
  if (!saved.length) {
    if (of(ctx, "docSaved").length) return fail(`That saved a different file. Keep the name ${D.LINES_NAME} in Documents: press Ctrl+S in it.`);
    if (open && !skillsReason(open)) return pending("Now press Ctrl+S to save it.");
    return pending();
  }
  const d = diskDoc(ctx.fs, D.LINES_PATH);
  if (!d) return pending();
  const r = skillsReason(d) ?? (["stock", "rota", "train"] as Topic[]).map((k) => topicReason(d, k)).find(Boolean) ?? null;
  if (r) return fail(`${r} Then press Ctrl+S again.`);
  if (open?.dirty) return fail("Some of your changes came after the save. Press Ctrl+S again.");
  return pass();
}

/* ── Lesson 2: the CV ──────────────────────────────────────────────── */

const SECTIONS = ["Profile", "Skills", "Experience", "Education"];
const isSection = (p: ParaOut) => SECTIONS.some((s) => low(p.text) === low(s));
const filled = (d: DocOut) => d.body.filter((p) => p.text.trim());

export function topReason(d: DocOut): string | null {
  const ps = filled(d);
  const first = ps[0]?.text.trim() ?? "";
  if (/curriculum vitae|^cv$/i.test(first)) return "Take out CURRICULUM VITAE at the top. Everyone can see it's a CV: your name is the title.";
  if (low(first) !== "jordan miles") return "Your name, Jordan Miles, goes on the very first line.";
  const all = d.body.map((p) => p.text).join("\n");
  if (/date of birth|\bd\.?o\.?b\b|\b\d{1,2} \w+ 19\d\d\b/i.test(all)) return "Your date of birth is still in. Take it out: a UK CV doesn't need it, and it lets an employer guess your age.";
  if (/marital/i.test(all)) return "Take out your marital status. It has nothing to do with the job, and UK employers don't ask for it.";
  if (/\bLE\d{1,2}\s*\d[A-Z]{2}\b/i.test(all) || /\d+\s+\w+\s+(gardens|road|street|avenue|lane|close|drive|way)\b/i.test(all)) return "Your street and postcode are still in. Take them out and keep just the town, Leicester: a CV gets passed around, and your town is enough.";
  if (d.pictures.length) return "Take out the photo. UK employers don't want one on a CV.";
  const top = ps
    .slice(0, 4)
    .map((p) => p.text)
    .join(" ");
  if (!top.includes(D.MY_PHONE) || !low(top).includes(D.MY_EMAIL) || !/leicester/i.test(top)) return `Keep your phone number (${D.MY_PHONE}), your email and your town, Leicester, near the top, under your name.`;
  return null;
}

/** The paragraphs of one section: after its heading, up to the next section. */
export function section(d: DocOut, name: string): ParaOut[] {
  const b = d.body;
  const i = b.findIndex((p) => low(p.text) === low(name));
  if (i < 0) return [];
  const out: ParaOut[] = [];
  for (const p of b.slice(i + 1)) {
    if (isSection(p)) break;
    out.push(p);
  }
  return out;
}

export function profileReason(d: DocOut): string | null {
  const ps = section(d, "Profile").filter((p) => p.text.trim());
  if (!section(d, "Profile").length && !d.body.some((p) => low(p.text) === "profile")) return "Keep the Profile heading, with your profile under it.";
  const t = ps.map((p) => p.text).join(" ");
  if (!t.trim()) return "Type a profile under the Profile heading: about three lines.";
  if (/hard[- ]?work/i.test(t)) return "\"Hard worker\" is what everyone writes. Say what you have done instead, with a number: six years serving customers, a placement as an office administrator.";
  if (/any job/i.test(t)) return "\"Any job\" tells an employer you don't mind what you do. Say the job you want: an office administrator job.";
  const n = words(t);
  if (n < 25) return `That's ${n} words: about one line. A profile is about three lines (30 to 70 words): who you are, what you've done, with a number, and the job you want.`;
  if (n > 80) return `That's ${n} words, more than three lines. A recruiter reads the top in seconds: keep it to about three lines.`;
  if (!/office|admin/i.test(t)) return "Say the job you want in it: an office administrator job.";
  if (!FIGURE.test(t)) return "Add a number, such as six years serving customers. It makes it real.";
  return null;
}

export function headingsReason(d: DocOut, final = true): string | null {
  const found = SECTIONS.map((s) => ({ s, p: d.body.find((p) => low(p.text) === low(s)) }));
  const lost = found.find((x) => !x.p);
  if (lost) return `Keep the ${lost.s} heading: every CV section has one.`;
  const plain = found.find((x) => !/^Heading/.test(x.p!.style));
  if (plain) return final ? `${plain.p!.text} looks like a heading, but it's ordinary text made bold. Click in it and choose Heading 1 in Styles, on the Home tab.` : "";
  const styles = [...new Set(found.map((x) => x.p!.style))];
  if (styles.length > 1) {
    const odd = found.find((x) => x.p!.style !== "Heading 1") ?? found[0];
    return `${odd.p!.text} is ${odd.p!.style} and the others are ${found.find((x) => x.p!.style !== odd.p!.style)?.p!.style}. Make all four the same: Heading 1.`;
  }
  const at = found.map((x) => d.body.indexOf(x.p!));
  if (at.some((v, i) => i > 0 && v < at[i - 1])) return "The sections go in this order: Profile, Skills, Experience, then Education.";
  return null;
}

const ROLE_RE = { placement: /northfield/i, carer: /carer/i, coopers: /coopers/i };
const DONE_RE = { placement: /deliver/i, carer: /parent|household/i, coopers: /customer|stock/i };

export function experienceReason(d: DocOut): string | null {
  const ex = section(d, "Experience");
  const at = (k: keyof typeof ROLE_RE) => ex.findIndex((p) => ROLE_RE[k].test(p.text) && p.text.length < 90);
  const idx = { placement: at("placement"), carer: at("carer"), coopers: at("coopers") };
  const lost = (Object.keys(idx) as (keyof typeof idx)[]).find((k) => idx[k] < 0);
  if (lost) return `${D.ROLE[lost]} has gone from Experience. Press Ctrl+Z until it's back.`;
  if (!(idx.placement < idx.carer && idx.carer < idx.coopers)) return "The oldest job is first. Experience goes newest first: the Northfield placement (2026) at the top, then caring for a family member, then Coopers Food Store. Cut and paste each job, its dates and its lines together.";
  for (const k of Object.keys(idx) as (keyof typeof idx)[]) {
    const next = ex.slice(idx[k] + 1, idx[k] + 3).map((p) => p.text);
    if (!next.some((t) => low(t) === low(D.DATES[k]))) return `The dates under ${D.ROLE[k]} have moved away from it. Each job keeps its dates on the line under it: ${D.DATES[k]}.`;
    const end = Object.values(idx).filter((v) => v > idx[k]).sort((a, b) => a - b)[0] ?? ex.length;
    if (!ex.slice(idx[k] + 1, end).some((p) => DONE_RE[k].test(p.text) && !ROLE_RE[k].test(p.text))) return `What you did at ${D.ROLE[k].split(",")[0]} has moved away from it. Keep each job's lines under its own title and dates.`;
  }
  return null;
}

export function spellingReason(d: DocOut): string | null {
  const bad = [...new Set(d.body.flatMap((p) => textIssues(p.text).filter((x) => x.kind === "spelling").map((x) => x.word)))];
  if (bad.length) return `Word still marks ${bad.length === 1 ? "a spelling mistake" : `${bad.length} spelling mistakes`}: ${andList(bad)}. A recruiter stops reading at the first one. Fix ${bad.length === 1 ? "it" : "each one"}: Home, then Editor, or right-click the word.`;
  return null;
}

/** About how many A4 pages it fills: lines of text (about 90 letters each), headings a little more. */
export function pagesOf(d: DocOut): number {
  let lines = 0;
  for (const p of d.body) {
    if (p.table) continue;
    const n = Math.max(1, Math.ceil(p.text.length / 90));
    lines += /^Heading 1|^Title/.test(p.style) ? n + 1.6 : /^Heading/.test(p.style) ? n + 1 : n + 0.45;
  }
  return Math.max(1, Math.ceil(lines / 40)) + d.breaks;
}

export function lengthReason(d: DocOut): string | null {
  let run = 0;
  let worst = 0;
  for (const p of d.body) {
    run = p.text.trim() ? 0 : run + 1;
    worst = Math.max(worst, run);
  }
  const pages = pagesOf(d);
  if (worst > 2) return `There are ${worst} empty lines in a row, pushing Education on to page ${pages}. Select the empty lines and press Delete, so your CV fits on one or two pages.`;
  if (pages > 2) return `It runs to ${pages} pages. A CV for an office job is one or two pages: take out what it doesn't need.`;
  return null;
}

const cvDoc = (ctx: StepCtx) => docNow(ctx, D.POOR_PATH) ?? docNow(ctx, D.CV_DOCX);
const cvStep = (reason: (d: DocOut) => string | null) => (ctx: StepCtx): CheckResult => {
  const d = cvDoc(ctx);
  if (!d) return fail(`Open your CV, ${D.POOR_NAME}, from Documents in Word.`);
  const r = reason(d);
  return r ? fail(r) : pass();
};

/** The top: an untouched CV (all four things still there) waits rather than refuses. */
export function topStep(ctx: StepCtx): CheckResult {
  const d = cvDoc(ctx);
  const all = d?.body.map((p) => p.text).join(" | ") ?? "";
  if (d && /CURRICULUM VITAE/.test(all) && all.includes(D.DOB) && all.includes(D.MARITAL) && all.includes(D.STREET)) return pending(topReason(d) ?? undefined);
  return cvStep(topReason)(ctx);
}
export const profileStep = cvStep(profileReason);
export const experienceStep = cvStep(experienceReason);
export const tidyStep = cvStep((d) => spellingReason(d) ?? lengthReason(d));

/** Headings with Styles: judged as each style goes on. */
export function headingsStep(ctx: StepCtx): CheckResult {
  const d = cvDoc(ctx);
  if (!d) return pending();
  const r = headingsReason(d, false);
  if (r === "") return of(ctx, "styleApplied").length ? pending("Keep going: Profile, Skills, Experience and Education each need Heading 1.") : pending();
  return r ? fail(r) : pass();
}

/** Every fix, on a document as saved: for the saved file and the PDF. */
export function cvReason(d: DocOut): string | null {
  return topReason(d) ?? profileReason(d) ?? (headingsReason(d) || null) ?? experienceReason(d) ?? spellingReason(d) ?? lengthReason(d);
}

const base = (p: string) => p.split("/").pop() ?? p;

/** Save As "Jordan Miles CV", then a PDF of it with the same name. */
export function cvSaveStep(ctx: StepCtx): CheckResult {
  const saves = of(ctx, "docSaved");
  const pdfs = of(ctx, "pdfExported");
  const wrongSave = saves.filter((e) => low(str(e.name).replace(/\.docx$/i, "")) !== low(D.CV_NAME)).slice(-1)[0];
  const goodSave = saves.find((e) => low(str(e.path)) === low(D.CV_DOCX));
  if (!goodSave) {
    if (wrongSave) return fail(`You saved it as ${str(wrongSave.name)}. A recruiter with a hundred files called CV needs yours to say whose it is: press F12 (Save As) and name it ${D.CV_NAME}, in Documents.`);
    return pending();
  }
  const d = diskDoc(ctx.fs, D.CV_DOCX);
  const r = d ? cvReason(d) : null;
  if (r) return fail(`${r} Then save it again.`);
  const pdf = pdfs.slice(-1)[0];
  if (!pdf) return pending(`Saved as ${D.CV_NAME}. Now make the PDF: File, Export, Create PDF, named ${D.CV_NAME}, in Documents.`);
  if (low(str(pdf.path)) !== low(D.CV_PDF)) return fail(`The PDF is called ${base(str(pdf.path))}${str(pdf.path).startsWith("Documents/") ? "" : `, in ${str(pdf.path).split("/").slice(0, -1).join(" > ")}`}. Export it again, named ${D.CV_NAME}, in Documents, so it's easy to find when you apply.`);
  const pd = diskPdf(ctx.fs, D.CV_PDF);
  const pr = pd ? cvReason(pd) : "The PDF could not be read. Export it again.";
  if (pr) return fail(`The PDF was made before everything was right: ${pr} Then export the PDF again.`);
  return pass();
}

/* ── Lesson 3: Roleways ────────────────────────────────────────────── */

const jobsOf = (ctx: StepCtx): JobsWeb => (ctx.web as { jobs?: JobsWeb } | undefined)?.jobs ?? emptyJobs();

/** Search admin jobs near Leicester, then Full-time, within 10 miles. */
export function searchStep(ctx: StepCtx): CheckResult {
  const s = lastOf(ctx, "jobsSearched");
  if (!s) return pending();
  if (!/admin/i.test(str(s.what))) return fail(`You searched for "${str(s.what) || "nothing"}". Search for admin jobs: type admin in What, and Leicester in Where.`);
  if (!nearLeicester(str(s.where))) return fail(`You searched near "${str(s.where) || "nowhere"}". Jordan lives in Leicester: type Leicester in Where.`);
  const f = of(ctx, "jobsFiltered").filter((e) => e.t > s.t).slice(-1)[0];
  if (!f) return pending("Now use the filters on the left: Full-time, and Within 10 miles.");
  const type = str(f.jobType);
  const miles = Number(f.miles);
  if (type && type !== "Full-time") return fail(`That shows ${type} jobs. Jordan wants full-time work: choose Full-time.`);
  if (miles < 10) return fail(`Within ${miles} miles hides jobs Jordan could easily get to. Choose Within 10 miles.`);
  if (!type) return pending("Now choose Full-time under Job type.");
  if (miles > 10) return pending("Now choose Within 10 miles under Distance.");
  return pass(`${(f.results as string[]).length} jobs: full-time, near enough to get to.`);
}

/** The five things the advert asks for (the pick step's right answers). */
export const ASKS = jobById(TARGET)!.asks;

const MESSAGE_NEEDS: { re: (t: string) => boolean; say: string }[] = [
  { re: (t) => /customer|tenant|public|face to face|phone/i.test(t), say: "helping customers" },
  { re: (t) => /excel/i.test(t) && /outlook|word/i.test(t), say: "Outlook, Word and Excel" },
  { re: (t) => /record|files?\b|filing|organis|organiz/i.test(t), say: "keeping records and files" },
  { re: (t) => /appointment|calendar|diary|book(ed|ing)?\b/i.test(t), say: "booking appointments and keeping a calendar" },
  { re: (t) => /january|start|available|notice/i.test(t), say: "when you can start" },
];

export function messageReason(m: string): string | null {
  const t = m.trim();
  if (words(t) < 35) return `That message is ${words(t)} words: it could go with any CV to any job, so it gets skipped. Write a few lines that answer what this advert asks for.`;
  const missing = MESSAGE_NEEDS.filter((n) => !n.re(t)).map((n) => n.say);
  if (missing.length > 1 || /to whom it may concern/i.test(t)) return `Your message doesn't answer what the advert asks for: ${andList(missing.length ? missing : MESSAGE_NEEDS.map((n) => n.say))}. A message that could go to any job gets skipped. Say how you match each thing they ask for.`;
  if (missing.length) return `Nearly: your message doesn't say anything about ${missing[0]}, and the advert asks for it. Add a line about it.`;
  if (!/office administrator/i.test(t)) return "Name the job you're applying for: Office Administrator.";
  if (!/jordan/i.test(t.split("\n").slice(-3).join(" "))) return "End it with your name, Jordan Miles.";
  return null;
}

/** Apply with the PDF and a message that answers the advert, then open Roleways' email. */
export function applyStep(ctx: StepCtx): CheckResult {
  const a = lastOf(ctx, "jobApplied");
  if (!a) {
    const e = lastOf(ctx, "jobApplyError");
    return e ? pending(str(e.message)) : pending();
  }
  if (a.scam) return fail("You applied to the fake advert. It wants money and a chat on a messaging app: a real employer never does. Don't pay or message them. Apply to Marlowe Property Services' advert instead.");
  if (a.job !== TARGET) return fail(`That application went to ${str(a.title)}. Apply for the Office Administrator job at Marlowe Property Services.`);
  const file = a.file as { name: string; path: string };
  if (/\.docx?$/i.test(file.name)) return fail(`You attached the Word file, ${file.name}. Send the PDF, ${D.CV_NAME}.pdf: it looks the same on every computer and can't be changed by mistake. Apply again with the PDF.`);
  if (low(file.path) !== low(D.CV_PDF)) return fail(`You attached ${file.name}${/2019/.test(file.name) ? ", your old CV from 2019" : ""}. Attach your new CV, ${D.CV_NAME}.pdf, from Documents. Apply again with it.`);
  const r = messageReason(str(a.message));
  if (r) return fail(`${r} Then apply again.`);
  const mid = `rw-applied-${TARGET}`;
  const arrived = ctx.mail?.messages?.some((m: { id: string }) => m.id === mid);
  if (!arrived) return pending("Sent. Roleways is emailing you a copy: watch your Inbox in Outlook.");
  if (!of(ctx, "mailOpened").some((e) => e.id === mid)) return pending("Sent. Now open Roleways' email in Outlook: it's your proof the application went.");
  return pass();
}

/** Spot the fake advert: don't apply, report it. */
export function scamStep(ctx: StepCtx): CheckResult {
  if (of(ctx, "jobApplied").some((e) => e.scam) || jobsOf(ctx).applied.some((x) => x.job === SCAM)) return fail("You applied to the fake advert. Never pay for a check or training to get a job, or move to a messaging app. Press Put this step back to the start, then report it instead.");
  const r = of(ctx, "jobReported").slice(-1)[0];
  if (r && !r.scam) return fail(`You reported ${jobById(str(r.job))?.employer ?? "a real advert"}, which looks genuine. Report the one that asks you to pay and to message on WhatsApp.`);
  if (r) {
    const k = (r.reasons as string[]) ?? [];
    if (!k.some((x) => x !== "other")) return fail("Say what is wrong with it, so the safety team can act: tick the reasons that fit (it asks you to pay, it moves you off the site, it's too good to be true).");
    return pass(k.length >= 3 ? "All three warning signs, reported." : undefined);
  }
  if (lastOf(ctx, "jobOpened")?.scam) return pending("That's the one. Don't apply: press Report this job.");
  return pending();
}

export function headlineReason(h: string): string | null {
  const t = h.trim();
  if (!t) return "Write a headline: one line under your name.";
  if (/looking for (any|a) (job|work)|unemployed|open to anything|seeking work/i.test(t)) return "A headline that only says you want work tells employers nothing. Say the job you want and what you bring: Office administrator | Customer service, Outlook, Excel.";
  if (!/office|admin/i.test(t)) return "Put the job you want in the headline, such as Office administrator, so employers searching for one find you.";
  if (words(t) < 3) return "Add what you bring after the job title: Office administrator | Customer service, Outlook, Excel.";
  return null;
}
export function summaryReason(s: string): string | null {
  const t = s.trim();
  if (!t) return "Write a two-line summary under your headline.";
  if (/hard[- ]?work/i.test(t)) return "\"Hard worker\" is what everyone writes. Say what you've done, with a number.";
  if (t.length < 70) return "That's less than a line. Write two lines: your experience, with a number, and the job you want.";
  if (t.length > 330) return "That's more than two lines. Keep the summary short: your experience with a number, and the job you want.";
  if (!FIGURE.test(t)) return "Add a number to your summary, such as six years helping customers.";
  return null;
}

export function profileStep3(ctx: StepCtx): CheckResult {
  const s = lastOf(ctx, "jobProfileSaved");
  if (!s) return pending();
  const r = headlineReason(str(s.headline)) ?? summaryReason(str(s.summary));
  return r ? fail(`${r} Then press Save profile again.`) : pass();
}

/* ── Lesson 4: the agency's tests ──────────────────────────────────── */

export function typingStep(ctx: StepCtx): CheckResult {
  const f = lastOf(ctx, "typingFinished");
  const pasted = lastOf(ctx, "typingPasted");
  if (f) {
    if (f.pasted) return fail("Pasting was tried in this test, so it can't pass. Press Try again and type the passage yourself: the agency is testing your typing.");
    if (Number(f.accuracy) < PASS_MARK) return fail(`${f.accuracy}% accurate: the pass mark is ${PASS_MARK}%. Press Try again, and check each word against the passage as you go. Slow and right beats fast and wrong.`);
    return pass(f.helped ? undefined : `${f.accuracy}% accurate, at ${f.wpm} words a minute.`);
  }
  if (pasted) return fail("Pasting is switched off in a typing test: it's your typing they're measuring. Type the passage yourself, then press Finish.");
  return pending();
}

/** The open test workbook: the download, or the copy saved in Documents. */
const xlBook = (ctx: StepCtx): WorkbookView | null => openBook(ctx, EXCEL_PATH) ?? openBook(ctx, EXCEL_SAVED);
const SHEET = "Orders";
const TOTAL = { sheet: SHEET, addr: "D13", where: "D13 (the total of the Amount column)", value: EXCEL_TOTAL, as: "money" as const, model: "=SUM(D2:D11)", fn: "SUM", range: "D2:D11", rows: { head: 1, last: "the last order" } };
const NORTH = { sheet: SHEET, addr: "G1", where: "G1 (the number of North orders)", value: EXCEL_NORTH, model: '=COUNTIF(C2:C11,"North")', also: ['=COUNTIF(C2:C11,"north")'], fn: "COUNTIF", range: "C2:C11", rows: { head: 1 } };
const ORDER_COLS = ["A", "B", "C", "D"];
const startRows = EXCEL_ROWS.map((r) => r.slice(0, 3).join("|"));
const rowsOf = (b: WorkbookOut | WorkbookView | null) => tuples(sheetOf(b, SHEET), ORDER_COLS.slice(0, 3), 2, 11);

export function startExcelStep(ctx: StepCtx): CheckResult {
  if (!of(ctx, "excelTestStarted").length && !xlBook(ctx)) return pending();
  return xlBook(ctx) ? pass() : pending("The workbook is in Downloads: open it in Excel.");
}

export function totalReason(b: WorkbookOut | WorkbookView | null): string | null {
  return formulaReason(cellAt(sheetOf(b, SHEET), "D13"), TOTAL);
}
export function sortReason(b: WorkbookOut | WorkbookView | null): string | null {
  const now = rowsOf(b);
  if (now.slice().sort().join("\n") !== startRows.slice().sort().join("\n")) return "Only one column moved, so every customer now sits next to someone else's order. Press Ctrl+Z, click one cell in the Customer column, and sort again: Excel moves whole rows.";
  const names = now.map((x) => x.split("|")[1]);
  const asc = names.every((v, i) => i === 0 || names[i - 1].localeCompare(v, "en-GB") <= 0);
  if (!asc) {
    const desc = names.every((v, i) => i === 0 || names[i - 1].localeCompare(v, "en-GB") >= 0);
    if (desc) return "That's Z to A. The task says A to Z: use Sort A to Z.";
    return "The orders aren't in Customer order yet. Click a cell in the Customer column, then Data, Sort A to Z.";
  }
  if (cellAt(sheetOf(b, SHEET), "A1")?.raw !== "Order no") return "The headings were sorted in with the orders. Press Ctrl+Z, click one cell in the list, and use Sort A to Z: it keeps the headings at the top.";
  return null;
}
export function countReason(b: WorkbookOut | WorkbookView | null): string | null {
  return formulaReason(cellAt(sheetOf(b, SHEET), "G1"), NORTH);
}
export function currencyReason(b: WorkbookOut | WorkbookView | null): string | null {
  const sh = sheetOf(b, SHEET);
  const cells = [...Array.from({ length: 10 }, (_, i) => `D${i + 2}`), "D13"];
  const off = cells.filter((a) => !/£/.test(cellAt(sh, a)?.format ?? "") || !/0\.00/.test(cellAt(sh, a)?.format ?? ""));
  if (off.length === cells.length) return "Select D2 to D13 and choose Currency (the £ button, or Number Format, Currency) on the Home tab.";
  if (off.length) return `${andList(off.slice(0, 4))}${off.length > 4 ? " and others" : ""} ${off.length === 1 ? "isn't" : "aren't"} currency yet. Select D2 to D13 (the total too), then Currency.`;
  return null;
}
export function filterReason(b: WorkbookOut | WorkbookView | null): string | null {
  const f = sheetOf(b, SHEET)?.filter;
  if (!f || !Object.keys(f.columns).length) return "Turn on the filter (Data, Filter), then use the arrow on Region: untick Select All and tick North.";
  const other = Object.keys(f.columns).find((k) => k !== "C");
  if (other) return `The filter is on column ${other}. The task is about Region (column C): clear that filter and filter Region.`;
  const c = f.columns.C;
  if (c.kind !== "values") return "Use the list of regions under the Region arrow: untick Select All, then tick North.";
  if (c.values.length !== 1 || c.values[0] !== "North") return `That shows ${andList(c.values)}. The task asks for North only.`;
  return null;
}

const XL_CHANGES = new Set(["cellEdited", "cellsShifted", "columnsDeleted", "columnsInserted", "rowsDeleted", "rowsInserted", "filterToggled", "filtered", "formatApplied", "pasted", "rangeFilled", "replaced", "sorted", "excelUndone", "excelRedone", "duplicatesRemoved", "tableMade"]);
const xlTask = (reason: (b: WorkbookView | null) => string | null) => (ctx: StepCtx): CheckResult => {
  const b = xlBook(ctx);
  if (!b) return fail("The test workbook isn't open. Go back to Fernley's Excel test page and press the button to open a fresh copy.");
  const r = reason(b);
  if (!r) return pass();
  /* nothing changed in the workbook on this step yet (a reload, a click on
   * a cell): wait for the learner rather than refuse */
  return ((ctx.raw ?? []) as E[]).some((e) => XL_CHANGES.has(e.type)) ? fail(r) : pending();
};
/* each task judged when it is done; earlier tasks must still be right */
export const totalStep = xlTask(totalReason);
export const sortStep13 = xlTask((b) => sortReason(b) ?? totalReason(b));
export const countStep = xlTask((b) => countReason(b) ?? sortReason(b));
export const currencyStep = xlTask((b) => currencyReason(b) ?? totalReason(b));
export const filterStep13 = xlTask((b) => filterReason(b) ?? countReason(b));

/** Save As the name asked, in Documents: judged on the saved file, every task. */
export function excelSaveStep(ctx: StepCtx): CheckResult {
  const last = lastOf(ctx, "workbookSaved");
  if (!last) return pending();
  const p = str(last.path);
  if (low(p) !== low(EXCEL_SAVED)) {
    const name = base(p).replace(/\.xlsx$/i, "");
    if (low(name) !== low(EXCEL_SAVE_NAME)) return fail(`You saved it as ${name}. The agency asked for ${EXCEL_SAVE_NAME}: press F12 (Save As) and type that name exactly.`);
    return fail(`It's saved in ${p.split("/").slice(0, -1).join(" > ")}. Save it in Documents, as the test asks: F12, then Documents.`);
  }
  const b = diskBook(ctx.fs, EXCEL_SAVED);
  const r = totalReason(b) ?? sortReason(b) ?? countReason(b) ?? currencyReason(b) ?? filterReason(b);
  if (r) return fail(`${r} Then save it again.`);
  return pass();
}

/* ── Lesson 5: the video interview ─────────────────────────────────── */

/** Join with your name, camera on, microphone on and the background blurred, on time. */
export function joinInterviewStep(ctx: StepCtx): CheckResult {
  const j = of(ctx, "meetingJoined").filter((e) => e.eventId === D.INTERVIEW.id).slice(-1)[0];
  if (!j) return pending();
  const again = "Press Leave, then Rejoin, and set it on the screen before you go in.";
  if (Number(j.minutesLate) > 0) return fail(`You joined ${j.minutesLate} minute${Number(j.minutesLate) === 1 ? "" : "s"} late. For an interview, be in a few minutes early: lateness is the first thing an interviewer notices. ${again}`);
  if (j.audio === "none") return fail(`You joined with Don't use audio, so Neil can't hear you. ${again}`);
  if (!j.camera) return fail(`You joined with your camera off. Neil asked for camera on: an interview is face to face, even on a screen. ${again}`);
  if (!j.mic) return fail(`You joined muted. Neil asked for your microphone on, so you can answer straight away. ${again}`);
  if (j.bg !== "blur") return fail(`Blur your background first, so your room isn't on show: Effects and avatars, then Standard blur. ${again}`);
  if (low(str(j.name)) !== "jordan miles") return fail(`You joined as "${str(j.name)}". Type your full name, Jordan Miles, so Neil knows who has joined. ${again}`);
  return pass();
}

/** Say hello (unmuted), then mute when Neil asks. */
export function helloMuteStep(ctx: StepCtx): CheckResult {
  const raw = (ctx.raw ?? []) as E[];
  const spoke = raw.findIndex((e) => e.type === "meetingSpoke" && !e.muted);
  if (spoke < 0) return of(ctx, "meetingSpoke").some((e) => e.muted) ? fail("You answered while muted: Neil heard nothing. Press Mic to unmute, then Talk.") : pending();
  if (raw.some((e, i) => i > spoke && e.type === "micToggled" && e.on === false)) return pass();
  return pending("Neil heard you. When he asks, press Mic at the top to mute.");
}

/** Answer question `n` (0, 1, 2) with the stronger answer, unmuted. */
export function answerStep(n: number) {
  const q = INTERVIEW_QS[n];
  const more: readonly { line: string; why: string }[] = "more" in q ? q.more : [];
  return (ctx: StepCtx): CheckResult => {
    const said = of(ctx, "meetingSpoke").filter((e) => e.line === q.strong || e.line === q.weak || more.some((m) => m.line === e.line));
    const last = said.slice(-1)[0];
    if (!last) return pending();
    if (last.muted) return fail("You answered while muted, so Neil heard nothing. Press Mic at the top to unmute, then choose your answer again.");
    const other = more.find((m) => m.line === last.line);
    if (other) return fail(other.why);
    if (last.line === q.weak && "weakWhy" in q) return fail(q.weakWhy);
    if (last.line === q.weak) return fail("That answer only says you're good at it, with nothing to show it. Interviewers want a real example and how it turned out. Choose the other answer.");
    return pass();
  };
}

/** Share just the delivery log window, then stop sharing. */
export function shareLogStep(ctx: StepCtx): CheckResult {
  const raw = (ctx.raw ?? []) as E[];
  const starts = raw.filter((e) => e.type === "shareStarted");
  const s = starts.slice(-1)[0];
  if (!s) return of(ctx, "shareTrayOpened").length ? pending("Under Window, choose the Excel window with the delivery log.") : pending();
  if (s.kind === "screen") return fail("You shared your whole screen, so Neil could see everything on it, your inbox included. Press Stop sharing, then Share again and choose just the Excel window with the delivery log.");
  if (!/delivery log/i.test(str(s.title))) return fail(`You shared ${str(s.title)}, not the delivery log. Press Stop sharing, then Share again and choose the Excel window called ${D.LOG_NAME.replace(/\.xlsx$/, "")}.`);
  const stopped = raw.some((e) => e.type === "shareStopped" && e.t > s.t);
  return stopped ? pass() : pending("Neil can see the log. When he says so, press Stop sharing.");
}

/** The last answer, then Leave at the end (not before). */
export function lastThenLeaveStep(ctx: StepCtx): CheckResult {
  const left = lastOf(ctx, "meetingLeft");
  const ans = answerStep(2)(ctx);
  if (left) {
    if (left.early) return fail("You left before Neil had finished, which in an interview looks like walking out. Press Rejoin, answer his last question, and leave once he says goodbye.");
    return ans.status === "pass" ? pass() : ans.status === "fail" ? ans : fail("You left without answering Neil's last question. Press Rejoin and answer it.");
  }
  if (ans.status === "fail") return ans;
  return ans.status === "pass" ? pending("Good answer. When Neil says goodbye, press Leave at the top right.") : pending();
}

/** A thank-you email to Neil, the same day. */
export function thanksStep(ctx: StepCtx): CheckResult {
  const m = lastOf(ctx, "mailSent");
  if (!m) {
    /* Send was pressed and the step kept it back (thanksHold): say why */
    const held = lastHeld(ctx);
    return held ? fail(held) : pending();
  }
  const r = thanksReason(m);
  return r ? fail(r) : pass();
}

/** Why the thank-you is not right yet, or null. `held`: Send is keeping
 *  it back (thanksHold), the draft still open. */
function thanksReason(m: Record<string, unknown>, held = false): string | null {
  const to = [...((m.to as string[]) ?? []), ...((m.cc as string[]) ?? [])].map(low);
  if (!to.includes(NEIL)) {
    const who = andList((m.to as string[]) ?? []);
    if (held) return `This would go to ${who || "nobody yet"}. Your thank-you goes to Neil Barton, who interviewed you: ${who ? `take ${who} off and ` : ""}put Neil Barton in To, then press Send.`;
    return `That went to ${who}. Send your thank-you to Neil Barton, who interviewed you.`;
  }
  const body = str(m.ownBody) || str(m.body);
  if (!/thank/i.test(`${str(m.subject)} ${body}`)) return "Your email doesn't say thank you. A short thank-you the same day is what people remember: thank Neil for the interview.";
  if (!str(m.subject).trim()) return "Give it a subject, such as Thank you for the interview.";
  if (!/interview|office administrator|the job|the role|today|this afternoon/i.test(body)) return "Say what you're thanking him for: today's interview for the Office Administrator job.";
  if (!/jordan/i.test(body) && !/jordan/i.test(written(m))) return "End it with your name, Jordan.";
  return null;
}

/** The email as it goes: what was typed and the signature under it, but
 *  not a quoted original. A signature with Jordan Miles in it signs it. */
function written(m: Record<string, unknown>): string {
  const all = str(m.body);
  const q = all.indexOf(RULE);
  return q >= 0 ? all.slice(0, q) : all;
}

/** For the thank-you step's holdSend: an email that would be refused is
 *  kept back when Send is pressed, draft open, saying what to change (as
 *  composeHold does in Module 1). */
export function thanksHold(_ctx: StepCtx, draft: SendPreview): string | null {
  const r = thanksReason(draft as unknown as Record<string, unknown>, true);
  return r ? `Not sent yet. ${r}` : null;
}
