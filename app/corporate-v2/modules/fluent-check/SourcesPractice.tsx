"use client";

/* AI Fluent M7 practise "sources" on the v2 player (rollout design section
 * 5: "Sources practice as Cleared M4"). The learner's tool in Edge with web
 * search on, the colleague's question ready in the composer. Sent, the
 * reply lists its four sources, each with a citation that opens the source
 * in a new tab as the real tool does: the real ones open their publisher's
 * page; the invented one opens its publisher's "Page not found", or Edge's
 * "can't reach this page" when the publisher has no site.
 *
 * The coach lists the four, as the live player does, and the learner marks
 * the one that does not exist once each has been opened (the Cleared M4
 * pattern). Verdict wording and marking are the live player's
 * (ClearedPlayer.tsx lines 1698-1732): the invented one is "fluent", any
 * other pick "notyet". onComplete({ bestFluent }) on Continue. */

import "./flc.css";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { practisesOf, resolveTrack, TOOL_LABEL, type SourcesPractise } from "@/app/ai-cleared/engine/types";
import type { PracticeCoach, PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { BrowserFrame, TOOLS, type BrowserTab } from "@/app/corporate-v2/shell/Workstation";
import { SourcePage, sourceKind, sourceTab, ToolApp, useToolChat, type ToolCitation } from "@/app/corporate-v2/tools";
import { withMarkers } from "@/app/corporate-v2/modules/cleared-m4/cites";
import { inventedIndex, nextLabel, ownDesignGovSite, SOURCE_BODIES, sourceCitations, sourcesHeading, sourcesVerdict } from "./logic";

type SrcTab = BrowserTab & { c: ToolCitation };

/* SourcePage draws every *.gov.uk host in GOV.UK's design. The Food
 * Standards Agency, the NCSC and the HSE have their own sites, so their
 * pages are drawn as their own publisher's page: the address bar still
 * shows the real address (the tab's), the page is given one it cannot
 * take for GOV.UK, and the tab is titled as their own site titles it. The
 * icon stays faviconFor's (the crown for any *.gov.uk), the same as the
 * tool's citation chip shows, so the two agree. */
function forPage(c: ToolCitation): ToolCitation {
  return ownDesignGovSite(c.site) ? { ...c, url: c.url.replace(/[.]gov[.]uk/, ".gov-uk") } : c;
}
function tabFor(c: ToolCitation): SrcTab {
  const t = sourceTab(c);
  if (!ownDesignGovSite(c.site)) return { ...t, c };
  const kind = sourceKind(c);
  return { ...t, title: kind === "missing" ? "Page not found" : c.title, c };
}

export default function SourcesPractice({ practise, index, manifest, track, firmName, learnerName, tool, fill, setCoach, onComplete, onBack }: PracticeProps<SourcesPractise>) {
  const toolName = TOOL_LABEL[tool];
  const sources = practise.sources;
  const invented = inventedIndex(sources);
  const cites = useMemo(() => sourceCitations(sources.map((s) => ({ ...s, label: fill(s.label) }))), [sources, fill]);
  const count = useMemo(() => practisesOf(resolveTrack(manifest, track).block).length, [manifest, track]);
  const replyText = useMemo(() => withMarkers(fill(practise.reply), cites), [fill, practise.reply, cites]);

  const reply = useCallback(() => replyText, [replyText]);
  const replyExtras = useCallback(() => ({ citations: cites, citeMarkers: "parens" as const }), [cites]);
  const chat = useToolChat({ reply, replyExtras });
  const { setDraft } = chat;
  const [asked, setAsked] = useState(false);
  const [tab, setTab] = useState("tool");
  const [srcTabs, setSrcTabs] = useState<SrcTab[]>([]);
  const [opened, setOpened] = useState<number[]>([]);
  const [pick, setPick] = useState<number | null>(null);

  /* the colleague's question is ready in the box, as the live player has it */
  useEffect(() => {
    if (!asked) setDraft((d) => d || fill(practise.prompt));
  }, [setDraft, fill, practise.prompt, asked]);

  const answer = chat.messages.find((m) => m.role === "assistant");
  const replied = asked && !!answer && !answer.pending;
  const allOpened = cites.every((c) => opened.includes(c.n));

  const send = () => {
    if (asked || chat.busy || !chat.draft.trim()) return;
    setAsked(true);
    chat.send();
  };

  const openCitation = useCallback((c: ToolCitation) => {
    setOpened((o) => (o.includes(c.n) ? o : [...o, c.n]));
    const t = tabFor(c);
    setSrcTabs((ts) => (ts.some((x) => x.id === t.id) ? ts : [...ts, t]));
    setTab(t.id);
  }, []);

  /* ---------- the coach ---------- */
  const left = cites.filter((c) => !opened.includes(c.n)).length;
  const rows: ReactNode = (
    <ul className="flc-srcs" role="group" aria-label="Which one is invented?">
      {sources.map((s, i) => {
        const n = i + 1;
        const done = pick !== null;
        return (
          <li key={i}>
            <button type="button" className="flc-src" data-state={done ? (s.real ? "ok" : "bad") : ""} disabled={done || !allOpened} onClick={() => setPick(i)}>
              <span className="n">{n}</span>
              <span>
                <b>{fill(s.label)}</b>
                {done ? (
                  <small>
                    <span className="flc-tag" data-real={s.real ? "1" : "0"}>{s.real ? "Exists" : "Does not exist"}</span>
                    {i === pick && <span className="flc-mine">Your pick</span>}
                    {/* the invented one's note is the verdict below */}
                    {s.real && <> {fill(s.note)}</>}
                  </small>
                ) : (
                  <small className="hint">{opened.includes(n) ? "Opened" : "Not opened yet"}</small>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
  const coach: PracticeCoach = {
    eyebrow: "Practise · check the sources",
    title: "Check the sources",
    /* UAT 12-14 point 22: say plainly where the links are */
    task: pick !== null ? undefined : replied ? <>Click each link in the reply to open the source. Then mark the one that does not exist.</> : fill(practise.task),
    children: replied ? (
      <>
        <div className="cv2-label">Which one is invented?</div>
        {rows}
      </>
    ) : null,
    verdict:
      pick !== null && invented !== -1
        ? { tone: pick === invented ? "ok" : "warn", title: sourcesHeading(sources, pick), body: <p className="flc-p">{fill(sources[invented].note)}</p> }
        : null,
    hint: !asked ? "Press send in the composer." : !replied ? `${toolName} is writing.` : pick === null ? (left ? `${left} left to open` : "Pick the one that does not exist.") : "",
    back: onBack,
    next: { label: nextLabel(index, count, !!manifest.final), disabled: pick === null, onClick: () => pick !== null && onComplete({ bestFluent: sourcesVerdict(sources, pick) }) },
  };
  const coachKey = JSON.stringify({ asked, replied, opened, pick, tool });
  const coachRef = useRef(coach);
  coachRef.current = coach;
  useEffect(() => {
    setCoach(coachRef.current);
  }, [coachKey, setCoach]);
  useEffect(() => {
    if (pick === null) return;
    const id = window.setTimeout(() => document.querySelector(".cv2-coach .cv2-fb")?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 80);
    return () => window.clearTimeout(id);
  }, [pick]);

  /* ---------- the screen ---------- */
  const tl = TOOLS[tool];
  const tabs: BrowserTab[] = [{ id: "tool", title: tl.tabTitle, icon: tl.logo, url: tl.url }, ...srcTabs];

  return (
    <div className="flc" data-practice="sources" data-tab={tab === "tool" ? "tool" : "source"}>
      <BrowserFrame
        tabs={tabs}
        active={tab}
        onTab={setTab}
        onCloseTab={(id) => {
          if (id === "tool") return;
          setSrcTabs((ts) => ts.filter((x) => x.id !== id));
          if (tab === id) setTab("tool");
        }}
        initials={learnerName.slice(0, 1).toUpperCase()}
      >
        <div className="flc-pane" hidden={tab !== "tool"}>
          <ToolApp
            tool={tool}
            tier="enterprise"
            firmName={firmName}
            learnerName={learnerName}
            messages={chat.messages}
            draft={chat.draft}
            onDraftChange={chat.setDraft}
            onSend={send}
            canSend={chat.canSend && !asked}
            webSearch
            onOpenCitation={openCitation}
          />
        </div>
        {srcTabs.map((st) => (
          <div key={st.id} className="flc-pane" data-kind="page" hidden={tab !== st.id}>
            <SourcePage citation={forPage(st.c)} body={st.c.invented ? [] : SOURCE_BODIES[st.c.url] ?? []} />
          </div>
        ))}
      </BrowserFrame>
    </div>
  );
}
