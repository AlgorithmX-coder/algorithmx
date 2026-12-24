import type { InboxMessage, InboxPractise, InboxTell } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_2 } from "@/app/cyber-awareness/manifests/module2";

/* Showpiece B: the Cyber Awareness Module 2 inbox, one message per real
 * app. Everything the learner reads in a message comes from the module 2
 * manifest. This file only adds what the real app needs to draw it (an
 * address, initials, which app it lands in) and the marking, which follows
 * the live player's rules word for word. */

export const FIRM = {
  name: "Marlow Fenwick LLP",
  contactName: "Priya Nair",
  contactRole: "Head of IT and Security",
  /* Invented, like every address in the course. */
  domain: "marlowfenwick.example",
};
export const LEARNER = { name: "Hannah", address: `hannah@${FIRM.domain}` };

export type Learner = { name: string; address: string };

/* The learner as the inbox draws them: their own name (the player's
 * learnerName), and an address made from it the way Module 1 makes one,
 * falling back to "me" when the name has no letters. Without a name (the
 * standalone showpiece) it is the showpiece's own LEARNER. */
export function learnerOf(name?: string): Learner {
  if (name === undefined) return LEARNER;
  return { name, address: `${name.toLowerCase().replace(/[^a-z]/g, "") || "me"}@${FIRM.domain}` };
}

export type AppId = "outlook" | "teams" | "phone";
export const APP_OF: Record<InboxMessage["channel"], AppId> = { email: "outlook", teams: "teams", sms: "phone" };
export const APP_NAME: Record<AppId, string> = { outlook: "Outlook", teams: "Teams", phone: "Phone" };

export function fillFirm(s: string): string {
  return s
    .replaceAll("{{firm.name}}", FIRM.name)
    .replaceAll("{{firm.contact}}", FIRM.contactName)
    .replaceAll("{{firm.contactRole}}", FIRM.contactRole);
}

export type Msg = InboxMessage & {
  /** Index in the manifest's order. */
  i: number;
  app: AppId;
  phish: boolean;
  /** The address or number the app shows behind the display name. */
  address: string;
  /** For the phone: is the sender a saved contact? */
  saved?: boolean;
};

function addressOf(m: InboxMessage): string {
  if (m.channel === "email") return m.realFrom;
  if (m.channel === "sms") return (m.realFrom.match(/07\d{3} \d{6}/) ?? [m.from])[0];
  /* Teams: the account's sign-in address. Inside the firm, the firm's own
   * domain; outside, the domain the manifest names. */
  if (m.external) {
    const dom = m.realFrom.match(/[a-z0-9-]+\.example/)?.[0] ?? "outside.example";
    return `helpdesk@${dom}`;
  }
  return `${m.from.toLowerCase().replace(/[^a-z ]/g, "").trim().replace(/\s+/g, ".")}@${FIRM.domain}`;
}

const practise = (() => {
  const block = AWARENESS_MODULE_2.tracks.general ?? Object.values(AWARENESS_MODULE_2.tracks)[0];
  return block!.practise as InboxPractise;
})();

export const TASK = fillFirm(practise.task);
export const SCENE = fillFirm(practise.scene ?? "");
export const TELLS: InboxTell[] = practise.tells;
export const DOCK = AWARENESS_MODULE_2.dock ?? [];

export const MSGS: Msg[] = practise.messages.map((raw, i) => {
  const m: InboxMessage = {
    ...raw,
    from: fillFirm(raw.from),
    realFrom: fillFirm(raw.realFrom),
    subject: raw.subject ? fillFirm(raw.subject) : undefined,
    text: fillFirm(raw.text),
    why: fillFirm(raw.why),
  };
  return {
    ...m,
    i,
    app: APP_OF[m.channel],
    phish: !!m.tells?.length,
    address: addressOf(m),
    saved: m.channel === "sms" ? !/^[+0-9]/.test(m.from) : undefined,
  };
});

