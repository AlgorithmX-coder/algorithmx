"use client";

/* The AI Fluent library's per-tool block (Learn kind `toolFacts`): what
 * each tool can do now, read from app/ai-fluent/toolFacts.ts. The
 * learner's own tool shows first; the other three are one tap away.
 *
 * "Which version is this?" and the drawings lines (module 320) are open. The six things (module 101) are six
 * rows, each its name and a one-line answer for this tool, opening to the
 * detail; other topics open per line. A block with only one topic (most
 * modules) shows its lines open, up to four for one tool, so the screen
 * never looks empty. A UK tag shows only when there is
 * something to say; the footer says the rest once. Plan and source sit on
 * one quiet line. Nothing here is lesson text: the file is replaced
 * monthly without touching the module. */

import "./tfx.css";
import { useState, type ReactNode } from "react";
import { TOOL_LABEL, TOOLS as TOOL_IDS, type Tool, type ToolFactTopic } from "@/app/ai-cleared/engine/types";
import { TOOLS } from "@/app/corporate-v2/shell/Workstation";
import { CAN_LABEL, CAN_SUMMARY, checkedOn, factsFor, UK_FOOTER, ukTag, type CanKind, type ToolFact } from "@/app/ai-fluent/toolFacts";

const TOPIC_HEAD: Record<ToolFactTopic, string> = {
  version: "Which version is this?",
  can: "What it can do",
  handover: "Handing over a job",
  drawings: "Drawings and CAD files",
  sheets: "Spreadsheets",
  invoices: "Invoices and payments",
  files: "Reading your files",
  helper: "A helper on your documents",
  schedule: "A job on a schedule",
  clicks: "AI that clicks for you",
  instruct: "Saved instructions and memory",
  finance: "Finance",
  mail: "Email and calendar",
  docs: "Documents and slides",
  meetings: "Meeting notes",
  research: "Research with sources",
  photos: "Photos and handwriting",
  phone: "On your phone",
  study: "Study help and quizzes",
};

/* Topics short enough to show open, one line under another. */
const OPEN_TOPICS: ToolFactTopic[] = ["version", "drawings"];

/* Most lines a one-topic block shows open for one tool; past this it keeps
 * its folds, so the list stays about a phone screen long. */
export const OPEN_MAX_LINES = 4;

/* Open when the topic is short, or when it is the block's only topic and
 * this tool has no more than OPEN_MAX_LINES lines on it. The six things
 * ("can") keep their rows: each row already shows its answer. */
export function showsOpen(topics: ToolFactTopic[], topic: ToolFactTopic, lines: number): boolean {
  if (topic === "can") return false;
  return OPEN_TOPICS.includes(topic) || (topics.length === 1 && lines <= OPEN_MAX_LINES);
}

const CAN_ORDER: CanKind[] = ["read", "lookup", "file", "apps", "remember", "job"];

export default function ToolFactsBlock({ topics, tool }: { topics: ToolFactTopic[]; tool: Tool }) {
  const [shown, setShown] = useState<Tool>(tool);
  const [open, setOpen] = useState<string | null>(null);
  const order = [tool, ...TOOL_IDS.filter((t) => t !== tool)];
  const toggle = (id: string) => setOpen((o) => (o === id ? null : id));
  const pick = (t: Tool) => {
    setShown(t);
    setOpen(null);
  };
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
            onClick={() => pick(t)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              e.preventDefault();
              const at = order.indexOf(t);
              const next = order[(at + (e.key === "ArrowRight" ? 1 : order.length - 1)) % order.length];
              pick(next);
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
            <section key={topic} className="tfx-sec" aria-labelledby={`tfx-h-${topic}`}>
              <h2 className="tfx-h" id={`tfx-h-${topic}`}>
                {TOPIC_HEAD[topic]}
              </h2>
              {showsOpen(topics, topic, facts.length) ? (
                <ul className="tfx-list">
                  {facts.map((f) => (
                    <li key={f.feature} className="tfx-open">
                      <Line f={f} />
                    </li>
                  ))}
                </ul>
              ) : topic === "can" ? (
                <ul className="tfx-rows">
                  {CAN_ORDER.map((k) => {
                    const rows = facts.filter((f) => f.can === k);
                    if (!rows.length) return null;
                    const id = `${shown}-${k}`;
                    return (
                      <Fold key={k} id={id} open={open === id} onToggle={() => toggle(id)} name={CAN_LABEL[k]} answer={CAN_SUMMARY[shown][k]}>
                        {rows.map((f) => (
                          <Line key={f.feature} f={f} />
                        ))}
                      </Fold>
                    );
                  })}
                </ul>
              ) : (
                <ul className="tfx-rows">
                  {facts.map((f) => {
                    const id = `${shown}-${f.feature}`;
                    return (
                      <Fold key={f.feature} id={id} open={open === id} onToggle={() => toggle(id)} name={f.feature} tag={ukTag(f) ?? undefined}>
                        <Line f={f} bare />
                      </Fold>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
        <p className="tfx-foot">
          Checked {checkedOn(factsFor(shown, topics))} on each maker&apos;s own pages. {UK_FOOTER} The names on your screen may differ.
        </p>
      </div>
    </div>
  );
}

/* One collapsed row: a real button with aria-expanded, its region under it. */
function Fold({ id, open, onToggle, name, answer, tag, children }: { id: string; open: boolean; onToggle: () => void; name: string; answer?: string; tag?: string; children: ReactNode }) {
  const safe = id.replace(/[^a-z0-9-]+/gi, "-");
  return (
    <li className="tfx-fold" data-open={open ? "true" : undefined}>
      <button type="button" className="tfx-fold-btn" aria-expanded={open} aria-controls={`tfx-r-${safe}`} id={`tfx-b-${safe}`} onClick={onToggle}>
        <span className="tfx-fold-t">
          <b>{name}</b>
          {answer && <span>{answer}</span>}
        </span>
        {tag && <span className="tfx-uk">{tag}</span>}
        <span className="tfx-chev" aria-hidden="true" />
      </button>
      <div className="tfx-fold-body" id={`tfx-r-${safe}`} role="region" aria-labelledby={`tfx-b-${safe}`} hidden={!open}>
        {children}
      </div>
    </li>
  );
}

/* One fact: its name and detail, the UK tag when there is one, and plan
 * and source on one quiet line. `bare` drops the name (the row has it). */
function Line({ f, bare }: { f: ToolFact; bare?: boolean }) {
  const tag = ukTag(f);
  return (
    <div className="tfx-line">
      {!bare && (
        <b>
          {f.feature}
          {tag && <span className="tfx-uk">{tag}</span>}
        </b>
      )}
      <p>{f.detail}</p>
      <p className="tfx-quiet">
        {f.plan} ·{" "}
        <a href={f.source} target="_blank" rel="noopener noreferrer">
          source<span className="tfx-sr"> for {f.feature}, opens in a new tab</span>
        </a>
      </p>
    </div>
  );
}
