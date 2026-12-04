"use client";

/* Dev review page for the Word surface (W1). The document is AI Fluent
 * Module 4's month-end commentary (finance desk); the prompts and the
 * summary are the module's own "before" and "after" from its Learn
 * screen. The [n] citation markers on the summary are added here, to show
 * the reference chips: each points at the section the line comes from.
 * Every state is switchable from the coach, and ?s=<id> opens one. */

import "../windows/gallery.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { Coach, Workstation } from "@/app/corporate-v2/shell/Workstation";
import { FIRM } from "@/app/corporate-v2/inbox/data";
import { TB_ICON, WinDesk, type TaskbarApp } from "@/app/corporate-v2/surfaces/windows/WinDesk";
import { WordMark, WordSurface, type WordBlock, type WordCopilotMessage, type WordCopilotProps, type WordDraftBoxProps } from "@/app/corporate-v2/surfaces/word";
import { MONTH_END_COMMENTARY } from "@/app/ai-fluent/desks/finance";
import { FLUENT_MODULE_4 } from "@/app/ai-fluent/manifests/module4";
import { STATES, type StateId } from "./states";

const BA = FLUENT_MODULE_4.learn.find((l) => l.kind === "beforeAfter");
const BEFORE = BA && BA.kind === "beforeAfter" ? BA.before : { prompt: "", reply: "" };
const AFTER = BA && BA.kind === "beforeAfter" ? BA.after : { prompt: "", reply: "" };

/* The commentary as Word paragraphs: the title, then each section as a
 * Heading 1 and its paragraphs. Ids are stable so citations can find them. */
const DOC: WordBlock[] = [
  { id: "title", style: "title", text: MONTH_END_COMMENTARY.title },
  ...MONTH_END_COMMENTARY.sections.flatMap((s, i) => [
    { id: `h${i}`, style: "heading1" as const, text: s.heading },
    ...s.paragraphs.map((p, j) => ({ id: `s${i}p${j}`, text: p.text })),
  ]),
];
const FILE = `${MONTH_END_COMMENTARY.title}.docx`;
const sec = (word: string) => {
  const i = MONTH_END_COMMENTARY.sections.findIndex((s) => s.heading.startsWith(word));
  return `s${i}p0`;
};

/* The "after" summary with markers at the end of each line that comes
 * from one section. */
const CITES: [string, number][] = [
  ["Brightwater", 1],
  ["Oakhurst", 2],
  ["Cotton & Mather", 3],
  ["Halcyon", 4],
];
const SUMMARY = AFTER.reply
  .split("\n")
  .map((line) => {
    const hit = CITES.find(([w]) => line.includes(w));
    return hit && !line.startsWith("**Two") ? `${line} [${hit[1]}]` : line;
  })
  .join("\n");
const SUMMARY_REFS = [
  { n: 1, blockId: sec("Brightwater") },
  { n: 2, blockId: sec("Oakhurst") },
  { n: 3, blockId: sec("Cotton") },
  { n: 4, blockId: sec("Halcyon") },
];

const SUGGESTIONS = ["Summarise this document", "What decisions are needed before this document is ready to share?", "Is there a call to action?", "Summarise this document in five bullets"];

function startMessages(s: StateId): WordCopilotMessage[] {
  if (s === "pane-summary" || s === "narrow") {
    return [
      { id: "u1", role: "user", text: AFTER.prompt },
      { id: "a1", role: "copilot", text: SUMMARY, refs: SUMMARY_REFS },
    ];
  }
  return [];
}

