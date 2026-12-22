"use client";

/* The new Outlook for Windows, light theme, maximised: title bar with
 * search, the coloured app rail, Home / View / Help, the simplified ribbon,
 * folder pane, message list and reading pane. Built from the Desk Ready
 * Outlook (app/desk-ready/v2/win11/outlook) and Microsoft's own captures of
 * the Report button (Defender for Office 365 docs, Feb 2025). Everything
 * shown is what Outlook shows: no course words in here. */

import "./outlook.css";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { LEARNER, byApp, initials, type Learner, type Msg } from "./data";
import { WinCaps } from "./Desktop";
import { AppIcon, Fl, PdfFile } from "./icons";
import { useFlyout } from "./flyout";

export type Folder = "inbox" | "deleted" | "junk";
export type OutlookView = { folder: Folder; open: number | null; pane: boolean };

const FOLDERS: { id: Folder | "drafts" | "sent" | "archive"; name: string; icon: string }[] = [
  { id: "inbox", name: "Inbox", icon: "mail_inbox_20_regular" },
  { id: "drafts", name: "Drafts", icon: "drafts_20_regular" },
  { id: "sent", name: "Sent Items", icon: "send_20_regular" },
  { id: "deleted", name: "Deleted Items", icon: "delete_20_regular" },
  { id: "junk", name: "Junk Email", icon: "mail_prohibited_20_regular" },
  { id: "archive", name: "Archive", icon: "archive_20_regular" },
];

