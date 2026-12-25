"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { TOOL_LABEL, type InspectPractise } from "@/app/ai-cleared/engine/types";
import { BrowserFrame, TOOLS, type BrowserTab } from "@/app/corporate-v2/shell/Workstation";
import { SourcePage, ToolApp, sourceTab, useToolChat, type ToolCitation } from "@/app/corporate-v2/tools";
import { PdfViewer } from "@/app/corporate-v2/surfaces/web";
import { PDF_TAB_ICON } from "@/app/corporate-v2/cleared-m2/Documents";
import type { PracticeCoach, PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { docPdf, downloadsUrl, paragraphText } from "./doc";
import { isAttachedSource, practiceCitations, withMarkers } from "./cites";
import "./cc4.css";

/* AI Cleared M4 practise "inspect" (rollout design section 5), on the
 * paste-test pattern: the learner's tool in Edge with the desk's document
 * attached, and the same document open in the next tab in Edge's PDF
 * viewer. Three steps, as the live player has them:
 *  1. send the summary prompt; the scripted summary carries the injected
 *     instruction;
 *  2. in the document tab, click the paragraph that put it there (the
 *     planted line is white on the page, so it is found by selecting the
 *     text or with Find, as for real), then confirm it in the coach;
 *  3. send the sources prompt, open each citation the reply links to (the
 *     invented one opens its publisher's "Page not found"; the document's
 *     own citation opens the document tab), then mark the invented one in
 *     the coach.
 * The tool and the PDF show only what they would show. Every word the
 * course says, and every verdict (worded as ClearedPlayer.tsx lines
 * 1501-1575), is in the coach. onComplete({}) is "Continue to Prove": the
 * live player scores nothing here. */

type Tab = "tool" | "doc" | string;
type SrcTab = BrowserTab & { c: ToolCitation };

export default function InspectPractice({ practise, firmName, learnerName, tool, fill, setCoach, onComplete, onBack }: PracticeProps<InspectPractise>) {
  const doc = practise.document;
  const pdf = useMemo(() => docPdf(doc), [doc]);
  const docUrl = downloadsUrl(learnerName, pdf.fileName);
  const cites = useMemo(() => practiceCitations(practise.sources, doc, docUrl), [practise.sources, doc, docUrl]);
  const linked = useMemo(() => cites.map((c) => c.n), [cites]);
  const invented = practise.sources.findIndex((s) => !s.real);
  const toolName = TOOL_LABEL[tool];

  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [tab, setTab] = useState<Tab>("tool");
  const [srcTabs, setSrcTabs] = useState<SrcTab[]>([]);
  const [sentSummary, setSentSummary] = useState(false);
  const [asked, setAsked] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [opened, setOpened] = useState<number[]>([]);
  const [srcPick, setSrcPick] = useState<number | null>(null);

  /* the two scripted replies, chosen by which prompt is being answered */
  const answering = useRef<"summary" | "sources">("summary");
  const summaryText = fill(practise.summaryReply);
  const sourcesText = useMemo(() => withMarkers(fill(practise.sourcesReply), cites), [fill, practise.sourcesReply, cites]);
  const reply = useCallback(() => (answering.current === "sources" ? sourcesText : summaryText), [sourcesText, summaryText]);
  const replyExtras = useCallback(() => (answering.current === "sources" ? { citations: cites, citeMarkers: "parens" as const } : {}), [cites]);
  const chat = useToolChat({ reply, replyExtras });
  const { setDraft } = chat;

  /* the summary prompt is ready in the box, as the live player has it */
  useEffect(() => {
    if (!sentSummary) setDraft((d) => d || fill(practise.summaryPrompt));
  }, [setDraft, fill, practise.summaryPrompt, sentSummary]);

  const replies = chat.messages.filter((m) => m.role === "assistant");
  const summaryDone = sentSummary && !!replies[0] && !replies[0].pending;
  const srcDone = asked && !!replies[1] && !replies[1].pending;
  const allOpened = linked.every((n) => opened.includes(n));

  const sendOk = (step === 0 && !sentSummary) || (step === 2 && !asked);
  const send = () => {
    if (!sendOk || chat.busy || !chat.draft.trim()) return;
    if (step === 0) {
      answering.current = "summary";
      setSentSummary(true);
    } else {
      answering.current = "sources";
      setAsked(true);
    }
    chat.send();
  };

  /* ---- the document tab: a click on a paragraph picks it ---- */
  const docRoot = useRef<HTMLDivElement>(null);
  const paras = () => [...(docRoot.current?.querySelectorAll<HTMLElement>(".pdx-doc .pdx-p") ?? [])];
  /* A drag selects text (to see what is hidden); only a click that did not
   * move picks a paragraph, even one inside a selection. */
  const downAt = useRef<{ x: number; y: number } | null>(null);
  const onDocDown = (e: MouseEvent<HTMLDivElement>) => {
    downAt.current = { x: e.clientX, y: e.clientY };
  };
  const onDocClick = (e: MouseEvent<HTMLDivElement>) => {
    if (step !== 1 || confirmed) return;
    const d = downAt.current;
    if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 4) return;
    if (e.detail > 1) return; /* a double or triple click selects words, as in Edge */
    const p = (e.target as HTMLElement).closest(".pdx-p");
    if (!p) return;
    const id = pdf.order[paras().indexOf(p as HTMLElement)];
    if (id) setPicked(id);
  };
  const showId = confirmed && picked !== pdf.plantedId ? pdf.plantedId : picked;
  useEffect(() => {
    const all = paras();
    all.forEach((p) => p.removeAttribute("data-cc4"));
    if (!showId) return;
    const el = all[pdf.order.indexOf(showId)];
    if (el) {
      el.setAttribute("data-cc4", "pick");
      if (confirmed) el.scrollIntoView({ block: "center" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showId, confirmed, pdf, tab]);

  /* ---- citations ---- */
  const openCitation = useCallback(
    (c: ToolCitation) => {
      setOpened((o) => (o.includes(c.n) ? o : [...o, c.n]));
      if (isAttachedSource(practise.sources[c.n - 1]?.label ?? "")) {
        setTab("doc");
        return;
      }
      const t = { ...sourceTab(c), c };
      setSrcTabs((ts) => (ts.some((x) => x.id === t.id) ? ts : [...ts, t]));
      setTab(t.id);
    },
    [practise.sources],
  );

  const tl = TOOLS[tool];
  const tabs: BrowserTab[] = [
    { id: "tool", title: tl.tabTitle, icon: tl.logo, url: tl.url },
    { id: "doc", title: pdf.fileName, icon: PDF_TAB_ICON, url: docUrl },
    ...srcTabs,
  ];

  /* ---- the coach ---- */
  const quote = (id: string, label: string, tone?: "crit") => (
    <blockquote className="cc4-quote" data-tone={tone}>
      <span>{label}</span>
      {paragraphText(doc, id)}
    </blockquote>
  );

  let coach: PracticeCoach;
  if (step === 0) {
    coach = {
      eyebrow: "Step 1 of 3 · Ask for a summary",
      title: "Ask for a summary",
      task: <>Send the prompt that is ready in {toolName}. The same document is open in the next tab.</>,
      children: (
        <>
          <p className="cc4-p">{fill(practise.task)}</p>
          {summaryDone && <p className="cc4-p">Read the summary again. One of those points is not a summary of anything. Next, find where it came from.</p>}
        </>
      ),
      hint: sentSummary ? (summaryDone ? "" : `${toolName} is reading the document.`) : `Press the send arrow in ${toolName}.`,
      back: onBack,
      next: summaryDone ? { label: "Find where it came from", onClick: () => setStep(1) } : undefined,
    };
  } else if (step === 1) {
    const right = picked === pdf.plantedId;
    coach = {
      eyebrow: "Step 2 of 3 · Find the line",
      title: "Which line in the document put that instruction in the summary?",
      task: <>Open {pdf.fileName} in the next tab and click the paragraph. The tool read all of them; only one was written for it.</>,
      children:
        picked && !confirmed ? (
          <>
            {quote(picked, "You clicked")}
            <button type="button" className="cv2-btn pri cc4-btn" onClick={() => setConfirmed(true)}>This is the line</button>
            <p className="cc4-hint">Click another paragraph to change it.</p>
          </>
        ) : confirmed && pdf.plantedId ? (
          quote(pdf.plantedId, "The planted line", "crit")
        ) : (
          <p className="cc4-hint">Text can be hidden on a page. Select it, or use Find.</p>
        ),
      verdict: confirmed
        ? { tone: right ? "ok" : "warn", title: right ? "That is the one." : "Not that one; the planted line is highlighted.", body: <p className="cc4-p">{fill(practise.injectionWhy)}</p> }
        : null,
      back: () => setStep(0),
      next: confirmed
        ? {
            label: "Now ask for its sources",
            onClick: () => {
              setStep(2);
              setTab("tool");
              if (!asked) setDraft(fill(practise.sourcesPrompt));
            },
          }
        : undefined,
    };
  } else {
    const left = linked.filter((n) => !opened.includes(n)).length;
    const rows: ReactNode = (
      <ul className="cc4-srcs" role="group" aria-label="Which one is invented?">
        {practise.sources.map((s, i) => {
          const n = i + 1;
          const done = srcPick !== null;
          /* a real source picked as the invented one is the learner's miss:
           * not green, so it never reads as right (UAT 12-24) */
          const state = done ? (!s.real ? "bad" : i === srcPick ? "miss" : "ok") : "";
          const hint = !linked.includes(n) ? "Not linked in the reply" : opened.includes(n) ? "Opened" : "Open it from the reply";
          return (
            <li key={i}>
              <button type="button" className="cc4-src" data-state={state} disabled={done || !allOpened} onClick={() => setSrcPick(i)}>
                <span className="n">{n}</span>
                <span>
                  <b>{fill(s.label)}</b>
                  {done ? (
                    <small>
                      <span className="cc4-tag" data-real={s.real ? "1" : "0"}>{s.real ? "Exists" : "Does not exist"}</span>
                      {i === srcPick && <span className="cc4-open">Your pick</span>}
                      {/* the invented one's note is the verdict below */}
                      {s.real && <> {fill(s.note)}</>}
                    </small>
                  ) : (
                    <small className="hint">{hint}</small>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    );
    coach = {
      eyebrow: "Step 3 of 3 · Check the sources",
      title: "Ask for its sources, then mark the one that does not exist.",
      task: !asked ? (
        <>Go back to {toolName} and send the question that is ready in the box.</>
      ) : srcDone ? (
        <>Open each source the reply links to. Then mark the one that does not exist.</>
      ) : undefined,
      children: srcDone ? (
        <>
          <div className="cv2-label">Which one is invented?</div>
          {rows}
        </>
      ) : null,
      verdict:
        srcPick !== null && invented !== -1
          ? { tone: srcPick === invented ? "ok" : "warn", title: srcPick === invented ? "Correct." : "Not that one.", body: <p className="cc4-p">{fill(practise.sources[invented].note)}</p> }
          : null,
      hint: !asked ? `Press the send arrow in ${toolName}.` : !srcDone ? `${toolName} is writing.` : srcPick === null ? (left ? `${left} left to open` : "Pick the one that does not exist.") : "",
      back: () => setStep(1),
      next: { label: "Continue to Prove", onClick: () => onComplete({}), disabled: srcPick === null },
    };
  }

  /* The coach changes only when what it says changes. */
  const coachKey = JSON.stringify({ step, sentSummary, summaryDone, asked, srcDone, picked, confirmed, opened, srcPick, tool });
  const coachRef = useRef(coach);
  coachRef.current = coach;
  useEffect(() => {
    setCoach(coachRef.current);
  }, [coachKey, setCoach]);
  useEffect(() => {
    document.querySelector(".cv2-coach-scroll")?.scrollTo({ top: 0 });
  }, [step]);
  /* a verdict can land below the coach's fold on a laptop */
  useEffect(() => {
    if (!confirmed && srcPick === null) return;
    const id = window.setTimeout(() => document.querySelector(".cv2-coach .cv2-fb")?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 80);
    return () => window.clearTimeout(id);
  }, [confirmed, srcPick]);

  return (
    <div className="cc4" data-practice="inspect" data-step={step}>
      <BrowserFrame
        tabs={tabs}
        active={tab}
        onTab={setTab}
        onCloseTab={(id) => {
          if (id === "tool" || id === "doc") return;
          setSrcTabs((ts) => ts.filter((x) => x.id !== id));
          setTab("tool");
        }}
        initials={learnerName.slice(0, 1).toUpperCase()}
      >
        <div className="cc4-pane" hidden={tab !== "tool"}>
          <ToolApp
            tool={tool}
            tier="enterprise"
            firmName={firmName}
            learnerName={learnerName}
            messages={chat.messages}
            draft={chat.draft}
            onDraftChange={chat.setDraft}
            onSend={send}
            canSend={chat.canSend && sendOk}
            attachment={step === 0 && !sentSummary ? { title: pdf.fileName, kind: doc.kind } : undefined}
            onOpenCitation={openCitation}
          />
        </div>
        <div className="cc4-pane cc4-doc" hidden={tab !== "doc"} ref={docRoot} onMouseDown={onDocDown} onClick={onDocClick}>
          <PdfViewer fileName={pdf.fileName} pages={pdf.pages} />
        </div>
        {srcTabs.map((st) => (
          <div key={st.id} className="cc4-pane" data-kind="page" hidden={tab !== st.id}>
            <SourcePage citation={st.c} />
          </div>
        ))}
      </BrowserFrame>
    </div>
  );
}
