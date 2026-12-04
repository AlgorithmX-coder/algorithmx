"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { IPhone } from "../phone/Device";
import type { ToolMessage, ToolPhoto } from "../../tools/types";
import { Md, Svg } from "../../tools/shared";
import { GPT } from "../../tools/gptIcons";
import "./chatgpt-ios.css";

/* ChatGPT on the iPhone, signed in to a personal account (T4). Drawn at
 * the iPhone surfaces' base width of 250px and scaled whole by IPhone.
 * Structure from the ChatGPT iOS app as OpenAI shows it in its App Store
 * listing and help centre: the menu and model title at the top with the
 * new chat button; "Ask anything" in a rounded composer with "+", the
 * microphone and the round voice button (the send arrow once there is
 * something to send); "+" opens a sheet led by Camera, Photos and Files;
 * Camera opens the system camera; the photo waits in the composer as a
 * thumbnail and sends above the message. Exact sizes are inferred, not
 * captured. Prefix cgi-. */

export type ChatGPTPhoneProps = {
  learnerName: string;
  tier?: "consumer-free" | "consumer-paid";
  messages: ToolMessage[];
  draft: string;
  onDraftChange: (v: string) => void;
  onSend: () => void;
  /** True when there is text or a photo to send and no reply streaming. */
  canSend: boolean;
  onNewChat?: () => void;
  /** The photo waiting in the composer, if any. */
  attached?: ToolPhoto | null;
  /** Use Photo in the camera: the caller puts it in `attached`. */
  onAttach?: (photo: ToolPhoto) => void;
  onRemoveAttachment?: () => void;
  /** What the camera is pointed at. Default: a printed, signed page. */
  cameraSees?: ToolPhoto;
  /** Status bar clock. */
  time?: string;
  /** Called when the plus sheet opens or closes, and when the camera opens. */
  onScreenChange?: (screen: "chat" | "plus" | "camera" | "review") => void;
  /** The screen to open on (for review pages). Default chat. */
  initialScreen?: "chat" | "plus" | "camera" | "review";
};

const DEFAULT_SUBJECT: ToolPhoto = { alt: "A printed page on a desk" };

export function ChatGPTPhone(p: ChatGPTPhoneProps) {
  const [screen, setScreenRaw] = useState<"chat" | "plus" | "camera" | "review">(p.initialScreen ?? "chat");
  const setScreen = (s: typeof screen) => {
    setScreenRaw(s);
    p.onScreenChange?.(s);
  };
  const dark = screen === "camera" || screen === "review";
  return (
    <IPhone time={p.time ?? "09:41"} tone={dark ? "light" : "dark"} screenBg={dark ? "#000" : "#fff"} label="iPhone, ChatGPT">
      {dark ? (
        <Camera
          sees={p.cameraSees ?? DEFAULT_SUBJECT}
          review={screen === "review"}
          onShutter={() => setScreen("review")}
          onCancel={() => setScreen("chat")}
          onRetake={() => setScreen("camera")}
          onUse={() => {
            p.onAttach?.(p.cameraSees ?? DEFAULT_SUBJECT);
            setScreen("chat");
          }}
        />
      ) : (
        <ChatGPTApp {...p} sheet={screen === "plus"} onSheet={(open) => setScreen(open ? "plus" : "chat")} onCamera={() => setScreen("camera")} />
      )}
    </IPhone>
  );
}