export const byApp = (app: AppId) => MSGS.filter((m) => m.app === app);

/* ---------- marking ---------- */

export type Pick = {
  call: "phish" | "fine";
  /** The tells the learner has picked so far (phish only, or a missed phish). */
  tells?: string[];
  /** Set once a full set of picks had a wrong tell in it. */
  missed?: boolean;
};
export type Picks = Record<number, Pick>;

export const tellLabel = (id: string) => TELLS.find((t) => t.id === id)?.label ?? id;

/** How many tells give this message away, so how many the learner picks. */
export const needOf = (m: Msg) => m.tells?.length ?? 0;

const pickedOf = (p: Pick | undefined) => p?.tells ?? [];

/** Every tell that gives this phish away is picked, and nothing else. */
export function isNamed(m: Msg, p: Pick | undefined): boolean {
  const got = pickedOf(p);
  return m.phish && got.length === needOf(m) && got.every((t) => (m.tells ?? []).includes(t));
}

/** Has this message been fully dealt with (a call, and every tell named
 * for a phish; the learner picks them all, with hints, until right)? */
export function isDone(m: Msg, p: Pick | undefined): boolean {
  if (!p) return false;
  return m.phish ? isNamed(m, p) : true;
}

/** A message's mark in the coach's list (the shell's cv2-list classes), as
 * Module 5's outbox list has it: a tick once sorted with the right call, a
 * cross once sorted with any other (UAT 12-24: a wrong call showed the same
 * green tick), the ring on the open one. The right call is the result's:
 * a phish reported, a genuine message marked fine. */
export function listMark(m: Msg, p: Pick | undefined, open: boolean): "done" | "done miss" | "now" | "" {
  if (p && isDone(m, p)) return p.call === (m.phish ? "phish" : "fine") ? "done" : "done miss";
  return open ? "now" : "";
}

/** A tap on a tell chip: picks or unpicks it, up to the number of tells
 * the phish has. With a full set that has a wrong one in it, a tap on
 * another chip swaps it in for the first wrong one. A full set with a
 * wrong tell in it is remembered (`missed`) for the result. Nothing
 * changes once every tell is named. */
export function toggleTell(m: Msg, p: Pick, id: string): Pick {
  if (!m.phish || isNamed(m, p)) return p;
  const right = m.tells ?? [];
  const got = pickedOf(p);
  let next: string[];
  if (got.includes(id)) next = got.filter((t) => t !== id);
  else if (got.length < needOf(m)) next = [...got, id];
  else {
    const wrong = got.findIndex((t) => !right.includes(t));
    if (wrong < 0) return p;
    next = got.map((t, i) => (i === wrong ? id : t));
  }
  const missed = !!p.missed || (next.length === needOf(m) && !next.every((t) => right.includes(t)));
  return { ...p, tells: next, ...(missed ? { missed } : {}) };
}

/** A chip's state, marked only once a full set is picked, so the learner
 * sees which of their picks are right and which to swap. */
export function tellState(m: Msg, p: Pick, id: string): "" | "right" | "wrong" {
  const got = pickedOf(p);
  if (!got.includes(id) || got.length < needOf(m)) return "";
  return (m.tells ?? []).includes(id) ? "right" : "wrong";
}

const WORDS = ["none", "one", "two", "three", "four", "five"];
const word = (n: number) => WORDS[n] ?? String(n);

/** The question over the tells, saying how many to pick. */
export function tellAsk(m: Msg, p: Pick): string {
  const need = needOf(m);
  if (isNamed(m, p)) return need > 1 ? "The tells" : "The tell";
  const many = need > 1;
  const ask = p.call === "phish" ? "What gave it away?" : many ? "Which tells give it away?" : "Which tell gives it away?";
  return `${ask} Pick ${word(need)}.`;
}

/** The line under the chips while the tells are still being picked: how
 * many are left, or which picks to swap, with a nudge towards one still
 * missing that does not name it. Null when there is nothing to say. */
