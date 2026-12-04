"use client";

import { useEffect, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

/* A Learn screen's own lines in the coach strip.
 *
 * The player draws a software-shaped Learn screen's coach itself (heading,
 * lead, note, Continue) and gives the screen component no way to add to it
 * (learn/Learn.tsx passes only `screen` and `t`). The rollout standard puts
 * every course word in the coach, and these two screens have words that
 * depend on what the learner has opened (each source's note, the hidden
 * line). Until the player passes a coach hook to Learn screens, this
 * portal adds a block to the coach, just above "Your firm's rules", and
 * removes it when the screen goes. Reported to the lead as a needed change. */
export function CoachSlot({ anchor, children }: { anchor: RefObject<HTMLElement | null>; children: ReactNode }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const scroll = anchor.current?.closest(".cv2")?.querySelector(".cv2-coach-scroll");
    if (!scroll) return;
    const el = document.createElement("div");
    el.className = "cc4-cx";
    const rules = scroll.querySelector(":scope > .cv2-rules");
    if (rules) scroll.insertBefore(el, rules);
    else scroll.appendChild(el);
    setHost(el);
    return () => {
      el.remove();
      setHost(null);
    };
  }, [anchor]);
  return host ? createPortal(children, host) : null;
}
