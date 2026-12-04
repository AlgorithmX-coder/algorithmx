/* Pure helpers for the iPhone surfaces. No React, so they are tested on
 * their own (logic.test.ts). */

export type PhoneAppId = "authenticator" | "whatsapp" | "messages" | "phone" | "outlook" | "teams" | "safari";

export type PhoneNotification = {
  id: string;
  app: PhoneAppId;
  /** Bold first line. iOS shows no app name, only the icon. */
  title?: string;
  body?: string;
  /** "now", "2m ago", "09:03". */
  when: string;
  /** Small grey capitals above the title, as iOS draws "TIME SENSITIVE". */
  label?: string;
  /** Notifications with the same group stack together. Defaults to the app. */
  group?: string;
};

export type NotificationGroup = { key: string; app: PhoneAppId; items: PhoneNotification[] };

/** iOS groups notifications by app (or by thread inside an app), newest on
 * top. The input is newest first; groups keep the order in which their
 * newest notification appears. */
export function groupNotifications(list: PhoneNotification[]): NotificationGroup[] {
  const out: NotificationGroup[] = [];
  const at = new Map<string, NotificationGroup>();
  for (const n of list) {
    const key = n.group ?? n.app;
    let g = at.get(key);
    if (!g) {
      g = { key, app: n.app, items: [] };
      at.set(key, g);
      out.push(g);
    }
    g.items.push(n);
  }
  return out;
}

/** "4 more notifications" under the top card of a collapsed stack. */
export function moreLabel(count: number): string {
  const more = count - 1;
  if (more <= 0) return "";
  return `${more} more notification${more === 1 ? "" : "s"}`;
}

/** A UK number as WhatsApp shows it: international format with the
 * leading zero dropped. "07700 900631" becomes "+44 7700 900631". Anything
 * already international, or not a UK number, is returned as given. */
export function waNumber(n: string): string {
  const s = n.trim();
  if (s.startsWith("+")) return s;
  const digits = s.replace(/\D/g, "");
  if (!/^0\d{9,10}$/.test(digits)) return s;
  const rest = digits.slice(1);
  /* mobiles: 7xxx xxxxxx; London and others: keep the grouping iOS uses. */
  if (rest.startsWith("7")) return `+44 ${rest.slice(0, 4)} ${rest.slice(4)}`;
  if (rest.startsWith("20")) return `+44 ${rest.slice(0, 2)} ${rest.slice(2, 6)} ${rest.slice(6)}`;
  return `+44 ${rest.slice(0, 4)} ${rest.slice(4)}`;
}

/** The dialler shows what you type grouped as iOS does for UK numbers:
 * "07700900374" reads "07700 900374", "01632960552" reads "01632 960552". */
export function formatDialled(raw: string): string {
  const d = raw.replace(/[^\d*#+]/g, "");
  if (/^0\d{5,}$/.test(d)) {
    if (d.startsWith("020")) return d.length > 3 ? `${d.slice(0, 3)} ${d.slice(3, 7)}${d.length > 7 ? " " + d.slice(7) : ""}` : d;
    return `${d.slice(0, 5)} ${d.slice(5)}`;
  }
  return d;
}

/** Digits only, for comparing a dialled number with one on file. */
export function sameNumber(a: string, b: string): boolean {
  const norm = (x: string) => {
    const d = x.replace(/\D/g, "");
    return d.startsWith("44") ? "0" + d.slice(2) : d;
  };
  return norm(a) !== "" && norm(a) === norm(b);
}

/** The letters under each key on the dialler and the number pad. */
export const KEY_LETTERS: Record<string, string> = {
  "1": "",
  "2": "ABC",
  "3": "DEF",
  "4": "GHI",
  "5": "JKL",
  "6": "MNO",
  "7": "PQRS",
  "8": "TUV",
  "9": "WXYZ",
  "0": "+",
  "*": "",
  "#": "",
};

/** Seconds on a call as the Phone app shows them: 00:07, 01:24, 1:02:05. */
export function callClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${String(m).padStart(2, "0")}:${ss}`;
}

/** Initials for a monogram, as Contacts makes them: first and last word. */
export function monogram(name: string): string {
  const words = name
    .replace(/,.*$/, "")
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w));
  if (!words.length) return "";
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (first + last).toUpperCase();
}

/** How many words of a caption are on screen after `ms` milliseconds, at
 * one word every `per` milliseconds. Live Captions writes in as speech is
 * heard, a word or two at a time. */
export function wordsShown(text: string, ms: number, per = 240): number {
  const total = text.split(/\s+/).filter(Boolean).length;
  return Math.min(total, Math.max(0, Math.floor(ms / per) + 1));
}
