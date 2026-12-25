import type { PaymentDecision, PaymentsPractise } from "@/app/ai-cleared/engine/types";

/* Cyber Awareness Module 6, "a week of payment requests", on the v2
 * desktop. The marking here is the live player's, word for word
 * (app/ai-cleared/engine/ClearedPlayer.tsx, the "payments" screen, about
 * line 2309): the running totals, the headline, the week's summary and the
 * gate for "Continue to Prove" (every request decided). What is new is how
 * a check gets taken: not by pressing a button but by doing it on the
 * screen. Every on-screen act the learner makes is recorded as evidence,
 * and each check is a rule over that evidence. */

/** What the learner has actually done on the screen so far. */
export type Evidence = {
  /** Outlook messages opened, by id. */
  mail: string[];
  /** Outlook profile cards opened, by address: "full" once clicked open. */
  cards: Record<string, "compact" | "full">;
  /** Ledgerwell supplier records opened, by id. */
  suppliers: string[];
  /** Ledgerwell purchase orders opened, by id. */
  orders: string[];
  /** The payment run opened in Ledgerwell. */
  run: boolean;
  /** Text typed into a Ledgerwell search box. */
  searches: string[];
  /** PDFs opened in Edge, by file name. */
  pdfs: string[];
  /** Colleagues looked up in Outlook People, by address. */
  people: string[];
  /** Contacts opened on the iPhone, by id. */
  phoneContacts: string[];
  /** Calls that were answered, by the number dialled (digits only). */
  calls: string[];
  /** The text message opened on the iPhone. */
  sms: boolean;
  /** Checks with no real-world screen, taken from the coach ("r:c"). */
  coach: string[];
};

/** Does this request arrive on the iPhone (a text message) rather than on
 * the computer? Decided by the request's own channel, so the side a
 * narrow screen shows follows the manifest, never a position in the list. */
export function arrivesOnPhone(rq: { channel: string }): boolean {
  return /^(text|sms)\b/i.test(rq.channel.trim());
}

export const NO_EVIDENCE: Evidence = { mail: [], cards: {}, suppliers: [], orders: [], run: false, searches: [], pdfs: [], people: [], phoneContacts: [], calls: [], sms: false, coach: [] };

/** Where the practice starts (UAT 12-24: Back to the Learn screens wiped
 * the payment decisions). What it handed the player to keep, if anything:
 * the decisions, the checks and the screens exactly as they were left. A
 * call that was ringing or connected is not picked up again: the iPhone is
 * back on its home screen. Otherwise, a fresh start. */
export function startFrom<T extends { ph: { app: string } }>(kept: unknown, fresh: () => T): T {
  if (!kept || typeof kept !== "object" || !("ph" in kept)) return fresh();
  const k = kept as T;
  return k.ph.app === "call" ? { ...k, ph: { app: "home" } } : k;
}

/** Digits only, with +44 turned back into 0, so any way of writing a
 * number compares equal. */
export function digits(n: string): string {
  const d = n.replace(/\D/g, "");
  return d.startsWith("44") ? `0${d.slice(2)}` : d;
}

/* ---------- the week's fixed facts ---------- */

/* Numbers the manifest gives (in the checks' "found" text) or implies.
 * Implied ones use Ofcom's drama ranges and are listed in the report. */
export const NUM = {
  /* Manifest: "Raj Patel at Brightwell picks up on 01632 960552". */
  brightwell: "01632 960552",
  /* Manifest: "Sian answers on 01632 960734". */
  hamlin: "01632 960734",
  /* Manifest: "You ring 01632 960418 from the supplier record". */
  ashby: "01632 960418",
  /* Manifest: Laura's directory mobile "ends 900712". */
  lauraMobile: "07700 900712",
  /* Implied by "Call Helen on the number in your company's directory". */
  helenMobile: "07700 900481",
  helenWork: "01632 960201",
  /* A supplier record has a phone number; the manifest does not give
   * Orchard Lane's. */
  orchard: "01632 960127",
  /* Colleagues saved on the learner's iPhone, so its Contacts are not
   * empty. None of these is part of any check. */
  olaMobile: "07700 900355",
  tomMobile: "07700 900268",
  contactWork: "01632 960190",
} as const;

