"use client";

/* Small shared pieces of the Outlook surfaces: the persona avatar (same
 * colours and initials as the approved inbox Outlook), attachment chips and
 * the Windows caption buttons. */

import { FileGlyph } from "@/app/desk-ready/v2/win11/icons";
import { Fx } from "./icons";
import type { MailAttachment, MailPara } from "./types";

/** A message body as plain text, as the message list's preview line and a
 * Windows notification show it. */
export function bodyText(body: MailPara[]): string {
  return body.map((p) => (typeof p === "string" ? p : p.label)).join(" ");
}

/* The approved Outlook's avatar palette and hash (inbox/Outlook.tsx), so a
 * person has the same colour on every surface. */
const AVATAR = ["#0F6CBD", "#8764B8", "#C239B3", "#CA5010", "#498205", "#038387", "#986F0B", "#4F6BED", "#D13438", "#00727A", "#5C2E91", "#8E562E"];
export function avatarColour(seed: string): string {
  let h = 0;
  for (const c of seed.toLowerCase()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return AVATAR[h % AVATAR.length];
}

export function initialsOf(name: string): string {
  const w = name.replace(/[(].*?[)]/g, "").replace(/[^A-Za-z0-9 ]/g, " ").split(" ").filter(Boolean);
  if (!w.length) return "?";
  if (w.length === 1) return w[0].slice(0, 2).toUpperCase();
  return (w[0][0] + w[w.length - 1][0]).toUpperCase();
}

export function Av({ name, seed, s }: { name: string; seed: string; s: number }) {
  return (
    <span className="ibo-av" style={{ width: s, height: s, background: avatarColour(seed), fontSize: Math.round(s * 0.38) }} aria-hidden="true">
      {initialsOf(name)}
    </span>
  );
}

/** An attachment as Outlook shows it: the file-type icon, the name, the
 * size, and a button at the right end (remove while writing, more actions
 * on a received message). */
export function AttachmentChip({
  a,
  onOpen,
  end,
  onEnd,
}: {
  a: MailAttachment;
  onOpen?: () => void;
  end: "remove" | "more";
  onEnd?: () => void;
}) {
  return (
    <span className="olx-att" title={a.name}>
      <button type="button" className="olx-att-main" onClick={onOpen}>
        <FileGlyph name={a.name} size={30} />
        <span className="olx-att-text">
          <span className="olx-att-name">{a.name}</span>
          <span className="olx-att-size">{a.size}</span>
        </span>
      </button>
      <button type="button" className="olx-att-end" aria-label={end === "remove" ? `Remove ${a.name}` : "More actions"} title={end === "remove" ? "Remove attachment" : "More actions"} onClick={onEnd}>
        {end === "remove" ? <Fx n="dismiss_16_regular" s={14} /> : <Fx n="chevron_down_12_regular" s={12} />}
      </button>
    </span>
  );
}
