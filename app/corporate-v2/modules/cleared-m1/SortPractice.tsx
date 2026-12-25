"use client";

import { useEffect, useState } from "react";
import type { SimTier, SortPractise } from "@/app/ai-cleared/engine/types";
import { BrowserFrame, TOOLS } from "@/app/corporate-v2/shell/Workstation";
import { ToolApp } from "@/app/corporate-v2/tools";
import type { PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { coachToTop } from "@/app/corporate-v2/player/practice/coachTop";
import { sortHeading, sortTone } from "./logic";
import "./cleared-m1.css";

/* AI Cleared Module 1 practice, `sort` (rollout design section 5). The
 * six tool windows at full size in Edge, one per screen, each in its
 * item's tool and tier with the plan spelled out as the signed-in apps
 * show it (tierDetail), which is what each item's tell describes. The
 * window is live: the account menu and settings open as for real, so the
 * learner can look closer. The three answers, the feedback and Next are in
 * the coach, worded as the live player's sort (ClearedPlayer.tsx lines
 * 1418 to 1440). Sorting scores nothing: in the live player it only leads
 * on to Prove, so onComplete gets {}. */

export default function SortPractice({ practise: sp, fill, setCoach, onComplete, onBack, firmName, learnerName }: PracticeProps<SortPractise>) {
  const [i, setI] = useState(0);
  const [picks, setPicks] = useState<Record<number, SimTier>>({});
  const [draft, setDraft] = useState("");
  const item = sp.items[i];
  const picked = picks[i] ?? null;
  const last = i === sp.items.length - 1;

  useEffect(() => {
    const answer = item.sim.tier;
    setCoach({
      eyebrow: `Practise · window ${i + 1} of ${sp.items.length}`,
      title: "Which tier is this window?",
      task: fill(sp.task),
      children: (
        <>
          <p className="cv2-p">Read it from the screen. The label is always somewhere.</p>
          {item.caption && <p className="cvp-coach-note">{fill(item.caption)}</p>}
          <div className="cvp-opts cc1-bins" data-variant="text" role="group" aria-label="Which tier is this window?">
            {sp.bins.map((b) => {
              const state = picked === null ? "" : b.id === answer ? "right" : b.id === picked ? "wrong" : "";
              return (
                <button key={b.id} type="button" className="cvp-opt cc1-bin" data-state={state} disabled={picked !== null} onClick={() => setPicks((p) => ({ ...p, [i]: b.id }))}>
                  <b>{fill(b.label)}</b>
                  <small>{fill(b.desc)}</small>
                </button>
              );
            })}
          </div>
        </>
      ),
      verdict: picked !== null ? { tone: sortTone(picked, answer), title: sortHeading(picked, answer), body: <p className="cvp-fb-p">{fill(item.tell)}</p> } : null,
      hint: "One pick. The tell appears straight away.",
      back: i === 0 ? onBack : () => setI(i - 1),
      next: {
        label: last ? "Continue to Prove" : "Next window",
        disabled: picked === null,
        onClick: () => (last ? onComplete({}) : setI(i + 1)),
      },
    });
  }, [i, picked, item, last, sp, fill, setCoach, onBack, onComplete]);

  /* each window starts clean, with the coach at the top (UAT 12-24) */
  useEffect(() => setDraft(""), [i]);
  useEffect(() => coachToTop(), [i]);

  const tl = TOOLS[item.sim.tool];
  return (
    <div className="cc1" data-screen="sort" data-item={i}>
      <BrowserFrame key={i} tabs={[{ id: "tool", title: tl.tabTitle, icon: tl.logo, url: tl.url }]} active="tool" initials={learnerName.slice(0, 1).toUpperCase()}>
        <ToolApp
          key={i}
          tool={item.sim.tool}
          tier={item.sim.tier}
          tierDetail
          firmName={firmName}
          learnerName={learnerName}
          messages={[]}
          draft={draft}
          onDraftChange={setDraft}
          onSend={() => undefined}
          canSend={false}
        />
      </BrowserFrame>
    </div>
  );
}
