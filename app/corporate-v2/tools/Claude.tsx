"use client";

import { useRef, useState } from "react";
import type { ToolProps } from "./types";
import { D } from "./drawn";
import { Md, copyText, sendKeys, timeGreeting, useAutoGrow, useFlash, useFollow, usePopover } from "./shared";
import { Sentences, useToolExtras } from "./extras";
import { CldAccountMenu, CldIncognitoHero, CldSettings, cldCite } from "./ClaudeExtras";
import "./claude.css";

/* Claude in the browser (claude.ai/new), signed in. Structure, wording and
 * proportions come from the owner's own screenshot of 2026-12-04 (dark,
 * Edge): rail with the pane icon, the serif "Claude" wordmark and the
 * chat / code toggle; New, Search, Projects, Artifacts, Scheduled,
 * Design, Plugins; Recents; the account row with the devices icon; the
 * ghost icon top right; the spark and serif greeting over a large
 * rounded card; Project on the left and the model, effort and Auto on the
 * right under the card. Fonts and light colours from claude-dom.json and
 * Anthropic's light palette. The thread view had no capture. */

const RECENTS = ["Board summary draft", "Clause 9 wording", "Reply to a complaint", "Holiday policy questions", "Q3 board pack summary", "Meeting notes tidy-up"];

const MODELS = [
  { name: "Opus 5.5", sub: "Most capable for ambitious work" },
  { name: "Sonnet 5", sub: "Smart, efficient model for everyday use" },
  { name: "Haiku 4.5", sub: "Fastest for quick answers" },
];

function Spark({ className }: { className?: string }) {
  /* eslint-disable-next-line @next/next/no-img-element */
  return <img className={className} src="/corporate-v2/brand/claude.svg" alt="" aria-hidden />;
}

function ChatToggleIcon() {
  return (
    <svg className="d" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M10.5 4.5c3.6 0 6.5 2.5 6.5 5.6M4 10.2c0-3.1 2.9-5.7 6.5-5.7M4 10.2c0 1.6.8 3 2 4l-.6 2.6 2.9-1.4c.7.2 1.4.3 2.2.3" />
      <circle cx="15.5" cy="15.5" r="3.6" />
      <path d="M18.1 18.1l1.9 1.9" />
    </svg>
  );
}

