"use client";

import type { InboxPractise, Practise } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_2 } from "@/app/cyber-awareness/manifests/module2";
import Inbox from "@/app/corporate-v2/inbox/Inbox";
import type { PracticeProps } from "./types";

/* Cyber Awareness Module 2's "triage the inbox", run on the approved
 * showpiece (app/corporate-v2/inbox/Inbox.tsx).
 *
 * The showpiece reads its eight messages straight from the Module 2
 * manifest and draws its own Workstation and coach, so the player renders
 * it alone (registry: ownsShell). Its result button ("Continue to Prove",
 * shown only once all eight are sorted with a tell named for every phish)
 * calls onDone, and its Course link goes to the player's exit. The
 * player's top-bar buttons (Notes) and their drawers go into its shell. */

const M2_PRACTISE = (() => {
  const block = AWARENESS_MODULE_2.tracks.general ?? Object.values(AWARENESS_MODULE_2.tracks)[0];
  return block?.practise as InboxPractise | undefined;
})();

/* The showpiece can only draw Module 2's own inbox. */
export function isShowpieceInbox(pr: Practise): boolean {
  if (pr.kind !== "inbox" || !M2_PRACTISE) return false;
  return pr === M2_PRACTISE || JSON.stringify(pr.messages) === JSON.stringify(M2_PRACTISE.messages);
}

export default function InboxAdapter({ onComplete, exitHref, learnerName, actions, overlay }: PracticeProps<InboxPractise>) {
  return (
    <div className="cvp-contents">
      <Inbox onDone={() => onComplete({})} exitHref={exitHref} learnerName={learnerName} actions={actions} overlay={overlay} />
    </div>
  );
}
