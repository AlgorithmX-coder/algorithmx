/* Roleways (the jobs site) and Fernley Recruitment (the agency's tests) in
 * Edge. The forms are kept on the tab, for the address they were filled on;
 * what the sites remember (applications, reports, the profile, the typing
 * result, when the Excel test began) lives in s.web.jobs, which the
 * practice computer keeps. No React here. */

import { F, ME, type Message } from "../../outlook/mail";
import { applyFs, findByPath, isInBin, knownFolderId } from "../../fs";
import { buildBook } from "../../excel/books";
import { writeWorkbook } from "../../excel/file";
import { wbReducer, type Workbook } from "../../excel/workbook";
import type { EventInput, SimState } from "../../types";
import { emptyJobs, type JobsWeb } from "../../web/webState";
import type { EdgeState, EdgeTab } from "../state";
import {
  EXCEL_FILE,
  EXCEL_PATH,
  EXCEL_ROWS,
  PASSAGE,
  REPORT_REASONS,
  RW_FROM,
  appliedUrl,
  applicationEmail,
  jobById,
  jobUrl,
  jobsRoute,
  reportedUrl,
  scoreTyping,
  search,
  searchUrl,
  type JobType,
  type JobsQuery,
} from "./jobsData";

export interface JobsTab {
  /** The address the form was filled on: another address starts afresh. */
  url: string;
  what: string;
  where: string;
  message: string;
  reasons: string[];
  headline: string;
  summary: string;
  /** The typing test: what is typed, when the first key went down (real ms). */
  typed: string;
  startedAt: number | null;
  pasted: boolean;
  helped: boolean;
  error: string | null;
  /** The profile was saved (the page says so). */
  saved: boolean;
}

export interface JobsBase {
  get: () => SimState;
  set: (fn: (s: SimState) => SimState) => void;
  emit: (e: EventInput) => void;
  now: () => number;
  edOf: (id: string) => EdgeState | undefined;
  patch: (id: string, fn: (e: EdgeState) => EdgeState) => void;
  navigate: (id: string, url: string) => void;
  openItem?: (nodeId: string) => void;
}

/** How long Roleways' email takes to arrive (ms). */
export const MAIL_DELAY = 2500;

export type JobsController = ReturnType<typeof createJobsController>;

