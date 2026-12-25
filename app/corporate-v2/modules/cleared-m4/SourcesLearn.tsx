"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BrowserFrame, TOOLS, type BrowserTab } from "@/app/corporate-v2/shell/Workstation";
import { SourcePage, ToolApp, sourceTab, type ToolCitation, type ToolMessage } from "@/app/corporate-v2/tools";
import type { SoftwareLearnProps } from "@/app/corporate-v2/player/learn/types";
import { LEARN_BODIES, learnCitations } from "./cites";
import "./cc4.css";

/* AI Cleared M4 Learn "sources" (rollout design section 5, surface T2).
 * The learner's tool in Edge with the manifest's prompt and cited reply.
 * Each numbered citation opens its source in a new tab, as the real tool
 * does: the two real ones open their pages, the invented journal's address
 * does not resolve. The coach (heading, lead, note from the player) gains
 * the three sources through the Learn hook, each showing the manifest's
 * verdict and note once its tab has been opened. Continue waits until
 * every source has been opened, as in the live player. */

type SrcTab = BrowserTab & { c: ToolCitation };

export default function SourcesLearn({ screen, t, learnerName, firm, tool, setCoach }: SoftwareLearnProps<"sources">) {
  const firmName = firm.name;
  const cites = useMemo(() => learnCitations(screen.sources), [screen.sources]);
  const messages = useMemo<ToolMessage[]>(
    () => [
      { id: "cc4-src-u", role: "user", text: t(screen.prompt) },
      { id: "cc4-src-a", role: "assistant", text: t(screen.reply), citations: cites, citeMarkers: "parens" },
    ],
    [t, screen.prompt, screen.reply, cites],
  );
  const [draft, setDraft] = useState("");
  const [tabs, setTabs] = useState<SrcTab[]>([]);
  const [active, setActive] = useState("tool");
  const [opened, setOpened] = useState<number[]>([]);

  const open = useCallback((c: ToolCitation) => {
    const tab = { ...sourceTab(c), c };
    setTabs((ts) => (ts.some((x) => x.id === tab.id) ? ts : [...ts, tab]));
    setActive(tab.id);
    setOpened((o) => (o.includes(c.n) ? o : [...o, c.n]));
  }, []);

  const tl = TOOLS[tool];
  const allTabs: BrowserTab[] = [{ id: "tool", title: tl.tabTitle, icon: tl.logo, url: tl.url }, ...tabs];
  const left = screen.sources.length - opened.length;

  /* ---- the coach part: the sources it gave, and the gate ---- */
  useEffect(() => {
    setCoach({
      hold: left > 0,
      body: (
        <div className="cc4-cx">
          <div className="cv2-label">The sources it gave</div>
          <ul className="cc4-srcs">
            {screen.sources.map((s, i) => {
              const seen = opened.includes(i + 1);
              /* the card opens its source too, as the reply's link does (UAT 12-24) */
              const c = cites[i];
              return (
                <li key={i}>
                  <button type="button" className="cc4-src" data-state={seen ? (s.real ? "ok" : "bad") : ""} onClick={() => c && open(c)}>
                  <span className="n">{i + 1}</span>
                  <span>
                    <b>{t(s.label)}</b>
                    {seen ? (
                      <small>
                        <span className="cc4-tag" data-real={s.real ? "1" : "0"}>{s.real ? "Exists" : "Does not exist"}</span> {t(s.note)}
                      </small>
                    ) : (
                      <small className="hint">Tap to open it</small>
                    )}
                  </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {left > 0 && <p className="cc4-hint">{left} left to check</p>}
        </div>
      ),
    });
  }, [setCoach, left, opened, screen.sources, t, cites, open]);

  return (
    <div className="cc4" data-learn="sources">
      <BrowserFrame
        tabs={allTabs}
        active={active}
        onTab={setActive}
        onCloseTab={(id) => {
          if (id === "tool") return;
          setTabs((ts) => ts.filter((x) => x.id !== id));
          setActive("tool");
        }}
        initials={learnerName.slice(0, 1).toUpperCase()}
      >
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
            webSearch
            onOpenCitation={open}
          />
        </div>
        {tabs.map((tb) => (
          <div key={tb.id} className="cc4-pane" data-kind="page" hidden={active !== tb.id}>
            <SourcePage citation={tb.c} body={LEARN_BODIES[tb.c.n] ?? []} />
          </div>
        ))}
      </BrowserFrame>
    </div>
  );
}
