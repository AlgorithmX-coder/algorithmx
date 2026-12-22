"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Ic } from "./Icon";
import "./share.css";

/* The SharePoint / OneDrive "Share" dialog, as Microsoft's own support
 * articles show it in 2026 (share-dialog-access-overview.png,
 * file-link-settings-scope-picker.png, add-people-permissions-menu.png):
 * Add people, the list of who has access with External badges, File link
 * settings with its audience picker, Other sharing links, Copy link and
 * Close. Plus the Link settings panel (audience, permission, expiry date,
 * password), reached from the dialog's settings button. The expiry date is
 * picked on a calendar, as SharePoint's date picker does. Everything shown
 * comes from props; the learner's changes come back through onChange. */

export type ShareRole = "edit" | "review" | "view" | "no-download";
export type ShareAudience = "anyone" | "organisation" | "only-added";

export type SharePerson = {
  name: string;
  email?: string;
  role: ShareRole | "owner";
  external?: boolean;
  /** Avatar colour; initials are taken from the name. */
  color?: string;
};

export type ShareLink = {
  audience: ShareAudience;
  /** For anyone and organisation links. */
  role: ShareRole;
  /** Display text of the expiry date ("Friday, 11 December 2026"), or null for none. */
  expires: string | null;
  password?: boolean;
};

export type ShareState = { people: SharePerson[]; link: ShareLink };

export type ShareDialogProps = {
  itemName: string;
  itemKind: "file" | "folder";
  /** The organisation name the audience picker shows, e.g. "People in Marlow Fenwick LLP". */
  orgName: string;
  initial: ShareState;
  /** People the Add people box suggests as you type. */
  directory?: { name: string; email: string; external?: boolean }[];
  /** Sensitivity label shown in the header, if the tenant uses them. */
  label?: string;
  /** Word, Excel and PowerPoint files offer Can review. */
  reviewable?: boolean;
  /** Open on a view or a menu (for reviews and lesson set-up). */
  initialView?: "share" | "add" | "link-settings";
  initialMenu?: "audience" | "link-role" | null;
  /** People already typed into Add people when the dialog opens on "add". */
  initialAdding?: { name: string; email: string; external?: boolean }[];
  /** Open Link settings with the expiry calendar showing. */
  initialCalendar?: boolean;
  onChange?: (s: ShareState) => void;
  onCopyLink?: (s: ShareState) => void;
  onShare?: (s: ShareState, message: string) => void;
  onClose?: () => void;
  /** The page behind the dialog. */
  children?: ReactNode;
};

const ROLE_INFO: Record<ShareRole, { label: string; desc: string; icon: string }> = {
  edit: { label: "Can edit", desc: "Can make any changes", icon: "edit_20_regular" },
  review: { label: "Can review", desc: "Can suggest changes", icon: "comment_20_regular" },
  view: { label: "Can view", desc: "Can’t make changes", icon: "eye_20_regular" },
  "no-download": { label: "Can’t download", desc: "Can view but not download", icon: "arrow_download_off_20_regular" },
};

const AUD_ICON: Record<ShareAudience, { icon: string; cls: string }> = {
  anyone: { icon: "globe_20_regular", cls: "any" },
  organisation: { icon: "building_20_regular", cls: "org" },
  "only-added": { icon: "people_lock_20_regular", cls: "only" },
};

const AV_COLOURS = ["#c239b3", "#0f6cbd", "#038387", "#8764b8", "#ca5010", "#498205", "#c50f1f", "#00727c"];

function initials(name: string) {
  const w = name.replace(/<.*>/, "").trim().split(/\s+/).filter(Boolean);
  if (w.length === 0) return "?";
  return (w[0][0] + (w.length > 1 ? w[w.length - 1][0] : "")).toUpperCase();
}

function Avatar({ p, i }: { p: { name: string; color?: string; external?: boolean }; i: number }) {
  if (p.external && !p.color) return <span className="shr-av ext"><Ic n="person_20_regular" s={14} /></span>;
  return <span className="shr-av" style={{ background: p.color ?? AV_COLOURS[i % AV_COLOURS.length] }}>{initials(p.name)}</span>;
}

