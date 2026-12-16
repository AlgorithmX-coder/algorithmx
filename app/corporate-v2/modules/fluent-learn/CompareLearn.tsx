"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { TOOL_LABEL } from "@/app/ai-cleared/engine/types";
import type { SoftwareLearnProps } from "@/app/corporate-v2/player/learn/types";
import { useToolChat } from "@/app/corporate-v2/tools";
import { compareSides } from "./logic";
import { Parts, SideSwitch, ToolInEdge, type Side } from "./parts";
import "./fln.css";

/* AI Fluent Learn "compare" (M3, M8): the same prompt before and after,
 * in the learner's tool. What the learner would type is in the tool's
 * composer: M8's prompt as typed on Monday, then the same prompt as a
 * template with its slots; M3's fix, typed into the same chat. The coach
 * switches the two sides and carries each side's words (the live
 * player's), the marked parts standing out as they do there, and the
 * after side's note. Continue waits for the reveal, as in the live player.
 *
 * M3 (UAT 12-14 point 19): once the fix is shown, the send arrow is on and
 * sending it gets the manifest's scripted reply (chat.fixReply) in the same
 * chat, streamed as the tool would. Authored, never live: no API call. */

export default function CompareLearn({ screen, t, learnerName, firm, tool, setCoach, sim }: SoftwareLearnProps<"compare">) {
  const sides = useMemo(() => compareSides(screen), [screen]);
  const [side, setSide] = useState<Side>("before");
  const [shown, setShown] = useState(false);
  const cur = sides[side];
  /* M3: the chat the fix is typed into, prompt and long reply on screen. */
  const base = useMemo(
    () =>
      screen.chat
        ? [
            { id: "cmp-q", role: "user" as const, text: t(screen.chat.prompt) },
            { id: "cmp-a", role: "assistant" as const, text: t(screen.chat.reply) },
          ]
        : [],
    [screen.chat, t],
  );

  /* M3: the fix can be sent, and gets its scripted reply. */
  const fixReply = screen.chat?.fixReply;
  const reply = useCallback(() => (fixReply ? t(fixReply) : ""), [fixReply, t]);
  const chat = useToolChat({ reply });
  const { setDraft } = chat;
  const sendable = !!fixReply && side === "after";
  const fixSent = chat.messages.length > 0;
  const fixDone = fixSent && !chat.busy;
  const afterComposer = t(sides.after.composer);
  useEffect(() => {
    if (fixReply && !fixSent) setDraft(afterComposer);
  }, [fixReply, fixSent, afterComposer, setDraft]);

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
          {sendable && !fixSent && (
            <p className="cv2-task">
              <b>Do this</b>
              Press send in {TOOL_LABEL[tool]} to send the fix, then read the new reply.
            </p>
          )}
          {sendable && fixDone && <p className="fln-hint">Same chat, one line of fix: read the new reply against what the fix asked for.</p>}
        </div>
      ),
    });
  }, [setCoach, shown, side, sides, cur, t, screen.after.note, screen.revealLabel, sendable, fixSent, fixDone, tool]);

  const messages = sendable && fixSent ? [...base, ...chat.messages] : base;
  return (
    <div className="fln" data-learn="compare" data-side={side} data-tool={tool} data-fix={sendable ? (fixDone ? "replied" : fixSent ? "sending" : "ready") : undefined}>
      <ToolInEdge
        key={side}
        tool={tool}
        tier="enterprise"
        firmName={sim?.company ?? firm.name}
        recents={sim?.recents}
        learnerName={learnerName}
        messages={messages}
        draft={sendable ? chat.draft : t(cur.composer)}
        onSend={sendable ? chat.send : undefined}
        canSend={sendable && !fixSent && chat.canSend}
      />
    </div>
  );
}
