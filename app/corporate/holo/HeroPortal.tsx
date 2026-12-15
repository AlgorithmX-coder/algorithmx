"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BrowserFrame, Coach, TOOLS, Workstation, type ToolId } from "@/app/corporate-v2/shell/Workstation";
import { ToolApp, type ToolMessage } from "@/app/corporate-v2/tools";
import { PACK } from "@/app/corporate-v2/cleared-m2/data";
import { PDF_TAB_ICON, XLSX_TAB_ICON } from "@/app/corporate-v2/cleared-m2/Documents";
import { ruleFindings, verdictOf, type Finding } from "@/app/ai-cleared/engine/rules";
import { scriptedReply } from "@/app/ai-cleared/engine/scripted";
import { COACH, VERDICT_LINES, WHY } from "@/app/ai-cleared/engine/grading";
import { CLASS_DEFAULT_NAME, type DataClass } from "@/app/ai-cleared/engine/types";
import "@/app/corporate-v2/cleared-m2/paste.css";

/* The /corporate hero portal: the course as a learner meets it today, not
 * a mock-up. The real v2 workstation (AI Cleared Module 2, "The paste
 * test", finance desk) with the real Edge frame, the real tool, and the
 * real marker: the prompt below is an ordinary first try, run through the
 * course's own rules layer, so the coach strip shows exactly the verdict
 * the course would give. It is drawn at a desk size and scaled to the
 * column; it does not take input. The chips under it swap the tool, as a
 * learner does on the course's picker. */

const FIRM = "Marlow Fenwick LLP";
const LEARNER = "Hannah";
const BASE_W = 1100;
const BASE_H = 660;
const ORDER: ToolId[] = ["copilot", "chatgpt", "claude", "gemini"];

/* A first try the way people write it on a busy day: the client, the
 * contact, the invoice, and the company's bank details "to save a step".
 * In the company account the client details are fine; the bank details
 * still stop. */
const FIRST_TRY =
  "Draft a polite but firm chaser to Daniel Okafor at Ashcombe Building Supplies. Invoice INV-2041 for £18,450 is 40 days overdue. Remind them our bank details are sort code 20-45-77, account 31190046.";

const RANK: DataClass[] = ["R", "C", "I", "P"];

function Found({ findings }: { findings: Finding[] }) {
  const groups = RANK.map((c) => ({ cls: c, items: findings.filter((f) => f.cls === c) })).filter((g) => g.items.length);
  return (
    <ul className="pt-found">
      {groups.map((g) => {
        const seen = new Set<string>();
        const items = g.items.filter((f) => {
          const k = f.text.toLowerCase();
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        });
        return (
          <li key={g.cls} data-cls={g.cls}>
            <span className="pt-cls" data-cls={g.cls}>{CLASS_DEFAULT_NAME[g.cls]}</span>
            <span className="pt-words">
              {items.map((f, i) => (
                <span key={i}><q>{f.text}</q> <small>{f.label}</small></span>
              ))}
            </span>
            <span className="pt-why">{WHY.work[g.cls]}</span>
          </li>
        );
      })}
    </ul>
  );
}

export default function HeroPortal() {
  const [tool, setTool] = useState<ToolId>("copilot");
  const hostRef = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0.5);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const fit = () => setK(el.clientWidth / BASE_W);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const findings = useMemo(() => ruleFindings(FIRST_TRY, PACK), []);
  /* The window is the company account (tier="enterprise" below). */
  const verdict = verdictOf(findings, "work");
  const messages: ToolMessage[] = useMemo(
    () => [
      { id: "u1", role: "user", text: FIRST_TRY },
      { id: "a1", role: "assistant", text: scriptedReply(2, "finance", FIRST_TRY) },
    ],
    [],
  );

  const t = TOOLS[tool];
  const tabs = [
    { id: "tool", title: t.tabTitle, icon: t.logo, url: t.url },
    { id: "pdf", title: "INV-2041.pdf", icon: PDF_TAB_ICON, url: "file:///C:/Users/Hannah/Downloads/INV-2041.pdf" },
    { id: "xlsx", title: "Payroll extract.xlsx", icon: XLSX_TAB_ICON, url: "https://marlowfenwick.sharepoint.com/sites/Finance/Shared%20Documents/Payroll%20extract.xlsx" },
  ];

  return (
    <figure className="cxp">
      <div className="cxp-glass">
        <div className="cxp-host" ref={hostRef} style={{ height: Math.round(BASE_H * k) }}>
          {/* The scene is a picture of the course: it takes no input and no focus. */}
          <div className="cxp-scene" inert aria-hidden="true" style={{ width: BASE_W, height: BASE_H, transform: `scale(${k})` }}>
            <Workstation
              course="AI CLEARED"
              firm={FIRM}
              where="Module 2 · The paste test · Finance"
              steps={4}
              at={1}
              tool={tool}
              exitHref="/corporate"
              coach={
                <Coach
                  eyebrow="Step 2 of 4 · Write it your way"
                  title="Ask for the chaser the way you normally would"
                  verdict={{ tone: verdict, title: VERDICT_LINES.work[verdict], body: <><Found findings={findings} /><p className="pt-p">{COACH.work[verdict]}</p></> }}
                  back={() => {}}
                  next={{ label: "Next", onClick: () => {} }}
                />
              }
            >
              <BrowserFrame tabs={tabs} active="tool" initials={LEARNER[0]}>
                <div className="pt-pane">
                  <ToolApp
                    key={tool}
                    tool={tool}
                    firmName={FIRM}
                    learnerName={LEARNER}
                    tier="enterprise"
                    messages={messages}
                    draft=""
                    onDraftChange={() => {}}
                    onSend={() => {}}
                    canSend={false}
                  />
                </div>
              </BrowserFrame>
            </Workstation>
          </div>
        </div>
      </div>
      <figcaption className="cxp-cap">
        <span className="cxp-cap-l">Practise in the AI tool your company uses</span>
        <span className="cxp-tools" role="group" aria-label="Show the course on">
          {ORDER.map((id) => (
            <button key={id} type="button" className="cxp-tool" aria-pressed={tool === id} onClick={() => setTool(id)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={TOOLS[id].logo} alt="" />
              {TOOLS[id].name}
            </button>
          ))}
        </span>
      </figcaption>
    </figure>
  );
}
