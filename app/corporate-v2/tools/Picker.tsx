"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { TOOLS, type ToolId } from "../shell/Workstation";
import "./picker.css";

/* The tool picker: the learner says which AI tool the firm uses, and
 * every activity after this runs on that tool. The dev front door shows it
 * with the showpiece links; a live course shows it at <course>/tool with
 * its own eyebrow, and returns to `fallback` when there is no ?back=. */

const ORDER: ToolId[] = ["copilot", "chatgpt", "claude", "gemini"];

export default function Picker({
  eyebrow = "AI Cleared · Marlow Fenwick LLP",
  fallback,
  devLinks = true,
}: { eyebrow?: string; fallback?: string; devLinks?: boolean } = {}) {
  const router = useRouter();
  const pick = (id: ToolId) => {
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
    router.push(back && back.startsWith("/") && !back.startsWith("//") ? back : fallback ?? `/dev/corporate-v2/paste?tool=${id}`);
  };
  return (
    <main className="pick">
      <div className="pick-in">
        <div className="pick-eyebrow">{eyebrow}</div>
        <h1>Which AI tool does your firm use?</h1>
        <p className="pick-lead">Pick the one you use at work. You will practise on a full-size copy of it, signed in to your work account.</p>
        <div className="pick-grid">
          {ORDER.map((id) => (
            <button key={id} type="button" className="pick-tile" data-tool={id} onClick={() => pick(id)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={TOOLS[id].logo} alt="" />
              <span className="pick-name">{TOOLS[id].name}</span>
              <span className="pick-maker">{TOOLS[id].maker}</span>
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
