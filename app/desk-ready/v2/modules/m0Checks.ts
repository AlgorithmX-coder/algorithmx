/* Module 0 Do-it checks. Pure functions of the simulator's event log, so
 * every one is unit-tested (m0Checks.test.ts), including the tester's exact
 * lenient cases from v1, which must now FAIL with a reason that says
 * precisely what is wrong (docs/desk-ready/v2-module-spec.md section 6).
 *
 * The rules for the whole course:
 *   - "Type this exactly" means exactly: small and capital letters, spaces
 *     and punctuation. Only spaces (and line breaks) at the very start or
 *     end are ignored.
 *   - A step passes only when the asked-for SEQUENCE happened.
 *   - A file name must match exactly, date included, in the right folder.
 *   - Where case genuinely does not matter in real life (searching for a
 *     file), any case is accepted and the learner is told so. */

import { type CheckResult, type StepCtx, type StepEvent, fail, lastPart, normPath, pass, pending } from "../shell/sim";

/* ── plain-words helpers ───────────────────────────────────────────── */

const ORD = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];

/** How a single character reads aloud in a reason. */
export function sayChar(c: string): string {
  if (c === " ") return "a space";
  if (c === ".") return "a full stop";
  if (c === ",") return "a comma";
  if (c === "@") return "the @ sign";
  if (c === "?") return "a question mark";
  if (c === "-") return "a dash";
  if (c === "'") return "an apostrophe";
  if (c === "\n") return "a new line";
  if (/[0-9]/.test(c)) return `the number ${c}`;
  if (/[a-z]/.test(c)) return `a small ${c}`;
  if (/[A-Z]/.test(c)) return `a capital ${c}`;
  return `"${c}"`;
}

/** Trim only what the learner cannot see mattering: spaces and line breaks at the ends. */
export function trimEnds(s: string): string {
  return s.replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, "");
}

/** The word (split on spaces, dots, @ and dashes) around position i. */
function wordAt(s: string, i: number): string {
  const sep = /[ .@,\-]/;
  let a = i;
  let b = i;
  while (a > 0 && !sep.test(s[a - 1])) a--;
  while (b < s.length && !sep.test(s[b])) b++;
  return s.slice(a, b);
}

/** Up to the last few characters before position i, for "after ..." context. */
function before(s: string, i: number): string {
  return s.slice(Math.max(0, i - 6), i);
}

/**
 * Compare what was typed with what was asked for, exactly. Returns null when
 * they match (ignoring spaces at the very start or end), otherwise one plain
 * sentence or two saying precisely what differs.
 */
export function exactReason(want: string, typedRaw: string): string | null {
  const typed = trimEnds(typedRaw);
  if (typed === want) return null;
  if (typed === "") return `The box is empty. Type: ${want}`;

  /* Only small and capital letters differ. */
  if (typed.toLowerCase() === want.toLowerCase() && typed.length === want.length) {
    const wrong: number[] = [];
    for (let i = 0; i < want.length; i++) if (typed[i] !== want[i]) wrong.push(i);
    const i = wrong[0];
    const shouldBe = want[i] === want[i].toLowerCase() ? "small" : "capital";
    const where = i === 0 ? "at the start" : `in "${wordAt(typed, i)}"`;
    let r = `Small and capital letters must match exactly. The ${typed[i]} ${where} should be a ${shouldBe} ${want[i]}.`;
    if (wrong.length > 1) {
      const rest = wrong.slice(1).map((j) => typed[j]);
      r += ` ${rest.length === 1 ? "One more letter needs" : `${rest.length} more letters need`} changing too: ${rest.join(", ")}.`;
    }
    if (typed === typed.toUpperCase() && /[A-Z]/.test(typed)) r += " If every letter came out as a capital, Caps Lock is on: press it once to turn it off.";
    return r;
  }

  /* Everything right except the spaces (a phone number typed in one run) */
  if (typed.split(" ").join("") === want.split(" ").join("")) return `Everything is right except the spaces. Put a space exactly where it shows one: ${want}`;
  if (want.startsWith(typed)) return `Not finished yet. After "${before(typed, typed.length)}" it carries on: ${want.slice(typed.length)}`;
  if (typed.startsWith(want)) return `There is something extra at the end: "${typed.slice(want.length)}". Delete it with Backspace.`;

  let i = 0;
  while (i < want.length && i < typed.length && want[i] === typed[i]) i++;
  const ctx = i > 0 ? ` after "${before(want, i)}"` : " at the very start";
  if (typed.slice(i + 1) === want.slice(i)) return `There is an extra character${ctx}: ${sayChar(typed[i])}. Delete it.`;
  if (typed.slice(i) === want.slice(i + 1)) return `Something is missing${ctx}: it needs ${sayChar(want[i])}.`;
  if (typed[i].toLowerCase() === want[i].toLowerCase()) return `${i === 0 ? "The first letter" : `The letter${ctx}`} should be ${sayChar(want[i])}, not ${sayChar(typed[i])}. Small and capital letters must match exactly.`;
  return `${i === 0 ? "It goes wrong at the very start" : `It goes wrong${ctx}`}: it should be ${sayChar(want[i])}, but the box has ${sayChar(typed[i])}.`;
}