export function tellNudge(m: Msg, p: Pick): string | null {
  const need = needOf(m);
  const got = pickedOf(p);
  if (!m.phish || isNamed(m, p) || got.length === 0) return null;
  if (got.length < need) return `${got.length} of ${need} picked. Pick ${word(need - got.length)} more.`;
  const right = m.tells ?? [];
  const tell = TELLS.find((t) => t.id === right.find((r) => !got.includes(r)));
  const hint = tell ? (tell.hint ?? tell.desc) : "";
  const wrong = got.filter((t) => !right.includes(t)).length;
  const lead = need === 1 ? "Not that one. Pick another." : `${need - wrong} of ${need} right. Swap the ${wrong === 1 ? "one" : "ones"} in red for another.`;
  return hint ? `${lead} ${hint}` : lead;
}

export type Outcome = { tone: "ok" | "warn" | "crit"; title: string };

/** The verdict headline, in the live player's own words. A phish has one
 * once every tell is named. */
export function outcome(m: Msg, p: Pick): Outcome | null {
  if (!m.phish) {
    return p.call === "fine" ? { tone: "ok", title: "Right, this one is genuine." } : { tone: "ok", title: "This one is genuine. Flagging it cost nothing." };
  }
  if (!isNamed(m, p)) return null;
  if (p.call === "phish") return { tone: "ok", title: "Correct." };
  return { tone: "warn", title: `Right ${needOf(m) > 1 ? "tells" : "tell"}, though it got past you first.` };
}

/** The call's own verdict on a phish, before its tells are named: right
 * when it was reported, as a right call on a genuine message is. */
export function callVerdict(m: Msg, p: Pick): Outcome | null {
  if (!m.phish || isNamed(m, p)) return null;
  return p.call === "phish" ? { tone: "ok", title: "Right, this one is phishing." } : { tone: "crit", title: "This one is phishing." };
}

export type Score = {
  sorted: number;
  done: boolean;
  phishes: number;
  caught: number;
  flaggedGenuine: number;
  clearedGenuine: number;
  /** Phishes whose tells were all named first time. */
  tellsRight: number;
  /** Calls that were right: phish reported, genuine cleared. */
  rightCalls: number;
};

export function score(picks: Picks): Score {
  const phishes = MSGS.filter((m) => m.phish);
  const sorted = MSGS.filter((m) => picks[m.i]).length;
  const caught = phishes.filter((m) => picks[m.i]?.call === "phish").length;
  const flaggedGenuine = MSGS.filter((m) => !m.phish && picks[m.i]?.call === "phish").length;
  const clearedGenuine = MSGS.filter((m) => !m.phish && picks[m.i]?.call === "fine").length;
  /* Tells named right first time: every tell, with no wrong set on the way. */
  const tellsRight = phishes.filter((m) => isNamed(m, picks[m.i]) && !picks[m.i]?.missed).length;
  return {
    sorted,
    done: MSGS.every((m) => isDone(m, picks[m.i])),
    phishes: phishes.length,
    caught,
    flaggedGenuine,
    clearedGenuine,
    tellsRight,
    rightCalls: caught + clearedGenuine,
  };
}

/** The line under the result, as the live player writes it. */
export function summaryLine(s: Score): string {
  return `All ${MSGS.length} sorted. You caught ${s.caught} of ${s.phishes} phishes${s.flaggedGenuine ? ` and flagged ${s.flaggedGenuine} genuine message${s.flaggedGenuine > 1 ? "s" : ""}, which is fine` : ""}.`;
}

export function hostOf(href: string): string {
  return href.replace(/^https?:\/\//, "").split("/")[0];
}

/* Initials as Outlook and Teams draw them. */
export function initials(name: string): string {
  const w = name.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
  if (!w.length) return "?";
  if (w.length === 1) return w[0][0].toUpperCase();
  return (w[0][0] + w[w.length - 1][0]).toUpperCase();
}
