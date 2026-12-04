"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { ToolCitation, ToolMessage, ToolProps, ToolSettingsOpen, ToolTier } from "./types";
import "./extras.css";

/* Behaviour the T1 to T3 additions share: a state that is controlled
 * when the caller passes it and the tool's own otherwise, the signed-in
 * address, clickable sentences, the citation hover card and the source
 * favicons. Looks stay in each vendor's own CSS (prefix + "-x" files). */

/** Controlled when `value` is given, the tool's own state otherwise. */
export function useMaybe<T>(value: T | undefined, onChange: ((v: T) => void) | undefined, initial: T): [T, (v: T) => void] {
  const [own, setOwn] = useState<T>(initial);
  const controlled = value !== undefined;
  const set = useCallback(
    (v: T) => {
      if (!controlled) setOwn(v);
      onChange?.(v);
    },
    [controlled, onChange],
  );
  return [controlled ? (value as T) : own, set];
}

/** The settings, account menu, temporary chat and training state every
 * tool reads, resolved from props or kept by the tool. */
export function useToolExtras(p: ToolProps) {
  const tier: ToolTier = p.tier ?? "enterprise";
  const [settings, setSettings] = useMaybe<ToolSettingsOpen>(p.settingsOpen, p.onSettingsOpenChange, false);
  const [menu, setMenu] = useMaybe<boolean>(p.accountMenuOpen, p.onAccountMenuOpenChange, false);
  const [temporary, setTemporary] = useMaybe<boolean>(p.temporary, p.onTemporaryChange, false);
  const [training, setTraining] = useMaybe<boolean>(p.training, p.onTrainingChange, tier !== "enterprise");
  return { tier, settings, setSettings, menu, setMenu, temporary, setTemporary, training, setTraining };
}

/** The firm's mail domain, as the Gemini tool already derives it. */
export function firmDomain(firmName: string): string {
  return `${firmName.toLowerCase().replace(/\b(llp|ltd|limited|plc)\b/g, "").replace(/[^a-z]/g, "") || "workspace"}.co.uk`;
}

/** The signed-in address: work on the firm's domain, personal on the
 * vendor's usual consumer mail (Microsoft accounts on outlook.com). */
export function signedInEmail(p: { email?: string; learnerName: string; firmName: string; tier?: ToolTier }, personalDomain = "gmail.com"): string {
  if (p.email) return p.email;
  const first = (p.learnerName.trim().split(/\s+/)[0] || "you").toLowerCase().replace(/[^a-z]/g, "");
  return (p.tier ?? "enterprise") === "enterprise" ? `${first}@${firmDomain(p.firmName)}` : `${first}.m84@${personalDomain}`;
}

/** Closes a popover on an outside press or Escape. */
export function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open, close]);
  return ref;
}

/* ---------------- T3: clickable sentences ---------------- */

/** A finished reply drawn as sentences. Hovering one shades it the way a
 * text selection would; clicking calls back with its index. Nothing else
 * is drawn on the reply, before or after the click. */
export function Sentences({ m, onPick }: { m: ToolMessage; onPick?: (messageId: string, index: number) => void }) {
  const list = m.sentences ?? [];
  const one = (s: string, i: number) => (
    <span
      key={i}
      className="tx-sent"
      role="button"
      tabIndex={0}
      onClick={() => onPick?.(m.id, i)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onPick?.(m.id, i);
        }
      }}
    >
      {s}
    </span>
  );
  if (m.sentenceLayout === "lines") return <>{list.map((s, i) => <p key={i}>{one(s, i)}</p>)}</>;
  return (
    <p>
      {list.map((s, i) => (
        <span key={i}>
          {i > 0 && " "}
          {one(s, i)}
        </span>
      ))}
    </p>
  );
}

/* ---------------- T2: citations ---------------- */

export function citeLookup(m: ToolMessage) {
  const by = new Map<number, ToolCitation>();
  (m.citations ?? []).forEach((c) => by.set(c.n, c));
  return (ns: number[]) => ns.map((n) => by.get(n)).filter((c): c is ToolCitation => !!c);
}

/** A tab icon for a source page, as a data URI. GOV.UK sites show their
 * black crown tile; any other site a letter tile in a fixed colour. */
export function faviconFor(site: string): string {
  const s = site.toLowerCase();
  if (s.endsWith("gov.uk")) {
    const svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><rect width='16' height='16' rx='2' fill='#0b0c0c'/><path d='M3.5 11.5h9l.8-5.2-2.6 1.8L8 4.2 5.3 8.1 2.7 6.3z' fill='#fff'/></svg>";
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }
  const palette = ["#1d70b8", "#00703c", "#912b88", "#d4351c", "#005ea5", "#28a197", "#f47738", "#4c2c92"];
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const bg = palette[h % palette.length];
  const letter = (s.replace(/^www\./, "")[0] || "w").toUpperCase();
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><rect width='16' height='16' rx='3' fill='${bg}'/><text x='8' y='12' font-family='Segoe UI,Arial,sans-serif' font-size='10' font-weight='700' fill='#fff' text-anchor='middle'>${letter}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** A citation chip with the vendor's hover card. `label` draws the chip;
 * the card lists every source in the group, each one clickable. */
export function CiteChip({
  prefix,
  cites,
  messageId,
  onOpen,
  label,
  card = true,
}: {
  prefix: string;
  cites: ToolCitation[];
  messageId: string;
  onOpen?: (c: ToolCitation, messageId: string) => void;
  label: ReactNode;
  card?: boolean;
}) {
  const [hover, setHover] = useState(false);
  const t = useRef<number | null>(null);
  const enter = () => {
    if (t.current) window.clearTimeout(t.current);
    setHover(true);
  };
  const leave = () => {
    if (t.current) window.clearTimeout(t.current);
    t.current = window.setTimeout(() => setHover(false), 160);
  };
  useEffect(() => () => { if (t.current) window.clearTimeout(t.current); }, []);
  if (!cites.length) return null;
  return (
    <span className={`${prefix}-cite-wrap`} onMouseEnter={enter} onMouseLeave={leave}>
      <button type="button" className={`${prefix}-cite`} onClick={() => onOpen?.(cites[0], messageId)} aria-label={`Source: ${cites[0].title}`}>
        {label}
      </button>
      {card && hover && (
        <span className={`${prefix}-cite-card`} role="dialog">
          {cites.map((c) => (
            <button type="button" key={c.n} className={`${prefix}-cite-row`} onClick={() => onOpen?.(c, messageId)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className="site"><img src={faviconFor(c.site)} alt="" />{c.site}</span>
              <b>{c.title}</b>
            </button>
          ))}
        </span>
      )}
    </span>
  );
}

/** A plain on/off switch. Each vendor styles `${prefix}-sw`. */
export function Switch({ prefix, on, onChange, label }: { prefix: string; on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={`${prefix}-sw`} data-on={on ? "1" : "0"} onClick={() => onChange(!on)}>
      <i />
    </button>
  );
}