/** "Friday, 11 December 2026", as SharePoint prints a date in English (United Kingdom). */
export function expiryText(d: Date): string {
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).replace(/^(\w+) /, "$1, ");
}

/** An expiry's display text back to its date, or null. */
export function expiryDate(text: string | null): Date | null {
  if (!text) return null;
  const d = new Date(text.replace(/^\w+,\s*/, ""));
  return Number.isNaN(d.getTime()) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** The days a month view shows, Monday first, as whole weeks: null for the
 * blanks before the 1st and after the last day. */
export function monthGrid(year: number, month: number): (Date | null)[] {
  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = Array.from({ length: lead }, () => null);
  for (let d = 1; d <= days; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7) cells.push(null);
  return cells;
}

const sameDay = (a: Date | null, b: Date | null) => !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/* SharePoint's expiry date picker: the month, Monday first, past days off. */
function ExpiryCalendar({ value, onPick, onClear, onClose }: { value: string | null; onPick: (d: Date) => void; onClear: () => void; onClose: () => void }) {
  const [today] = useState(() => {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  });
  const chosen = expiryDate(value);
  const [at, setAt] = useState(() => {
    const d = chosen ?? today;
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    /* Scroll it into view only inside a dialog that scrolls, never the page behind. */
    const dlg = box.current?.closest(".shr-dlg");
    if (dlg && getComputedStyle(dlg).overflowY !== "visible") box.current?.scrollIntoView({ block: "nearest" });
    box.current?.querySelector<HTMLButtonElement>("button[aria-pressed='true'], button.today")?.focus({ preventScroll: true });
  }, []);
  const title = new Date(at.y, at.m, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const step = (k: number) => setAt(({ y, m }) => ({ y: m + k < 0 ? y - 1 : m + k > 11 ? y + 1 : y, m: (m + k + 12) % 12 }));
  const atStart = at.y === today.getFullYear() && at.m === today.getMonth();
  return (
    <div ref={box} className="shr-cal" role="dialog" aria-label="Choose an expiration date" onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}>
      <div className="shr-cal-head">
        <span className="shr-cal-title" aria-live="polite">{title}</span>
        <button type="button" className="shr-ib sm" aria-label="Previous month" disabled={atStart} onClick={() => step(-1)}><Ic n="chevron_left_16_regular" s={14} /></button>
        <button type="button" className="shr-ib sm" aria-label="Next month" onClick={() => step(1)}><Ic n="chevron_right_16_regular" s={14} /></button>
      </div>
      <div className="shr-cal-grid" role="grid">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => <span key={d} className="shr-cal-wd" aria-hidden>{d}</span>)}
        {monthGrid(at.y, at.m).map((d, k) =>
          d ? (
            <button
              key={k}
              type="button"
              className={`shr-cal-d${sameDay(d, today) ? " today" : ""}`}
              aria-pressed={sameDay(d, chosen)}
              aria-label={expiryText(d)}
              disabled={d.getTime() < today.getTime()}
              onClick={() => onPick(d)}
            >
              {d.getDate()}
            </button>
          ) : (
            <span key={k} />
          ),
        )}
      </div>
      <div className="shr-cal-foot">
        <button type="button" className="shr-cal-link" onClick={() => setAt({ y: today.getFullYear(), m: today.getMonth() })}>Go to today</button>
        <button type="button" className="shr-cal-link" onClick={onClear}>No expiration</button>
      </div>
    </div>
  );
}

function Info() {
  return <span className="shr-info" aria-hidden><Ic n="info_16_regular" s={14} /></span>;
}

