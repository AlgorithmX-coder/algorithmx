"use client";

/* The new Outlook for Windows as a props-driven surface, built on the
 * approved inbox Outlook (app/corporate-v2/inbox/Outlook.tsx): the same
 * title bar, app rail, tabs, simplified ribbon, panes and classes, so the
 * two cannot drift apart. It adds what the rollout needs (O1, D1):
 *
 *  - Mail: any folder (Inbox, Sent Items...), a message open in the reading
 *    pane with the full profile card, or a draft being written there.
 *  - A draft popped out into its own window.
 *  - People: the company directory, searched from the title bar.
 *
 * Content, and every decision, come from the caller. */

import "@/app/corporate-v2/inbox/outlook.css";
import "./outlook-x.css";
import "./outlook-copilot.css";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { WinCaps } from "@/app/corporate-v2/inbox/Desktop";
import { AppIcon } from "@/app/corporate-v2/inbox/icons";
import type { ToolId } from "@/app/corporate-v2/shell/Workstation";
import { Av, bodyText } from "./bits";
import { Compose } from "./Compose";
import { CopilotPane, CopilotRibbonButton } from "./Copilot";
import { Fx } from "./icons";
import { PeopleFolders, PeopleList, PersonDetails } from "./People";
import { Reading, ReportItems, type CardState } from "./Reading";
import { paneInFront } from "./onePane";
import { useListSplit } from "./listSplit";
import type { ComposeDraft, ComposeHandlers, MailFolder, MailItem, OutlookCopilot, Person, ReportHow } from "./types";

const FOLDERS: { id: MailFolder; name: string; icon: string }[] = [
  { id: "inbox", name: "Inbox", icon: "mail_inbox_20_regular" },
  { id: "drafts", name: "Drafts", icon: "drafts_20_regular" },
  { id: "sent", name: "Sent Items", icon: "send_20_regular" },
  { id: "deleted", name: "Deleted Items", icon: "delete_20_regular" },
  { id: "junk", name: "Junk Email", icon: "mail_prohibited_20_regular" },
  { id: "archive", name: "Archive", icon: "archive_20_regular" },
];

export type OutlookModule = "mail" | "people";

export type OutlookSurfaceProps = {
  /** The learner's own mailbox. */
  me: Person;
  module: OutlookModule;
  onModule?: (m: OutlookModule) => void;

  /* ---------- mail ---------- */
  folder?: MailFolder;
  onFolder?: (f: MailFolder) => void;
  /** Unread counts beside folder names. */
  counts?: Partial<Record<MailFolder, number>>;
  /** The messages in the folder shown, newest first. */
  items?: MailItem[];
  openId?: string | null;
  onOpen?: (id: string) => void;
  /** Everyone whose profile card can open from a message. */
  people?: Person[];
  /** A profile card open from the start (for review). */
  initialCard?: CardState;
  onCard?: (address: string, full: boolean) => void;
  onAttachment?: (id: string) => void;
  /** Report > Report phishing or Report junk, from the ribbon or the
   * message's More actions, on the open message. Moving it to Deleted Items
   * or Junk Email is the caller's (pass the folder's items). */
  onReport?: (id: string, how: ReportHow) => void;
  /** A link or button in the open message was clicked. Nothing opens. */
  onLink?: (id: string, href: string) => void;
  /** New mail on the Home ribbon. */
  onNewMail?: () => void;
  /** A draft in the reading pane ("inline") or in its own window ("popped"). */
  compose?: {
    draft: ComposeDraft;
    where: "inline" | "popped";
    initialMenu?: boolean;
    collapseAfter?: number;
    expandMore?: boolean;
    /** A reply: the message replied to, quoted under the body. */
    quoted?: MailItem;
  } | null;
  composeHandlers?: ComposeHandlers;

  /* ---------- O2: Copilot ---------- */
  /** The learner's AI tool. Copilot's buttons, boxes and pane appear only
   * when this is "copilot"; for any other tool Outlook shows none of them. */
  tool?: ToolId;
  /** What Copilot shows and the callbacks for it (used only with tool
   * "copilot"). */
  copilot?: OutlookCopilot;

  /* ---------- people ---------- */
  directory?: Person[];
  query?: string;
  onQuery?: (q: string) => void;
  selected?: string | null;
  onSelect?: (address: string) => void;
  onCall?: (number: string, p?: Person) => void;
  onEmail?: (p: Person) => void;
};

