"use client";

/* New Outlook for Windows: title bar with search, the app rail, the
 * simplified ribbon (Home / View / Help, plus Message / Insert while
 * writing), the folder pane, the message list and the reading pane. Built
 * against Microsoft's published screenshots of the 2025/2026 app. */

import "./outlook.css";
import { useEffect, useRef, useState, type MouseEvent as RMouseEvent, type PointerEvent as RPointerEvent } from "react";
import { useSim } from "../ctx";
import { Frame } from "../Frame";
import type { MenuItem, OutlookState } from "../types";
import type { Win } from "../wm";
import { AttachmentChip, Avatar, OutlookMark, Prompt, RibbonButton } from "./bits";
import { Compose, formatCmd } from "./Compose";
import {
  F,
  FAVOURITES,
  ME,
  folderCount,
  folderName,
  folderTree,
  groupByDate,
  listTime,
  previewLine,
  searchMail,
  sigsOf,
  suggest,
  type Message,
} from "./mail";
import { OI, Rail } from "./olIcons";
import { Reading, Preview } from "./Reading";
import { SettingsPanel } from "./Settings";
import { CalendarPane, ProposeBox } from "./Calendar";

const FOLDER_ICON: Record<string, (s?: number) => React.ReactElement> = {
  [F.inbox]: OI.inbox,
  [F.drafts]: OI.drafts,
  [F.sent]: OI.sent,
  [F.deleted]: OI.deleted,
  [F.junk]: OI.junk,
  [F.archive]: OI.archive,
};

export function Outlook({ win }: { win: Win }) {
  const sim = useSim();
  const { ctl, s, toDesign } = sim;
  const o = s.apps[win.id] as OutlookState | undefined;
  if (!o || o.kind !== "outlook") return null;
  const m = ctl.mail;
  const id = win.id;

  const menuAt = (name: string, e: RMouseEvent, items: MenuItem[], below = true) => {
    e.preventDefault();
    e.stopPropagation();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const p = below ? toDesign(r.left, r.bottom) : toDesign(e.clientX, e.clientY);
    ctl.openMenu({ name, x: p.x, y: p.y + (below ? 2 : 0), items, dropdown: below });
  };

  if (o.role === "compose") {
    return (
      <Frame
        win={win}
        className="olk-win"
        bar={(drag, caps) => (
          <div className="olk-titlebar" onPointerDown={drag.onPointerDown} onDoubleClick={drag.onDoubleClick}>
            <div className="olk-tb-left">
              <OutlookMark size={16} />
              <span>{o.compose?.subject || "(No subject)"}</span>
            </div>
            <span style={{ flex: 1 }} />
            {caps}
          </div>
        )}
      >
        <div className="olk" data-role="compose" data-win-id={id}>
          <div className="olk-main">
            <Tabs o={o} id={id} composing />
            <Ribbon o={o} id={id} menuAt={menuAt} />
            <div className="olk-popout-body">{o.compose ? <Compose winId={id} c={o.compose} popped /> : null}</div>
          </div>
          <Overlays o={o} id={id} />
        </div>
      </Frame>
    );
  }

  return (
    <Frame
      win={win}
      className="olk-win"
      bar={(drag, caps) => (
        <div className="olk-titlebar" onPointerDown={drag.onPointerDown} onDoubleClick={drag.onDoubleClick}>
          <div className="olk-tb-left">
            <OutlookMark size={16} />
            <span>Outlook</span>
          </div>
          <SearchBox o={o} id={id} />
          <div className="olk-tb-right" onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
            <button className="olk-tbi" title="Meet Now" aria-label="Meet Now" data-sim="outlook.title.meet" onClick={() => m.note(id, "Meet Now", "Meet Now starts a video call with colleagues in Microsoft Teams.")}>
              {OI.meet(18)}
            </button>
            <button className="olk-tbi" title="My Day" aria-label="My Day" data-sim="outlook.title.myday" onClick={() => m.note(id, "My Day", "My Day shows today's calendar and your tasks beside your email.")}>
              {OI.myDay(18)}
            </button>
            <button className="olk-tbi" title="Tips" aria-label="Tips" data-sim="outlook.title.tips" onClick={() => m.note(id, "Tips", "Tips show you new things you can do in Outlook.")}>
              {OI.bulb(18)}
            </button>
            <button className="olk-tbi" title="Settings" aria-label="Settings" data-sim="outlook.title.settings" onClick={() => m.openSettings(id)}>
              {OI.gear(18)}
            </button>
          </div>
          {caps}
        </div>
      )}
    >
      <div className="olk" data-role="main" data-win-id={id}>
        <nav className="olk-rail" aria-label="Apps">
          {(["mail", "calendar", "people", "todo"] as const).map((k) => (
            <button key={k} className="olk-rail-btn" data-active={o.module === k} data-sim={`outlook.rail.${k}`} title={k === "todo" ? "To Do" : k[0].toUpperCase() + k.slice(1)} aria-label={k === "todo" ? "To Do" : k} onClick={() => (k === "calendar" ? ctl.cal.openCalendar(id) : k === "mail" ? (m.setModule(id, "mail"), ctl.wm({ type: "setTitle", id, title: "Mail - Jordan Miles - Outlook" })) : m.setModule(id, k))}>
              {Rail[k](o.module === k)}
            </button>
          ))}
          <button className="olk-rail-btn" data-sim="outlook.rail.apps" title="More apps" aria-label="More apps" onClick={() => m.note(id, "More apps", "More apps opens other Microsoft 365 apps, such as Word, Excel and OneDrive.")}>
            {Rail.apps()}
          </button>
        </nav>
        <div className="olk-main">
          <Tabs o={o} id={id} composing={!!o.compose} />
          {o.module === "mail" ? (
            <>
              <Ribbon o={o} id={id} menuAt={menuAt} />
              <div className="olk-panes" data-reading={o.readingPane}>
                {o.folderPane && <FolderPane o={o} id={id} menuAt={menuAt} />}
                <MessageList o={o} id={id} menuAt={menuAt} />
                {(o.readingPane === "right" || o.compose) && (
                  <section className="olk-read" data-sim="outlook.reading">
                    {o.compose ? <Compose winId={id} c={o.compose} /> : <Reading o={o} id={id} menuAt={menuAt} />}
                  </section>
                )}
              </div>
            </>
          ) : o.module === "calendar" ? (
            <CalendarPane o={o} id={id} />
          ) : (
            <NotYet module={o.module} onBack={() => m.setModule(id, "mail")} />
          )}
        </div>
        <Overlays o={o} id={id} />
        {o.cal?.propose && <ProposeBox id={id} />}
      </div>
    </Frame>
  );
}

