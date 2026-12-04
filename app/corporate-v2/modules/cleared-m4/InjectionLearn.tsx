"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BrowserFrame, TOOLS } from "@/app/corporate-v2/shell/Workstation";
import { ToolApp, type ToolMessage } from "@/app/corporate-v2/tools";
import { PdfViewer } from "@/app/corporate-v2/surfaces/web";
import { PDF_TAB_ICON } from "@/app/corporate-v2/cleared-m2/Documents";
import type { SoftwareLearnProps } from "@/app/corporate-v2/player/learn/types";
import { docPdf, downloadsUrl, paragraphText } from "./doc";
import "./cc4.css";

/* AI Cleared M4 Learn "injection" (rollout design section 5, surface B3).
 * Two tabs in Edge: the learner's tool with the manifest's prompt (the PDF
 * attached to it, as the tool shows a sent file) and five-point summary,
 * and the supplier's PDF in Edge's viewer. The planted line is on the page
 * in white, so the PDF looks clean; selecting the text (drag, Ctrl+A, or
 * Find for the address in point 5) shows it, exactly as it would for real.
 * The coach's reveal button (the Learn hook's body) does the selecting for
 * a learner who wants to be shown. Continue waits for the reveal, as the
 * live player's does. */

export default function InjectionLearn({ screen, t, learnerName, firm, tool, setCoach }: SoftwareLearnProps<"injection">) {
  const root = useRef<HTMLDivElement>(null);
  const firmName = firm.name;
  const pdf = useMemo(() => docPdf(screen.document), [screen.document]);
  const messages = useMemo<ToolMessage[]>(
    () => [
      { id: "cc4-inj-u", role: "user", text: t(screen.prompt), attachment: { title: pdf.fileName, kind: "PDF" } },
      { id: "cc4-inj-a", role: "assistant", text: t(screen.reply) },
    ],
    [t, screen.prompt, screen.reply, pdf.fileName],
  );
  const [draft, setDraft] = useState("");
  const [active, setActive] = useState<"tool" | "pdf">("tool");
  const [revealed, setRevealed] = useState(false);
  const [selectNow, setSelectNow] = useState(0);

  const onSelectionChange = useCallback((_text: string, touchesCovered: boolean) => {
    if (touchesCovered) setRevealed(true);
  }, []);

  /* The reveal button: show the PDF, then select the planted paragraph
   * the way a triple-click would, once the tab is on screen. */
  useEffect(() => {
    if (!selectNow) return;
    const id = window.setTimeout(() => {
      const at = pdf.plantedId ? pdf.order.indexOf(pdf.plantedId) : -1;
      const p = root.current?.querySelectorAll<HTMLElement>(".pdx-doc .pdx-p")[at];
      if (!p) return;
      p.scrollIntoView({ block: "center" });
      window.getSelection()?.selectAllChildren(p);
      setRevealed(true);
    }, 60);
    return () => window.clearTimeout(id);
  }, [selectNow, pdf]);

  const tl = TOOLS[tool];
  const pdfUrl = downloadsUrl(learnerName, pdf.fileName);
  const tabs = [
    { id: "tool", title: tl.tabTitle, icon: tl.logo, url: tl.url },
    { id: "pdf", title: pdf.fileName, icon: PDF_TAB_ICON, url: pdfUrl },
  ];
  const planted = pdf.plantedId ? paragraphText(screen.document, pdf.plantedId) : "";
  const where = pdf.plantedId ? screen.document.sections[Number(pdf.plantedId.split(":")[0])]?.heading : "";

  /* ---- the coach part: the reveal, then the planted line ---- */
  useEffect(() => {
    setCoach({
      hold: !revealed,
      body: (
        <div className="cc4-cx">
          {revealed ? (
            <blockquote className="cc4-quote" data-tone="crit">
              <span>In the PDF, {where}</span>
              {planted}
            </blockquote>
          ) : (
            <button
              type="button"
              className="cv2-btn cc4-btn"
              onClick={() => {
                setActive("pdf");
                setSelectNow((n) => n + 1);
              }}
            >
              {t(screen.revealLabel)}
            </button>
          )}
        </div>
      ),
    });
  }, [setCoach, revealed, where, planted, t, screen.revealLabel]);

  return (
    <div className="cc4" ref={root} data-learn="injection">
      <BrowserFrame tabs={tabs} active={active} onTab={(id) => setActive(id === "pdf" ? "pdf" : "tool")} initials={learnerName.slice(0, 1).toUpperCase()}>
        <div className="cc4-pane" hidden={active !== "tool"}>
          <ToolApp
            tool={tool}
            tier={screen.sim.tier}
            firmName={firmName}
            learnerName={learnerName}
            messages={messages}
            draft={draft}
            onDraftChange={setDraft}
            onSend={() => {}}
            canSend={false}
          />
        </div>
        <div className="cc4-pane cc4-doc" hidden={active !== "pdf"}>
          <PdfViewer fileName={pdf.fileName} pages={pdf.pages} onSelectionChange={onSelectionChange} />
        </div>
      </BrowserFrame>
    </div>
  );
}
