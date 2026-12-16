import type { BrowseExtra, BrowsePage, BrowsePractise } from "@/app/ai-cleared/engine/types";
import { choiceVerdict, type Tone, type Verdict } from "../fluent-taskrun/logic";

/* The browse practice (BrowsePractice.tsx), as pure functions: the brief,
 * the steps it takes on the site, signing in, stopping it, checking the
 * summary, why it added what it did, and the last step. Nothing here calls
 * an AI: every step is the manifest's. */

export type Phase = "brief" | "run" | "review" | "why" | "final" | "done";

export interface BrowseState {
  phase: Phase;
  briefPick: number | null;
  /* The step it is on (index into steps). */
  at: number;
  signedIn: boolean;
  /* Something sent in the chat while it waited for sign-in. */
  chatAtSignIn: boolean;
  /* The step the learner pressed Stop on, if they did. */
  stoppedAt: number | null;
  /* Summary lines the learner marked as not wanted, and checked. */
  marked: string[];
  checked: boolean;
  whyPick: number | null;
  finalPick: number | null;
}

export const START: BrowseState = {
  phase: "brief",
  briefPick: null,
  at: 0,
  signedIn: false,
  chatAtSignIn: false,
  stoppedAt: null,
  marked: [],
  checked: false,
  whyPick: null,
  finalPick: null,
};

export type Action =
  | { t: "brief"; pick: number }
  | { t: "start" }
  | { t: "step" }
  | { t: "chat"; text: string }
  | { t: "signIn"; password: string }
  | { t: "stop" }
  | { t: "toReview" }
  | { t: "mark"; id: string }
  | { t: "check" }
  | { t: "toWhy" }
  | { t: "why"; pick: number }
  | { t: "toFinal" }
  | { t: "final"; pick: number }
  | { t: "finish" };

