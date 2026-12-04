"use client";

import type { ReactNode } from "react";
import type { LearnScreen } from "@/app/ai-cleared/engine/types";
import { TIER_LABEL, TOOL_LABEL } from "@/app/ai-cleared/engine/types";
import type { SoftwareLearn } from "../screens";
import ClearedM1Toggles, { isToolSwitches } from "@/app/corporate-v2/modules/cleared-m1/TogglesLearn";
import ClearedM2Compare from "@/app/corporate-v2/modules/cleared-m2/CompareLearn";
import { isClearedM2Compare } from "@/app/corporate-v2/modules/cleared-m2/logic";
import ClearedM4Sources from "@/app/corporate-v2/modules/cleared-m4/SourcesLearn";
import ClearedM4Injection from "@/app/corporate-v2/modules/cleared-m4/InjectionLearn";
import { isClearedM4Sources } from "@/app/corporate-v2/modules/cleared-m4/cites";
import FluentBeforeAfter from "@/app/corporate-v2/modules/fluent-learn/BeforeAfterLearn";
import FluentCompare from "@/app/corporate-v2/modules/fluent-learn/CompareLearn";
import FluentToggles from "@/app/corporate-v2/modules/fluent-learn/TogglesLearn";
import CyberM2Tells, { isCyberM2Tells } from "@/app/corporate-v2/modules/cyber-m2/TellsLearn";
import FluentSources from "@/app/corporate-v2/modules/fluent-learn/SourcesLearn";
import { isFluentCompare, toggleRecipe } from "@/app/corporate-v2/modules/fluent-learn/logic";
import type { SoftwareLearnProps } from "./types";

/* Learn screens about something visible in software (rollout design
 * section 4): the left screen will be that software at full size, the
 * coach carrying the words. Until a later builder fills each one, it is a
 * clearly named placeholder that lists what the screen holds, so the
 * module can still be walked end to end. Replace a placeholder by giving
 * its named component a real body; the props stay the same
 * (SoftwareLearnProps: the screen, the fill, the learner's name, the firm,
 * the learner's tool and setCoach, the Learn hook in learn/types.ts). */

type Props<K extends LearnScreen["kind"]> = SoftwareLearnProps<K>;

function Shell({ name, what, children }: { name: string; what: string; children?: ReactNode }) {
  return (
    <div className="cvp-ph" data-learn={name}>
      <div className="cvp-ph-in">
        <span className="cvp-ph-tag">Placeholder</span>
        <b className="cvp-ph-name">{name}</b>
        <p>{what}</p>
        {children && <div className="cvp-ph-list">{children}</div>}
      </div>
    </div>
  );
}

/* toggles: the learner's tool, or the message, with its real settings. */
export function TogglesLearn({ screen, t }: Props<"toggles">) {
  return (
    <Shell name="TogglesLearn" what="Software view to come: the real screen where each switch lives, flipped by the learner.">
      <ul>
        {screen.toggles.map((g, i) => (
          <li key={i}>
            <b>{t(g.label)}</b>
            <span>Off: {t(g.off)}</span>
            <span>On: {t(g.on)}</span>
          </li>
        ))}
      </ul>
    </Shell>
  );
}

/* sources: a reply with numbered citations that open (surface T2). */
export function SourcesLearn({ screen, t }: Props<"sources">) {
  return (
    <Shell name="SourcesLearn" what={`Software view to come: ${TOOL_LABEL[screen.sim.tool]} (${TIER_LABEL[screen.sim.tier]}) with a cited reply; each citation opens its source in a new tab.`}>
      <ul>
        <li><b>Prompt</b><span>{t(screen.prompt)}</span></li>
        {screen.sources.map((s, i) => (
          <li key={i}><b>[{i + 1}] {s.label}</b><span>{s.real ? "Real" : "Invented"}: {t(s.note)}</span></li>
        ))}
      </ul>
    </Shell>
  );
}

