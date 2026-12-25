"use client";

import { useEffect, useRef, useState } from "react";
import "./ask-tutor.css";

/* "Ask the tutor" on a Cyber Pro topic screen (Learn, See and Try). The
 * header button opens a panel where the learner can ask the Cyber Pro AI
 * tutor about the topic they are on. It is the same tutor as the one under
 * "Explain it back" on the Check screen: the same route (/api/pro/tutor),
 * the same daily allowance, the same fallback when the tutor is away. Here
 * it is asked to explain the topic, never to give answers to the checks.
 *
 * The panel is a dialog: focus moves into it, Tab stays inside, Escape or
 * Close shuts it and focus goes back to the button. The conversation stays
 * while the topic is open and is not saved anywhere.
 *
 * Cyber Pro only (18+): askTutorScope.test.ts fails if anything outside
 * app/pro imports this file. Styles: ask-tutor.css, prefix pro-ask. */

type Msg = { role: "user" | "assistant"; content: string };

export const ASK_TUTOR_INTRO = "Ask anything about this topic and the tutor will explain it in plain English. It will help you understand the checks, but it will not tell you their answers.";
export const ASK_TUTOR_UNAVAILABLE = "The tutor is not available just now. Please try again shortly.";

/** What a failed reply shows, by the route's status. */
export function askTutorError(status: number, serverText?: string | null): { text: string; signIn?: boolean } {
  if (status === 401) return { text: "Your session has ended.", signIn: true };
  if (status === 429) return { text: serverText || "You have used today's tutor allowance. It is back tomorrow, and your progress is saved." };
  if (status === 403) return { text: serverText || "The tutor comes with Cyber Pro." };
  return { text: ASK_TUTOR_UNAVAILABLE };
}

export default function AskTutor({ lesson, stage }: {
  lesson: { title: string; teaching: string };
  /** Where in the topic the learner is, such as "Learn, idea 2 of 5: Hashing". */
  stage: string;
}) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<{ text: string; signIn?: boolean } | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const panel = useRef<HTMLDivElement | null>(null);
  const field = useRef<HTMLTextAreaElement | null>(null);
  const scroller = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    field.current?.focus();
    const back = trigger.current;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    /* Escape closes from anywhere while it is open, even if focus has left the panel. */
    const onEsc = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); setOpen(false); } };
    window.addEventListener("keydown", onEsc);
    return () => { window.removeEventListener("keydown", onEsc); document.body.style.overflow = prevOverflow; back?.focus(); };
  }, [open]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || !panel.current) return;
    const items = Array.from(panel.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], textarea:not([disabled])"));
    if (items.length === 0) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  async function send() {
    const clean = input.trim();
    if (!clean || streaming) return;
    setError(null);
    setInput("");
    const next: Msg[] = [...messages, { role: "user" as const, content: clean }].slice(-24);
    setMessages([...next, { role: "assistant", content: "" }]);
    setStreaming(true);
    try {
      const res = await fetch("/api/pro/tutor", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lesson, messages: next, from: "topic", stage }),
      });
      if (!res.ok || !res.body) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setMessages(next);
        setError(askTutorError(res.status, data?.error));
        return;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        setMessages((m) => { const c = [...m]; c[c.length - 1] = { role: "assistant", content: acc }; return c; });
        requestAnimationFrame(() => { if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight; });
      }
      if (!acc.trim()) { setMessages(next); setError({ text: ASK_TUTOR_UNAVAILABLE }); }
    } catch {
      setMessages(next);
      setError({ text: ASK_TUTOR_UNAVAILABLE });
    } finally {
      setStreaming(false);
      field.current?.focus();
    }
  }

  return (
    <>
      <button ref={trigger} type="button" className="pro-head-btn pro-ask-btn" aria-haspopup="dialog" aria-expanded={open} aria-label="Ask the tutor" onClick={() => setOpen(true)}>
        <span className="pro-ask-glyph" aria-hidden="true">ai</span><span className="pro-ask-word" aria-hidden="true">Ask the tutor</span>
      </button>
      {open && (
        <div className="pro-ask" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div ref={panel} className="pro-ask-panel" role="dialog" aria-modal="true" aria-labelledby="pro-ask-h" aria-describedby="pro-ask-intro" onKeyDown={onKeyDown}>
            <div className="pro-ask-head">
              <h2 id="pro-ask-h" className="pro-ask-h"><span className="pro-ask-glyph" aria-hidden="true">ai</span>Ask the tutor</h2>
              <button type="button" className="pro-head-btn" onClick={() => setOpen(false)}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                Close
              </button>
            </div>
            <p className="pro-ask-topic">About: <b>{lesson.title}</b></p>
            <p id="pro-ask-intro" className="pro-ask-intro">{ASK_TUTOR_INTRO}</p>

            <div ref={scroller} className="pro-ask-log" aria-live="polite" aria-busy={streaming}>
              {messages.map((m, i) => (
                <div key={i} className="pro-ask-msg" data-role={m.role}>
                  {m.role === "assistant" && <span className="sr-only">Tutor: </span>}
                  {m.role === "user" && <span className="sr-only">You: </span>}
                  {m.content || <span className="pro-ask-wait">thinking&hellip;</span>}
                </div>
              ))}
            </div>

            {error && (
              <div className="pro-ask-error" role="status">
                {error.text}
                {error.signIn && <>{" "}<a href={`/pro/login?callbackUrl=${encodeURIComponent("/pro/course")}`}>Sign in</a> to use the tutor.</>}
              </div>
            )}

            <form className="pro-ask-form" onSubmit={(e) => { e.preventDefault(); void send(); }}>
              <label htmlFor="pro-ask-q" className="sr-only">Your question about this topic</label>
              <textarea
                id="pro-ask-q"
                ref={field}
                value={input}
                rows={2}
                maxLength={1500}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); } }}
                placeholder="For example: can you explain that another way?"
                readOnly={streaming}
                aria-busy={streaming}
              />
              <button type="submit" className="pro-ask-send" disabled={streaming || !input.trim()}>{streaming ? "Wait" : "Send"}</button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
