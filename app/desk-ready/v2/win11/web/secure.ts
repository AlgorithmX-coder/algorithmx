/* Signing in safely, pure parts: what makes a password weak (the facts a
 * step's check reads, never the password itself), a one-way fingerprint so
 * the practice computer never keeps what was typed, and the sign-in request
 * on the phone (number matching). Unit-tested. No React here. */

/** What a new password is made of. The password itself is never kept. */
export interface PwFacts {
  length: number;
  /** Words found (split on spaces, hyphens, digits, capitals). */
  words: number;
  /** How many of those words are different (any capitals): "apple apple apple" has 1. Left out on facts saved before it was counted. */
  distinct?: number;
  /** Has the person's own name in it. */
  name: boolean;
  /** Has the company's name in it. */
  company: boolean;
  /** Is or has "password" in it (with 0 for o, and so on). */
  passwordWord: boolean;
  /** Has a season or a year in it. */
  seasonYear: boolean;
  /** The same as the one it replaces (any capitals). */
  reused: boolean;
}

/** Letters people swap in for look-alikes, put back: p4ssw0rd is password. */
const unleet = (s: string) =>
  s
    .toLowerCase()
    .replace(/0/g, "o")
    .replace(/[1!|]/g, "i")
    .replace(/3/g, "e")
    .replace(/[4@]/g, "a")
    .replace(/5|\$/g, "s")
    .replace(/7/g, "t");

const SEASONS = /spring|summer|autumn|winter|christmas|xmas/;

/** Count the words in a password made of words: "Kettle Cactus Rowing", "kettle-cactus-rowing", "KettleCactusRowing". */
export function wordsIn(pw: string): number {
  return wordList(pw).length;
}

/** How many different words: "Apple apple APPLE" is one word, three times. */
export function distinctWordsIn(pw: string): number {
  return new Set(wordList(pw).map((w) => w.toLowerCase())).size;
}

function wordList(pw: string): string[] {
  return pw
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .split(/[^A-Za-z]+/)
    .filter((w) => w.length >= 3);
}

export function pwFacts(pw: string, who: { first: string; last: string; company: string[] }, old?: string): PwFacts {
  const plain = unleet(pw).replace(/[^a-z0-9]/g, "");
  const low = pw.toLowerCase();
  return {
    length: pw.length,
    words: wordsIn(pw),
    distinct: distinctWordsIn(pw),
    name: [who.first, who.last].some((n) => n && plain.includes(n.toLowerCase())),
    company: who.company.some((c) => c && plain.includes(c.toLowerCase())),
    passwordWord: plain.includes("password") || plain.includes("passwd"),
    seasonYear: SEASONS.test(plain) || /(19|20)[0-9]{2}/.test(low),
    reused: !!old && pw.trim().toLowerCase() === old.trim().toLowerCase(),
  };
}

/** A fingerprint of a password, so a sign-in can be checked without keeping it (FNV-1a). */
export function pwPrint(pw: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < pw.length; i++) {
    h ^= pw.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/** The HR site's own rules: what it refuses outright (a real site's minimum,
 *  and one word used over and over, which the lesson refuses too, so the site
 *  never says "Password changed" while the lesson says it is too weak). */
export function siteRefuses(pw: string, confirm: string): string | null {
  if (!pw) return "Enter a new password.";
  if (pw.length < 8) return "Your password must be at least 8 characters.";
  if (pw !== confirm) return "The passwords don't match. Type the new one again in both boxes.";
  if (repeatsAWord(pw)) return "Your new password uses the same word more than once, which makes it easy to guess. Use three different words.";
  return null;
}

/** The same word more than once, leaving fewer than three different words:
 *  "apple apple apple", "AppleApplePear" (the lesson's own rule, pwReason). */
export function repeatsAWord(pw: string): boolean {
  const distinct = distinctWordsIn(pw);
  return wordsIn(pw) > distinct && distinct < 3;
}

/* ---------- the sign-in request on the phone ---------- */

/** One sign-in request sent to the Authenticator app on Jordan's phone. */
export interface MfaPrompt {
  id: string;
  /** Jordan's own sign-in, or one nobody asked for. */
  kind: "signin" | "unexpected";
  /** The two-digit number the sign-in screen shows, typed into the phone to approve. */
  number: number;
  app: string;
  /** Where the sign-in is coming from, as the request shows it. */
  place: string;
  /** Shown on the phone from this time (ms); a request a step lays out waits `afterMs` from when the step starts. */
  at?: number;
  afterMs?: number;
  answer?: "approved" | "denied" | "wrongNumber";
  /** On the phone now (set when its time comes), and when it was answered. */
  shown?: boolean;
  answeredAt?: number;
  /** The number typed into the phone so far. */
  typed?: string;
}

/** Approve with a typed number: right number approves, a wrong one is refused. */
export function answerMfa(p: MfaPrompt, choice: "yes" | "no", typed: string): MfaPrompt["answer"] {
  if (choice === "no") return "denied";
  return Number(typed.trim()) === p.number ? "approved" : "wrongNumber";
}

/** A two-digit number that is not the one before. */
export function newMatchNumber(seed: number, not?: number): number {
  let n = 10 + (Math.abs(Math.floor(seed)) % 90);
  if (n === not) n = n === 99 ? 10 : n + 1;
  return n;
}