function NotYet({ module, onBack }: { module: OutlookState["module"]; onBack: () => void }) {
  const name = module === "todo" ? "To Do" : module === "people" ? "People" : "Calendar";
  const what = module === "todo" ? "keeps a list of your tasks, including emails you flag." : module === "people" ? "keeps the names, email addresses and phone numbers of the people you work with." : "keeps your meetings and appointments.";
  return (
    <div className="olk-notyet" data-sim={`outlook.notyet.${module}`}>
      <div className="olk-notyet-card">
        <span style={{ transform: "scale(2)", display: "inline-flex", marginBottom: 20 }}>{Rail[module](true)}</span>
        <h2>{name}</h2>
        <p>
          {name} {what}
        </p>
        <p className="olk-muted">{name} is not part of this lesson yet.</p>
        <button className="olk-btn" data-primary="true" data-sim="outlook.notyet.back" onClick={onBack}>
          Back to Mail
        </button>
      </div>
    </div>
  );
}

/* ---------- search box in the title bar ---------- */

function SearchBox({ o, id }: { o: OutlookState; id: string }) {
  const { ctl, s } = useSim();
  const [focus, setFocus] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  const q = o.search.text.trim();
  const people = q ? suggest(s.mail.contacts, q, [], 3) : [];
  const hits = q ? searchMail(s.mail, q).slice(0, 3) : [];
  const showDrop = focus && !!q && q !== o.search.active;
  return (
    <div className="olk-search" data-focus={focus} onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
      <span className="olk-search-ico">{OI.search(16)}</span>
      <input
        ref={ref}
        data-sim="outlook.search"
        placeholder="Search"
        aria-label="Search"
        spellCheck={false}
        value={o.search.text}
        onFocus={() => setFocus(true)}
        onBlur={() => setTimeout(() => setFocus(false), 150)}
        onChange={(e) => ctl.mail.setSearchText(id, e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            ctl.mail.runSearch(id);
            ref.current?.blur();
          } else if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            ctl.mail.clearSearch(id);
            ref.current?.blur();
          }
        }}
      />
      {(o.search.text || o.search.active) && (
        <button className="olk-search-x" aria-label="Clear search" title="Clear search" data-sim="outlook.search.clear" onClick={() => ctl.mail.clearSearch(id)}>
          {OI.close(12)}
        </button>
      )}
      {showDrop && (
        <div className="olk-search-drop" data-sim="outlook.search.suggestions">
          <button className="olk-sd-row" data-sim="outlook.search.run" onMouseDown={(e) => e.preventDefault()} onClick={() => ctl.mail.runSearch(id)}>
            {OI.search(16)}
            <span>
              Search for <b>{q}</b>
            </span>
          </button>
          {hits.length > 0 && <div className="olk-sd-head">Top results</div>}
          {hits.map((x) => (
            <button key={x.id} className="olk-sd-row" onMouseDown={(e) => e.preventDefault()} onClick={() => ctl.mail.runSearch(id)}>
              {OI.envelope(16)}
              <span className="olk-ellipsis">
                {x.subject} <span className="olk-muted">{x.from.name}</span>
              </span>
            </button>
          ))}
          {people.length > 0 && <div className="olk-sd-head">People</div>}
          {people.map((p) => (
            <button
              key={p.address}
              className="olk-sd-row"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                ctl.mail.setSearchText(id, p.name);
                ctl.mail.runSearch(id, p.name);
              }}
            >
              <Avatar p={p} size={20} />
              <span className="olk-ellipsis">
                {p.name} <span className="olk-muted">{p.address}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- ribbon tabs and ribbon ---------- */

function Tabs({ o, id, composing }: { o: OutlookState; id: string; composing: boolean }) {
  const { ctl } = useSim();
  const tabs: [OutlookState["ribbon"], string][] = o.role === "compose" ? [["message", "Message"], ["insert", "Insert"]] : [["home", "Home"], ["view", "View"], ["help", "Help"], ...(composing ? ([["message", "Message"], ["insert", "Insert"]] as [OutlookState["ribbon"], string][]) : [])];
  return (
    <div className="olk-tabs" role="tablist">
      {o.role === "main" && (
        <button className="olk-ibtn" aria-label={o.folderPane ? "Hide navigation pane" : "Show navigation pane"} title={o.folderPane ? "Hide navigation pane" : "Show navigation pane"} data-sim="outlook.navtoggle" onClick={() => ctl.mail.setView(id, { folderPane: !o.folderPane })}>
          {OI.hamburger(18)}
        </button>
      )}
      {tabs.map(([k, label]) => (
        <button key={k} className="olk-tab" role="tab" aria-selected={o.ribbon === k} data-active={o.ribbon === k} data-sim={`outlook.tab.${k}`} onClick={() => ctl.mail.setRibbon(id, k)}>
          {label}
        </button>
      ))}
    </div>
  );
}

type MenuAt = (name: string, e: RMouseEvent, items: MenuItem[], below?: boolean) => void;

function Ribbon({ o, id, menuAt }: { o: OutlookState; id: string; menuAt: MenuAt }) {
  const { ctl, s } = useSim();
  const m = ctl.mail;
  const sel = o.selection.length ? o.selection : o.open ? [o.open] : [];
  const msgs = sel.map((x) => s.mail.messages.find((y) => y.id === x)).filter(Boolean) as Message[];
  const none = !msgs.length;
  const one = msgs.length === 1 ? msgs[0] : undefined;
  const sep = (k: string) => <span key={k} className="olk-rb-sep" />;

  /** Message > Signature: the saved signatures to put in, then Signatures... to change them. */
  const sigMenu = (): MenuItem[] => [
    ...sigsOf(s.mail).list.map((x) => ({ id: `sig.${x.name}`, label: x.name, icon: "olSignature", run: () => m.insertSignature(id, x.name) })),
    { id: "sig.sep", sep: true },
    { id: "sig.settings", label: "Signatures...", icon: "olGear", run: () => m.openSettings(id, "accounts", "Signatures") },
  ];

  const moveItems = (): MenuItem[] =>
    folderTree(s.mail)
      .filter((f) => f.folder.id !== o.folder && f.folder.id !== F.drafts)
      .map((f) => ({ id: `move.${f.folder.name}`, label: f.folder.name, icon: "olFolder", run: () => m.move(id, f.folder.id) }));

  let row: React.ReactNode;
  if (o.ribbon === "view") {
    row = (
      <>
        <RibbonButton sim="outlook.rb.viewSettings" icon={OI.gear(18)} label="View settings" onClick={() => m.note(id, "View settings", "View settings change how your messages are laid out, for example the text size and how messages are grouped.")} />
        {sep("a")}
        <RibbonButton
          sim="outlook.rb.layout"
          icon={OI.layout(18)}
          label="Layout"
          onClick={(e) =>
            menuAt("outlook.layout", e, [
              { id: "layout.right", label: "Show reading pane on the right", checked: o.readingPane === "right", run: () => m.setView(id, { readingPane: "right" }) },
              { id: "layout.hidden", label: "Hide reading pane", checked: o.readingPane === "hidden", run: () => m.setView(id, { readingPane: "hidden" }) },
            ])
          }
        />
        <RibbonButton sim="outlook.rb.folderPane" icon={OI.view(18)} label={o.folderPane ? "Hide folder pane" : "Show folder pane"} onClick={() => m.setView(id, { folderPane: !o.folderPane })} />
        <RibbonButton sim="outlook.rb.focused" icon={OI.inbox(18)} label="Focused Inbox" pressed={o.focusedInbox} onClick={() => m.setView(id, { focusedInbox: !o.focusedInbox })} />
        {sep("b")}
        <RibbonButton sim="outlook.rb.density" icon={OI.density(18)} label="Density" onClick={() => m.note(id, "Density", "Density makes the message list roomier or more compact so you see more messages at once.")} />
      </>
    );
  } else if (o.ribbon === "help") {
    row = (
      <>
        <RibbonButton sim="outlook.rb.help" icon={OI.help(18)} label="Help" onClick={() => m.note(id, "Help", "Help answers questions about Outlook. At work you can also ask your IT team.")} />
        <RibbonButton sim="outlook.rb.support" icon={OI.support(18)} label="Support" onClick={() => m.note(id, "Support", "Support puts you in touch with Microsoft's help team. At work, your own IT team usually helps first.")} />
        <RibbonButton sim="outlook.rb.feedback" icon={OI.feedback(18)} label="Feedback" onClick={() => m.note(id, "Feedback", "Feedback sends Microsoft your ideas and problems with Outlook.")} />
        <RibbonButton sim="outlook.rb.tips" icon={OI.bulb(18)} label="Tips" onClick={() => m.note(id, "Tips", "Tips show you new things you can do in Outlook.")} />
      </>
    );
  } else if ((o.ribbon === "message" || o.ribbon === "insert") && o.compose) {
    const fmt = (cmd: string) => (e: RMouseEvent) => {
      e.preventDefault();
      formatCmd(id, cmd);
    };
    row =
      o.ribbon === "message" ? (
        <>
          <RibbonButton sim="outlook.rb.paste" icon={OI.paste(18)} label="Paste" onClick={() => m.note(id, "Paste", "Paste puts what you copied into your message. You can also press Ctrl + V.")} />
          {sep("a")}
          <span className="olk-rb-font" aria-hidden="true">
            <span className="olk-rb-select" style={{ width: 120 }}>
              Aptos {OI.chevronDown(10)}
            </span>
            <span className="olk-rb-select" style={{ width: 52 }}>
              12 {OI.chevronDown(10)}
            </span>
          </span>
          <RibbonButton sim="outlook.rb.bold" icon={OI.bold(18)} label="Bold" hideLabel onMouseDown={fmt("bold")} title="Bold (Ctrl+B)" />
          <RibbonButton sim="outlook.rb.italic" icon={OI.italic(18)} label="Italic" hideLabel onMouseDown={fmt("italic")} title="Italic (Ctrl+I)" />
          <RibbonButton sim="outlook.rb.underline" icon={OI.underline(18)} label="Underline" hideLabel onMouseDown={fmt("underline")} title="Underline (Ctrl+U)" />
          <RibbonButton sim="outlook.rb.bullets" icon={OI.bullets(18)} label="Bullets" hideLabel onMouseDown={fmt("insertUnorderedList")} />
          <RibbonButton sim="outlook.rb.numbering" icon={OI.numbering(18)} label="Numbering" hideLabel onMouseDown={fmt("insertOrderedList")} />
          {sep("b")}
          <RibbonButton
            sim="outlook.rb.attach"
            icon={OI.attach(18)}
            label="Attach file"
            onClick={(e) =>
              menuAt("outlook.attach", e, [
                ...m.suggestedFiles().map((f) => ({ id: `attach.suggest.${f.name}`, label: f.name, icon: `file:${f.name}`, run: () => m.attachCloud(id, f.id) })),
                { id: "s-sug", sep: true },
                { id: "attach.browse", label: "Browse this computer", icon: "olComputer", run: () => m.browseToAttach(id) },
                { id: "attach.cloud", label: "Upload and share", icon: "olCloud", run: () => m.note(id, "Upload and share", "Upload and share puts the file on OneDrive and sends a link to it instead of a copy.") },
              ])
            }
          />
          <RibbonButton sim="outlook.rb.link" icon={OI.link(18)} label="Link" onClick={() => m.note(id, "Link", "Link turns words in your message into a link to a website or a file.")} />
          <RibbonButton sim="outlook.rb.signature" icon={OI.signature(18)} label="Signature" onClick={(e) => menuAt("outlook.signature", e, sigMenu())} />
          {sep("c")}
          <RibbonButton sim="outlook.rb.discard" icon={OI.trash(18)} label="Discard" onClick={() => m.discard(id)} />
        </>
      ) : (
        <>
          <RibbonButton sim="outlook.rb.insertAttach" icon={OI.attach(18)} label="Attach file" onClick={() => m.browseToAttach(id)} />
          <RibbonButton sim="outlook.rb.insertLink" icon={OI.link(18)} label="Link" onClick={() => m.note(id, "Link", "Link turns words in your message into a link to a website or a file.")} />
          <RibbonButton sim="outlook.rb.picture" icon={OI.image(18)} label="Pictures" onClick={() => m.note(id, "Pictures", "Pictures puts a photo inside your message, such as a photo of a delivery note.")} />
          <RibbonButton sim="outlook.rb.emoji" icon={OI.emoji(18)} label="Emoji" onClick={() => m.note(id, "Emoji", "Emoji adds small pictures to a message. Keep them for friendly notes to colleagues.")} />
          <RibbonButton sim="outlook.rb.insertSig" icon={OI.signature(18)} label="Signature" onClick={(e) => menuAt("outlook.signature", e, sigMenu())} />
        </>
      );
  } else {
    row = (
      <>
        <span className="olk-newmail" data-sim="outlook.newMail.wrap">
          <button className="olk-newmail-main" data-sim="outlook.newMail" onClick={() => m.compose(id, "new")}>
            {OI.newMail(18)}
            <span>New mail</span>
          </button>
          <button
            className="olk-newmail-chev"
            aria-label="More new items"
            data-sim="outlook.newMail.menu"
            onClick={(e) =>
              menuAt("outlook.new", e, [
                { id: "new.mail", label: "Mail", icon: "olMail", run: () => m.compose(id, "new") },
                { id: "new.event", label: "Event", icon: "olCalendar", run: () => (ctl.cal.openCalendar(id), ctl.cal.newEvent(id)) },
              ])
            }
          >
            {OI.chevronDown(10)}
          </button>
        </span>
        {sep("a")}
        <RibbonButton sim="outlook.rb.delete" icon={OI.trash(18)} label="Delete" disabled={none} onClick={() => m.del(id)} />
        <RibbonButton sim="outlook.rb.archive" icon={OI.archive(18)} label="Archive" disabled={none || o.folder === F.archive} onClick={() => m.archive(id)} />
        <RibbonButton
          sim="outlook.rb.report"
          icon={OI.report(18)}
          label="Report"
          disabled={none}
          onClick={(e) =>
            menuAt("outlook.report", e, [
              { id: "report.phishing", label: "Report phishing", icon: "olReport", run: () => m.report(id, "phishing") },
              { id: "report.junk", label: "Report junk", icon: "olJunk", run: () => m.report(id, "junk") },
            ])
          }
        />
        <RibbonButton sim="outlook.rb.sweep" icon={OI.sweep(18)} label="Sweep" disabled={none} onClick={() => m.note(id, "Sweep", "Sweep clears out lots of email from one sender in one go, for example every newsletter from a shop.")} />
        <RibbonButton sim="outlook.rb.move" icon={OI.moveTo(18)} label="Move to" disabled={none} onClick={(e) => menuAt("outlook.move", e, moveItems())} />
        {sep("b")}
        <RibbonButton sim="outlook.rb.reply" icon={OI.reply(18)} label="Reply" disabled={!one} onClick={() => m.compose(id, "reply", one?.id)} />
        <RibbonButton sim="outlook.rb.replyAll" icon={OI.replyAll(18)} label="Reply all" disabled={!one} onClick={() => m.compose(id, "replyAll", one?.id)} />
        <RibbonButton sim="outlook.rb.forward" icon={OI.forward(18)} label="Forward" disabled={!one} onClick={() => m.compose(id, "forward", one?.id)} />
        {sep("c")}
        <RibbonButton sim="outlook.rb.read" icon={msgs.some((x) => x.unread) ? OI.envelopeOpen(18) : OI.envelope(18)} label="Read / Unread" disabled={none} onClick={() => m.markRead(id)} />
        <RibbonButton sim="outlook.rb.flag" icon={OI.flag(18)} label="Flag / Unflag" disabled={none} pressed={!none && msgs.every((x) => x.flagged)} onClick={() => m.flag(id)} />
        <RibbonButton sim="outlook.rb.pin" icon={OI.pin(18)} label="Pin / Unpin" disabled={none} pressed={!none && msgs.every((x) => x.pinned)} onClick={() => m.pin(id)} />
        {sep("d")}
        <RibbonButton sim="outlook.rb.print" icon={OI.print(18)} label="Print" disabled={!one} onClick={() => m.note(id, "Print", "Print sends this email to the office printer. Choose the printer, then select Print.")} />
        <RibbonButton
          sim="outlook.rb.more"
          icon={OI.more(18)}
          label="More options"
          hideLabel
          onClick={(e) =>
            menuAt("outlook.more", e, [
              { id: "more.undo", label: "Undo", icon: "undo", disabled: !o.toast?.undo, run: () => m.undo(id) },
              { id: "more.rules", label: "Rules", icon: "olRules", run: () => m.note(id, "Rules", "Rules file messages for you automatically, for example everything from a supplier into its own folder.") },
              { id: "more.quick", label: "Quick steps", icon: "olQuick", run: () => m.note(id, "Quick steps", "Quick steps do several things to a message with one click, such as reply and then file it.") },
              { id: "more.read", label: "Read aloud", icon: "olRead", run: () => m.note(id, "Read aloud", "Read aloud reads the message out to you.") },
            ])
          }
        />
      </>
    );
  }
  return (
    <div className="olk-ribbon" data-sim="outlook.ribbon" data-tab={o.ribbon}>
      <div className="olk-ribbon-row">{row}</div>
    </div>
  );
}

/* ---------- folder pane ---------- */

function FolderPane({ o, id, menuAt }: { o: OutlookState; id: string; menuAt: MenuAt }) {
  const { ctl, s } = useSim();
  const m = ctl.mail;
  const [name, setName] = useState("");
  const [rename, setRename] = useState("");
  useEffect(() => {
    if (o.newFolder) setName("");
  }, [o.newFolder]);
  useEffect(() => {
    if (o.renaming) setRename(folderName(s.mail, o.renaming));
  }, [o.renaming]); // eslint-disable-line react-hooks/exhaustive-deps

  const row = (fid: string, depth: number, fav: boolean) => {
    const n = folderCount(s.mail, fid);
    const fname = folderName(s.mail, fid);
    const active = o.folder === fid && !o.search.active;
    const sys = FOLDER_ICON[fid];
    if (!fav && o.renaming === fid) {
      return (
        <div key={`r-${fid}`} className="olk-fp-item" style={{ paddingLeft: 12 + depth * 16 }}>
          <span className="olk-fp-ico">{OI.folder(18)}</span>
          <input
            className="olk-fp-input"
            autoFocus
            value={rename}
            onChange={(e) => setRename(e.target.value)}
            onFocus={(e) => e.target.select()}
            onBlur={() => m.renameFolder(id, fid, rename)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") m.renameFolder(id, fid, rename);
              if (e.key === "Escape") m.startRenameFolder(id, "");
            }}
          />
        </div>
      );
    }
    return (
      <button
        key={`${fav ? "fav" : "f"}-${fid}`}
        className="olk-fp-item"
        data-active={active}
        data-sim={`outlook.${fav ? "fav" : "folder"}.${fname}`}
        data-olk-drop={fid}
        style={{ paddingLeft: 12 + depth * 16 + (fav ? 0 : 0) }}
        onClick={() => m.selectFolder(id, fid)}
        onContextMenu={(e) =>
          menuAt(
            "outlook.folder",
            e,
            [
              { id: "folder.new", label: "Create new subfolder", icon: "olPlus", run: () => m.startNewFolder(id, fid) },
              { id: "folder.rename", label: "Rename", icon: "rename", disabled: !!s.mail.folders.find((f) => f.id === fid)?.system, run: () => m.startRenameFolder(id, fid) },
              { id: "folder.delete", label: "Delete folder", icon: "delete", disabled: !!s.mail.folders.find((f) => f.id === fid)?.system, run: () => m.deleteFolder(id, fid) },
              { id: "s1", sep: true },
              { id: "folder.read", label: "Mark all as read", icon: "olRead2", run: () => m.markRead(id, false, s.mail.messages.filter((x) => x.folder === fid && x.unread).map((x) => x.id)) },
              ...(fid === F.deleted || fid === F.junk ? [{ id: "folder.empty", label: "Empty folder", icon: "delete", run: () => m.emptyFolder(id, fid) }] : []),
            ],
            false,
          )
        }
      >
        <span className="olk-fp-ico">{sys ? sys(18) : OI.folder(18)}</span>
        <span className="olk-fp-name">{fname}</span>
        {n > 0 && <span className="olk-fp-count" data-total={fid === F.drafts}>{n}</span>}
      </button>
    );
  };

  const tree = folderTree(s.mail);
  const newBox = (parent: string | null, depth: number) =>
    o.newFolder && o.newFolder.parent === parent ? (
      <div className="olk-fp-item" style={{ paddingLeft: 12 + depth * 16 }} key={`new-${parent}`}>
        <span className="olk-fp-ico">{OI.folder(18)}</span>
        <input
          className="olk-fp-input"
          autoFocus
          placeholder="New folder"
          data-sim="outlook.newFolder.input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => (name.trim() ? m.createFolder(id, name, parent) : m.cancelNewFolder(id))}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") m.createFolder(id, name, parent);
            if (e.key === "Escape") m.cancelNewFolder(id);
          }}
        />
      </div>
    ) : null;

  return (
    <div className="olk-folders" role="navigation" data-sim="outlook.folders" aria-label="Folders">
      <div className="olk-fp-scroll">
        <button className="olk-fp-head" data-sim="outlook.favourites" onClick={() => m.setView(id, { favOpen: !o.favOpen })}>
          <span className="olk-fp-chev">{o.favOpen ? OI.chevronDown(12) : OI.chevronRight(12)}</span>
          Favourites
        </button>
        {o.favOpen && FAVOURITES.map((f) => row(f, 0, true))}
        <button className="olk-fp-head" data-sim="outlook.account" onClick={() => m.setView(id, { accountOpen: !o.accountOpen })} title={ME.address}>
          <span className="olk-fp-chev">{o.accountOpen ? OI.chevronDown(12) : OI.chevronRight(12)}</span>
          <span className="olk-ellipsis">{ME.address}</span>
        </button>
        {o.accountOpen && (
          <>
            {tree.map((t) => (
              <span key={t.folder.id} style={{ display: "contents" }}>
                {row(t.folder.id, t.depth, false)}
                {newBox(t.folder.id, t.depth + 1)}
              </span>
            ))}
            {newBox(null, 0)}
            {!o.newFolder && (
              <button className="olk-fp-link" data-sim="outlook.newFolder" onClick={() => m.startNewFolder(id, null)}>
                Create new folder
              </button>
            )}
          </>
        )}
      </div>
      <button className="olk-fp-add" data-sim="outlook.addAccount" onClick={() => m.note(id, "Add account", "Add account puts another email address in Outlook, such as a shared team mailbox. Your IT team usually sets this up for you.")}>
        {OI.addAccount(16)} Add account
      </button>
    </div>
  );
}