export function createJobsController(b: JobsBase) {
  const { get, set, emit } = b;
  const tabOf = (id: string): EdgeTab | undefined => {
    const e = b.edOf(id);
    return e ? e.tabs[e.active] : undefined;
  };
  const urlOf = (t: EdgeTab) => t.history[t.index];
  const jobs = (): JobsWeb => get().web.jobs ?? emptyJobs();
  const setJobs = (fn: (j: JobsWeb) => JobsWeb) => set((s) => ({ ...s, web: { ...s.web, jobs: fn(s.web.jobs ?? emptyJobs()) } }));

  /** The page's forms as they show: what was typed here, or fresh ones. */
  function view(id: string): JobsTab | null {
    const t = tabOf(id);
    if (!t) return null;
    const url = urlOf(t);
    if (t.jobs && t.jobs.url === url) return t.jobs;
    const r = jobsRoute(url);
    const p = jobs().profile;
    return { url, what: r?.q.what ?? "", where: r?.q.where ?? "", message: "", reasons: [], headline: p?.headline ?? "", summary: p?.summary ?? "", typed: "", startedAt: null, pasted: false, helped: false, error: null, saved: false };
  }
  const patchView = (id: string, fn: (c: JobsTab) => JobsTab) => {
    const c = view(id);
    if (!c) return;
    const next = fn(c);
    b.patch(id, (e) => ({ ...e, tabs: e.tabs.map((t, i) => (i === e.active ? { ...t, jobs: next } : t)) }));
  };
  function setField(id: string, field: "what" | "where" | "message" | "headline" | "summary", value: string) {
    patchView(id, (c) => ({ ...c, [field]: value, error: null, saved: false }));
  }

  /* ----- searching ----- */

  /** Find jobs: the search box. Filters start again on a new search. */
  function find(id: string) {
    const c = view(id);
    if (!c) return;
    const q: JobsQuery = { what: c.what, where: c.where, jobType: "", miles: 25 };
    emit({ type: "jobsSearched", what: q.what.trim(), where: q.where.trim(), results: search(q).map((j) => j.id) });
    b.navigate(id, searchUrl(q));
  }
  /** A filter on the results page: the job type or the distance. */
  function filter(id: string, f: { jobType?: JobType | ""; miles?: number }) {
    const t = tabOf(id);
    const r = t ? jobsRoute(urlOf(t)) : null;
    if (!r) return;
    const q: JobsQuery = { ...r.q, ...(f.jobType !== undefined ? { jobType: f.jobType } : {}), ...(f.miles !== undefined ? { miles: f.miles } : {}) };
    emit({ type: "jobsFiltered", jobType: q.jobType, miles: q.miles, results: search(q).map((j) => j.id) });
    b.navigate(id, searchUrl(q));
  }
  function open(id: string, job: string) {
    const j = jobById(job);
    if (!j) return;
    emit({ type: "jobOpened", job, title: j.title, scam: !!j.scam });
    b.navigate(id, jobUrl(job));
  }

  /* ----- applying ----- */

  /** Send application: the CV chosen with Choose file, and the message. */
  function apply(id: string) {
    const t = tabOf(id);
    const c = view(id);
    const r = t ? jobsRoute(urlOf(t)) : null;
    const j = r?.job ? jobById(r.job) : undefined;
    if (!t || !c || !j) return;
    const u = t.upload;
    const err = (message: string) => {
      patchView(id, (x) => ({ ...x, error: message }));
      emit({ type: "jobApplyError", job: j.id, message });
    };
    if (!u.path || !u.name) return err("Attach your CV: press Choose file and pick it from Documents.");
    const fs = get().fs;
    const n = findByPath(fs, u.path);
    if (!n || isInBin(fs, n.id)) return err(`${u.name} could not be read. Choose the file again.`);
    if (!c.message.trim()) return err("Write a short covering message to go with your CV.");
    const file = { name: u.name, path: u.path };
    const message = c.message.trim();
    setJobs((x) => ({ ...x, applied: [...x.applied.filter((a) => a.job !== j.id), { job: j.id, file, message, sentAt: b.now() }] }));
    emit({ type: "jobApplied", job: j.id, title: j.title, scam: !!j.scam, file, message });
    mail(`rw-applied-${j.id}`, applicationEmail(j, file.name));
    b.navigate(id, appliedUrl(j.id));
  }

  /** Deliver Roleways' email to Jordan's Inbox, a moment later. */
  function mail(mid: string, m: { subject: string; body: string }) {
    const now = b.now();
    const message: Message = { id: mid, folder: F.inbox, from: { ...RW_FROM }, to: [ME], cc: [], bcc: [], subject: m.subject, body: m.body, time: 0, unread: true, flagged: false, pinned: false, attachments: [], external: true, focused: true };
    set((s) => ({ ...s, mail: { ...s.mail, messages: s.mail.messages.filter((x) => x.id !== mid), pending: [...s.mail.pending.filter((p) => p.message.id !== mid), { ruleId: "roleways", dueAt: now + MAIL_DELAY, message }] } }));
  }

  /* ----- reporting ----- */

  function toggleReason(id: string, k: string) {
    patchView(id, (c) => ({ ...c, reasons: c.reasons.includes(k) ? c.reasons.filter((x) => x !== k) : [...c.reasons, k], error: null }));
  }
  function report(id: string) {
    const t = tabOf(id);
    const c = view(id);
    const r = t ? jobsRoute(urlOf(t)) : null;
    const j = r?.job ? jobById(r.job) : undefined;
    if (!c || !j) return;
    if (!c.reasons.length) return patchView(id, (x) => ({ ...x, error: "Tick at least one reason, so our safety team knows what to look for." }));
    const reasons = REPORT_REASONS.filter((x) => c.reasons.includes(x.k)).map((x) => x.k as string);
    setJobs((x) => ({ ...x, reported: [...x.reported.filter((y) => y !== j.id), j.id] }));
    emit({ type: "jobReported", job: j.id, scam: !!j.scam, reasons });
    b.navigate(id, reportedUrl(j.id));
  }

  /* ----- the profile ----- */

  function saveProfile(id: string) {
    const c = view(id);
    if (!c) return;
    const headline = c.headline.trim();
    const summary = c.summary.trim();
    if (!headline) return patchView(id, (x) => ({ ...x, error: "Write a headline: the one line people see under your name." }));
    setJobs((x) => ({ ...x, profile: { headline, summary } }));
    patchView(id, (x) => ({ ...x, error: null, saved: true }));
    emit({ type: "jobProfileSaved", headline, summary });
  }

  /* ----- the agency's typing test ----- */

  const real = () => Date.now();
  function typeTest(id: string, text: string, helped = false) {
    const c = view(id);
    if (!c) return;
    if (c.startedAt === null && text) emit({ type: "typingStarted" });
    patchView(id, (x) => ({ ...x, typed: text, startedAt: x.startedAt ?? (text ? real() : null), helped: x.helped || helped, error: null }));
  }
  /** A paste: refused, and noted. */
  function pasteTried(id: string) {
    patchView(id, (x) => ({ ...x, pasted: true, error: "Pasting is switched off in this test. Type the passage yourself: accuracy matters more than speed." }));
    emit({ type: "typingPasted" });
  }
  function finishTyping(id: string) {
    const c = view(id);
    if (!c) return;
    if (!c.typed.trim()) return patchView(id, (x) => ({ ...x, error: "Type the passage in the box first, then press Finish." }));
    const ms = c.startedAt === null ? 1000 : real() - c.startedAt;
    const { accuracy, wpm } = scoreTyping(c.typed, ms);
    setJobs((x) => ({ ...x, typing: { accuracy, wpm, pasted: c.pasted, helped: c.helped, at: b.now() } }));
    emit({ type: "typingFinished", accuracy, wpm, pasted: c.pasted, helped: c.helped, typed: c.typed });
  }
  /** Try again: a clean box and a clean result. */
  function retryTyping(id: string) {
    setJobs((x) => ({ ...x, typing: null }));
    patchView(id, (x) => ({ ...x, typed: "", startedAt: null, pasted: false, helped: false, error: null }));
  }

  /* ----- the agency's Excel test ----- */

  /** Start the Excel test: a fresh workbook in Downloads, open in Excel, and the countdown. */
  function startExcel() {
    const fs = get().fs;
    const folder = knownFolderId(fs, "Downloads") ?? knownFolderId(fs, "Documents");
    if (!folder) return;
    const wb = buildBook([
      {
        name: "Orders",
        rows: [["Order no", "Customer", "Region", "Amount"], ...EXCEL_ROWS.map((r) => [...r]), [], ["Total"]],
        widths: [80, 150, 80, 90, 24, 100, 70],
      },
    ]);
    const withLabel = buildBookCell(wb, "F2", "North orders");
    const r = applyFs(fs, { type: "writeFile", parent: folder, name: EXCEL_FILE, content: writeWorkbook(withLabel), replace: true, now: b.now() });
    if (!r.ok) return;
    set((s) => ({ ...s, fs: r.fs }));
    setJobs((x) => ({ ...x, excelStartedAt: b.now() }));
    emit({ type: "excelTestStarted", path: EXCEL_PATH });
    b.openItem?.(r.ids[0]);
  }

  return { view, setField, find, filter, open, apply, toggleReason, report, saveProfile, typeTest, pasteTried, finishTyping, retryTyping, startExcel, passage: PASSAGE };
}

/* A label typed into one cell of a built workbook (the test's "North orders"). */
function buildBookCell(wb: Workbook, addr: string, text: string): Workbook {
  const m = /^([A-Z])(\d+)$/.exec(addr)!;
  return wbReducer(wb, { type: "input", sheet: 0, at: { r: Number(m[2]) - 1, c: m[1].charCodeAt(0) - 65 }, text, today: 0 });
}