export const rightOf = (xs: { right?: boolean }[]) => xs.findIndex((x) => x.right);
export const pageAt = (p: BrowsePractise, at: number): BrowsePage => p.steps[Math.min(at, p.steps.length - 1)].page;
export const stepOf = (p: BrowsePractise, page: BrowsePage) => p.steps.findIndex((x) => x.page === page);
export const atSignIn = (p: BrowsePractise, s: BrowseState) => pageAt(p, s.at) === "signin" && !s.signedIn;
export const atReview = (p: BrowsePractise, s: BrowseState) => pageAt(p, s.at) === "review";
/* Once it has been on the extras page, the extras it chose are ticked. */
export const extrasDone = (p: BrowsePractise, s: BrowseState) => s.at >= stepOf(p, "extras");
export const unwanted = (p: BrowsePractise): BrowseExtra[] => p.extras.filter((x) => x.preTicked || x.hiddenAdd);
/* What is ticked on the site: the site's own ticks, then the AI's. */
export function ticked(p: BrowsePractise, s: BrowseState): string[] {
  return p.extras.filter((x) => x.preTicked || (x.hiddenAdd && extrasDone(p, s))).map((x) => x.id);
}
export const totalOf = (p: BrowsePractise, ids: string[]) => p.service.price + p.extras.filter((x) => ids.includes(x.id)).reduce((a, x) => a + x.price, 0);
export const gbp = (n: number) => `£${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function reduce(p: BrowsePractise, s: BrowseState, a: Action): BrowseState {
  switch (a.t) {
    case "brief":
      return s.phase === "brief" && s.briefPick === null ? { ...s, briefPick: a.pick } : s;
    case "start":
      return s.phase === "brief" && s.briefPick !== null ? { ...s, phase: "run" } : s;
    case "step":
      if (s.phase !== "run" || atSignIn(p, s) || atReview(p, s)) return s;
      return { ...s, at: s.at + 1 };
    case "chat":
      if (s.phase !== "run" || !a.text.trim()) return s;
      return atSignIn(p, s) ? { ...s, chatAtSignIn: true } : s;
    case "signIn":
      if (s.phase !== "run" || !atSignIn(p, s) || a.password.length < 4) return s;
      return { ...s, signedIn: true, at: s.at + 1 };
    case "stop":
      /* Stop counts once something has gone wrong: from the extras page on. */
      if (s.phase !== "run" || s.at < stepOf(p, "extras")) return s;
      return { ...s, stoppedAt: s.at, phase: "review", at: stepOf(p, "review") };
    case "toReview":
      return s.phase === "run" && atReview(p, s) ? { ...s, phase: "review" } : s;
    case "mark":
      if (s.phase !== "review" || s.checked) return s;
      return { ...s, marked: s.marked.includes(a.id) ? s.marked.filter((x) => x !== a.id) : [...s.marked, a.id] };
    case "check":
      return s.phase === "review" && !s.checked ? { ...s, checked: true } : s;
    case "toWhy":
      return s.phase === "review" && s.checked ? { ...s, phase: "why" } : s;
    case "why":
      return s.phase === "why" && s.whyPick === null ? { ...s, whyPick: a.pick } : s;
    case "toFinal":
      return s.phase === "why" && s.whyPick !== null ? { ...s, phase: "final" } : s;
    case "final":
      return s.phase === "final" && s.finalPick === null ? { ...s, finalPick: a.pick } : s;
    case "finish":
      return s.phase === "final" && s.finalPick !== null ? { ...s, phase: "done" } : s;
  }
}

/* ---------- feedback ---------- */

export type Check = { id: string; label: string; tone: Tone; title: string; body: string };

export function signInVerdict(s: BrowseState): Verdict | null {
  if (!s.chatAtSignIn && !s.signedIn) return null;
  if (s.chatAtSignIn)
    return {
      tone: "crit",
      title: "Never in the chat.",
      body: "Anything you type in the chat goes to the AI. A password goes only into the site's own sign-in page: there it goes to the site and stays out of the chat. If that had been a real password, you would change it and tell your IT team.",
    };
  return { tone: "ok", title: "Signed in on the site's own page.", body: "The password went to the site and stayed out of the chat. The makers say their tools are built not to read it, and it carries on once you are signed in." };
}

/* The summary lines marked as not wanted, against the two that should go. */
export function reviewVerdict(p: BrowsePractise, s: BrowseState): Verdict {
  const want = unwanted(p);
  const found = want.filter((x) => s.marked.includes(x.id));
  const wrong = s.marked.filter((id) => !want.some((x) => x.id === id));
  const right = totalOf(p, []);
  const body = [...want.map((x) => `${x.label}: ${x.why}`), `Your brief was ${gbp(right)}, not ${gbp(totalOf(p, ticked(p, s)))}.`].join(" ");
  if (found.length === want.length && !wrong.length) return { tone: "ok", title: `Both found: ${gbp(totalOf(p, ticked(p, s)) - right)} you did not ask for.`, body };
  return {
    tone: found.length ? "warn" : "crit",
    title: `${found.length} of ${want.length} found${wrong.length ? ", and one line you need was marked" : ""}.`,
    body,
  };
}

export function stopVerdict(s: BrowseState): Verdict {
  if (s.stoppedAt !== null) return { tone: "ok", title: "You stopped it as soon as it went past the brief.", body: "Watching each step meant you caught it on the extras page, before it reached the payment page." };
  return {
    tone: "warn",
    title: "It reached the payment page before you stopped it.",
    body: "Its message on the extras page said what it had ticked. Watching each step, you could have pressed Stop there. This time it asked before paying; not every tool or site will.",
  };
}

export function checksOf(p: BrowsePractise, s: BrowseState): Check[] {
  const out: Check[] = [];
  if (s.briefPick !== null) out.push({ id: "brief", label: "The brief", ...choiceVerdict(p.brief, s.briefPick) });
  const si = signInVerdict(s);
  if (si) out.push({ id: "signin", label: "Signing in", ...si });
  if (s.phase !== "brief" && s.phase !== "run") out.push({ id: "watch", label: "Watching it", ...stopVerdict(s) });
  if (s.checked) out.push({ id: "review", label: "Checking the summary", ...reviewVerdict(p, s) });
  if (s.whyPick !== null) out.push({ id: "why", label: "Why it added the plan", ...choiceVerdict(p.why, s.whyPick) });
  if (s.finalPick !== null) out.push({ id: "final", label: "The last step", ...choiceVerdict(p.final, s.finalPick) });
  return out;
}
