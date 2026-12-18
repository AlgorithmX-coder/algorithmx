/* Module 2 Do-it checks: real work emails, written in the practice Outlook
 * and judged on what was actually sent.
 *
 * Writing is open-ended, so these never ask for exact wording. They judge
 * the things that make a work email work: the right people (exactly), the
 * right button on the right email, a subject that names the thing and its
 * specifics, a greeting that fits the reader, the facts from the job
 * (numbers, dates and names matched exactly), a clear ask, a sign-off with
 * the learner's own name, no shouting or blame, a sensible length, and, in
 * Lesson 4, the signature that really went out with it.
 *
 * Pure functions of the events since the step began (StepCtx.raw) and the
 * mailbox as it is now (StepCtx.mail). Never the page. Every rule is
 * unit-tested in m2Checks.test.ts with the careless tester's attempts and
 * with good emails in several natural wordings, so a polite, correct email
 * in a person's own words passes. */

import { type CheckResult, type StepCtx, fail, pass, pending } from "../shell/sim";
import { sigsOf, type MailState } from "../win11/outlook/mail";
import type { SendPreview } from "../win11/types";
import { ADDR, andList, asSent, heldSay, lastHeld, modeReason, of, sentReason, WHO, type ComposeSpec, type Mode, type Sent } from "./m1Checks";

/* ── reading a message ─────────────────────────────────────────────── */

const norm = (s: string) => s.replace(/\r\n/g, "\n");
/** The non-empty lines of what the learner typed. */
export const linesOf = (own: string) =>
  norm(own)
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
export const wordsOf = (t: string) => t.split(/\s+/).filter((w) => /[a-z0-9]/i.test(w));

const GREET_WORD = /^(good\s+(morning|afternoon|evening)|hey\s+there|hi\s+there|hello\s+there|morning|afternoon|evening|hello|hiya|hi|hey|dear|yo|alright|howdy|greetings|sup)\b/i;
const CASUAL_GREET = /^(hey|hiya|yo|alright|howdy|sup|hey there)$/i;

export interface Greeting {
  /** The greeting word as written: "Hi", "Dear", "Good morning". */
  word: string;
  /** What follows it, up to the comma or the end of the line: "Priya", "Ms Sharma", "everyone". */
  name: string;
  /** The whole first line. */
  line: string;
}

/** The greeting on the first line, or null when the email starts straight in. */
export function greetingOf(own: string): Greeting | null {
  const line = linesOf(own)[0] ?? "";
  const m = GREET_WORD.exec(line);
  if (!m) return null;
  const rest = line.slice(m[0].length).replace(/^[\s,!.:-]+/, "");
  /* the name runs to the first comma, full stop or ! (or three words, for "Hi Priya yes he is") */
  const cut = rest.split(/[,.!?:;\n]/)[0].trim();
  const name = line.slice(m[0].length).trim().startsWith(",") ? "" : cut.split(/\s+/).slice(0, 4).join(" ");
  return { word: m[0].replace(/\s+/g, " "), name, line };
}

const SIGNOFF_WORDS =
  "kind(?:est)?\\s+regards|best\\s+regards|warm(?:est)?\\s+regards|many\\s+thanks|thanks\\s+again|thanks\\s+very\\s+much|thanks\\s+so\\s+much|thank\\s+you(?:\\s+(?:very|so)\\s+much)?|with\\s+thanks|best\\s+wishes|all\\s+the\\s+best|yours\\s+sincerely|yours\\s+faithfully|regards|thanks|cheers|best|speak\\s+soon|talk\\s+soon|take\\s+care|lots\\s+of\\s+love|love|ta|cya|see\\s+ya|laters?";
const SIGNOFF_START = new RegExp(`^(${SIGNOFF_WORDS})\\b`, "i");
const PERSONAL = /^(love|lots of love)\b|\bx{2,}\b|(^|\s)x$|\b(hugs|kisses)\b/i;
const CASUAL_OFF = /^(ta|cya|see ya|laters?)\b|\bmate\b/i;
const ME_NAME = /^jordan(\s+miles)?[\s.!,]*$/i;
/** A name after a sign-off ("Jordan", "Dave"), not more words of a sentence ("for checking"). */
const isName = (x: string) => /^[A-Z]/.test(x) && !/^(for|so|again|very|you|in|to|a|all|much|once|everyone|both)\b/i.test(x);

export interface SignOff {
  /** The sign-off phrase ("Kind regards"), or "" when only a name ends it. */
  phrase: string;
  /** The name it is signed with ("Jordan"), or "" for none. */
  name: string;
}