export default function Claude(props: ToolProps) {
  const { firmName, learnerName, tier = "enterprise", messages, draft, onDraftChange, onSend, canSend, onNewChat, attachment, recents = RECENTS, theme = "light", tierDetail, webSearch, onOpenCitation, onPickSentence } = props;
  const x = useToolExtras(props);
  const [rail, setRail] = useState(true);
  const picker = usePopover();
  const ta = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  useAutoGrow(ta, draft, 220);
  useFollow(log, messages);
  const [copied, flash] = useFlash();
  const [rated, setRated] = useState<Record<string, "up" | "down">>({});

  const work = tier === "enterprise";
  const plan = work ? (tierDetail ? "Team" : firmName) : tier === "consumer-paid" ? "Pro" : "Free";
  const model = tier === "consumer-free" ? "Sonnet 5" : "Opus 5.5";
  const empty = messages.length === 0;
  const streaming = messages.some((m) => m.pending);
  const first = learnerName.trim().split(/\s+/)[0] || learnerName;

  const composer = (
    <div className="cld-wrap">
      <div className="cld-comp" onClick={() => ta.current?.focus()}>
        {attachment && (
          <div className="cld-att">
            <b>{attachment.title}</b>
            <small>{attachment.kind}</small>
          </div>
        )}
        <textarea
          ref={ta}
          rows={1}
          value={draft}
          placeholder={empty ? "How can I help you today?" : "Reply to Claude..."}
          aria-label="Write your prompt to Claude"
          onChange={(e) => onDraftChange(e.target.value)}
          onKeyDown={sendKeys(canSend, onSend)}
        />
        <div className="cld-bar">
          {webSearch ? (
            <span className="cld-bar-l">
              <button type="button" className="cld-ib" aria-label="Add files, connectors, and more"><D n="plus" /></button>
              <button type="button" className="cld-ib web" aria-label="Web search"><D n="globe" /></button>
            </span>
          ) : (
            <button type="button" className="cld-ib" aria-label="Add files, connectors, and more"><D n="plus" /></button>
          )}
          <span className="cld-bar-r">
            <button type="button" className="cld-ib mic" aria-label="Dictate"><D n="mic" /><D n="chevron" className="chev" /></button>
            {streaming ? (
              <button type="button" className="cld-go" aria-label="Stop response"><span className="sq" /></button>
            ) : draft.trim() ? (
              <button type="button" className="cld-go" aria-label="Send message" disabled={!canSend} onClick={onSend}><D n="arrowUp" /></button>
            ) : (
              <button type="button" className="cld-ib" aria-label="Use voice mode"><D n="wave" /></button>
            )}
          </span>
        </div>
      </div>
      <div className="cld-under">
        <button type="button" className="cld-txt">Project<D n="chevron" /></button>
        <span className="cld-under-r">
          <span className="cld-pick" ref={picker.ref}>
            <button type="button" className="cld-txt" aria-expanded={picker.open} onClick={picker.toggle}>
              {model}<span className="eff">Medium</span>
            </button>
            {picker.open && (
              <div className="cld-menu" role="menu">
                {MODELS.map((m) => (
                  <div key={m.name} className={`cld-mi ${m.name === model ? "on" : ""}`} role="menuitem" onClick={picker.toggle}>
                    <span className="two"><span>{m.name}</span><small>{m.sub}</small></span>
                    {m.name === model && <D n="check" />}
                  </div>
                ))}
                <div className="cld-sep" />
                <div className="cld-mi" role="menuitem"><span className="two"><span>Effort</span><small>Medium</small></span><D n="chevron" className="side" /></div>
                <div className="cld-mi" role="menuitem"><span className="two"><span>More models</span></span><D n="chevron" className="side" /></div>
              </div>
            )}
          </span>
          <button type="button" className="cld-txt">Auto</button>
        </span>
      </div>
    </div>
  );

  return (
    <div className="cld" data-theme={theme} data-rail={rail ? "open" : "closed"}>
      <aside className="cld-rail">
        <div className="cld-rail-head">
          <button type="button" className="cld-ib pane" aria-label={rail ? "Close sidebar" : "Open sidebar"} onClick={() => setRail((r) => !r)}><D n="sidebar" /></button>
          {rail && <span className="cld-word">Claude</span>}
          {rail && (
            <span className="cld-mode" role="group" aria-label="Mode">
              <button type="button" className="on" aria-label="Chat"><ChatToggleIcon /></button>
              <button type="button" aria-label="Code"><D n="code" /></button>
            </span>
          )}
        </div>
        <nav className="cld-nav">
          <button type="button" className="cld-row on" onClick={onNewChat}><D n="plus" /><span>New</span></button>
          <button type="button" className="cld-row"><D n="search" /><span>Search</span></button>
          <button type="button" className="cld-row"><D n="projects" /><span>Projects</span></button>
          <button type="button" className="cld-row"><D n="artifacts" /><span>Artifacts</span></button>
          <button type="button" className="cld-row"><D n="clock" /><span>Scheduled</span></button>
          <button type="button" className="cld-row"><D n="palette" /><span>Design</span></button>
          <button type="button" className="cld-row"><D n="plug" /><span>Plugins</span></button>
        </nav>
        {rail && (
          <div className="cld-recents">
            <div className="cld-h">Recents<D n="chevron" /></div>
            {recents.map((r, i) => (
              <button type="button" key={r} className="cld-row chat">
                <span>{r}</span>
                {i === 2 && <D n="grid4" className="tail" />}
              </button>
            ))}
          </div>
        )}
        <div className="cld-foot" data-two={tierDetail && work && rail ? "1" : undefined}>
          {x.menu && <CldAccountMenu p={props} close={() => x.setMenu(false)} openSettings={() => x.setSettings("data")} />}
          <button type="button" className="cld-acct" aria-expanded={x.menu} onClick={() => x.setMenu(!x.menu)}>
            <span className="cld-av">{(first[0] || "Y").toUpperCase()}</span>
            {rail && (tierDetail && work ? (
              <span className="cld-who2"><span className="cld-who"><span className="n">{first}</span><span className="p">&middot; {plan}</span><D n="chevron" /></span><small>{firmName}</small></span>
            ) : (
              <span className="cld-who"><span className="n">{first}</span><span className="p">&middot; {plan}</span><D n="chevron" /></span>
            ))}
          </button>
          {rail && <button type="button" className="cld-ib" aria-label="Get apps and extensions"><D n="devices" /></button>}
        </div>
      </aside>

      <main className="cld-main" data-incognito={x.temporary ? "1" : undefined}>
        {x.temporary && !empty && <span className="cld-inc-tag"><D n="ghost" />Incognito chat</span>}
        {empty ? (
          <button type="button" className="cld-ib ghost" data-on={x.temporary ? "1" : undefined} aria-label="Incognito chat" onClick={() => x.setTemporary(!x.temporary)}><D n="ghost" /></button>
        ) : (
          <header className="cld-top">
            <button type="button" className="cld-title"><span>{(messages[0]?.text ?? "").split(/\s+/).join(" ").slice(0, 48)}</span><D n="chevron" /></button>
            <button type="button" className="cld-share">Share</button>
          </header>
        )}
        {empty ? (
          <div className="cld-hero">
            {x.temporary ? <CldIncognitoHero /> : <h1><Spark className="cld-spark" /><span suppressHydrationWarning>{timeGreeting()}, {first}</span></h1>}
            {composer}
          </div>
        ) : (
          <>
            <div className="cld-log" ref={log}>
              <div className="cld-col">
                {messages.map((m, i) =>
                  m.role === "user" ? (
                    <div key={m.id} className="cld-u" data-att={m.attachment ? "1" : undefined}>
                      {m.attachment && (
                        <div className="cld-att cld-u-att">
                          <b>{m.attachment.title}</b>
                          <small>{m.attachment.kind}</small>
                        </div>
                      )}
                      <div className="b">{m.text}</div>
                    </div>
                  ) : (
                    <div key={m.id} className="cld-a">
                      {m.sentences && !m.pending ? (
                        <div className="cld-md"><Sentences m={m} onPick={onPickSentence} /></div>
                      ) : (
                        m.text && <div className="cld-md"><Md text={m.text} cite={m.citations ? cldCite(m, onOpenCitation) : undefined} markers={m.citeMarkers} /></div>
                      )}
                      {m.pending ? (
                        webSearch && !m.text ? (
                          <div className="cld-searching"><Spark />Searching the web</div>
                        ) : (
                          <Spark className="cld-spark think" />
                        )
                      ) : (
                        <div className="cld-acts">
                          {i === messages.length - 1 && <Spark className="cld-spark rest" />}
                          <span className="cld-acts-r">
                            <button type="button" className="cld-ib sm" aria-label="Copy" onClick={() => { copyText(m.text); flash(m.id); }}><D n={copied === m.id ? "check" : "copy"} /></button>
                            <button type="button" className="cld-ib sm" data-on={rated[m.id] === "up" ? "1" : "0"} aria-label="Give positive feedback" onClick={() => setRated((r) => ({ ...r, [m.id]: "up" }))}><D n="thumbUp" /></button>
                            <button type="button" className="cld-ib sm" data-on={rated[m.id] === "down" ? "1" : "0"} aria-label="Give negative feedback" onClick={() => setRated((r) => ({ ...r, [m.id]: "down" }))}><D n="thumbDown" /></button>
                            <button type="button" className="cld-retry">Retry<D n="chevron" /></button>
                          </span>
                        </div>
                      )}
                    </div>
                  ),
                )}
              </div>
            </div>
            <div className="cld-dock">
              {composer}
              <div className="cld-disc">Claude can make mistakes. Please double-check responses.</div>
            </div>
          </>
        )}
        <CldSettings p={props} open={x.settings} setOpen={x.setSettings} training={x.training} setTraining={x.setTraining} />
      </main>
    </div>
  );
}
