"use client";

import { useRef, useState } from "react";
import type { ToolProps } from "./types";
import { GPT } from "./gptIcons";
import { D } from "./drawn";
import { ComposerNote, ComposerStop, Md, Svg, copyText, initials, sendKeys, useAutoGrow, useFlash, useFollow, useMultiline, useNarrow, usePopover, useRail } from "./shared";
import { ATTACH_NOTE, RETRY_NOTE, SHARE_NOTE, STOP_NOTE, Sentences, UPGRADE_NOTE, VOICE_NOTE, opensText, recentText, showSearch, showShare, usePrefs, useSim, useToolExtras } from "./extras";
import { GPT_PREFS, GptAccountMenu, GptSettings, GptSources, GptTemporaryHero, gptCite, type GptTab } from "./ChatGPTExtras";
import "./chatgpt.css";

/* ChatGPT in the browser, signed in. Measurements, colours and the rail
 * icons come from the chatgpt.com capture of 2026-12-03 (rail 260px,
 * 36px rows, 768px column, 52px pill composer, blue voice and send
 * buttons, blue-tinted user bubble). The signed-in structure (model
 * picker, Search chats, Projects, GPTs, Chats list, account row) comes
 * from the November signed-in record in app/ai-cleared/sims/ChatGPT.tsx. */

const RECENTS = ["Reference letter wording", "Meeting notes tidy-up", "Q3 board pack summary", "Onboarding checklist"];

const MODELS = [
  { name: "Auto", sub: "Decides how long to think" },
  { name: "Instant", sub: "Answers right away" },
  { name: "Thinking", sub: "Thinks longer for better answers" },
  { name: "Pro", sub: "Research-grade intelligence" },
];

