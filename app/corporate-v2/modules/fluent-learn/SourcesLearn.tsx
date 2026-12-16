"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { BrowserTab } from "@/app/corporate-v2/shell/Workstation";
import { SourcePage, sourceTab, type ToolCitation, type ToolMessage } from "@/app/corporate-v2/tools";
import type { SoftwareLearnProps } from "@/app/corporate-v2/player/learn/types";
import { markersOf, sourceBody, sourceCitations } from "./logic";
import { ToolInEdge } from "./parts";
import "./fln.css";

/* AI Fluent Learn "sources" (M7, surface T2), on the pattern of AI
 * Cleared M4's (modules/cleared-m4/SourcesLearn.tsx). The learner's tool
 * in Edge with web search on, the manifest's question and its cited reply.
 * Each citation opens its source in a new tab, as the real tool does: the
 * three real ones open their pages; the invented handbook's address is on
 * its publisher's real site, which answers "Page not found". The coach
 * lists the four sources; each shows "Exists" or "Does not exist" and the
 * manifest's note once its tab has been opened. Continue waits until all
 * four have been checked, the live player's gate. */

type SrcTab = BrowserTab & { c: ToolCitation };

export default function SourcesLearn({ screen, t, learnerName, firm, tool, setCoach, sim }: SoftwareLearnProps<"sources">) {
  const cites = useMemo(() => sourceCitations(screen.sources), [screen.sources]);
  const messages = useMemo<ToolMessage[]>(
    () => [
      { id: "fln-src-u", role: "user", text: t(screen.prompt) },
      { id: "fln-src-a", role: "assistant", text: t(screen.reply), citations: cites, citeMarkers: markersOf(screen.reply) },
    ],
    [t, screen.prompt, screen.reply, cites],
  );
  const [tabs, setTabs] = useState<SrcTab[]>([]);
  const [active, setActive] = useState("tool");
  const [opened, setOpened] = useState<number[]>([]);

  const open = useCallback((c: ToolCitation) => {
    const tab = { ...sourceTab(c), c };
    setTabs((ts) => (ts.some((x) => x.id === tab.id) ? ts : [...ts, tab]));
    setActive(tab.id);
    setOpened((o) => (o.includes(c.n) ? o : [...o, c.n]));
  }, []);

  const left = screen.sources.length - opened.length;

  useEffect(() => {
    setCoach({
      hold: left > 0,
      body: (
        <div className="fln-cx">
          {/* UAT 12-14 point 22: the one thing to do, framed, in place of the faint "Open it from the reply" */}
          <p className="cv2-task">
            <b>Do this</b>
            Click each link in the reply to open the source.
          </p>
          <div className="cv2-label">The sources it gave</div>
          <ul className="fln-srcs">
            {screen.sources.map((s, i) => {
              const seen = opened.includes(i + 1);
              return (
                <li key={i} className="fln-src" data-state={seen ? (s.real ? "ok" : "bad") : ""}>
                  <span className="n">{i + 1}</span>
                  <span>
                    <b>{t(s.label)}</b>
                    {seen ? (
                      <small>
                        <span className="fln-tag" data-real={s.real ? "1" : "0"}>{s.real ? "Exists" : "Does not exist"}</span> {t(s.note)}
                      </small>
                    ) : (
                      <small className="hint">Not opened yet</small>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
          {left > 0 && <p className="fln-hint">{left} left to check</p>}
        </div>
      ),
    });
  }, [setCoach, left, opened, screen.sources, t]);

  return (
    <div className="fln" data-learn="sources" data-tool={tool} data-opened={opened.length}>
      <ToolInEdge
        tool={tool}
        tier={screen.sim.tier}
        firmName={sim?.company ?? firm.name}
        recents={sim?.recents}
        learnerName={learnerName}
        messages={messages}
        draft=""
        webSearch
        onOpenCitation={open}
        extraTabs={tabs}
        active={active}
        onTab={setActive}
        onCloseTab={(id) => {
          if (id === "tool") return;
          setTabs((ts) => ts.filter((x) => x.id !== id));
          setActive("tool");
        }}
      >
        {tabs.map((tb) => {
          const b = sourceBody(screen.sources[tb.c.n - 1]?.label ?? "");
          return (
            <div key={tb.id} className="fln-pane" data-kind="page" hidden={active !== tb.id}>
              <SourcePage citation={tb.c} body={b.body} date={b.date} />
            </div>
          );
        })}
      </ToolInEdge>
    </div>
  );
}
