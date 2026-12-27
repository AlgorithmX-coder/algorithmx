#!/usr/bin/env node
/**
 * audit-verdict-voice.mjs — OWNER MANDATE (2026-09-12, all 20 weeks):
 * "When they answer correctly, Sarah narrates that they answered correctly and
 *  why; when they answer incorrectly, Sarah tells them why."
 *
 * For every exercise item in a week this prints what Sarah will SAY on a right
 * and on a wrong answer (the shared lead + the reason field each engine speaks,
 * with the same fallback chain the component uses) and flags:
 *   - MISSING   the item has no reason for that outcome (lead only)
 *   - UNRECORDED the reason text has no clip in public/audio/voice/manifest.json
 *
 * Usage: node scripts/audit-verdict-voice.mjs --week=3 [--week=15] [--all] [--strict] [--quiet]
 * --strict exits 1 on any MISSING (UNRECORDED is a warning until the clips are
 * generated with scripts/elevenlabs-generate-narration.mjs).
 * --pairs-json prints ONLY a JSON array of { verdict, why } for every real
 * reason, which the narration recorder uses to record each verdict as one take.
 */
import { readFileSync, existsSync, readdirSync } from "node:fs";

const args = process.argv.slice(2);
const weeks = args.filter((a) => a.startsWith("--week=")).map((a) => Number(a.slice(7)));
const all = args.includes("--all");
const strict = args.includes("--strict");
const quiet = args.includes("--quiet");
const pairsJson = args.includes("--pairs-json");
const printLine = console.log;
if (pairsJson) console.log = () => {};
const pairs = new Map();
const exts = args.filter((a) => a.startsWith("--ext=")).map((a) => Number(a.slice(6)));
const WEEKS = all ? Array.from({ length: 20 }, (_, i) => i + 1) : weeks.length ? weeks : exts.length ? [] : [3];
// Week extensions (app/lesson/extensions/weekN.ts): every one with --all, or
// the ones named with --ext=N. Same engines, same spoken-verdict rules.
const EXT_DIR = "app/lesson/extensions";
const EXTS = all
  ? (existsSync(EXT_DIR) ? readdirSync(EXT_DIR) : [])
      .map((f) => (f.match(/^week(\d+)\.ts$/) || [])[1])
      .filter(Boolean)
      .map(Number)
      .sort((a, b) => a - b)
  : exts;
const FILES = [
  ...WEEKS.map((w) => ({ p: `app/lesson/weekContent/week${w}.ts`, title: `WEEK ${w}` })),
  ...EXTS.map((w) => ({ p: `${EXT_DIR}/week${w}.ts`, title: `WEEK ${w} EXTENSION` })),
];