/** The app screen alone, for a phone flow that draws its own IPhone. */
export function ChatGPTApp({
  learnerName,
  tier = "consumer-free",
  messages,
  draft,
  onDraftChange,
  onSend,
  canSend,
  onNewChat,
  attached,
  onRemoveAttachment,
  sheet,
  onSheet,
  onCamera,
}: ChatGPTPhoneProps & { sheet: boolean; onSheet: (open: boolean) => void; onCamera: () => void }) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const empty = messages.length === 0;
  const streaming = messages.some((m) => m.pending);
  const free = tier === "consumer-free";
  const last = messages[messages.length - 1];
  const followKey = `${messages.length}:${last?.text.length ?? 0}`;

  useLayoutEffect(() => {
    const el = ta.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(64, el.scrollHeight)}px`;
  }, [draft]);
  useEffect(() => {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [followKey]);

  const hasSomething = !!draft.trim() || !!attached;
  const go = streaming ? (
    <button type="button" className="cgi-go" aria-label="Stop"><span className="sq" /></button>
  ) : hasSomething ? (
    <button type="button" className="cgi-go" aria-label="Send" disabled={!canSend} onClick={onSend}>
      <svg viewBox="0 0 24 24" aria-hidden><path d="M12 19V5.5M6.5 11L12 5.5 17.5 11" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
  ) : (
    <button type="button" className="cgi-go" aria-label="Start voice mode">
      <svg viewBox="0 0 24 24" aria-hidden><path d="M5 10.5v3M8.5 8v8M12 5.5v13M15.5 8v8M19 10.5v3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
    </button>
  );

  return (
    <div className="cgi">
      <header className="cgi-top">
        <button type="button" className="cgi-ib" aria-label="Open sidebar">
          <svg viewBox="0 0 24 24" aria-hidden><path d="M4 8h16M4 16h10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        </button>
        <button type="button" className="cgi-title">
          {free ? "ChatGPT" : "ChatGPT 5.5"}
          <svg viewBox="0 0 24 24" aria-hidden><path d="M9 7l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <span className="cgi-top-r">
          {free && <button type="button" className="cgi-plus-pill">Get Plus</button>}
          <button type="button" className="cgi-ib" aria-label="New chat" onClick={onNewChat}>
            <Svg html={GPT.newChat} className="cgi-svg" />
          </button>
        </span>
      </header>

      {empty ? (
        <div className="cgi-empty"><h1>What can I help with?</h1></div>
      ) : (
        <div className="cgi-log" ref={log}>
          {messages.map((m) =>
            m.role === "user" ? (
              <div key={m.id} className="cgi-u">
                {m.photo && <Photo photo={m.photo} className="cgi-u-photo" />}
                {m.text && <div className="b">{m.text}</div>}
              </div>
            ) : (
              <div key={m.id} className="cgi-a">
                {m.pending && !m.text ? <span className="cgi-think" aria-label="ChatGPT is thinking" /> : <div className="cgi-md"><Md text={m.text} /></div>}
                {!m.pending && m.text && (
                  <div className="cgi-acts" aria-hidden>
                    {["M8.5 8.5V6a2 2 0 0 1 2-2H18a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-2.5M6 8.5h7.5a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7.5a2 2 0 0 1 2-2z",
                      "M7.5 10.5v9H5a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h2.5zm0 0l3.6-6.3a1.7 1.7 0 0 1 3.1 1.2l-.7 3.6h4.6a2 2 0 0 1 2 2.4l-1.3 6.4a2 2 0 0 1-2 1.7H7.5",
                      "M16.5 13.5v-9H19a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-2.5zm0 0l-3.6 6.3a1.7 1.7 0 0 1-3.1-1.2l.7-3.6H5.9a2 2 0 0 1-2-2.4l1.3-6.4a2 2 0 0 1 2-1.7h9.3",
                      "M4.5 9.5v5h3.2l4.3 3.5v-12L7.7 9.5H4.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11",
                      "M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4"].map((d, i) => (
                      <svg key={i} viewBox="0 0 24 24"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    ))}
                  </div>
                )}
              </div>
            ),
          )}
        </div>
      )}

      <div className="cgi-dock">
        <div className="cgi-comp" data-att={attached ? "1" : "0"} onClick={() => ta.current?.focus()}>
          {attached && (
            <div className="cgi-att">
              <Photo photo={attached} className="cgi-thumb" />
              <button type="button" className="cgi-att-x" aria-label="Remove" onClick={(e) => { e.stopPropagation(); onRemoveAttachment?.(); }}>
                <svg viewBox="0 0 24 24" aria-hidden><path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>
              </button>
            </div>
          )}
          <div className="cgi-row">
            <button type="button" className="cgi-plus" aria-label="Add photos and files" onClick={(e) => { e.stopPropagation(); onSheet(true); }}>
              <svg viewBox="0 0 24 24" aria-hidden><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </button>
            <textarea
              ref={ta}
              rows={1}
              value={draft}
              placeholder="Ask anything"
              aria-label="Message ChatGPT"
              onChange={(e) => onDraftChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (canSend) onSend();
                }
              }}
            />
            {!hasSomething && (
              <button type="button" className="cgi-mic" aria-label="Dictate">
                <svg viewBox="0 0 24 24" aria-hidden><path d="M12 3.5a2.8 2.8 0 0 1 2.8 2.8v5.4a2.8 2.8 0 0 1-5.6 0V6.3A2.8 2.8 0 0 1 12 3.5zM6.5 11.2a5.5 5.5 0 0 0 11 0M12 16.8v3.7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
              </button>
            )}
            {go}
          </div>
        </div>
      </div>

      {sheet && (
        <div className="cgi-dim" onClick={() => onSheet(false)}>
          <div className="cgi-sheet" role="dialog" aria-label="Add" onClick={(e) => e.stopPropagation()}>
            <span className="cgi-grab" />
            <div className="cgi-tiles">
              <button type="button" className="cgi-tile" onClick={() => { onSheet(false); onCamera(); }}>
                <svg viewBox="0 0 24 24" aria-hidden><path d="M4.5 8.5a1.5 1.5 0 0 1 1.5-1.5h2.2l1.5-2h4.6l1.5 2H18a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5v-9zM12 9.8a3.3 3.3 0 1 1 0 6.6 3.3 3.3 0 0 1 0-6.6z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /></svg>
                Camera
              </button>
              <button type="button" className="cgi-tile">
                <svg viewBox="0 0 24 24" aria-hidden><path d="M4.5 6.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-11zM4.5 15.5l4-4 4.5 4.5 2.5-2.5 4 4M15 8.8h.01" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
                Photos
              </button>
              <button type="button" className="cgi-tile">
                <svg viewBox="0 0 24 24" aria-hidden><path d="M19 11.5l-6.8 6.8a4.5 4.5 0 0 1-6.4-6.4l7.2-7.2a3 3 0 0 1 4.2 4.2l-7.1 7.1a1.5 1.5 0 0 1-2.1-2.1l6.4-6.4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
                Files
              </button>
            </div>
            <div className="cgi-list">
              {[
                { t: "Create image", d: "M12 4.5a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15zM9 10h.01M15 10h.01M8.8 14c1.8 1.6 4.6 1.6 6.4 0" },
                { t: "Deep research", d: "M5 14l11-6 2 4-11 6-2-4zM10.5 15.5L8 20.5M12.5 14.5l3 6" },
                { t: "Web search", d: "M12 3.8a8.2 8.2 0 1 1 0 16.4 8.2 8.2 0 0 1 0-16.4zM3.8 12h16.4M12 3.8c2.2 2.3 3.3 5 3.3 8.2s-1.1 5.9-3.3 8.2c-2.2-2.3-3.3-5-3.3-8.2s1.1-5.9 3.3-8.2z" },
                { t: "Study and learn", d: "M2.5 9.5L12 5l9.5 4.5L12 14 2.5 9.5zM6.5 11.6v4.3c1.4 1.3 3.3 2.1 5.5 2.1s4.1-.8 5.5-2.1v-4.3" },
              ].map((r) => (
                <button type="button" key={r.t} className="cgi-li">
                  <svg viewBox="0 0 24 24" aria-hidden><path d={r.d} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  <span><b>{r.t}</b></span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** The system camera: viewfinder, shutter, then Retake / Use Photo. */
function Camera({ sees, review, onShutter, onCancel, onRetake, onUse }: { sees: ToolPhoto; review: boolean; onShutter: () => void; onCancel: () => void; onRetake: () => void; onUse: () => void }) {
  const [flash, setFlash] = useState(false);
  return (
    <div className="cgi-cam">
      <div className="cgi-cam-top">
        {!review && (
          <>
            <svg viewBox="0 0 24 24" aria-hidden><path d="M13 3L6 13h5l-1 8 7-10h-5z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>
            <span className="cgi-cam-chev" aria-hidden>&#8963;</span>
            <span className="cgi-cam-live" aria-hidden>LIVE</span>
          </>
        )}
      </div>
      <div className="cgi-cam-view">
        <Photo photo={sees} className="cgi-cam-photo" />
        {flash && <span className="cgi-cam-flash" />}
      </div>
      {review ? (
        <div className="cgi-cam-bar rev">
          <button type="button" onClick={onRetake}>Retake</button>
          <button type="button" onClick={onUse}>Use Photo</button>
        </div>
      ) : (
        <div className="cgi-cam-foot">
          <div className="cgi-cam-modes" aria-hidden><span>VIDEO</span><b>PHOTO</b><span>PORTRAIT</span></div>
          <div className="cgi-cam-bar">
            <button type="button" className="cgi-cam-cancel" onClick={onCancel}>Cancel</button>
            <button
              type="button"
              className="cgi-shutter"
              aria-label="Take Picture"
              onClick={() => {
                setFlash(true);
                window.setTimeout(() => {
                  setFlash(false);
                  onShutter();
                }, 160);
              }}
            >
              <i />
            </button>
            <span className="cgi-cam-flip" aria-hidden>
              <svg viewBox="0 0 24 24"><path d="M4.5 8.5a1.5 1.5 0 0 1 1.5-1.5h2.2l1.5-2h4.6l1.5 2H18a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5v-9zM9 12.5a3 3 0 0 1 5.4-1.8M15 12.5a3 3 0 0 1-5.4 1.8M14.6 9.4v1.4h-1.4M9.4 15.6v-1.4h1.4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

/** A photo: the caller's image, or a drawn printed page on a desk,
 * signed at the foot, shot slightly off-square as a phone photo is. */
export function Photo({ photo, className }: { photo: ToolPhoto; className?: string }) {
  const u = useId().replace(/[^a-zA-Z0-9]/g, "");
  if (photo.src) {
    /* eslint-disable-next-line @next/next/no-img-element */
    return <img className={className} src={photo.src} alt={photo.alt} />;
  }
  return (
    <svg className={className} viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" role="img" aria-label={photo.alt}>
      <defs>
        <linearGradient id={`${u}d`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8a6a4c" />
          <stop offset="0.55" stopColor="#6f523a" />
          <stop offset="1" stopColor="#5a412d" />
        </linearGradient>
        <linearGradient id={`${u}p`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fbfaf6" />
          <stop offset="1" stopColor="#e9e6dd" />
        </linearGradient>
        <radialGradient id={`${u}v`} cx="0.5" cy="0.45" r="0.75">
          <stop offset="0.6" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.35" />
        </radialGradient>
      </defs>
      <rect width="300" height="400" fill={`url(#${u}d)`} />
      <path d="M0 60 Q150 52 300 70 M0 150 Q160 140 300 160 M0 250 Q140 244 300 262 M0 340 Q150 330 300 350" stroke="#4f3826" strokeOpacity="0.25" strokeWidth="2" fill="none" />
      <g transform="rotate(-4 150 205)">
        <rect x="46" y="42" width="214" height="300" rx="2" fill="#000" opacity="0.28" transform="translate(5 7)" />
        <rect x="46" y="42" width="214" height="300" rx="2" fill={`url(#${u}p)`} />
        <rect x="66" y="64" width="92" height="9" rx="2" fill="#2b2b2b" />
        <rect x="190" y="64" width="50" height="5" rx="1.5" fill="#9a9a9a" />
        <rect x="190" y="73" width="42" height="5" rx="1.5" fill="#9a9a9a" />
        {Array.from({ length: 14 }, (_, i) => (
          <rect key={i} x="66" y={98 + i * 13 + (i > 5 ? 10 : 0)} width={i % 5 === 4 ? 110 : 174 - (i % 3) * 8} height="4.5" rx="1.5" fill="#7c7c7c" />
        ))}
        <path d="M70 312 c10 -14 18 4 26 -6 s10 -10 16 2 s14 -8 22 -2" stroke="#1d3d8f" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <rect x="66" y="322" width="80" height="3" rx="1" fill="#9a9a9a" />
      </g>
      <rect width="300" height="400" fill={`url(#${u}v)`} />
    </svg>
  );
}
