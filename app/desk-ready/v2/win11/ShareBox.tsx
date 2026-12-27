"use client";

/* OneDrive's Share box (the one Word, Excel, File Explorer, OneDrive and
 * SharePoint all open), Manage access, and Version history. Built against
 * Microsoft's own support screenshots of the 2025 Share box: "Add people",
 * the list of who has access with a role on each, "File link settings"
 * with Change, "Other sharing links", Copy link and Close. */

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import "./share.css";
import { useSim } from "./ctx";
import { ORG_NAME, ROLE_LABEL, currentVersion, isInternal, linkWords, personByAddress, placeOf, sharingOf, suggestPeople, type AccessRow, type Role } from "./cloud";
import { extOf, formatSize, getNode, type FsNode } from "./fs";
import { fmtDate } from "./controller";
import { NodeGlyph } from "./icons";
import { placeMenu } from "./menuPlace";
import { previewRows } from "./excel/file";
import { docPlainText, readDoc, readPdf } from "./word/file";

const S = {
  close: (n = 16) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  ),
  back: (n = 18) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="M13 8H3.5M7.5 4L3.5 8l4 4" stroke="currentColor" strokeWidth="1.3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  person: (n = 16) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <circle cx="8" cy="5.2" r="2.7" fill="none" stroke="currentColor" strokeWidth="1.1" />
      <path d="M3 14c.4-2.8 2.5-4.3 5-4.3s4.6 1.5 5 4.3" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  ),
  pencil: (n = 15) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="M10.6 2.6l2.8 2.8-7.9 7.9-3.4.6.6-3.4 7.9-7.9z" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
    </svg>
  ),
  eye: (n = 15) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="M1.5 8.5C3 5.6 5.3 4.2 8 4.2s5 1.4 6.5 4.3" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      <circle cx="8" cy="9" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  ),
  noDownload: (n = 15) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="M8 2.5v7M5 7l3 3 3-3M3 13.5h10M2.5 2.5l11 11" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  ),
  chev: (n = 12) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  link: (n = 16) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="M6.5 9.5l3-3M7 4.6l1.2-1.2a2.8 2.8 0 014 4L11 8.6M9 11.4l-1.2 1.2a2.8 2.8 0 01-4-4L5 7.4" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  ),
  building: (n = 16) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="M3 14V3.5h6.5V14M9.5 7H13v7M2 14h12M5 5.5h1M7 5.5h1M5 8h1M7 8h1M5 10.5h1M7 10.5h1M11 9.5h.5M11 11.5h.5" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  ),
  lockPeople: (n = 16) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <circle cx="6" cy="5" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.1" />
      <path d="M1.8 13c.4-2.4 2.1-3.7 4.2-3.7 1 0 1.9.3 2.6.8" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      <rect x="9.5" y="9.5" width="5" height="4.2" rx=".8" fill="none" stroke="currentColor" strokeWidth="1.1" />
      <path d="M10.6 9.5V8.4a1.4 1.4 0 012.8 0v1.1" fill="none" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  ),
  globe: (n = 16) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.1" />
      <path d="M2 8h12M8 2c1.8 1.7 2.6 3.7 2.6 6S9.8 12.3 8 14M8 2C6.2 3.7 5.4 5.7 5.4 8s.8 4.3 2.6 6" fill="none" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  ),
  more: (n = 16) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <circle cx="3.5" cy="8" r="1.1" fill="currentColor" />
      <circle cx="8" cy="8" r="1.1" fill="currentColor" />
      <circle cx="12.5" cy="8" r="1.1" fill="currentColor" />
    </svg>
  ),
  tick: (n = 14) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  bin: (n = 15) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 9h5.8l.6-9" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
    </svg>
  ),
};

const ROLE_ICON: Record<Role, () => ReactNode> = { edit: () => S.pencil(), view: () => S.eye(), nodownload: () => S.noDownload() };
const ROLE_NOTE: Record<Role, string> = { edit: "Can make any changes", view: "Can't make changes", nodownload: "Can view but not download" };

