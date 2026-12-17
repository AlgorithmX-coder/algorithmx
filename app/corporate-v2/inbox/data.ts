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
  /** The tell the learner named (phish only, or a missed phish). */
  tell?: string;
};
export type Picks = Record<number, Pick>;

export const tellLabel = (id: string) => TELLS.find((t) => t.id === id)?.label ?? id;

/** Has this message been fully dealt with (a call, and a tell for a phish)? */
export function isDone(m: Msg, p: Pick | undefined): boolean {
  if (!p) return false;
  return m.phish ? !!p.tell : true;
}

export type Outcome = { tone: "ok" | "warn" | "crit"; title: string };

/** The verdict headline, in the live player's own words. */
export function outcome(m: Msg, p: Pick): Outcome | null {
  if (!m.phish) {
    return p.call === "fine" ? { tone: "ok", title: "Right, this one is genuine." } : { tone: "ok", title: "This one is genuine. Flagging it cost nothing." };
  }
  if (!p.tell) return null;
  const right = (m.tells ?? []).includes(p.tell);
  if (right && p.call === "phish") return { tone: "ok", title: "Correct." };
  if (right) return { tone: "warn", title: "Right tell, though it got past you first." };
  return { tone: p.call === "phish" ? "warn" : "crit", title: `Not quite. The main tell: ${tellLabel((m.tells ?? [])[0])}.` };
}

export type Score = {
  sorted: number;
  done: boolean;
  phishes: number;
  caught: number;
  flaggedGenuine: number;
  clearedGenuine: number;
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
  const tellsRight = phishes.filter((m) => !!picks[m.i]?.tell && (m.tells ?? []).includes(picks[m.i]!.tell!)).length;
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
