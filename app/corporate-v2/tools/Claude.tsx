"use client";

import { useRef, useState } from "react";
import type { ToolProps } from "./types";
import { D } from "./drawn";
import { ComposerNote, ComposerStop, Md, copyText, sendKeys, timeGreeting, useAutoGrow, useFlash, useFollow, useNarrow, usePopover, useRail } from "./shared";
import { ATTACH_NOTE, RETRY_NOTE, STOP_NOTE, Sentences, VOICE_NOTE, opensText, recentText, showSearch, showShare, usePrefs, useSim, useToolExtras } from "./extras";
import { CLD_PREFS, CldAccountMenu, CldIncognitoHero, CldSettings, cldCite } from "./ClaudeExtras";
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
  const { firmName, learnerName, tier = "enterprise", messages, draft, onDraftChange, onSend, canSend, onNewChat, attachment, recents = RECENTS, theme = "light", tierDetail, webSearch, onOpenCitation, onPickSentence, composerNote, composerStop } = props;
  const x = useToolExtras(props);
  const sim = useSim();
  const [prefs, setPref] = usePrefs(CLD_PREFS);
  const rootRef = useRef<HTMLDivElement>(null);
  const narrow = useNarrow(rootRef);
  const [rail, setRail] = useRail(narrow);
  const [recentsOpen, setRecentsOpen] = useState(true);
  const [picked, setPicked] = useState<string | null>(null);
  const [effort, setEffort] = useState("Medium");
  const [effortOpen, setEffortOpen] = useState(false);
  const picker = usePopover();
  const plus = usePopover();
  const ta = useRef<HTMLTextAreaElement>(null);
  const stopEl = <ComposerStop note={composerStop} focus={ta} />;
  const log = useRef<HTMLDivElement>(null);
  useAutoGrow(ta, draft, 220, undefined, composerStop?.n);
  useFollow(log, messages);
  const [copied, flash] = useFlash();
  const [rated, setRated] = useState<Record<string, "up" | "down">>({});

  const work = tier === "enterprise";
  const plan = work ? (tierDetail ? "Team" : firmName) : tier === "consumer-paid" ? "Pro" : "Free";
  const model = picked ?? (tier === "consumer-free" ? "Sonnet 5" : "Opus 5.5");
  const shownTheme = prefs.theme === "Light" ? "light" : prefs.theme === "Dark" ? "dark" : theme;
  const pickModel = (name: string) => {
    picker.setOpen(false);
    if (tier === "consumer-free" && name === "Opus 5.5") {
      sim.say("Opus 5.5 needs a paid plan. In the real app, this shows the upgrade page.");
      return;
    }
    setPicked(name);
  };
  const newChat = () => {
    if (onNewChat) onNewChat();
    else sim.say(empty ? "You are already in a new chat." : "In the real app, this starts a new chat.");
  };
  const empty = messages.length === 0;
  const streaming = messages.some((m) => m.pending);
  const first = learnerName.trim() || learnerName;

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
          <span className="cld-bar-l">
            <span className="cld-pick" ref={plus.ref}>
              <button type="button" className="cld-ib" aria-label="Add files, connectors, and more" aria-expanded={plus.open} onClick={(e) => { e.stopPropagation(); plus.toggle(); }}><D n="plus" /></button>
              {plus.open && (
                <div className="cld-menu l" role="menu">
                  {[["paperclip", "Add files or photos"], ["camera", "Take a screenshot"], ["projects", "Add to project"], ["plug", "Connectors"]].map(([ic, label]) => (
                    <div key={label} className="cld-mi" role="menuitem" onClick={(e) => { e.stopPropagation(); plus.setOpen(false); sim.say(label === "Connectors" ? opensText("your connectors") : label === "Add to project" ? opensText("your projects") : ATTACH_NOTE); }}>
                      <span className="cld-mi-ic"><D n={ic} />{label}</span>
                    </div>
                  ))}
                </div>
              )}
            </span>
            {webSearch && <button type="button" className="cld-ib web" aria-label="Web search" onClick={(e) => { e.stopPropagation(); sim.say("Web search is on for this chat."); }}><D n="globe" /></button>}
          </span>
          <span className="cld-bar-r">
            <button type="button" className="cld-ib mic" aria-label="Dictate" onClick={(e) => { e.stopPropagation(); sim.say(VOICE_NOTE); }}><D n="mic" /><D n="chevron" className="chev" /></button>
            {streaming ? (
              <button type="button" className="cld-go" aria-label="Stop response" onClick={() => sim.say(STOP_NOTE)}><span className="sq" /></button>
            ) : draft.trim() ? (
              <button type="button" className="cld-go" aria-label="Send message" disabled={!canSend} onClick={onSend}><D n="arrowUp" /></button>
            ) : (
              <button type="button" className="cld-ib" aria-label="Use voice mode" onClick={(e) => { e.stopPropagation(); sim.say(VOICE_NOTE); }}><D n="wave" /></button>
            )}
          </span>
        </div>
      </div>
      <div className="cld-under">
        <button type="button" className="cld-txt" onClick={() => sim.say("In the real app, this files the chat in one of your projects. This practice copy has no projects.")}>Project<D n="chevron" /></button>
        <span className="cld-under-r">
          <span className="cld-pick" ref={picker.ref}>
            <button type="button" className="cld-txt" aria-expanded={picker.open} onClick={picker.toggle}>
              {model}<span className="eff">{effort}</span>
            </button>
            {picker.open && (
              <div className="cld-menu" role="menu">
                {MODELS.map((m) => (
                  <div key={m.name} className={`cld-mi ${m.name === model ? "on" : ""}`} role="menuitem" onClick={() => pickModel(m.name)}>
                    <span className="two"><span>{m.name}</span><small>{m.sub}</small></span>
                    {m.name === model && <D n="check" />}
                  </div>
                ))}
                <div className="cld-sep" />
                <div className="cld-mi" role="menuitem" aria-expanded={effortOpen} onClick={() => setEffortOpen((o) => !o)}><span className="two"><span>Effort</span><small>{effort}</small></span><D n="chevron" className={effortOpen ? "" : "side"} /></div>
                {effortOpen && ["Low", "Medium", "High"].map((e) => (
                  <div key={e} className="cld-mi sub" role="menuitemradio" aria-checked={e === effort} onClick={() => { setEffort(e); setEffortOpen(false); }}>
                    <span className="two"><span>{e}</span></span>{e === effort && <D n="check" />}
                  </div>
                ))}
                <div className="cld-mi" role="menuitem" onClick={() => { picker.setOpen(false); sim.say("In the real app, this lists older models. This practice copy has the three above."); }}><span className="two"><span>More models</span></span><D n="chevron" className="side" /></div>
              </div>
            )}
          </span>
          <button type="button" className="cld-txt" onClick={() => sim.say("In the real app, this sets how Claude uses its tools for each reply. It stays on Auto here.")}>Auto</button>
        </span>
      </div>
    </div>
  );

  return (
    <div className="cld" data-theme={shownTheme} ref={rootRef} data-narrow={narrow ? "true" : undefined} data-rail={rail ? "open" : "closed"}>
      <aside className="cld-rail">
        <div className="cld-rail-head">
          <button type="button" className="cld-ib pane" aria-label={rail ? "Close sidebar" : "Open sidebar"} onClick={() => setRail((r) => !r)}><D n="sidebar" /></button>
          {rail && <span className="cld-word">Claude</span>}
          {rail && (
            <span className="cld-mode" role="group" aria-label="Mode">
              <button type="button" className="on" aria-label="Chat" onClick={() => sim.say("You are in chat.")}><ChatToggleIcon /></button>
              <button type="button" aria-label="Code" onClick={() => sim.say("In the real app, this switches to Claude Code for work on code. This practice copy stays in chat.")}><D n="code" /></button>
            </span>
          )}
        </div>
        <nav className="cld-nav">
          <button type="button" className="cld-row on" onClick={newChat}><D n="plus" /><span>New</span></button>
          <button type="button" className="cld-row" onClick={() => showSearch(sim, recents)}><D n="search" /><span>Search</span></button>
          <button type="button" className="cld-row" onClick={() => sim.say(opensText("your projects"))}><D n="projects" /><span>Projects</span></button>
          <button type="button" className="cld-row" onClick={() => sim.say(opensText("the artifacts Claude has made for you"))}><D n="artifacts" /><span>Artifacts</span></button>
          <button type="button" className="cld-row" onClick={() => sim.say(opensText("your scheduled tasks"))}><D n="clock" /><span>Scheduled</span></button>
          <button type="button" className="cld-row" onClick={() => sim.say(opensText("Design"))}><D n="palette" /><span>Design</span></button>
          <button type="button" className="cld-row" onClick={() => sim.say(opensText("Plugins"))}><D n="plug" /><span>Plugins</span></button>
        </nav>
        {rail && (
          <div className="cld-recents">
            <button type="button" className="cld-h" aria-expanded={recentsOpen} onClick={() => setRecentsOpen((o) => !o)}>Recents<D n="chevron" className={recentsOpen ? "" : "shut"} /></button>
            {recentsOpen && recents.map((r, i) => (
              <button type="button" key={r} className="cld-row chat" onClick={() => sim.say(recentText(r))}>
                <span>{r}</span>
                {i === 2 && <D n="grid4" className="tail" />}
              </button>
            ))}
          </div>
        )}
        <div className="cld-foot" data-two={tierDetail && work && rail ? "1" : undefined}>
          {x.menu && <CldAccountMenu p={props} sim={sim} lang={prefs.lang} setLang={(v) => setPref("lang", v)} close={() => x.setMenu(false)} openSettings={() => x.setSettings("data")} />}
          <button type="button" className="cld-acct" aria-expanded={x.menu} onClick={() => x.setMenu(!x.menu)}>
            <span className="cld-av">{(first[0] || "Y").toUpperCase()}</span>
            {rail && (tierDetail && work ? (
              <span className="cld-who2"><span className="cld-who"><span className="n">{first}</span><span className="p">&middot; {plan}</span><D n="chevron" /></span><small>{firmName}</small></span>
            ) : (
              <span className="cld-who"><span className="n">{first}</span><span className="p">&middot; {plan}</span><D n="chevron" /></span>
            ))}
          </button>
          {rail && <button type="button" className="cld-ib" aria-label="Get apps and extensions" onClick={() => sim.say(opensText("the desktop and phone apps"))}><D n="devices" /></button>}
        </div>
      </aside>

      <main className="cld-main" data-incognito={x.temporary ? "1" : undefined}>
        {x.temporary && !empty && <span className="cld-inc-tag"><D n="ghost" />Incognito chat</span>}
        {empty ? (
          <button type="button" className="cld-ib ghost" data-on={x.temporary ? "1" : undefined} aria-label="Incognito chat" onClick={() => x.setTemporary(!x.temporary)}><D n="ghost" /></button>
        ) : (
          <header className="cld-top">
            <button type="button" className="cld-title" onClick={() => sim.say("In the real app, this lets you rename, star or delete the chat.")}><span>{(messages[0]?.text ?? "").split(/\s+/).join(" ").slice(0, 48)}</span><D n="chevron" /></button>
            <button type="button" className="cld-share" onClick={() => showShare(sim)}>Share</button>
          </header>
        )}
        {empty ? (
          <div className="cld-hero" data-grow-room>
            <div className="tool-give" data-grow-give="2">{x.temporary ? <CldIncognitoHero /> : <h1><Spark className="cld-spark" /><span suppressHydrationWarning>{timeGreeting()}, {first}</span></h1>}</div>
            {stopEl}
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
                            <button type="button" className="cld-retry" onClick={() => sim.say(RETRY_NOTE)}>Retry<D n="chevron" /></button>
                          </span>
                        </div>
                      )}
                    </div>
                  ),
                )}
              </div>
            </div>
            <div className="cld-dock">
              {composerNote && <ComposerNote text={composerNote} />}
              {stopEl}
              {composer}
              <div className="cld-disc">Claude can make mistakes. Please double-check responses.</div>
            </div>
          </>
        )}
        <CldSettings p={props} open={x.settings} setOpen={x.setSettings} training={x.training} setTraining={x.setTraining} prefs={prefs} setPref={setPref} sim={sim} />
      </main>
      {sim.layer}
    </div>
  );
}