const initials = (name: string) =>
  name
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
const TONES = ["#8a5a00", "#0f6c5c", "#5b3ea4", "#a4373a", "#2b5797", "#6b5b00", "#2f6f3e"];
function Face({ name, size = 28, external }: { name: string; size?: number; external?: boolean }) {
  let h = 0;
  for (const c of name) h = (h * 7 + c.charCodeAt(0)) % 997;
  return (
    <span className="sh-face" style={{ width: size, height: size, fontSize: size * 0.38, background: external ? "#e8e8e8" : TONES[h % TONES.length], color: external ? "#424242" : "#fff" }}>
      {external ? S.person(size * 0.55) : initials(name)}
    </span>
  );
}

function RoleMenu({ value, onPick, onRemove, sim }: { value: Role; onPick: (r: Role) => void; onRemove?: () => void; sim: string }) {
  return (
    <div className="sh-menu" role="menu" data-sim={`${sim}.menu`} onClick={(e) => e.stopPropagation()}>
      {(["edit", "view", "nodownload"] as Role[]).map((r) => (
        <button key={r} className="sh-mi" role="menuitemradio" aria-checked={value === r} data-sim={`${sim}.${r}`} onClick={() => onPick(r)}>
          <span className="sh-mi-tick">{value === r ? S.tick() : null}</span>
          <span className="sh-mi-ico">{ROLE_ICON[r]()}</span>
          <span>
            <b>{ROLE_LABEL[r]}</b>
            <small>{ROLE_NOTE[r]}</small>
          </span>
        </button>
      ))}
      {onRemove && (
        <>
          <div className="sh-mi-sep" />
          <button className="sh-mi" data-sim={`${sim}.remove`} onClick={onRemove}>
            <span className="sh-mi-tick" />
            <span className="sh-mi-ico">{S.bin()}</span>
            <span>
              <b>Remove access</b>
            </span>
          </button>
        </>
      )}
    </div>
  );
}

/* The Share box scrolls (overflow: auto), so a menu drawn inside it was
 * clipped by its edges and could hang off its left side. Menus are drawn in
 * a layer over the whole screen instead, placed under the control that
 * opened them: left-aligned where it fits, right-aligned where it would pass
 * the box, kept inside the box sideways and above the taskbar. */
const ShareLayer = createContext<HTMLDivElement | null>(null);

function Floating({ children }: { children: ReactNode }) {
  const layer = useContext(ShareLayer);
  const mark = useRef<HTMLSpanElement>(null);
  const float = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const m = mark.current;
    const f = float.current;
    const anchor = m?.previousElementSibling as HTMLElement | null | undefined;
    const box = m?.closest<HTMLElement>(".sh-box");
    const host = m?.parentElement;
    if (!layer || !f || !anchor || !box || !host) return;
    const place = () => {
      /* the size and type it had inside its old container, so it looks the same */
      f.style.fontSize = getComputedStyle(host).fontSize;
      f.style.maxWidth = `${host.clientWidth}px`;
      const lr = layer.getBoundingClientRect();
      const k = lr.width / (layer.offsetWidth || 1) || 1;
      const a = anchor.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      const x = (v: number) => (v - lr.left) / k;
      const y = (v: number) => (v - lr.top) / k;
      const bar = layer.parentElement?.querySelector<HTMLElement>(".w11-taskbar");
      const { left, top } = placeMenu({
        anchor: { left: x(a.left), right: x(a.right), top: y(a.top), bottom: y(a.bottom) },
        box: { left: x(b.left), right: x(b.right) },
        w: f.offsetWidth,
        h: f.offsetHeight,
        screenW: layer.offsetWidth,
        floor: bar ? bar.offsetTop : layer.offsetHeight,
      });
      f.style.left = `${left}px`;
      f.style.top = `${top}px`;
      f.dataset.placed = "true";
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(box);
    ro.observe(f);
    box.addEventListener("scroll", place);
    window.addEventListener("resize", place);
    return () => {
      ro.disconnect();
      box.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
    };
  }, [layer]);
  return (
    <>
      <span ref={mark} style={{ display: "none" }} />
      {layer &&
        createPortal(
          <div className="sh-float" ref={float}>
            {children}
          </div>,
          layer,
        )}
    </>
  );
}

