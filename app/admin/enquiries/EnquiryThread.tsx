"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export interface ThreadItem {
  id: string;
  direction: "out" | "in" | "note";
  subject: string;
  body: string;
  /** Pre-formatted on the server so both ends agree about the time. */
  when: string;
}

/**
 * The conversation on one enquiry, and the box to answer it.
 *
 * "Send reply" emails the enquirer from AlgorithmX; their answer comes back
 * to the team inbox. "Add their reply" puts that answer here, so the whole
 * conversation reads top to bottom on one screen. Nothing typed into "Add
 * their reply" is ever sent.
 */
export default function EnquiryThread({
  enquiryId,
  name,
  email,
  firstMessage,
  firstWhen,
  defaultSubject,
  items,
}: {
  enquiryId: string;
  name: string;
  email: string;
  /** What they wrote on the form. Empty when they left it blank. */
  firstMessage: string;
  firstWhen: string;
  defaultSubject: string;
  items: ThreadItem[];
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"send" | "log">("send");
  const [subject, setSubject] = useState(defaultSubject);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setErr(null);
    setDone(null);
    try {
      const res = await fetch("/api/admin/enquiries/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: enquiryId, mode, subject, body }),
      });
      const j = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(j.error ?? "Something went wrong.");
      setBody("");
      setDone(mode === "send" ? `Sent to ${email}.` : "Added to the conversation.");
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="ad-card ad-thread">
      <div className="ad-panel-head">
        <div>
          <h2 className="ad-h2">Conversation</h2>
          <p className="ad-note">Replies go out from AlgorithmX. When {name.split(" ")[0] ? `${name.split(" ")[0]} replies` : "they reply"}, it comes to the team inbox; add it here to keep the conversation in one place.</p>
        </div>
      </div>

      <ol className="ad-msgs">
        <li className="ad-msg" data-dir="in">
          <div className="ad-msg-meta"><b>{name}</b> <span>wrote on the form</span> <time>{firstWhen}</time></div>
          <div className="ad-msg-body">{firstMessage || <span className="dim">No message, just their details.</span>}</div>
        </li>
        {items.map((m) => (
          <li key={m.id} className="ad-msg" data-dir={m.direction}>
            <div className="ad-msg-meta">
              <b>{m.direction === "in" ? name : "AlgorithmX"}</b>
              <span>{m.direction === "out" ? "emailed" : m.direction === "note" ? "note" : "replied"}</span>
              <time>{m.when}</time>
            </div>
            {m.subject && <div className="ad-msg-subject">{m.subject}</div>}
            <div className="ad-msg-body">{m.body}</div>
          </li>
        ))}
      </ol>

      <div className="ad-form ad-reply">
        <div className="ad-tabs" role="tablist" aria-label="Reply or add their answer">
          <button type="button" role="tab" className="ad-tab" aria-selected={mode === "send"} onClick={() => { setMode("send"); setErr(null); setDone(null); }}>Send reply</button>
          <button type="button" role="tab" className="ad-tab" aria-selected={mode === "log"} onClick={() => { setMode("log"); setErr(null); setDone(null); }}>Add their reply</button>
        </div>
        {mode === "send" ? (
          <>
            <label>To <input value={`${name} <${email}>`} readOnly /></label>
            <label>Subject <input value={subject} maxLength={200} onChange={(e) => setSubject(e.target.value)} /></label>
            <label>Message <textarea value={body} rows={8} onChange={(e) => setBody(e.target.value)} placeholder={`Hello ${name.split(" ")[0] || ""},`} /></label>
          </>
        ) : (
          <label>
            Their reply <textarea value={body} rows={6} onChange={(e) => setBody(e.target.value)} placeholder="Paste the answer they emailed. Nothing here is sent." />
          </label>
        )}
        <div className="ad-reply-actions">
          <button type="button" className="ad-btn ad-btn-pri" onClick={submit} disabled={busy || !body.trim()}>
            {busy ? (mode === "send" ? "Sending…" : "Saving…") : mode === "send" ? "Send reply" : "Add to conversation"}
          </button>
          {done && <span className="ad-ok" role="status">{done}</span>}
        </div>
        {err && <div className="ad-err">{err}</div>}
      </div>
    </section>
  );
}
