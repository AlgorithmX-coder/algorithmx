"use client";

/* AI Cleared Module 5, Learn "How to read an approval" (UAT 12-24): the
 * practice's approval card, drawn still, with numbered callouts on the
 * four things to read. The numbers match the cards under it. Same classes
 * as the card in ApprovalsPractice.tsx, so the two look alike; nothing
 * here can be pressed. Every word comes from the manifest, the tool's
 * name and the practice's button labels. */

import "./approvals.css";
import type { ApprovalFigure as Figure, Tool } from "@/app/ai-cleared/engine/types";
import { TOOLS } from "@/app/corporate-v2/shell/Workstation";
import { CHOICE_LABEL } from "./logic";

const BUTTONS = ["once", "always", "deny", "stop"] as const;

function Pin({ n }: { n: number }) {
  return (
    <span className="cc6-fig-pin" aria-hidden="true">
      {n}
    </span>
  );
}

export default function ApprovalFigure({ f, tool, last, t }: { f: Figure; tool: Tool; last: number; t: (s: string) => string }) {
  return (
    <figure className="cc6-fig" aria-label={`An approval card. Numbers 1 to ${last} mark the ${last} things to read, in the order of the cards.`}>
      <div className="cc6-card cc6-fig-card">
        <header className="cc6-fig-part">
          <Pin n={1} />
          <span className="cc6-who">{TOOLS[tool].name} wants to</span>
          <h3>{t(f.action)}</h3>
        </header>
        <dl>
          {f.rows.map((r, k) => (
            <div key={k} className="cc6-fig-part">
              {r.callout && <Pin n={r.callout} />}
              <dt>{t(r.label)}</dt>
              <dd>{t(r.value)}</dd>
            </div>
          ))}
          <div className="cc6-src cc6-fig-part">
            <Pin n={last} />
            <dt>Asked by</dt>
            <dd>{t(f.source)}</dd>
          </div>
        </dl>
        <div className="cc6-btns" aria-hidden="true">
          {BUTTONS.map((id) => (
            <span key={id} className="cc6-btn" data-id={id}>
              {CHOICE_LABEL[id]}
            </span>
          ))}
        </div>
      </div>
    </figure>
  );
}
