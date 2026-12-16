"use client";

import { useRef, useState } from "react";
import { Google_Sans_Flex } from "next/font/google";
import type { ToolProps } from "./types";
import { D } from "./drawn";
import { ComposerNote, ComposerStop, Md, copyText, initials, sendKeys, useAutoGrow, useFlash, useFollow, useNarrow, usePopover, useRail } from "./shared";
import { ATTACH_NOTE, RETRY_NOTE, SHARE_NOTE, STOP_NOTE, Sentences, UPGRADE_NOTE, VOICE_NOTE, opensText, recentText, showSearch, usePrefs, useSim, useToolExtras } from "./extras";
import { GEM_PREFS, GemAccountCard, GemSettingsMenu, GemTemporaryHero, gemCite } from "./GeminiExtras";
import "./gemini.css";

/* Google Gemini in the browser, signed in. Measurements, colours, the
 * composer ("+", "Auto", mic), the blue glow, the user bubble and the
 * footer line come from the gemini.google.com capture of 2026-12-03 at
 * 1440x900. The signed-in rail (Search chats, Gems, Recent, Settings and
 * help) and the account avatar come from the November signed-in record
 * in app/ai-cleared/sims/Gemini.tsx. Google's icons load from an icon
 * font on the real page, so these are drawn to match. */

const gsans = Google_Sans_Flex({ subsets: ["latin"], display: "swap", variable: "--gem-flex" });

const RECENTS = ["Reference request", "Tidy up these minutes", "Holiday policy questions", "Q3 board pack summary"];

const MODES = [
  { name: "Auto", sub: "Picks the right model for you" },
  { name: "Fast", sub: "Answers quickly" },
  { name: "Thinking", sub: "Solves complex problems" },
  { name: "Pro", sub: "Thinks longer for advanced maths and code" },
];

function Sparkle({ className }: { className?: string }) {
  /* eslint-disable-next-line @next/next/no-img-element */
  return <img className={className} src="/corporate-v2/brand/gemini.svg" alt="" aria-hidden />;
}

