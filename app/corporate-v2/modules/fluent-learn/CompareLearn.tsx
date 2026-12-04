"use client";

import { useEffect, useMemo, useState } from "react";
import type { SoftwareLearnProps } from "@/app/corporate-v2/player/learn/types";
import { compareSides } from "./logic";
import { Parts, SideSwitch, ToolInEdge, type Side } from "./parts";
import "./fln.css";

/* AI Fluent Learn "compare" (M3, M8): the same prompt before and after,
 * in the learner's tool. What the learner would type is in the tool's
 * composer: M8's prompt as typed on Monday, then the same prompt as a
 * template with its slots; M3's fix, typed into the same chat. The coach
 * switches the two sides and carries each side's words (the live
 * player's), the marked parts standing out as they do there, and the
 * after side's note. Continue waits for the reveal, as in the live player. */

export default function CompareLearn({ screen, t, learnerName, firm, tool, setCoach }: SoftwareLearnProps<"compare">) {
  const sides = useMemo(() => compareSides(screen), [screen]);
  const [side, setSide] = useState<Side>("before");
  const [shown, setShown] = useState(false);
  const cur = sides[side];
  /* M3: the chat the fix is typed into, prompt and long reply on screen. */
  const messages = useMemo(
    () =>
      screen.chat
        ? [
            { id: "cmp-q", role: "user" as const, text: t(screen.chat.prompt) },
            { id: "cmp-a", role: "assistant" as const, text: t(screen.chat.reply) },
          ]
        : [],
    [screen.chat, t],
  );

  useEffect(() => {
    setCoach({
      hold: !shown,
      body: (
        <div className="fln-cx">
          {shown && <SideSwitch side={side} labels={[sides.before.label, sides.after.label]} shown={shown} onSide={setSide} />}
          <div className="fln-says" data-side={side}>
            <span>{cur.label}</span>
            <Parts parts={cur.parts.map((p) => ({ ...p, text: t(p.text) }))} />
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
  }, [setCoach, shown, side, sides, cur, t, screen.after.note, screen.revealLabel]);

  return (
    <div className="fln" data-learn="compare" data-side={side} data-tool={tool}>
      <ToolInEdge key={side} tool={tool} tier="enterprise" firmName={firm.name} learnerName={learnerName} messages={messages} draft={t(cur.composer)} />
    </div>
  );
}