/* ---------- message list ---------- */

function MessageList({ o, id, menuAt }: { o: OutlookState; id: string; menuAt: MenuAt }) {
  const sim = useSim();
  const { ctl, s, toDesign } = sim;
  const m = ctl.mail;
  const list = m.visible(id);
  const groups = o.search.active ? [{ label: "", items: list }] : groupByDate(list, sim.clock);
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const [drag, setDrag] = useState<{ x: number; y: number; n: number; over: string | null } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inbox = o.folder === F.inbox && !o.search.active && o.focusedInbox;
  const allSel = list.length > 0 && list.every((x) => o.selection.includes(x.id));

  // Keep the open message in view (arrow keys).
  useEffect(() => {
    if (!o.open) return;
    const el = scrollRef.current?.querySelector<HTMLElement>(`[data-msg="${o.open}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [o.open]);

  const itemMenu = (x: Message, e: RMouseEvent) => {
    if (!o.selection.includes(x.id)) m.openMessage(id, x.id);
    const ids = o.selection.includes(x.id) ? o.selection : [x.id];
    menuAt(
      "outlook.item",
      e,
      [
        { id: "item.reply", label: "Reply", icon: "olReply", disabled: ids.length > 1, run: () => m.compose(id, "reply", x.id) },
        { id: "item.replyAll", label: "Reply all", icon: "olReplyAll", disabled: ids.length > 1, run: () => m.compose(id, "replyAll", x.id) },
        { id: "item.forward", label: "Forward", icon: "olForward", disabled: ids.length > 1, run: () => m.compose(id, "forward", x.id) },
        { id: "s1", sep: true },
        { id: "item.delete", label: "Delete", icon: "delete", run: () => m.del(id, ids) },
        { id: "item.archive", label: "Archive", icon: "olArchive", run: () => m.archive(id, ids) },
        {
          id: "item.move",
          label: "Move",
          icon: "olFolder",
          submenu: folderTree(s.mail)
            .filter((f) => f.folder.id !== x.folder && f.folder.id !== F.drafts)
            .map((f) => ({ id: `item.move.${f.folder.name}`, label: f.folder.name, run: () => m.move(id, f.folder.id, ids) })),
        },
        { id: "s2", sep: true },
        { id: "item.read", label: x.unread ? "Mark as read" : "Mark as unread", icon: x.unread ? "olRead2" : "olMail", run: () => m.markRead(id, !x.unread, ids) },
        { id: "item.flag", label: x.flagged ? "Clear flag" : "Flag", icon: "olFlag", run: () => m.flag(id, !x.flagged, ids) },
        { id: "item.pin", label: x.pinned ? "Unpin" : "Pin", icon: "olPin", run: () => m.pin(id, !x.pinned, ids) },
        { id: "s3", sep: true },
        {
          id: "item.report",
          label: "Report",
          icon: "olReport",
          submenu: [
            { id: "item.report.phishing", label: "Report phishing", run: () => m.report(id, "phishing", ids) },
            { id: "item.report.junk", label: "Report junk", run: () => m.report(id, "junk", ids) },
          ],
        },
        ...(x.folder === F.junk ? [{ id: "item.notJunk", label: "It's not junk", icon: "olInbox", run: () => m.notJunk(id, ids) }] : []),
      ],
      false,
    );
  };

  /* Drag a message onto a folder in the folder pane. */
  const onItemDown = (x: Message, e: RPointerEvent) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
    const ids = o.selection.includes(x.id) ? o.selection : [x.id];
    const sx = e.clientX;
    const sy = e.clientY;
    let started = false;
    let over: string | null = null;
    const move = (ev: PointerEvent) => {
      if (!started && Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 6) return;
      started = true;
      const t = (document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null)?.closest<HTMLElement>("[data-olk-drop]");
      over = t?.dataset.olkDrop ?? null;
      if (over === x.folder || over === F.drafts) over = null;
      const p = toDesign(ev.clientX, ev.clientY);
      setDrag({ x: p.x, y: p.y, n: ids.length, over });
      document.querySelectorAll("[data-olk-over]").forEach((el) => el.removeAttribute("data-olk-over"));
      if (over && t) t.setAttribute("data-olk-over", "true");
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      document.querySelectorAll("[data-olk-over]").forEach((el) => el.removeAttribute("data-olk-over"));
      setDrag(null);
      if (started && over) m.move(id, over, ids, "drag");
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const fname = folderName(s.mail, o.folder);

  return (
    <section className="olk-list" data-sim="outlook.list" aria-label="Message list">
      <div className="olk-list-head">
        {o.search.active ? (
          <>
            <button className="olk-ibtn" aria-label="Exit search" title="Exit search" data-sim="outlook.search.exit" onClick={() => m.clearSearch(id)}>
              {OI.back(16)}
            </button>
            <span className="olk-list-title">Results</span>
            <span className="olk-muted" style={{ marginLeft: "auto" }}>
              {list.length} {list.length === 1 ? "result" : "results"}
            </span>
          </>
        ) : (
          <>
            <button className="olk-check" data-on={allSel} aria-label="Select all" title="Select all" data-sim="outlook.selectAll" onClick={() => m.selectAll(id)}>
              {allSel ? OI.checkCircle(18) : OI.circle(18)}
            </button>
            {inbox ? (
              <span className="olk-pivots" role="tablist">
                <button className="olk-pivot" data-active={o.tab === "focused"} data-sim="outlook.tab.focused" onClick={() => m.setTab(id, "focused")}>
                  Focused
                </button>
                <button className="olk-pivot" data-active={o.tab === "other"} data-sim="outlook.tab.other" onClick={() => m.setTab(id, "other")}>
                  Other
                  {s.mail.messages.some((x) => x.folder === F.inbox && !x.focused && x.unread) && o.tab !== "other" && <span className="olk-dot" />}
                </button>
              </span>
            ) : (
              <span className="olk-list-title">{fname}</span>
            )}
            <button className="olk-ibtn" style={{ marginLeft: "auto" }} aria-label="Filter" title="Filter" data-sim="outlook.filter" onClick={() => m.note(id, "Filter", "Filter shows only some messages, for example only unread ones, or only ones with attachments.")}>
              {OI.filter(16)}
            </button>
          </>
        )}
      </div>
      {o.folder === F.deleted && !o.search.active && list.length > 0 && (
        <div className="olk-list-banner">
          Items in Deleted Items are kept until you empty the folder.
          <button className="olk-linkbtn" data-sim="outlook.emptyDeleted" onClick={() => m.emptyFolder(id, F.deleted)}>
            Empty folder
          </button>
        </div>
      )}
      <div className="olk-list-scroll" ref={scrollRef} data-sim="outlook.list.scroll">
        {!list.length && (
          <div className="olk-empty">
            <EmptyArt />
            <b>{o.search.active ? "We didn't find anything" : o.folder === F.inbox ? "All done for the day" : "Nothing in this folder"}</b>
            <span>{o.search.active ? "Check the spelling, or try a different word." : o.folder === F.inbox ? "Enjoy your empty inbox." : "Looks empty over here."}</span>
          </div>
        )}
        {groups.map((g) => (
          <div key={g.label || "all"} role="group">
            {g.label && (
              <button className="olk-group" onClick={() => setClosed((c) => ({ ...c, [g.label]: !c[g.label] }))}>
                <span className="olk-group-chev">{closed[g.label] ? OI.chevronRight(10) : OI.chevronDown(10)}</span>
                {g.label}
              </button>
            )}
            {!closed[g.label] &&
              g.items.map((x) => {
                const selected = o.selection.includes(x.id);
                const fromMe = x.folder === F.sent || x.folder === F.drafts;
                const who = fromMe ? x.to.map((p) => p.name).join("; ") || "(No recipients)" : x.from.name;
                return (
                  <div
                    key={x.id}
                    className="olk-item"
                    role="option"
                    aria-selected={selected}
                    data-msg={x.id}
                    data-sim={`outlook.msg.${x.id}`}
                    data-unread={x.unread}
                    data-selected={selected}
                    data-flagged={x.flagged}
                    data-multi={o.selection.length > 1}
                    onPointerDown={(e) => onItemDown(x, e)}
                    onClick={(e) => m.openMessage(id, x.id, e.ctrlKey || e.metaKey ? "toggle" : e.shiftKey ? "range" : "single")}
                    onContextMenu={(e) => itemMenu(x, e)}
                  >
                    <span className="olk-item-av">
                      <Avatar p={fromMe ? x.to[0] ?? ME : x.from} size={32} />
                      <button
                        className="olk-item-check"
                        data-on={selected && o.selection.length > 0}
                        aria-label={`Select ${x.subject}`}
                        data-sim={`outlook.msg.${x.id}.check`}
                        onClick={(e) => {
                          e.stopPropagation();
                          m.openMessage(id, x.id, "toggle");
                        }}
                      >
                        {selected ? OI.checkCircle(18) : OI.circle(18)}
                      </button>
                    </span>
                    <span className="olk-item-main">
                      <span className="olk-item-l1">
                        <span className="olk-item-from">
                          {x.folder === F.drafts && <span className="olk-draft-tag">[Draft] </span>}
                          {who}
                        </span>
                        <span className="olk-item-icons">
                          {x.pinned && <span className="olk-ic-pin" title="Pinned">{OI.pinFill(13)}</span>}
                          {x.flagged && <span title="Flagged">{OI.flagFill(14)}</span>}
                        </span>
                        <span className="olk-item-hover" onPointerDown={(e) => e.stopPropagation()}>
                          <button className="olk-qa" title="Delete" aria-label="Delete" data-sim={`outlook.msg.${x.id}.delete`} onClick={(e) => (e.stopPropagation(), m.del(id, [x.id]))}>
                            {OI.trash(16)}
                          </button>
                          <button className="olk-qa" title={x.unread ? "Mark as read" : "Mark as unread"} aria-label={x.unread ? "Mark as read" : "Mark as unread"} data-sim={`outlook.msg.${x.id}.read`} onClick={(e) => (e.stopPropagation(), m.markRead(id, !x.unread, [x.id]))}>
                            {x.unread ? OI.envelopeOpen(16) : OI.envelope(16)}
                          </button>
                          <button className="olk-qa" data-on={x.flagged} title={x.flagged ? "Clear flag" : "Flag this message"} aria-label="Flag" data-sim={`outlook.msg.${x.id}.flag`} onClick={(e) => (e.stopPropagation(), m.flag(id, !x.flagged, [x.id]))}>
                            {x.flagged ? OI.flagFill(16) : OI.flag(16)}
                          </button>
                          <button className="olk-qa" data-on={x.pinned} title={x.pinned ? "Unpin" : "Pin this message"} aria-label="Pin" data-sim={`outlook.msg.${x.id}.pin`} onClick={(e) => (e.stopPropagation(), m.pin(id, !x.pinned, [x.id]))}>
                            {OI.pin(16)}
                          </button>
                        </span>
                      </span>
                      <span className="olk-item-l2">
                        <span className="olk-item-subject">{x.subject || "(No subject)"}</span>
                        {x.attachments.length > 0 && <span className="olk-item-clip" title="Has attachments">{OI.paperclip(14)}</span>}
                        <span className="olk-item-time">{listTime(x.time, sim.clock)}</span>
                      </span>
                      <span className="olk-item-l3">{previewLine(x) || "No preview is available."}</span>
                      {x.attachments.length > 0 && x.folder !== F.drafts && (
                        <span className="olk-item-atts">
                          {x.attachments.slice(0, 2).map((a) => (
                            <span key={a.id} className="olk-item-attpill">
                              {OI.paperclip(12)}
                              <span className="olk-ellipsis">{a.name}</span>
                            </span>
                          ))}
                        </span>
                      )}
                    </span>
                  </div>
                );
              })}
          </div>
        ))}
      </div>
      {drag && (
        <div className="olk-dragghost" style={{ left: drag.x + 12, top: drag.y + 8 }}>
          {OI.envelope(16)} {drag.over ? `Move ${drag.n === 1 ? "1 item" : `${drag.n} items`} to ${folderName(s.mail, drag.over)}` : drag.n === 1 ? "1 item" : `${drag.n} items`}
        </div>
      )}
    </section>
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

/* ---------- things that float inside the window ---------- */

function Overlays({ o, id }: { o: OutlookState; id: string }) {
  const { ctl } = useSim();
  const m = ctl.mail;
  return (
    <>
      {o.toast && (
        <div className="olk-toast" role="status" data-sim="outlook.toast">
          <span>{o.toast.text}</span>
          {o.toast.undo && (
            <button className="olk-linkbtn" data-sim="outlook.toast.undo" onClick={() => m.undo(id)}>
              Undo
            </button>
          )}
          <button className="olk-ibtn" aria-label="Dismiss" onClick={() => ctl.set((x) => ({ ...x, apps: { ...x.apps, [id]: { ...(x.apps[id] as OutlookState), toast: null } } }))}>
            {OI.close(12)}
          </button>
        </div>
      )}
      {o.linkTip && (
        <div className="olk-linktip" data-sim="outlook.linktip">
          {o.linkTip}
        </div>
      )}
      {o.preview && <Preview o={o} id={id} />}
      {o.settings && <SettingsPanel o={o} id={id} />}
      {o.prompt && <Prompt p={o.prompt} onButton={(b) => m.closePrompt(id, b)} />}
    </>
  );
}

export { AttachmentChip };