const AVATAR = ["#0F6CBD", "#8764B8", "#C239B3", "#CA5010", "#498205", "#038387", "#986F0B", "#4F6BED", "#D13438", "#00727A", "#5C2E91", "#8E562E"];
export function avatarColour(seed: string): string {
  let h = 0;
  for (const c of seed.toLowerCase()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return AVATAR[h % AVATAR.length];
}

function Av({ name, seed, s }: { name: string; seed: string; s: number }) {
  return (
    <span className="ibo-av" style={{ width: s, height: s, background: avatarColour(seed), fontSize: Math.round(s * 0.38) }} aria-hidden="true">
      {initials(name)}
    </span>
  );
}

/* How each email's link is drawn: a button in an HTML email, or a link in
 * the text. */
const AS_BUTTON: Record<number, boolean> = { 0: true, 3: true, 4: false, 6: true };

export function Outlook({
  view,
  setView,
  read,
  folderOf,
  today,
  onOpen,
  onReport,
  onLink,
  me = LEARNER,
}: {
  view: OutlookView;
  setView: (v: Partial<OutlookView>) => void;
  read: Record<number, true>;
  folderOf: (i: number) => Folder;
  today: { day: string; date: string };
  onOpen: (i: number) => void;
  onReport: (i: number, how: "phishing" | "junk") => void;
  onLink: (i: number, href: string) => void;
  /** The learner the mail is addressed to (inbox/data.ts learnerOf). */
  me?: Learner;
}) {
  const emails = byApp("outlook");
  const inFolder = emails.filter((m) => folderOf(m.i) === view.folder).sort((a, b) => b.time.localeCompare(a.time));
  const open = view.open !== null && folderOf(view.open) === view.folder ? emails.find((m) => m.i === view.open) ?? null : null;
  const count = (f: Folder) => emails.filter((m) => folderOf(m.i) === f && !read[m.i]).length;
  const [menu, setMenu] = useState<null | "report" | "more">(null);
  const [status, setStatus] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const away = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest?.("[data-ibo-menu]")) setMenu(null);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null);
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("keydown", esc);
    };
  }, [menu]);

  const report = (how: "phishing" | "junk") => {
    setMenu(null);
    if (open) onReport(open.i, how);
  };
  /* On a narrow window the folder pane floats over the list, and picking a
   * folder folds it away again, as the real app does. */
  const pick = (f: Folder) => setView({ folder: f, open: null, pane: (root.current?.clientWidth ?? 1200) > 1000 });
  const folderName = FOLDERS.find((f) => f.id === view.folder)?.name ?? "Inbox";

  return (
    <div className="ibo" ref={root}>
      <div className="ibo-titlebar">
        <div className="ibo-tb-left">
          <AppIcon app="outlook" s={16} />
          <span>Outlook</span>
        </div>
        <div className="ibo-search" aria-hidden="true">
          <Fl n="search_20_regular" s={16} />
          <span>Search</span>
        </div>
        <div className="ibo-tb-right" aria-hidden="true">
          <span className="ibo-tbi" title="Meet Now">
            <Fl n="video_20_regular" s={18} />
          </span>
          <span className="ibo-tbi" title="My Day">
            <Fl n="calendar_ltr_20_regular" s={18} />
          </span>
          <span className="ibo-tbi" title="Settings">
            <Fl n="settings_20_regular" s={18} />
          </span>
        </div>
        <WinCaps />
      </div>
      <div className="ibo-body">
        <nav className="ibo-rail" aria-label="Apps">
          <span className="ibo-rail-btn" data-active="true" title="Mail">
            <Fl n="mail_24_color" s={24} />
          </span>
          <span className="ibo-rail-btn" title="Calendar">
            <Fl n="calendar_24_color" s={24} />
          </span>
          <span className="ibo-rail-btn" title="People">
            <Fl n="people_24_color" s={24} />
          </span>
          <span className="ibo-rail-btn" title="Groups">
            <Fl n="people_team_24_color" s={24} />
          </span>
          <span className="ibo-rail-btn" title="To Do">
            <Fl n="checkmark_circle_24_color" s={24} />
          </span>
          <span className="ibo-rail-btn" title="OneDrive">
            <Fl n="cloud_24_color" s={24} />
          </span>
          <span className="ibo-rail-btn" title="More apps">
            <Fl n="apps_24_regular" s={22} />
          </span>
        </nav>
        <div className="ibo-main">
          <div className="ibo-tabs" role="tablist">
            <button type="button" className="ibo-ibtn" aria-label={view.pane ? "Hide navigation pane" : "Show navigation pane"} title={view.pane ? "Hide navigation pane" : "Show navigation pane"} onClick={() => setView({ pane: !view.pane })}>
              <Fl n="navigation_20_regular" s={20} />
            </button>
            <span className="ibo-tab" data-active="true" role="tab" aria-selected="true">
              Home
            </span>
            <span className="ibo-tab" role="tab" aria-selected="false">
              View
            </span>
            <span className="ibo-tab" role="tab" aria-selected="false">
              Help
            </span>
          </div>
          <div className="ibo-ribbon">
            <span className="ibo-newmail" data-sim-label="New mail">
              <span className="ibo-newmail-main">
                <Fl n="mail_add_20_regular" s={20} />
                <span>New mail</span>
              </span>
              <span className="ibo-newmail-chev">
                <Fl n="chevron_down_12_regular" s={12} />
              </span>
            </span>
            <i className="ibo-rb-sep" />
            <Rb icon="delete_20_regular" label="Delete" off={!open} k="delete" />
            <Rb icon="archive_20_regular" label="Archive" off={!open} k="archive" />
            <span className="ibo-menuwrap" data-ibo-menu="">
              <button type="button" className="ibo-rb" data-k="report" disabled={!open} aria-haspopup="menu" aria-expanded={menu === "report"} data-open={menu === "report"} title="Report" onClick={() => setMenu(menu === "report" ? null : "report")}>
                <span className="ibo-rb-ico ibo-red">
                  <Fl n="shield_error_20_regular" s={20} />
                </span>
                <span className="ibo-rb-label">Report</span>
                <Fl n="chevron_down_12_regular" s={12} />
              </button>
              {menu === "report" && (
                <div className="ibo-menu" role="menu">
                  <button type="button" role="menuitem" className="ibo-mi" onClick={() => report("phishing")}>
                    <span className="ibo-red">
                      <Fl n="shield_error_20_regular" s={20} />
                    </span>
                    Report phishing
                  </button>
                  <button type="button" role="menuitem" className="ibo-mi" onClick={() => report("junk")}>
                    <span className="ibo-amber">
                      <Fl n="prohibited_20_regular" s={20} />
                    </span>
                    Report junk
                  </button>
                </div>
              )}
            </span>
            <Rb icon="broom_20_regular" label="Sweep" off={!open} k="sweep" />
            <Rb icon="folder_arrow_right_20_regular" label="Move to" off={!open} k="move" chev />
            <i className="ibo-rb-sep" />
            <Rb icon="arrow_reply_20_regular" label="Reply" off={!open} k="reply" tint="purple" />
            <Rb icon="arrow_reply_all_20_regular" label="Reply all" off={!open} k="replyall" tint="purple" />
            <Rb icon="arrow_forward_20_regular" label="Forward" off={!open} k="forward" tint="blue" />
            <i className="ibo-rb-sep" />
            <Rb icon="mail_read_20_regular" label="Read / Unread" off={!open} k="read" />
            <Rb icon="flag_20_regular" label="Flag / Unflag" off={!open} k="flag" tint="red" />
            <span className="ibo-rb ibo-rb-more" title="More options">
              <Fl n="more_horizontal_20_regular" s={20} />
            </span>
          </div>
          {/* On a window as narrow as a phone, one pane at a time (outlook.css):
              the open message with a back arrow to the list, or the list. */}
          <div className="ibo-panes" data-pane={view.pane} data-show={open ? "read" : "list"}>
            {view.pane && (
              <div className="ibo-folders" role="navigation" aria-label="Folders">
                <div className="ibo-fp-head">
                  <Fl n="chevron_down_12_regular" s={12} />
                  Favourites
                </div>
                <FolderRow f="inbox" name="Inbox" icon="mail_inbox_20_regular" active={false} n={count("inbox")} onClick={() => pick("inbox")} />
                <FolderRow f="sent" name="Sent Items" icon="send_20_regular" active={false} n={0} />
                <div className="ibo-fp-head" title={me.address}>
                  <Fl n="chevron_down_12_regular" s={12} />
                  <span className="ibo-ellipsis">{me.address}</span>
                </div>
                {FOLDERS.map((f) => (
                  <FolderRow
                    key={f.id}
                    f={f.id}
                    name={f.name}
                    icon={f.icon}
                    active={view.folder === f.id}
                    n={f.id === "inbox" || f.id === "deleted" || f.id === "junk" ? count(f.id) : 0}
                    onClick={f.id === "inbox" || f.id === "deleted" || f.id === "junk" ? () => pick(f.id as Folder) : undefined}
                  />
                ))}
              </div>
            )}
            <section className="ibo-list" aria-label="Message list">
              <div className="ibo-list-head">
                {view.folder === "inbox" ? (
                  <span className="ibo-pivots">
                    <span className="ibo-pivot" data-active="true">
                      Focused
                    </span>
                    <span className="ibo-pivot">Other</span>
                  </span>
                ) : (
                  <span className="ibo-list-title">{folderName}</span>
                )}
                <span className="ibo-ibtn" style={{ marginLeft: "auto" }} title="Filter">
                  <Fl n="filter_20_regular" s={16} />
                </span>
              </div>
              <div className="ibo-list-scroll">
                {inFolder.length === 0 ? (
                  <div className="ibo-empty">
                    <EmptyArt />
                    <b>{view.folder === "inbox" ? "All done for the day" : "Nothing in this folder"}</b>
                    <span>{view.folder === "inbox" ? "Enjoy your empty inbox." : "Looks empty over here."}</span>
                  </div>
                ) : (
                  <>
                    <div className="ibo-group">
                      <Fl n="chevron_down_12_regular" s={10} />
                      Today
                    </div>
                    {inFolder.map((m) => (
                      <button
                        type="button"
                        key={m.i}
                        className="ibo-item"
                        data-unread={!read[m.i]}
                        data-selected={open?.i === m.i}
                        onClick={() => {
                          setView({ open: m.i });
                          onOpen(m.i);
                        }}
                      >
                        <Av name={m.from} seed={m.address} s={32} />
                        <span className="ibo-item-main">
                          <span className="ibo-item-from">{m.from}</span>
                          <span className="ibo-item-l2">
                            <span className="ibo-item-subject">{m.subject}</span>
                            <span className="ibo-item-time">{m.time}</span>
                          </span>
                          <span className="ibo-item-l3">{m.text}</span>
                        </span>
                      </button>
                    ))}
                  </>
                )}
              </div>
            </section>
            <section className="ibo-read" aria-label="Reading pane">
              {open && (
                <div className="ibo-back">
                  <button type="button" className="ibo-ibtn" aria-label={`Back to ${folderName}`} title={`Back to ${folderName}`} onClick={() => setView({ open: null })}>
                    <Fl n="arrow_forward_20_regular" s={20} style={{ transform: "scaleX(-1)" }} />
                  </button>
                  <span className="ibo-ellipsis">{folderName}</span>
                </div>
              )}
              {open ? (
                <Reading
                  m={open}
                  me={me}
                  today={today}
                  asButton={!!AS_BUTTON[open.i]}
                  junk={folderOf(open.i) === "junk"}
                  menuOpen={menu === "more"}
                  onMenu={() => setMenu(menu === "more" ? null : "more")}
                  onReport={report}
                  onLink={(href) => onLink(open.i, href)}
                  onStatus={setStatus}
                />
              ) : (
                <div className="ibo-read-empty">
                  <EmptyArt />
                  <b>Select an item to read</b>
                  <span>Nothing is selected</span>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
      {status && <div className="ibo-status">{status}</div>}
    </div>
  );
}

function Rb({ icon, label, off, k, chev, tint }: { icon: string; label: string; off: boolean; k: string; chev?: boolean; tint?: "purple" | "blue" | "red" }) {
  return (
    <button type="button" className="ibo-rb" data-k={k} disabled={off} title={label} aria-label={label}>
      <span className={`ibo-rb-ico${tint ? ` ibo-t-${tint}` : ""}`}>
        <Fl n={icon} s={20} />
      </span>
      <span className="ibo-rb-label">{label}</span>
      {chev && <Fl n="chevron_down_12_regular" s={12} />}
    </button>
  );
}

function FolderRow({ f, name, icon, active, n, onClick }: { f: string; name: string; icon: string; active: boolean; n: number; onClick?: () => void }) {
  return (
    <button type="button" className="ibo-fp-item" data-active={active} data-f={f} onClick={onClick}>
      <span className="ibo-fp-ico">
        <Fl n={icon} s={20} />
      </span>
      <span className="ibo-fp-name">{name}</span>
      {n > 0 && <span className="ibo-fp-count">{n}</span>}
    </button>
  );
}

/* ---------- the reading pane ---------- */

function Reading({
  m,
  me,
  today,
  asButton,
  junk,
  menuOpen,
  onMenu,
  onReport,
  onLink,
  onStatus,
}: {
  m: Msg;
  me: Learner;
  today: { day: string; date: string };
  asButton: boolean;
  junk: boolean;
  menuOpen: boolean;
  onMenu: () => void;
  onReport: (how: "phishing" | "junk") => void;
  onLink: (href: string) => void;
  onStatus: (s: string | null) => void;
}) {
  const [card, setCard] = useState(false);
  const [tip, setTip] = useState<{ href: string; x: number; y: number } | null>(null);
  const pane = useRef<HTMLDivElement>(null);
  const hoverT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const leaveT = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setCard(false);
    setTip(null);
    onStatus(null);
  }, [m.i]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!card) return;
    const away = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest?.(".ibo-pcard, .ibo-person")) setCard(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setCard(false);
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("keydown", esc);
    };
  }, [card]);

  const enterName = () => {
    if (leaveT.current) clearTimeout(leaveT.current);
    hoverT.current = setTimeout(() => setCard(true), 450);
  };
  const leaveName = () => {
    if (hoverT.current) clearTimeout(hoverT.current);
    leaveT.current = setTimeout(() => setCard(false), 400);
  };
  const keepCard = () => leaveT.current && clearTimeout(leaveT.current);
  /* A tap or click opens the card at once and keeps it: on a touch screen
   * the pointer leaves before the click, and that pending close must not
   * land after it. */
  const openCard = () => {
    if (hoverT.current) clearTimeout(hoverT.current);
    if (leaveT.current) clearTimeout(leaveT.current);
    setCard(true);
  };

  const linkProps = (href: string) => ({
    href,
    onPointerEnter: (e: React.PointerEvent<HTMLElement>) => {
      const r = e.currentTarget.getBoundingClientRect();
      const p = pane.current!.getBoundingClientRect();
      setTip({ href, x: r.left - p.left + pane.current!.scrollLeft, y: r.bottom - p.top + pane.current!.scrollTop + 6 });
      onStatus(href);
    },
    onPointerLeave: () => {
      setTip(null);
      onStatus(null);
    },
    onClick: (e: React.MouseEvent) => {
      e.preventDefault();
      onLink(href);
    },
    onAuxClick: (e: React.MouseEvent) => e.preventDefault(),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    draggable: false,
  });

  let body: ReactNode;
  const link = m.link;
  if (m.i === 3 && link && m.file) {
    /* A file-share notification: the file, then the button. */
    body = (
      <div className="ibo-share">
        <p>{m.text}</p>
        <a className="ibo-sharefile" {...linkProps(link.href)}>
          <PdfFile s={36} />
          <span>{m.file}</span>
        </a>
        <a className="ibo-mailbtn" data-tone="ms" {...linkProps(link.href)}>
          {link.label}
        </a>
      </div>
    );
  } else {
    body = (
      <>
        <p>{m.text}</p>
        {link &&
          (asButton ? (
            <p>
              <a className="ibo-mailbtn" {...linkProps(link.href)}>
                {link.label}
              </a>
            </p>
          ) : (
            <p>
              <a className="ibo-link" {...linkProps(link.href)}>
                {link.label}
              </a>
            </p>
          ))}
      </>
    );
  }

  return (
    <div className="ibo-read-scroll" ref={pane}>
      <div className="ibo-read-subject">
        <h1>{m.subject}</h1>
      </div>
      <article className="ibo-card">
        {junk && (
          <div className="ibo-banner">
            <Fl n="info_20_regular" s={16} />
            <span>You marked this message as junk. We&apos;ll delete it after 30 days.</span>
            <span className="ibo-btn ibo-btn-sm">It&apos;s not junk</span>
          </div>
        )}
        <header className="ibo-card-head">
          <Av name={m.from} seed={m.address} s={40} />
          <div className="ibo-card-who">
            <div className="ibo-card-from">
              <button type="button" className="ibo-person" onPointerEnter={enterName} onPointerLeave={leaveName} onClick={openCard}>
                {m.from}
              </button>
              <span className="ibo-addr">&lt;{m.address}&gt;</span>
            </div>
            <div className="ibo-card-to">
              To: <span className="ibo-to">{me.name}</span>
            </div>
            {card && (
              <div className="ibo-pcard" role="dialog" aria-label={`Contact card for ${m.from}`} onPointerEnter={keepCard} onPointerLeave={leaveName}>
                <div className="ibo-pcard-top">
                  <Av name={m.from} seed={m.address} s={56} />
                  <div className="ibo-pcard-who">
                    <b>{m.from}</b>
                    <span className="ibo-ellipsis">{m.address}</span>
                  </div>
                </div>
                <div className="ibo-pcard-acts">
                  <span title="Send email">
                    <Fl n="mail_20_regular" s={20} />
                  </span>
                  <span title="Chat">
                    <Fl n="chat_20_regular" s={20} />
                  </span>
                  <span title="Call">
                    <Fl n="call_20_regular" s={20} />
                  </span>
                  <span title="More options">
                    <Fl n="more_horizontal_20_regular" s={20} />
                  </span>
                </div>
                <div className="ibo-pcard-sec">
                  <b>Contact</b>
                  <div className="ibo-pcard-row">
                    <Fl n="mail_20_regular" s={16} />
                    <span>
                      <small>Email</small>
                      <span className="ibo-pcard-mail">{m.address}</span>
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="ibo-card-side">
            <span className="ibo-card-acts">
              <span className="ibo-ibtn" title="React">
                <Fl n="emoji_20_regular" s={20} />
              </span>
              <span className="ibo-ibtn ibo-t-purple" title="Reply">
                <Fl n="arrow_reply_20_regular" s={20} />
              </span>
              <span className="ibo-ibtn ibo-t-purple" title="Reply all">
                <Fl n="arrow_reply_all_20_regular" s={20} />
              </span>
              <span className="ibo-ibtn ibo-t-blue" title="Forward">
                <Fl n="arrow_forward_20_regular" s={20} />
              </span>
              <span className="ibo-menuwrap" data-ibo-menu="">
                <button type="button" className="ibo-ibtn" title="More actions" aria-label="More actions" aria-haspopup="menu" aria-expanded={menuOpen} onClick={onMenu}>
                  <Fl n="more_horizontal_20_regular" s={20} />
                </button>
                {menuOpen && <MoreMenu onReport={onReport} />}
              </span>
            </span>
            <span className="ibo-card-time">
              {today.day} {today.date} {m.time}
            </span>
          </div>
        </header>
        <div className="ibo-body-text">{body}</div>
        <div className="ibo-card-foot">
          <span className="ibo-btn">
            <span className="ibo-t-purple">
              <Fl n="arrow_reply_20_regular" s={16} />
            </span>
            Reply
          </span>
          <span className="ibo-btn">
            <span className="ibo-t-purple">
              <Fl n="arrow_reply_all_20_regular" s={16} />
            </span>
            Reply all
          </span>
          <span className="ibo-btn">
            <span className="ibo-t-blue">
              <Fl n="arrow_forward_20_regular" s={16} />
            </span>
            Forward
          </span>
        </div>
      </article>
      {tip && (
        <div className="ibo-tip" role="tooltip" style={{ left: Math.max(12, tip.x), top: tip.y }}>
          {tip.href}
        </div>
      )}
    </div>
  );
}

function MoreMenu({ onReport }: { onReport: (how: "phishing" | "junk") => void }) {
  const [sub, setSub] = useState(false);
  /* Report's submenu is placed beside the menu, whole and on top of the
   * email list, not clipped by the reading pane (flyout.ts). */
  const flyout = useFlyout(sub);
  return (
    <div className="ibo-menu ibo-menu-right" role="menu">
      <span className="ibo-mi" aria-disabled="true">
        <Fl n="arrow_reply_20_regular" s={20} />
        Reply
      </span>
      <span className="ibo-mi" aria-disabled="true">
        <Fl n="arrow_reply_all_20_regular" s={20} />
        Reply all
      </span>
      <span className="ibo-mi" aria-disabled="true">
        <Fl n="arrow_forward_20_regular" s={20} />
        Forward
      </span>
      <i className="ibo-mi-sep" />
      <span className="ibo-mi" aria-disabled="true">
        <Fl n="delete_20_regular" s={20} />
        Delete
      </span>
      <span className="ibo-mi" aria-disabled="true">
        <Fl n="mail_unread_20_regular" s={20} />
        Mark as unread
      </span>
      <span className="ibo-mi" aria-disabled="true">
        <Fl n="flag_20_regular" s={20} />
        Flag
      </span>
      <i className="ibo-mi-sep" />
      <span className="ibo-mi-wrap" ref={flyout.row} onPointerEnter={() => setSub(true)} onPointerLeave={() => setSub(false)}>
        <button type="button" role="menuitem" className="ibo-mi" aria-haspopup="menu" aria-expanded={sub} onClick={() => setSub(!sub)}>
          <span className="ibo-red">
            <Fl n="shield_error_20_regular" s={20} />
          </span>
          Report
          <Fl n="chevron_right_12_regular" s={12} className="ibo-mi-chev" />
        </button>
        {sub && (
          <div className="ibo-menu ibo-submenu" role="menu" ref={flyout.fly} style={flyout.style}>
            <button type="button" role="menuitem" className="ibo-mi" onClick={() => onReport("phishing")}>
              <span className="ibo-red">
                <Fl n="shield_error_20_regular" s={20} />
              </span>
              Report phishing
            </button>
            <button type="button" role="menuitem" className="ibo-mi" onClick={() => onReport("junk")}>
              <span className="ibo-amber">
                <Fl n="prohibited_20_regular" s={20} />
              </span>
              Report junk
            </button>
          </div>
        )}
      </span>
      <span className="ibo-mi" aria-disabled="true">
        <Fl n="print_20_regular" s={20} />
        Print
      </span>
    </div>
  );
}

function EmptyArt() {
  return (
    <svg width="120" height="90" viewBox="0 0 120 90" aria-hidden="true">
      <ellipse cx="60" cy="80" rx="42" ry="5" fill="#E8EEF6" />
      <rect x="22" y="20" width="76" height="52" rx="6" fill="#fff" stroke="#B4CBE6" strokeWidth="2" />
      <path d="M24 24l36 26 36-26" fill="none" stroke="#B4CBE6" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="92" cy="22" r="10" fill="#0F6CBD" />
      <path d="M87.5 22.3l3 3 5.5-6" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

