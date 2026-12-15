"use client";

/* The AI Fluent library's per-tool block (Learn kind `toolFacts`): what
 * each tool can do now, read from app/ai-fluent/toolFacts.ts. The
 * learner's own tool shows first; the other three are one tap away. Each
 * line carries its UK mark, the kind of plan that has it, its source and
 * the date it was checked. Nothing here is lesson text: the file is
 * replaced monthly without touching the module. */

import "./tfx.css";
import { useState } from "react";
import { TOOL_LABEL, TOOLS as TOOL_IDS, type Tool, type ToolFactTopic } from "@/app/ai-cleared/engine/types";
import { TOOLS } from "@/app/corporate-v2/shell/Workstation";
import { CAN_LABEL, FACTS_CHECKED, factsFor, ukText, type CanKind, type ToolFact } from "@/app/ai-fluent/toolFacts";

const TOPIC_HEAD: Record<ToolFactTopic, string> = {
  version: "Which version is this?",
  can: "What it can do",
  handover: "Handing over a job",
};

const CAN_ORDER: CanKind[] = ["read", "lookup", "file", "apps", "remember", "job"];

export default function ToolFactsBlock({ topics, tool }: { topics: ToolFactTopic[]; tool: Tool }) {
  const [shown, setShown] = useState<Tool>(tool);
  const order = [tool, ...TOOL_IDS.filter((t) => t !== tool)];
  return (
    <div className="tfx">
      <div className="tfx-tabs" role="tablist" aria-label="Choose a tool">
        {order.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            id={`tfx-tab-${t}`}
            aria-selected={t === shown}
            aria-controls="tfx-panel"
            className="tfx-tab"
            data-on={t === shown ? "true" : undefined}
            onClick={() => setShown(t)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              e.preventDefault();
              const at = order.indexOf(t);
              const next = order[(at + (e.key === "ArrowRight" ? 1 : order.length - 1)) % order.length];
              setShown(next);
              document.getElementById(`tfx-tab-${next}`)?.focus();
            }}
            tabIndex={t === shown ? 0 : -1}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={TOOLS[t].logo} alt="" />
            <span>{TOOL_LABEL[t]}</span>
            {t === tool && <small>Yours</small>}
          </button>
        ))}
      </div>
      <div className="tfx-panel" id="tfx-panel" role="tabpanel" aria-labelledby={`tfx-tab-${shown}`}>
        {topics.map((topic) => {
          const facts = factsFor(shown, [topic]);
          if (!facts.length) return null;
          return (
            <section key={topic} className="tfx-sec" aria-label={TOPIC_HEAD[topic]}>
              <h2 className="tfx-h">{TOPIC_HEAD[topic]}</h2>
              {topic === "can" ? (
                CAN_ORDER.map((k) => {
                  const rows = facts.filter((f) => f.can === k);
                  if (!rows.length) return null;
                  return (
                    <div key={k} className="tfx-group">
                      <h3 className="tfx-gh">{CAN_LABEL[k]}</h3>
                      <ul className="tfx-list">{rows.map((f) => <Row key={f.feature} f={f} />)}</ul>
                    </div>
                  );
                })
              ) : (
                <ul className="tfx-list">{facts.map((f) => <Row key={f.feature} f={f} />)}</ul>
              )}
            </section>
          );
        })}
        <p className="tfx-foot">Checked {FACTS_CHECKED} on each maker&apos;s own pages. These change every month, and your company may switch things off. The names on your screen may differ.</p>
      </div>
    </div>
  );
}

function Row({ f }: { f: ToolFact }) {
  return (
    <li className="tfx-row">
      <div className="tfx-main">
        <b>{f.feature}</b>
        <p>{f.detail}</p>
      </div>
      <div className="tfx-meta">
        <span className="tfx-uk" data-uk={f.uk}>{ukText(f)}</span>
        <span className="tfx-plan">{f.plan}</span>
        <a className="tfx-src" href={f.source} target="_blank" rel="noopener noreferrer">
          Source, checked {f.checked} <span aria-hidden="true">↗</span>
          <span className="tfx-sr"> (opens in a new tab)</span>
        </a>
      </div>
    </li>
  );
}
