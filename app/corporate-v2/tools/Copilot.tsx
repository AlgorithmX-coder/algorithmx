"use client";

import { useRef, useState } from "react";
import type { ToolProps } from "./types";
import { D } from "./drawn";
import { Md, copyText, initials, sendKeys, useAutoGrow, useFlash, useFollow, usePopover } from "./shared";
import "./copilot.css";

/* Microsoft Copilot after the 2026 refresh, signed in. Structure, wording
 * and proportions come from the owner's own signed-in screenshot of
 * 2026-12-04 (personal account, dark): rail with the "Copilot" wordmark,
 * waffle and pane toggle; New chat, Search, Library, Notebooks, Learn;
 * Chats; the account row and Upgrade at the foot; "Auto" top-left; the
 * greeting left-aligned over a tall pill composer ("Message Copilot");
 * outlined chips under it. Light colours come from Microsoft's refreshed
 * imagery (cream ground). The work-account differences (no Upgrade, firm
 * name in the account row, the green enterprise data protection shield,
 * work chips) are inferred, not captured. */

const RECENTS = ["Q3 board pack summary", "Onboarding checklist", "Meeting notes tidy-up", "Reference letter wording"];

const MODES = [
  { name: "Auto", sub: "Adapts to your request" },
  { name: "Quick response", sub: "Answers right away" },
  { name: "Think Deeper", sub: "Takes longer on harder questions" },
  { name: "Deep Research", sub: "Builds a full report" },
];