export function OutlookSurface(props: OutlookSurfaceProps) {
  const { me, module, folder = "inbox", items = [], compose } = props;
  const root = useRef<HTMLDivElement>(null);
  const [pane, setPane] = useState(true);
  const panesRef = useRef<HTMLDivElement>(null);
  const split = useListSplit(panesRef);
  /* New Outlook folds the folder pane away when its window is narrow. */
  useLayoutEffect(() => {
    const w = root.current?.clientWidth ?? 1200;
    if (w < 1000) setPane(false);
  }, []);
  /* Copilot (O2), only when it is the learner's tool. */
  const cp = props.tool === "copilot" ? props.copilot ?? {} : null;
  const cpPane = cp?.pane ?? null;
  /* Opening the Copilot pane on a window this size folds the folder pane
   * away, as new Outlook does when the panes run out of room. */
  const cpOpen = !!cpPane;
  useLayoutEffect(() => {
    if (cpOpen && (root.current?.clientWidth ?? 1400) < 1300) setPane(false);
  }, [cpOpen]);

  const inline = compose?.where === "inline" ? compose : null;
  const popped = compose?.where === "popped" ? compose : null;
  const open = props.openId ? items.find((m) => m.id === props.openId) ?? null : null;
  const folderName = FOLDERS.find((f) => f.id === folder)?.name ?? "Inbox";
  const people = props.directory ?? [];
  const chosen = module === "people" ? people.find((p) => p.address === props.selected) ?? null : null;

  /* Report's menu (ribbon) and the message's More actions, as the approved
   * inbox Outlook has them; and the status line for a hovered link. */
  const [menu, setMenu] = useState<null | "report" | "more">(null);
  const [status, setStatus] = useState<string | null>(null);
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
  const openKey = open?.id ?? null;
  useEffect(() => {
    setMenu(null);
    setStatus(null);
  }, [openKey, module, folder]);
  const report = (how: ReportHow) => {
    setMenu(null);
    if (open) props.onReport?.(open.id, how);
  };
  /* A window as narrow as a phone shows one pane at a time, as Outlook's
   * phone app does: the open message or reply fills the width, and its back
   * arrow returns to the list. The CSS decides by width (outlook-x.css);
   * this says which pane is the one in front. The back arrow holds for
   * the message or reply it was pressed on; another one comes to the
   * front. */
  const readKey = inline ? "compose" : `mail:${openKey ?? ""}`;
  const [listAt, setListAt] = useState<string | null>(null);
  const front = paneInFront({ reading: !!(inline || open), toList: listAt === readKey });
  const openFromList = (id: string) => {
    setListAt(null);
    props.onOpen?.(id);
  };

  const cpButton = (drafting: boolean) =>
    cp ? <CopilotRibbonButton paneOpen={cpOpen} canDraft={drafting} onPane={cp.onPane} onDraft={cp.draftHandlers?.onOpen} /> : null;
  const cpCompose = cp ? { draft: cp.draft, handlers: cp.draftHandlers, helpMeWrite: cp.helpMeWrite } : undefined;

  let ribbon: ReactNode;
  let tabs: ReactNode;
  if (module === "people") {
    tabs = <Tabs names={["Home", "View", "Help"]} active="Home" />;
    ribbon = <PeopleRibbon on={!!chosen} />;
  } else if (inline) {
    tabs = <Tabs names={["Home", "View", "Help"]} extra={["Message", "Insert", "Format text", "Draw", "Options"]} active="Message" />;
    ribbon = <MessageRibbon end={cpButton(true)} />;
  } else {
    tabs = <Tabs names={["Home", "View", "Help"]} active="Home" />;
    ribbon = <HomeRibbon open={!!open} reportMenu={menu === "report"} onReportMenu={() => setMenu(menu === "report" ? null : "report")} onReport={report} onNewMail={props.onNewMail} end={cpButton(false)} />;
  }

  return (
    <div className="ibo olx" ref={root} data-cp-pane={cpOpen || undefined}>
      <div className="ibo-titlebar">
        <div className="ibo-tb-left">
          <AppIcon app="outlook" s={16} />
          <span>Outlook</span>
        </div>
        <label className="ibo-search olx-search" data-filled={!!props.query}>
          <Fx n="search_20_regular" s={16} />
          {module === "people" ? (
            <input value={props.query ?? ""} placeholder="Search" aria-label="Search" spellCheck={false} onChange={(e) => props.onQuery?.(e.target.value)} />
          ) : (
            <span>Search</span>
          )}
        </label>
        <div className="ibo-tb-right" aria-hidden="true">
          <span className="ibo-tbi" title="Meet Now">
            <Fx n="video_20_regular" s={18} />
          </span>
          <span className="ibo-tbi" title="My Day">
            <Fx n="calendar_ltr_20_regular" s={18} />
          </span>
          <span className="ibo-tbi" title="Settings">
            <Fx n="settings_20_regular" s={18} />
          </span>
        </div>
        <WinCaps />
      </div>
      <div className="ibo-body">
        <nav className="ibo-rail" aria-label="Apps">
          <button type="button" className="ibo-rail-btn olx-rail" data-active={module === "mail"} title="Mail" onClick={() => props.onModule?.("mail")}>
            <Fx n="mail_24_color" s={24} />
          </button>
          <span className="ibo-rail-btn" title="Calendar">
            <Fx n="calendar_24_color" s={24} />
          </span>
          <button type="button" className="ibo-rail-btn olx-rail" data-active={module === "people"} title="People" onClick={() => props.onModule?.("people")}>
            <Fx n="people_24_color" s={24} />
          </button>
          <span className="ibo-rail-btn" title="Groups">
            <Fx n="people_team_24_color" s={24} />
          </span>
          <span className="ibo-rail-btn" title="To Do">
            <Fx n="checkmark_circle_24_color" s={24} />
          </span>
          <span className="ibo-rail-btn" title="OneDrive">
            <Fx n="cloud_24_color" s={24} />
          </span>
          <span className="ibo-rail-btn" title="More apps">
            <Fx n="apps_24_regular" s={22} />
          </span>
        </nav>
        <div className="ibo-main">
          <div className="ibo-tabs" role="tablist">
            <button type="button" className="ibo-ibtn" aria-label={pane ? "Hide navigation pane" : "Show navigation pane"} title={pane ? "Hide navigation pane" : "Show navigation pane"} onClick={() => setPane(!pane)}>
              <Fx n="navigation_20_regular" s={20} />
            </button>
            {tabs}
          </div>
          <div className="ibo-ribbon">{ribbon}</div>
          <div
            ref={panesRef}
            className="ibo-panes"
            data-pane={pane}
            data-show={module === "mail" ? front : undefined}
            data-listw={module === "mail" && split.width !== null ? "" : undefined}
            style={module === "mail" && split.width !== null ? ({ "--olx-list-w": `${split.width}px` } as CSSProperties) : undefined}
          >
            {module === "people" ? (
              <>
                {pane && <PeopleFolders count={people.length} />}
                <PeopleList people={people} selected={props.selected} query={props.query ?? ""} onSelect={props.onSelect} />
                <PersonDetails p={chosen} onCall={(n, p) => props.onCall?.(n, p)} onEmail={props.onEmail} />
              </>
            ) : (
              <>
                {pane && (
                  <div className="ibo-folders" role="navigation" aria-label="Folders">
                    <div className="ibo-fp-head">
                      <Fx n="chevron_down_12_regular" s={12} />
                      Favourites
                    </div>
                    <FolderRow f="inbox" name="Inbox" icon="mail_inbox_20_regular" active={false} n={props.counts?.inbox ?? 0} onClick={() => props.onFolder?.("inbox")} />
                    <FolderRow f="sent" name="Sent Items" icon="send_20_regular" active={false} n={0} onClick={() => props.onFolder?.("sent")} />
                    <div className="ibo-fp-head" title={me.address}>
                      <Fx n="chevron_down_12_regular" s={12} />
                      <span className="ibo-ellipsis">{me.address}</span>
                    </div>
                    {FOLDERS.map((f) => (
                      <FolderRow key={f.id} f={f.id} name={f.name} icon={f.icon} active={folder === f.id} n={props.counts?.[f.id] ?? 0} onClick={() => props.onFolder?.(f.id)} />
                    ))}
                  </div>
                )}
                <MessageList items={items} folder={folder} folderName={folderName} openId={inline ? null : open?.id ?? null} onOpen={openFromList} />
                <div className="olx-split" {...split.handle} />
                <section className="ibo-read" aria-label="Reading pane">
                  {(inline || open) && (
                    <div className="olx-back">
                      <button type="button" className="ibo-ibtn" aria-label={`Back to ${folderName}`} title={`Back to ${folderName}`} onClick={() => setListAt(readKey)}>
                        <Fx n="arrow_left_20_regular" s={20} />
                      </button>
                      <span className="ibo-ellipsis">{folderName}</span>
                    </div>
                  )}
                  {inline ? (
                    <Compose
                      draft={inline.draft}
                      handlers={props.composeHandlers}
                      initialMenu={inline.initialMenu}
                      collapseAfter={inline.collapseAfter}
                      expandMore={inline.expandMore}
                      copilot={cpCompose}
                      quoted={inline.quoted}
                    />
                  ) : open ? (
                    <Reading
                      key={open.id}
                      m={open}
                      people={[me, ...(props.people ?? [])]}
                      initialCard={props.initialCard}
                      onCard={props.onCard}
                      onAttachment={props.onAttachment}
                      onCall={(n) => props.onCall?.(n)}
                      junk={folder === "junk"}
                      menuOpen={menu === "more"}
                      onMenu={() => setMenu(menu === "more" ? null : "more")}
                      onReport={report}
                      onLink={(href) => props.onLink?.(open.id, href)}
                      onStatus={setStatus}
                      copilot={cp ?? undefined}
                    />
                  ) : (
                    <div className="ibo-read-empty">
                      <EmptyArt />
                      <b>Select an item to read</b>
                      <span>Nothing is selected</span>
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        </div>
        {cpPane && <CopilotPane p={cpPane} onClose={() => cp?.onPane?.(false)} />}
      </div>
      {popped && (
        <div className="olx-popwin" role="dialog" aria-label={popped.draft.subject || "Untitled"}>
          <div className="ibo-titlebar olx-pop-title">
            <div className="ibo-tb-left">
              <AppIcon app="outlook" s={16} />
              <span className="ibo-ellipsis">{popped.draft.subject || "(No subject)"}</span>
            </div>
            <WinCaps />
          </div>
          <div className="ibo-tabs olx-pop-tabs" role="tablist">
            <Tabs names={[]} extra={["Message", "Insert", "Format text", "Draw", "Options"]} active="Message" />
          </div>
          <div className="ibo-ribbon olx-pop-ribbon">
            <MessageRibbon end={cpButton(true)} />
          </div>
          <div className="olx-pop-body">
            <Compose
              draft={popped.draft}
              handlers={props.composeHandlers}
              popped
              initialMenu={popped.initialMenu}
              collapseAfter={popped.collapseAfter}
              expandMore={popped.expandMore}
              copilot={cpCompose}
              quoted={popped.quoted}
            />
          </div>
        </div>
      )}
      {status && <div className="ibo-status">{status}</div>}
    </div>
  );
}

function Tabs({ names, extra = [], active }: { names: string[]; extra?: string[]; active: string }) {
  return (
    <>
      {[...names, ...extra].map((n) => (
        <span key={n} className="ibo-tab" data-active={n === active} data-ctx={extra.includes(n) || undefined} role="tab" aria-selected={n === active}>
          {n}
        </span>
      ))}
    </>
  );
}

function FolderRow({ f, name, icon, active, n, onClick }: { f: string; name: string; icon: string; active: boolean; n: number; onClick?: () => void }) {
  return (
    <button type="button" className="ibo-fp-item" data-active={active} data-f={f} onClick={onClick}>
      <span className="ibo-fp-ico">
        <Fx n={icon} s={20} />
      </span>
      <span className="ibo-fp-name">{name}</span>
      {n > 0 && <span className="ibo-fp-count">{n}</span>}
    </button>
  );
}

function MessageList({ items, folder, folderName, openId, onOpen }: { items: MailItem[]; folder: MailFolder; folderName: string; openId: string | null; onOpen?: (id: string) => void }) {
  const sent = folder === "sent" || folder === "drafts";
  return (
    <section className="ibo-list" aria-label="Message list">
      <div className="ibo-list-head">
        {folder === "inbox" ? (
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
          <Fx n="filter_20_regular" s={16} />
        </span>
      </div>
      <div className="ibo-list-scroll">
        {items.length === 0 ? (
          <div className="ibo-empty">
            <EmptyArt />
            <b>{folder === "inbox" ? "All done for the day" : "Nothing in this folder"}</b>
            <span>{folder === "inbox" ? "Enjoy your empty inbox." : "Looks empty over here."}</span>
          </div>
        ) : (
          <>
            {items.map((m, i) => {
              const group = m.group ?? "Today";
              const head =
                i === 0 || (items[i - 1].group ?? "Today") !== group ? (
                  <div className="ibo-group" key={`g-${m.id}`}>
                    <Fx n="chevron_down_12_regular" s={10} />
                    {group}
                  </div>
                ) : null;
              /* Sent Items lists who it went to; every other folder, who it
               * came from. */
              const who = sent ? m.to.map((r) => r.name || r.address).join("; ") : m.from.name;
              const seed = sent ? m.to[0]?.address ?? m.from.address : m.from.address;
              return [
                head,
                <button type="button" key={m.id} className="ibo-item" data-unread={!!m.unread} data-selected={openId === m.id} onClick={() => onOpen?.(m.id)}>
                  <Av name={who} seed={seed} s={32} />
                  <span className="ibo-item-main">
                    <span className="ibo-item-from">{who}</span>
                    <span className="ibo-item-l2">
                      <span className="ibo-item-subject">
                        {m.attachments?.length ? <Fx n="attach_20_regular" s={14} className="olx-clip" /> : null}
                        {m.subject}
                      </span>
                      <span className="ibo-item-time">{m.time}</span>
                    </span>
                    <span className="ibo-item-l3">{bodyText(m.body)}</span>
                  </span>
                </button>,
              ];
            })}
          </>
        )}
      </div>
    </section>
  );
}

/* ---------- ribbons ---------- */

function Rb({ icon, label, k, off, chev, tint, hide }: { icon: string; label: string; k: string; off?: boolean; chev?: boolean; tint?: "purple" | "blue" | "red"; hide?: boolean }) {
  return (
    <button type="button" className="ibo-rb" data-k={k} disabled={off} title={label} aria-label={label}>
      <span className={`ibo-rb-ico${tint ? ` ibo-t-${tint}` : ""}`}>
        <Fx n={icon} s={20} />
      </span>
      {!hide && <span className="ibo-rb-label">{label}</span>}
      {chev && <Fx n="chevron_down_12_regular" s={12} />}
    </button>
  );
}

/** Home, as in the approved inbox Outlook. */
function HomeRibbon({
  open,
  reportMenu,
  onReportMenu,
  onReport,
  onNewMail,
  end,
}: {
  open: boolean;
  reportMenu: boolean;
  onReportMenu: () => void;
  onReport: (how: ReportHow) => void;
  onNewMail?: () => void;
  /** Drawn at the ribbon's right end (Copilot, when it is the tool). */
  end?: ReactNode;
}) {
  return (
    <>
      <span className="ibo-newmail">
        <span
          className="ibo-newmail-main"
          role={onNewMail ? "button" : undefined}
          tabIndex={onNewMail ? 0 : undefined}
          style={onNewMail ? { cursor: "pointer" } : undefined}
          onClick={onNewMail}
          onKeyDown={(e) => {
            if (onNewMail && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              onNewMail();
            }
          }}
        >
          <Fx n="mail_add_20_regular" s={20} />
          <span>New mail</span>
        </span>
        <span className="ibo-newmail-chev">
          <Fx n="chevron_down_12_regular" s={12} />
        </span>
      </span>
      <i className="ibo-rb-sep" />
      <Rb icon="delete_20_regular" label="Delete" off={!open} k="delete" />
      <Rb icon="archive_20_regular" label="Archive" off={!open} k="archive" />
      <span className="ibo-menuwrap" data-ibo-menu="">
        <button type="button" className="ibo-rb" data-k="report" disabled={!open} aria-haspopup="menu" aria-expanded={reportMenu} data-open={reportMenu} title="Report" onClick={onReportMenu}>
          <span className="ibo-rb-ico ibo-red">
            <Fx n="shield_error_20_regular" s={20} />
          </span>
          <span className="ibo-rb-label">Report</span>
          <Fx n="chevron_down_12_regular" s={12} />
        </button>
        {reportMenu && open && (
          <div className="ibo-menu" role="menu">
            <ReportItems onReport={onReport} />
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
        <Fx n="more_horizontal_20_regular" s={20} />
      </span>
      {end}
    </>
  );
}

/** Message, the tab Outlook switches to while a draft is open. */
function MessageRibbon({ end }: { end?: ReactNode }) {
  return (
    <>
      <span className="ibo-rb olx-split" data-k="paste" title="Paste">
        <span className="ibo-rb-ico">
          <Fx n="clipboard_paste_20_regular" s={20} />
        </span>
        <Fx n="chevron_down_12_regular" s={12} />
      </span>
      <i className="ibo-rb-sep" />
      <span className="olx-combo" data-k="font" title="Font">
        Aptos
        <Fx n="chevron_down_12_regular" s={12} />
      </span>
      <span className="olx-combo olx-combo-sm" data-k="size" title="Font size">
        12
        <Fx n="chevron_down_12_regular" s={12} />
      </span>
      <Rb icon="text_bold_20_regular" label="Bold" k="b" hide />
      <Rb icon="text_italic_20_regular" label="Italic" k="i" hide />
      <Rb icon="text_underline_20_regular" label="Underline" k="u" hide />
      <Rb icon="highlight_20_regular" label="Highlight" k="hl" hide chev />
      <Rb icon="text_color_20_regular" label="Font colour" k="fc" hide chev />
      <Rb icon="text_bullet_list_ltr_20_regular" label="Bullets" k="bul" hide />
      <Rb icon="text_number_list_ltr_20_regular" label="Numbering" k="num" hide />
      <i className="ibo-rb-sep" />
      <Rb icon="attach_20_regular" label="Attach file" k="attach" chev />
      <Rb icon="link_20_regular" label="Link" k="link" />
      <Rb icon="signature_20_regular" label="Signature" k="sig" chev />
      <i className="ibo-rb-sep" />
      <Rb icon="mic_20_regular" label="Dictate" k="dictate" chev />
      <span className="ibo-rb ibo-rb-more" title="More options">
        <Fx n="more_horizontal_20_regular" s={20} />
      </span>
      {end}
    </>
  );
}

/** Home in People. */
function PeopleRibbon({ on }: { on: boolean }) {
  return (
    <>
      <span className="ibo-newmail">
        <span className="ibo-newmail-main">
          <Fx n="person_add_20_regular" s={20} />
          <span>New contact</span>
        </span>
        <span className="ibo-newmail-chev">
          <Fx n="chevron_down_12_regular" s={12} />
        </span>
      </span>
      <i className="ibo-rb-sep" />
      <Rb icon="star_20_regular" label="Add to Favourites" off={!on} k="fav" />
      <Rb icon="edit_20_regular" label="Edit" off={!on} k="edit" />
      <Rb icon="delete_20_regular" label="Delete" off k="delete" />
      <i className="ibo-rb-sep" />
      <Rb icon="mail_20_regular" label="Send email" off={!on} k="pmail" tint="blue" />
      <Rb icon="chat_20_regular" label="Chat" off={!on} k="pchat" tint="purple" />
      <span className="ibo-rb ibo-rb-more" title="More options">
        <Fx n="more_horizontal_20_regular" s={20} />
      </span>
    </>
  );
}

export function EmptyArt() {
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