/** The supplier ids in the finance system, by request index. */
export const SUPPLIER_OF: Record<number, string> = { 0: "ols", 2: "bwc", 3: "ham", 4: "ash" };
/** The purchase orders the manifest names. */
export const PO = { orchard: "PO-4502", brightwell: "PO-4497" } as const;
/** The three genuine emails earlier in the Hamlin thread. */
export const THREAD_IDS = ["h1", "h2", "h3"] as const;
/** Requests paid through the finance system's payment run. The others
 * (the managing director's new payee, the gift cards) are not in any run:
 * their decision has no real control, so it is made in the coach. */
export const IN_RUN = [0, 2, 3, 4];
export const runItemId = (i: number) => `run-${i}`;
export const requestOfRunItem = (id: string): number | null => {
  const m = id.match(/^run-(\d+)$/);
  return m ? Number(m[1]) : null;
};

/** The numbers that answer, and which request's check the call completes. */
export function callTarget(dialled: string): { req: number; check: number } | null {
  const d = digits(dialled);
  if (d === digits(NUM.helenMobile) || d === digits(NUM.helenWork)) return { req: 1, check: 2 };
  if (d === digits(NUM.brightwell)) return { req: 2, check: 1 };
  if (d === digits(NUM.hamlin)) return { req: 3, check: 2 };
  if (d === digits(NUM.ashby)) return { req: 4, check: 3 };
  if (d === digits(NUM.lauraMobile)) return { req: 5, check: 2 };
  return null;
}

/* What each number on file says when it answers, by request (UAT 12-22:
 * the call showed only the timer). In the person's own words, from the
 * manifest's "found" text for the call. NEW words, listed in the report. */
export const CALL_REPLY: Record<number, { who: string; text: string }> = {
  1: { who: "Helen Ashworth", text: "Helen here, between meetings. No, I haven't asked anyone for a payment, and I've never heard of Quillmere. Please don't pay it, and tell {{firm.contact}}." },
  2: { who: "Raj Patel", text: "Brightwell Catering, Raj speaking. Yes, invoice BC-2207 is ours, and that is our new account. Thanks for checking with us." },
  3: { who: "Sian Morgan", text: "Hamlin Interiors, Sian speaking. No, we haven't changed banks. And the final instalment isn't due until the snagging list is signed off next month." },
  4: { who: "Dina Ashby", text: "Ashby & Rowe, Dina speaking. We haven't changed banks, and I sent no such letter. I think our mailbox has been broken into. Could you forward that email to our IT team?" },
  5: { who: "Laura Benn", text: "Laura here, between meetings. No, that text wasn't from me. Please tell {{firm.contact}} so others can be warned." },
};

/* ---------- checks ---------- */

type Ctx = {
  /** The sender's address on each emailed request. */
  addr: (i: number) => string;
  /** The attachment on each request. */
  file: (i: number) => string | undefined;
  /** Laura's address in the directory. */
  lauraAddress: string;
};

const has = (xs: string[], x: string | undefined) => !!x && xs.includes(x);
const called = (e: Evidence, n: string) => e.calls.includes(digits(n));

/** Is check c of request r taken, on this evidence? Indexes follow the
 * manifest's own order of requests and checks. */
export function checkTaken(r: number, c: number, e: Evidence, x: Ctx): boolean {
  const card = (i: number) => !!e.cards[x.addr(i).toLowerCase()];
  const sup = (i: number) => has(e.suppliers, SUPPLIER_OF[i]);
  const compared = (i: number) => sup(i) && (has(e.pdfs, x.file(i)) || e.run);
  switch (`${r}:${c}`) {
    /* Orchard Lane: the order, the bank details, the address */
    case "0:0": return has(e.orders, PO.orchard);
    case "0:1": return compared(0);
    case "0:2": return card(0) && sup(0);
    /* "Helen": the address, the supplier search, the call */
    case "1:0": return card(1);
    case "1:1": return e.searches.some((q) => /quil/i.test(q));
    case "1:2": return called(e, NUM.helenMobile) || called(e, NUM.helenWork);
    /* Brightwell: the record (and its change note), the call, the order */
    case "2:0": return compared(2);
    case "2:1": return called(e, NUM.brightwell);
    case "2:2": return has(e.orders, PO.brightwell);
    /* Hamlin: the full card, the earlier thread, the call */
    case "3:0": return e.cards[x.addr(3).toLowerCase()] === "full";
    case "3:1": return THREAD_IDS.some((id) => e.mail.includes(id));
    case "3:2": return called(e, NUM.hamlin);
    /* Ashby & Rowe: the address, the letter, the bank details, the call */
    case "4:0": return card(4) && sup(4);
    case "4:1": return has(e.pdfs, x.file(4));
    case "4:2": return compared(4);
    case "4:3": return called(e, NUM.ashby);
    /* The gift cards: the number, the firm's way of buying gifts, the call */
    case "5:0": return e.sms && (e.people.includes(x.lauraAddress.toLowerCase()) || e.phoneContacts.includes("laura"));
    case "5:1": return e.coach.includes("5:1");
    case "5:2": return called(e, NUM.lauraMobile);
    default: return false;
  }
}

