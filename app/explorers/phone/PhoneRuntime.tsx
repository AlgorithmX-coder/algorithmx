"use client";

/**
 * THE PHONE — Block 2's runtime. Not the Signal Room. A full-screen fake phone
 * where cons play out in the child's DMs and WREN coaches from inside the thread.
 *
 * SAME STRUCTURE as Block 1 (owner): 7 skills, each LEARN -> PRACTICE, then a
 * blind BOSS, then a must-pass TEST — all delivered as DMs. Data-driven by a
 * PhoneCase (see phone/case06.ts). Self-contained styling so it reads as a real
 * phone, a different world from the analyst desk. Cons are text (never voiced);
 * only WREN has a voice, so there's no narrator to sound robotic.
 */

import ReportProblem from "@/app/components/reportProblem/ReportProblem";
import { caseWords } from "@/app/components/reportProblem/place";
import { useEffect, useEffectEvent, useReducer, useRef, useState } from "react";
import { MatrixRain } from "../MatrixRain";
import { BlockBackdrop } from "../BlockBackdrop";
import { playWren, primeAudio, setVoiceRate, stopWren, useVoiceRate, useWrenSpeaking, VOICE_RATES, wrenProgress } from "../engine/audio";
import { useArrowAdvance, SkipButton, QaOnly, BackButton } from "../engine/arrowAdvance";
import { playBGM, stopBGM } from "@/app/lib/sounds";
import { caseNumberFrom, markCaseComplete, saveFinishedCase } from "../engine/caseProgress";
import { ScriptCursor, ordersFor, testLabel, type CaseSave, type CaseStage, type ScriptSnap, type TestSnap } from "../engine/caseSave";
import { ClosingCeremony } from "../engine/closingCeremony";
import type { CaseExtensionOffer } from "../engine/MissionRuntime";
import CaseFinishChoice from "../extensions/CaseFinishChoice";
import { LEVERS, type LeverId, type PhoneAppKind, type PhoneCase, type PhoneStep, type PhoneTest, type TagSegment } from "./case06";
import { addJournalEntry, clearJournal, loadJournal, restoreJournal, type JournalEntry } from "../engine/journal";
import { CaseJournal } from "../engine/CaseJournal";
import { ETHICS_LINE, ETHICS_VOICE } from "../engine/ethicsLine";
import { SAFE_CENTER, SAFE_CENTER_CSS } from "../engine/safeCenter";
import { PropField } from "./PropField";
import { HomeScreen } from "./HomeScreen";
import { caseClockTime } from "./clock";

const C = {
  page: "#0d0d12", ink: "#F3F4F7", dim: "#9A9AA6", faint: "#7a7a88",
  phone: "#0A0A0C", chat: "#101017", chrome: "#17171f",
  inc: "#26262f", out: "#FF3D8A", wren: "#2BD4B4", wrenbg: "#0f2622",
  // Block 2 identity = PINK (matrix, brand actions, your own bubbles). WREN stays teal.
  pink: "#FF3D8A", pinkHi: "#FF74AE", pinkbg: "#2a0f1e",
  warn: "#F5A623", red: "#FF5A63", mint: "#31D9A0", line: "#232330", chip: "#1c1c26", chipedge: "#33333f",
};
const UI = `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, system-ui, sans-serif`;
// WREN's spoken "not that one, look again" on a wrong lever — rotates, no answer given.
const NUDGES = ["/audio/wren/m06p-nudge-1.mp3", "/audio/wren/m06p-nudge-2.mp3", "/audio/wren/m06p-nudge-3.mp3"];
// The same three lines as TEXT — clear on-screen feedback even with voice off.
const NUDGE_TEXTS = [
  "Not that one. Feel it again: what's he really trying to make you feel?",
  "Nope, look again. Which feeling is he pushing on you right there?",
  "Not quite. Read it once more. What's the con reaching for?",
];
// WREN's generic "not quite" nudge for a wrong "tag" (checklist-style) submit,
// when the step hasn't authored its own badVoice. Same clips MissionRuntime
// already uses for its own checklist mechanic — content-free, so reusable.
const CHK_NUDGES = ["/audio/wren/chk-nudge-1.mp3", "/audio/wren/chk-nudge-2.mp3", "/audio/wren/chk-nudge-3.mp3"];

const CSS = `
.ph{min-height:100vh;min-height:100dvh}
.ph *{box-sizing:border-box}
.ph-thread::-webkit-scrollbar{width:0}
@keyframes ph-pop{from{opacity:0;transform:translateY(9px) scale(.98)}to{opacity:1;transform:none}}
@keyframes ph-blink{0%,80%,100%{opacity:.3;transform:translateY(0)}40%{opacity:1;transform:translateY(-3px)}}
@keyframes ph-eq{0%,100%{transform:scaleY(.5)}50%{transform:scaleY(1)}}
@keyframes ph-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
.ph-pulse-dot{animation:phPulseDot 1.4s ease-in-out infinite}
@keyframes phPulseDot{0%,100%{opacity:1}50%{opacity:.35}}
/* UAT: the recap card's closing line was squashed at the bottom once the
   typewriter finished — not a margin/padding problem, a flexbox one. Every
   message is a child of .ph-thread's column flex, and a long message (the
   recap's full paragraph) could get shrunk below its own content height
   once the thread's accumulated children pass the viewport's available
   space, with the card's own overflow:hidden then silently clipping
   whatever got shrunk away instead of visibly overflowing. flex-shrink:0
   makes every row keep its full natural height always; .ph-thread's own
   overflowY:auto is what scrolls past them, never a per-row squeeze. */
.ph-row{animation:ph-pop .28s cubic-bezier(.2,.8,.2,1) both;flex-shrink:0}
.ph-lever{transition:transform .1s,border-color .15s,background .15s}
.ph-lever:hover:not(:disabled){border-color:${C.wren};transform:translateY(-2px)}
.ph-lever:focus-visible{outline:2px solid ${C.wren};outline-offset:2px}
.ph-lever.no{animation:ph-shake .3s}
.ph-reply:hover{border-color:${C.out};transform:translateY(-1px)}
.ph-reply{transition:transform .1s,border-color .15s}
.ph-reply:focus-visible{outline:2px solid ${C.out};outline-offset:2px}
.ph-btn:focus-visible{outline:2px solid ${C.wren};outline-offset:2px}
.sr-stamp-in{animation:srStamp .3s cubic-bezier(.2,0,0,1)}
@keyframes srStamp{0%{transform:rotate(-3deg) scale(1.15);opacity:0}30%{transform:rotate(-3deg) scale(1);opacity:1}38%{transform:rotate(-3deg) scale(1) translate(2px,0)}46%{transform:rotate(-3deg) scale(1) translate(0,0)}100%{transform:rotate(-3deg) scale(1);opacity:.9}}
.sr-xpnum{display:inline-block;animation:srXpNum .5s cubic-bezier(.2,0,0,1)}
@keyframes srXpNum{0%{transform:scale(1.35)}100%{transform:scale(1)}}
@media (prefers-reduced-motion: reduce){.ph *{animation-duration:.001ms !important}}
${SAFE_CENTER_CSS}
`;

type Item =
  | { id: number; kind: "con"; text: string; ask?: boolean; tag?: string }
  | { id: number; kind: "you"; text: string }
  | { id: number; kind: "wren"; text: string }
  | { id: number; kind: "lever"; lever: LeverId; line: string; example: string }
  | { id: number; kind: "tagmsg"; segments: TagSegment[]; selected: string[]; locked: boolean }
  | { id: number; kind: "divider"; kicker: string; title: string; sub?: string; boss?: boolean }
  | { id: number; kind: "phase"; label: string }
  | { id: number; kind: "roadmap"; title: string; actor: string; skills: { n: number; title: string; goal: string }[] }
  | { id: number; kind: "recap"; text: string; voice?: string; instant?: boolean }
  | { id: number; kind: "typing" };

type Header = { who: string; avatar: string; tag?: string; sub: string };
const WREN_HEADER: Header = { who: "WREN", avatar: "◈", sub: "in your ear" };

type Dock =
  | { type: "call"; answer: LeverId }
  | { type: "choose"; prompt?: string; options: { label: string; outcome?: "good" | "bad"; then?: PhoneStep[] }[] }
  | { type: "tag"; itemId: number; need: number; prompt?: string; bad?: string; badVoice?: string }
  | { type: "flip"; prompt?: string; you: { kind: "choice"; label: string; sub?: string; prompt: string; options: { label: string; outcome: "good" | "bad" }[] }; them: { label: string; whenGood: string; whenBad: string } }
  | { type: "clear"; text: string }
  | { type: "composer" }
  | null;