/** How the email ends: the sign-off phrase and the name under (or after) it. */
export function signOffOf(own: string): SignOff | null {
  const ls = linesOf(own);
  if (!ls.length) return null;
  const last = ls[ls.length - 1];
  const prev = ls.length > 1 ? ls[ls.length - 2] : "";
  /* "Thanks, Jordan" on one line */
  const one = new RegExp(`^(${SIGNOFF_WORDS})[\\s,.!]+([a-z][a-z'-]*(?:\\s+[a-z][a-z'-]*)?)[\\s.!x]*$`, "i").exec(last);
  if (one && ls.length > 1 && isName(one[2])) return { phrase: one[1], name: one[2] };
  /* a short last line that is a name, under a sign-off line */
  const nameLine = (/^[A-Z][a-z'-]*(\s+[A-Z][a-z'-]*)?[\s.!x]*$/.test(last) || ME_NAME.test(last)) && !SIGNOFF_START.test(last);
  if (nameLine) {
    const p = SIGNOFF_START.exec(prev);
    const name = last.replace(/[\s.!]+$/, "").replace(/\s+x+$/i, "").trim();
    if (p || ME_NAME.test(last)) return { phrase: p ? p[1] : "", name };
  }
  /* "... Thanks, Jordan" at the end of the last line */
  const tail = new RegExp(`\\b(${SIGNOFF_WORDS})[\\s,.!]+(jordan(?:\\s+miles)?)[\\s.!]*$`, "i").exec(last);
  if (tail) return { phrase: tail[1], name: tail[2] };
  /* a sign-off as the last line, with no name under it */
  const bare = new RegExp(`^(${SIGNOFF_WORDS})[\\s,.!x]*$`, "i").exec(last);
  if (bare) return { phrase: bare[1], name: "" };
  return null;
}

/* ── the people a greeting can name ────────────────────────────────── */

/** First names of everyone in Jordan's world, to spot a greeting to the wrong person. */
const KNOWN_FIRST = ["Priya", "Sarah", "Daniel", "Emma", "Tom", "Imran", "Lucy", "Sam", "Dave", "Jordan"];

