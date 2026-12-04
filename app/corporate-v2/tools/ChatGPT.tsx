"use client";

import { useRef, useState } from "react";
import type { ToolProps } from "./types";
import { GPT } from "./gptIcons";
import { D } from "./drawn";
import { Md, Svg, copyText, initials, sendKeys, useAutoGrow, useFlash, useFollow, useMultiline, usePopover } from "./shared";
import { Sentences, useToolExtras } from "./extras";
import { GptAccountMenu, GptSettings, GptSources, GptTemporaryHero, gptCite } from "./ChatGPTExtras";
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
  const { firmName, learnerName, tier = "enterprise", messages, draft, onDraftChange, onSend, canSend, onNewChat, attachment, recents = RECENTS, tierDetail, webSearch, onOpenCitation, onPickSentence } = props;
  const x = useToolExtras(props);
  const [rail, setRail] = useState(true);
  const picker = usePopover();
  const ta = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  useAutoGrow(ta, draft, 208);
  const multi = useMultiline(ta, draft, 26);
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

  const btn = streaming ? (
    <button type="button" className="gpt-go stop" aria-label="Stop streaming"><span /></button>
  ) : draft.trim() ? (
    <button type="button" className="gpt-go" aria-label="Send prompt" disabled={!canSend} onClick={onSend}><D n="arrowUp" /></button>
  ) : empty ? (
    <button type="button" className="gpt-go voice" aria-label="Start Voice"><D n="wave" /></button>
  ) : (
    <button type="button" className="gpt-go" aria-label="Send prompt" disabled><D n="arrowUp" /></button>
  );

  const composer = (
    <div className="gpt-comp" data-multi={multi || !!attachment || webSearch ? "1" : "0"}>
      {attachment && (
        <div className="gpt-att">
          <span className="ic"><D n="file" /></span>
          <span className="t"><b>{attachment.title}</b><small>{attachment.kind}</small></span>
        </div>
      )}
      {webSearch ? (
        <span className="gpt-tool">
          <button type="button" className="gpt-ib plus" aria-label="Add files and more"><D n="plus" /></button>
          <button type="button" className="gpt-chip"><D n="globe" />Search</button>
        </span>
      ) : (
        <button type="button" className="gpt-ib plus" aria-label="Add files and more"><D n="plus" /></button>
      )}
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
        <button type="button" className="gpt-ib" aria-label="Start dictation"><D n="mic" /></button>
        {btn}
      </span>
    </div>
  );

  return (
    <div className="gpt" data-rail={rail ? "open" : "closed"}>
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
          <button type="button" className="gpt-row" onClick={onNewChat}><Svg html={GPT.newChat} /><span>New chat</span></button>
          <button type="button" className="gpt-row"><D n="search" /><span>Search chats</span></button>
          <button type="button" className="gpt-row"><Svg html={GPT.images} /><span>Images</span></button>
          <button type="button" className="gpt-row"><Svg html={GPT.plugins} /><span>Plugins</span></button>
          <button type="button" className="gpt-row"><Svg html={GPT.deepResearch} /><span>Deep research</span></button>
          <button type="button" className="gpt-row"><D n="folder" /><span>Projects</span></button>
        </nav>
        {rail && (
          <div className="gpt-chats">
            <div className="gpt-h">Chats</div>
            {recents.map((r) => (
              <button type="button" key={r} className="gpt-row chat"><span>{r}</span></button>
            ))}
          </div>
        )}
        <div className="gpt-foot">
          {free && rail && (
            <button type="button" className="gpt-row up">
              <Svg html={GPT.plans} />
              <span className="two"><span>Upgrade plan</span><small>More access to the best models</small></span>
            </button>
          )}
          {x.menu && <GptAccountMenu p={props} close={() => x.setMenu(false)} openSettings={() => x.setSettings("data")} />}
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
                    <div className="gpt-mi on" role="menuitem"><span className="two"><span>ChatGPT</span><small>Great for everyday tasks</small></span><D n="check" /></div>
                    <div className="gpt-mi" role="menuitem"><span className="two"><span>ChatGPT Plus</span><small>Our smartest model and more</small></span><span className="gpt-upg">Upgrade</span></div>
                  </>
                ) : (
                  <>
                    <div className="gpt-mh">ChatGPT 5.5</div>
                    {MODELS.map((m, i) => (
                      <div key={m.name} className={`gpt-mi ${i === 0 ? "on" : ""}`} role="menuitem" onClick={picker.toggle}>
                        <span className="two"><span>{m.name}</span><small>{m.sub}</small></span>
                        {i === 0 && <D n="check" />}
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
          <div className="gpt-top-r">
            {free && <button type="button" className="gpt-upgrade">Upgrade</button>}
            {!empty && <button type="button" className="gpt-share"><D n="share" />Share</button>}
            {!empty && <button type="button" className="gpt-ib" aria-label="Open conversation options"><D n="more" /></button>}
            {empty && <button type="button" className="gpt-ib" data-temp={x.temporary ? "1" : undefined} aria-label={x.temporary ? "Turn off temporary chat" : "Turn on temporary chat"} onClick={() => x.setTemporary(!x.temporary)}><D n="chatDashed" dashed /></button>}
          </div>
        </header>

        {empty ? (
          <div className="gpt-hero">
            {x.temporary ? <GptTemporaryHero /> : <h1>Where should we begin?</h1>}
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
                          <button type="button" className="gpt-ib sm" aria-label="Share"><D n="share" /></button>
                          <button type="button" className="gpt-ib sm" aria-label="Try again"><D n="retry" /></button>
                          <button type="button" className="gpt-ib sm" aria-label="More actions"><D n="more" /></button>
                          {m.citations && <GptSources m={m} onOpen={onOpenCitation} />}
                        </div>
                      )}
                    </div>
                  ),
                )}
              </div>
            </div>
            <div className="gpt-dock">
              {composer}
              <div className="gpt-disc">ChatGPT is AI and can make mistakes. Check important info.</div>
            </div>
          </>
        )}
      </main>
      <GptSettings p={props} open={x.settings} setOpen={x.setSettings} training={x.training} setTraining={x.setTraining} />
    </div>
  );
}
