"use client";

/* Dev gallery for the Excel surface with the Copilot pane (X1). The sheet,
 * the prompts and the replies come from AI Fluent module 6 (finance desk):
 * the aged debtors export (app/ai-fluent/desks/finance.ts) and the
 * manifest's prompts, reply and spot sentences
 * (app/ai-fluent/manifests/module6.ts). Where the course has no value
 * (the run date, the "% of total" column worked from the amounts, the
 * hidden notes tab), it is marked PLACEHOLDER below. Nothing is sent. */

import "@/app/corporate-v2/inbox/inbox.css";
import "@/app/corporate-v2/tools/gallery.css";
import { useEffect, useRef, useState } from "react";
import { Coach, Workstation } from "@/app/corporate-v2/shell/Workstation";
import { Desktop, type DeskApp } from "@/app/corporate-v2/inbox/Desktop";
import { FIRM, LEARNER } from "@/app/corporate-v2/inbox/data";
import { DATE, ExcelSurface, GBP0, PCT1, xlDate, type XlCell, type XlCopilotMessage, type XlCopilotMode, type XlSheet } from "@/app/corporate-v2/surfaces/excel/Excel";
import { FLUENT_MODULE_6 } from "@/app/ai-fluent/manifests/module6";
import { STATES, type StateId } from "./states";

/* ---------- the sheet (AGED_DEBTORS) ---------- */
const ROWS: [string, string, number, number, string, string][] = [
  ["Brightwater Logistics Ltd", "INV-3107, INV-3122", 42300, 61, "Two statements sent, no reply", "Nadia Ferreira"],
  ["Cotton & Mather Ltd", "INV-3140", 9850, 34, "Disputed: short delivery", "Rob Askew"],
  ["Halcyon Dental Group", "INV-3151", 3120, 12, "Within terms", "Priya Menon"],
  ["Oakhurst Fabrics", "INV-3098", 27600, 92, "Payment plan, £4,600 a month", "Lee Danvers"],
];
const TOTAL = ROWS.reduce((s, r) => s + r[2], 0);
const H = (v: string): XlCell => ({ v, b: true });

const SHEETS: XlSheet[] = [
  {
    name: "Aged debtors",
    widths: [176, 128, 78, 48, 82, 206, 112],
    rows: [
      [H("Aged debtors, month end")],
      ["Run date", { n: xlDate(2026, 11, 30), fmt: DATE }], // PLACEHOLDER date: the course gives none
      [],
      [H("Client"), H("Invoice"), H("Amount"), H("Days"), H("% of total"), H("Status"), H("Contact")], // "% of total" PLACEHOLDER, worked from Amount
      ...ROWS.map(([client, inv, amount, days, status, contact], i): XlCell[] => [
        client,
        inv,
        { n: amount, fmt: GBP0 },
        { n: days },
        { n: amount / TOTAL, fmt: PCT1, f: `=C${i + 5}/$C$9` },
        status,
        contact,
      ]),
      [H("Total"), "", { n: TOTAL, fmt: GBP0, f: "=SUM(C5:C8)", b: true }, "", { n: 1, fmt: PCT1, f: "=SUM(E5:E8)", b: true }],
    ],
  },
  {
    /* PLACEHOLDER tab: the export's "Notes from credit control" section,
     * hidden so the tab menu's Unhide has something to show. */
    name: "Credit control notes",
    hidden: true,
    widths: [520],
    rows: [
      [H("Notes from credit control")],
      ["Brightwater's accounts contact has changed; the new one has not been reached."],
      ["Cotton & Mather's dispute needs the delivery note from operations."],
      ["Oakhurst's plan is on track."],
    ],
  },
];

/* ---------- Copilot (module 6) ---------- */
const BEFORE_AFTER = FLUENT_MODULE_6.learn.find((l) => l.kind === "beforeAfter");
const AFTER = BEFORE_AFTER && "after" in BEFORE_AFTER ? (BEFORE_AFTER.after as { prompt: string; reply: string }) : { prompt: "", reply: "" };
const SPOT = FLUENT_MODULE_6.tracks.finance?.practises?.find((x) => x.kind === "spot") as { prompt: string; sentences: string[] } | undefined;

/* The manifest's reply, with its first line's workings also drawn as the
 * small table Copilot adds under a figure taken from the sheet, and the
 * buttons Copilot offers under it. */
const [FIRST, ...REST] = AFTER.reply.split("\n\n");
const ANALYSIS: XlCopilotMessage[] = [
  { id: "u1", role: "user", text: AFTER.prompt },
  {
    id: "a1",
    role: "assistant",
    blocks: [
      { kind: "text", text: FIRST },
      {
        kind: "table",
        head: ["Client", "Amount", "Days"],
        rows: [
          ["Brightwater Logistics Ltd", "£42,300", "61"],
          ["Oakhurst Fabrics", "£27,600", "92"],
        ],
      },
      {
        kind: "actions",
        actions: [
          { id: "add", label: "Add results to sheet" },
          { id: "new-sheet", label: "Add to a new sheet", icon: "sheet" },
        ],
      },
      { kind: "text", text: REST.join("\n\n") },
    ],
  },
];