function Suggestions({ query, exclude, index, onPick }: { query: string; exclude: string[]; index: number; onPick: (address: string) => void }) {
  const list = suggestPeople(query, exclude);
  if (!query.trim()) return null;
  return (
    <div className="sh-suggest" role="listbox" data-sim="share.suggestions">
      {list.length ? (
        list.map((p, i) => (
          <button key={p.address} role="option" aria-selected={i === index} className="sh-sug" data-active={i === index} data-sim={`share.suggest.${p.name}`} onPointerDown={(e) => e.preventDefault()} onClick={() => onPick(p.address)}>
            <Face name={p.name} size={32} external={!isInternal(p.address)} />
            <span className="sh-sug-text">
              <b>
                {p.name}
                {!isInternal(p.address) && <em className="sh-ext">External</em>}
              </b>
              <small>
                {p.detail} · {p.address}
              </small>
            </span>
          </button>
        ))
      ) : (
        <div className="sh-sug-none">No one at {ORG_NAME} matches &quot;{query.trim()}&quot;.</div>
      )}
    </div>
  );
}

function PeopleBox({ autoFocus }: { autoFocus?: boolean }) {
  const { ctl, s } = useSim();
  const c = ctl.cloud;
  const x = s.shareBox!;
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus, x.view]);
  return (
    <div className="sh-people">
      <div className="sh-people-box" data-focus-ring onClick={() => ref.current?.focus()}>
        <span className="sh-people-ico">{S.person()}</span>
        {x.chips.map((ch) => (
          <span key={ch.address} className="sh-chip" data-sim={`share.chip.${ch.name}`}>
            <Face name={ch.name} size={20} external={!isInternal(ch.address)} />
            {ch.name}
            <button aria-label={`Remove ${ch.name}`} onClick={() => c.removeChip(ch.address)}>
              {S.close(12)}
            </button>
          </span>
        ))}
        <input
          ref={ref}
          value={x.query}
          data-sim="share.input"
          placeholder={x.chips.length ? "" : "Add a name, group, or email"}
          aria-label="Add a name, group, or email"
          onChange={(e) => c.setQuery(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "ArrowDown") (e.preventDefault(), c.moveSuggest(1));
            else if (e.key === "ArrowUp") (e.preventDefault(), c.moveSuggest(-1));
            else if (e.key === "Enter") (e.preventDefault(), c.pickHighlighted());
            else if (e.key === "Backspace" && !x.query && x.chips.length) c.removeChip(x.chips[x.chips.length - 1].address);
            else if (e.key === "Escape") c.closeShare();
          }}
        />
        {x.view === "add" && (
          <span className="sh-addrole">
            <button className="sh-rolebtn" data-sim="share.add.role" aria-haspopup="menu" onClick={(e) => (e.stopPropagation(), c.setMenu("addRole"))}>
              {ROLE_ICON[x.role]()} {ROLE_LABEL[x.role]} {S.chev()}
            </button>
            {x.menu === "addRole" && (
              <Floating>
                <RoleMenu value={x.role} onPick={(r) => c.setRole(r)} sim="share.add.role" />
              </Floating>
            )}
          </span>
        )}
      </div>
      <Suggestions query={x.query} exclude={x.chips.map((k) => k.address)} index={x.suggest} onPick={(a) => c.pickPerson(a)} />
    </div>
  );
}

function AccessRows({ node, full }: { node: FsNode; full?: boolean }) {
  const { ctl, s } = useSim();
  const c = ctl.cloud;
  const x = s.shareBox!;
  const rows = c.accessRows(node.id).filter((r) => r.kind !== "link");
  const row = (r: AccessRow) => {
    const menuKey = `grant:${r.address}` as const;
    return (
      <div key={r.key} className="sh-row" data-sim={`share.person.${r.name}`}>
        {r.kind === "group" ? <span className="sh-face sh-face-group">{S.building(15)}</span> : <Face name={r.name} external={r.external} />}
        <span className="sh-row-name">
          <span>
            {r.name}
            {r.external && <em className="sh-ext">External</em>}
            {r.left && <em className="sh-ext sh-left">No longer works with us</em>}
          </span>
          {full && <small>{r.detail}</small>}
        </span>
        {r.role === "owner" ? (
          <span className="sh-row-role sh-muted">Owner</span>
        ) : r.editable && r.address ? (
          <span className="sh-row-role">
            <button className="sh-rolebtn" aria-haspopup="menu" data-sim={`share.person.${r.name}.role`} onClick={(e) => (e.stopPropagation(), c.setMenu(menuKey))}>
              {ROLE_ICON[r.role as Role]()} {ROLE_LABEL[r.role as Role]} {S.chev()}
            </button>
            {x.menu === menuKey && (
              <Floating>
                <RoleMenu value={r.role as Role} onPick={(k) => c.setGrantRole(r.address!, k)} onRemove={() => c.removeAccess(r.address!)} sim={`share.person.${r.name}.role`} />
              </Floating>
            )}
          </span>
        ) : (
          <span className="sh-row-role sh-muted" title="Everyone on the team can open files in its library.">
            {ROLE_ICON[(r.role ?? "edit") as Role]()} {ROLE_LABEL[(r.role ?? "edit") as Role]}
          </span>
        )}
      </div>
    );
  };
  return <div className="sh-list" data-sim="share.access">{rows.map(row)}</div>;
}