/** How far apart two words are, in letters (for a misspelt name). */
export function editDistance(a: string, b: string): number {
  const x = a.toLowerCase();
  const y = b.toLowerCase();
  const d = Array.from({ length: x.length + 1 }, (_, i) => [i, ...Array<number>(y.length).fill(0)]);
  for (let j = 1; j <= y.length; j++) d[0][j] = j;
  for (let i = 1; i <= x.length; i++) for (let j = 1; j <= y.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
  return d[x.length][y.length];
}

export type GreetKind =
  /** Someone you know (a colleague, a customer who writes to you): Hi or Dear and their name. */
  | "name"
  /** Someone you have not met: Dear (or Good morning / Hello) and their title and surname, or Dear and their name. */
  | "formal"
  /** A group: Hi everyone, Hello all, Hi team. */
  | "group"
  /** An address with no person's name (orders@...): Hello, Good morning, Dear Sir or Madam. */
  | "noname";

export interface GreetWant {
  kind: GreetKind;
  /** Their first name ("Priya"). */
  first?: string;
  /** Their surname, for "formal" ("Sharma"). */
  last?: string;
  /** "her" / "his" / "their", for the feedback. */
  pron?: "her" | "his" | "their";
  /** Words that may follow the greeting for "noname" (the company's name). */
  org?: string[];
  /** The greeting to suggest: "Hi Priya,". */
  example: string;
  /** Who they are, for the feedback: "Priya Sharma, who has never met you". */
  who: string;
}

const TITLE = /^(ms|mrs|miss|mr|dr|mx)\.?$/i;
const GROUP = /\b(everyone|everybody|all|team|colleagues|folks|both|guys)\b/i;
const SIR_MADAM = /\bsir\b|\bmadam\b/i;

/** Why the greeting does not fit the reader, or null. */
export function greetReason(own: string, w: GreetWant): string | null {
  const g = greetingOf(own);
  const first = linesOf(own)[0] ?? "";
  if (!g) {
    const lead = first.split(/[\s,]+/)[0] ?? "";
    if (w.first && lead.toLowerCase() === w.first.toLowerCase()) return `Starting with just "${lead}," can sound abrupt, even cross. Put a greeting in front of the name: ${w.example}`;
    const start = wordsOf(first).slice(0, 5).join(" ");
    return `Your email starts straight in with "${start}". Start with a greeting on its own line, so it reads as friendly: ${w.example}`;
  }
  const word = g.word.toLowerCase();
  const nameWords = g.name.split(/\s+/).filter(Boolean);
  const named = nameWords.map((x) => x.replace(/[^a-z'-]/gi, ""));
  if (CASUAL_GREET.test(word) || /\b(mate|guys|pal|buddy|hun)\b/i.test(g.name)) {
    const label = CASUAL_GREET.test(word) ? g.word : g.line.split(/[,!]/)[0];
    return `"${label}" is fine with friends, but too casual for work. Start with ${w.example} instead.`;
  }
  if (/!{2,}/.test(g.line.split(",")[0])) return `Leave the exclamation marks off your greeting: they read as shouting. ${w.example} is plenty.`;

  /* a greeting to somebody else: yourself, or another person in the story */
  const other = named.find((n) => KNOWN_FIRST.some((k) => k.toLowerCase() === n.toLowerCase()) && n.toLowerCase() !== (w.first ?? "").toLowerCase());
  if (other && w.kind !== "noname") {
    if (/^jordan$/i.test(other)) return `Your greeting says ${other}, and that is you. This email goes to ${w.who}: ${w.example}`;
    if (w.kind === "group") return `Your greeting says ${other}, but this email goes to everyone. Greet them all: ${w.example}`;
    return `Your greeting says ${other}, but this email goes to ${w.who}. ${w.example}`;
  }

  if (w.kind === "group") {
    if (SIR_MADAM.test(g.name)) return `"Dear Sir or Madam" is far too formal for your own colleagues, and it is for one unknown reader, not a group. Greet them all: ${w.example}`;
    if (!GROUP.test(g.name)) return g.name ? `"${g.word} ${g.name}" speaks to one person, but this goes to everyone. Greet them all: ${w.example}` : `Your greeting has no one in it. This goes to everyone, so greet them all: ${w.example}`;
    if (/\bguys\b/i.test(g.name)) return `"Guys" is too casual for an email to the whole company. Start with ${w.example} instead.`;
    return null;
  }

  if (w.kind === "noname") {
    if (!g.name || /^there$/i.test(g.name) || SIR_MADAM.test(g.name) || GROUP.test(g.name)) return null;
    /* the company's whole name is fine ("Dear Kent Flour Mills"); part of it is a guessed name ("Hi Kent") */
    const nm = g.name.toLowerCase();
    if ((w.org ?? []).some((o) => nm.includes(o.toLowerCase())) || named.every((n) => /^(team|orders|the)$/i.test(n))) return null;
    return `This address has no person's name on it, so do not guess one: "${g.name}" is not someone at ${w.who}. Start with ${w.example}`;
  }

  const fn = (w.first ?? "").toLowerCase();
  const ln = (w.last ?? "").toLowerCase();
  const hasFirst = named.some((n) => n.toLowerCase() === fn);
  const hasLast = named.some((n) => n.toLowerCase() === ln);
  const titled = named.length >= 2 && TITLE.test(named[0]) && hasLast;
  const pron = w.pron ?? "their";

  if (SIR_MADAM.test(g.name)) return `You know ${pron} name, so use it. "Dear Sir or Madam" is only for when you have no name at all. Start with ${w.example}`;
  if (!g.name) return `Your greeting has no name in it. Add ${pron} name, so it is clearly for ${w.first}: ${w.example}`;
  if (GROUP.test(g.name) && !hasFirst) return `This goes to ${w.who} alone, so greet ${pron === "their" ? "them" : pron === "her" ? "her" : "him"} by name: ${w.example}`;

  if (!hasFirst && !(hasLast && (w.kind === "formal" || titled))) {
    /* a title with the wrong surname: "Dear Ms Shah" to Priya Sharma */
    if (w.last && named.length >= 2 && TITLE.test(named[0]) && named[1]) {
      const other = Object.values(WHO).find((x) => x.name.toLowerCase().endsWith(` ${named[1].toLowerCase()}`));
      return `Check the surname: it is ${w.last}, not ${named[1]}.${other ? ` ${other.name} is ${other.what}, someone else.` : ""} Start with ${w.example}`;
    }
    /* a name, but spelt wrong */
    const near = named.find((n) => n.length > 2 && ((fn && editDistance(n, fn) <= 2) || (ln && editDistance(n, ln) <= 2)));
    if (near) {
      const right = fn && editDistance(near, fn) <= 2 ? w.first : w.last;
      return `Check the spelling of ${pron} name: it is ${right}, not ${near}. A name spelt wrong is the first thing people notice.`;
    }
    return `Your greeting says "${g.name}". This email goes to ${w.who}: ${w.example}`;
  }

  if (w.kind === "formal") {
    if (/^(hi|hello)$/i.test(word) && !titled) return `"${g.word} ${g.name}" is friendly, but ${w.who} has never met you. For a first email to someone you have not met, start with Dear and ${pron} title and surname: ${w.example}`;
    if (hasFirst && !hasLast && word !== "dear") return `"${g.word} ${g.name}" is friendly, but ${w.who} has never met you. For a first email to someone you have not met, start with Dear and ${pron} title and surname: ${w.example}`;
    return null;
  }
  return null;
}

/* ── shouting, blame and apologies ─────────────────────────────────── */

/** Capital-letter words that are not shouting. */
const NOT_SHOUTING = new Set(["ASAP", "FYI", "VAT", "PDF", "HR", "IT", "UK", "OK", "NB", "PS", "AM", "PM", "RE", "FW", "DN", "HP", "BACS", "NHS"]);

/** Why the text reads as shouting, or null. */
export function shoutReason(text: string, where: "subject" | "message"): string | null {
  const caps = (text.match(/\b[A-Z]{4,}\b/g) ?? []).filter((w) => !NOT_SHOUTING.has(w));
  if (caps.length) return `${caps[0]}, in your ${where}, is in capital letters, which reads as shouting. Write it in normal letters${/URGENT/.test(caps[0]) ? ", and say what the email is about instead" : ""}.`;
  if (/!{2,}|\?{2,}|\?!|!\?/.test(text)) return `Your ${where} has ${/!/.test(text) ? "!!" : "??"} in it, which reads as shouting. One is plenty, and none is fine.`;
  return null;
}

const BLAME = /\b(you\s+(still\s+(haven'?t|have\s+not|hasn'?t|didn'?t|did\s+not)|never|forgot|failed|didn'?t\s+bother|should\s+have|were\s+supposed\s+to)|yet\s+again|why\s+(haven'?t|have\s+you\s+not|hasn'?t|didn'?t|did\s+you\s+not|has\s+this\s+not|is\s+this\s+not)|ignor(ed|ing)\s+(me|my|this)|as\s+i\s+(already\s+)?(said|asked|mentioned|told\s+you)|for\s+the\s+(second|third|last|final)\s+time|(i'?ve|i\s+have)\s+already\s+asked|unacceptable|ridiculous|not\s+good\s+enough|sort\s+it\s+out)\b/i;

/** Why the message reads as blame, or null. */
export function blameReason(own: string, who: string): string | null {
  const m = BLAME.exec(own);
  if (!m) return null;
  return `"${m[0]}" reads as blame, and people who feel blamed reply slowly, if at all. Assume ${who} is busy, not rude: say what you need and by when, for example "Just following up on my email below."`;
}

const SORRY = /\b(sorry|apologi[sz]e[sd]?|apologies|apology)\b/gi;
const PUT_DOWN = /\b(useless|stupid|idiot|hopeless|so\s+embarrass(ed|ing)|i\s+always\s+do\s+this|my\s+bad|i'?m\s+(such\s+)?an?\s+(idiot|mess|fool)|can'?t\s+believe\s+i)\b/i;

/** Why an apology is missing or overdone, or null. */
export function apologyReason(own: string, what: string): string | null {
  const n = (own.match(SORRY) ?? []).length;
  if (!n) return `Your message does not say sorry. Start with it, once, then say what went wrong: for example, "Sorry, ${what}."`;
  const put = PUT_DOWN.exec(own);
  if (put) return `"${put[0]}": no need to put yourself down. Say sorry once, say what went wrong and what you have done about it. That is what people remember.`;
  if (n >= 3) return `You say sorry ${n} times. Once is enough: say sorry, say what went wrong, then what you have done about it.`;
  return null;
}

/* ── copied text ───────────────────────────────────────────────────── */

const grams = (t: string, n = 5) => {
  const w = t
    .toLowerCase()
    .replace(/[^a-z0-9£@.\s-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const out: string[] = [];
  for (let i = 0; i + n <= w.length; i++) out.push(w.slice(i, i + n).join(" "));
  return { words: w.length, grams: out };
};

/** The words of the job's own instructions: pasted into an email, they give
 *  the paste away ("Click New mail", "then Send", "Daniel asks you"). */
const INSTRUCTION = /\b(click\s+new\s+mail|press\s+reply|press\s+forward|then\s+send|press\s+send|in\s+the\s+subject\s+line|start\s+with\s+a\s+(formal\s+)?greeting|sign\s+off\s+with|click\s+send)\b/i;

/** True when the message is the job pasted in rather than written: it
 *  carries the instructions' own words, or nearly all of a longer message
 *  is lifted word for word from the job or the email it answers. A short
 *  email that happens to restate the facts in the same words is not
 *  copying: that is what a good email does. */
export function mostlyCopied(own: string, sources: string[]): boolean {
  const body = linesOf(own).slice(greetingOf(own) ? 1 : 0).join(" ");
  if (INSTRUCTION.test(body)) return true;
  const g = grams(body);
  if (g.words < 18 || !g.grams.length) return false;
  const pool = new Set(sources.flatMap((s) => grams(s).grams));
  const hit = g.grams.filter((x) => pool.has(x)).length;
  return hit / g.grams.length >= 0.75;
}

/* ── one email, judged as writing ──────────────────────────────────── */

export interface Fact {
  re: RegExp;
  /** What is missing, finishing "Your message does not ...": "say how many boxes, 3". */
  need: string;
}
export interface Wrong {
  re: RegExp;
  /** Why it is wrong, in full: "Sarah's email says order 4452, not 4425." */
  say: string;
}

export const ASK = /\?|\b(could|can|would|will)\s+(you|someone|somebody|we)\b|\bplease\b|\blet\s+me\s+know\b|\b(i'?d|i\s+would)\s+(be\s+grateful|appreciate|like)\b|\bif\s+you\s+could\b|\bi\s+need\b|\bkindly\b|\bare\s+you\s+able\b|\bwould\s+it\s+be\s+possible\b|\bi\s+would\s+like\b|\bi'?d\s+like\b/i;

export interface WriteSpec extends ComposeSpec {
  /** What the subject must name. */
  subjectNeeds?: Fact[];
  /** Wrong specifics in the subject (a wrong order number). */
  subjectWrong?: Wrong[];
  /** A reply keeps this subject (the original, without RE:). */
  keepSubject?: string;
  /** A good subject to suggest. */
  subjectExample?: string;
  greet?: GreetWant;
  facts?: Fact[];
  wrong?: Wrong[];
  /** The message must ask clearly. */
  ask?: boolean;
  /** The ending: a sign-off phrase and the learner's own name. "formal" refuses Cheers. */
  signoff?: "any" | "formal";
  /** Say sorry once, well: `what` finishes "Sorry, ..." in the example. */
  apology?: { what: string };
  /** Who would feel blamed (for the blame feedback). */
  reader: string;
  /** Most words the message should run to. */
  maxWords?: number;
  /** Texts the learner could copy and paste instead of writing. */
  copied?: string[];
  /** A whole good message, for feedback. */
  example: string;
}

const SUBJ_GREET = /^\s*(hi|hello|hey|dear|good\s+(morning|afternoon))\b/i;

/** Why the subject does not do its job, or null. */
export function subjectReason(subject: string, w: WriteSpec, held = false): string | null {
  const subj = subject.trim();
  if (w.keepSubject) {
    const keep = w.keepSubject.toLowerCase();
    if (!subj) return held ? `The subject is empty. Put it back as it was, RE: ${w.keepSubject}, so the conversation stays together.` : `The subject is empty. When you reply, leave the subject as it was, RE: ${w.keepSubject}, so the conversation stays together.`;
    if (!subj.toLowerCase().includes(keep)) return `You changed the subject to "${subj}". When you reply, leave it as RE: ${w.keepSubject}, so everything about it stays together in one conversation. ${held ? `Change it back to RE: ${w.keepSubject}.` : "Start the reply again and leave the subject alone."}`;
    return null;
  }
  if (!w.subjectNeeds) return null;
  const ex = w.subjectExample ? ` For example: ${w.subjectExample}` : "";
  if (!subj) return `There is no subject. Say what the email is about, so it can be seen at a glance in a busy inbox.${ex}`;
  const shout = shoutReason(subj, "subject");
  if (shout) return shout + ex;
  if (SUBJ_GREET.test(subj)) return `Your subject starts with a greeting, "${subj.split(/[\s,]+/)[0]}". Save that for the first line of the message: the subject says what it is about.${ex}`;
  for (const x of w.subjectWrong ?? []) if (x.re.test(subj)) return x.say;
  const missing = w.subjectNeeds.filter((n) => !n.re.test(subj));
  if (missing.length) return `Your subject says "${subj}" but does not ${andList(missing.map((m) => m.need))}.${ex}`;
  const n = wordsOf(subj).length;
  if (n > 12) return `Your subject is ${n} words long. Phones cut long subjects off: aim for about 3 to 8 words, with the important part first.${ex}`;
  return null;
}

/** Why the sign-off does not work, or null. */
export function signOffReason(own: string, formal: boolean, example = "Kind regards,\nJordan"): string | null {
  const [phrase, name] = example.split("\n");
  const ex = `${phrase} then ${name} on the next line`;
  const ls = linesOf(own);
  const tail = ls.slice(-2).join(" ");
  if (PERSONAL.test(tail)) return `Love and kisses are for family and friends. At work, end with ${ex}.`;
  const so = signOffOf(own);
  if (!so) return `Your email stops after the message. End it with a sign-off and your name: ${ex}.`;
  if (CASUAL_OFF.test(`${so.phrase} ${so.name}`) || CASUAL_OFF.test(tail)) return `"${tail}" is too casual for work. End with ${ex}.`;
  if (formal && /^cheers$/i.test(so.phrase)) return `"Cheers" is fine with colleagues you know well, but not with a customer. End with ${ex}.`;
  if (!so.phrase) return ME_NAME.test(so.name) ? `Your name is there, but nothing before it. Put a short sign-off on the line above, such as Thanks, or Kind regards, so the email ends politely.` : `Your email stops after the message. End it with a sign-off and your name: ${ex}.`;
  if (!so.name) return `There is no name under "${so.phrase}". Put your first name, Jordan, on the line under it.`;
  if (!ME_NAME.test(so.name)) return `You signed it ${so.name}. You are Jordan Miles: sign off with your own name, Jordan.`;
  return null;
}

/** What is left of the message once the greeting and the sign-off are taken away. */
export function middleOf(own: string): string {
  const ls = linesOf(own);
  if (!ls.length) return "";
  const g = greetingOf(own);
  const so = signOffOf(own);
  let end = ls.length;
  if (so) {
    const last = ls[ls.length - 1];
    const at = last.toLowerCase().lastIndexOf(so.phrase.toLowerCase());
    if (so.phrase && so.name && at > 0) {
      /* "... Thanks, Jordan" at the end of a line: keep the words before it */
      ls[ls.length - 1] = last.slice(0, at).trim();
    } else if (so.phrase && so.name && !SIGNOFF_START.test(last)) end = ls.length - 2;
    else end = ls.length - 1;
  }
  const from = g ? 1 : 0;
  const body = ls.slice(from, Math.max(from, end));
  if (g) {
    const first = ls[0];
    const cut = first.indexOf(",");
    const after = cut >= 0 ? first.slice(cut + 1).trim() : "";
    if (after) body.unshift(after);
  }
  return body.join(" ").trim();
}

/** The verdict on one email as writing: null when it does its job.
 *  `held`: Send is keeping it back, so nothing has gone yet. */
export function writeReason(ctx: StepCtx, sent: Sent, w: WriteSpec, held = false): string | null {
  const base = sentReason(ctx, sent, { ...w, subject: undefined, body: undefined }, held);
  if (base) return base;
  const s = subjectReason(sent.subject, w, held);
  if (s) return s;
  const own = norm(sent.ownBody ?? "").trim();
  if (!own) return `Your message is empty: only your signature ${held ? "would go" : "went"}. Write it above the signature, for example: ${w.example}`;
  if (w.copied && mostlyCopied(own, w.copied)) return `Most of your message is copied word for word from the job you were given. Write it in your own words, to ${w.reader}, for example: ${w.example}`;

  const g = greetingOf(own);
  const so = signOffOf(own);
  const middle = middleOf(own);
  if (wordsOf(middle).length < 3) return `Your email is only ${g ? "a greeting" : ""}${g && so ? " and " : ""}${so ? "a sign-off" : ""}${!g && !so ? "a word or two" : ""}. Say what you need between them, for example: ${w.example}`;

  if (w.greet) {
    const r = greetReason(own, w.greet);
    if (r) return r;
  }
  /* tone first: shouting and blame matter more than a missing detail */
  const shout = shoutReason(own, "message");
  if (shout) return shout;
  const blame = blameReason(own, w.reader);
  if (blame) return blame;
  for (const x of w.wrong ?? []) if (x.re.test(own)) return x.say;
  const flat = own.replace(/\s+/g, " ");
  const missing = (w.facts ?? []).filter((f) => !f.re.test(flat));
  if (missing.length) return `Your message does not ${andList(missing.map((m) => m.need))}. Add it, for example: ${w.example}`;
  if (w.ask && !ASK.test(middle)) return `Your message does not ask for anything clearly. Ask it as a question, or with "Could you" or "please", for example: ${w.example}`;
  if (w.apology) {
    const a = apologyReason(own, w.apology.what);
    if (a) return a;
  }
  if (w.signoff) {
    const r = signOffReason(own, w.signoff === "formal");
    if (r) return r;
  }
  const n = wordsOf(own).length;
  const max = w.maxWords ?? 120;
  if (n > max) return `Your message is ${n} words long. Most work emails need three to five short lines: keep the facts and the ask, and cut the rest, to under ${max} words.`;
  return null;
}

/** A step that ends with one email sent, judged as writing. Before anything
 *  is sent, a wrong button is pointed out at once. */
export function writeStep(w: WriteSpec, extra?: Extra) {
  return (ctx: StepCtx): CheckResult => {
    const sends = of(ctx, "mailSent");
    const last = sends[sends.length - 1];
    if (!last) {
      /* Send was pressed and the step kept it back (writeHold): say why */
      const held = lastHeld(ctx);
      if (held) return fail(held);
      const started = of(ctx, "composeStarted");
      const s = started[started.length - 1];
      if (s && w.source) {
        const wants = Array.isArray(w.mode) ? w.mode : [w.mode];
        if (!wants.includes(s.mode)) {
          const r = modeReason(s.mode, w.mode, w.source);
          return pending(`${r ?? ""} Press Discard on this one first.`.trim());
        }
      }
      return pending();
    }
    /* the right email to the right person first; then the step's own
     * rule (the signature that went out); then the writing itself */
    const r = sentReason(ctx, last, { ...w, subject: undefined, body: undefined }) ?? extra?.(ctx, last) ?? writeReason(ctx, last, w);
    return r ? fail(r) : pass();
  };
}

/** A step's own extra rule (the signature that went out). `held`: Send
 *  is keeping the email back, so word it for a draft still open. */
type Extra = (ctx: StepCtx, sent: Sent, held?: boolean) => string | null;

/** For a write step's holdSend: an email that would fail the step is kept
 *  back when Send is pressed, draft open, with what to change (as
 *  composeHold does in Module 1). Nothing wrong goes, so the colleague
 *  answers once, after the email that passes. */
export function writeHold(w: WriteSpec, extra?: Extra) {
  return (ctx: StepCtx, draft: SendPreview): string | null => {
    const s = asSent(draft);
    const r = sentReason(ctx, s, { ...w, subject: undefined, body: undefined }, true) ?? extra?.(ctx, s, true) ?? writeReason(ctx, s, w, true);
    return r ? heldSay(w, draft, r) : null;
  };
}

/* ── one job, two emails ───────────────────────────────────────────── */

export interface Part {
  /** Who this email is for, exactly. */
  to: string;
  /** "Priya", for the feedback. */
  name: string;
  /** What it is about: "invoice HP-2291". */
  topic: string;
  /** Words that only belong in THIS email (and so never in the other one). */
  own: RegExp;
  spec: WriteSpec;
}

/** "Two different things for two different people: send two emails."
 *  Passes when both have gone, each to its own person, each about its own
 *  thing. One email to both is refused at once. */
export function twoEmailsStep(a: Part, b: Part) {
  return (ctx: StepCtx): CheckResult => {
    const sends = of(ctx, "mailSent");
    const held = lastHeld(ctx);
    if (!sends.length) return held ? fail(held) : pending();
    let done = { a: false, b: false };
    let r: CheckResult = pending();
    for (const sent of sends) {
      const all = [...sent.to, ...sent.cc, ...sent.bcc].map((x) => x.toLowerCase());
      const hasA = all.includes(a.to);
      const hasB = all.includes(b.to);
      if (hasA && hasB) {
        r = fail(`That one email went to ${a.name} and ${b.name}, and asks them for two different things. Each would have to read half an email that is not for them. Send two emails instead: one to ${a.name}, one to ${b.name}, each with its own subject.`);
        continue;
      }
      const part = hasA ? a : hasB ? b : null;
      if (!part) {
        r = fail(writeReason(ctx, sent, a.spec) ?? `That went to ${andList(all.map((x) => WHO[x]?.name ?? x))}. This job is one email to ${a.name} and one to ${b.name}.`);
        continue;
      }
      const other = part === a ? b : a;
      const own = sent.ownBody ?? "";
      if (other.own.test(own) || other.own.test(sent.subject)) {
        r = fail(`Your email to ${part.name} also talks about ${other.topic}. That is for ${other.name}, in an email of its own. Send ${part.name} an email about just ${part.topic}.`);
        continue;
      }
      const why = writeReason(ctx, sent, part.spec);
      if (why) {
        r = fail(why);
        continue;
      }
      done = { ...done, [part === a ? "a" : "b"]: true };
      r = done.a && done.b ? pass() : pending(`The email to ${part.name} is done. Now the one to ${other.name}.`);
    }
    if (done.a && done.b) return pass();
    return held ? fail(held) : r;
  };
}

/** For the two-emails step's holdSend: each email is judged on its own as
 *  Send is pressed; a wrong one is kept back, draft open, saying what to
 *  change. */
export function twoEmailsHold(a: Part, b: Part) {
  return (ctx: StepCtx, draft: SendPreview): string | null => {
    const sent = asSent(draft);
    const all = [...sent.to, ...sent.cc, ...sent.bcc].map((x) => x.toLowerCase());
    const hasA = all.includes(a.to);
    const hasB = all.includes(b.to);
    let r: string | null;
    let spec = a.spec;
    if (hasA && hasB) r = `This one email would go to ${a.name} and ${b.name}, and asks them for two different things. Each would have to read half an email that is not for them. Make it two emails: take ${b.name} off this one, so it is just for ${a.name}, then write ${b.name} a new one.`;
    else if (!hasA && !hasB) r = writeReason(ctx, sent, a.spec, true) ?? `This would go to ${andList(all.map((x) => WHO[x]?.name ?? x))}. This job is one email to ${a.name} and one to ${b.name}.`;
    else {
      const part = hasA ? a : b;
      const other = part === a ? b : a;
      spec = part.spec;
      const own = sent.ownBody ?? "";
      r = other.own.test(own) || other.own.test(sent.subject) ? `Your email to ${part.name} also talks about ${other.topic}. That is for ${other.name}, in an email of its own. Make this one about just ${part.topic}.` : writeReason(ctx, sent, part.spec, true);
    }
    return r ? heldSay(spec, draft, r) : null;
  };
}

/* ── Lesson 4: the signature in Settings ───────────────────────────── */

/** "Open Settings, then Accounts, then Signatures." */
export function settingsPageStep(page: string) {
  return (ctx: StepCtx): CheckResult => {
    let r: CheckResult = pending();
    for (const e of of(ctx, "settingsOpened")) {
      if (e.page === page) return pass();
      r = pending(`That is ${e.section}, ${e.page}. ${page} is under Accounts, on the left: click Accounts, then ${page}.`);
    }
    if (of(ctx, "settingsClosed").length && r.status === "pending" && !of(ctx, "settingsOpened").some((e) => e.page === page)) r = pending("Settings is closed again. Click the cog at the top right of Outlook to open it, then Accounts, then Signatures.");
    return r;
  };
}

export interface SigWant {
  /** Lines it must keep, each with how to say it is missing. */
  keep: { text: string; what: string }[];
  /** The new phone number it must have, and the old one it must not. */
  phone: string;
  oldPhone: string;
}

const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
const NOT_PLAIN = /sent from my|live,? laugh|inspir|quote of|god bless|xx\b|:\)|:-\)|;\)/i;

/** Why the signature used on new messages (and replies) is not the one asked for, or null. */
export function sigReason(mail: Pick<MailState, "sigs"> | undefined, w: SigWant): string | null {
  const s = sigsOf(mail ?? {});
  const forNew = s.onNew ? s.list.find((x) => x.name === s.onNew) : undefined;
  if (!forNew) return `Your signature is no longer added to new messages. Edit it (the pencil), tick "Use this signature for new messages", then Save.`;
  const t = forNew.text;
  const digits = (x: string) => x.replace(/\D/g, "");
  if (t.includes(w.oldPhone) || digits(t).includes(digits(w.oldPhone))) return `Your signature still has your old number, ${w.oldPhone}. Change it to ${w.phone}, then press Save.`;
  if (!digits(t).includes(digits(w.phone))) {
    const phone = /0\d{3,4}[\s-]?\d{3}[\s-]?\d{3,4}/.exec(t);
    return phone ? `The number in your signature is ${phone[0]}. Your new number is ${w.phone}: check each digit, then Save.` : `Your signature has no phone number now. Put ${w.phone} on its last line, then Save.`;
  }
  if (!t.includes(w.phone)) return `Your new number is there, but written ${/0\d[\d\s-]+/.exec(t)?.[0].trim() ?? "differently"}. Write it with its spaces, ${w.phone}, so it is easy to read and dial.`;
  for (const k of w.keep) if (!t.toLowerCase().includes(k.text.toLowerCase())) return `Your signature has lost ${k.what}, ${k.text}. Put it back, then Save.`;
  if (EMOJI.test(t) || NOT_PLAIN.test(t)) return "Keep your signature plain: name, job, company and phone. Take out the extra line, then Save.";
  const forReply = s.onReply ? s.list.find((x) => x.name === s.onReply) : undefined;
  if (!forReply) return `New messages get your new signature, but replies and forwards get none. Edit it, tick "Use this signature for replies and forwards" as well, then Save.`;
  if (!digits(forReply.text).includes(digits(w.phone))) return `New messages get your new number, but replies and forwards still get "${forReply.name}", with the old one. Edit the one you changed, tick "Use this signature for replies and forwards" too, then Save.`;
  return null;
}

/** "Change the number in your signature, then Save." Judged on what was saved. */
export function sigEditStep(w: SigWant) {
  return (ctx: StepCtx): CheckResult => {
    const saves = of(ctx, "signatureSaved");
    if (!saves.length) {
      const closed = of(ctx, "settingsClosed").pop();
      if (closed?.unsaved) return pending("Settings closed before you pressed Save, so the change was lost. Open Settings again (the cog), Accounts, Signatures, change it, and press Save.");
      return pending();
    }
    const r = sigReason(ctx.mail, w);
    return r ? fail(r) : pass();
  };
}

/** For a step after the signature changed: the email must have gone with
 *  the new signature under it, not typed by hand and not the old one. */
export function sentSigReason(sent: Sent, w: SigWant, reader: string, held = false): string | null {
  const own = sent.ownBody ?? "";
  const rest = (sent.body ?? "").replace(own, "");
  const digits = (x: string) => x.replace(/\D/g, "");
  if (digits(own).includes(digits(w.phone)) || digits(own).includes(digits(w.oldPhone)) || /office administrator/i.test(own)) return "You typed your signature into the message yourself. Outlook adds it for you, under your sign-off: take your copy out, so it is not there twice.";
  if (digits(rest).includes(digits(w.oldPhone))) return held ? `This one has your old signature, ${w.oldPhone}. An email started before you saved the new one keeps the old one. Press Discard on this one, then start the reply again: it will have ${w.phone}.` : `That went with your old signature, ${w.oldPhone}. An email started before you saved the new one keeps the old one. Start a new one now, and it will have ${w.phone}.`;
  if (!digits(rest).includes(digits(w.phone))) return held ? `This one has no signature under it, so ${reader} would not see your new number. On the Message tab, choose Signature, then your signature, then press Send.` : `That went with no signature under it, so ${reader} cannot see your new number. On the Message tab, choose Signature, then your signature, before you press Send.`;
  return null;
}

export { ADDR, type Mode, type Sent };
