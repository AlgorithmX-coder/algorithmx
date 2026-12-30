"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { libraryModuleLabel } from "./moduleLabel";
import ReportProblem from "@/app/components/reportProblem/ReportProblem";
import { libraryModule, moduleNotes } from "@/app/ai-fluent/library/catalogue";
import { earlierNoteTitles } from "@/app/ai-fluent/library/earlierCourse";
import { certificateReady, COMPLETES_LINE, endsCourse, libraryCompletion, resultStamp } from "./completion";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BrowserFrame, Coach, TOOLS, Workstation } from "@/app/corporate-v2/shell/Workstation";
import { ToolApp } from "@/app/corporate-v2/tools";
import type { CourseMapEntry } from "@/app/ai-cleared/engine/ClearedPlayer";
import { COURSES } from "@/app/ai-cleared/engine/courses";
import {
  fill,
  practisesOf,
  resolveTrack,
  TRACK_LABEL,
  type FirmView,
  type LearnScreen,
  type ModuleManifest,
  type Phase,
  type ProveItem,
  type Tool,
  type Track,
  type Verdict,
} from "@/app/ai-cleared/engine/types";
import { FLUENT_LABEL, type FluentVerdict } from "@/app/ai-fluent/engine/grading";
import { buildScreens, practiseSub, startOf, type V2Screen } from "./screens";
import { scoreProve, stableProve } from "./prove";
import { finalReview } from "./finalReview";
import ProveCard, { proveOptions, proveVerdict } from "./ProveCard";
import { bestOfFluent, bestOfVerdict, mergeScreenBodies, postSaved, PROGRESS_URL, screenBody, type AttemptBody, type ScreenBody } from "./progress";
import { drawProveRefs, proveToRestore, restoreProve, resumeIndex, resumeUnit, type CorpSnapshot, type ProveRef, type ResumeFrom } from "./resume";
import { createSaveQueue, type SaveQueue } from "@/app/lib/saveQueue";
import { pageToTop } from "./pageTop";
import { quickRefInProve } from "./quickRef";
import { useLearnerTool } from "./tool";
import { PHASE_ORDER, phaseMark } from "./phaseMark";
import { learnView, type LearnCoach, type LearnState } from "./learn/Learn";
import { practiceEntry } from "./practice/registry";
import { chipFor, modelNoteFor } from "./practice/disclosure";
import { moduleChip } from "./moduleChip";
import type { PracticeCoach, PracticeProps, PracticeResult } from "./practice/types";
import CircuitField from "@/app/ai-cleared/CircuitField";
import ClearedLockup from "@/app/ai-cleared/ClearedLockup";
import FluentSpark from "@/app/components/course-marks/FluentSpark";
import { GENERIC_AI_RULES_PANEL, type AiRulesPanel } from "@/app/lib/firmAiRules";
import AiRulesBlock from "./AiRulesBlock";
import Drawer, { DrawerButton } from "./drawer/Drawer";
import NotesPanel, { type PendingSummary } from "@/app/ai-fluent/notes/NotesPanel";
import SaveCardButton from "@/app/ai-fluent/notes/SaveCardButton";
import SummarisePill from "@/app/ai-fluent/notes/SummarisePill";
import { cardNoteSaved, hasAiSummary, hasNotes, NOTE_SAVED, NOTES_EMPTY_LEARN, savesEveryLearnScreen, SUMMARY_HINT } from "@/app/ai-fluent/notes/notes";
import { SUMMARY_SAVED, SUMMARY_WORKING, summariseHighlight, summaryOffered } from "@/app/ai-fluent/notes/summarise";
import { useNotes } from "@/app/ai-fluent/notes/useNotes";
import { learnScreenText, learnScreenTitle } from "@/app/ai-fluent/notes/cardText";
import KeyCardDrawer from "./keycard/KeyCardDrawer";
import { keyCardShown, type KeyCardSet } from "./keycard/keyCards";
import { screenLabelFor } from "./screenKind";
import { ScreenKindChip } from "./ScreenKindChip";
import "./player.css";

/* The v2 course player. Reads the same manifests as the live player
 * (app/ai-cleared/engine/ClearedPlayer.tsx, not edited) and runs a module
 * Learn -> Practise -> Prove -> result inside the approved Workstation:
 * the real software on the left, every word the course says in the coach
 * strip on the right. Same screens in the same order, same content, same
 * marking, same pass marks, same progress calls. See README.md. */

export type V2PlayerProps = {
  manifest: ModuleManifest;
  track: Track;
  firm: FirmView;
  /* The firm-level tool the live route works out (defaultToolFor). The
   * learner's own pick (cv2:tool) wins over it. */
  firmTool?: Tool;
  /* The tool saved on the learner's account (AI Fluent, asked on the first
   * visit). When set it wins over both, so an old pick left in this
   * browser can never override it. */
  accountTool?: Tool;
  /* What the rules panel shows: the firm admin's own AI rules, or the
   * generic rule (a firm without rules, an individual, a dev preview). */
  aiRules?: AiRulesPanel;
  learnerName: string;
  courseMap: CourseMapEntry[];
  /* AI Fluent library: every module the learner has passed, on their map or
   * not (a passed module they unticked still counts), so the result screen
   * judges whether the course is complete by the server's rule
   * (editionTwoComplete over every pass). Absent: the map's done modules. */
  passedModules?: readonly number[];
  /* Dev previews: open on the first screen of this phase. */
  initialPhase?: Phase;
  /* The live route's resume point for a module that is not complete: the
   * ModuleProgress phase and screen, and the player's own snapshot
   * (ResumePoint). See resume.ts. Wins over initialPhase. */
  resume?: ResumeFrom;
  /* False in a dev preview: nothing is saved, every reply is scripted. */
  live: boolean;
  /* Where Course and "Back to your course" go. Default: the course home. */
  exitHref?: string;
  /* Where the tool chip's "Change" goes: the tool picker. */
  pickerHref?: string;
  /* AI Fluent: this module's key card, then the earlier modules' cards
   * (keycard/keyCards.ts). Empty or absent = no Key card button. */
  keyCards?: KeyCardSet[];
  /* What the learner sees in place of the module number. Absent: edition 1
   * (modules 1 to 9) says "Module n"; a library module (101 and up) never
   * shows its number but its place in the learner's own course map
   * ("Module 3"), or only its title when the map does not hold it. The
   * library's course route can pass its own label here. */
  moduleLabel?: string | null;
};