function LinkSettings({ node }: { node: FsNode }) {
  const { ctl, s } = useSim();
  const c = ctl.cloud;
  const x = s.shareBox!;
  const { scope, role } = c.linkSetting(node.id);
  const words = scope === "org" ? `People in ${ORG_NAME} with the link ${role === "edit" ? "can edit" : "can view"}` : "Only people added to the file have access";
  return (
    <>
      <div className="sh-h">File link settings</div>
      <div className="sh-linkset" data-sim="share.linkSettings" data-scope={scope}>
        <span className="sh-linkset-ico" data-scope={scope}>
          {scope === "org" ? S.building() : S.lockPeople()}
        </span>
        <span className="sh-linkset-text">{words}</span>
        <button className="sh-a" data-sim="share.linkSettings.change" aria-haspopup="menu" onClick={(e) => (e.stopPropagation(), c.setMenu("scope"))}>
          Change
        </button>
        {x.menu === "scope" && (
          <Floating>
          <div className="sh-menu sh-scope" role="menu" data-sim="share.scope.menu" onClick={(e) => e.stopPropagation()}>
            <button className="sh-mi" disabled data-sim="share.scope.anyone" title="Northfield Supplies has turned these off.">
              <span className="sh-mi-tick" />
              <span className="sh-mi-ico">{S.globe()}</span>
              <span>
                <b>Anyone</b>
                <small>Turned off by your organisation</small>
              </span>
            </button>
            <button className="sh-mi" role="menuitemradio" aria-checked={scope === "org"} data-sim="share.scope.org" onClick={() => c.setLinkScope("org")}>
              <span className="sh-mi-tick">{scope === "org" ? S.tick() : null}</span>
              <span className="sh-mi-ico">{S.building()}</span>
              <span>
                <b>People in {ORG_NAME}</b>
                <small>Anyone signed in here who gets the link</small>
              </span>
            </button>
            <button className="sh-mi" role="menuitemradio" aria-checked={scope === "people"} data-sim="share.scope.people" onClick={() => c.setLinkScope("people")}>
              <span className="sh-mi-tick">{scope === "people" ? S.tick() : null}</span>
              <span className="sh-mi-ico">{S.lockPeople()}</span>
              <span>
                <b>Only people added</b>
                <small>The people listed above, and nobody else</small>
              </span>
            </button>
            {scope === "org" && (
              <>
                <div className="sh-mi-sep" />
                {(["edit", "view"] as const).map((r) => (
                  <button key={r} className="sh-mi" role="menuitemradio" aria-checked={role === r} data-sim={`share.linkRole.${r}`} onClick={() => c.setLinkScope("org", r)}>
                    <span className="sh-mi-tick">{role === r ? S.tick() : null}</span>
                    <span className="sh-mi-ico">{ROLE_ICON[r]()}</span>
                    <span>
                      <b>{ROLE_LABEL[r]}</b>
                    </span>
                  </button>
                ))}
              </>
            )}
          </div>
          </Floating>
        )}
      </div>
    </>
  );
}

