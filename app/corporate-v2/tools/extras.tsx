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

/* ---------------- Practice layer: every control does something ----------------
 * Owner 2026-12-10: "Just have everything functional, whatever you're
 * showing, just so they can play around with it." Every control a tool
 * draws answers locally: a switch flips and stays flipped for the visit, a
 * settings section shows its own rows, and a control whose real action is
 * impossible here (export, upload, sign out) opens a small dialog or a
 * short note saying what the real app would do. Nothing leaves the
 * browser: no control makes a network call. */

export type SimAction = { label: string; tone?: "primary" | "danger"; run?: () => void };
export type SimDialog = { title: string; body: ReactNode; actions?: SimAction[] };
export type Sim = {
  /** A short note at the foot of the tool, gone after a few seconds. */
  say: (text: string) => void;
  /** A small dialog over the tool. Any action closes it. */
  show: (d: SimDialog) => void;
  close: () => void;
};

export const NOTE_MS = 3600;

/** The practice layer for one tool: `layer` is drawn last inside the
 * tool's root (which the CSS positions), the rest is handed to controls. */
export function useSim(): Sim & { layer: ReactNode } {
  const [note, setNote] = useState<{ id: number; text: string } | null>(null);
  const [dialog, setDialog] = useState<SimDialog | null>(null);
  const t = useRef<number | null>(null);
  const n = useRef(0);
  const say = useCallback((text: string) => {
    n.current += 1;
    setNote({ id: n.current, text });
    if (t.current) window.clearTimeout(t.current);
    t.current = window.setTimeout(() => setNote(null), NOTE_MS);
  }, []);
  const show = useCallback((d: SimDialog) => setDialog(d), []);
  const close = useCallback(() => setDialog(null), []);
  useEffect(() => () => { if (t.current) window.clearTimeout(t.current); }, []);
  useEffect(() => {
    if (!dialog) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setDialog(null); };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [dialog]);
  const actions = dialog?.actions?.length ? dialog.actions : [{ label: "OK", tone: "primary" as const }];
  const layer = (
    <>
      {dialog && (
        <div className="tx-dim" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
          <div className="tx-dlg" role="dialog" aria-label={dialog.title}>
            <h3>{dialog.title}</h3>
            <div className="tx-dlg-b">{dialog.body}</div>
            <div className="tx-dlg-f">
              {actions.map((a) => (
                <button type="button" key={a.label} className={`tx-btn ${a.tone ?? ""}`} onClick={() => { close(); a.run?.(); }}>{a.label}</button>
              ))}
            </div>
          </div>
        </div>
      )}
      {note && <div key={note.id} className="tx-note" role="status">{note.text}</div>}
    </>
  );
  return { say, show, close, layer };
}

/** The note for a page or panel this practice copy does not draw. */
export function opensText(what: string): string {
  return `In the real app, this opens ${what}.`;
}

/** The note for a recent chat. */
export function recentText(title: string): string {
  return `In the real app, this opens your chat “${title}”.`;
}

export const ATTACH_NOTE = "In the real app, this adds files or photos. Nothing can be uploaded from this practice copy.";
export const VOICE_NOTE = "Voice is not part of this practice copy. Type your prompt instead.";
export const STOP_NOTE = "In the real app, this stops the reply where it is.";
export const RETRY_NOTE = "In the real app, this writes the reply again.";
export const SHARE_NOTE = "In the real app, this shares the reply. Nothing is shared from this practice copy.";
export const UPGRADE_NOTE = "In the real app, this shows the paid plans.";
export const SIGN_OUT_NOTE = "You stay signed in to this practice copy, so the lesson can carry on.";
export const CONNECT_NOTE = "Connecting needs a real account. Nothing connects from this practice copy.";

/** Settings a tool keeps for the visit: a switch stays where the learner
 * left it after the settings close. */
export function usePrefs<T extends Record<string, boolean | string>>(initial: T): [T, <K extends keyof T>(k: K, v: T[K]) => void] {
  const [v, setV] = useState<T>(initial);
  const set = useCallback(<K extends keyof T>(k: K, x: T[K]) => setV((o) => ({ ...o, [k]: x })), []);
  return [v, set];
}

/** A plain dropdown for a settings row. */
export function SimSelect({ value, options, onChange, label }: { value: string; options: string[]; onChange: (v: string) => void; label: string }) {
  return (
    <select className="tx-select" value={value} aria-label={label} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

/** A short list of choices, one picked (a voice, a theme). */
export function SimRadio({ value, options, onChange, label }: { value: string; options: { id: string; sub?: string }[]; onChange: (v: string) => void; label: string }) {
  return (
    <div className="tx-radio" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button type="button" key={o.id} role="radio" aria-checked={o.id === value} className="tx-radio-i" onClick={() => onChange(o.id)}>
          <i />
          <span>{o.id}{o.sub && <small style={{ display: "block", opacity: 0.7, fontSize: 12.5 }}>{o.sub}</small>}</span>
        </button>
      ))}
    </div>
  );
}

/** A usage meter for a plan's limits. */
export function SimMeter({ label, pct, sub }: { label: string; pct: number; sub: string }) {
  return (
    <div className="tx-meter">
      <div className="tx-meter-h"><b>{label}</b><span>{pct}% used</span></div>
      <div className="tx-meter-bar"><i style={{ width: `${pct}%` }} /></div>
      <small>{sub}</small>
    </div>
  );
}

/** The Search chats dialog: filters the tool's recent chats as you type. */
export function SearchChats({ recents, onOpen }: { recents: string[]; onOpen: (title: string) => void }) {
  const [q, setQ] = useState("");
  const hits = recents.filter((r) => r.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="tx-search">
      {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
      <input className="tx-input" autoFocus value={q} placeholder="Search chats" aria-label="Search chats" onChange={(e) => setQ(e.target.value)} />
      <div className="tx-list">
        {hits.length ? hits.map((r) => (
          <button type="button" key={r} className="tx-list-i" onClick={() => onOpen(r)}>{r}</button>
        )) : <p className="tx-empty">No chats match.</p>}
      </div>
    </div>
  );
}

/** Opens the Search chats dialog over a tool. */
export function showSearch(sim: Sim, recents: string[]) {
  sim.show({
    title: "Search chats",
    body: <SearchChats recents={recents} onOpen={(r) => { sim.close(); sim.say(recentText(r)); }} />,
    actions: [{ label: "Close" }],
  });
}

/** The Share dialog, the same for a chat in every tool. */
export function showShare(sim: Sim) {
  sim.show({
    title: "Share chat",
    body: <p>A share link lets anyone who has it read this chat. In this practice copy no link is made and nothing leaves your browser.</p>,
    actions: [{ label: "Cancel" }, { label: "Create link", tone: "primary", run: () => sim.say("No link was made. This is a practice copy.") }],
  });
}