export default function ShareDialog({
  itemName,
  itemKind,
  orgName,
  initial,
  directory = [],
  label,
  reviewable = false,
  initialView = "share",
  initialMenu = null,
  initialAdding = [],
  initialCalendar = false,
  onChange,
  onCopyLink,
  onShare,
  onClose,
  children,
}: ShareDialogProps) {
  const [state, setState] = useState<ShareState>(initial);
  const [view, setView] = useState(initialView);
  const [menu, setMenu] = useState<null | "audience" | "link-role" | "add-role" | `person-${number}`>(initialMenu);
  const [otherOpen, setOtherOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState<{ name: string; email: string; external?: boolean }[]>(initialAdding);
  const [addRole, setAddRole] = useState<ShareRole>("edit");
  const [message, setMessage] = useState("");
  const [notify, setNotify] = useState(true);
  const [draft, setDraft] = useState<ShareLink>(initial.link);
  const [copied, setCopied] = useState(false);
  const [calOpen, setCalOpen] = useState(initialCalendar);
  const addInput = useRef<HTMLInputElement>(null);

  const roles: ShareRole[] = reviewable ? ["edit", "review", "view", "no-download"] : ["edit", "view", "no-download"];
  const update = (s: ShareState) => { setState(s); onChange?.(s); };

  useEffect(() => { if (view === "add") addInput.current?.focus({ preventScroll: true }); }, [view]);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return directory.filter((d) => (d.name + " " + d.email).toLowerCase().includes(q) && !adding.some((a) => a.email === d.email)).slice(0, 5);
  }, [query, directory, adding]);

  const pick = (d: { name: string; email: string; external?: boolean }) => {
    setAdding((a) => [...a, d]);
    setQuery("");
    setView("add");
  };

  const audText = (a: ShareAudience) =>
    a === "anyone" ? "Anyone with the link" : a === "organisation" ? `People in ${orgName} with the link` : `Only people added to the ${itemKind} have access`;

  const roleMenu = (current: ShareRole, onPick: (r: ShareRole) => void, cls = "") => (
    <div className={`shr-menu shr-rolemenu ${cls}`} role="menu">
      {roles.map((r) => (
        <button key={r} type="button" role="menuitemradio" aria-checked={r === current} className="shr-mi tall" onClick={() => { onPick(r); setMenu(null); }}>
          <span className="shr-tick">{r === current && <Ic n="checkmark_20_regular" s={16} />}</span>
          <span className="shr-mi-ic"><Ic n={ROLE_INFO[r].icon} s={20} /></span>
          <span className="shr-mi-txt"><b>{ROLE_INFO[r].label}</b><small>{ROLE_INFO[r].desc}</small></span>
        </button>
      ))}
    </div>
  );

  const audienceMenu = (current: ShareAudience, onPick: (a: ShareAudience) => void, cls = "") => (
    <div className={`shr-menu shr-audmenu ${cls}`} role="menu">
      {(["anyone", "organisation", "only-added"] as ShareAudience[]).map((a) => (
        <button key={a} type="button" role="menuitemradio" aria-checked={a === current} className="shr-mi" onClick={() => { onPick(a); setMenu(null); }}>
          <span className="shr-tick">{a === current && <Ic n="checkmark_20_regular" s={16} />}</span>
          <span className={`shr-aud sm ${AUD_ICON[a].cls}`}><Ic n={AUD_ICON[a].icon} s={14} /></span>
          <span>{a === "anyone" ? "Anyone" : a === "organisation" ? `People in ${orgName}` : "Only people added"}</span>
        </button>
      ))}
    </div>
  );

  const header = (title: ReactNode, back?: () => void, tools = true) => (
    <div className="shr-head">
      {back && <button type="button" className="shr-ib" aria-label="Back" onClick={back}><Ic n="arrow_left_20_regular" /></button>}
      <h2 className="shr-title">{title}</h2>
      {tools && label && <span className="shr-label"><Ic n="shield_20_regular" s={14} />{label}</span>}
      {tools && <button type="button" className="shr-ib" aria-label="More options"><Ic n="more_horizontal_20_regular" /></button>}
      {tools && <button type="button" className="shr-ib" aria-label="Sharing settings" onClick={() => { setDraft(state.link); setView("link-settings"); setMenu(null); }}><Ic n="settings_20_regular" /></button>}
      <button type="button" className="shr-ib" aria-label="Close" onClick={onClose}><Ic n="dismiss_20_regular" /></button>
    </div>
  );

  const link = state.link;

  return (
    <div className="shr">
      {children}
      <div className="shr-veil" />
      <div className="shr-dlg" role="dialog" aria-modal="true" aria-label={`Share ${itemName}`} onMouseDown={(e) => { if (menu && !(e.target as HTMLElement).closest(".shr-menu, .shr-menu-btn")) setMenu(null); }}>
        {view === "share" && (
          <>
            {header(<>Share &ldquo;{itemName}&rdquo;</>)}
            <div className="shr-lab">Add people <Info /></div>
            <div className="shr-addbox">
              <Ic n="person_20_regular" s={16} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Add a name, group, or email" aria-label="Add a name, group, or email" />
              {suggestions.length > 0 && (
                <div className="shr-menu shr-sugg" role="listbox">
                  {suggestions.map((d, i) => (
                    <button key={d.email} type="button" className="shr-mi sugg" onClick={() => pick(d)}>
                      <Avatar p={d} i={i + 3} />
                      <span className="shr-mi-txt"><b>{d.name}</b><small>{d.email}</small></span>
                      {d.external && <span className="shr-ext">External</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="shr-list">
              {state.people.map((p, i) => (
                <div key={p.name + i} className="shr-row">
                  <Avatar p={p} i={i} />
                  <span className="shr-name" title={p.email}>{p.name}</span>
                  {p.external && <span className="shr-ext">External</span>}
                  <span className="shr-sp" />
                  {p.role === "owner" ? (
                    <span className="shr-owner">Owner</span>
                  ) : (
                    <span className="shr-rel">
                      <button type="button" className="shr-role shr-menu-btn" onClick={() => setMenu(menu === `person-${i}` ? null : `person-${i}`)}>
                        <Ic n={ROLE_INFO[p.role].icon} s={16} />
                        {ROLE_INFO[p.role].label}
                        <Ic n="chevron_down_16_regular" s={12} />
                      </button>
                      {menu === `person-${i}` && roleMenu(p.role as ShareRole, (r) => update({ ...state, people: state.people.map((q, j) => (j === i ? { ...q, role: r } : q)) }), "right")}
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div className="shr-lab">File link settings <Info /></div>
            <div className="shr-linkbox">
              <div className={`shr-linkrow ${menu === "audience" ? "on" : ""}`}>
                <span className={`shr-aud ${AUD_ICON[link.audience].cls}`}><Ic n={AUD_ICON[link.audience].icon} s={16} /></span>
                {link.audience === "only-added" ? (
                  <>
                    <span className="shr-linktext">{audText(link.audience)}</span>
                    <button type="button" className="shr-change shr-menu-btn" onClick={() => setMenu(menu === "audience" ? null : "audience")}>Change</button>
                  </>
                ) : (
                  <>
                    <button type="button" className="shr-audbtn shr-menu-btn" onClick={() => setMenu(menu === "audience" ? null : "audience")}>
                      {audText(link.audience)}
                      <Ic n="chevron_down_16_regular" s={12} />
                    </button>
                    <span className="shr-sp" />
                    <span className="shr-rel">
                      <button type="button" className="shr-role shr-menu-btn" onClick={() => setMenu(menu === "link-role" ? null : "link-role")}>
                        <Ic n={ROLE_INFO[link.role].icon} s={16} />
                        {ROLE_INFO[link.role].label}
                        <Ic n="chevron_down_16_regular" s={12} />
                      </button>
                      {menu === "link-role" && roleMenu(link.role, (r) => update({ ...state, link: { ...link, role: r } }), "right")}
                    </span>
                  </>
                )}
              </div>
              {link.expires && <div className="shr-expiry"><Ic n="calendar_20_regular" s={14} />Expires {link.expires}</div>}
              {menu === "audience" && audienceMenu(link.audience, (a) => update({ ...state, link: { ...link, audience: a, role: a === "only-added" ? link.role : link.role === "edit" && link.audience === "only-added" ? "view" : link.role } }))}
            </div>

            <button type="button" className="shr-other" onClick={() => setOtherOpen((v) => !v)} aria-expanded={otherOpen}>
              Other sharing links <Info />
              <Ic n="chevron_down_16_regular" s={12} className={otherOpen ? "flip" : ""} />
            </button>
            {otherOpen && <div className="shr-otherlist">No other links</div>}

            <div className="shr-foot">
              <button type="button" className="shr-btn sec" onClick={() => { setCopied(true); onCopyLink?.(state); }}>
                <Ic n="link_20_regular" s={18} />
                {copied ? "Link copied" : "Copy link"}
              </button>
              <button type="button" className="shr-btn pri" onClick={onClose}>Close</button>
            </div>
          </>
        )}

        {view === "add" && (
          <>
            {header("Add people", () => { setView("share"); setAdding([]); }, false)}
            <div className="shr-addfull">
              <div className="shr-chips">
                <Ic n="person_20_regular" s={16} />
                {adding.map((a, i) => (
                  <span key={a.email} className="shr-chip">
                    <Avatar p={a} i={i + 3} />
                    {a.name}
                    <button type="button" aria-label={`Remove ${a.name}`} onClick={() => setAdding((x) => x.filter((y) => y.email !== a.email))}><Ic n="dismiss_20_regular" s={14} /></button>
                  </span>
                ))}
              </div>
              <div className="shr-addline">
                <input ref={addInput} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Add a name, group, or email" aria-label="Add a name, group, or email" />
                <span className="shr-vsep" />
                <span className="shr-rel">
                  <button type="button" className="shr-role big shr-menu-btn" onClick={() => setMenu(menu === "add-role" ? null : "add-role")}>
                    <Ic n={ROLE_INFO[addRole].icon} s={18} />
                    {ROLE_INFO[addRole].label}
                    <Ic n="chevron_down_16_regular" s={12} />
                  </button>
                  {menu === "add-role" && roleMenu(addRole, setAddRole, "right")}
                </span>
              </div>
              {suggestions.length > 0 && (
                <div className="shr-menu shr-sugg" role="listbox">
                  {suggestions.map((d, i) => (
                    <button key={d.email} type="button" className="shr-mi sugg" onClick={() => pick(d)}>
                      <Avatar p={d} i={i + 3} />
                      <span className="shr-mi-txt"><b>{d.name}</b><small>{d.email}</small></span>
                      {d.external && <span className="shr-ext">External</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="shr-msg">
              <Ic n="edit_20_regular" s={18} />
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Add a message" aria-label="Add a message" />
            </div>
            <div className="shr-foot spread">
              <label className="shr-notify">
                <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
                <span className="shr-cb" aria-hidden>{notify && <Ic n="checkmark_20_regular" s={14} />}</span>
                Send email notification.
              </label>
              <button
                type="button"
                className="shr-btn pri"
                disabled={adding.length === 0}
                onClick={() => {
                  const next = { ...state, people: [...state.people, ...adding.map((a) => ({ name: a.name, email: a.email, external: a.external, role: addRole }))] };
                  update(next);
                  onShare?.(next, message);
                  setAdding([]);
                  setMessage("");
                  setView("share");
                }}
              >
                Share
              </button>
            </div>
          </>
        )}

        {view === "link-settings" && (
          <>
            {header("Link settings", () => { setView("share"); setCalOpen(false); }, false)}
            <div className="shr-lab">Share the link with</div>
            <div className="shr-opts" role="radiogroup">
              {(["anyone", "organisation", "only-added"] as ShareAudience[]).map((a) => (
                <button key={a} type="button" role="radio" aria-checked={draft.audience === a} className={`shr-opt ${draft.audience === a ? "on" : ""}`} onClick={() => setDraft({ ...draft, audience: a })}>
                  <span className={`shr-aud ${AUD_ICON[a].cls}`}><Ic n={AUD_ICON[a].icon} s={16} /></span>
                  <span>{a === "anyone" ? "Anyone" : a === "organisation" ? `People in ${orgName}` : "Only people added"}</span>
                  <span className="shr-sp" />
                  {draft.audience === a && <Ic n="checkmark_20_regular" s={18} />}
                </button>
              ))}
            </div>
            <div className="shr-lab">More settings</div>
            <div className="shr-more">
              <span className="shr-rel">
                <button type="button" className="shr-select shr-menu-btn" disabled={draft.audience === "only-added"} onClick={() => setMenu(menu === "link-role" ? null : "link-role")}>
                  <Ic n={ROLE_INFO[draft.role].icon} s={18} />
                  {ROLE_INFO[draft.role].label}
                  <span className="shr-sp" />
                  <Ic n="chevron_down_16_regular" s={12} />
                </button>
                {menu === "link-role" && roleMenu(draft.role, (r) => setDraft({ ...draft, role: r }))}
              </span>
              <div className="shr-field">
                <span id="shr-exp-lab">Set expiration date</span>
                <button type="button" className="shr-input shr-date" aria-labelledby="shr-exp-lab" aria-expanded={calOpen} onClick={() => setCalOpen((v) => !v)}>
                  <span className={draft.expires ? "" : "ph"}>{draft.expires ?? "No expiration"}</span>
                  <Ic n="calendar_20_regular" s={18} />
                </button>
                {calOpen && (
                  <ExpiryCalendar
                    value={draft.expires}
                    onPick={(d) => { setDraft({ ...draft, expires: expiryText(d) }); setCalOpen(false); }}
                    onClear={() => { setDraft({ ...draft, expires: null }); setCalOpen(false); }}
                    onClose={() => setCalOpen(false)}
                  />
                )}
              </div>
              <label className="shr-field">
                <span>Set password</span>
                <span className="shr-input">
                  <input type="password" disabled={draft.audience !== "anyone"} placeholder="Password" aria-label="Password" />
                  <Ic n="key_20_regular" s={18} />
                </span>
              </label>
            </div>
            <div className="shr-foot">
              <button type="button" className="shr-btn sec plain" onClick={() => { setView("share"); setCalOpen(false); }}>Cancel</button>
              <button type="button" className="shr-btn pri" onClick={() => { update({ ...state, link: draft }); setView("share"); setCalOpen(false); }}>Apply</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* The OneDrive "My files" page behind the dialog, plain and believable. */
export function OneDriveFiles({ owner, initials: ini, files, selected }: { owner: string; initials: string; files: { name: string; kind: "folder" | "pdf" | "docx" | "xlsx"; modified: string; sharing: string }[]; selected?: string }) {
  const icon = (k: string) => {
    if (k === "folder") return <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path d="M2 6.5A1.5 1.5 0 0 1 3.5 5h5l2 2h10A1.5 1.5 0 0 1 22 8.5v10a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 18.5z" fill="#ffb900" /><path d="M2 9h20v9.5a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 18.5z" fill="#ffd75e" /></svg>;
    const c = k === "pdf" ? "#c4314b" : k === "docx" ? "#185abd" : "#107c41";
    const l = k === "pdf" ? "PDF" : k === "docx" ? "W" : "X";
    return <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path d="M6 2.5h8.5L19 7v13.5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-17a1 1 0 0 1 1-1z" fill="#fff" stroke="#bdbdbd" /><rect x="2.5" y="10" width={l === "PDF" ? 13 : 10} height="9" rx="1.5" fill={c} /><text x={l === "PDF" ? 9 : 7.5} y="16.8" fontSize={l === "PDF" ? 5 : 6.5} fontWeight="700" fill="#fff" textAnchor="middle" fontFamily="Segoe UI, Arial">{l}</text></svg>;
  };
  return (
    <div className="odf">
      <header className="odf-top">
        <span className="odf-waffle"><Ic n="apps_20_regular" /></span>
        <span className="odf-app">OneDrive</span>
        <span className="odf-search"><Ic n="search_20_regular" s={16} />Search</span>
        <span className="odf-sp" />
        <span className="odf-ic"><Ic n="settings_20_regular" /></span>
        <span className="odf-me">{ini}</span>
      </header>
      <div className="odf-body">
        <nav className="odf-nav">
          <span className="odf-create"><Ic n="add_20_regular" s={16} />Create or upload</span>
          <span><Ic n="home_20_regular" s={18} />Home</span>
          <span className="on"><Ic n="folder_open_20_regular" s={18} />My files</span>
          <span><Ic n="people_20_regular" s={18} />Shared</span>
          <span><Ic n="star_20_regular" s={18} />Favorites</span>
          <span><Ic n="dismiss_circle_20_regular" s={18} />Recycle bin</span>
        </nav>
        <main className="odf-main">
          <h1>My files</h1>
          <div className="odf-tbl">
            <div className="odf-hd"><span>Name</span><span>Modified</span><span>Owner</span><span>Sharing</span></div>
            {files.map((f) => (
              <div key={f.name} className={`odf-r ${selected === f.name ? "sel" : ""}`}>
                <span className="odf-n">{icon(f.kind)}{f.name}</span>
                <span>{f.modified}</span>
                <span>{owner}</span>
                <span>{f.sharing}</span>
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