function OtherLinks({ node }: { node: FsNode }) {
  const { ctl, s } = useSim();
  const c = ctl.cloud;
  const x = s.shareBox!;
  const links = sharingOf(node).links;
  if (!links.length) return <div className="sh-h sh-h-quiet">Other sharing links: none</div>;
  return (
    <>
      <div className="sh-h">Other sharing links</div>
      <div className="sh-list" data-sim="share.links">
        {links.map((l) => {
          const key = `link:${l.id}` as const;
          return (
            <div key={l.id} className="sh-row" data-sim={`share.link.${l.scope}.${l.role}`}>
              <span className="sh-face sh-face-group">{l.scope === "org" ? S.building(15) : S.globe(15)}</span>
              <span className="sh-row-name">
                <span>{linkWords(l.scope, l.role)}</span>
                <small>Made by {l.by}</small>
              </span>
              <span className="sh-row-role">
                <button className="sh-rolebtn" aria-haspopup="menu" data-sim={`share.link.${l.scope}.${l.role}.menu`} onClick={(e) => (e.stopPropagation(), c.setMenu(key))}>
                  {S.more()}
                </button>
                {x.menu === key && (
                  <Floating>
                  <div className="sh-menu" role="menu" onClick={(e) => e.stopPropagation()}>
                    {(["edit", "view"] as const).map((r) => (
                      <button key={r} className="sh-mi" role="menuitemradio" aria-checked={l.role === r} data-sim={`share.link.role.${r}`} onClick={() => c.setLinkRole(l.id, r)}>
                        <span className="sh-mi-tick">{l.role === r ? S.tick() : null}</span>
                        <span className="sh-mi-ico">{ROLE_ICON[r]()}</span>
                        <span>
                          <b>{ROLE_LABEL[r]}</b>
                        </span>
                      </button>
                    ))}
                    <div className="sh-mi-sep" />
                    <button className="sh-mi" data-sim="share.link.delete" onClick={() => c.deleteLink(l.id)}>
                      <span className="sh-mi-tick" />
                      <span className="sh-mi-ico">{S.bin()}</span>
                      <span>
                        <b>Delete link</b>
                        <small>It stops working for everyone who has it</small>
                      </span>
                    </button>
                  </div>
                  </Floating>
                )}
              </span>
            </div>
          );
        })}
      </div>
    </>
  );
}