export default function Gemini(props: ToolProps) {
  const { firmName, learnerName, tier = "enterprise", messages, draft, onDraftChange, onSend, canSend, onNewChat, attachment, recents = RECENTS, webSearch, onOpenCitation, onPickSentence, composerNote, composerStop } = props;
  const x = useToolExtras(props);
  const tempShown = props.temporary !== undefined || !!props.onTemporaryChange;
  const sim = useSim();
  const [prefs, setPref] = usePrefs(GEM_PREFS);
  const [mode, setMode] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const narrow = useNarrow(rootRef);
  const [rail, setRail] = useRail(narrow);
  const picker = usePopover();
  const plus = usePopover();
  const ta = useRef<HTMLTextAreaElement>(null);
  const stopEl = <ComposerStop note={composerStop} focus={ta} />;
  const log = useRef<HTMLDivElement>(null);
  const tall = draft.includes("\n") || draft.length > 70 || !!attachment || !!webSearch;
  useAutoGrow(ta, draft, 216, tall, composerStop?.n);
  useFollow(log, messages);
  const [copied, flash] = useFlash();
  const [rated, setRated] = useState<Record<string, "up" | "down">>({});

  const work = tier === "enterprise";
  const free = tier === "consumer-free";
  const empty = messages.length === 0;
  const streaming = messages.some((m) => m.pending);
  const first = learnerName.trim() || learnerName;
  const domain = `${firmName.toLowerCase().replace(/\b(llp|ltd|limited|plc)\b/g, "").replace(/[^a-z]/g, "") || "workspace"}.co.uk`;

  const composer = (
    <div className="gem-comp" data-tall={tall ? "1" : "0"} onClick={() => ta.current?.focus()}>
      {attachment && (
        <div className="gem-att">
          <span className="ic"><D n="file" /></span>
          <span className="t"><b>{attachment.title}</b><small>{attachment.kind}</small></span>
        </div>
      )}
      <span className="gem-tool">
        <span className="gem-pick" ref={plus.ref}>
          <button type="button" className="gem-ib plus" aria-label="Open upload file menu" aria-expanded={plus.open} onClick={(e) => { e.stopPropagation(); plus.toggle(); }}><D n="plus" /></button>
          {plus.open && (
            <div className="gem-menu l" role="menu">
              {[["file", "Upload files"], ["folder", "Add from Drive"], ["photo", "Photos"]].map(([ic, label]) => (
                <div key={label} className="gem-mi" role="menuitem" onClick={(e) => { e.stopPropagation(); plus.setOpen(false); sim.say(ATTACH_NOTE); }}>
                  <span className="gem-mi-ic"><D n={ic} />{label}</span>
                </div>
              ))}
            </div>
          )}
        </span>
        {webSearch && <button type="button" className="gem-chip" onClick={(e) => { e.stopPropagation(); sim.say("Web search is on for this chat."); }}><D n="globe" />Search</button>}
      </span>
      <textarea
        ref={ta}
        rows={1}
        value={draft}
        placeholder={empty && !narrow ? "Type @ for connectors, skills and more" : "Ask Gemini"}
        aria-label="Enter a prompt for Gemini"
        onChange={(e) => onDraftChange(e.target.value)}
        onKeyDown={sendKeys(canSend, onSend)}
      />
      <span className="gem-right">
        <span className="gem-pick" ref={picker.ref}>
          <button type="button" className="gem-mode" aria-expanded={picker.open} onClick={(e) => { e.stopPropagation(); picker.toggle(); }}>{MODES[mode].name}<D n="chevron" /></button>
          {picker.open && (
            <div className="gem-menu" role="menu">
              <div className="gem-mh">Choose your model</div>
              {MODES.map((m, i) => (
                <div key={m.name} className={`gem-mi ${i === mode ? "on" : ""}`} role="menuitem" onClick={(e) => { e.stopPropagation(); setMode(i); picker.setOpen(false); }}>
                  <span className="two"><span>{m.name}</span><small>{m.sub}</small></span>
                  {i === mode && <D n="check" />}
                </div>
              ))}
            </div>
          )}
        </span>
        {streaming ? (
          <button type="button" className="gem-go stop" aria-label="Stop response" onClick={() => sim.say(STOP_NOTE)}><span className="sq" /></button>
        ) : draft.trim() ? (
          <button type="button" className="gem-go" aria-label="Send message" disabled={!canSend} onClick={onSend}><D n="send" /></button>
        ) : (
          <button type="button" className="gem-ib mic" aria-label="Use microphone" onClick={(e) => { e.stopPropagation(); sim.say(VOICE_NOTE); }}><D n="mic" /></button>
        )}
      </span>
    </div>
  );

  return (
    <div className={`gem ${gsans.variable}`} ref={rootRef} data-narrow={narrow ? "true" : undefined} data-rail={rail ? "open" : "closed"}>
      <aside className="gem-rail">
        <div className="gem-rail-head">
          {rail && <span className="gem-brand"><Sparkle className="gem-logo" />Gemini</span>}
          <button type="button" className="gem-ib pane" aria-label={rail ? "Close sidebar" : "Open sidebar"} onClick={() => setRail((r) => !r)}><D n="sidebar" /></button>
        </div>
        <nav className="gem-nav">
          <button type="button" className="gem-row" onClick={onNewChat} disabled={empty} data-off={empty ? "1" : "0"}><D n="editSquare" /><span>New chat</span></button>
          <button type="button" className="gem-row" onClick={() => showSearch(sim, recents)}><D n="search" /><span>Search chats</span></button>
          <button type="button" className="gem-row" onClick={() => sim.say(opensText("Images"))}><D n="image" /><span>Images</span></button>
          <button type="button" className="gem-row" onClick={() => sim.say(opensText("your Library"))}><D n="library" /><span>Library</span></button>
          <button type="button" className="gem-row" onClick={() => sim.say(opensText("your Gems"))}><D n="gem" /><span>Gems</span></button>
        </nav>
        {rail && (
          <div className="gem-recents">
            <div className="gem-h">Chats</div>
            {recents.map((r) => <button type="button" key={r} className="gem-row chat" onClick={() => sim.say(recentText(r))}><span>{r}</span></button>)}
          </div>
        )}
        <div className="gem-foot">
          {x.settings && <GemSettingsMenu p={props} sim={sim} prefs={prefs} setPref={setPref} close={() => x.setSettings(false)} />}
          <button type="button" className="gem-row" aria-expanded={!!x.settings} onClick={() => x.setSettings(x.settings ? false : "data")}><D n="settings" /><span>Settings &amp; help</span></button>
          {rail && (
            <button type="button" className="gem-loc" onClick={() => sim.say("In the real app, this lets you update the location Gemini uses. This practice copy keeps London.")}>
              <span className="dot" />
              <span className="two"><span className="u">London, UK</span><small>From your IP address</small></span>
            </button>
          )}
          <button type="button" className="gem-acct" onClick={() => x.setMenu(!x.menu)}>
            <span className="gem-av sm" data-tier={tier}>{initials(learnerName)}</span>
            {rail && (
              <span className="two">
                <span>{learnerName}</span>
                {work ? <small><D n="briefcase" />Workspace · {domain}</small> : tier === "consumer-paid" ? <small>Google AI Pro</small> : null}
              </span>
            )}
          </button>
        </div>
      </aside>

      <main className="gem-main" data-empty={empty ? "1" : "0"}>
        {empty && <div className="gem-glow" aria-hidden />}
        <header className="gem-top">
          {tempShown && <button type="button" className="gem-ib temp" data-on={x.temporary ? "1" : undefined} aria-label="Temporary chat" onClick={() => x.setTemporary(!x.temporary)}><D n="dotPencil" /></button>}
          {free && <button type="button" className="gem-upg" onClick={() => sim.say(UPGRADE_NOTE)}>Upgrade</button>}
          <button type="button" className="gem-ib apps" aria-label="Google apps" onClick={() => sim.say(opensText("the Google apps"))}><svg viewBox="0 0 24 24" aria-hidden>{[6, 12, 18].flatMap((y) => [6, 12, 18].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="2" fill="currentColor" />))}</svg></button>
          <span className="gem-av" data-tier={tier} role="button" tabIndex={0} aria-expanded={x.menu} onClick={() => x.setMenu(!x.menu)} title={work ? `${learnerName} (${firmName})` : learnerName}>{initials(learnerName)}</span>
          {x.menu && <GemAccountCard p={props} sim={sim} close={() => x.setMenu(false)} />}
        </header>

        {empty ? (
          <div className="gem-hero" data-grow-room>
            <div className="tool-give" data-grow-give="2">
              {x.temporary ? (
                <GemTemporaryHero />
              ) : (
                <>
                  <div className="gem-hi"><Sparkle className="gem-hi-spark" />Hi {first}</div>
                  <h1>Where should we start?</h1>
                </>
              )}
            </div>
            {stopEl}
            {composer}
          </div>
        ) : (
          <>
            <div className="gem-log" ref={log}>
              <div className="gem-col">
                {messages.map((m) =>
                  m.role === "user" ? (
                    <div key={m.id} className="gem-u" data-att={m.attachment ? "1" : undefined}>
                      {m.attachment && (
                        <div className="gem-att gem-u-att">
                          <span className="ic"><D n="file" /></span>
                          <span className="t"><b>{m.attachment.title}</b><small>{m.attachment.kind}</small></span>
                        </div>
                      )}
                      <div className="b">{m.text}</div>
                    </div>
                  ) : (
                    <div key={m.id} className="gem-a" data-pending={m.pending ? "1" : "0"}>
                      {m.pending && !m.text ? (
                        <div className="gem-think" aria-label="Gemini is thinking"><Sparkle className="gem-spin" />{webSearch && <span className="shimmer">Searching the web</span>}</div>
                      ) : m.sentences && !m.pending ? (
                        <div className="gem-md"><Sentences m={m} onPick={onPickSentence} /></div>
                      ) : (
                        <div className="gem-md"><Md text={m.text} cite={m.citations ? gemCite(m, onOpenCitation) : undefined} markers={m.citeMarkers} /></div>
                      )}
                      {!m.pending && m.text && (
                        <div className="gem-acts">
                          <button type="button" className="gem-ib sm" data-on={rated[m.id] === "up" ? "1" : "0"} aria-label="Good response" onClick={() => setRated((r) => ({ ...r, [m.id]: "up" }))}><D n="thumbUp" /></button>
                          <button type="button" className="gem-ib sm" data-on={rated[m.id] === "down" ? "1" : "0"} aria-label="Bad response" onClick={() => setRated((r) => ({ ...r, [m.id]: "down" }))}><D n="thumbDown" /></button>
                          <button type="button" className="gem-ib sm" aria-label="Redo" onClick={() => sim.say(RETRY_NOTE)}><D n="retry" /></button>
                          <button type="button" className="gem-ib sm" aria-label="Share and export" onClick={() => sim.say(SHARE_NOTE)}><D n="share" /></button>
                          <button type="button" className="gem-ib sm" aria-label="Copy" onClick={() => { copyText(m.text); flash(m.id); }}><D n={copied === m.id ? "check" : "copy"} /></button>
                          <button type="button" className="gem-ib sm" aria-label="Show more options" onClick={() => sim.say("In the real app, this has more options for this reply, such as Report a legal issue.")}><D n="moreV" /></button>
                        </div>
                      )}
                    </div>
                  ),
                )}
              </div>
            </div>
            <div className="gem-dock">
              {composerNote && <ComposerNote text={composerNote} />}
              {stopEl}
              {composer}
              <div className="gem-disc">Gemini isn&rsquo;t human. It can make mistakes, including about people, so double-check it. <u>Your privacy &amp; Gemini</u></div>
            </div>
          </>
        )}
      </main>
      {sim.layer}
    </div>
  );
}