const SPOT_THREAD: XlCopilotMessage[] = [
  { id: "u1", role: "user", text: SPOT?.prompt ?? "" },
  { id: "a1", role: "assistant", blocks: [{ kind: "sentences", sentences: SPOT?.sentences ?? [] }] },
];

/* Excel's own suggestions from Microsoft's capture, and the module's prompt. */
const SUGGESTIONS = [SPOT?.prompt ?? "", "Create a table", "Teach me something about Excel"].filter(Boolean);
const FOLLOW_UPS = ["Show data insights"];

export default function ExcelGallery({ initial }: { initial: StateId }) {
  const [state, setState] = useState<StateId>(initial);
  const [log, setLog] = useState("Nothing yet");
  const at = STATES.findIndex((s) => s.id === state);
  return (
    <Workstation
      course="AI FLUENT"
      firm={FIRM.name}
      where="Surfaces · Excel and Copilot"
      steps={STATES.length}
      at={at}
      exitHref="/dev/corporate-v2"
      coach={
        <Coach eyebrow="Dev gallery" title={STATES[at].label} hint={`${at + 1} of ${STATES.length}`}>
          <div className="gal-seg" role="group" aria-label="State">
            {STATES.map((s) => (
              <button key={s.id} type="button" className={s.id === state ? "on" : ""} onClick={() => setState(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
          <p className="ibc-p" style={{ marginTop: 14 }}>
            <b>Last callback</b>
            <br />
            <code data-x1-log>{log}</code>
          </p>
        </Coach>
      }
    >
      <div className="ibx-screen">
        <div className="ibx-monitor">
          {/* Desktop has no Excel button yet: an app id the taskbar does not
           * know leaves Outlook and Teams both inactive. */}
          <Desktop app={"excel" as DeskApp} onApp={() => undefined} badges={{ outlook: 1, teams: 0 }}>
            <Stage key={state} state={state} log={setLog} />
          </Desktop>
        </div>
      </div>
    </Workstation>
  );
}

function Stage({ state, log }: { state: StateId; log: (s: string) => void }) {
  const copilot = state !== "plain" && state !== "range" && state !== "tabmenu";
  const [sheets, setSheets] = useState(SHEETS);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(state === "empty" || state === "reply" || state === "spot");
  const [messages, setMessages] = useState<XlCopilotMessage[]>(state === "reply" ? ANALYSIS : state === "spot" ? SPOT_THREAD : []);
  const [draft, setDraft] = useState("");
  const [mode, setMode] = useState<XlCopilotMode>(state === "reply" || state === "spot" ? "chat" : "edit");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  /* A send shows the prompt, Copilot thinking, then the module's scripted
   * reply: enough to see the pane work. */
  const send = (text: string) => {
    if (!text.trim()) return;
    log(`onSend ${JSON.stringify(text)}`);
    const n = Date.now();
    setMessages((m) => [...m, { id: `u${n}`, role: "user", text }, { id: `a${n}`, role: "assistant", pending: true }]);
    setDraft("");
    timer.current = window.setTimeout(() => {
      setMessages((m) => m.map((x) => (x.id === `a${n}` ? { ...ANALYSIS[1], id: x.id } : x)));
    }, 1400);
  };

  return (
    <ExcelSurface
      fileName="Aged debtors.xlsx"
      user={LEARNER.name}
      status="Saved"
      sheets={sheets}
      active={active}
      onActivate={(i) => {
        setActive(i);
        log(`onActivate ${i}`);
      }}
      onUnhide={(idx) => {
        log(`onUnhide ${JSON.stringify(idx)}`);
        setSheets((ss) => ss.map((s, i) => (idx.includes(i) ? { ...s, hidden: false } : s)));
      }}
      onHide={(i) => {
        log(`onHide ${i}`);
        setSheets((ss) => ss.map((s, j) => (j === i ? { ...s, hidden: true } : s)));
      }}
      initialUi={state === "tabmenu" ? { menuFor: 0 } : undefined}
      initialSelection={state === "range" ? "C5:C8" : state === "plain" ? "C9" : undefined}
      onSelect={(s) => log(`onSelect ${s.address}`)}
      tool={copilot ? "copilot" : "chatgpt"}
      copilot={{
        open,
        onOpen: (v) => {
          setOpen(v);
          log(`onOpen ${v}`);
        },
        button: state === "ribbon" ? "ribbon" : "floating",
        messages,
        suggestions: messages.length ? FOLLOW_UPS : SUGGESTIONS,
        draft,
        onDraftChange: setDraft,
        onSend: () => send(draft),
        onSuggestion: (t, i) => {
          log(`onSuggestion ${i} ${JSON.stringify(t)}`);
          send(t);
        },
        onPickSentence: (id, i) => log(`onPickSentence ${id} ${i}: ${JSON.stringify(SPOT?.sentences[i] ?? "")}`),
        onAction: (id, a) => log(`onAction ${id} ${a}`),
        onNewChat: () => {
          setMessages([]);
          log("onNewChat");
        },
        mode,
        onMode: (m) => {
          setMode(m);
          log(`onMode ${m}`);
        },
      }}
    />
  );
}
