"use client";

/* The reading pane (subject, sender card, To / Cc, attachments, body with
 * real link destinations on hover, Reply / Reply all / Forward) and the
 * attachment previewer. */

import { useEffect, useRef, useState, type MouseEvent as RMouseEvent, type ReactNode } from "react";
import { useSim } from "../ctx";
import { FileGlyph } from "../icons";
import type { MenuItem, OutlookState } from "../types";
import { AttachmentChip, Avatar } from "./bits";
import { F, fmtSize, fullTime, type MailLink, type Message, type Person } from "./mail";
import { OI } from "./olIcons";
import { appNameFor, openerFor } from "./openWith";
import { readPaper } from "../edge/paper";
import { PaperPdf, PaperPhoto } from "../edge/PaperView";
import { previewRows } from "../excel/file";
import { attachmentLines } from "./previewText";
import { EmptyArt } from "./Outlook";
import { InviteCard } from "./Calendar";

type MenuAt = (name: string, e: RMouseEvent, items: MenuItem[], below?: boolean) => void;

/** Mail written in this Outlook keeps its bold, italic and lists. Anything
 * that could run (scripts, event handlers, frames, links) is stripped. */
export function cleanHtml(html: string): string {
  return html
    .replace(/<\s*(script|style|iframe|object|embed|link|meta)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<\s*(script|style|iframe|object|embed|link|meta)[^>]*\/?>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
}

type CardAt = { msgId: string; p: Person; field: "from" | "to" | "cc" };

export function Reading({ o, id, menuAt }: { o: OutlookState; id: string; menuAt: MenuAt }) {
  const { ctl, s } = useSim();
  const m = ctl.mail;
  const n = o.selection.length;
  /* The contact card a name opens (the profile card in the real Outlook). */
  const [card, setCard] = useState<CardAt | null>(null);
  const showCard = (c: CardAt) => {
    setCard(c);
    ctl.emit({ type: "personOpened", id: c.msgId, address: c.p.address, name: c.p.name, field: c.field });
  };
  if (n > 1) {
    return (
      <div className="olk-read-empty" data-sim="outlook.reading.multi">
        <EmptyArt />
        <b>{n} items selected</b>
        <span className="olk-read-multi">
          <button className="olk-btn" data-sim="outlook.multi.delete" onClick={() => m.del(id)}>
            {OI.trash(16)} Delete
          </button>
          <button className="olk-btn" data-sim="outlook.multi.read" onClick={() => m.markRead(id, false)}>
            {OI.envelopeOpen(16)} Mark as read
          </button>
          <button className="olk-btn" data-sim="outlook.multi.clear" onClick={() => ctl.set((x) => ({ ...x, apps: { ...x.apps, [id]: { ...(x.apps[id] as OutlookState), selection: [] } } }))}>
            Clear selection
          </button>
        </span>
      </div>
    );
  }
  const x = o.open ? s.mail.messages.find((y) => y.id === o.open) : undefined;
  if (!x) {
    return (
      <div className="olk-read-empty" data-sim="outlook.reading.empty">
        <EmptyArt />
        <b>Select an item to read</b>
        <span>Nothing is selected</span>
      </div>
    );
  }
  const attMenu = (msgId: string, attId: string, name: string) => (e: RMouseEvent) =>
    menuAt("outlook.attachment", e, [
      { id: "att.preview", label: "Preview", icon: "olEye", run: () => m.previewAttachment(id, msgId, attId) },
      { id: "att.open", label: openerFor(name) ? `Open in ${appNameFor(name)}` : "Open", icon: "open", run: () => m.openAttachment(id, msgId, attId) },
      { id: "att.download", label: "Download", icon: "olDownload", run: () => m.saveAttachment(id, msgId, attId) },
      { id: "s1", sep: true },
      { id: "att.print", label: "Print", icon: "olPrint", run: () => m.note(id, "Print", "Print sends the file to the office printer.") },
    ]);
  const fromMe = x.folder === F.sent;
  return (
    <div className="olk-read-scroll" data-sim={`outlook.reading.${x.id}`}>
      <div className="olk-read-subject">
        <h1>{x.subject || "(No subject)"}</h1>
      </div>
      <article className="olk-card">
        {x.folder === F.junk && (
          <div className="olk-banner" data-tone="warn" data-sim="outlook.junkBanner">
            {OI.warn(16)}
            <span>{x.reported === "phishing" ? "You reported this message as phishing. It's been moved to Junk Email." : "This message is in Junk Email. Links and attachments may not be safe."}</span>
            <button className="olk-linkbtn" data-sim="outlook.notJunk" onClick={() => m.notJunk(id, [x.id])}>
              It&apos;s not junk
            </button>
          </div>
        )}
        <header className="olk-card-head">
          <Avatar p={x.from} size={40} />
          <div className="olk-card-who">
            <div className="olk-card-from">
              <PersonName p={x.from} field="from" msgId={x.id} show={showCard} bold />
              <span className="olk-muted olk-ellipsis">&lt;{x.from.address}&gt;</span>
              {x.external && !fromMe && (
                <span className="olk-tag" data-sim="outlook.externalTag" title="This message came from outside Northfield Supplies">
                  External
                </span>
              )}
            </div>
            <div className="olk-card-to olk-ellipsis">
              To:{" "}
              {x.to.map((p, i) => (
                <span key={p.address}>
                  {i > 0 && "; "}
                  <PersonName p={p} field="to" msgId={x.id} show={showCard} />
                </span>
              ))}
            </div>
            {x.cc.length > 0 && (
              <div className="olk-card-to olk-ellipsis">
                Cc:{" "}
                {x.cc.map((p, i) => (
                  <span key={p.address}>
                    {i > 0 && "; "}
                    <PersonName p={p} field="cc" msgId={x.id} show={showCard} />
                  </span>
                ))}
              </div>
            )}
            {card && card.msgId === x.id && <PersonCard card={card} winId={id} onClose={() => setCard(null)} />}
          </div>
          <div className="olk-card-side">
            <span className="olk-card-acts">
              <button className="olk-ibtn" title="Reply" aria-label="Reply" data-sim="outlook.read.replyIcon" onClick={() => m.compose(id, "reply", x.id)}>
                {OI.reply(18)}
              </button>
              <button className="olk-ibtn" title="Reply all" aria-label="Reply all" data-sim="outlook.read.replyAllIcon" onClick={() => m.compose(id, "replyAll", x.id)}>
                {OI.replyAll(18)}
              </button>
              <button className="olk-ibtn" title="Forward" aria-label="Forward" data-sim="outlook.read.forwardIcon" onClick={() => m.compose(id, "forward", x.id)}>
                {OI.forward(18)}
              </button>
              <button
                className="olk-ibtn"
                title="More actions"
                aria-label="More actions"
                data-sim="outlook.read.more"
                onClick={(e) =>
                  menuAt("outlook.read.more", e, [
                    { id: "read.flag", label: x.flagged ? "Clear flag" : "Flag", icon: "olFlag", run: () => m.flag(id, !x.flagged, [x.id]) },
                    { id: "read.unread", label: "Mark as unread", icon: "olMail", run: () => m.markRead(id, true, [x.id]) },
                    { id: "read.delete", label: "Delete", icon: "delete", run: () => m.del(id, [x.id]) },
                    { id: "s1", sep: true },
                    { id: "read.phish", label: "Report phishing", icon: "olReport", run: () => m.report(id, "phishing", [x.id]) },
                    { id: "read.junk", label: "Report junk", icon: "olJunk", run: () => m.report(id, "junk", [x.id]) },
                    { id: "s2", sep: true },
                    { id: "read.print", label: "Print", icon: "olPrint", run: () => m.note(id, "Print", "Print sends this email to the office printer. Choose the printer, then select Print.") },
                  ])
                }
              >
                {OI.more(18)}
              </button>
            </span>
            <span className="olk-card-time">{fullTime(x.time)}</span>
          </div>
        </header>
        {x.attachments.length > 0 && (
          <div className="olk-atts" data-sim="outlook.attachments">
            {x.attachments.map((a) => (
              <AttachmentChip key={a.id} a={a} sim={`outlook.att.${a.name}`} onOpen={() => m.previewAttachment(id, x.id, a.id)} onMenu={attMenu(x.id, a.id, a.name)} />
            ))}
            {x.attachments.length > 1 && (
              <button className="olk-linkbtn" data-sim="outlook.att.downloadAll" onClick={() => m.saveAttachment(id, x.id, x.attachments[0].id)}>
                {OI.download(14)} Download all
              </button>
            )}
          </div>
        )}
        {x.invite && <InviteCard x={x} winId={id} />}
        <Body x={x} winId={id} />
        <div className="olk-card-foot">
          <button className="olk-btn" data-sim="outlook.read.reply" onClick={() => m.compose(id, "reply", x.id)}>
            {OI.reply(16)} Reply
          </button>
          <button className="olk-btn" data-sim="outlook.read.replyAll" onClick={() => m.compose(id, "replyAll", x.id)}>
            {OI.replyAll(16)} Reply all
          </button>
          <button className="olk-btn" data-sim="outlook.read.forward" onClick={() => m.compose(id, "forward", x.id)}>
            {OI.forward(16)} Forward
          </button>
        </div>
      </article>
    </div>
  );
}

/** A name on the From / To / Cc line. Clicking it opens that person's card. */
function PersonName({ p, field, msgId, show, bold }: { p: Person; field: CardAt["field"]; msgId: string; show: (c: CardAt) => void; bold?: boolean }) {
  return (
    <button type="button" className="olk-person" data-bold={bold ? "true" : undefined} data-sim={`outlook.person.${field}.${p.address}`} title={p.address} onClick={() => show({ msgId, p, field })}>
      {p.name}
    </button>
  );
}

/** The contact card: who they are, their address, and quick actions, as
 * the real Outlook shows when you select a name. */
function PersonCard({ card, winId, onClose }: { card: CardAt; winId: string; onClose: () => void }) {
  const { ctl, s } = useSim();
  const box = useRef<HTMLDivElement>(null);
  const c = s.mail.contacts.find((x) => x.address.toLowerCase() === card.p.address.toLowerCase());
  const external = !card.p.address.toLowerCase().endsWith("@northfieldsupplies.example");
  useEffect(() => {
    const away = (e: PointerEvent) => {
      if (box.current && !box.current.contains(e.target as Node) && !(e.target as HTMLElement).closest?.(".olk-person")) onClose();
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("keydown", esc, true);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("keydown", esc, true);
    };
  }, [onClose]);
  const where = card.field === "from" ? "Sent this email" : card.field === "cc" ? "Copied in (Cc) on this email" : "Sent to (To) on this email";
  return (
    <div ref={box} className="olk-pcard" role="dialog" aria-label={`Contact card for ${card.p.name}`} data-sim="outlook.personCard">
      <div className="olk-pcard-head">
        <Avatar p={card.p} size={48} />
        <div className="olk-pcard-who">
          <b>{card.p.name}</b>
          <span>{c?.detail ?? (external ? "Outside Northfield Supplies" : "Northfield Supplies")}</span>
        </div>
        <button type="button" className="olk-ibtn" aria-label="Close" data-sim="outlook.personCard.close" onClick={onClose}>
          {OI.close(14)}
        </button>
      </div>
      <div className="olk-pcard-role" data-sim={`outlook.personCard.${card.field}`}>
        {where}
      </div>
      <div className="olk-pcard-row">
        {OI.envelope(16)}
        <span className="olk-ellipsis">{card.p.address}</span>
      </div>
      <div className="olk-pcard-acts">
        <button
          type="button"
          className="olk-btn"
          data-sim="outlook.personCard.email"
          onClick={() => {
            onClose();
            ctl.mail.compose(winId, "new");
            ctl.mail.addRecipient(winId, "to", card.p, "card");
          }}
        >
          {OI.newMail(16)} Send email
        </button>
        <button
          type="button"
          className="olk-btn"
          data-sim="outlook.personCard.copy"
          onClick={() => {
            ctl.copyText(card.p.address, "outlook");
            onClose();
          }}
        >
          Copy email
        </button>
      </div>
    </div>
  );
}

/** The message body: paragraphs, real links that show their destination
 * on hover and never navigate. Formatted mail written here shows as HTML. */
function Body({ x, winId }: { x: Message; winId: string }) {
  const { ctl } = useSim();
  if (x.html) {
    return <div className="olk-body olk-body-html" data-sim="outlook.body" dangerouslySetInnerHTML={{ __html: cleanHtml(x.html) }} />;
  }
  const parts: ReactNode[] = [];
  const re = /\[\[link:([^\]]+)\]\]/g;
  let last = 0;
  let mt: RegExpExecArray | null;
  let k = 0;
  while ((mt = re.exec(x.body))) {
    parts.push(<span key={k++}>{x.body.slice(last, mt.index)}</span>);
    const link = x.links?.find((l) => l.id === mt![1]);
    if (link) parts.push(<LinkView key={k++} link={link} msgId={x.id} winId={winId} />);
    last = mt.index + mt[0].length;
  }
  parts.push(<span key={k++}>{x.body.slice(last)}</span>);
  return (
    <div className="olk-body" data-sim="outlook.body" onPointerLeave={() => ctl.mail.leaveLink(winId)}>
      {parts}
    </div>
  );
}

