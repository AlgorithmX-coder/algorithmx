"use client";

import { useId, useState, type KeyboardEvent, type ReactNode } from "react";

/* A Plausible-style panel: a title, a small tab strip, and one body per tab.
 * Every body is rendered on the server and handed in; switching tabs only
 * shows one and hides the rest, so there is no refetch and no change to the
 * address. The strip sits in the panel head, or under `top` when there is
 * one (the Locations map). */
export function TabbedPanel({
  title,
  tabs,
  panels,
  top,
}: {
  title: string;
  tabs: { key: string; label: string }[];
  panels: Record<string, ReactNode>;
  top?: ReactNode;
}) {
  const [selected, setSelected] = useState(tabs[0]?.key ?? "");
  const base = useId();
  const tabId = (key: string) => `${base}-tab-${key}`;
  const panelId = (key: string) => `${base}-panel-${key}`;

  function onKey(e: KeyboardEvent<HTMLButtonElement>) {
    const i = tabs.findIndex((t) => t.key === selected);
    let next = i;
    if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else return;
    e.preventDefault();
    setSelected(tabs[next].key);
    document.getElementById(tabId(tabs[next].key))?.focus();
  }

  const strip = (
    <div className="ad-tabs ad-an-tabs" role="tablist" aria-label={title}>
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          role="tab"
          id={tabId(t.key)}
          className="ad-tab"
          aria-selected={selected === t.key}
          aria-controls={panelId(t.key)}
          tabIndex={selected === t.key ? 0 : -1}
          onClick={() => setSelected(t.key)}
          onKeyDown={onKey}
        >
          {t.label}
        </button>
      ))}
    </div>
  );

  return (
    <section className="ad-card ad-an-panel">
      <div className="ad-panel-head ad-an-tabhead">
        <h2 className="ad-h2">{title}</h2>
        {!top && strip}
      </div>
      {top}
      {top && <div className="ad-an-tabrow">{strip}</div>}
      {tabs.map((t) => (
        <div key={t.key} role="tabpanel" id={panelId(t.key)} aria-labelledby={tabId(t.key)} className="ad-an-tabpanel" hidden={selected !== t.key}>
          {panels[t.key]}
        </div>
      ))}
    </section>
  );
}

/* The "Versions" switch inside the Browsers and Operating systems tabs:
 * the same list, by name or by name and version. */
export function VersionSwap({ main, versions }: { main: ReactNode; versions: ReactNode }) {
  const [on, setOn] = useState(false);
  return (
    <>
      <div className="ad-an-tools">
        <button type="button" className="ad-an-toggle" aria-pressed={on} onClick={() => setOn((v) => !v)}>
          Versions
        </button>
      </div>
      {on ? versions : main}
    </>
  );
}