export function ShareBox() {
  const { ctl, s } = useSim();
  const c = ctl.cloud;
  const x = s.shareBox;
  const [layer, setLayer] = useState<HTMLDivElement | null>(null);
  if (!x) return null;
  const node = getNode(s.fs, x.nodeId);
  if (!node) return null;
  const place = placeOf(s.fs, node.id);
  return (
    <ShareLayer.Provider value={layer}>
      <div className="w11-modal-back sh-back" onPointerDown={(e) => (e.stopPropagation(), c.setMenu(null))} />
      <div
        className="sh-box"
        role="dialog"
        aria-label={`Share ${node.name}`}
        data-sim="share.box"
        data-view={x.view}
        onClick={() => x.menu && c.setMenu(null)}
        onKeyDown={(e) => {
          if (e.key === "Escape") (e.stopPropagation(), x.menu ? c.setMenu(null) : c.closeShare());
        }}
      >
        {x.view === "add" ? (
          <>
            <div className="sh-top">
              <button className="sh-icon" aria-label="Back" data-sim="share.back" onClick={() => c.back()}>
                {S.back()}
              </button>
              <h2>Add people</h2>
              <span className="sh-grow" />
              <button className="sh-icon" aria-label="Close" data-sim="share.close" onClick={() => c.closeShare()}>
                {S.close()}
              </button>
            </div>
            <PeopleBox autoFocus />
            <textarea className="sh-msg" data-sim="share.message" placeholder="Add a message" value={x.message} onChange={(e) => c.setMessage(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
            <label className="sh-notify">
              <input type="checkbox" checked={x.notify} data-sim="share.notify" onChange={(e) => c.setNotify(e.target.checked)} />
              Send email notification.
            </label>
            {x.error && <div className="sh-error">{x.error}</div>}
            <div className="sh-foot">
              <button className="sh-btn" onClick={() => c.back()}>
                Cancel
              </button>
              <button className="sh-btn" data-primary="true" data-sim="share.send" onClick={() => c.send()}>
                Send
              </button>
            </div>
          </>
        ) : x.view === "access" ? (
          <>
            <div className="sh-top">
              <button className="sh-icon" aria-label="Back" data-sim="share.back" onClick={() => c.back()}>
                {S.back()}
              </button>
              <h2>Manage access</h2>
              <span className="sh-grow" />
              <button className="sh-icon" aria-label="Close" data-sim="share.close" onClick={() => c.closeShare()}>
                {S.close()}
              </button>
            </div>
            <div className="sh-file">
              <NodeGlyph node={node} size={20} /> {node.name}
            </div>
            <div className="sh-h">People</div>
            <AccessRows node={node} full />
            <OtherLinks node={node} />
            <div className="sh-foot">
              <button className="sh-btn" data-sim="share.stop" disabled={!sharingOf(node).people.length && !sharingOf(node).links.length} onClick={() => c.stopSharing()}>
                Stop sharing
              </button>
              <span className="sh-grow" />
              <button className="sh-btn" data-primary="true" onClick={() => c.back()}>
                Done
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="sh-top">
              <h2>Share &quot;{node.name}&quot;</h2>
              <span className="sh-grow" />
              <span className="sh-place" title={place === "library" ? "In the Operations Team's library" : "In your OneDrive"}>
                {place === "library" ? "Operations Team" : "OneDrive"}
              </span>
              <span className="sh-more-wrap">
                <button className="sh-icon" aria-label="More options" data-sim="share.more" onClick={(e) => (e.stopPropagation(), c.setMenu("linkRole"))}>
                  {S.more()}
                </button>
                {x.menu === "linkRole" && (
                  <Floating>
                  <div className="sh-menu sh-menu-right" role="menu" onClick={(e) => e.stopPropagation()}>
                    <button className="sh-mi" data-sim="share.manageAccess" onClick={() => c.openAccess()}>
                      <span className="sh-mi-tick" />
                      <span className="sh-mi-ico">{S.lockPeople()}</span>
                      <span>
                        <b>Manage access</b>
                        <small>Everyone who can open it, and every link</small>
                      </span>
                    </button>
                  </div>
                  </Floating>
                )}
              </span>
              <button className="sh-icon" aria-label="Close" data-sim="share.close" onClick={() => c.closeShare()}>
                {S.close()}
              </button>
            </div>
            <div className="sh-h">Add people</div>
            <PeopleBox />
            <AccessRows node={node} />
            <LinkSettings node={node} />
            <OtherLinks node={node} />
            {x.error && <div className="sh-error">{x.error}</div>}
            {x.sent && (
              <div className="sh-done" data-sim="share.sent">
                {S.tick()} {x.sent}
              </div>
            )}
            {x.copied && (
              <div className="sh-done" data-sim="share.copied">
                {S.tick()} Link copied. {x.copied.words}.
              </div>
            )}
            <div className="sh-foot">
              <button className="sh-btn sh-copy" data-sim="share.copyLink" onClick={() => c.copyLink()}>
                {S.link()} Copy link
              </button>
              <button className="sh-btn" data-primary="true" data-sim="share.done" onClick={() => c.closeShare()}>
                Close
              </button>
            </div>
          </>
        )}
      </div>
      <div className="sh-layer" ref={setLayer} />
    </ShareLayer.Provider>
  );
}

/* ---------- Version history ---------- */

function VersionPreview({ node, no }: { node: FsNode; no: number }) {
  const v = no === currentVersion(node) ? { content: node.content } : node.versions?.find((k) => k.no === no);
  const content = v?.content;
  if (extOf(node.name) === "xlsx") {
    const rows = previewRows(content, node.name, 10, 6);
    if (rows)
      return (
        <table className="sh-vtable" data-sim="versions.preview">
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => (
                  <td key={j}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      );
  }
  const doc = readDoc(content) ?? readPdf(content)?.doc ?? null;
  const text = doc ? docPlainText(doc) : content ?? "";
  return (
    <pre className="sh-vtext" data-sim="versions.preview">
      {text.split("\n").slice(0, 14).join("\n") || "This version can't be shown here. Open it in its app."}
    </pre>
  );
}

export function VersionsBox() {
  const { ctl, s } = useSim();
  const c = ctl.cloud;
  const v = s.versionsBox;
  if (!v) return null;
  const node = getNode(s.fs, v.nodeId);
  if (!node) return null;
  const cur = currentVersion(node);
  const rows = [{ no: cur, at: node.modified, by: node.by ?? "Jordan Miles", size: formatSize(node) }, ...[...(node.versions ?? [])].reverse().map((k) => ({ no: k.no, at: k.at, by: k.by, size: formatSize({ ...node, content: k.content, bytes: k.bytes }) }))];
  return (
    <>
      <div className="w11-modal-back sh-back" onPointerDown={(e) => (e.stopPropagation(), c.versionsMenu(null))} />
      <div className="sh-box sh-versions" role="dialog" aria-label={`Version history: ${node.name}`} data-sim="versions.box" onClick={() => v.menu !== null && c.versionsMenu(null)} onKeyDown={(e) => e.key === "Escape" && (e.stopPropagation(), c.closeVersions())}>
        <div className="sh-top">
          <h2>Version history</h2>
          <span className="sh-grow" />
          <button className="sh-icon" aria-label="Close" data-sim="versions.close" onClick={() => c.closeVersions()}>
            {S.close()}
          </button>
        </div>
        <div className="sh-file">
          <NodeGlyph node={node} size={20} /> {node.name}
        </div>
        <p className="sh-vnote">Every save is kept. View a version to check it, then Restore it to make it the current version again. The one it replaces stays in this list.</p>
        <table className="sh-vlist">
          <thead>
            <tr>
              <th>No.</th>
              <th>Modified</th>
              <th>Modified By</th>
              <th>Size</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.no} data-sim={`versions.row.${r.no}`} data-current={r.no === cur} data-viewing={v.viewing === r.no}>
                <td>{r.no}.0</td>
                <td>
                  <button className="sh-a" data-sim={`versions.view.${r.no}`} onClick={() => c.viewVersion(r.no)}>
                    {fmtDate(r.at)}
                  </button>
                  {r.no === cur && <small className="sh-cur">Current version</small>}
                </td>
                <td>{r.by}</td>
                <td>{r.size}</td>
                <td className="sh-vmore">
                  <button className="sh-icon" aria-label={`More for version ${r.no}.0`} data-sim={`versions.more.${r.no}`} onClick={(e) => (e.stopPropagation(), c.versionsMenu(r.no))}>
                    {S.more()}
                  </button>
                  {v.menu === r.no && (
                    <div className="sh-menu sh-menu-right" role="menu" onClick={(e) => e.stopPropagation()}>
                      <button className="sh-mi" data-sim={`versions.viewItem.${r.no}`} onClick={() => c.viewVersion(r.no)}>
                        <span className="sh-mi-tick" />
                        <span className="sh-mi-ico">{S.eye()}</span>
                        <span>
                          <b>View</b>
                        </span>
                      </button>
                      <button className="sh-mi" data-sim={`versions.restore.${r.no}`} disabled={r.no === cur} onClick={() => c.restoreVersion(r.no)}>
                        <span className="sh-mi-tick" />
                        <span className="sh-mi-ico">{S.back(15)}</span>
                        <span>
                          <b>Restore</b>
                          <small>{r.no === cur ? "This is the current version" : "Make this the current version"}</small>
                        </span>
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {v.viewing !== null && (
          <div className="sh-vpane">
            <div className="sh-h">
              Version {v.viewing}.0, read-only
              {v.viewing !== cur && (
                <button className="sh-btn" data-primary="true" data-sim={`versions.restoreViewed`} onClick={() => c.restoreVersion(v.viewing!)}>
                  Restore
                </button>
              )}
            </div>
            <VersionPreview node={node} no={v.viewing} />
          </div>
        )}
        <div className="sh-foot">
          <span className="sh-grow" />
          <button className="sh-btn" data-primary="true" onClick={() => c.closeVersions()}>
            Close
          </button>
        </div>
      </div>
    </>
  );
}

/** Who a file is shared with, in a few words, for lists and cards. */
export function sharedWords(node: FsNode): string {
  const sh = sharingOf(node);
  if (sh.links.some((l) => l.scope !== "people")) return `Shared with ${ORG_NAME}`;
  if (sh.people.length) return sh.people.length === 1 ? `Shared with ${personByAddress(sh.people[0].address)?.name ?? sh.people[0].name}` : `Shared with ${sh.people.length} people`;
  return "";
}