function LinkView({ link, msgId, winId }: { link: MailLink; msgId: string; winId: string }) {
  const { ctl } = useSim();
  return (
    <a
      href={link.href}
      className="olk-link"
      data-sim={`outlook.link.${link.id}`}
      onPointerEnter={() => ctl.mail.hoverLink(winId, msgId, link)}
      onPointerLeave={() => ctl.mail.leaveLink(winId)}
      onClick={(e) => {
        e.preventDefault();
        ctl.mail.clickLink(winId, msgId, link);
      }}
      onAuxClick={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
      draggable={false}
    >
      {link.text}
    </a>
  );
}

/* ---------- the attachment previewer ---------- */

export function Preview({ o, id }: { o: OutlookState; id: string }) {
  const { ctl, s } = useSim();
  const p = o.preview!;
  const fromMsg = s.mail.messages.find((x) => x.id === p.msgId);
  const a = fromMsg?.attachments.find((x) => x.id === p.attId) ?? (o.compose?.id === p.msgId ? o.compose.attachments.find((x) => x.id === p.attId) : undefined);
  if (!a) return null;
  const ext = a.name.split(".").pop()?.toLowerCase() ?? "";
  let page: ReactNode;
  const paper = readPaper(a.content);
  if (paper)
    page =
      ext === "pdf" ? (
        <div className="olk-pv-paper" data-sim="outlook.preview.paper">
          <PaperPdf doc={paper} />
        </div>
      ) : (
        <div className="olk-pv-photo" data-sim="outlook.preview.photo">
          <PaperPhoto doc={paper} />
        </div>
      );
  else if (ext === "txt") page = <pre className="olk-pv-text">{a.content}</pre>;
  else if (ext === "xlsx" || ext === "csv") {
    const rows = previewRows(a.content, a.name) ?? (a.preview ? a.preview.split("\n").map((r) => r.split(",")) : [["Name", "Mon", "Tue", "Wed", "Thu", "Fri", "Total"], ["Jordan Miles", "7.5", "7.5", "7.5", "7.5", "7.5", "37.5"]]);
    page = (
      <div className="olk-pv-sheet">
        <table>
          <tbody>
            <tr>
              <th />
              {rows[0].map((_, i) => (
                <th key={i}>{String.fromCharCode(65 + i)}</th>
              ))}
            </tr>
            {rows.map((r, i) => (
              <tr key={i}>
                <th>{i + 1}</th>
                {r.map((c, j) => (
                  <td key={j} data-head={i === 0}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  } else if (["jpg", "jpeg", "png"].includes(ext)) {
    page = (
      <div className="olk-pv-image">
        <FileGlyph name={a.name} size={96} />
      </div>
    );
  } else {
    // A document shows as its text; one only its app can read gets a card.
    const lines = attachmentLines(a.content, a.preview);
    const app = openerFor(a.name) ? appNameFor(a.name) : null;
    page = lines === null ? (
      <div className="olk-pv-page olk-pv-card" data-sim="outlook.preview.card">
        <FileGlyph name={a.name} size={56} />
        <b>{a.name}</b>
        <span className="olk-muted">{app ? `This file opens in ${app}.` : "This file has no preview."}</span>
        {app && !p.fromCompose && (
          <button className="olk-pv-btn" data-sim="outlook.preview.cardOpen" onClick={() => ctl.mail.openAttachment(id, p.msgId, p.attId)}>
            {OI.openApp(16)} Open in {app}
          </button>
        )}
      </div>
    ) : (
      <div className="olk-pv-page">
        {lines.length && lines[0] ? (
          lines.map((l, i) => (
            <div key={i} className={i === 0 ? "olk-pv-h" : undefined}>
              {l || " "}
            </div>
          ))
        ) : (
          <div className="olk-muted">This file has no preview.</div>
        )}
      </div>
    );
  }
  return (
    <div className="olk-preview" data-sim="outlook.preview" onPointerDown={(e) => e.stopPropagation()}>
      <div className="olk-pv-bar">
        <FileGlyph name={a.name} size={20} />
        <b className="olk-ellipsis">{a.name}</b>
        <span className="olk-pv-size">{fmtSize(a)}</span>
        <span style={{ flex: 1 }} />
        {!p.fromCompose && (
          <>
            <button className="olk-pv-btn" data-sim="outlook.preview.download" onClick={() => ctl.mail.saveAttachment(id, p.msgId, p.attId)}>
              {OI.download(16)} Download
            </button>
            {openerFor(a.name) && (
              <button className="olk-pv-btn" data-sim="outlook.preview.open" onClick={() => ctl.mail.openAttachment(id, p.msgId, p.attId)}>
                {OI.openApp(16)} Open in {appNameFor(a.name)}
              </button>
            )}
          </>
        )}
        <button className="olk-pv-btn" aria-label="Close preview" title="Close" data-sim="outlook.preview.close" autoFocus onClick={() => ctl.mail.closePreview(id)}>
          {OI.close(14)}
        </button>
      </div>
      <div className="olk-pv-stage" onPointerDown={(e) => e.target === e.currentTarget && ctl.mail.closePreview(id)}>
        {page}
      </div>
    </div>
  );
}