export default function Player({ manifest, track, firm, firmTool, accountTool, aiRules = GENERIC_AI_RULES_PANEL, learnerName, courseMap, passedModules, initialPhase, resume, live, exitHref, pickerHref = "/dev/corporate-v2", keyCards = [], moduleLabel }: V2PlayerProps) {
  const router = useRouter();
  const { block, track: usedTrack } = useMemo(() => resolveTrack(manifest, track), [manifest, track]);
  const practises = useMemo(() => practisesOf(block), [block]);
  /* Learn, Check and Result say what this module's sending practice says. */
  const moduleWideChip = useMemo(() => moduleChip(practises), [practises]);
  const tool = useLearnerTool(firmTool, accountTool);
  const ctx = useMemo(() => ({ firm, tool, track }), [firm, tool, track]);
  const t = useCallback((s: string) => fill(s, ctx), [ctx]);
  const names = firm.classNames;
  const course = manifest.course ?? "ai-cleared";
  const courseDef = COURSES[course];
  const isFinal = !!manifest.final;
  /* The number the learner reads: the module's place in the running order,
   * which is not always its id (AI Cleared runs 1, 2, 3, 4, 6, 7, 5). Every
   * save still uses manifest.n. */
  const shownN = manifest.place ?? manifest.n;
  /* An optional add-on has no number: it is not part of the course's
   * running order and does not count towards the certificate. */
  const addon = !!manifest.addon;
  const unit = addon ? "Add-on" : `Module ${shownN}`;
  const doneWord = course === "ai-cleared" ? "cleared" : "done";
  const exit = exitHref ?? courseDef.home;
  /* The label before a screen's name. AI Cleared and edition 1 modules say
   * their place in the running order ("Module 6"), or "Add-on"; a library
   * module (101 and up) says its place in the learner's own map, or nothing. */
  const modLabel = moduleLabel !== undefined ? moduleLabel : manifest.n < 100 ? unit : libraryModuleLabel(manifest.n, courseMap);
  /* A library module (101 and up) written for one part of the UK, or teaching
   * a feature not on every plan, says so on its first Learn screen. */
  const libNote = course === "ai-fluent" && manifest.n > 100 ? moduleNotes(libraryModule(manifest.n)).join(" ") : "";
  const modPre = modLabel ? `${modLabel}, ` : "";

  /* Where the learner starts: the live route's resume point, or a dev
   * preview's phase. */
  const from: ResumeFrom | undefined = resume ?? (initialPhase && initialPhase !== "done" ? { phase: initialPhase } : undefined);

  /* the prove set: drawn once per attempt, held in state. A Prove attempt
   * saved part way (resume.ts) comes back as it was: the same items, the
   * same option order, the answers given so far. Otherwise the draw is
   * random, so it happens after mount: the server and the first client
   * render share the authored order (no hydration mismatch for a learner
   * who resumes on Prove), and the items stay hidden until drawn. */
  const [restored] = useState(() => restoreProve(manifest, block.prove, proveToRestore(from)));
  const [proveSet, setProveSet] = useState<ProveItem[]>(() => restored?.items ?? stableProve(manifest, block.prove));
  const [proveRefs, setProveRefs] = useState<ProveRef[] | null>(() => restored?.refs ?? null);
  const [proveAnswers, setProveAnswers] = useState<(string | null)[]>(() => restored?.answers ?? proveSet.map(() => null));
  const [drawn, setDrawn] = useState(!!restored);
  /* which module and track the set in state was drawn for: a restored set
   * counts, so it is kept; a strict-mode second effect run draws nothing */
  const drawnFor = useRef<{ manifest: ModuleManifest; prove: ProveItem[] } | null>(restored ? { manifest, prove: block.prove } : null);
  useEffect(() => {
    if (drawnFor.current?.manifest === manifest && drawnFor.current.prove === block.prove) return;
    drawnFor.current = { manifest, prove: block.prove };
    const fresh = drawProveRefs(manifest, block.prove);
    setProveSet(fresh.items);
    setProveRefs(fresh.refs);
    setProveAnswers(fresh.items.map(() => null));
    setDrawn(true);
  }, [manifest, block]);
  const { correct, passed } = scoreProve(proveSet, proveAnswers, manifest.passMark);

  const screens = useMemo<V2Screen[]>(() => buildScreens(manifest, practises, proveSet.length, firm), [manifest, practises, proveSet.length, firm]);
  const [cur, setCur] = useState(() => resumeIndex(buildScreens(manifest, practises, proveSet.length, firm), from, restored?.answers ?? null, manifest.placesVersion));
  const screen = screens[Math.min(cur, screens.length - 1)];

  const [learnState, setLearnState] = useState<Record<number, LearnState>>({});
  /* What a practice that keeps its work (registry `keeps`) last handed
   * back, by its index, for the life of the page (UAT 12-24: Back to Learn
   * wiped Module 6's payment decisions). Nothing else reads it. */
  const [kept] = useState(() => new Map<number, unknown>());
  const [practiceCoach, setPracticeCoach] = useState<PracticeCoach | null>(null);
  const [learnCoach, setLearnCoach] = useState<LearnCoach | null>(null);
  const [bestVerdict, setBestVerdict] = useState<Verdict | undefined>(undefined);
  const [bestFluent, setBestFluent] = useState<FluentVerdict | undefined>(undefined);
  /* "Summarise to notes" (Cyber Awareness, UAT 12-25; notes.ts
   * hasAiSummary): lesson text highlighted on a Learn screen becomes a
   * short note. It fills in live in the Notes drawer, then is saved like
   * any other note on this module. Only the highlighted Learn text is
   * sent; a dev preview sends nothing. */
  const aiSummary = hasAiSummary(course);
  const learnRoot = useRef<HTMLDivElement>(null);
  const [summary, setSummary] = useState<{ title: string; body: string; module: number; state: "writing" | "unsaved" } | null>(null);
  /* the calm word under the drawer's hint: the highlight was kept, or the preview */
  const [summaryNotice, setSummaryNotice] = useState("");
  /* what the polite status says: working, saved, or the notice */
  const [summaryStatus, setSummaryStatus] = useState("");
  /* opened by the pill: focus goes to the drawer's close button, not the write box */
  const [notesFocus, setNotesFocus] = useState<"field" | "close">("field");
  /* AI Fluent's Notes (UAT 12-14): a drawer beside the screen, on Learn,
   * Practise and the result, never on Prove (saved key cards are not read
   * during the assessment). Not modal; the screen underneath is never
   * unmounted. */
  const notes = useNotes(live, undefined, hasNotes(course) ? course : "ai-fluent");
  const [notesOpen, setNotesOpen] = useState(false);
  const notesBtn = useRef<HTMLButtonElement>(null);
  const closeNotes = useCallback(() => {
    setNotesOpen(false);
    setSummaryNotice("");
  }, []);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = useCallback((s: string) => {
    setToast(s);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2800);
  }, []);
  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);
  /* Key cards saved in this visit, and the ones on their way: before the
   * list has loaded these say "Saved"; once it has, the list decides (a
   * deleted note can be saved again). */
  const [savedHere, setSavedHere] = useState<ReadonlySet<string>>(() => new Set());
  const [saving, setSaving] = useState<ReadonlySet<string>>(() => new Set());
  /* The Key card drawer opens over the screen without moving it: the
   * practice underneath keeps its typed text and its sends. */
  const [cardOpen, setCardOpen] = useState(false);
  const cardBtn = useRef<HTMLButtonElement>(null);
  const closeCard = useCallback(() => setCardOpen(false), []);
  const { create: createNote } = notes;
  const saveSummary = useCallback(
    async (s: { title: string; body: string; module: number }, notice: string | null) => {
      const { note } = await createNote({ title: s.title, body: s.body, module: s.module, source: "summary" });
      if (note) {
        setSummary(null);
        setSummaryStatus(notice ?? SUMMARY_SAVED);
        showToast(NOTE_SAVED);
      } else {
        /* never lose it: the note stays in the drawer with Save this note */
        setSummary({ ...s, state: "unsaved" });
        setSummaryStatus("");
      }
    },
    [createNote, showToast],
  );
  const summarise = useCallback(
    async (text: string, title: string) => {
      if (summary?.state === "writing") return;
      const mod = manifest.n;
      setCardOpen(false);
      setNotesFocus("close");
      setNotesOpen(true);
      setSummaryNotice("");
      setSummaryStatus(SUMMARY_WORKING);
      setSummary({ title, body: "", module: mod, state: "writing" });
      const { body, notice } = await summariseHighlight({
        title,
        text,
        live,
        onText: (soFar) => setSummary((s) => (s && s.state === "writing" ? { ...s, body: soFar } : s)),
      });
      setSummaryNotice(notice ?? "");
      setSummary({ title, body, module: mod, state: "writing" });
      await saveSummary({ title, body, module: mod }, notice);
    },
    [summary, manifest.n, live, saveSummary],
  );
  /* the list is read once, so a card saved on an earlier visit shows Saved */
  const { load: loadNotes } = notes;
  const wantsList = live && ((course === "ai-fluent" && keyCards.length > 0) || savesEveryLearnScreen(course));
  useEffect(() => {
    if (wantsList) loadNotes();
  }, [wantsList, loadNotes]);

  /* ---- persistence: the live player's calls, scores and places only ----
   * Every save goes through a queue that retries, keeps the newest place
   * waiting when the network is down, and sends it again on the next move,
   * when the browser is back online and as the page closes. */
  const [saveFailing, setSaveFailing] = useState({ screen: false, snap: false, attempt: false });
  const [queues] = useState<{ screen: SaveQueue<ScreenBody>; snap: SaveQueue<{ state: CorpSnapshot; label: string; at: number }>; attempt: SaveQueue<AttemptBody[]> } | null>(() => {
    if (!live) return null;
    const mark = (k: "screen" | "snap" | "attempt") => (s: "ok" | "failing") => setSaveFailing((f) => (f[k] === (s === "failing") ? f : { ...f, [k]: s === "failing" }));
    const confirmed = new WeakSet<AttemptBody>();
    return {
      screen: createSaveQueue<ScreenBody>({ send: (b) => postSaved(PROGRESS_URL, b), merge: mergeScreenBodies, onStatus: mark("screen") }),
      snap: createSaveQueue({ send: (b) => postSaved("/api/resume-point", { course, unit: resumeUnit(manifest.n), ...b }), onStatus: mark("snap") }),
      /* attempts are records, not places: every one is sent, once */
      attempt: createSaveQueue<AttemptBody[]>({
        send: async (list) => {
          for (const b of list) {
            if (confirmed.has(b)) continue;
            if (!(await postSaved(PROGRESS_URL, b))) return false;
            confirmed.add(b);
          }
          return true;
        },
        merge: (a, b) => [...a.filter((x) => !confirmed.has(x)), ...b],
        onStatus: mark("attempt"),
      }),
    };
  });
  useEffect(() => {
    const q = queues;
    if (!q) return;
    const flush = () => {
      q.screen.flush();
      q.snap.flush();
      q.attempt.flush();
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("online", flush);
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("online", flush);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [queues]);
  const snapAt = useRef(0);

  useEffect(() => {
    queues?.screen.push(
      screenBody({
        course,
        module: manifest.n,
        phase: screen.phase,
        legacyScreen: screen.legacy,
        bestVerdict,
        bestFluent,
        result: screen.kind === "result" ? { proveScore: correct, proveTotal: proveSet.length, completed: passed } : undefined,
      }),
    );
    /* a new screen starts the coach and the page at the top */
    document.querySelector(".cv2-coach-scroll")?.scrollTo({ top: 0 });
    document.querySelector(".cvp-page")?.scrollTo({ top: 0 });
    pageToTop(course);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur]);

  /* The exact place and the Prove attempt, on every move and every answer.
   * Not until Prove is drawn, so a snapshot never carries a stand-in set. */
  useEffect(() => {
    const q = queues;
    if (!q || !drawn) return;
    const s = screens[Math.min(cur, screens.length - 1)];
    const state: CorpSnapshot = { v: 1, at: cur, phase: s.phase, legacy: s.legacy, ...(proveRefs ? { prove: { refs: proveRefs, answers: proveAnswers } } : {}), ...(manifest.placesVersion !== undefined ? { pv: manifest.placesVersion } : {}) };
    const label = s.kind === "prove" ? `${modLabel ?? manifest.title}, ${isFinal ? "Final assessment" : "Prove"} ${s.i + 1} of ${proveSet.length}` : s.kind === "result" ? `${modLabel ?? manifest.title}, result` : `${modLabel ?? manifest.title}, ${s.phase === "learn" ? "Learn" : "Practise"}`;
    snapAt.current = Math.max(Date.now(), snapAt.current + 1);
    q.snap.push({ state, label, at: snapAt.current });
  }, [queues, cur, drawn, proveRefs, proveAnswers, screens, modLabel, manifest.title, manifest.placesVersion, isFinal, proveSet.length]);

  const go = useCallback(
    (i: number) => {
      setPracticeCoach(null);
      setLearnCoach(null);
      setCur(Math.max(0, Math.min(screens.length - 1, i)));
    },
    [screens.length],
  );
  const next = useCallback(() => go(cur + 1), [go, cur]);
  const back = useCallback(() => go(cur - 1), [go, cur]);

  const retryProve = () => {
    /* never a replay of the attempt just failed (resume.ts drawProveRefs) */
    const fresh = drawProveRefs(manifest, block.prove, proveRefs);
    setProveSet(fresh.items);
    setProveRefs(fresh.refs);
    setProveAnswers(fresh.items.map(() => null));
    go(startOf(screens, "prove"));
  };

  /* ---- what a practice gets ---- */
  const onComplete = useCallback(
    (r: PracticeResult) => {
      if (r.bestVerdict) setBestVerdict((v) => bestOfVerdict(v, r.bestVerdict));
      /* A Fluent grade belongs to AI Fluent: AI Cleared Module 7 reuses the
       * spot practice, and its check is not a graded send. */
      if (r.bestFluent && course === "ai-fluent") setBestFluent((v) => bestOfFluent(v, r.bestFluent));
      go(cur + 1);
    },
    [go, cur, course],
  );
  const recordAttempt = useCallback<PracticeProps["recordAttempt"]>((b) => queues?.attempt.push([{ type: "attempt", course, module: manifest.n, ...b }]), [queues, course, manifest.n]);

  /* A calm word when a save has not landed after its retries. It goes as
   * soon as the next send gets through. */
  const notSaved = saveFailing.screen || saveFailing.snap || saveFailing.attempt;
  const saveNote = notSaved ? (
    <div className="cvp-savenote" role="status" aria-live="polite">
      Not saved yet, we&apos;ll keep trying
    </div>
  ) : null;

  /* ---- the coach's fixed parts ---- */
  /* the ticks: a result that did not pass leaves Prove in hand (phaseMark.ts) */
  const phaseIdx = phaseMark(screen.phase, passed);
  const learnScreens = screens.filter((s) => s.phase === "learn");
  const learnAt = screens.indexOf(screen) + 1;
  const phases = [
    { key: "learn", label: "Learn", sub: "the idea" },
    { key: "practise", label: "Practise", sub: manifest.practiseLine ?? practises.map(practiseSub).join(", then ") },
    { key: "prove", label: isFinal ? "Final assessment" : "Prove", sub: `${proveSet.length} items, pass at ${manifest.passMark}` },
    /* An add-on has no practice: the rule and the traps, then the questions. */
  ].filter((p) => p.key !== "practise" || practises.length > 0);
  const phaseList = (
    <div className="cvp-phases">
      <span className="cv2-label">{addon ? "This add-on" : "This module"}</span>
      <ul className="cv2-list">
        {phases.map((p) => {
          const i = PHASE_ORDER.indexOf(p.key as Phase);
          return (
            <li key={p.key} className={i < phaseIdx ? "done" : i === phaseIdx ? "now" : ""}>
              <span>
                {p.label}
                <small>{p.sub}</small>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
  /* The rules panel: the module's own dock sections (Cyber Awareness), then
   * the AI rules every module carries: the firm admin's own when set,
   * otherwise the generic rule (owner, 2026-12-10). */
  const rules = (
    <>
      {manifest.dock?.map((sec) => (
        <p key={sec.label}>
          <b>{t(sec.label)}</b>
          {sec.lines.map((line, i) => (
            <span key={i} className="cvp-rule-line">{t(line)}</span>
          ))}
        </p>
      ))}
      <AiRulesBlock panel={aiRules} names={names} extra={manifest.quickRef ? t(manifest.quickRef) : undefined} selfEmployed={manifest.selfEmployed} />
    </>
  );
  /* Prove items: no quick reference on Cyber Awareness or AI Cleared (quickRef.ts) */
  const proveRules = quickRefInProve(course) ? rules : undefined;

  /* Notes: AI Fluent, and Cyber Awareness (UAT 12-22; notes.ts hasNotes) */
  const fluentNotes = hasNotes(course);
  /* on the AI Fluent library, notes kept from the nine modules say they are
     from the earlier course (earlierCourse.ts) */
  const earlierNotes = course === "ai-fluent" && manifest.n >= 100;
  const moduleTitles = useMemo(() => ({ ...(earlierNotes ? earlierNoteTitles() : {}), ...Object.fromEntries(courseMap.map((m) => [m.n, m.title])) }), [courseMap, earlierNotes]);
  /* the Key card: on Learn and Practise only, never on Prove */
  const cardShown = keyCards.length > 0 && keyCardShown(screen.phase);
  /* Notes: everywhere but Prove */
  const notesShown = fluentNotes && screen.phase !== "prove";
  /* Summarise to notes: Learn screens only (summarise.ts summaryOffered) */
  const summaryOn = summaryOffered(course, screen.kind);
  const summaryTitle = summaryOn && screen.kind === "learn" ? learnScreenTitle(manifest.learn[screen.i], manifest.title) : "";
  const pendingSummary: PendingSummary | null = summary
    ? { title: summary.title, body: summary.body, state: summary.state, onRetry: () => void saveSummary({ title: summary.title, body: summary.body, module: summary.module }, null) }
    : null;

  /* "Save to my notes" on a key card (UAT 12-14 point 21): the card's words
   * as the Learn screen shows them (the same t), titled as the card is.
   * A card already saved says Saved and is not saved twice. */
  const saveCardButton = (L: LearnScreen, n: number, moduleTitle: string) => {
    if (!fluentNotes) return null;
    const title = learnScreenTitle(L, moduleTitle);
    const key = `${n}:${title}`;
    const saved = notes.notes ? cardNoteSaved(notes.notes, n, title) : savedHere.has(key);
    return (
      <SaveCardButton
        saved={saved}
        busy={saving.has(key)}
        onSave={async () => {
          setSaving((s) => new Set(s).add(key));
          const { note, error } = await notes.create({ title, body: learnScreenText(L, t, firm), module: n, source: "card" });
          setSaving((s) => {
            const next = new Set(s);
            next.delete(key);
            return next;
          });
          if (note) setSavedHere((s) => new Set(s).add(key));
          showToast(note ? NOTE_SAVED : (error ?? ""));
        }}
      />
    );
  };

  /* The top bar's Key card and Notes buttons, and their drawers (with the
   * save toast). Built once here: the main shell below gets them, and so
   * does a practice that draws its own shell (Module 2's inbox, UAT 12-24:
   * its top bar had no Notes). */
  const actions =
    cardShown || notesShown ? (
      <>
        {cardShown && (
          <DrawerButton
            label="Key card"
            open={cardOpen}
            onClick={() => {
              setNotesOpen(false);
              setCardOpen(true);
            }}
            btnRef={cardBtn}
            icon={
              <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                <rect x="2" y="3" width="12" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="M5 6.5h6M5 9.5h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            }
          />
        )}
        {notesShown && (
          <DrawerButton
            label="Notes"
            open={notesOpen}
            onClick={() => {
              setCardOpen(false);
              setNotesFocus("field");
              if (notesOpen) setSummaryNotice("");
              setNotesOpen((o) => !o);
            }}
            btnRef={notesBtn}
            icon={
              <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
                <path d="M3.5 2.5h6l3 3v8h-9z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                <path d="M5.5 8h5M5.5 10.5h3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            }
          />
        )}
      </>
    ) : undefined;
  const overlay =
    fluentNotes || cardShown ? (
      <>
        {cardShown && cardOpen && (
          <KeyCardDrawer sets={keyCards} t={t} firm={firm} onClose={closeCard} returnFocus={cardBtn} saveButton={fluentNotes ? (L, set) => saveCardButton(L, set.n, set.title) : undefined} />
        )}
        {notesShown && notesOpen && (
          <Drawer name="notes" label="Notes" eyebrow={courseDef.brand} modal={false} onClose={closeNotes} returnFocus={notesBtn} initialFocus={aiSummary ? notesFocus : undefined}>
            {aiSummary ? (
              <NotesPanel
                store={notes}
                module={manifest.n}
                moduleTitles={moduleTitles}
                onSaved={() => showToast(NOTE_SAVED)}
                empty={savesEveryLearnScreen(course) ? NOTES_EMPTY_LEARN : undefined}
                hint={summaryOn ? SUMMARY_HINT : undefined}
                pending={pendingSummary}
                notice={summaryNotice || undefined}
              />
            ) : (
              <NotesPanel store={notes} module={manifest.n} moduleTitles={moduleTitles} onSaved={() => showToast(NOTE_SAVED)} empty={savesEveryLearnScreen(course) ? NOTES_EMPTY_LEARN : undefined} />
            )}
          </Drawer>
        )}
        {summaryOn && <SummarisePill root={learnRoot} hidden={summary?.state === "writing"} onSummarise={(text) => void summarise(text, summaryTitle)} />}
        {aiSummary && (
          <div className="fn-sr" role="status" aria-live="polite">
            {summaryStatus}
          </div>
        )}
        {fluentNotes && (
          <div className="fn-toast" role="status" aria-live="polite">
            {toast}
          </div>
        )}
      </>
    ) : undefined;

  /* The top bar chip. Off the practice steps: the module's (moduleChip.ts),
   * so a module that sends to a model never says "nothing is sent" there.
   * Each practice step sets its own. */
  let chip: string | undefined = moduleWideChip;

  /* ---- the screen and the coach ---- */
  let left: ReactNode = null;
  let coach: ReactNode = null;
  let where = modLabel ?? manifest.title;
  /* Theory or Interactive beside the coach's eyebrow, on a course that opts in
     (AI Fluent); undefined everywhere else, so those coaches draw as before. */
  const kind = screenLabelFor(courseDef, screen);
  const kindLabel = kind ? <ScreenKindChip kind={kind} /> : undefined;

  if (screen.kind === "learn") {
    const L = manifest.learn[screen.i];
    const st = learnState[screen.i] ?? {};
    const setSt = (patch: LearnState) => setLearnState((all) => ({ ...all, [screen.i]: { ...(all[screen.i] ?? {}), ...patch } }));
    const v = learnView({ L, part: screen.part, parts: screen.parts, firm, names, t, st, setSt, next, learnerName, tool, coach: learnCoach, setCoach: setLearnCoach, sim: manifest.sim });
    /* AI Fluent: a key-card Learn screen can be kept as a note */
    /* Cyber Awareness: any Learn screen but the intro (no key cards there) */
    const saveCard = (keyCards.length > 0 && manifest.keyCards?.includes(screen.i)) || (savesEveryLearnScreen(course) && L.kind !== "intro") ? saveCardButton(L, manifest.n, manifest.title) : null;
    where = `${modPre}Learn ${learnAt} of ${learnScreens.length}`;
    left = v.page;
    coach = (
      <Coach
        eyebrow={`${modPre}Learn`}
        label={kindLabel}
        title={v.coachTitle ?? manifest.title}
        verdict={v.verdict}
        rules={rules}
        hint={v.hint ?? `${learnAt} of ${learnScreens.length}`}
        back={cur > 0 ? back : undefined}
        next={{ label: v.next.label, onClick: v.next.onClick ?? next, disabled: v.next.disabled }}
      >
        {v.coachBody ?? (
          <>
            {L.kind === "intro" && <p className="cv2-p">{t(manifest.promise)}</p>}
            {L.kind === "intro" && libNote && <p className="cvp-coach-quiet">{libNote}</p>}
            {v.coachNote && <p className="cvp-coach-point">{v.coachNote}</p>}
            {v.coachNote && v.coachNoteSources && (
              <div className="cvp-srcs">
                <span className="cvp-srcs-h">Sources</span>
                {v.coachNoteSources.map((s) => (
                  <a key={s.href} className="cvp-link" href={s.href} target="_blank" rel="noopener noreferrer">
                    {s.label} <span aria-hidden>↗</span>
                  </a>
                ))}
              </div>
            )}
            {phaseList}
          </>
        )}
        {saveCard}
      </Coach>
    );
  } else if (screen.kind === "practise") {
    const pr = practises[screen.p];
    const entry = practiceEntry(pr);
    const Comp = entry.component;
    const props: PracticeProps = {
      practise: pr,
      index: screen.p,
      manifest,
      track: usedTrack,
      firm,
      /* a library module is set in its own fictional workplace (manifest.sim) */
      firmName: manifest.sim?.company ?? firm.name,
      learnerName,
      tool,
      fill: t,
      live,
      setCoach: setPracticeCoach,
      recordAttempt,
      onComplete,
      onBack: back,
      exitHref: exit,
    };
    if (entry.keeps) {
      const p = screen.p;
      props.kept = kept.get(p);
      props.keep = (s) => {
        kept.set(p, s);
      };
    }
    if (entry.ownsShell?.(pr))
      return (
        <>
          <Comp key={cur} {...props} actions={actions} overlay={overlay} />
          {saveNote}
        </>
      );
    where = `${modPre}Practise`;
    left = <Comp key={cur} {...props} />;
    chip = chipFor(pr);
    /* Only live sends reach a model; a dev preview sends nothing. */
    const modelNote = live ? modelNoteFor(pr) : null;
    const c = practiceCoach;
    coach = (
      <Coach
        eyebrow={c?.eyebrow ?? `Practise: ${practiseSub(pr)}`}
        label={kindLabel}
        title={c?.title ?? manifest.title}
        task={c?.task}
        guide={c?.guide}
        verdict={c?.verdict}
        rules={rules}
        hint={c?.hint}
        back={c?.back ?? back}
        next={c?.next}
      >
        {modelNote && <p className="cv2-modelnote">{modelNote}</p>}
        {c?.children}
      </Coach>
    );
  } else if (screen.kind === "prove" && (!drawn || !proveSet[screen.i])) {
    /* the draw lands straight after mount */
    where = `${modPre}${isFinal ? "Final assessment" : "Prove"}`;
    left = <article className="cvp-page" aria-busy="true" />;
    coach = <Coach eyebrow={isFinal ? "Final assessment" : "Prove"} label={kindLabel} title={manifest.title} rules={proveRules} />;
  } else if (screen.kind === "prove") {
    const q = proveSet[screen.i];
    const picked = proveAnswers[screen.i];
    const last = screen.i === proveSet.length - 1;
    const setAns = (v: string) => setProveAnswers((a) => a.map((x, k) => (k === screen.i ? v : x)));
    const sim = q.kind === "choose" ? q.sim : undefined;
    const verdict = proveVerdict(q, picked, names);
    const groupLabel = `Item ${screen.i + 1}`;
    /* AI Cleared (UAT 12-24): the reason sits in the coach with the verdict,
     * not under the answers in the main card. */
    const whyInCoach = course === "ai-cleared";
    /* The coach carries where you are (its title says the item number); the
     * question page shows only the question. */
    const eyebrow = `${isFinal ? "Final assessment" : "Prove"}, pass at ${manifest.passMark}`;
    where = `${modPre}${isFinal ? "Final assessment" : "Prove"} ${screen.i + 1} of ${proveSet.length}`;
    if (sim) {
      const tl = TOOLS[sim.tool];
      /* On a phone the coach, with the question, sits under the window, so
       * the question is shown above the window as well (AI Cleared and AI
       * Fluent, player.css).
       * That copy is hidden from screen readers: the coach reads it out once. */
      left = (
        <div className="cvp-sim">
          <div className="cvp-sim-ask" aria-hidden="true">
            {q.kind === "choose" && q.scenario && <p className="cvp-sim-scenario">{t(q.scenario)}</p>}
            <p className="cvp-sim-stem">{t(q.stem)}</p>
          </div>
          <BrowserFrame tabs={[{ id: "tool", title: tl.tabTitle, icon: tl.logo, url: tl.url }]} active="tool" initials={learnerName.slice(0, 1).toUpperCase()}>
            <ToolApp tool={sim.tool} tier={sim.tier} firmName={firm.name} learnerName={learnerName} messages={[]} draft="" onDraftChange={() => {}} onSend={() => {}} canSend={false} />
          </BrowserFrame>
        </div>
      );
    } else {
      /* Layout B (UAT 12-14): the answers sit under the question in the
       * main card, the reason beneath them. */
      left = <ProveCard q={q} picked={picked} onPick={setAns} names={names} t={t} label={groupLabel} whyInCoach={whyInCoach} />;
    }
    coach = (
      <Coach
        eyebrow={eyebrow}
        label={kindLabel}
        title={`Item ${screen.i + 1} of ${proveSet.length}`}
        verdict={
          verdict
            ? sim || whyInCoach
              ? { ...verdict, body: <p className="cvp-fb-p">{t(q.why)}</p> }
              : /* the reason is read out from the main card; here the verdict only */
                { ...verdict, quiet: true }
            : null
        }
        rules={proveRules}
        hint="One pick. You will see the answer straight away."
        next={{ label: last ? "See my result" : "Next item", onClick: next, disabled: picked === null }}
      >
        <div className="cvp-dots" aria-hidden="true">
          {proveSet.map((_, k) => (
            <i key={k} data-on={k <= screen.i ? "true" : undefined} />
          ))}
        </div>
        {sim && q.kind === "choose" && q.scenario && <p className="cvp-coach-stem cvp-scenario">{t(q.scenario)}</p>}
        {sim && <p className="cvp-coach-stem">{t(q.stem)}</p>}
        {sim && (
          /* a simulated screen fills the main card, so its answers stay here */
          <div className="cvp-opts" data-variant="text" role="group" aria-label={groupLabel}>
            {proveOptions(q, picked, names, t).map((o) => (
              <button key={o.value} type="button" className="cvp-opt" data-state={o.state} disabled={picked !== null} onClick={() => setAns(o.value)}>
                {o.label}
              </button>
            ))}
          </div>
        )}
      </Coach>
    );
  } else {
    /* the result, worded exactly as ClearedPlayer.tsx lines 2944-3010 */
    const sandbox = practises[0]?.kind === "sandbox";
    const fluent = course === "ai-fluent";
    const clean = bestVerdict === "ok";
    const doneCount = courseMap.filter((m) => m.done || (m.n === manifest.n && passed)).length;
    const total = courseMap.length;
    /* AI Fluent's library (edition 2, modules 101 and up) is complete by its
     * own rule: the core, the finish and four chosen. A ticked module left
     * open does not hold it back. Every other course: every module done. */
    const library = course === "ai-fluent" && manifest.n >= 100;
    const libraryDone = libraryCompletion(passedModules ?? courseMap.filter((m) => m.done).map((m) => m.n), manifest.n, passed);
    const courseDone = library ? libraryDone.courseDone : passed && courseMap.filter((m) => m.available).every((m) => m.done || m.n === manifest.n);
    /* this pass is what completed the library course (not a replay after it) */
    const completedNow = library && libraryDone.completedNow;
    const nextOpen = !courseMap.some((m) => !m.available) || courseMap.some((m) => m.available && !m.done && m.n !== manifest.n);
    const left2 = courseMap.filter((m) => m.available && !m.done && m.n !== manifest.n);
    /* Last in the running order, not the highest id. */
    const lastInCourse = courseMap.length > 0 && courseMap[courseMap.length - 1].n === manifest.n;
    const outro = passed ? manifest.outro : undefined;
    /* The live player stamps "Course complete" on the final module even when
     * other modules are still open; here it says so only when it is true. In
     * the library it is the pass that completes the course, whichever module
     * that is; a replay after it says the module is done. The course's
     * last module counts as its final even without a final assessment
     * (Cyber Awareness Module 8). */
    const stamp = resultStamp({ passed, library, completedNow, isFinal: endsCourse({ isFinal, n: manifest.n, finalModule: courseDef.finalModule }), courseDone, addon, doneWord });
    const lead = passed
      ? addon
        ? `You answered ${correct} of ${proveSet.length} correctly. Add-ons are optional, and they do not count towards your certificate.`
        : isFinal
        ? courseDone
          ? library
            ? completedNow
              ? `You passed the final assessment with ${correct} of ${proveSet.length}. ${COMPLETES_LINE} Any module you have not done stays open to you.`
              : `You passed the final assessment with ${correct} of ${proveSet.length}. This module is on your record.`
            : `You passed the final assessment with ${correct} of ${proveSet.length}. Every module is done and the course is complete. It is on your record.`
          : library
            ? `You passed the final assessment with ${correct} of ${proveSet.length}. Pass the rest of the core and four of your own modules, and the course is complete.`
            : `You passed the final assessment with ${correct} of ${proveSet.length}. Finish the remaining modules and the course is complete.`
        : fluent
          ? `You answered ${correct} of ${proveSet.length} correctly${bestFluent ? `, and your best practice send scored ${FLUENT_LABEL[bestFluent]}` : ""}. ${completedNow ? COMPLETES_LINE : "This module is on your record."}`
          : sandbox
            ? clean
              ? `You classified ${correct} snippets correctly and sent a cleared prompt in the sandbox. This module's score is on your record.`
              : `You classified ${correct} snippets correctly. Your sandbox send was not fully cleared; a cleared send would lift this to full marks.`
            : courseDone
              ? `You answered ${correct} of ${proveSet.length} correctly. Every module is done, so ${courseDef.name} is complete. It is on your record.`
              : `You answered ${correct} of ${proveSet.length} correctly. This module's score is on your record.`
      : `Pass mark is ${manifest.passMark} of ${proveSet.length}. ${isFinal ? "A retake draws a different set of questions." : "Go back over the Learn screens and try again."} Nothing is recorded until you pass.`;
    const hint = passed
      ? addon
        ? "Any other add-on that fits your work is on your course page."
        : isFinal
        ? "Thank you. The habits are the point, and they are yours to keep."
        : courseDone
          ? library
            ? "Any module you have not done stays open to you."
            : "That is every module. Thank you: the habits are yours to keep."
          : left2.length && lastInCourse
            ? "The modules you have left are waiting on the course page."
            : nextOpen
              ? "The next module is waiting on the course page."
              : "The next module opens on your course page when it is released."
      : undefined;
    /* Course complete (AI Cleared, AI Fluent, Cyber Awareness): the
     * certificate is ready, on the course's existing certificate screen
     * (the same link as the course page). */
    const certReady = certificateReady({ passed, courseDone, addon, course, certificate: courseDef.certificate });
    /* AI Cleared final assessment, not passed: the questions that were wrong,
     * the right answer to each and the module each one came from. */
    const review = !passed && isFinal && course === "ai-cleared" ? finalReview(proveSet, proveAnswers, manifest.n, names, t) : null;
    where = `${modPre}Result`;
    left = (
      <article className="cvp-page" data-result={passed ? "pass" : "fail"}>
        <div className="cvp-page-in">
          <span className="cvp-stamp" data-pass={passed ? "true" : "false"}>{stamp}</span>
          <div className="cvp-eyebrow">{modLabel ? `${modLabel}: ` : ""}{manifest.title}</div>
          <h1 className="cvp-h1">{passed ? (course === "ai-cleared" && !isFinal && !addon ? "Cleared, " : "Done, ") : "Not yet, "}{correct} of {proveSet.length}</h1>
          <p className="cvp-lead">{lead}</p>
          {certReady && (
            <Link href={`${courseDef.base}/certificate`} className="cvp-cert" data-cert="">
              <span className="cvp-cert-stamp">Certificate</span>
              <span className="cvp-cert-text">Your {courseDef.name} certificate is ready, with your name, the day you finished and its own serial number.</span>
              <span className="cvp-cert-go">Download your certificate</span>
            </Link>
          )}
          {review && review.missed.length > 0 && (
            <section className="cvp-review" aria-label="What to go back over">
              <h2 className="cvp-review-h">What to go back over</h2>
              <p className="cvp-review-lead">{review.modules.length === 1 ? "Go back over this module, then retake:" : "Go back over these modules, then retake:"}</p>
              <ul className="cvp-review-mods">
                {review.modules.map((m) => (
                  <li key={m.n}>
                    <Link href={`${courseDef.base}/m/${m.n}`}>Module {m.place}: {m.title}</Link>
                  </li>
                ))}
              </ul>
              <div className="cvp-label">{review.missed.length === 1 ? "The question you got wrong" : `The ${review.missed.length} questions you got wrong`}</div>
              <ol className="cvp-review-list">
                {review.missed.map((m, i) => (
                  <li key={i}>
                    <span className="cvp-n">{i + 1}</span>
                    <span>
                      {m.scenario && <small className="cvp-review-scn">{m.scenario}</small>}
                      <b>{m.stem}</b>
                      <small className="cvp-review-ans">The answer: {m.answer}</small>
                      <small className="cvp-review-from">From Module {m.back.place}: {m.back.title}</small>
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {outro && (
            <section className="cvp-outro" aria-label={t(courseDone ? outro.done : outro.pending)}>
              <h2 className="cvp-outro-h">{t(courseDone ? outro.done : outro.pending)}</h2>
              <p className="cvp-outro-lead">{t(outro.lead)}</p>
              <ol className="cvp-outro-list">
                {outro.habits.map((h) => (
                  <li key={h.n}>
                    <span className="cvp-n">{h.n}</span>
                    <span><b>{t(h.title)}</b><small>{t(h.habit)}</small></span>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {!addon && (
            <>
              <div className="cvp-label cvp-meter-label">{`Progress through ${courseDef.name}`}</div>
              <div className="cvp-meter"><i style={{ width: `${total ? (doneCount / total) * 100 : 0}%` }} /></div>
              <div className="cvp-meter-sub">{doneCount} of {total} modules{course === "cyber-awareness" || library ? "" : `, ${TRACK_LABEL[track]} track`}</div>
            </>
          )}
        </div>
      </article>
    );
    coach = (
      <Coach
        eyebrow={`${modPre}Result`}
        title={stamp}
        rules={rules}
        hint={hint}
        next={passed ? { label: "Back to your course", onClick: () => router.push(exit) } : { label: isFinal ? "Retake with new questions" : "Try again", onClick: retryProve }}
      >
        {!passed && (
          <button type="button" className="cv2-btn cvp-again" onClick={() => go(0)}>
            Read the Learn screens again
          </button>
        )}
        {phaseList}
      </Coach>
    );
  }

  return (
    <>
    <Workstation
      course={courseDef.brand}
      look={course === "ai-cleared" ? "cleared" : course === "ai-fluent" ? "fluent" : undefined}
      mark={
        course === "ai-cleared" ? (
          <ClearedLockup size={26} />
        ) : course === "ai-fluent" ? (
          <span className="cvp-lockup">
            <FluentSpark size={26} />
            <span className="cvp-lockup-word">{courseDef.brand}</span>
          </span>
        ) : undefined
      }
      backdrop={course === "ai-cleared" ? <CircuitField /> : undefined}
      where={where}
      chip={chip}
      steps={3}
      at={phaseIdx}
      tool={course === "cyber-awareness" ? undefined : tool}
      onChangeTool={() => router.push(`${pickerHref}?back=${encodeURIComponent(window.location.pathname + window.location.search)}`)}
      exitHref={exit}
      coach={coach}
      resizable
      actions={
        <>
          {actions}
          <ReportProblem course={course} look="workplace" buttonClass="cv2-topbtn" place={() => `${manifest.title}: ${where} (screen ${cur + 1} of ${screens.length})`} />
        </>
      }
      overlay={overlay}
    >
      <div className="cvp-screen" key={cur} ref={aiSummary ? learnRoot : undefined}>
        {left}
      </div>
    </Workstation>
    {saveNote}
    </>
  );
}