/* ── lesson 2: the keyboard ────────────────────────────────────────── */

/** "Type your first name, starting with a capital letter." */
export function firstNameReason(raw: string): string | null {
  const v = trimEnds(raw);
  if (v === "") return "The box is empty. Type your first name.";
  if (/\s/.test(v)) return "Just your first name this time, as one word, with no spaces.";
  if (/[0-9]/.test(v)) return "A name has no numbers in it. Type your first name using letters only.";
  if (!/^[A-Za-z][A-Za-z'-]*$/.test(v)) return "Use letters only. A dash or an apostrophe is fine, as in Anne-Marie or O'Neil.";
  if (v.length > 1 && v === v.toUpperCase()) return "Only the first letter should be a capital. If every letter came out as a capital, Caps Lock is on: press it once to turn it off.";
  if (v[0] !== v[0].toUpperCase()) return `Your name should start with a capital letter: ${v[0].toUpperCase()}${v.slice(1)}. Hold Shift while you press the first letter.`;
  if (v.length < 2) return "That is one letter. Type your whole first name.";
  return null;
}

/** A typing step against the Notepad box: right answer or the exact reason. */
export function textStep(reason: (text: string) => string | null, app = "notepad") {
  return (ctx: StepCtx): CheckResult => {
    const text = lastAppText(ctx.events, app);
    if (text === null) return fail("Nothing has been typed yet. Click inside Notepad, then type.");
    const r = reason(text);
    return r === null ? pass() : fail(r);
  };
}

/** The last text an app's box held, or null when nothing changed it. */
export function lastAppText(events: StepEvent[], app: string): string | null {
  let text: string | null = null;
  for (const e of events) if ((e.type === "typed" || e.type === "undone" || e.type === "redone") && e.app === app) text = e.text;
  return text;
}

/* ── lesson 3: windows (spot the right button) ─────────────────────── */

const BUTTON_SAYS: Record<string, string> = {
  minimised: "Minimise (the line). That hides the window down to the taskbar",
  maximised: "Maximise (the square). That makes the window fill the screen",
  restored: "Restore (the two squares). That shrinks the window back down",
  closed: "Close (the X). That shuts the window",
};

const APP_NAME: Record<string, string> = { explorer: "File Explorer", notepad: "Notepad", recycle: "the Recycle Bin" };
export const appName = (a: string) => APP_NAME[a] ?? a;

export type WindowWant = "opened" | "maximised" | "minimised" | "closed" | "focused";

/**
 * A window step: passes when `want` happens to `app`. Pressing a different
 * caption button on that window, or doing it to the wrong window, fails
 * with a reason that names the button actually pressed and how to recover.
 */
export function windowStep(app: string, want: WindowWant, recover?: Partial<Record<string, string>>) {
  return (ctx: StepCtx): CheckResult => {
    let result: CheckResult = pending();
    for (const e of ctx.events) {
      if (e.type === "keyPressed" || e.type === "other" || e.type === "typed" || e.type === "selected") continue;
      if (!("app" in e)) continue;
      const hit = e.app === app && (e.type === want || (want === "focused" && (e.type === "restored" || e.type === "opened")));
      if (hit) return pass();
      if (e.app === app && e.type in BUTTON_SAYS) {
        const fix = recover?.[e.type] ?? (e.type === "closed" ? `Open ${appName(app)} again from the taskbar, then try again.` : e.type === "minimised" ? `Click ${appName(app)} on the taskbar to bring it back, then try again.` : e.type === "maximised" ? "Press the same square again to shrink it back, then try again." : "Then try again.");
        result = fail(`You pressed ${BUTTON_SAYS[e.type]}. ${fix}`);
      } else if (e.app !== app && (e.type === want || e.type in BUTTON_SAYS)) {
        result = fail(`That was ${appName(e.app)}. This step is about ${appName(app)}.`);
      }
    }
    return result;
  };
}

/* ── lesson 1: the mouse, on the desktop ───────────────────────────── */

/** "Click once on X to select it." */
export function selectStep(name: string) {
  return (ctx: StepCtx): CheckResult => {
    let r: CheckResult = pending();
    for (const e of ctx.events) {
      if (e.type === "selected") {
        if (e.name === name) return pass();
        r = fail(`That is ${e.name}. Click ${name} instead.`);
      }
    }
    return r;
  };
}

/** "Double-click X to open it." A single click is not a mistake, just not yet. */
export function openStep(name: string) {
  return (ctx: StepCtx): CheckResult => {
    let r: CheckResult = pending();
    for (const e of ctx.events) {
      if (e.type === "opened") {
        const n = e.name ?? (e.path ? lastPart(e.path) : "");
        if (n === name || n.replace(/\.[a-z0-9]+$/i, "") === name.replace(/\.[a-z0-9]+$/i, "")) return pass();
        r = fail(`That opened ${n || appName(e.app)}. Close it with the X, then double-click ${name}.`);
      } else if (e.type === "selected" && e.name === name && r.status === "pending") {
        r = pending(`One click selects ${name}. To open it, click twice, quickly, without moving the mouse.`);
      }
    }
    return r;
  };
}

/** "Drag `item` onto the `folder` folder." */
export function moveStep(item: string, folder: string) {
  return (ctx: StepCtx): CheckResult => {
    let r: CheckResult = pending();
    for (const e of ctx.events) {
      if (e.type !== "moved") continue;
      if (e.name === item && lastPart(e.to) === folder) return pass();
      if (e.name !== item) r = fail(`You moved ${e.name}. This step is about ${item}. Drag ${e.name} back out if you like, then drag ${item} onto ${folder}.`);
      else r = fail(`${item} went into ${lastPart(e.to) || "another place"}, not ${folder}. Open ${lastPart(e.to) || "it"}, drag it back to the desktop, and try again.`);
    }
    return r;
  };
}

/** "Right-click X to see its menu." */
export function rightClickStep(name: string) {
  return (ctx: StepCtx): CheckResult => {
    let r: CheckResult = pending();
    for (const e of ctx.events) {
      if (e.type !== "contextMenu") continue;
      if (e.target === name) return pass();
      r = fail(`That menu is for ${e.target || "the desktop"}. Press Esc to close it, then right-click ${name}.`);
    }
    return r;
  };
}

/* ── lesson 4: copy, paste and undo ────────────────────────────────── */

/**
 * "Copy Order 5520 from the email and paste it after 'Order number:'."
 * Passes only when the exact words were copied (not typed) and pasted into
 * the right place.
 */
export function copyPasteStep(seedText: string, want: string, after: string) {
  return (ctx: StepCtx): CheckResult => {
    let copied: string | null = null;
    let pastedOnce = false;
    let typedOver = false;
    for (let i = 0; i < ctx.events.length; i++) {
      const e = ctx.events[i];
      if (e.type === "copied" || e.type === "cut") copied = e.text;
      if (e.type === "pasted" && e.app === "notepad") pastedOnce = true;
      /* a paste arrives as "typed" (the whole box) then "pasted": only a
       * change NOT followed by "pasted" was typed by hand */
      const next = ctx.events[i + 1];
      const byPaste = next?.type === "pasted";
      if (e.type === "typed" && e.app === "notepad" && !byPaste && !pastedOnce && trimEnds(e.text).endsWith(want) && !seedText.endsWith(want)) typedOver = true;
    }
    const text = lastAppText(ctx.events, "notepad") ?? seedText;
    const goal = trimEnds(seedText) + " " + want;
    const done = trimEnds(text) === goal || trimEnds(text) === trimEnds(seedText) + want;
    if (typedOver && !pastedOnce) return fail(`You typed it. That works, but this step is about copying: delete what you typed, then copy ${want} from the email and paste it.`);
    if (!pastedOnce) {
      if (copied === null) return pending();
      if (trimEnds(copied) !== want) return fail(`You copied "${trimEnds(copied)}". Select just ${want}: press and hold just before the O of Order, drag to the end of ${want.split(" ").pop()}, let go, then copy again.`);
      return pending(`Copied. Now click at the end of the line that says "${after}", and paste.`);
    }
    if (copied === null) return fail("Something was pasted, but nothing from the email was copied first. Select Order 5520, copy it, then paste.");
    if (trimEnds(copied) !== want) return fail(`What you pasted was "${trimEnds(copied)}". Undo the paste with Ctrl and Z, select just ${want}, copy it, then paste again.`);
    if (done) return pass();
    return fail(`It went in the wrong place. Undo it with Ctrl and Z, click at the very end of the line that says "${after}", then paste again.`);
  };
}

/**
 * "Type oops, then undo it." The box must have held exactly `oops`, then
 * undo (Ctrl+Z, or right-click and Undo) must have taken it away. Undo on an
 * empty box, or after typing something else, does not count and says why.
 */
export function oopsUndoStep(word = "oops") {
  return (ctx: StepCtx): CheckResult => {
    let text = "";
    let held = false; // the box has held exactly `word` since the last reset
    let result: CheckResult = pending();
    for (const e of ctx.events) {
      if (!("app" in e) || e.app !== "notepad") continue;
      if (e.type === "typed") {
        const was = text;
        text = e.text;
        if (text === word) held = true;
        if (was !== "" && text === "" && held) result = fail(`You took ${word} away with Backspace. That works, but this step is about undo: type ${word} again, then hold Ctrl and press Z.`);
        else if (text !== "") result = pending();
        continue;
      }
      if (e.type === "undone") {
        const was = text;
        text = e.text;
        if (was === "") {
          result = fail(`Undo had nothing to take back, because the box was empty. Type ${word} first, then undo it.`);
        } else if (held && text === "") {
          return pass();
        } else if (held && word.startsWith(text)) {
          result = pending(`Undo took back part of it. Press Ctrl and Z again until ${word} has gone.`);
        } else if (held && text.includes(word)) {
          result = pending(`Undo took back your last change, but ${word} is still there. Press Ctrl and Z again.`);
        } else if (was.toLowerCase() === word && was !== word) {
          result = fail(`The box said "${was}". It should be ${word}, all in small letters. Type ${word}, then undo it.`);
        } else {
          result = fail(`You typed "${was}", not ${word}. Undo only counts here once the box says exactly ${word}. Type ${word}, then hold Ctrl and press Z.`);
        }
      }
    }
    return result;
  };
}

/**
 * "Delete the word X, then bring it back with undo." The word must have been
 * removed, and then undo (not retyping) must have put the text back exactly.
 */
export function deleteThenUndoStep(seedText: string, word: string) {
  return (ctx: StepCtx): CheckResult => {
    let text = seedText;
    let removed = false;
    let result: CheckResult = pending();
    for (const e of ctx.events) {
      if (e.type === "cut") {
        if (e.text.includes(word)) removed = true;
        continue;
      }
      if (!("app" in e) || e.app !== "notepad") continue;
      if (e.type === "typed") {
        const was = text;
        text = e.text;
        if (!text.includes(word)) {
          removed = true;
          result = pending(`Gone. Now bring ${word} back: hold Ctrl and press Z.`);
        } else if (removed && text === seedText && was !== seedText) {
          result = fail(`You typed ${word} back in. That works, but this step is about undo. Delete ${word} again, then hold Ctrl and press Z.`);
          removed = false;
        } else if (text !== seedText) {
          result = pending(`Only ${word} should go. Press Ctrl and Z until the sentence is back as it was, then select just ${word}.`);
        }
        continue;
      }
      if (e.type === "undone") {
        text = e.text;
        if (!removed) result = fail(`Undo had nothing to take back yet. First select the word ${word} and press Delete.`);
        else if (text === seedText) return pass();
        else if (!text.includes(word)) result = pending("Undo took back part of it. Press Ctrl and Z again.");
        else result = pending("Nearly. Press Ctrl and Z again until the sentence is back exactly as it was.");
      }
    }
    return result;
  };
}

/* ── lesson 5: saving and finding ──────────────────────────────────── */

const DATE = /^\d{1,2}-\d{1,2}-\d{4}$/;

/** Why a file name is not the asked-for one, word by word. Null if it matches. */
export function fileNameReason(want: string, gotRaw: string): string | null {
  const got = trimEnds(gotRaw).replace(/\.(txt|docx|xlsx|pdf)$/i, "");
  if (got === want) return null;
  if (got === "" ) return `The file has no name. Type ${want} in the File name box.`;
  const w = want.split(" ");
  const g = got.split(/ +/);
  const reasons: string[] = [];
  if (/^(untitled|book\d*|document\d*|\*?untitled)$/i.test(got)) return `It was saved as "${got}", the name the computer made up. Type ${want} in the File name box instead.`;
  for (let i = 0; i < Math.max(w.length, g.length); i++) {
    const a = w[i];
    const b = g[i];
    if (a === b) continue;
    if (a === undefined) {
      reasons.push(`There is something extra on the end: "${g.slice(i).join(" ")}".`);
      break;
    }
    if (b === undefined) {
      reasons.push(`Something is missing from the end: ${w.slice(i).join(" ")}.`);
      break;
    }
    if (DATE.test(a)) {
      reasons.push(DATE.test(b) ? `The date should be ${a}, not ${b}.` : `The date should be ${a}, written with dashes: ${a}.`);
      continue;
    }
    if (a.toLowerCase() === b.toLowerCase()) {
      const caps = [...b].filter((c, j) => c !== a[j]);
      reasons.push(`${a} should be written ${a}, with ${a[0] === a[0].toUpperCase() ? `only a capital ${a[0]}` : "small letters"}: you typed ${b}${caps.length ? ` (${caps.join(", ")} should be small)` : ""}.`);
      continue;
    }
    reasons.push(`Where it should say ${a}, it says ${b}.`);
  }
  if (reasons.length === 0) reasons.push(exactReason(want, got) ?? "The name does not match.");
  return `The name should be exactly ${want}. ${reasons.join(" ")}`;
}

/** "Save it as NAME in the FOLDER folder." Reads the last saved event. */
export function saveAsStep(want: string, folderPath: string) {
  const folder = normPath(folderPath);
  return (ctx: StepCtx): CheckResult => {
    let last: Extract<StepEvent, { type: "saved" }> | null = null;
    for (const e of ctx.events) if (e.type === "saved") last = e;
    if (!last) return pending();
    return saveReason(want, folder, last.path, last.name);
  };
}

/** The verdict on one save, folder and name both checked. Exported for tests. */
export function saveReason(want: string, folderPath: string, path: string, name: string): CheckResult {
  const folder = normPath(folderPath);
  const reasons: string[] = [];
  const nameR = fileNameReason(want, name);
  if (nameR) reasons.push(nameR);
  const p = normPath(path);
  const okFolder = p === folder || p.endsWith("/" + folder);
  if (!okFolder) reasons.push(`It was saved in ${p ? p.split("/").join(" > ") : "the wrong place"}. It belongs in the ${lastPart(folder)} folder, inside ${folder.split("/").slice(0, -1).join(" > ") || "Documents"}.`);
  if (reasons.length === 0) return pass();
  return fail(`${reasons.join(" ")} Save it again with File, then Save as.`);
}

/** "Find FILE and open it." Search accepts any case, and says so. */
export function findFileStep(want: string) {
  const base = want.replace(/\.[a-z0-9]+$/i, "");
  return (ctx: StepCtx): CheckResult => {
    let searched = false;
    let r: CheckResult = pending();
    for (const e of ctx.events) {
      if (e.type === "searched" && e.query.trim() !== "") searched = true;
      if (e.type === "opened") {
        const n = e.name ?? (e.path ? lastPart(e.path) : "");
        if (!n) continue;
        if (n === want || n.replace(/\.[a-z0-9]+$/i, "") === base) {
          return pass(searched ? "Search does not mind small or capital letters, so typing invoice 4420 finds Invoice 4420 too. That is how the real Windows search works." : undefined);
        }
        if (/\.[a-z0-9]+$/i.test(n)) r = fail(`That is ${n}. Close it with the X and look for ${base}.`);
      }
    }
    return r;
  };
}

/* ── order the steps ───────────────────────────────────────────────── */

/** "Put these steps in order." Says which one is out of place, not the answer. */
export function orderReason(want: string[], got: string[]): string | null {
  if (want.length === got.length && want.every((w, i) => got[i] === w)) return null;
  const i = want.findIndex((w, j) => got[j] !== w);
  const wantAt = want.indexOf(got[i]);
  return `"${got[i]}" is not number ${i + 1}. It comes ${wantAt > i ? "later" : "earlier"}. Think about what you need to do before it.`;
}

/* ── lesson 6: typing practice ─────────────────────────────────────── */

/** Words a minute, by the standard measure: five characters is one word. */
export function wordsPerMinute(chars: number, ms: number): number {
  if (chars <= 0 || ms <= 0) return 0;
  return Math.round(chars / 5 / Math.max(ms / 60000, 1 / 60));
}

/** Share of characters in the right place, 0 to 1. */
export function accuracy(want: string, typed: string): number {
  const t = trimEnds(typed);
  if (!want.length) return 0;
  let same = 0;
  for (let i = 0; i < Math.min(want.length, t.length); i++) if (want[i] === t[i]) same++;
  return same / Math.max(want.length, t.length);
}

/** Speed for a typing step, from the first to the last change in Notepad. */
export function typingSpeed(events: StepEvent[]): { wpm: number; chars: number } {
  const typed = events.filter((e): e is Extract<StepEvent, { type: "typed" }> => e.type === "typed" && e.app === "notepad");
  if (typed.length < 2) return { wpm: 0, chars: typed[0]?.text.length ?? 0 };
  const chars = trimEnds(typed[typed.length - 1].text).length;
  return { wpm: wordsPerMinute(chars, typed[typed.length - 1].t - typed[0].t), chars };
}

/** A typing-practice sentence: exact, and the pass note carries the speed. */
export function sentenceStep(want: string) {
  return (ctx: StepCtx): CheckResult => {
    const text = lastAppText(ctx.events, "notepad");
    if (text === null) return fail("Nothing has been typed yet. Click inside Notepad, then type the sentence.");
    const r = exactReason(want, text);
    if (r) return fail(r);
    const { wpm } = typingSpeed(ctx.events);
    return pass(wpm > 0 ? `About ${wpm} words a minute on that one.` : undefined);
  };
}