export default function PhoneRuntime({ phoneCase, save, onExit, onNextCase, autostart, extension }: { phoneCase: PhoneCase; save: CaseSave<ScriptSnap>; onExit?: () => void; onNextCase?: () => void; autostart?: boolean; extension?: CaseExtensionOffer }) {
  useArrowAdvance(); // ArrowRight: fast-forward through narration for UAT
  // Fast test mode (?fast=1): skip the narrator wait so the owner can click
  // through quickly. Real users never set it, so the anti-skip stays on.
  const fast = process.env.NODE_ENV !== "production" && typeof window !== "undefined" && new URLSearchParams(window.location.search).get("fast") === "1"; // tester speed-up, dev builds only
  // Carry on (CaseResumeGate): the saved frame. Read once; the player opens
  // straight on it, never through the home-screen cold open or lock screen.
  const [resume] = useState<ScriptSnap | null>(() => save.resume);
  const [phase, setPhase] = useState<"home" | "lock" | "play" | "test" | "debrief">(resume ? (resume.test ? "test" : "play") : "home");
  // Counts every frame so it can be saved, and rebuilds the saved stage on
  // carry on (engine/caseSave.ts). `save.save` is the same function for as
  // long as this case is open.
  const [cur] = useState(() => new ScriptCursor(resume, save.save));
  useEffect(() => { cur.live(); return () => cur.stop(); }, [cur]);
  // Carried on: the journal notes for the skills already done (they may have
  // been written on another device). A fresh autostart: an empty journal.
  const doneSkills = !resume ? [] : resume.stage.kind === "skill" ? phoneCase.skills.slice(0, resume.stage.index) : phoneCase.skills;
  const [header, setHeader] = useState<Header>(WREN_HEADER);
  const [items, setItems] = useState<Item[]>([]);
  const [dock, setDock] = useState<Dock>(null);
  const [wrongId, setWrongId] = useState<LeverId | null>(null);
  const [nudge, setNudge] = useState<string | null>(null);
  const [voiceOn, setVoiceOn] = useState(!fast);
  const voiceRef = useRef(!fast);
  // UAT skip: one click fast-forwards through whatever's left of the CURRENT
  // skill only (narration + any dock waiting on input), then clears itself
  // so the next skill plays at normal pace unless skipped again — same
  // one-click-per-skill contract as MissionRuntime's "Skip this whole skill".
  const [skipRequested, setSkipRequested] = useState(false);
  const speaking = useWrenSpeaking();
  const voiceRate = useVoiceRate();
  const cycleVoiceRate = () => setVoiceRate(VOICE_RATES[(VOICE_RATES.indexOf(voiceRate) + 1) % VOICE_RATES.length]);
  // Starts empty and hydrates from localStorage in an effect (not the
  // initializer), so the server + first client render agree.
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  useEffect(() => {
    setJournal(resume ? restoreJournal(phoneCase.id, doneSkills.map((s) => ({ skillN: s.n, title: s.title, note: s.goal }))) : loadJournal(phoneCase.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phoneCase.id]);
  const [, force] = useReducer((n) => n + 1, 0);

  const reduce = fast || skipRequested || (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  // `run()` is kicked off once (see `start`) and its whole async chain —
  // runSkill/runSteps/wait/speak — lives on as closures from THAT render.
  // Reading `reduce` directly in wait/speak freezes it at whatever it was
  // when run() started (always false, since skipRequested starts false),
  // so a later Skip click never actually sped anything up past the first
  // dock it could resolve — same stale-closure fix voiceRef already uses
  // for voiceOn below. reduceRef stays live across the whole run.
  const reduceRef = useRef(reduce);
  // Per-case app skin (wallpaper + accent + name) so each case feels like a
  // different app; falls back to the block pink if a case sets none.
  const OUT = phoneCase.app?.accent ?? C.out;
  const WALL = phoneCase.app?.wall ?? C.chat;
  const APP = phoneCase.app?.name ?? "Messages";
  const THEME = phoneCase.app?.theme;
  const idRef = useRef(0);
  const lastConRef = useRef<number | null>(null);
  const lastWrenRef = useRef<number | null>(null);
  const resolveRef = useRef<((v: string) => void) | null>(null);
  // the currently-live "tag" item's answer key, for validating a submit
  const tagSubmitRef = useRef<{ segments: TagSegment[] } | null>(null);
  const startedRef = useRef(false);
  const threadRef = useRef<HTMLDivElement>(null);

  const nextId = () => ++idRef.current;
  // While a carry-on rebuilds the earlier frames, nothing waits.
  const wait = (ms: number) => (cur.replaying ? Promise.resolve() : new Promise<void>((r) => setTimeout(r, reduceRef.current ? Math.min(ms, 120) : ms)));
  const scroll = () => { const t = threadRef.current; if (t) t.scrollTop = t.scrollHeight; };
  useEffect(scroll, [items, dock]);

  const push = (it: Item) => { setItems((a) => [...a, it]); if (it.kind === "con") lastConRef.current = it.id; if (it.kind === "wren") lastWrenRef.current = it.id; };
  const removeItem = (id: number) => setItems((a) => a.filter((x) => x.id !== id));

  const typing = async (ms: number) => {
    if (cur.replaying) return;
    const id = nextId();
    push({ id, kind: "typing" });
    await wait(ms);
    removeItem(id);
  };
  // A question or Continue. Rebuilding, it answers itself with the answer
  // the learner gave last time; live, the answer is recorded for next time.
  const awaitUser = (valid?: (v: string) => boolean) => {
    const r = cur.ask(valid);
    if (r.replay) return Promise.resolve(r.answer);
    return new Promise<string>((res) => {
      let done = false;
      resolveRef.current = (v: string) => { if (done) return; done = true; cur.answered(v); res(v); };
    });
  };
  const isGo = (v: string) => v === "go";
  const isOk = (v: string) => v === "ok";

  // While a skip is in flight, immediately resolve whatever dock is currently
  // blocking (as if the correct input had just been given) instead of
  // waiting for a real tap. Resolves with the same values each dock's own
  // real handler would (tapLever/tapReply/submitTag/tapContinue), so no
  // in-flight runSteps/runSkill logic needs to know skip even happened.
  useEffect(() => {
    if (!skipRequested || !dock) return;
    if (dock.type === "call" || dock.type === "tag") { resolveRef.current?.("ok"); return; }
    if (dock.type === "choose") {
      const safe = dock.options.find((o) => o.outcome !== "bad") ?? dock.options[0];
      resolveRef.current?.(safe.label);
      return;
    }
    if (dock.type === "clear") { resolveRef.current?.("go"); return; }
    if (dock.type === "flip") {
      const safe = dock.you.options.find((o) => o.outcome === "good") ?? dock.you.options[0];
      resolveRef.current?.(safe.label);
      return;
    }
  }, [dock, skipRequested]);

  // WREN speaks a line and the thread WAITS for her to finish before anything
  // advances — the anti-whizz. Voice off = a read-timer instead.
  const speak = (text: string, voice?: string) =>
    // A frame already seen last time is rebuilt silently, never re-voiced.
    cur.frame() ? Promise.resolve() : new Promise<void>((res) => {
      let done = false;
      const fin = () => { if (!done) { done = true; res(); } };
      // Normal: wait for WREN to finish (anti-whizz). Fast/reduced: don't wait —
      // start the clip if voice is on, but advance quickly so testing flies.
      if (voice && voiceRef.current && !reduceRef.current) { playWren(voice, true, fin); setTimeout(fin, 30000); }
      else { if (voice && voiceRef.current) playWren(voice, true); setTimeout(fin, reduceRef.current ? 250 : Math.max(2400, text.length * 42)); }
    });

  useEffect(() => { voiceRef.current = voiceOn; }, [voiceOn]);
  useEffect(() => { reduceRef.current = reduce; }, [reduce]);
  useEffect(() => () => stopWren(), []);

  // process a flat list of steps; choose loops on a "bad" outcome (rewind)
  const runSteps = async (steps: PhoneStep[]) => {
    for (const step of steps) {
      if (step.t === "con") {
        await typing(step.delay ?? 1100);
        push({ id: nextId(), kind: "con", text: step.text, ask: step.ask });
      } else if (step.t === "you") {
        push({ id: nextId(), kind: "you", text: step.text });
        await wait(500);
      } else if (step.t === "wren") {
        push({ id: nextId(), kind: "wren", text: step.text });
        await speak(step.text, step.voice);
      } else if (step.t === "call") {
        cur.question();
        setNudge(null); setWrongId(null);
        setDock({ type: "call", answer: step.answer });
        await awaitUser(isOk); // resolves only on the correct lever
        setDock(null);
        const cid = lastConRef.current;
        const nm = LEVERS.find((l) => l.id === step.answer)!.name;
        setItems((a) => a.map((x) => (x.id === cid && x.kind === "con" ? { ...x, tag: nm } : x)));
        if (step.ok) { push({ id: nextId(), kind: "wren", text: step.ok }); await speak(step.ok, step.okVoice); }
      } else if (step.t === "choose") {
        cur.question();
        let done = false;
        // Shuffled once per presentation, not per render — matched by label,
        // not index, so reordering is always safe. Without this the correct
        // option sat in the same authored slot (almost always first) every
        // single time, which a kid (or a UAT tester) learns to exploit fast.
        const choiceOptions = cur.shuffle(step.options.length).map((i) => step.options[i]);
        while (!done) {
          setDock({ type: "choose", prompt: step.prompt, options: choiceOptions });
          const picked = await awaitUser((v) => step.options.some((o) => o.label === v));
          setDock(null);
          const opt = step.options.find((o) => o.label === picked)!;
          push({ id: nextId(), kind: "you", text: opt.label });
          await wait(500);
          if (opt.then) await runSteps(opt.then);
          if (opt.outcome === "bad") { await wait(300); continue; } // rewind
          done = true;
        }
      } else if (step.t === "tag") {
        cur.question();
        await typing(step.delay ?? 1100);
        const itemId = nextId();
        const need = step.segments.filter((s) => s.tellId).length;
        push({ id: itemId, kind: "tagmsg", segments: step.segments, selected: [], locked: false });
        tagSubmitRef.current = { segments: step.segments };
        setNudge(null);
        setDock({ type: "tag", itemId, need, prompt: step.prompt, bad: step.bad, badVoice: step.badVoice });
        // The dock stays mounted across a wrong submit (submitTag sets the nudge
        // and resolves "bad"); the child keeps adjusting the same taps and
        // resubmits, so the nudge is never cleared out from under them.
        let result = "";
        while (result !== "ok") result = await awaitUser((v) => v === "ok" || v === "bad");
        setDock(null);
        // Locked showing the right phrases (what the learner tapped to pass),
        // so a carried-on thread shows them too.
        const tells = [...new Set(step.segments.map((s) => s.tellId).filter((l): l is string => !!l))];
        setItems((a) => a.map((x) => (x.id === itemId && x.kind === "tagmsg" ? { ...x, selected: tells, locked: true } : x)));
        if (step.ok) { push({ id: nextId(), kind: "wren", text: step.ok }); await speak(step.ok, step.okVoice); }
      } else if (step.t === "flip") {
        cur.question();
        setNudge(null);
        setDock({ type: "flip", prompt: step.prompt, you: step.you, them: step.them });
        const picked = await awaitUser((v) => step.you.options.some((o) => o.label === v)); // resolves with the winning option's label once the "good" side has been viewed on THEIR face
        setDock(null);
        push({ id: nextId(), kind: "you", text: picked });
        await wait(500);
      }
    }
  };

  // one skill: LEARN (WREN) -> PRACTICE (the con)
  const runSkill = async (sk: PhoneCase["skills"][number], total: number) => {
    setDock(null); // clear the between-skills Continue so it can't linger over the LEARN
    setItems([]);
    lastConRef.current = null;
    setHeader(WREN_HEADER);
    await wait(400);
    push({ id: nextId(), kind: "divider", kicker: `Skill ${sk.n} of ${total}`, title: sk.title, sub: sk.goal });
    await wait(650);
    // LEARN
    if (sk.cards?.length) {
      if (sk.cardsIntro) { push({ id: nextId(), kind: "wren", text: sk.cardsIntro }); await speak(sk.cardsIntro, sk.cardsIntroVoice); }
      for (const lv of sk.cards) {
        push({ id: nextId(), kind: "lever", lever: lv.id, line: lv.line, example: lv.example });
        await speak(`${lv.line} ${lv.example}`, lv.voice);
      }
      if (sk.cardsOutro) { push({ id: nextId(), kind: "wren", text: sk.cardsOutro }); await speak(sk.cardsOutro, sk.cardsOutroVoice); }
    }
    await runSteps(sk.learn);
    // PRACTICE
    if (sk.who) { setHeader({ who: sk.who, avatar: sk.avatar!, tag: sk.tag, sub: sk.sub! }); await wait(500); }
    await runSteps(sk.practice);
    push({ id: nextId(), kind: "wren", text: ETHICS_LINE }); await speak(ETHICS_LINE, ETHICS_VOICE);
    setJournal(addJournalEntry(phoneCase.id, { skillN: sk.n, title: sk.title, note: sk.goal }));
    cur.at(`the end of Skill ${sk.n}`);
    setDock({ type: "clear", text: `Skill ${sk.n} clear ✓` });
    await awaitUser(isGo);
  };

  const runBoss = async () => {
    const b = phoneCase.boss;
    setDock(null);
    setItems([]);
    lastConRef.current = null;
    setHeader(WREN_HEADER);
    await wait(400);
    push({ id: nextId(), kind: "divider", kicker: "The Boss", title: "The Setup", sub: "One con, no coaching. Prove it.", boss: true });
    await wait(650);
    push({ id: nextId(), kind: "wren", text: b.intro }); await speak(b.intro, b.introVoice);
    setHeader({ who: b.who, avatar: b.avatar, tag: b.tag, sub: b.sub });
    await wait(500);
    for (let i = 0; i < b.phases.length; i++) {
      const ph = b.phases[i];
      cur.at(`the boss, phase ${i + 1}`);
      push({ id: nextId(), kind: "phase", label: `Phase ${i + 1} · ${ph.name}` });
      await wait(350);
      await runSteps(ph.steps);
    }
    setHeader(WREN_HEADER);
    cur.at("the end of the boss");
    push({ id: nextId(), kind: "wren", text: b.win }); await speak(b.win, b.winVoice);
    setDock({ type: "clear", text: "Boss beaten ✓" });
    await awaitUser(isGo);
  };

  const run = async (from: CaseStage = { kind: "skill", index: 0 }) => {
    setHeader(WREN_HEADER);
    setItems([]);
    const total = phoneCase.skills.length;
    if (from.kind === "skill") {
      for (let i = from.index; i < total; i++) {
        const sk = phoneCase.skills[i];
        cur.enter({ kind: "skill", index: i }, `Skill ${sk.n}: ${sk.title}`, `Skill ${sk.n}`);
        if (i === 0) { // the recap, opening + roadmap belong to Skill 1's stage
          cur.at("the start of the case");
          if (phoneCase.recap) {
            // Rebuilt on a carry-on, the recap shows in full at once.
            const instant = cur.replaying;
            push({ id: nextId(), kind: "recap", text: phoneCase.recap.text, voice: voiceRef.current && !instant ? phoneCase.recap.voice : undefined, instant });
            await speak(phoneCase.recap.text, phoneCase.recap.voice);
            await wait(400);
          }
          for (let j = 0; j < phoneCase.open.length; j++) { const line = phoneCase.open[j]; push({ id: nextId(), kind: "wren", text: line }); await speak(line, phoneCase.openVoice?.[j]); }
          // The roadmap: every skill you'll learn, up front (like Block 1's mission map).
          push({ id: nextId(), kind: "roadmap", title: phoneCase.title, actor: phoneCase.actor, skills: phoneCase.skills.map((s) => ({ n: s.n, title: s.title, goal: s.goal })) });
          await wait(650);
          setDock({ type: "clear", text: "Ready? Skill 1 first." });
          await awaitUser(isGo);
          cur.at(`Skill ${sk.n}: ${sk.title}`);
        }
        await runSkill(sk, total);
        setSkipRequested(false); // one skip = exactly one skill, even mid-run
      }
    }
    if (from.kind === "skill" || from.kind === "boss") { cur.enter({ kind: "boss" }, "the boss"); await runBoss(); }
    // hand off to the must-pass test
    cur.enter({ kind: "test" }, "the final test");
    setItems([]);
    setHeader(WREN_HEADER);
    await wait(400);
    push({ id: nextId(), kind: "wren", text: phoneCase.test.intro }); await speak(phoneCase.test.intro, phoneCase.test.introVoice);
    setDock({ type: "clear", text: "Start the test →" });
    await awaitUser(isGo);
    setDock(null);
    setPhase("test");
  };

  // Synchronous, inside this exact tap — the real narration starts moments
  // later inside run()'s async chain, which is one tick too late for some
  // mobile browsers' autoplay unlock to still count as "the same gesture".
  const start = (from: CaseStage = { kind: "skill", index: 0 }) => { if (startedRef.current) return; startedRef.current = true; primeAudio(); setPhase("play"); run(from); };
  // A fresh start begins with an empty case journal (it is this case's notes).
  const beginFresh = () => { setJournal(clearJournal(phoneCase.id)); start({ kind: "skill", index: 0 }); };
  // Carry on: straight to the saved frame (the journal is restored above).
  const beginResume = () => {
    if (!resume) return;
    if (resume.test) { startedRef.current = true; return; } // the test screen is already showing
    start(resume.stage);
  };
  useEffect(() => {
    if (resume) beginResume();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // `autostart`: the per-mission ATLAS briefing (PhoneMissionIntro) already
  // did the job LockScreen's own "press to unlock" screen exists for. The
  // home-screen zoom-in cold-open still plays (it's atmosphere, not a
  // redundant gate) but its onDone then skips straight past the lock
  // screen — never for a RESUMABLE case, where that prompt is a real choice.
  const onHomeDone = () => {
    if (autostart) beginFresh();
    else setPhase("lock");
  };

  // ---- interaction handlers ----
  const nudgeRef = useRef(0);
  const chkNudgeRef = useRef(0);
  const tapLever = (id: LeverId) => {
    if (dock?.type !== "call") return;
    if (id === dock.answer) { setWrongId(null); setNudge(null); resolveRef.current?.("ok"); }
    else {
      const i = nudgeRef.current++ % NUDGES.length;
      setWrongId(id); setNudge(NUDGE_TEXTS[i]); force();
      if (voiceRef.current) playWren(NUDGES[i], true);
    }
  };
  const tapReply = (label: string) => { if (dock?.type === "choose") resolveRef.current?.(label); };
  const tapContinue = () => resolveRef.current?.("go");
  const tapFlip = (label: string) => { if (dock?.type === "flip") resolveRef.current?.(label); };

  // tag: toggle one tappable phrase in the live message (only lever-bearing
  // segments respond; plain text is inert).
  const tapTagSegment = (itemId: number, idx: number) => {
    if (dock?.type !== "tag" || dock.itemId !== itemId) return;
    setItems((a) =>
      a.map((x) => {
        if (x.id !== itemId || x.kind !== "tagmsg") return x;
        const seg = x.segments[idx];
        if (!seg.tellId) return x;
        const has = x.selected.includes(seg.tellId);
        return { ...x, selected: has ? x.selected.filter((l) => l !== seg.tellId) : [...x.selected, seg.tellId] };
      }),
    );
  };
  const submitTag = () => {
    if (dock?.type !== "tag") return;
    const item = items.find((x) => x.id === dock.itemId);
    if (!item || item.kind !== "tagmsg") return;
    const want = new Set((tagSubmitRef.current?.segments ?? []).map((s) => s.tellId).filter((l): l is string => !!l));
    const got = new Set(item.selected);
    const correct = want.size === got.size && [...want].every((l) => got.has(l));
    if (correct) { setNudge(null); resolveRef.current?.("ok"); }
    else {
      const bad = dock?.type === "tag" ? dock.bad : undefined;
      const badVoice = dock?.type === "tag" ? dock.badVoice : undefined;
      setNudge(bad ?? (got.size === 0 ? "Tap the part of the message that's pulling on you, right where it sits." : "Not quite the full set yet, give it another look."));
      // Wrong tag taps showed this correction as text with zero audio — reusing
      // MissionRuntime's own chk-nudge clips (its equivalent checklist-tap
      // mechanic), which fit any wrong-tap context since they name no specifics.
      // A case's own badVoice (once authored) always takes priority.
      if (voiceRef.current) {
        if (badVoice) playWren(badVoice, true);
        else { const i = chkNudgeRef.current++ % CHK_NUDGES.length; playWren(CHK_NUDGES[i], true); }
      }
      resolveRef.current?.("bad");
    }
  };

  /* ------------------------------------------------------------ render */
  const tagItem = dock?.type === "tag" ? items.find((x) => x.id === dock.itemId) : undefined;
  const tagCount = tagItem && tagItem.kind === "tagmsg" ? tagItem.selected.length : 0;
  // Only the current/latest WREN bubble should pulse — not every past one.
  const renderWrenAvatar = (active: boolean) => (
    <span aria-hidden style={{ display: "flex", gap: 2, alignItems: "flex-end", height: 13 }}>
      {[5, 11, 7].map((h, i) => <i key={i} style={{ width: 2.5, height: active && !reduce ? h : 4, background: C.wren, borderRadius: 2, display: "block", animation: active && !reduce ? `ph-eq .9s ${i * 0.15}s infinite ease-in-out` : "none" }} />)}
    </span>
  );

  return (
    <main className="ph" style={{ background: `radial-gradient(900px 500px at 50% -10%, #241033 0%, rgba(36,16,51,0) 60%), ${C.page}`, color: C.ink, fontFamily: UI, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "18px 14px", overflow: "hidden" }}>
      <style>{CSS}</style>
      {/* Per-case living world behind the phone (owner standard: every case its
          own room, not just its own app-skin). Falls back to the block's
          generic pink matrix if a case hasn't set a theme yet. */}
      {THEME ? (
        <BlockBackdrop variant={THEME.backdrop} colors={THEME.matrix} accent={OUT} accentHi={THEME.accentHi} reduced={!!reduce} opacity={0.5} />
      ) : (
        <MatrixRain reduced={!!reduce} opacity={0.13} colors={["#FF3D8A", "#FF74AE", "#C355FF"]} head="#FFE3EE" />
      )}

      <PropField caseId={phoneCase.id} accent={OUT} />
      <SkipButton />
      <BackButton target=".ph-thread" />
      {/* UAT skip: fast-forwards the rest of the current skill in one click
          (narration + any dock resolved as if answered correctly), same
          one-click-per-skill contract as MissionRuntime's own "Skip this
          whole skill". Disabled once there's nothing left to skip into. */}
      <QaOnly>
      <button
        onClick={() => setSkipRequested(true)}
        disabled={phase !== "play"}
        aria-label="Skip this whole skill (testing)"
        style={{
          position: "fixed",
          bottom: 60,
          right: 14,
          zIndex: 70,
          fontFamily: "ui-monospace, Consolas, monospace",
          fontSize: 11.5,
          fontWeight: 700,
          letterSpacing: "0.03em",
          color: phase === "play" ? "#7CFFC4" : "rgba(124,255,196,0.35)",
          background: "rgba(0,0,0,0.6)",
          border: `1px solid ${phase === "play" ? "rgba(124,255,196,0.55)" : "rgba(124,255,196,0.2)"}`,
          borderRadius: 999,
          padding: "8px 14px",
          cursor: phase === "play" ? "pointer" : "default",
          boxShadow: "0 6px 18px rgba(0,0,0,0.45)",
        }}
      >
        Skip skill ⏭
      </button>
      </QaOnly>
      <CaseJournal entries={journal} accent={OUT} caseTitle={phoneCase.title} />
      {/* Leave, and "Report a problem" beside it, together in the top-left corner. */}
      <div style={{ position: "fixed", top: 14, left: 14, zIndex: 20, display: "flex", alignItems: "center", gap: 8, fontFamily: UI }}>
        <button className="ph-btn" onClick={onExit} style={{ fontFamily: UI, fontSize: 12.5, fontWeight: 600, color: C.dim, background: "rgba(255,255,255,0.05)", border: `1px solid ${C.line}`, borderRadius: 999, padding: "6px 13px", cursor: "pointer" }}>← Leave</button>
        <ReportProblem course="explorers" look="explorers" accent={C.wren} place={() => `${caseWords(phoneCase.caseNumber)}: ${phoneCase.title}, ${cur.place || phase}`} />
      </div>
      <button className="ph-btn" onClick={() => { const v = !voiceOn; setVoiceOn(v); if (!v) stopWren(); }} aria-pressed={voiceOn} style={{ position: "fixed", top: 14, right: 14, zIndex: 20, fontFamily: UI, fontSize: 12.5, fontWeight: 700, color: voiceOn ? C.wren : C.dim, background: "rgba(255,255,255,0.05)", border: `1px solid ${voiceOn ? "rgba(43,212,180,.5)" : C.line}`, borderRadius: 999, padding: "6px 13px", cursor: "pointer" }}>{voiceOn ? "🔊 WREN on" : "🔇 WREN off"}</button>
      <button className="ph-btn" onClick={cycleVoiceRate} aria-label={`WREN's talking speed: ${voiceRate}×. Tap to change.`} style={{ position: "fixed", top: 54, right: 14, zIndex: 20, fontFamily: UI, fontSize: 12, fontWeight: 700, color: voiceRate !== 1 ? C.wren : C.dim, background: "rgba(255,255,255,0.05)", border: `1px solid ${voiceRate !== 1 ? "rgba(43,212,180,.5)" : C.line}`, borderRadius: 999, padding: "6px 13px", cursor: "pointer" }}>{voiceRate}×</button>

      <div style={{ width: "100%", maxWidth: 384, height: 780, maxHeight: "calc(100dvh - 30px)", background: C.phone, borderRadius: 42, padding: 10, boxShadow: `0 0 0 2px #2a2a34, 0 30px 80px rgba(0,0,0,.6)`, position: "relative", zIndex: 1 }}>
        <div style={{ position: "relative", height: "100%", background: C.chat, borderRadius: 33, overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <div aria-hidden style={{ position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)", width: 148, height: 25, background: C.phone, borderRadius: "0 0 17px 17px", zIndex: 6 }} />
          {/* status bar */}
          <div style={{ height: 42, flex: "0 0 42px", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 22px", fontSize: 13.5, fontWeight: 600, zIndex: 5 }}>
            <span>{caseClockTime(phoneCase.id)}</span>
            <span style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 11 }}>
              <span aria-hidden>●●●</span><span aria-hidden>Wi‑Fi</span>
              {/* Was missing the terminal nub every real status-bar battery
                  icon has, which is what made it "look off" — just a plain
                  rounded rect otherwise, not obviously a battery. */}
              <span aria-hidden style={{ display: "inline-flex", alignItems: "center" }}>
                <span style={{ width: 22, height: 11, border: `1.4px solid ${C.ink}`, borderRadius: 3, position: "relative", opacity: 0.9 }}>
                  <i style={{ position: "absolute", left: 1.5, top: 1.5, bottom: 1.5, width: "82%", background: C.mint, borderRadius: 1, display: "block" }} />
                </span>
                <span style={{ width: 1.6, height: 4.5, background: C.ink, opacity: 0.9, borderRadius: "0 1.5px 1.5px 0", marginLeft: 1.5 }} />
              </span>
            </span>
          </div>

          {phase === "home" ? (
            <HomeScreen appName={APP} kind={phoneCase.app?.kind ?? "messaging"} accent={OUT} accentHi={THEME?.accentHi} reduced={!!reduce} onDone={onHomeDone} caseId={phoneCase.id} />
          ) : phase === "lock" ? (
            <LockScreen caseNumber={phoneCase.caseNumber} open={phoneCase.open} title={phoneCase.title} onOpen={beginFresh} />
          ) : phase === "test" ? (
            <TestView test={phoneCase.test} voiceOn={voiceOn} initial={resume?.test} onProgress={(t) => cur.saveTest(t, testLabel(t, phoneCase.test.questions.length))} onPass={() => { markCaseComplete(phoneCase.id); cur.stop(); save.clear(); void saveFinishedCase(caseNumberFrom(phoneCase.caseNumber), 100); setPhase("debrief"); }} />
          ) : phase === "debrief" ? (
            <Debrief data={phoneCase.debrief} caseId={phoneCase.id} xp={100} reduced={!!reduce} voiceOn={voiceOn} onExit={onExit} onNext={onNextCase} extension={extension} />
          ) : (
            <>
              {/* chat header */}
              <div style={{ flex: "0 0 auto", padding: "4px 13px 11px", borderBottom: `1px solid ${C.line}`, display: "flex", alignItems: "center", gap: 10, background: C.chrome }}>
                <span aria-hidden style={{ color: OUT, fontSize: 25, lineHeight: 1, marginRight: -2 }}>‹</span>
                <span aria-hidden style={{ width: 37, height: 37, borderRadius: "50%", background: header.who === "WREN" ? "radial-gradient(circle at 40% 35%,#1c5248,#0c2f29)" : "linear-gradient(135deg,#7a49c9,#c9497f)", border: header.who === "WREN" ? `1.5px solid ${C.wren}` : "none", display: "grid", placeItems: "center", fontWeight: 700, fontSize: 14, color: "#fff" }}>{header.avatar}</span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 15.5, lineHeight: 1.15, color: header.who === "WREN" ? C.wren : C.ink }}>{header.who}</div>
                  {/* marginTop added: the name and this badge+sub row sat
                      with zero gap between them, reading as packed together
                      (owner: "need a gap in between"). The badge itself also
                      got a touch more breathing room so a longer tag like
                      "6 WEEKS" doesn't look squashed. */}
                  <div style={{ fontSize: 11.5, color: header.tag ? C.warn : C.dim, display: "flex", alignItems: "center", gap: 6, marginTop: 3 }}>
                    {header.tag && <b style={{ fontSize: 10, background: "rgba(245,166,35,.16)", border: `1px solid rgba(245,166,35,.5)`, color: C.warn, padding: "2px 8px", borderRadius: 999, fontWeight: 700, letterSpacing: ".03em", whiteSpace: "nowrap" }}>{header.tag}</b>}
                    {header.sub}
                  </div>
                </div>
                <span style={{ marginLeft: "auto", flex: "0 0 auto", fontSize: 9.5, fontWeight: 800, letterSpacing: ".14em", textTransform: "uppercase", color: OUT, opacity: 0.8 }}>{APP}</span>
              </div>
              {phoneCase.app?.kind === "wallet" && (
                <div style={{ flex: "0 0 auto", display: "flex", alignItems: "center", gap: 7, padding: "7px 13px", background: "rgba(255,122,77,.08)", borderBottom: `1px solid ${C.line}`, fontSize: 11.5, fontWeight: 700, color: OUT }}>
                  <span aria-hidden>💰</span> Wallet: <span style={{ color: C.ink }}>2,400 Glint Coins</span>
                </div>
              )}
              {phoneCase.app?.kind === "call" && (
                <div style={{ flex: "0 0 auto", display: "flex", alignItems: "center", justifyContent: "center", gap: 7, padding: "6px 13px", background: "rgba(53,199,119,.1)", borderBottom: `1px solid ${C.line}`, fontSize: 11, fontWeight: 700, letterSpacing: ".06em", color: OUT }}>
                  <span aria-hidden className="ph-pulse-dot" style={{ width: 7, height: 7, borderRadius: "50%", background: OUT, display: "inline-block" }} /> ON CALL · CONNECTED
                </div>
              )}

              {/* thread */}
              <div ref={threadRef} className="ph-thread" style={{ flex: "1 1 auto", overflowY: "auto", padding: "14px 13px 8px", display: "flex", flexDirection: "column", gap: 3, background: WALL }}>
                <div style={{ textAlign: "center", color: C.faint, fontSize: 11, margin: "2px 0 8px" }}>Today {caseClockTime(phoneCase.id)}</div>
                {items.map((it) => <ItemView key={it.id} it={it} wrenAvatar={renderWrenAvatar(speaking && it.id === lastWrenRef.current)} accent={OUT} kind={phoneCase.app?.kind ?? "messaging"} onTagSegment={tapTagSegment} />)}
              </div>

              {/* dock */}
              <div style={{ flex: "0 0 auto", borderTop: `1px solid ${C.line}`, background: C.chrome, padding: "11px 12px 14px" }}>
                <DockView dock={dock} wrongId={wrongId} nudge={nudge} onLever={tapLever} onReply={tapReply} onContinue={tapContinue} onSubmitTag={submitTag} onFlip={tapFlip} tagCount={tagCount} />
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}

function ItemView({ it, wrenAvatar, accent, kind, onTagSegment }: { it: Item; wrenAvatar: React.ReactNode; accent: string; kind: PhoneAppKind; onTagSegment: (itemId: number, idx: number) => void }) {
  if (it.kind === "typing") {
    return (
      <div className="ph-row" style={{ display: "flex", marginTop: 7 }}>
        <div style={{ display: "inline-flex", gap: 4, alignItems: "center", padding: "13px 15px", background: C.inc, borderRadius: 19, borderBottomLeftRadius: 6 }}>
          {[0, 1, 2].map((i) => <i key={i} style={{ width: 7, height: 7, borderRadius: "50%", background: C.dim, display: "block", animation: `ph-blink 1.2s ${i * 0.18}s infinite ease-in-out` }} />)}
        </div>
      </div>
    );
  }
  if (it.kind === "divider") {
    const accent = it.boss ? C.red : C.pink;
    return (
      <div className="ph-row" style={{ margin: "6px 0 8px", textAlign: "center", padding: "13px 12px", background: it.boss ? "rgba(255,90,99,.08)" : "rgba(255,61,138,.07)", border: `1px solid ${it.boss ? "rgba(255,90,99,.4)" : "rgba(255,61,138,.35)"}`, borderRadius: 16 }}>
        <div style={{ fontSize: 10, letterSpacing: ".22em", textTransform: "uppercase", color: accent, fontWeight: 800 }}>{it.kicker}</div>
        <div style={{ fontSize: 18, fontWeight: 800, color: C.ink, margin: "3px 0 2px", letterSpacing: ".01em" }}>{it.title}</div>
        {it.sub && <div style={{ fontSize: 12.5, color: C.dim, lineHeight: 1.35 }}>{it.sub}</div>}
      </div>
    );
  }
  if (it.kind === "recap") {
    return (
      <div
        className="ph-row"
        style={{
          margin: "6px 2px 10px",
          background: "linear-gradient(180deg, #0f1812 0%, #0b100c 100%)",
          border: "1px solid rgba(124,255,196,.35)",
          borderRadius: 14,
          padding: "16px 17px",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          aria-hidden
          style={{ position: "absolute", inset: 0, backgroundImage: "repeating-linear-gradient(0deg, rgba(255,255,255,0.02) 0 1px, transparent 1px 24px)", pointerEvents: "none" }}
        />
        {/* #536's fix only covered shown=0 at mount. At a real phone width
            (375px, not the 390px this was last checked at) ".2em" tracking
            on this whole phrase makes it wrap to two lines, and the 10px
            gap below it — sized for one line — then reads as cramped under
            the wrapped second line. Tightened the tracking so the phrase
            reliably fits one line down to ~355px, and widened the gap so
            even a forced two-line wrap below that still has real room. */}
        <div style={{ fontSize: 10, letterSpacing: ".13em", textTransform: "uppercase", color: "#7CFFC4", fontWeight: 800, lineHeight: 1.4, marginBottom: 13 }}>
          📓 previously on Cyber Explorers...
        </div>
        <TypewriterText text={it.text} voice={it.voice} instant={it.instant} />
      </div>
    );
  }
  if (it.kind === "roadmap") {
    return (
      <div className="ph-row" style={{ margin: "10px 2px 4px", background: "linear-gradient(180deg, rgba(255,61,138,.10), rgba(255,61,138,.03))", border: `1px solid rgba(255,61,138,.45)`, borderRadius: 16, padding: "14px 15px" }}>
        <div style={{ fontSize: 10, letterSpacing: ".16em", textTransform: "uppercase", color: C.pinkHi, fontWeight: 800, marginBottom: 2 }}>Your mission · vs {it.actor}</div>
        <div style={{ fontSize: 18, fontWeight: 800, color: C.ink, marginBottom: 11 }}>{it.skills.length} skills to master</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
          {it.skills.map((s) => (
            <div key={s.n} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
              <span aria-hidden style={{ flex: "0 0 auto", width: 22, height: 22, borderRadius: 7, background: "rgba(255,61,138,.16)", border: `1px solid rgba(255,61,138,.5)`, color: C.pinkHi, fontSize: 11, fontWeight: 800, display: "grid", placeItems: "center" }}>{s.n}</span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: C.ink, lineHeight: 1.2 }}>{s.title}</div>
                <div style={{ fontSize: 11.5, color: C.dim, lineHeight: 1.3 }}>{s.goal}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (it.kind === "phase") {
    return (
      <div className="ph-row" style={{ textAlign: "center", margin: "9px 0 4px" }}>
        <span style={{ fontSize: 10.5, letterSpacing: ".14em", textTransform: "uppercase", color: C.warn, fontWeight: 700, background: "rgba(245,166,35,.12)", border: `1px solid rgba(245,166,35,.35)`, borderRadius: 999, padding: "3px 12px" }}>{it.label}</span>
      </div>
    );
  }
  if (it.kind === "lever") {
    const lv = LEVERS.find((l) => l.id === it.lever)!;
    return (
      <div className="ph-row" style={{ margin: "9px 2px 3px", background: C.pinkbg, border: `1px solid rgba(255,61,138,.55)`, borderRadius: 16, padding: "12px 13px", display: "flex", gap: 12, alignItems: "flex-start" }}>
        <span aria-hidden style={{ flex: "0 0 auto", width: 46, height: 46, borderRadius: 13, background: "rgba(255,61,138,.16)", border: `1px solid rgba(255,61,138,.5)`, display: "grid", placeItems: "center", fontSize: 25 }}>{lv.emoji}</span>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 9.5, letterSpacing: ".12em", color: C.pinkHi, fontWeight: 800, textTransform: "uppercase", marginBottom: 1 }}>Lever · learn it</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: C.ink, letterSpacing: ".01em" }}>{lv.name}</div>
          <div style={{ fontSize: 13.5, color: C.ink, lineHeight: 1.4, margin: "3px 0 7px" }}>{it.line}</div>
          <div style={{ display: "inline-block", background: C.inc, borderRadius: 13, borderBottomLeftRadius: 5, padding: "6px 11px", fontSize: 13, color: C.dim, fontStyle: "italic" }}>“{it.example}”</div>
        </div>
      </div>
    );
  }
  if (it.kind === "tagmsg") {
    const isCall = kind === "call";
    return (
      <div className="ph-row" style={{ display: "flex", flexDirection: "column", gap: isCall ? 3 : 0, marginTop: isCall ? 10 : 7, marginLeft: isCall ? 10 : 0 }}>
        {isCall && <div style={{ fontSize: 9.5, letterSpacing: ".1em", color: accent, fontWeight: 700, textTransform: "uppercase" }}>))) live transcript</div>}
        <div
          style={
            isCall
              ? { maxWidth: "92%", fontSize: 15, lineHeight: 1.55, color: C.ink, fontStyle: "italic", whiteSpace: "pre-line" }
              : { maxWidth: "88%", padding: "10px 13px", borderRadius: 19, borderBottomLeftRadius: 6, fontSize: 15, lineHeight: 1.55, background: C.inc, color: C.ink, whiteSpace: "pre-line" }
          }
        >
          {it.segments.map((seg, i) => {
            if (!seg.tellId) return <span key={i}>{seg.text}</span>;
            const on = it.selected.includes(seg.tellId);
            return (
              <span
                key={i}
                onClick={() => !it.locked && onTagSegment(it.id, i)}
                onKeyDown={(e) => {
                  if (it.locked) return;
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onTagSegment(it.id, i);
                  }
                }}
                role="button"
                tabIndex={it.locked ? -1 : 0}
                aria-pressed={on}
                style={{
                  cursor: it.locked ? "default" : "pointer",
                  background: on ? "rgba(255,61,138,.3)" : "rgba(255,61,138,.08)",
                  outline: on ? `1.5px solid ${C.pinkHi}` : "1.5px dashed rgba(255,61,138,.35)",
                  outlineOffset: 1,
                  borderRadius: 4,
                  padding: "0 1px",
                  fontWeight: on ? 700 : 400,
                  transition: "background .12s, outline .12s",
                }}
              >
                {seg.text}
              </span>
            );
          })}
          {it.locked && <span style={{ display: "block", marginTop: 7, fontSize: 10.5, fontWeight: 700, letterSpacing: ".05em", color: C.mint }}>✓ {it.selected.length} tagged</span>}
        </div>
      </div>
    );
  }
  if (it.kind === "wren") {
    return (
      <div className="ph-row" style={{ margin: "8px 4px 2px", background: C.wrenbg, border: `1px solid rgba(43,212,180,.5)`, borderRadius: 16, padding: "10px 12px", display: "flex", gap: 10, alignItems: "flex-start" }}>
        <span style={{ flex: "0 0 auto", width: 29, height: 29, borderRadius: "50%", background: "radial-gradient(circle at 40% 35%,#1c5248,#0c2f29)", border: `1.5px solid ${C.wren}`, display: "grid", placeItems: "center" }}>{wrenAvatar}</span>
        <div style={{ fontSize: 13.5, lineHeight: 1.42 }}>
          <b style={{ color: C.wren, fontWeight: 700, display: "block", fontSize: 10.5, letterSpacing: ".08em", textTransform: "uppercase", marginBottom: 2 }}>WREN · in your ear</b>
          {it.text}
        </div>
      </div>
    );
  }
  const me = it.kind === "you";
  const tag = "tag" in it ? it.tag : undefined;

  // CALL skin (m10): no bubbles — a waveform transcript line, like reading
  // back what a voice actually said, which is exactly what this case's
  // content already is (every "con" line here IS a voice message).
  if (kind === "call") {
    return (
      <div className="ph-row" style={{ display: "flex", gap: 9, alignItems: "flex-start", margin: "10px 10px 0", justifyContent: me ? "flex-end" : "flex-start" }}>
        {!me && <span aria-hidden style={{ fontSize: 14, color: accent, flex: "0 0 auto", marginTop: 1 }}>))) </span>}
        <div style={{ maxWidth: "82%", textAlign: me ? "right" : "left" }}>
          {!me && <div style={{ fontSize: 9.5, letterSpacing: ".1em", color: accent, fontWeight: 700, textTransform: "uppercase", marginBottom: 2 }}>live transcript</div>}
          <div style={{ fontSize: 15, lineHeight: 1.4, color: me ? "#fff" : C.ink, fontStyle: me ? "normal" : "italic" }}>{it.text}</div>
          {tag && <span style={{ display: "inline-flex", alignItems: "center", gap: 4, marginTop: 5, fontSize: 10.5, fontWeight: 700, letterSpacing: ".05em", color: C.mint, background: "rgba(49,217,160,.12)", border: `1px solid rgba(49,217,160,.4)`, padding: "1px 7px", borderRadius: 999 }}>⚑ {tag} · called</span>}
        </div>
      </div>
    );
  }

  // GAME CHAT skin (m09): blocky, monospace, username-prefixed — a
  // Minecraft/Xbox/PlayStation party-chat lookalike, not a DM thread.
  if (kind === "gamechat") {
    return (
      <div className="ph-row" style={{ display: "flex", marginTop: 6, justifyContent: me ? "flex-end" : "flex-start" }}>
        <div style={{ maxWidth: "84%" }}>
          <div style={{ fontFamily: "ui-monospace, Consolas, monospace", fontSize: 10, fontWeight: 700, letterSpacing: ".04em", color: me ? C.mint : accent, marginBottom: 2, textAlign: me ? "right" : "left" }}>
            {me ? "YOU" : "PLAYER"}
          </div>
          <div style={{ padding: "7px 11px", borderRadius: 5, fontFamily: "ui-monospace, Consolas, monospace", fontSize: 13.5, lineHeight: 1.4, background: me ? `${accent}26` : "rgba(255,255,255,0.05)", color: C.ink, border: `1px solid ${me ? accent + "55" : C.chipedge}`, boxShadow: (it as { ask?: boolean }).ask ? `0 0 0 1.5px ${C.red}` : "none" }}>
            {it.text}
          </div>
          {tag && (
            <span style={{ display: "flex", width: "fit-content", alignItems: "center", gap: 4, marginTop: 5, marginLeft: me ? "auto" : 0, fontSize: 10.5, fontWeight: 700, letterSpacing: ".05em", color: C.mint, background: "rgba(49,217,160,.12)", border: `1px solid rgba(49,217,160,.4)`, padding: "1px 7px", borderRadius: 999 }}>⚑ {tag} · called</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="ph-row" style={{ display: "flex", marginTop: 7, justifyContent: me ? "flex-end" : "flex-start" }}>
      <div style={{ maxWidth: "80%", padding: "9px 13px", borderRadius: 19, fontSize: 15, lineHeight: 1.34, background: me ? accent : C.inc, color: me ? "#fff" : C.ink, borderBottomRightRadius: me ? 6 : 19, borderBottomLeftRadius: me ? 19 : 6, boxShadow: (it as { ask?: boolean }).ask ? `0 0 0 1.5px ${C.red}` : "none" }}>
        {it.text}
        {tag && (
          <span style={{ display: "flex", width: "fit-content", alignItems: "center", gap: 4, marginTop: 6, fontSize: 10.5, fontWeight: 700, letterSpacing: ".05em", color: C.mint, background: "rgba(49,217,160,.12)", border: `1px solid rgba(49,217,160,.4)`, padding: "1px 7px", borderRadius: 999 }}>⚑ {tag} · called</span>
        )}
      </div>
    </div>
  );
}

/** Reveals `text` like a notebook typing itself out, the visual half of the
 *  "previously on" recap. While WREN is playing `voice`, the text follows
 *  her actual position in the clip, so it can never run ahead of her (a fixed
 *  32ms/char finished ~40% before she did, UAT Case 007) and it follows the
 *  speed setting. Voice off: 42ms/char, the same as speak()'s read timer.
 *  Jumps straight to the full line under reduced motion. */
function TypewriterText({ text, voice, instant }: { text: string; voice?: string; instant?: boolean }) {
  const reduced = instant || (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const [shown, setShown] = useState(reduced ? text.length : 0);
  useEffect(() => {
    if (reduced) { setShown(text.length); return; }
    setShown(0);
    const start = performance.now();
    let synced = false;
    const id = setInterval(() => {
      const p = voice ? wrenProgress(voice) : null;
      if (p !== null) synced = true;
      // clip finished (or was stopped) after we synced to it: show the rest
      if (synced && p === null) { setShown(text.length); clearInterval(id); return; }
      const next = p !== null ? Math.ceil(p * text.length) : Math.floor((performance.now() - start) / 42);
      setShown((n) => Math.max(n, Math.min(text.length, next)));
    }, 40);
    return () => clearInterval(id);
  }, [text, voice, reduced]);
  return (
    // minHeight reserves one full line up front — otherwise, right as this
    // mounts (shown=0, only the cursor glyph visible), the card collapses
    // tight around the label above it and the label reads as jammed against
    // the card's bottom edge for the first beat of the typewriter animation.
    <p style={{ margin: 0, minHeight: 21.6, fontSize: 13.5, lineHeight: 1.6, color: "#D7E6DD" }}>
      {text.slice(0, shown)}
      {shown < text.length && <span aria-hidden style={{ opacity: 0.6 }}>▊</span>}
    </p>
  );
}

function DockView({ dock, wrongId, nudge, onLever, onReply, onContinue, onSubmitTag, onFlip, tagCount }: { dock: Dock; wrongId: LeverId | null; nudge: string | null; onLever: (id: LeverId) => void; onReply: (l: string) => void; onContinue: () => void; onSubmitTag: () => void; onFlip: (l: string) => void; tagCount: number }) {
  const [flipSide, setFlipSide] = useState<"you" | "them">("you");
  const [flipChoiceIdx, setFlipChoiceIdx] = useState<number | null>(null);
  const flipFiredRef = useRef(false);
  useEffect(() => {
    if (dock?.type === "flip") { setFlipSide("you"); setFlipChoiceIdx(null); flipFiredRef.current = false; }
  }, [dock]);
  // The flip never moves on by itself: auto-resolving the instant the GOOD
  // pick reached THEIR face cut to the next message before the attacker's
  // side could be read (UAT). Continue under the card resolves it once.
  const continueFlip = () => {
    if (dock?.type !== "flip" || flipFiredRef.current) return;
    const picked = flipChoiceIdx !== null ? dock.you.options[flipChoiceIdx] : null;
    if (picked?.outcome !== "good") return;
    flipFiredRef.current = true;
    onFlip(picked.label);
  };
  if (!dock || dock.type === "composer") {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 9, opacity: 0.55 }}>
        <div style={{ flex: 1, height: 36, borderRadius: 18, border: `1px solid ${C.chipedge}`, background: "#15151d", display: "flex", alignItems: "center", padding: "0 14px", color: C.faint, fontSize: 14 }}>Message…</div>
        <div aria-hidden style={{ width: 34, height: 34, borderRadius: "50%", background: "#26263050", display: "grid", placeItems: "center", color: C.faint }}>➤</div>
      </div>
    );
  }
  if (dock.type === "call") {
    return (
      <>
        {nudge ? (
          <div role="alert" style={{ background: "rgba(255,90,99,.12)", border: `1px solid rgba(255,90,99,.5)`, borderRadius: 11, padding: "8px 11px", margin: "0 0 9px", textAlign: "center", lineHeight: 1.4 }}>
            <span style={{ fontSize: 12.5, color: C.red, fontWeight: 600 }}>{nudge}</span>{" "}
            <b style={{ fontSize: 12.5, color: C.ink, fontWeight: 800 }}>Try again 👇</b>
          </div>
        ) : (
          <p style={{ fontSize: 12, color: C.dim, textAlign: "center", margin: "0 0 9px", fontWeight: 600 }}>Which lever is being pulled <b style={{ color: C.pink }}>now</b>? Tap it.</p>
        )}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 7 }}>
          {LEVERS.map((l) => (
            <button key={l.id} className={`ph-lever${wrongId === l.id ? " no" : ""}`} onClick={() => onLever(l.id)}
              style={{ fontFamily: UI, fontWeight: 700, fontSize: 12.5, color: wrongId === l.id ? C.red : C.ink, background: wrongId === l.id ? "rgba(255,90,99,.14)" : C.chip, border: `1px solid ${wrongId === l.id ? C.red : C.chipedge}`, borderRadius: 12, padding: "9px 4px", cursor: "pointer" }}>
              <span aria-hidden style={{ display: "block", fontSize: 16, marginBottom: 1 }}>{l.emoji}</span>{l.name}
            </button>
          ))}
        </div>
      </>
    );
  }
  if (dock.type === "tag") {
    return (
      <>
        {nudge ? (
          <div role="alert" style={{ background: "rgba(255,90,99,.12)", border: `1px solid rgba(255,90,99,.5)`, borderRadius: 11, padding: "8px 11px", margin: "0 0 9px", textAlign: "center", lineHeight: 1.4 }}>
            <span style={{ fontSize: 12.5, color: C.red, fontWeight: 600 }}>{nudge}</span>
          </div>
        ) : (
          <p style={{ fontSize: 12, color: C.dim, textAlign: "center", margin: "0 0 9px", fontWeight: 600 }}>{dock.prompt ?? "Tap every part of the message above that’s pulling a lever on you."}</p>
        )}
        <button className="ph-btn" onClick={onSubmitTag} disabled={tagCount === 0} style={{ width: "100%", fontFamily: UI, fontWeight: 700, fontSize: 14, color: tagCount === 0 ? C.faint : C.page, background: tagCount === 0 ? C.chip : C.pink, border: `1px solid ${tagCount === 0 ? C.chipedge : C.pink}`, borderRadius: 14, padding: "11px 14px", cursor: tagCount === 0 ? "default" : "pointer" }}>
          {tagCount === 0 ? "Tap above to start" : `${tagCount} tagged · SUBMIT →`}
        </button>
      </>
    );
  }
  if (dock.type === "flip") {
    const pickedOutcome = flipChoiceIdx !== null ? dock.you.options[flipChoiceIdx].outcome : null;
    const canFlip = pickedOutcome !== null;
    const pageLabel = flipSide === "you" ? dock.you.label : dock.them.label;
    const pageSub = flipSide === "you" ? dock.you.sub : undefined;
    const themText = pickedOutcome === "good" ? dock.them.whenGood : pickedOutcome === "bad" ? dock.them.whenBad : "";
    const themGood = pickedOutcome === "good";
    return (
      <>
        <p style={{ fontSize: 12, color: C.dim, textAlign: "center", margin: "0 0 9px", fontWeight: 600 }}>{dock.prompt ?? "Flip between both sides."}</p>
        <div style={{ display: "flex", justifyContent: "center", gap: 6, marginBottom: 9 }}>
          <span style={{ fontFamily: UI, fontSize: 9.5, letterSpacing: ".1em", fontWeight: 700, textTransform: "uppercase", color: flipSide === "you" ? C.pink : C.faint, padding: "3px 9px", borderRadius: 999, border: `1px solid ${flipSide === "you" ? C.pink : C.chipedge}`, background: flipSide === "you" ? "rgba(255,61,138,.1)" : "transparent" }}>Your side</span>
          <span style={{ fontFamily: UI, fontSize: 9.5, letterSpacing: ".1em", fontWeight: 700, textTransform: "uppercase", color: flipSide === "them" ? C.red : C.faint, padding: "3px 9px", borderRadius: 999, border: `1px solid ${flipSide === "them" ? C.red : C.chipedge}`, background: flipSide === "them" ? "rgba(255,90,99,.1)" : "transparent" }}>Their side</span>
        </div>
        <div key={flipSide} className="ph-row" style={{ background: C.chip, border: `1px solid ${flipSide === "them" ? "rgba(255,90,99,.4)" : C.chipedge}`, borderRadius: 14, padding: "13px 14px", marginBottom: 11, minHeight: 96 }}>
          <div style={{ fontFamily: UI, fontSize: 10.5, fontWeight: 700, letterSpacing: ".04em", color: C.faint, marginBottom: 6 }}>{pageLabel}</div>
          {pageSub && <div style={{ fontSize: 11.5, color: C.dim, marginBottom: 8 }}>{pageSub}</div>}
          {flipSide === "you" && (
            <>
              <p style={{ fontSize: 12.5, color: C.dim, margin: "0 0 8px", fontWeight: 600 }}>{dock.you.prompt}</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                {dock.you.options.map((o, i) => {
                  const isPicked = flipChoiceIdx === i;
                  return (
                    <button key={i} className="ph-reply" onClick={() => setFlipChoiceIdx(i)}
                      style={{ fontFamily: UI, fontSize: 13.5, fontWeight: 600, textAlign: "left", color: C.ink, background: isPicked ? (o.outcome === "good" ? "rgba(49,217,160,.14)" : "rgba(255,90,99,.14)") : C.page, border: `1px solid ${isPicked ? (o.outcome === "good" ? "rgba(49,217,160,.5)" : "rgba(255,90,99,.5)") : C.chipedge}`, borderRadius: 14, padding: "9px 12px", cursor: "pointer" }}>
                      {o.label}
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {flipSide === "them" && (
            <div style={{ fontFamily: UI, fontSize: 13.5, lineHeight: 1.5, color: themText ? (themGood ? C.mint : C.red) : C.faint }}>
              {themText || "Nothing to show yet, flip back and decide."}
            </div>
          )}
        </div>
        <button className="ph-btn" disabled={!canFlip} onClick={() => setFlipSide((s) => (s === "you" ? "them" : "you"))}
          style={{ width: "100%", fontFamily: UI, fontWeight: 700, fontSize: 13.5, color: C.page, background: !canFlip ? C.chip : C.pink, border: 0, borderRadius: 999, padding: "11px", cursor: !canFlip ? "not-allowed" : "pointer" }}>
          {flipSide === "you" ? `Flip → see ${dock.them.label}` : "Flip back"}
        </button>
        {flipSide === "them" && themGood && (
          <button className="ph-btn" onClick={continueFlip}
            style={{ width: "100%", marginTop: 8, fontFamily: UI, fontWeight: 700, fontSize: 13.5, color: C.page, background: C.mint, border: 0, borderRadius: 999, padding: "11px", cursor: "pointer" }}>
            Continue →
          </button>
        )}
      </>
    );
  }
  if (dock.type === "choose") {
    return (
      <>
        <p style={{ fontSize: 12, color: C.dim, textAlign: "center", margin: "0 0 9px", fontWeight: 600 }}>{dock.prompt ?? "How do you reply?"}</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {dock.options.map((o, i) => (
            <button key={i} className="ph-reply" onClick={() => onReply(o.label)} style={{ fontFamily: UI, fontSize: 14.5, fontWeight: 600, textAlign: "left", color: C.ink, background: C.chip, border: `1px solid ${C.chipedge}`, borderRadius: 14, padding: "11px 14px", cursor: "pointer" }}>{o.label}</button>
          ))}
        </div>
      </>
    );
  }
  return (
    <div style={{ textAlign: "center" }}>
      <p style={{ fontSize: 13.5, color: C.mint, margin: "2px 0 11px", fontWeight: 600 }}>{dock.text}</p>
      <button className="ph-btn" onClick={onContinue} style={{ fontFamily: UI, fontWeight: 700, fontSize: 13.5, color: C.page, background: C.pink, border: 0, borderRadius: 999, padding: "10px 24px", cursor: "pointer" }}>Continue →</button>
    </div>
  );
}

/* ---- the must-pass TEST: fresh scenarios, shuffled options (ordersFor), blind, resit on fail ---- */
function TestView({ test, voiceOn, onPass, initial, onProgress }: { test: PhoneTest; voiceOn: boolean; onPass: () => void; initial?: TestSnap; onProgress: (t: TestSnap) => void }) {
  const [qi, setQi] = useState(initial?.qi ?? 0);
  const [correct, setCorrect] = useState(initial?.correct ?? 0);
  const [result, setResult] = useState<null | "pass" | "fail">(initial?.result ?? null);
  // Carried on: each question's options where they were.
  const [orders, setOrders] = useState<number[][]>(() => ordersFor(test.questions.map((q) => q.options.length), initial?.orders));
  // Carried on to the score screen: WREN's verdict was heard last time.
  const [reviewReady, setReviewReady] = useState(!!initial?.result);
  // Every new question (and the score screen) is a frame to carry on from.
  const report = useEffectEvent(onProgress);
  useEffect(() => { report({ qi, correct, result, orders }); }, [qi, correct, result, orders]);

  // Focus/study music bed under the exam (Guardian Calm, same as Cyber Heroes).
  useEffect(() => {
    if (!voiceOn) return;
    playBGM("bgmFocus");
    return () => stopBGM(700);
  }, [voiceOn]);

  const restart = () => { const o = ordersFor(test.questions.map((q) => q.options.length)); setQi(0); setCorrect(0); setResult(null); setOrders(o); onProgress({ qi: 0, correct: 0, result: null, orders: o }); };

  const answer = (optIdx: number) => {
    const right = !!test.questions[qi].options[optIdx].correct;
    const nextCorrect = correct + (right ? 1 : 0);
    // Saved from the tap itself, so a tab closed straight after it keeps it.
    if (qi + 1 < test.questions.length) { setCorrect(nextCorrect); setQi(qi + 1); onProgress({ qi: qi + 1, correct: nextCorrect, result: null, orders }); }
    else {
      const passed = nextCorrect >= test.pass;
      setCorrect(nextCorrect);
      setResult(passed ? "pass" : "fail");
      onProgress({ qi, correct: nextCorrect, result: passed ? "pass" : "fail", orders });
      const v = passed ? test.passVoice : test.failVoice;
      if (voiceOn && v) playWren(v, true, () => setReviewReady(true));
      else setReviewReady(true);
    }
  };

  if (result) {
    const passed = result === "pass";
    return (
      <div className={SAFE_CENTER} style={{ flex: 1, padding: "16px 24px 30px", textAlign: "center" }}>
        <div style={{ fontSize: 44, marginBottom: 8 }}>{passed ? "🏅" : "🔁"}</div>
        <div style={{ fontSize: 24, fontWeight: 800, color: passed ? C.mint : C.warn, marginBottom: 8 }}>{passed ? "Case closed." : "So close."}</div>
        <div style={{ fontSize: 15, color: C.ink, lineHeight: 1.5, marginBottom: 8 }}>You got <b style={{ color: passed ? C.mint : C.warn }}>{correct} of {test.questions.length}</b> right.</div>
        <div style={{ fontSize: 13.5, color: C.dim, lineHeight: 1.5, marginBottom: 24 }}>{passed ? "You spotted every scam on your own. That's a pass." : `You need ${test.pass} to close the case. Give it another go, you've got this.`}</div>
        {reviewReady ? (
          <button className="ph-btn" onClick={passed ? onPass : restart} style={{ fontFamily: UI, fontWeight: 700, fontSize: 15, color: C.page, background: passed ? C.mint : C.pink, border: 0, borderRadius: 999, padding: "13px 20px", cursor: "pointer" }}>{passed ? "Finish →" : "Try the test again"}</button>
        ) : (
          <span style={{ fontSize: 12.5, color: C.dim, fontFamily: UI, fontStyle: "italic" }}>Listening…</span>
        )}
      </div>
    );
  }

  const q = test.questions[qi];
  const order = orders[qi];
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", overflowY: "auto", padding: "16px 18px 20px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <span style={{ fontSize: 10.5, letterSpacing: ".18em", textTransform: "uppercase", color: C.pink, fontWeight: 800 }}>The Test · Prove it</span>
        <span style={{ fontSize: 12, color: C.dim, fontWeight: 600 }}>{qi + 1} / {test.questions.length}</span>
      </div>
      <div style={{ height: 4, background: C.chip, borderRadius: 4, marginBottom: 18, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${((qi) / test.questions.length) * 100}%`, background: C.pink, borderRadius: 4, transition: "width .3s" }} />
      </div>
      <div style={{ background: C.inc, borderRadius: 16, borderBottomLeftRadius: 6, padding: "12px 14px", fontSize: 15, lineHeight: 1.4, color: C.ink, marginBottom: 16 }}>{q.scenario}</div>
      <div style={{ fontSize: 14, fontWeight: 700, color: C.ink, marginBottom: 12 }}>{q.ask}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
        {order.map((oi) => (
          <button key={oi} className="ph-reply" onClick={() => answer(oi)} style={{ fontFamily: UI, fontSize: 14.5, fontWeight: 600, textAlign: "left", color: C.ink, background: C.chip, border: `1px solid ${C.chipedge}`, borderRadius: 14, padding: "12px 14px", cursor: "pointer" }}>{q.options[oi].label}</button>
        ))}
      </div>
    </div>
  );
}

function LockScreen({ caseNumber, open, title, onOpen }: { caseNumber: string; open: string[]; title: string; onOpen: () => void }) {
  return (
    <div className={SAFE_CENTER} style={{ flex: 1, padding: "20px 26px 30px", textAlign: "center" }}>
      <div style={{ fontSize: 12, letterSpacing: ".28em", textTransform: "uppercase", color: C.pink, fontWeight: 700, marginBottom: 6 }}>{caseNumber}</div>
      <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: "-.01em", marginBottom: 28 }}>{title}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 9, textAlign: "left", marginBottom: 26 }}>
        {open.slice(0, 2).map((l, i) => (
          <div key={i} style={{ background: C.wrenbg, border: `1px solid rgba(43,212,180,.4)`, borderRadius: 14, padding: "16px 13px", fontSize: 13.5, lineHeight: 1.42, color: C.ink }}>{l}</div>
        ))}
      </div>
      <button className="ph-btn" onClick={onOpen} style={{ fontFamily: UI, fontWeight: 700, fontSize: 15, color: C.page, background: C.pink, border: 0, borderRadius: 999, padding: "13px 20px", cursor: "pointer" }}>Open your messages →</button>
    </div>
  );
}

function Debrief({ data, caseId, xp, reduced, voiceOn, onExit, onNext, extension }: { data: PhoneCase["debrief"]; caseId: string; xp: number; reduced: boolean; voiceOn: boolean; onExit?: () => void; onNext?: () => void; extension?: CaseExtensionOffer }) {
  const [revealed, setRevealed] = useState(false);
  // The closing title ("You made it through the night.") is written as WREN
  // speaking to the player, but was shown as silent text — no case had a
  // voice field for it at all.
  useEffect(() => {
    if (voiceOn && data.titleVoice) playWren(data.titleVoice, true);
    return () => stopWren();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    // justifyContent:"center" only works while content is shorter than the
    // viewport; the closing ceremony pushes it past that on short phones, so
    // this needs to scroll (matches LockScreen's pattern above) or the
    // bottom (incl. "Next case") is unreachable with no scrollbar shown.
    <div className={SAFE_CENTER} style={{ flex: 1, padding: "22px 24px 26px" }}>
      <div style={{ fontSize: 24, fontWeight: 700, color: C.mint, marginBottom: 14, textAlign: "center", lineHeight: 1.2 }}>{data.title}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 18 }}>
        {data.lines.map((l, i) => (
          <div key={i} style={{ display: "flex", gap: 10, fontSize: 14, lineHeight: 1.45, color: C.ink }}>
            <span style={{ color: C.mint, flex: "0 0 auto" }}>✓</span><span>{l}</span>
          </div>
        ))}
      </div>
      <div style={{ background: C.chip, border: `1px solid ${C.chipedge}`, borderRadius: 14, padding: "13px 15px", fontSize: 13.5, lineHeight: 1.5, color: C.dim, marginBottom: 20 }}>
        <b style={{ color: C.pink, display: "block", fontSize: 10.5, letterSpacing: ".08em", textTransform: "uppercase", marginBottom: 5 }}>Your move this week</b>{data.move}
      </div>
      <ClosingCeremony
        caseId={caseId}
        xp={xp}
        accent={C.pink}
        reduced={reduced}
        font={UI}
        ink={C.ink}
        dim={C.dim}
        signoff="Nice work tonight, Agent. I'm always in your ear if a message like this shows up again."
        onStamp={() => setRevealed(true)}
      />
      {/* A case with an extension offers the choice, as in Cases 1-5: move on,
          or solidify everything you've learnt (app/explorers/extensions). */}
      {revealed && extension && (
        <CaseFinishChoice ext={extension.ext} done={extension.done} nextCase={extension.nextCase} onNextCase={onNext} onExtension={extension.onOpen} onExit={onExit} />
      )}
      {revealed && !extension && (
        <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
          <button className="ph-btn" onClick={onExit} style={{ flex: 1, fontFamily: UI, fontWeight: 700, fontSize: 14, color: C.ink, background: C.chip, border: `1px solid ${C.chipedge}`, borderRadius: 999, padding: "12px", cursor: "pointer" }}>Back to map</button>
          {onNext && <button className="ph-btn" onClick={onNext} style={{ flex: 1, fontFamily: UI, fontWeight: 700, fontSize: 14, color: C.page, background: C.pink, border: 0, borderRadius: 999, padding: "12px", cursor: "pointer" }}>Next case →</button>}
        </div>
      )}
    </div>
  );
}