export default function WordGallery({ initial }: { initial: StateId }) {
  const [s, setS] = useState<StateId>(initial);
  const [log, setLog] = useState<string[]>([]);
  const say = (m: string) => setLog((l) => [m, ...l].slice(0, 5));
  const [theme, setTheme] = useState<"light" | "colourful">("light");
  const [pick, setPick] = useState<"sentence" | "paragraph" | null>(null);
  const [picked, setPicked] = useState<{ blockId: string; sentence?: number } | null>(null);

  const [messages, setMessages] = useState<WordCopilotMessage[]>(() => startMessages(initial));
  const [draft, setDraft] = useState("");
  const [pane, setPane] = useState(initial !== "plain" && initial !== "draft");
  const [prompt, setPrompt] = useState("");
  const [drafting, setDrafting] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    setMessages(startMessages(s));
    setDraft("");
    setPane(s !== "plain" && s !== "draft");
    setPick(s === "narrow" ? "sentence" : null);
    setPicked(null);
    setPrompt("");
    setDrafting(false);
    setLog([]);
    try {
      window.history.replaceState(null, "", `?s=${s}`);
    } catch {
      /* address bar not writable: nothing lost */
    }
  }, [s]);
  useEffect(() => () => void (timer.current && window.clearTimeout(timer.current)), []);

  /* Sending answers with the module's own reply: "before" for its weak
   * prompt, "after" for anything else. Nothing leaves the page. */
  const send = () => {
    const text = draft.trim();
    if (!text) return;
    say(`onSend "${text.slice(0, 48)}"`);
    const id = `m${Date.now()}`;
    const reply = text.toLowerCase() === BEFORE.prompt.toLowerCase() ? BEFORE.reply : SUMMARY;
    setMessages((m) => [...m, { id: `${id}u`, role: "user", text }, { id: `${id}a`, role: "copilot", text: "", pending: true }]);
    setDraft("");
    timer.current = window.setTimeout(() => {
      setMessages((m) => m.map((x) => (x.id === `${id}a` ? { ...x, text: reply, pending: false, refs: reply === SUMMARY ? SUMMARY_REFS : undefined } : x)));
    }, 1200);
  };

  const copilot: WordCopilotProps | null =
    s === "plain"
      ? null
      : {
          paneOpen: pane,
          onPaneOpenChange: (o) => {
            setPane(o);
            say(`onPaneOpenChange ${o}`);
          },
          messages,
          draft,
          onDraftChange: setDraft,
          onSend: send,
          suggestions: SUGGESTIONS,
          onSuggestion: (t, i) => {
            setDraft(t);
            say(`onSuggestion ${i} "${t}"`);
          },
          onCopy: (id) => say(`onCopy ${id}`),
          onReference: (r, id) => say(`onReference [${r.n}] -> ${r.blockId} (${id})`),
          onNewChat: () => {
            setMessages([]);
            say("onNewChat");
          },
          onModeChange: (m) => say(`onModeChange ${m}`),
        };

  const draftBox: WordDraftBoxProps | null =
    s === "draft"
      ? {
          prompt,
          onPromptChange: setPrompt,
          pending: drafting,
          onGenerate: () => {
            say(`onGenerate "${prompt.slice(0, 48)}"`);
            setDrafting(true);
          },
          onClose: () => say("onClose"),
        }
      : null;

  const blocks = useMemo<WordBlock[]>(() => (s === "draft" ? [{ id: "blank", text: "" }] : DOC), [s]);

  const apps: TaskbarApp[] = [
    { id: "explorer", label: "File Explorer", icon: TB_ICON.explorer },
    { id: "edge", label: "Microsoft Edge", icon: TB_ICON.edge, running: true },
    { id: "outlook", label: "Outlook", icon: TB_ICON.outlook, running: true },
    { id: "teams", label: "Microsoft Teams", icon: TB_ICON.teams, running: true },
    { id: "word", label: "Word", icon: <WordMark s={24} />, running: true, active: true },
  ];

  return (
    <Workstation
      course="SURFACES"
      firm={FIRM.name}
      where="Word with Copilot"
      steps={STATES.length}
      at={STATES.findIndex((x) => x.id === s)}
      exitHref="/dev/corporate-v2"
      coach={
        <Coach eyebrow="Review" title="Word with the Copilot pane" task="Pick a state and compare it with Microsoft's own screenshots. The ribbon's Copilot button and the round button in the page corner open the pane; citation chips scroll the document.">
          <div className="sxd-group">
            <div className="cv2-label">State</div>
            <div className="sxd-seg" role="group">
              {STATES.map((x) => (
                <button key={x.id} type="button" className={x.id === s ? "on" : ""} onClick={() => setS(x.id)}>
                  {x.label}
                </button>
              ))}
            </div>
          </div>
          <div className="sxd-group">
            <div className="cv2-label">Pick in the document</div>
            <div className="sxd-seg" role="group">
              {([null, "sentence", "paragraph"] as const).map((k) => (
                <button key={k ?? "off"} type="button" className={pick === k ? "on" : ""} onClick={() => setPick(k)}>
                  {k ?? "Off"}
                </button>
              ))}
            </div>
          </div>
          <div className="sxd-group">
            <div className="cv2-label">Office theme</div>
            <div className="sxd-seg" role="group">
              {(["light", "colourful"] as const).map((k) => (
                <button key={k} type="button" className={theme === k ? "on" : ""} onClick={() => setTheme(k)}>
                  {k}
                </button>
              ))}
            </div>
          </div>
          {log.length > 0 && (
            <div className="sxd-log">
              <div className="cv2-label">Last callbacks</div>
              {log.map((l, i) => (
                <div key={i}>{l}</div>
              ))}
            </div>
          )}
        </Coach>
      }
    >
      <WinDesk apps={apps} time="09:12" date="04/12/2026">
        <WordSurface
          key={s}
          fileName={s === "draft" ? "Document1 - Word" : FILE}
          status={s === "draft" ? "" : "Saved"}
          sensitivity="General"
          autoSave={s !== "draft"}
          blocks={blocks}
          theme={theme}
          pick={pick}
          picked={picked}
          onPick={(p) => {
            setPicked({ blockId: p.blockId, sentence: p.sentence });
            say(`onPick ${p.blockId}${p.sentence !== undefined ? ` #${p.sentence}` : ""} "${p.text.slice(0, 40)}"`);
          }}
          onSelectText={(t, ids) => say(`onSelectText "${t.slice(0, 40)}" in ${ids.join(", ")}`)}
          onBlockClick={(id) => say(`onBlockClick ${id}`)}
          copilot={copilot}
          draftBox={draftBox}
        />
      </WinDesk>
    </Workstation>
  );
}
