import type { FirmView, LearnScreen } from "@/app/ai-cleared/engine/types";
import { cardsFor, withoutTapLine } from "@/app/corporate-v2/player/screens";
import { eyebrowText } from "@/app/corporate-v2/shell/eyebrowText";
import { MAX_NOTE_BODY, MAX_NOTE_TITLE } from "./notes";

/* A Learn screen as a note ("Save to my notes", UAT 12-14 point 21): its
 * title, and its words as plain text, read from the manifest exactly as the
 * screen reads them. A good prompt leads (the After before the Before). */

const unmark = (s: string) => s.replace(/\*\*([^*]+)\*\*/g, "$1");

export function learnScreenTitle(L: LearnScreen, moduleTitle: string): string {
  const m = /^Learn\s*·\s*(.+)$/.exec(L.eyebrow.trim());
  const s = m ? m[1] : moduleTitle;
  return (s.charAt(0).toUpperCase() + s.slice(1)).slice(0, MAX_NOTE_TITLE);
}

export function learnScreenText(L: LearnScreen, t: (s: string) => string, firm: FirmView): string {
  const out: string[] = [withoutTapLine(t(L.heading))];
  const lead = "lead" in L && L.lead ? withoutTapLine(t(L.lead)) : "";
  if (lead) out.push(lead);
  switch (L.kind) {
    case "cards":
      for (const c of cardsFor(L, firm)) out.push([`${t(c.title)}${c.tag ? ` (${eyebrowText(t(c.tag))})` : ""}: ${t(c.body)}`, c.detail ? t(c.detail) : ""].filter(Boolean).join("\n"));
      break;
    case "reveal":
      L.items.forEach((it, k) => out.push(`${k + 1}. ${t(it.title)}\n${t(it.body)}`));
      break;
    case "timeline":
      for (const line of [L.after, L.before]) out.push([`${t(line.label)}:`, ...line.steps.map((s, k) => `${k + 1}. ${t(s)}`)].join("\n"));
      break;
    case "beforeAfter":
      out.push(`After, the prompt:\n${t(L.after.prompt)}`, `What it gave:\n${unmark(t(L.after.reply))}`, t(L.after.note), `Before, the prompt:\n${t(L.before.prompt)}`, t(L.before.note));
      break;
    case "compare":
      out.push(`${t(L.after.label)}:\n${L.after.parts.map((p) => t(p.text)).join("")}`, t(L.after.note), `${t(L.before.label)}:\n${L.before.parts.map((p) => t(p.text)).join("")}`);
      break;
    case "toggles":
      for (const g of L.toggles) out.push(`${t(g.label)}: ${t(g.on)}`);
      break;
    case "tiles":
      for (const tile of L.tiles) out.push(`${t(tile.title)}: ${t(tile.body)}`);
      break;
    case "contact":
      L.script.forEach((s, k) => out.push(`${k + 1}. ${t(s)}`));
      break;
    default:
      break;
  }
  if (L.kind !== "intro" && "note" in L && typeof L.note === "string" && L.note) out.push(t(L.note));
  return out.join("\n\n").slice(0, MAX_NOTE_BODY);
}