const STR = '"((?:[^"\\\\]|\\\\.)*)"';
const un = (s) => s.replace(/\\"/g, '"').replace(/\\\\/g, "\\");
const fld = (span, k) => { const m = span.match(new RegExp("\\b" + k + ":\\s*" + STR)); return m ? un(m[1]) : null; };
const flag = (span, k) => { const m = span.match(new RegExp("\\b" + k + ":\\s*(true|false)")); return m ? m[1] === "true" : null; };
/** Split `<listKey>: [ {..}, {..} ]` into object source strings (depth-aware). */
const objs = (span, listKey) => {
  const i = span.search(new RegExp("\\b" + listKey + ":\\s*\\[")); if (i < 0) return [];
  const a = span.indexOf("[", i); let depth = 0, start = -1; const out = [];
  for (let j = a; j < span.length; j++) {
    const ch = span[j];
    if (ch === "[") depth++;
    else if (ch === "]") { depth--; if (depth === 0) break; }
    else if (ch === "{") { if (depth === 1) start = j; depth++; }
    else if (ch === "}") { depth--; if (depth === 1 && start >= 0) { out.push(span.slice(start, j + 1)); start = -1; } }
  }
  return out;
};
const first = (o, keys) => { for (const k of keys) { const v = fld(o, k); if (v) return v; } return null; };

/**
 * Per engine: how items are listed and which fields Sarah speaks.
 *   items: (span) => [{ label, right: text|null, wrong: text|null, note }]
 * "right"/"wrong" follow the component's fallback chain exactly. `null` = lead only.
 * Engines with no answers (reveal) or whose verdicts are spoken elsewhere
 * (quizBoss) are listed as "n/a".
 */
const ENGINES = {
  quickCheck: (span) => {
    const teach = /teachNarration:\s*\{/.test(span);
    const nudge = fld(span, "nudge");
    const mode = fld(span, "mode");
    return objs(span, "choices").map((o) => {
      const ok = flag(o, "isCorrect"); const why = fld(o, "why");
      return ok
        ? { label: "OK " + fld(o, "text"), right: teach ? "(teachNarration)" : why, wrong: null, only: "right" }
        : { label: "X  " + fld(o, "text"), right: null, wrong: mode === "order" ? nudge : (why ?? nudge), only: "wrong" };
    });
  },
  conveyorSort: (span) => objs(span, "items").map((o) => ({ label: fld(o, "text"), right: first(o, ["why", "explanation"]), wrong: fld(o, "explanation") })),
  clueBoard: (span) => objs(span, "options").map((o) => { const ok = flag(o, "isCorrect"); return ok ? { label: "OK " + fld(o, "text"), right: first(o, ["why", "explanation"]), wrong: null, only: "right" } : { label: "X  " + fld(o, "text"), right: null, wrong: fld(o, "explanation"), only: "wrong" }; }),
  senderLineup: (span) => objs(span, "rounds").flatMap((r) => objs(r, "senders").map((o) => { const fake = flag(o, "isFake"); return fake ? { label: "FAKE " + fld(o, "name"), right: first(o, ["why", "note"]), wrong: null, only: "right" } : { label: "real " + fld(o, "name"), right: null, wrong: fld(o, "note"), only: "wrong" }; })),
  trailStamper: (span) => objs(span, "spots").flatMap((sp) => objs(sp, "options").map((o) => { const proud = flag(o, "isProud"); return proud ? { label: "PROUD " + fld(o, "label"), right: first(o, ["why", "note"]), wrong: null, only: "right" } : { label: "regret " + fld(o, "label"), right: null, wrong: fld(o, "note"), only: "wrong" }; })),
  cyberScanner: (span) => objs(span, "items").map((o) => ({ label: fld(o, "text"), right: first(o, ["why", "explanation"]), wrong: fld(o, "explanation") })),
  chooseYourPath: (span) => objs(span, "scenarios").flatMap((sc) => objs(sc, "choices").map((o) => { const safe = flag(o, "isSafe"); return safe ? { label: "SAFE " + fld(o, "text"), right: fld(o, "consequence"), wrong: null, only: "right" } : { label: "risky " + fld(o, "text"), right: null, wrong: fld(o, "consequence"), only: "wrong" }; })),
  // Mismatches are SILENT by owner decision 2026-09-14: turning over two cards
  // that don't pair is information gathering in a memory game, not a wrong
  // answer. Only the match side speaks.
  memoryMatch: (span) => objs(span, "pairs").map((o) => ({ label: fld(o, "term") + " = " + fld(o, "match"), right: fld(o, "why"), wrong: "n/a" })),
  threeRandomWords: (span) => [{ label: "the build", right: fld(span, "whyRight"), wrong: null, only: "right" }],
  passwordHospital: (span) => objs(span, "patients").map((o) => ({ label: fld(o, "password"), right: first(o, ["why", "diagnosisExplanation"]), wrong: fld(o, "diagnosisExplanation") })),
  weakSorter: (span) => objs(span, "items").map((o) => ({ label: fld(o, "text"), right: first(o, ["why", "explanation"]), wrong: fld(o, "explanation") })),
  signBingo: (span) => objs(span, "rounds").map((o) => ({ label: (fld(o, "scene") ?? "").slice(0, 50), right: fld(o, "why"), wrong: fld(o, "note") })),
  reveal: () => [{ label: "(no answers by design)", right: "n/a", wrong: "n/a" }],
  vaultDrop: (span) => objs(span, "items").map((o) => ({ label: fld(o, "text"), right: first(o, ["why", "explanation"]), wrong: fld(o, "explanation") })),
  requestInspector: (span) => objs(span, "requests").map((o) => ({ label: fld(o, "appName"), right: first(o, ["why", "verdictNote"]), wrong: fld(o, "verdictNote") })),
  usernameBuilder: (span) => objs(span, "parts").map((o) => { const trap = fld(o, "trap"); return trap ? { label: "trap " + fld(o, "text"), right: null, wrong: trap, only: "wrong" } : { label: "safe " + fld(o, "text"), right: fld(o, "why"), wrong: null, only: "right" }; }),
  stepOrder: (span) => { const ww = fld(span, "whyWrong") ?? (span.match(/tier1:\s*"((?:[^"\\]|\\.)*)"/) || [])[1] ?? null; return objs(span, "steps").map((o) => ({ label: fld(o, "text"), right: fld(o, "affirmation"), wrong: ww })); },
  spamBlaster: (span) => objs(span, "emails").map((o) => { const ph = flag(o, "isPhishing"); return ph ? { label: "PHISH " + fld(o, "subject"), right: first(o, ["why", "clue"]), wrong: "(panel: filled missExplanation)" } : { label: "real  " + fld(o, "subject"), right: fld(o, "why") ?? "(silent: not an answer)", wrong: "(panel: filled safeWrongExplanation)" }; }),
  plaquePeek: (span) => objs(span, "doors").map((o) => ({ label: fld(o, "name") ?? fld(o, "claim"), right: first(o, ["why", "note"]), wrong: fld(o, "note") })),
  profileInspector: (span) => objs(span, "profiles").map((o) => ({ label: fld(o, "handle"), right: first(o, ["why", "verdictNote"]), wrong: fld(o, "verdictNote") })),
  clueStamper: (span) => objs(span, "cases").flatMap((o) => {
    const handle = fld(o, "handle");
    const rows = [{ label: "case " + handle, right: fld(o, "rightWhy"), wrong: null, only: "right" }];
    for (const c of objs(o, "clues")) rows.push({ label: "  clue " + fld(c, "id") + (flag(c, "isRedFlag") ? " (sneaky)" : " (fine)"), right: null, wrong: fld(c, "teach"), only: "wrong" });
    return rows;
  }),
  popupPanic: (span) => objs(span, "popups").map((o) => ({ label: fld(o, "title") ?? fld(o, "from"), right: fld(o, "whyTrick"), wrong: fld(o, "whyTrick") })),
  cyberMaze: (span) => objs(span, "questions").map((o) => ({ label: (fld(o, "question") ?? "").slice(0, 50), right: fld(o, "why"), wrong: fld(o, "explanation") })),
  chatSimulator: (span) => objs(span, "choices").flatMap((g) => objs(g, "options").map((o) => { const safe = flag(o, "isSafe"); return safe ? { label: "SAFE " + fld(o, "text"), right: fld(o, "feedback"), wrong: null, only: "right" } : { label: "risky " + fld(o, "text"), right: null, wrong: fld(o, "feedback"), only: "wrong" }; })),
  teamPoster: (span) => objs(span, "tiles").map((o) => { const team = flag(o, "isTeam"); return team ? { label: "TEAM " + fld(o, "label"), right: fld(o, "note"), wrong: null, only: "right" } : { label: "decoy " + fld(o, "label"), right: null, wrong: fld(o, "note"), only: "wrong" }; }),
  // Week 4 engines (2026-09-16).
  stringsAttached: (span) => objs(span, "offers").map((o) => ({ label: (fld(o, "text") ?? "").slice(0, 50), right: fld(o, "why"), wrong: fld(o, "nudge") })),
  believeOMeter: (span) => objs(span, "offers").map((o) => ({ label: (fld(o, "text") ?? "").slice(0, 50), right: fld(o, "why"), wrong: fld(o, "whyWrong") })),
  nameTagCheck: (span) => objs(span, "cases").flatMap((o) => {
    const rows = [{ label: "tag " + fld(o, "id"), right: fld(o, "rightWhy"), wrong: null, only: "right" }];
    for (const c of objs(o, "chunks")) rows.push({ label: "  piece " + fld(c, "text") + (flag(c, "isWrong") ? " (swapped)" : " (same)"), right: null, wrong: fld(c, "teach"), only: "wrong" });
    return rows;
  }),
  firewallBuilder: (span) => objs(span, "bricks").map((o) => ({ label: (flag(o, "good") ? "GOOD " : "bad  ") + fld(o, "text"), right: fld(o, "why"), wrong: fld(o, "whyWrong") })),
  passwordVault: (span) => objs(span, "locks").flatMap((l) => objs(l, "choices").map((o) => { const ok = flag(o, "isCorrect"); return ok ? { label: fld(l, "ruleLabel") + " OK " + fld(o, "text"), right: fld(o, "why"), wrong: null, only: "right" } : { label: fld(l, "ruleLabel") + " X  " + fld(o, "text"), right: null, wrong: fld(o, "explanation"), only: "wrong" }; })),
  phishInspector: (span) => objs(span, "emails").map((o) => ({ label: (flag(o, "isPhishing") ? "TRICK " : "real  ") + fld(o, "subject"), right: fld(o, "why"), wrong: fld(o, "whyWrong") })),
  // Week 5 engines (2026-09-16).
  dayBalancer: (span) => objs(span, "swaps").flatMap((s) => objs(s, "options").map((o) => { const ok = flag(o, "isBalancing"); return ok ? { label: "OK " + fld(o, "label"), right: fld(o, "why"), wrong: null, only: "right" } : { label: "X  " + fld(o, "label"), right: null, wrong: fld(o, "note"), only: "wrong" }; })),
  growthRings: () => [{ label: "(no answers by design: the read-aloud is the payoff)", right: "n/a", wrong: "n/a" }],
  passcodeForge: (span) => objs(span, "rounds").flatMap((r) => objs(r, "options").map((o) => { const ok = flag(o, "isStrong"); return ok ? { label: "OK " + fld(o, "digits"), right: fld(o, "why"), wrong: null, only: "right" } : { label: "X  " + fld(o, "digits"), right: null, wrong: fld(o, "explanation"), only: "wrong" }; })),
  accountRescue: (span) => objs(span, "accounts").map((o) => ({ label: fld(o, "label"), right: fld(o, "why"), wrong: fld(o, "whyWrong") })),
  dontFeedTheFire: (span) => {
    const rows = objs(span, "sparks").map((o) => ({ label: "spark " + fld(o, "from"), right: fld(o, "why"), wrong: null, only: "right" }));
    const fr = span.match(/friendRound:\s*\{[\s\S]*?\}/);
    if (fr) rows.push({ label: "friend " + fld(fr[0], "from"), right: fld(fr[0], "why"), wrong: null, only: "right" });
    for (const k of ["teachSpark", "teachFriend", "teachStoneOnFriend"]) {
      const t = span.match(new RegExp(k + ":\\s*\\{[\\s\\S]*?\\}"));
      if (t) rows.push({ label: "  " + k, right: null, wrong: fld(t[0], "body"), only: "wrong" });
    }
    return rows;
  },
  snowballChase: () => [{ label: "(no answers by design: a demonstration)", right: "n/a", wrong: "n/a" }],
  // Week 7 engines (2026-09-16).
  coinCounter: (span) => objs(span, "packs").map((o) => ({ label: "pack " + fld(o, "name"), right: fld(o, "why"), wrong: "n/a" })),
  oddsJar: (span) => objs(span, "rounds").flatMap((r) => {
    const rows = [{ label: "jar " + fld(r, "prize"), right: fld(r, "why"), wrong: null, only: "right" }];
    for (const c of objs(r, "cards")) if (!flag(c, "isTrue")) rows.push({ label: "  fib " + (fld(c, "text") ?? "").slice(0, 40), right: null, wrong: fld(c, "whyWrong"), only: "wrong" });
    return rows;
  }),
  truePriceLever: (span) => objs(span, "deals").flatMap((d) => {
    const t = d.match(/teach:\s*\{[\s\S]*?\}/);
    return [
      { label: "deal " + fld(d, "name"), right: fld(d, "why"), wrong: null, only: "right" },
      { label: "  deal (wrong move) " + fld(d, "name"), right: null, wrong: t ? fld(t[0], "body") : null, only: "wrong" },
    ];
  }),
  // Week 8 engines (2026-09-17).
  undoTest: (span) => objs(span, "rounds").flatMap((r) => {
    const rows = [{ label: "undo " + (fld(r, "caption") ?? "").slice(0, 40), right: fld(r, "why"), wrong: null, only: "right" }];
    for (const c of objs(r, "cards")) if (!flag(c, "isTrue")) rows.push({ label: "  fib " + (fld(c, "text") ?? "").slice(0, 40), right: null, wrong: fld(c, "whyWrong"), only: "wrong" });
    return rows;
  }),
  askRing: (span) => objs(span, "rounds").flatMap((r) => {
    // the round's own why sits after its friends array, so read it with the friends stripped out
    const base = r.replace(/friends:\s*\[[\s\S]*?\n\s{8,}\],?/, "");
    const rows = [{ label: "post " + (fld(base, "caption") ?? "").slice(0, 40), right: fld(base, "why"), wrong: null, only: "right" }];
    for (const f of objs(r, "friends")) if (fld(f, "answer") === "no") rows.push({ label: "  no from " + fld(f, "name"), right: fld(f, "why"), wrong: fld(f, "whyWrong") });
    return rows;
  }),
  developingTray: (span) => {
    const t = span.match(/teach:\s*\{[\s\S]*?\}/);
    return [{ label: "tray decision (KEEP)", right: fld(span, "why"), wrong: t ? fld(t[0], "body") : null }];
  },
  // Week 9 engines (2026-09-17). Each round's why / whyWrong sit after its
  // minutes or spots array, so read them with that array stripped out.
  flipTheBox: (span) => objs(span, "boxes").map((b) => ({ label: "box " + (fld(b, "name") ?? ""), right: fld(b, "why"), wrong: fld(b, "whyWrong") })),
  testDrive: (span) => objs(span, "rounds").map((r) => {
    const base = r.replace(/minutes:\s*\[[\s\S]*?\n\s{10,}\],?/, "");
    return { label: "price " + (fld(base, "appName") ?? ""), right: fld(base, "why"), wrong: fld(base, "whyWrong") };
  }),
  fourEyes: (span) => objs(span, "rounds").map((r) => {
    const base = r.replace(/spots:\s*\[[\s\S]*?\n\s{10,}\],?/, "");
    return { label: "decide " + (fld(base, "appName") ?? ""), right: fld(base, "why"), wrong: fld(base, "whyWrong") };
  }),
  // Week 11 engines (2026-09-19). The console has no wrong path by design: a
  // mistimed breath is never reported as a child's mistake, so every stone is a
  // right-only row.
  calmConsole: (span) => objs(span, "stones").map((t) => ({
    label: "stone " + (fld(t, "label") ?? ""),
    right: fld(t, "why"),
    wrong: null,
    only: "right",
  })),
  radioRoll: (span) => objs(span, "channels").map((c) =>
    flag(c, "isTeam")
      ? { label: "team " + (fld(c, "label") ?? ""), right: fld(c, "why"), wrong: null, only: "right" }
      : { label: "  no help " + (fld(c, "label") ?? ""), right: null, wrong: fld(c, "explanation"), only: "wrong" },
  ),
  drillRun: (span) => objs(span, "steps").flatMap((s) =>
    objs(s, "options").map((o) =>
      flag(o, "isRight")
        ? { label: "step " + (fld(o, "label") ?? ""), right: fld(o, "why"), wrong: null, only: "right" }
        : { label: "  wrong move " + (fld(o, "label") ?? ""), right: null, wrong: fld(o, "explanation"), only: "wrong" },
    ),
  ),
  // Week 16 engines (2026-09-23). Each item carries both sides: the same tap
  // can be right or wrong depending on what the child called it.
  stickerPeel: (span) => objs(span, "spots").map((s) => ({
    label: "poster " + (fld(s, "place") ?? ""),
    right: fld(s, "why"),
    wrong: fld(s, "explanation"),
  })),
  glassCheck: (span) => objs(span, "doors").map((d) => ({
    label: "door " + (fld(d, "id") ?? ""),
    right: fld(d, "why"),
    wrong: fld(d, "explanation"),
  })),
  keyholeCheck: (span) => objs(span, "doors").map((d) => ({
    label: "door " + (fld(d, "claim") ?? ""),
    right: fld(d, "why"),
    wrong: fld(d, "explanation"),
  })),
  // Week 17 engines (2026-09-23). All four carry BOTH sides on one item: the
  // same tap is right or wrong depending on what the child called it, so a
  // line in the wrong field plays as silence with a perfectly full field.
  ropeLine: (span) => objs(span, "rooms").map((r) => ({
    label: "room " + (fld(r, "name") ?? ""),
    right: fld(r, "why"),
    wrong: fld(r, "explanation"),
  })),
  frostMirror: (span) => objs(span, "panes").map((p) => ({
    label: "pane " + (fld(p, "label") ?? ""),
    right: fld(p, "why"),
    wrong: fld(p, "explanation"),
  })),
  draftScrub: (span) => objs(span, "lines").map((l) => ({
    label: "line " + (fld(l, "id") ?? ""),
    right: fld(l, "why"),
    wrong: fld(l, "explanation"),
  })),
  // The Friend Panner judges a whole SCOOP, not a pebble: the child commits
  // several picks at once and the tip is the only judged moment, so the
  // spoken pair lives on the scoop.
  friendPanner: (span) => objs(span, "scoops").map((c) => ({
    label: "scoop " + (fld(c, "label") ?? ""),
    right: fld(c, "why"),
    wrong: fld(c, "explanation"),
  })),
  // Week 18 engines (2026-09-23).
  // PRE-EXISTING GAP, closed 2026-09-23 while building Week 18: these three
  // engines were never audited, so their screens reported clean in Weeks 14,
  // 16 and 18 while being checked by nothing at all. HookSort carries BOTH
  // sides on one item; ReplyCards and ButtonHunt speak exactly ONE side per
  // option, so a line in the wrong field is silent with a perfectly full
  // field.
  hookSort: (span) => objs(span, "items").map((it) => ({
    label: "item " + (fld(it, "id") ?? ""),
    right: fld(it, "why"),
    wrong: fld(it, "explanation"),
  })),
  // ReplyCards: a SAFE pick speaks `why` only, a RISKY pick `explanation`
  // only (ReplyCards.tsx, the per-branch note in its header).
  replyCards: (span) => objs(span, "rounds").flatMap((r) =>
    objs(r, "replies").map((o) =>
      flag(o, "isSafe")
        ? { label: "reply " + (fld(o, "text") ?? ""), right: fld(o, "why"), wrong: null, only: "right" }
        : { label: "  risky reply " + (fld(o, "text") ?? ""), right: null, wrong: fld(o, "explanation"), only: "wrong" },
    ),
  ),
  // ButtonHunt: only the WRONG side ever speaks. Every button's `note` is
  // read out when it is tapped at the wrong moment (ButtonHunt.tsx sets it as
  // the WrongAnswerPanel explanation), including a target tapped out of turn,
  // so every button needs one.
  buttonHunt: (span) => objs(span, "buttons").map((b) => ({
    label: "  button " + (fld(b, "label") ?? ""),
    right: null,
    wrong: fld(b, "note"),
    only: "wrong",
  })),
  // Week 19 engines (2026-09-23). ExplainIt and SpeakUp speak exactly ONE
  // side per option: the good one speaks `why`, the others `explanation`,
  // so a line in the wrong field is silent with a perfectly full field.
  explainIt: (span) => objs(span, "questions").flatMap((q) =>
    objs(q, "answers").map((o) =>
      flag(o, "good")
        ? { label: "answer " + (fld(o, "id") ?? ""), right: fld(o, "why"), wrong: null, only: "right" }
        : { label: "  clumsy answer " + (fld(o, "id") ?? ""), right: null, wrong: fld(o, "explanation"), only: "wrong" },
    ),
  ),
  speakUp: (span) => objs(span, "scenes").flatMap((sc) =>
    objs(sc, "lines").map((o) =>
      flag(o, "works")
        ? { label: "line " + (fld(o, "id") ?? ""), right: fld(o, "why"), wrong: null, only: "right" }
        : { label: "  other line " + (fld(o, "id") ?? ""), right: null, wrong: fld(o, "explanation"), only: "wrong" },
    ),
  ),
  // The loom carries BOTH sides on one rule.
  // The Encore of Twenty is a watch-then-repeat memory game: there is no
  // per-item verdict to check, because a miss simply replays the sequence
  // slower with the next tile ghosted. Its only spoken lines are the intro
  // and the payoff, which the read-aloud audit covers.
  encoreOfTwenty: () => [],
  hearthLoom: (span) => objs(span, "rules").map((r) => ({
    label: "rule " + (fld(r, "id") ?? ""),
    right: fld(r, "why"),
    wrong: fld(r, "explanation"),
  })),
  whoseIsIt: (span) => objs(span, "things").map((t) => ({
    label: "thing " + (fld(t, "label") ?? ""),
    right: fld(t, "why"),
    wrong: fld(t, "explanation"),
  })),
  // The Log Out sweep is a RITUAL: most taps are not judged at all, and its
  // spoken pair sits on the two committed moments rather than on a card.
  // `lockWhy` and `lookBackWhy` are both spoken on a CORRECT lock (first and
  // final), and `earlyLockExplanation` only on locking over open cards.
  logOutFlick: (span) => [
    {
      label: "the first lock",
      right: fld(span, "lockWhy"),
      wrong: fld(span, "earlyLockExplanation"),
    },
    {
      label: "the look back",
      right: fld(span, "lookBackWhy"),
      wrong: null,
      only: "right",
    },
  ],
  // Week 14 engines (2026-09-22). Each item speaks exactly ONE side, so map it
  // that way: a reason in the wrong field is silent even when the field is full.
  speakerDiary: (span) => objs(span, "entries").flatMap((e) =>
    objs(e, "options").map((o) =>
      flag(o, "isRight")
        ? { label: "stamp " + (fld(o, "label") ?? ""), right: fld(o, "why"), wrong: null, only: "right" }
        : { label: "  wrong stamp " + (fld(o, "label") ?? ""), right: null, wrong: fld(o, "explanation"), only: "wrong" },
    ),
  ),
  lensCheck: (span) => objs(span, "rounds").flatMap((r) =>
    objs(r, "spots").map((sp) =>
      flag(sp, "woke")
        ? { label: "woke " + (fld(sp, "label") ?? ""), right: fld(sp, "why"), wrong: null, only: "right" }
        : { label: "  unchanged " + (fld(sp, "label") ?? ""), right: null, wrong: fld(sp, "explanation"), only: "wrong" },
    ),
  ),
  // Week 13 engines (2026-09-21). The jug and the room are one-sided per item;
  // the plan desk judges the WHOLE plan, so a round carries both sides.
  dayJug: (span) => objs(span, "pours").flatMap((p) =>
    objs(p, "options").map((o) =>
      flag(o, "isRight")
        ? { label: "pour " + (fld(o, "label") ?? ""), right: fld(o, "why"), wrong: null, only: "right" }
        : { label: "  wrong pour " + (fld(o, "label") ?? ""), right: null, wrong: fld(o, "explanation"), only: "wrong" },
    ),
  ),
  setTheDial: (span) => objs(span, "rounds").map((r) => ({
    label: "plan " + (fld(r, "id") ?? ""),
    right: fld(r, "why"),
    wrong: fld(r, "explanation"),
  })),
  // NightFall speaks `why` only on a thing that goes out and `explanation`
  // only on one that stays, so each thing carries exactly one side. Mapping
  // both hid an empty teach on every "stays" thing behind a filled `why`.
  nightFall: (span) => objs(span, "things").map((t) =>
    flag(t, "moveOut")
      ? { label: "out " + (fld(t, "label") ?? ""), right: fld(t, "why"), wrong: null, only: "right" }
      : { label: "  stays " + (fld(t, "label") ?? ""), right: null, wrong: fld(t, "explanation"), only: "wrong" },
  ),
  // Week 12 engines (2026-09-19). Track Back and the Trail Planner both put
  // three uniform cards up per round; the Future Mirror is a two-way call, so
  // each post carries both sides (PROUD and RUB IT OUT are the same two taps).
  trackBack: (span) => objs(span, "prints").flatMap((p) =>
    objs(p, "options").map((o) =>
      flag(o, "isRight")
        ? { label: "track " + (fld(o, "label") ?? ""), right: fld(o, "why"), wrong: null, only: "right" }
        : { label: "  wrong read " + (fld(o, "label") ?? ""), right: null, wrong: fld(o, "explanation"), only: "wrong" },
    ),
  ),
  futureMirror: (span) => objs(span, "posts").map((p) => ({
    label: "post " + (fld(p, "id") ?? ""),
    right: fld(p, "why"),
    wrong: fld(p, "explanation"),
  })),
  trailPlanner: (span) => objs(span, "stops").flatMap((t) =>
    objs(t, "options").map((o) =>
      flag(o, "isRight")
        ? { label: "move " + (fld(o, "label") ?? ""), right: fld(o, "why"), wrong: null, only: "right" }
        : { label: "  wrong move " + (fld(o, "label") ?? ""), right: null, wrong: fld(o, "explanation"), only: "wrong" },
    ),
  ),
  // Week 10 engines (2026-09-17). Each item carries both sides: the grip / the
  // right source / the named want / the child's own card speak `why` on a
  // correct tap, and every other token speaks its `explanation` on a wrong one.
  climbOut: (span) => objs(span, "rungs").flatMap((r) =>
    objs(r, "tokens").map((t) =>
      flag(t, "isGrip")
        ? { label: "grip " + (fld(t, "label") ?? ""), right: fld(t, "why"), wrong: null, only: "right" }
        : { label: "  bait " + (fld(t, "label") ?? ""), right: null, wrong: fld(t, "explanation"), only: "wrong" },
    ),
  ),
  whoKnows: (span) => objs(span, "rounds").flatMap((r) =>
    objs(r, "options").map((o) =>
      flag(o, "isRight")
        ? { label: "source " + (fld(o, "label") ?? ""), right: fld(o, "why"), wrong: null, only: "right" }
        : { label: "  wrong source " + (fld(o, "label") ?? ""), right: null, wrong: fld(o, "explanation"), only: "wrong" },
    ),
  ),
  commentPond: (span) => objs(span, "comments").map((c) => ({
    label: "comment " + (fld(c, "author") ?? ""),
    right: fld(c, "why"),
    wrong: fld(c, "explanation"),
  })),
  pausePower: (span) => objs(span, "rounds").flatMap((r) =>
    objs(r, "cards").map((c) =>
      flag(c, "isMine")
        ? { label: "my choice " + (fld(c, "label") ?? ""), right: fld(c, "why"), wrong: null, only: "right" }
        : { label: "  belt's pick " + (fld(c, "label") ?? ""), right: null, wrong: fld(c, "explanation"), only: "wrong" },
    ),
  ),
  // Week 6 engines (2026-09-16).
  chatFixer: (span) => objs(span, "messages").flatMap((m) => {
    // The message's own why / whyWrong live outside the chips array (a safe chip
    // carries an empty whyWrong that is never spoken), so read them with the
    // chips stripped out.
    const base = m.replace(/chips:\s*\[[\s\S]*?\],?/, "");
    const rows = [{ label: "message " + fld(base, "id"), right: fld(base, "why"), wrong: fld(base, "whyWrong") }];
    for (const c of objs(m, "chips")) if (!flag(c, "isSafe")) rows.push({ label: "  chip " + fld(c, "text"), right: null, wrong: fld(c, "whyWrong"), only: "wrong" });
    return rows;
  }),
  lobbyDoors: (span) => {
    const rows = objs(span, "waves").flatMap((w) => objs(w, "players").map((p) => ({ label: (flag(p, "hasBadge") ? "badge " : "no-badge ") + fld(p, "name"), right: fld(p, "why"), wrong: fld(p, "whyWrong") })));
    const t = span.match(/toggleCard:\s*\{[\s\S]*?\}/);
    if (t) rows.push({ label: "settings card", right: fld(t[0], "why"), wrong: null, only: "right" });
    return rows;
  },
  guardCount: (span) => objs(span, "rounds").map((r) => ({ label: (fld(r, "prompt") ?? "").slice(0, 50), right: fld(r, "why"), wrong: fld(r, "whyWrong") })),
  powerPanel: (span) => objs(span, "rounds").flatMap((r) => {
    const rows = [{ label: (fld(r, "prompt") ?? "").slice(0, 50), right: fld(r, "why"), wrong: null, only: "right" }];
    const st = r.match(/stepTeach:\s*\[\s*"((?:[^"\\]|\\.)*)"\s*,\s*"((?:[^"\\]|\\.)*)"/);
    if (st) { rows.push({ label: "  skipped step 1", right: null, wrong: st[1], only: "wrong" }); rows.push({ label: "  skipped step 2", right: null, wrong: st[2], only: "wrong" }); }
    for (const b of objs(r, "buttons")) if (!/\bstep:/.test(b)) rows.push({ label: "  decoy " + fld(b, "label"), right: null, wrong: fld(b, "note"), only: "wrong" });
    return rows;
  }),
  signature: (span) => [{ label: "mechanic " + fld(span, "mechanic"), right: "(component: claim.fact)", wrong: "(component: nudge)" }],
  bossBattle: () => [{ label: "QuizBoss", right: "(teachOnWrong.explanation)", wrong: "(teachOnWrong.explanation)" }],
};

let manifest = null;
try { manifest = JSON.parse(readFileSync("public/audio/voice/manifest.json", "utf8")); } catch { /* none yet */ }
const recorded = new Set((manifest?.entries ?? []).map((e) => e.text));
const isRecorded = (t) => recorded.has(t.replace(/\s+/g, " ").trim());

let missing = 0, unrecorded = 0, items = 0;
for (const { p, title } of FILES) {
  if (!existsSync(p)) continue;
  const src = readFileSync(p, "utf8");
  // An extension file has no `screens: [` list: scan it from the top.
  const start = Math.max(0, src.indexOf("  screens: ["));
  const starts = [...src.slice(start).matchAll(/^\s*\{?\s*type:\s*"([a-zA-Z]+)"/gm)].map((m) => ({ t: m[1], o: start + m.index }));
  console.log(`\n=== ${title} · spoken verdicts`);
  starts.forEach((st, i) => {
    const fn = ENGINES[st.t]; if (!fn) return;
    const span = src.slice(st.o, i + 1 < starts.length ? starts[i + 1].o : src.length);
    const rows = fn(span);
    console.log(`\n[${i}] ${st.t}`);
    for (const r of rows) {
      items++;
      const cell = (txt, kind) => {
        if (txt === "n/a") return "n/a";
        if (r.only && r.only !== kind) return "·";
        // An EMPTY field is missing, not merely unrecorded. Week 14 shipped
        // four Hook Sort items with why:"" and the real sentence parked in
        // explanation, so a correct answer got "That’s right!" and then
        // silence. The audit called that clean for two weeks because it only
        // checked whether the key existed.
        if (txt == null || txt.trim() === "") { missing++; return "MISSING (lead only)"; }
        if (txt.startsWith("(")) return txt;
        pairs.set(`${kind}::${txt}`, { verdict: kind, why: txt });
        const rec = isRecorded(txt) ? "" : (unrecorded++, " [UNRECORDED]");
        return (quiet ? txt.slice(0, 60) : txt) + rec;
      };
      const right = cell(r.right, "right"), wrong = cell(r.wrong, "wrong");
      console.log(`  - ${r.label}`);
      if (right !== "·") console.log(right === "n/a" ? "      right: (silent by design)" : `      right: "That's right!" + ${right}`);
      if (wrong !== "·") console.log(wrong === "n/a" ? "      wrong: (silent by design)" : `      wrong: "Not quite." + ${wrong}`);
    }
  });
}
console.log(`\n${items} items · ${missing} MISSING reason(s) · ${unrecorded} unrecorded text(s)`);
if (pairsJson) printLine(JSON.stringify([...pairs.values()]));
if (strict && missing) process.exit(1);