function Waffle() {
  return (
    <svg className="cop-waffle" viewBox="0 0 16 16" aria-hidden>
      {[2.5, 8, 13.5].flatMap((y) => [2.5, 8, 13.5].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.15" fill="currentColor" />))}
    </svg>
  );
}

function NewChatIcon() {
  return (
    <svg className="cop-newic" viewBox="0 0 20 20" aria-hidden>
      <circle cx="10" cy="10" r="9" fill="currentColor" />
      <path d="M10 6v8M6 10h8" stroke="var(--cop-newic-plus)" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export default function Copilot({ firmName, learnerName, tier = "enterprise", messages, draft, onDraftChange, onSend, canSend, onNewChat, attachment, recents = RECENTS, theme = "light" }: ToolProps) {
  const [rail, setRail] = useState(true);
  const picker = usePopover();
  const ta = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  useAutoGrow(ta, draft, 200);
  useFollow(log, messages);
  const [copied, flash] = useFlash();
  const [rated, setRated] = useState<Record<string, "up" | "down">>({});

  const work = tier === "enterprise";
  const free = tier === "consumer-free";
  const empty = messages.length === 0;
  const streaming = messages.some((m) => m.pending);
  const chips = work ? ["Files", "Emails", "People", "Meetings"] : ["Explore", "Shop", "Play"];

  const go = streaming ? (
    <button type="button" className="cop-go" aria-label="Stop responding"><span className="sq" /></button>
  ) : draft.trim() ? (
    <button type="button" className="cop-go" aria-label="Submit message" disabled={!canSend} onClick={onSend}><D n="arrowUp" /></button>
  ) : (
    <button type="button" className="cop-go voice" aria-label="Talk to Copilot"><D n="wave" /></button>
  );

  const composer = (
    <div className="cop-comp" data-att={attachment ? "1" : "0"} onClick={() => ta.current?.focus()}>
      {attachment && (
        <div className="cop-att">
          <span className="ic"><D n="file" /></span>
          <span className="t"><b>{attachment.title}</b><small>{attachment.kind}</small></span>
        </div>
      )}
      <button type="button" className="cop-ib plus" aria-label="Add content"><D n="plus" /></button>
      <textarea
        ref={ta}
        rows={1}
        value={draft}
        placeholder="Message Copilot"
        aria-label="Message Copilot"
        onChange={(e) => onDraftChange(e.target.value)}
        onKeyDown={sendKeys(canSend, onSend)}
      />
      {go}
    </div>
  );

  return (
    <div className="cop" data-theme={theme} data-rail={rail ? "open" : "closed"}>
      <aside className="cop-rail">
        <div className="cop-rail-head">
          {rail && <span className="cop-word">Copilot</span>}
          <span className="cop-head-ic">
            {rail && <button type="button" className="cop-ib" aria-label="Microsoft 365 apps"><Waffle /></button>}
            <button type="button" className="cop-ib" aria-label={rail ? "Close side pane" : "Open side pane"} onClick={() => setRail((r) => !r)}><D n="sidebar" /></button>
          </span>
        </div>
        <nav className="cop-nav">
          <button type="button" className="cop-row on" onClick={onNewChat}><NewChatIcon /><span>New chat</span></button>
          <button type="button" className="cop-row"><D n="search" /><span>Search</span></button>
          <button type="button" className="cop-row"><D n="library" /><span>Library</span></button>
          <button type="button" className="cop-row"><D n="notebook" /><span>Notebooks</span></button>
          <button type="button" className="cop-row"><D n="learn" /><span>Learn</span></button>
        </nav>
        {rail && (
          <div className="cop-chats">
            <div className="cop-h">Chats</div>
            {recents.map((r) => <button type="button" key={r} className="cop-row chat"><span>{r}</span></button>)}
          </div>
        )}
        <div className="cop-foot">
          <div className="cop-acct">
            <span className="cop-av">{initials(learnerName)}</span>
            {rail && (work ? (
              <span className="cop-who"><span className="n">{learnerName}</span><small>{firmName}</small></span>
            ) : (
              <span className="cop-who row"><span className="cop-badge">Personal</span><span className="n">{learnerName}</span></span>
            ))}
            {rail && <button type="button" className="cop-ib cog" aria-label="Settings"><D n="settings" /></button>}
          </div>
          {free && rail && <button type="button" className="cop-upg wide">Upgrade</button>}
        </div>
      </aside>

      <main className="cop-main">
        <header className="cop-top">
          <div className="cop-pick" ref={picker.ref}>
            <button type="button" className="cop-auto" aria-expanded={picker.open} onClick={picker.toggle}>Auto<D n="chevron" /></button>
            {picker.open && (
              <div className="cop-menu" role="menu">
                {MODES.map((m, i) => (
                  <div key={m.name} className={`cop-mi ${i === 0 ? "on" : ""}`} role="menuitem" onClick={picker.toggle}>
                    <span className="two"><span>{m.name}</span><small>{m.sub}</small></span>
                    {i === 0 && <D n="check" />}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="cop-top-r">
            {work && <span className="cop-shield" title="Enterprise data protection applies to this chat"><D n="shield" /></span>}
            <button type="button" className="cop-ib" aria-label="Start a private conversation"><D n="chatDashed" dashed /></button>
            {free && <button type="button" className="cop-upg pill">Upgrade</button>}
            <button type="button" className="cop-ib" aria-label="More options"><D n="more" /></button>
          </div>
        </header>

        {empty ? (
          <div className="cop-hero">
            <div className="cop-stack">
              <h1>Hi, what can I help you with?</h1>
              {composer}
              <div className="cop-chips">
                {chips.map((c) => <button type="button" key={c} className="cop-chip">{c}</button>)}
                <button type="button" className="cop-ib dots" aria-label="More prompts"><D n="more" /></button>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="cop-log" ref={log}>
              <div className="cop-col">
                {messages.map((m) =>
                  m.role === "user" ? (
                    <div key={m.id} className="cop-u"><div className="b">{m.text}</div></div>
                  ) : (
                    <div key={m.id} className="cop-a">
                      {m.pending && !m.text ? (
                        <span className="cop-think" aria-label="Copilot is thinking"><i /><i /><i /></span>
                      ) : (
                        <div className="cop-md"><Md text={m.text} /></div>
                      )}
                      {!m.pending && m.text && (
                        <div className="cop-acts">
                          <button type="button" className="cop-ib sm" aria-label="Copy" onClick={() => { copyText(m.text); flash(m.id); }}><D n={copied === m.id ? "check" : "copy"} /></button>
                          <button type="button" className="cop-ib sm" data-on={rated[m.id] === "up" ? "1" : "0"} aria-label="Like" onClick={() => setRated((r) => ({ ...r, [m.id]: "up" }))}><D n="thumbUp" /></button>
                          <button type="button" className="cop-ib sm" data-on={rated[m.id] === "down" ? "1" : "0"} aria-label="Dislike" onClick={() => setRated((r) => ({ ...r, [m.id]: "down" }))}><D n="thumbDown" /></button>
                          <button type="button" className="cop-ib sm" aria-label="Share"><D n="share" /></button>
                          <button type="button" className="cop-ib sm" aria-label="Regenerate"><D n="retry" /></button>
                          <button type="button" className="cop-ib sm" aria-label="More options"><D n="more" /></button>
                        </div>
                      )}
                    </div>
                  ),
                )}
              </div>
            </div>
            <div className="cop-dock">
              {composer}
              <div className="cop-disc">{work ? "AI-generated content may be incorrect" : "Copilot may make mistakes"}</div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