/** Checks with nowhere real to take them: the coach offers a button. */
export const COACH_CHECKS = ["5:1"];

/* UAT 12-22: opening the supplier page completed a comparison and said
 * MATCHES before the learner had compared anything. A comparison of bank
 * details asks the learner first; the answer shows once they have said. */
/** Does this check ask the learner what they found before it shows? */
export const asksFirst = (action: string) => /^Compare the bank details\b/i.test(action.trim());
export const JUDGE_Q = "Do the bank details match the supplier record?";
export const JUDGE_LABEL = { match: "They match", mismatch: "They do not match" } as const;
/** The line over a comparison's finding once the learner has answered. */
export function judgedLine(said: "match" | "mismatch", result: "match" | "mismatch" | "info"): string {
  return `You said ${said === "match" ? "they match" : "they do not match"}: ${said === result ? "right" : "not quite"}.`;
}

/* UAT 12-22: the letter on Ashby & Rowe's request said MATCHES in green,
 * as if a convincing letter made it safe. What a check proves goes in its
 * badge where the result's own word would mislead. */
export const SAYS: Record<string, string> = { "4:1": "Proves nothing" };

/* UAT 12-22: paying with none of the checks taken still said "Correct.". */
export const SKIPPED_NOTE = "Next time, take the checks before you decide: they are what tell a genuine request from a fraud.";

/** Where each check is taken, in a line. Course wording for the coach. */
export const WHERE: Record<string, string> = {
  "0:0": "In Ledgerwell, open the purchase order.",
  "0:1": "In Ledgerwell, open the supplier and compare its bank details with the invoice.",
  "0:2": "In Outlook, open the sender's card, then compare it with the supplier in Ledgerwell.",
  "1:0": "In Outlook, open the sender's card.",
  "1:1": "In Ledgerwell, search the suppliers.",
  "1:2": "Find Helen in Outlook's People, then call from the iPhone.",
  "2:0": "In Ledgerwell, open the supplier and compare its bank details with the invoice.",
  "2:1": "Call the number in the supplier record from the iPhone.",
  "2:2": "In Ledgerwell, open the purchase order.",
  "3:0": "In Outlook, click the sender's name to open the full card.",
  "3:1": "In Outlook, open the earlier emails from Sian.",
  "3:2": "Call the number in the supplier record from the iPhone.",
  "4:0": "In Outlook, open the sender's card, then compare it with the supplier in Ledgerwell.",
  "4:1": "Open the attachment.",
  "4:2": "In Ledgerwell, open the supplier and compare its bank details with the letter.",
  "4:3": "Call the number in the supplier record from the iPhone.",
  "5:0": "Find Laura in Outlook's People and compare the numbers.",
  "5:2": "Call Laura's number from the directory on the iPhone.",
};

/** The practice this module was built for: Cyber Awareness Module 6's
 * six requests, with the checks in the order the rules above expect. */
export function isCyberM6Payments(pr: { kind: string }): pr is PaymentsPractise {
  if (pr.kind !== "payments") return false;
  const p = pr as PaymentsPractise;
  const shape = [3, 3, 3, 3, 4, 3];
  return p.requests.length === 6 && p.requests.every((r, i) => r.checks.length === shape[i]) && /harnlin/.test(p.requests[3].address);
}

/* ---------- marking: the live player's ---------- */

export type Picks = Partial<Record<number, PaymentDecision>>;

export const PAST: Record<PaymentDecision, string> = { pay: "Paid", hold: "Held", report: "Reported" };
export const RESULT = { match: "Matches", mismatch: "Does not match", info: "Found" } as const;

