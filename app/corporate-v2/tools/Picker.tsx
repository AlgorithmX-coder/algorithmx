"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TOOLS, type ToolId } from "../shell/Workstation";
import "./picker.css";

/* The tool picker: the learner says which AI tool the firm uses, and
 * every activity after this runs on that tool. The dev front door shows it
 * with the showpiece links; a live course shows it at <course>/tool with
 * its own eyebrow, and returns to `fallback` when there is no ?back=.
 *
 * AI Fluent asks it as the course's first question and keeps the answer on
 * the learner's account: it passes its own heading and lead, the firm's
 * tool to mark (`firmTool`) and `saveUrl`. A failed or slow save never
 * traps anyone: they go on, and the course home is told the pick in its
 * address (?tool=) so it does not ask again. Without `saveUrl` (AI Cleared,
 * Cyber Awareness, the dev door) nothing changes. */

const ORDER: ToolId[] = ["copilot", "chatgpt", "claude", "gemini"];
/* Long enough for a cold server; short enough that nobody waits on a hung save. */
const SAVE_TIMEOUT_MS = 12000;

async function saveTool(url: string, id: ToolId): Promise<boolean> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), SAVE_TIMEOUT_MS);
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tool: id }), signal: ctl.signal });
    return r.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export default function Picker({
  eyebrow = "AI Cleared · Marlow Fenwick LLP",
  fallback,
  devLinks = true,
  heading = "Which AI tool does your firm use?",
  lead = "Pick the one you use at work. You will practise on a full-size copy of it, signed in to your work account.",
  firmTool,
  saveUrl,
}: {
  eyebrow?: string;
  fallback?: string;
  devLinks?: boolean;
  heading?: string;
  lead?: string;
  /* Marks this tile as the firm's choice (firm learners only). */
  firmTool?: ToolId;
  /* Where to save the pick on the learner's account. */
  saveUrl?: string;
} = {}) {
  const router = useRouter();
  const [busy, setBusy] = useState<ToolId | null>(null);
  const pick = async (id: ToolId) => {
    if (busy) return;
    try {
      window.localStorage.setItem("cv2:tool", id);
    } catch {
      /* storage blocked: the query string carries the choice instead */
    }
    /* "Change" in a module sends ?back=<path>; return there. Same-site paths only. */
    let back: string | null = null;
    try {
      back = new URLSearchParams(window.location.search).get("back");
    } catch {
      back = null;
    }
    let target = back && back.startsWith("/") && !back.startsWith("//") ? back : fallback ?? `/dev/corporate-v2/paste?tool=${id}`;
    if (saveUrl) {
      setBusy(id);
      const saved = await saveTool(saveUrl, id);
      if (!saved && fallback && target === fallback) target = `${fallback}?tool=${id}`;
    }
    router.push(target);
  };
  return (
    <main className="pick">
      <div className="pick-in">
        <div className="pick-eyebrow">{eyebrow}</div>
        <h1>{heading}</h1>
        <p className="pick-lead">{lead}</p>
        <div className="pick-grid">
          {ORDER.map((id) => (
            <button key={id} type="button" className="pick-tile" data-tool={id} data-firm={firmTool === id ? "" : undefined} data-busy={busy === id ? "" : undefined} disabled={!!busy} onClick={() => pick(id)}>
              {firmTool === id && <span className="pick-firm">Your firm&rsquo;s choice</span>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={TOOLS[id].logo} alt="" />
              <span className="pick-name">{TOOLS[id].name}</span>
              <span className="pick-maker">{busy === id ? "Saving your choice" : TOOLS[id].maker}</span>
            </button>
          ))}
        </div>
        {devLinks && (
          <nav className="pick-links">
            <Link href="/dev/corporate-v2/tools">Tool gallery</Link>
            <span aria-hidden>·</span>
            <Link href="/dev/corporate-v2/inbox">Phishing inbox</Link>
          </nav>
        )}
      </div>
    </main>
  );
}
