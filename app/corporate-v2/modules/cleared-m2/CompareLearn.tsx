"use client";

import "@/app/corporate-v2/modules/fluent-learn/fln.css";
import "./cc2.css";
import { useEffect, useMemo, useState } from "react";
import type { TextPart } from "@/app/ai-cleared/engine/types";
import type { SoftwareLearnProps } from "@/app/corporate-v2/player/learn/types";
import { SideSwitch, ToolInEdge, type Side } from "@/app/corporate-v2/modules/fluent-learn/parts";
import { composerOf } from "./logic";

/* AI Cleared Module 2's Learn "compare" ("You do not stop. You swap the
 * facts for placeholders, then send."), in the learner's tool on the work
 * account, on AI Fluent's compare pattern (fluent-learn/CompareLearn.tsx):
 * the reflex prompt sits typed in the tool's composer, then the cleared
 * version. Nothing is sent. The coach switches the two sides and carries
 * each side's words with the live player's marks (the redacted facts as a
 * black bar, the placeholders standing out) and the after side's note.
 * Continue waits for the reveal, as in the live player. */

function Marks({ parts }: { parts: TextPart[] }) {
  return (
    <p>
      {parts.map((p, i) =>
        p.mark === "redact" ? (
          <span key={i} className="cc2-rd" data-mark="redact">{p.text}</span>
        ) : p.mark === "placeholder" ? (
          <span key={i} className="cc2-phd" data-mark="placeholder">{p.text}</span>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </p>
  );
}

export default function CompareLearn({ screen, t, learnerName, firm, tool, setCoach }: SoftwareLearnProps<"compare">) {
  const [side, setSide] = useState<Side>("before");
  const [shown, setShown] = useState(false);
  const cur = side === "before" ? screen.before : screen.after;
  const parts = useMemo(() => cur.parts.map((p) => ({ ...p, text: t(p.text) })), [cur, t]);

  useEffect(() => {
    setCoach({
      hold: !shown,
      body: (
        <div className="fln-cx">
          {shown && <SideSwitch side={side} labels={[screen.before.label, screen.after.label]} shown={shown} onSide={setSide} />}
          <div className="fln-says cc2-says" data-side={side}>
            <span>{cur.label}</span>
            <Marks parts={parts} />
            {side === "after" && <p>{t(screen.after.note)}</p>}
          </div>
          {!shown && (
            <button
              type="button"
              className="cv2-btn fln-btn"
              onClick={() => {
                setShown(true);
                setSide("after");
              }}
            >
              {t(screen.revealLabel)}
            </button>
          )}
        </div>
      ),
    });
  }, [setCoach, shown, side, cur.label, parts, t, screen.before.label, screen.after.label, screen.after.note, screen.revealLabel]);

  return (
    <div className="fln" data-learn="compare" data-side={side} data-tool={tool}>
      <ToolInEdge key={side} tool={tool} tier="enterprise" firmName={firm.name} learnerName={learnerName} messages={[]} draft={composerOf(parts)} />
    </div>
  );
}
