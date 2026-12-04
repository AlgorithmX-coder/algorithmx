"use client";

import { useEffect, useRef, useState } from "react";
import { Ic } from "@/app/corporate-v2/surfaces/web";

/* A supplier's customer portal with its own AI assistant docked on the
 * right (AI Cleared M3, situation 8). A plain, believable B2B portal: it
 * copies no real product and carries no vendor logo, only the supplier's
 * name in text. Everything shown comes in through props; a message typed
 * into the assistant goes into its log and nothing answers. Styles in
 * cleared-m3.css, prefix cc3-sp-. */

export type SupplierPortalProps = {
  supplier: string;
  assistant: string;
  /* The customer's account: the learner and their firm. */
  user: { name: string; initials: string; company: string };
  /* What the assistant says first. */
  greeting: string;
  placeholder: string;
  footnote: string;
  deliverTo: string;
};

export default function SupplierPortal({ supplier, assistant, user, greeting, placeholder, footnote, deliverTo }: SupplierPortalProps) {
  const [draft, setDraft] = useState("");
  const [sent, setSent] = useState<string[]>([]);
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [sent.length]);
  const send = () => {
    const v = draft.trim();
    if (!v) return;
    setSent((s) => [...s, v]);
    setDraft("");
  };

  return (
    <div className="cc3-sp">
      <header className="cc3-sp-top">
        <span className="cc3-sp-brand">{supplier}</span>
        <nav className="cc3-sp-nav" aria-label="Main">
          {["Dashboard", "Orders", "Quotes", "Invoices", "Support"].map((n) => (
            <button key={n} type="button" className={n === "Quotes" ? "on" : ""}>{n}</button>
          ))}
        </nav>
        <span className="cc3-sp-sp" />
        <span className="cc3-sp-acct">
          <span className="cc3-sp-acct-t">
            <b>{user.name}</b>
            <small>{user.company}</small>
          </span>
          <span className="cc3-sp-me">{user.initials}</span>
        </span>
      </header>
      <div className="cc3-sp-body">
        <main className="cc3-sp-main">
          <div className="cc3-sp-crumbs">
            <span>Quotes</span>
            <Ic n="chevron_right_16_regular" s={12} />
            <b>New quote request</b>
          </div>
          <h1>New quote request</h1>
          <p className="cc3-sp-lead">Tell us what you need and our team will come back with a quote within two working days.</p>
          <form className="cc3-sp-form" onSubmit={(e) => e.preventDefault()}>
            <label>
              <span>Project name</span>
              <input type="text" />
            </label>
            <label>
              <span>What do you need?</span>
              <textarea rows={5} placeholder="Quantities, specifications, timescales" />
            </label>
            <div className="cc3-sp-row">
              <label>
                <span>Deliver to</span>
                <span className="cc3-sp-select">
                  {deliverTo}
                  <Ic n="chevron_down_16_regular" s={14} />
                </span>
              </label>
              <label>
                <span>Needed by</span>
                <span className="cc3-sp-select">
                  dd/mm/yyyy
                  <Ic n="calendar_20_regular" s={16} />
                </span>
              </label>
            </div>
            <div className="cc3-sp-drop">
              <Ic n="document_20_regular" s={18} />
              Drop files here or <u>browse</u>
            </div>
            <div className="cc3-sp-actions">
              <button type="button" className="cc3-sp-btn">Save draft</button>
              <button type="button" className="cc3-sp-btn pri">Submit request</button>
            </div>
          </form>
        </main>
        <aside className="cc3-sp-ai" aria-label={assistant}>
          <div className="cc3-sp-ai-head">
            <span className="cc3-sp-ai-mark" aria-hidden><Ic n="sparkle_20_regular" s={16} /></span>
            <b>{assistant}</b>
            <span className="cc3-sp-beta">Beta</span>
            <span className="cc3-sp-sp" />
            <button type="button" className="cc3-sp-ib" aria-label="More options"><Ic n="more_horizontal_20_regular" s={18} /></button>
            <button type="button" className="cc3-sp-ib" aria-label="Close"><Ic n="dismiss_20_regular" s={16} /></button>
          </div>
          <div className="cc3-sp-ai-log" ref={log}>
            <div className="cc3-sp-msg bot">{greeting}</div>
            {sent.map((m, i) => (
              <div key={i} className="cc3-sp-msg me">{m}</div>
            ))}
          </div>
          <div className="cc3-sp-ai-dock">
            <div className="cc3-sp-comp">
              <textarea
                rows={3}
                value={draft}
                placeholder={placeholder}
                aria-label={`Message ${assistant}`}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
              />
              <div className="cc3-sp-comp-row">
                <button type="button" className="cc3-sp-ib" aria-label="Attach a file"><Ic n="link_20_regular" s={18} /></button>
                <span className="cc3-sp-sp" />
                <button type="button" className="cc3-sp-send" aria-label="Send" disabled={!draft.trim()} onClick={send}>
                  <Ic n="arrow_left_20_regular" s={16} style={{ transform: "rotate(90deg)" }} />
                </button>
              </div>
            </div>
            <p className="cc3-sp-foot">{footnote}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