export default function ChatGPT(props: ToolProps) {
  const { firmName, learnerName, tier = "enterprise", messages, draft, onDraftChange, onSend, canSend, onNewChat, attachment, recents = RECENTS, tierDetail, webSearch, onOpenCitation, onPickSentence, composerNote, composerStop } = props;
  const x = useToolExtras(props);
  const sim = useSim();
  const [prefs, setPref] = usePrefs(GPT_PREFS);
  const [setTab, setSetTab] = useState<GptTab>("data");
  const [mode, setMode] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const narrow = useNarrow(rootRef);
  const [rail, setRail] = useRail(narrow);
  const picker = usePopover();
  const plus = usePopover();
  const ta = useRef<HTMLTextAreaElement>(null);
  const stopEl = <ComposerStop note={composerStop} focus={ta} />;
  const log = useRef<HTMLDivElement>(null);
  const multi = useMultiline(ta, draft, 26);
  const tall = multi || !!attachment || !!webSearch;
  useAutoGrow(ta, draft, 208, tall, composerStop?.n);
  useFollow(log, messages);
  const [copied, flash] = useFlash();
  const [rated, setRated] = useState<Record<string, "up" | "down">>({});

  const work = tier === "enterprise";
  const free = tier === "consumer-free";
  const model = free ? "ChatGPT" : "ChatGPT 5.5";
  const plan = tierDetail
    ? work ? `${firmName} · Business workspace` : tier === "consumer-paid" ? "Personal · Plus" : "Personal · Free"
    : work ? `${firmName} · Business` : tier === "consumer-paid" ? "Plus" : "Free";
  const empty = messages.length === 0;
  const streaming = messages.some((m) => m.pending);
  const newChat = () => {
    if (onNewChat) onNewChat();
    else sim.say(empty ? "You are already in a new chat." : "In the real app, this starts a new chat.");
  };
  const openSettings = (tab: GptTab = "data") => { setSetTab(tab); x.setSettings("data"); };

  const btn = streaming ? (
    <button type="button" className="gpt-go stop" aria-label="Stop streaming" onClick={() => sim.say(STOP_NOTE)}><span /></button>
  ) : draft.trim() ? (
    <button type="button" className="gpt-go" aria-label="Send prompt" disabled={!canSend} onClick={onSend}><D n="arrowUp" /></button>
  ) : empty ? (
    <button type="button" className="gpt-go voice" aria-label="Start Voice" onClick={() => sim.say(VOICE_NOTE)}><D n="wave" /></button>
  ) : (
    <button type="button" className="gpt-go" aria-label="Send prompt" disabled><D n="arrowUp" /></button>
  );

  const composer = (
    <div className="gpt-comp" data-multi={tall ? "1" : "0"}>
      {attachment && (
        <div className="gpt-att">
          <span className="ic"><D n="file" /></span>
          <span className="t"><b>{attachment.title}</b><small>{attachment.kind}</small></span>
        </div>
      )}
      <span className="gpt-tool">
        <span className="gpt-pick" ref={plus.ref}>
          <button type="button" className="gpt-ib plus" aria-label="Add files and more" aria-expanded={plus.open} onClick={plus.toggle}><D n="plus" /></button>
          {plus.open && (
            <div className="gpt-menu up" role="menu">
              {[["paperclip", "Add photos & files"], ["image", "Create image"], ["telescope", "Deep research"], ["globe", "Web search"]].map(([ic, label]) => (
                <div key={label} className="gpt-mi" role="menuitem" onClick={() => { plus.setOpen(false); sim.say(label === "Add photos & files" ? ATTACH_NOTE : label === "Web search" ? (webSearch ? "Web search is already on for this chat." : "In the real app, this searches the web for the next reply. This practice copy answers from its script.") : opensText(label)); }}>
                  <span className="gpt-mi-ic"><D n={ic} />{label}</span>
                </div>
              ))}
            </div>
          )}
        </span>
        {webSearch && <button type="button" className="gpt-chip" onClick={() => sim.say("Web search is on for this chat.")}><D n="globe" />Search</button>}
      </span>
      <textarea
        ref={ta}
        rows={1}
        value={draft}
        placeholder="Ask ChatGPT"
        aria-label="Chat with ChatGPT"
        onChange={(e) => onDraftChange(e.target.value)}
        onKeyDown={sendKeys(canSend, onSend)}
      />
      <span className="gpt-right">
        <button type="button" className="gpt-ib" aria-label="Start dictation" onClick={() => sim.say(VOICE_NOTE)}><D n="mic" /></button>
        {btn}
      </span>
    </div>
  );

  return (
    <div className="gpt" ref={rootRef} data-narrow={narrow ? "true" : undefined} data-rail={rail ? "open" : "closed"}>
      <aside className="gpt-rail">
        <div className="gpt-rail-head">
          {rail ? (
            <>
              <Svg html={GPT.logo} className="gpt-word" />
              <button type="button" className="gpt-ib" aria-label="Close sidebar" onClick={() => setRail(false)}><Svg html={GPT.sidebar} /></button>
            </>
          ) : (
            <button type="button" className="gpt-ib" aria-label="Open sidebar" onClick={() => setRail(true)}><Svg html={GPT.sidebar} /></button>
          )}
        </div>
        <nav className="gpt-nav">
          <button type="button" className="gpt-row" onClick={newChat}><Svg html={GPT.newChat} /><span>New chat</span></button>
          <button type="button" className="gpt-row" onClick={() => showSearch(sim, recents)}><D n="search" /><span>Search chats</span></button>
          <button type="button" className="gpt-row" onClick={() => sim.say(opensText("Images"))}><Svg html={GPT.images} /><span>Images</span></button>
          <button type="button" className="gpt-row" onClick={() => sim.say(opensText("Plugins"))}><Svg html={GPT.plugins} /><span>Plugins</span></button>
          <button type="button" className="gpt-row" onClick={() => sim.say(opensText("Deep research"))}><Svg html={GPT.deepResearch} /><span>Deep research</span></button>
          <button type="button" className="gpt-row" onClick={() => sim.say(opensText("your projects"))}><D n="folder" /><span>Projects</span></button>
        </nav>
        {rail && (
          <div className="gpt-chats">
            <div className="gpt-h">Chats</div>
            {recents.map((r) => (
              <button type="button" key={r} className="gpt-row chat" onClick={() => sim.say(recentText(r))}><span>{r}</span></button>
            ))}
          </div>
        )}
        <div className="gpt-foot">
          {free && rail && (
            <button type="button" className="gpt-row up" onClick={() => sim.say(UPGRADE_NOTE)}>
              <Svg html={GPT.plans} />
              <span className="two"><span>Upgrade plan</span><small>More access to the best models</small></span>
            </button>
          )}
          {x.menu && <GptAccountMenu p={props} sim={sim} close={() => x.setMenu(false)} openSettings={openSettings} />}
          <button type="button" className="gpt-row acct" aria-expanded={x.menu} onClick={() => x.setMenu(!x.menu)}>
            <span className="gpt-av" data-tier={tier}>{initials(learnerName)}</span>
            {rail && <span className="two"><span>{learnerName}</span><small data-wrap={tierDetail && work ? "1" : undefined}>{plan}</small></span>}
          </button>
        </div>
      </aside>

      <main className="gpt-main">
        <header className="gpt-top">
          <div className="gpt-pick" ref={picker.ref}>
            <button type="button" className="gpt-model" aria-expanded={picker.open} onClick={picker.toggle}>
              {model}<D n="chevron" />
            </button>
            {picker.open && (
              <div className="gpt-menu" role="menu">
                {free ? (
                  <>
                    <div className="gpt-mi on" role="menuitem" onClick={picker.toggle}><span className="two"><span>ChatGPT</span><small>Great for everyday tasks</small></span><D n="check" /></div>
                    <div className="gpt-mi" role="menuitem" onClick={() => { picker.setOpen(false); sim.say(UPGRADE_NOTE); }}><span className="two"><span>ChatGPT Plus</span><small>Our smartest model and more</small></span><span className="gpt-upg">Upgrade</span></div>
                  </>
                ) : (
                  <>
                    <div className="gpt-mh">ChatGPT 5.5</div>
                    {MODELS.map((m, i) => (
                      <div key={m.name} className={`gpt-mi ${i === mode ? "on" : ""}`} role="menuitem" onClick={() => { setMode(i); picker.setOpen(false); }}>
                        <span className="two"><span>{m.name}</span><small>{m.sub}</small></span>
                        {i === mode && <D n="check" />}
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
          <div className="gpt-top-r">
            {free && <button type="button" className="gpt-upgrade" onClick={() => sim.say(UPGRADE_NOTE)}>Upgrade</button>}
            {!empty && <button type="button" className="gpt-share" onClick={() => showShare(sim)}><D n="share" />Share</button>}
            {!empty && <button type="button" className="gpt-ib" aria-label="Open conversation options" onClick={() => sim.say("In the real app, this lets you rename, archive or delete the chat.")}><D n="more" /></button>}
            {empty && <button type="button" className="gpt-ib" data-temp={x.temporary ? "1" : undefined} aria-label={x.temporary ? "Turn off temporary chat" : "Turn on temporary chat"} onClick={() => x.setTemporary(!x.temporary)}><D n="hatGlasses" /></button>}
          </div>
        </header>

        {empty ? (
          <div className="gpt-hero" data-grow-room>
            <div className="tool-give" data-grow-give="2">{x.temporary ? <GptTemporaryHero /> : <h1>Where should we begin?</h1>}</div>
            {stopEl}
            {composer}
          </div>
        ) : (
          <>
            <div className="gpt-log" ref={log}>
              <div className="gpt-col">
                {messages.map((m) =>
                  m.role === "user" ? (
                    <div key={m.id} className="gpt-u" data-att={m.attachment ? "1" : undefined}>
                      {m.attachment && (
                        <div className="gpt-att gpt-u-att">
                          <span className="ic"><D n="file" /></span>
                          <span className="t"><b>{m.attachment.title}</b><small>{m.attachment.kind}</small></span>
                        </div>
                      )}
                      <div className="b">{m.text}</div>
                    </div>
                  ) : (
                    <div key={m.id} className="gpt-a">
                      {m.pending && !m.text ? (
                        webSearch ? <span className="gpt-searching">Searching the web</span> : <span className="gpt-think" aria-label="ChatGPT is thinking" />
                      ) : m.sentences && !m.pending ? (
                        <div className="gpt-md"><Sentences m={m} onPick={onPickSentence} /></div>
                      ) : (
                        <div className="gpt-md"><Md text={m.text} cite={m.citations ? gptCite(m, onOpenCitation) : undefined} markers={m.citeMarkers} />{m.pending && <span className="gpt-caret" />}</div>
                      )}
                      {!m.pending && m.text && (
                        <div className="gpt-acts">
                          <button type="button" className="gpt-ib sm" aria-label="Copy response" onClick={() => { copyText(m.text); flash(m.id); }}><D n={copied === m.id ? "check" : "copy"} /></button>
                          {rated[m.id] !== "down" && <button type="button" className="gpt-ib sm" data-on={rated[m.id] === "up" ? "1" : "0"} aria-label="Good response" onClick={() => setRated((r) => ({ ...r, [m.id]: "up" }))}><D n="thumbUp" /></button>}
                          {rated[m.id] !== "up" && <button type="button" className="gpt-ib sm" data-on={rated[m.id] === "down" ? "1" : "0"} aria-label="Bad response" onClick={() => setRated((r) => ({ ...r, [m.id]: "down" }))}><D n="thumbDown" /></button>}
                          <button type="button" className="gpt-ib sm" aria-label="Share" onClick={() => sim.say(SHARE_NOTE)}><D n="share" /></button>
                          <button type="button" className="gpt-ib sm" aria-label="Try again" onClick={() => sim.say(RETRY_NOTE)}><D n="retry" /></button>
                          <button type="button" className="gpt-ib sm" aria-label="More actions" onClick={() => sim.say("In the real app, this has more options for this reply, such as Read aloud.")}><D n="more" /></button>
                          {m.citations && <GptSources m={m} onOpen={onOpenCitation} />}
                        </div>
                      )}
                    </div>
                  ),
                )}
              </div>
            </div>
            <div className="gpt-dock">
              {composerNote && <ComposerNote text={composerNote} />}
              {stopEl}
              {composer}
              <div className="gpt-disc">ChatGPT is AI and can make mistakes. Check important info.</div>
            </div>
          </>
        )}
      </main>
      <GptSettings p={props} open={x.settings} setOpen={x.setSettings} training={x.training} setTraining={x.setTraining} prefs={prefs} setPref={setPref} sim={sim} startTab={setTab} />
      {sim.layer}
    </div>
  );
}
