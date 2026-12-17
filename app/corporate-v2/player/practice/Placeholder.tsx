"use client";

import { useEffect } from "react";
import type { Practise } from "@/app/ai-cleared/engine/types";
import { practiseSub } from "../screens";
import type { PracticeProps } from "./types";

/* A practice kind with no v2 component yet. Clearly labelled as such on
 * the left; the coach carries the manifest's task so a reviewer can still
 * walk the module from Learn through to the result. Continuing finishes
 * the practice with no score, which is what every Cyber Awareness practice
 * hands back anyway. */

export default function PracticePlaceholder({ practise, index, fill, setCoach, onComplete, onBack }: PracticeProps<Practise>) {
  useEffect(() => {
    setCoach({
      eyebrow: `Practise · ${practiseSub(practise)}`,
      title: `Placeholder: the ${practise.kind} practice`,
      task: fill(practise.task),
      children: "scene" in practise && practise.scene ? <p className="cv2-p">{fill(practise.scene)}</p> : undefined,
      hint: "Not built for v2 yet.",
      back: onBack,
      next: { label: "Continue to Prove", onClick: () => onComplete({}) },
    });
  }, [practise, fill, setCoach, onComplete, onBack]);

  return (
    <div className="cvp-ph" data-practice={practise.kind}>
      <div className="cvp-ph-in">
        <span className="cvp-ph-tag">Placeholder</span>
        <b className="cvp-ph-name">Practice: {practise.kind}</b>
        <p>The v2 screen for this practice is not built yet. The real software it runs in goes here, at full size.</p>
        <p className="cvp-ph-meta">practises[{index}] · kind &quot;{practise.kind}&quot; · {countOf(practise)}</p>
      </div>
    </div>
  );
}

function countOf(pr: Practise): string {
  switch (pr.kind) {
    case "moments": return `${pr.moments.length} moments`;
    case "inbox": return `${pr.messages.length} messages`;
    case "phone": return `${pr.events.length} events`;
    case "scene": return `${pr.views.reduce((n, v) => n + v.spots.length, 0)} spots in ${pr.views.length} views`;
    case "outbox": return `${pr.items.length} items`;
    case "payments": return `${pr.requests.length} requests`;
    case "calls": return `${pr.calls.length} calls`;
    case "reports": return `${pr.incidents.length} incidents`;
    case "sort": return `${pr.items.length} windows`;
    case "situations": return `${pr.situations.length} situations`;
    case "reframe": return `${pr.requests.length} requests`;
    case "triage": return `${pr.incidents.length} incidents`;
    case "loop": return `${pr.turns.length} turns`;
    case "sources": return `${pr.sources.length} sources`;
    case "spot": return `${pr.sentences.length} sentences`;
    case "sandbox": return `${pr.builder.length} builder groups`;
    case "inspect": return `${pr.sources.length} sources`;
    case "bins": return `${pr.requests.length} requests`;
    case "checkRun": return `${pr.steps.length} checks`;
    case "taskRun": return `${pr.approvals.length} approvals`;
    case "weekRun": return `${pr.mails.length} emails`;
    case "fileDesk": return `${pr.files.length} files`;
    case "helper": return `${pr.files.length} files, ${pr.questions.length} test questions`;
    case "schedule": return `${pr.setup.length} settings, ${pr.runs.length} runs`;
    case "browse": return `${pr.steps.length} steps on ${pr.site.name}`;
    case "instruct": return `${pr.chats.length} past chats, ${pr.candidates.length} lines to choose from`;
    case "approvals": return `${pr.steps.length} steps`;
  }
}