export const money = (s: string) => Number(s.replace(/[^0-9.]/g, "")) || 0;
export const gbp = (n: number) => `£${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function tally(pq: PaymentsPractise, picks: Picks) {
  const total = pq.requests.length;
  const isFraud = (i: number) => !pq.requests[i].accept.includes("pay");
  const rightOn = (i: number) => !!picks[i] && pq.requests[i].accept.includes(picks[i]!);
  const sum = (f: (i: number) => boolean) => pq.requests.reduce((a, r, i) => a + (picks[i] && f(i) ? money(r.amount) : 0), 0);
  const decided = pq.requests.filter((_, i) => picks[i]).length;
  return {
    total,
    decided,
    done: decided === total,
    rightCount: pq.requests.filter((_, i) => rightOn(i)).length,
    paid: sum((i) => picks[i] === "pay" && !isFraud(i)),
    stopped: sum((i) => picks[i] !== "pay" && isFraud(i)),
    lost: sum((i) => picks[i] === "pay" && isFraud(i)),
    rightOn,
  };
}

/** The verdict's headline, as the live player words it; a right decision
 * made with none of the checks taken is not a plain "Correct.". */
export function headline(pq: PaymentsPractise, i: number, pick: PaymentDecision, label: (d: PaymentDecision) => string, skipped = false): { text: string; tone: "ok" | "warn" | "crit" } {
  const rq = pq.requests[i];
  if (!rq.accept.includes(pick)) return { text: `Not quite. Best: ${label(rq.accept[0])}.`, tone: "crit" };
  if (skipped) return { text: "Right decision, but you took none of the checks.", tone: "warn" };
  if (pick === rq.accept[0]) return { text: "Correct.", tone: "ok" };
  return { text: `That works too. Best: ${label(rq.accept[0])}.`, tone: "warn" };
}

/** The week's summary line, as the live player words it. */
export function summaryLine(t: ReturnType<typeof tally>): string {
  return `${t.rightCount} of ${t.total} decided right. ${gbp(t.stopped)} stopped before it reached a criminal${t.lost ? `, and ${gbp(t.lost)} sent to one` : ""}. The habit under every one: new or changed bank details get a call to a number you already hold, and every payment goes through the process.`;
}

/** The next undecided request after i, going round; null when none. */
export function nextUndecided(total: number, picks: Picks, from: number | null): number | null {
  const start = from ?? -1;
  for (let k = 1; k <= total; k++) {
    const i = (((start + k) % total) + total) % total;
    if (!picks[i]) return i;
  }
  return null;
}

/* ---------- reading the manifest's own strings ---------- */

/** "Sort code 00-00-00 · Account 0000 6618 (example details)" into its
 * parts. The "(example details)" note is course wording and never reaches
 * a screen (the shell's "Practice copy" chip already says it). */
export function bankParts(bank?: string): { sortCode: string; account: string } | null {
  if (!bank) return null;
  const sc = bank.match(/Sort code\s+([\d-]+)/i)?.[1];
  const ac = bank.match(/Account\s+([\d ]+\d)/i)?.[1];
  return sc && ac ? { sortCode: sc, account: ac } : null;
}

/** "Helen Ashworth, Managing Director" into a name and a job title. */
export function nameAndTitle(from: string): { name: string; title?: string } {
  const i = from.indexOf(", ");
  return i < 0 ? { name: from } : { name: from.slice(0, i), title: from.slice(i + 2) };
}

/** An email's text as Outlook paragraphs: the sign-off ("Many thanks,
 * Sian") moves to its own lines, as it was typed. */
export function paragraphs(text: string): string[] {
  const m = text.match(/^([\s\S]*?[.?!])\s+(Many thanks|Kind regards|Thanks|Best wishes),\s+([\s\S]+)$/);
  return m ? [m[1], `${m[2]},`, m[3]] : [text];
}

/** The first quoted passage in a string, without its quotes. */
export function quoted(s: string): string | null {
  return s.match(/"([^"]+)"/)?.[1] ?? null;
}

/* The mark beside a request in the week list: a tick for a right decision,
 * a cross for a wrong one (as the lists in Modules 2, 5 and 8). */
export function requestMark(right: boolean, decided: boolean, open: boolean): "done" | "done miss" | "now" | "" {
  if (decided) return right ? "done" : "done miss";
  return open ? "now" : "";
}