/* injection: the tool tab and the document tab (surface B3). */
export function InjectionLearn({ screen, t }: Props<"injection">) {
  const planted = screen.document.sections.flatMap((s) => s.paragraphs).find((p) => p.planted);
  return (
    <Shell name="InjectionLearn" what={`Software view to come: ${TOOL_LABEL[screen.sim.tool]} with ${screen.document.title} attached, and the document in its own tab where selecting the text shows the hidden line.`}>
      <ul>
        <li><b>Prompt</b><span>{t(screen.prompt)}</span></li>
        {planted && <li><b>Planted line</b><span>{planted.text}</span></li>}
      </ul>
    </Shell>
  );
}

/* beforeAfter: two chats in the same tool, switched from the coach. */
export function BeforeAfterLearn({ screen, t }: Props<"beforeAfter">) {
  return (
    <Shell name="BeforeAfterLearn" what={`Software view to come: two chats in ${TOOL_LABEL[screen.sim.tool]}, switched from the coach.`}>
      <ul>
        <li><b>Before</b><span>{t(screen.before.prompt)}</span></li>
        <li><b>After</b><span>{t(screen.after.prompt)}</span></li>
      </ul>
    </Shell>
  );
}

/* compare: the same prompt before and after, in the learner's tool. */
export function CompareLearn({ screen }: Props<"compare">) {
  return (
    <Shell name="CompareLearn" what="Software view to come: the prompt as sent, then the cleared version, in the learner's own tool.">
      <ul>
        <li><b>{screen.before.label}</b><span>{screen.before.parts.map((p) => p.text).join("")}</span></li>
        <li><b>{screen.after.label}</b><span>{screen.after.parts.map((p) => p.text).join("")}</span></li>
      </ul>
    </Shell>
  );
}

/* cards with a sim: each card's tool window at full size. */
export function SimCardsLearn({ screen, t }: Props<"cards">) {
  return (
    <Shell name="SimCardsLearn" what="Software view to come: each card's tool window at full size, one at a time, with the card's words in the coach.">
      <ul>
        {(screen.cards ?? []).map((c, i) => (
          <li key={i}>
            <b>{t(c.title)}</b>
            <span>{c.sim ? `${TOOL_LABEL[c.sim.tool]}, ${TIER_LABEL[c.sim.tier]}` : "No window"}: {t(c.body)}</span>
          </li>
        ))}
      </ul>
    </Shell>
  );
}

export function SoftwareLearnPlaceholder({ kind, screen, ...p }: { kind: SoftwareLearn } & SoftwareLearnProps<LearnScreen["kind"]>) {
  if (kind === "toggles" && screen.kind === "toggles") {
    if (isToolSwitches(screen.toggles)) return <ClearedM1Toggles screen={screen} {...p} />;
    /* AI Fluent's prompt-element switches (M2, M5). */
    if (toggleRecipe(screen)) return <FluentToggles screen={screen} {...p} />;
    /* Cyber Awareness M2's five tells, on Outlook. (M7's and M8's are
     * reading pages, learn/Learn.tsx, and never come here.) */
    if (isCyberM2Tells(screen)) return <CyberM2Tells screen={screen} {...p} />;
    return <TogglesLearn screen={screen} {...p} />;
  }
  /* AI Cleared M4's sources, else AI Fluent M7's (the only other one). */
  if (kind === "sources" && screen.kind === "sources") return isClearedM4Sources(screen) ? <ClearedM4Sources screen={screen} {...p} /> : <FluentSources screen={screen} {...p} />;
  if (kind === "injection" && screen.kind === "injection") return <ClearedM4Injection screen={screen} {...p} />;
  /* beforeAfter is AI Fluent's alone. */
  if (kind === "beforeAfter" && screen.kind === "beforeAfter") return <FluentBeforeAfter screen={screen} {...p} />;
  /* AI Fluent M3 and M8, and AI Cleared M2's; any other keeps its placeholder. */
  if (kind === "compare" && screen.kind === "compare") {
    if (isFluentCompare(screen)) return <FluentCompare screen={screen} {...p} />;
    if (isClearedM2Compare(screen)) return <ClearedM2Compare screen={screen} {...p} />;
    return <CompareLearn screen={screen} {...p} />;
  }
  if (kind === "simCards" && screen.kind === "cards") return <SimCardsLearn screen={screen} {...p} />;
  return <Shell name={`${kind}Learn`} what="Software view to come." />;
}
