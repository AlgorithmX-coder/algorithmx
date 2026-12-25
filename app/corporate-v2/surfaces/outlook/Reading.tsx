"use client";

/* One message open in the reading pane, built on the approved inbox
 * Outlook's classes: the subject, the message card with the sender, the To
 * and Cc lines, the time, attachment chips, the body and Reply / Reply all /
 * Forward. Hovering a name opens the compact profile card; clicking opens
 * the full one. A link or button in the body shows its true address in
 * Outlook's tooltip and in the status line on hover; a click goes back to
 * the caller and opens nothing. More actions (...) carries Report, as the
 * approved inbox Outlook's does. Works for Inbox and Sent Items alike. */

import { useEffect, useRef, useState, type ReactNode, type MouseEvent as RMouseEvent, type PointerEvent as RPointerEvent } from "react";
import { AttachmentChip, Av } from "./bits";
import { ContactCard } from "./ContactCard";
import { SummarizeButton, SummaryCard } from "./Copilot";
import { Fx } from "./icons";
import { useFlyout } from "@/app/corporate-v2/inbox/flyout";
import type { MailItem, MailLink, OutlookCopilot, Person, Recipient, ReportHow } from "./types";

export type CardState = { address: string; full: boolean } | null;

export function Reading({
  m,
  people,
  initialCard = null,
  onCard,
  onAttachment,
  onCall,
  junk,
  menuOpen = false,
  onMenu,
  onReport,
  onLink,
  onStatus,
  copilot,
  onReply,
}: {
  m: MailItem;
  /** Everyone whose card can open, by address (sender and recipients). */
  people?: Person[];
  initialCard?: CardState;
  onCard?: (address: string, full: boolean) => void;
  onAttachment?: (id: string) => void;
  onCall?: (number: string) => void;
  /** In Junk Email: Outlook's banner over the message. */
  junk?: boolean;
  /** The message's More actions menu. */
  menuOpen?: boolean;
  onMenu?: () => void;
  onReport?: (how: ReportHow) => void;
  /** A link or button in the body was clicked. Nothing opens. */
  onLink?: (href: string) => void;
  /** The browser-style status line: the address under the pointer, or null. */
  onStatus?: (href: string | null) => void;
  /** O2: Summarize beside the subject and Summary by Copilot over the
   * message. Only when the tool is Copilot. */
  copilot?: Pick<OutlookCopilot, "summary" | "onSummarize" | "onSummaryClose" | "onCite" | "onSummaryFeedback">;
  /** Reply (false) or Reply all (true) was pressed. Without it the buttons
   * are drawn and do nothing, as before. */
  onReply?: (all: boolean) => void;
}) {
  /* A reply button: a real button when the caller answers it. */
  const act = (all: boolean, cls: string, title: string | undefined, kids: ReactNode) =>
    onReply ? (
      <button type="button" className={cls} title={title} onClick={() => onReply(all)}>
        {kids}
      </button>
    ) : (
      <span className={cls} title={title}>
        {kids}
      </span>
    );
  const [card, setCard] = useState<CardState>(initialCard);
  const [tip, setTip] = useState<{ href: string; x: number; y: number } | null>(null);
  const pane = useRef<HTMLDivElement>(null);
  const hoverT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const leaveT = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => setCard(initialCard), [m.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(
    () => () => {
      if (hoverT.current) clearTimeout(hoverT.current);
      if (leaveT.current) clearTimeout(leaveT.current);
      onStatus?.(null);
    },
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const linkProps = (href: string) => ({
    href,
    onPointerEnter: (e: RPointerEvent<HTMLAnchorElement>) => {
      const r = e.currentTarget.getBoundingClientRect();
      const p = pane.current!.getBoundingClientRect();
      setTip({ href, x: r.left - p.left + pane.current!.scrollLeft, y: r.bottom - p.top + pane.current!.scrollTop + 6 });
      onStatus?.(href);
    },
    onPointerLeave: () => {
      setTip(null);
      onStatus?.(null);
    },
    onClick: (e: RMouseEvent<HTMLAnchorElement>) => {
      e.preventDefault();
      onLink?.(href);
    },
    onAuxClick: (e: RMouseEvent<HTMLAnchorElement>) => e.preventDefault(),
    onContextMenu: (e: RMouseEvent<HTMLAnchorElement>) => e.preventDefault(),
    draggable: false,
  });
  const linkPara = (l: MailLink, i: number) => (
    <p key={i}>
      <a className={l.style === "button" ? "ibo-mailbtn" : "ibo-link"} {...linkProps(l.href)}>
        {l.label}
      </a>
    </p>
  );

  useEffect(() => {
    if (!card) return;
    const away = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest?.(".ibo-pcard, .ibo-person")) setCard(null);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setCard(null);
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("keydown", esc);
    };
  }, [card]);

  const personOf = (address: string, name?: string): Person => people?.find((p) => p.address.toLowerCase() === address.toLowerCase()) ?? { name: name || address, address };
  const open = (address: string, full: boolean) => {
    /* A click opens the full card at once: the hover's pending compact
     * card and any pending close must not land after it. */
    if (full) {
      if (hoverT.current) clearTimeout(hoverT.current);
      if (leaveT.current) clearTimeout(leaveT.current);
    }
    setCard((c) => (c?.full && !full && c.address === address ? c : { address, full }));
    onCard?.(address, full);
  };
  const enter = (address: string) => {
    if (leaveT.current) clearTimeout(leaveT.current);
    if (card?.full) return;
    hoverT.current = setTimeout(() => open(address, false), 450);
  };
  const leave = () => {
    if (hoverT.current) clearTimeout(hoverT.current);
    if (card?.full) return;
    leaveT.current = setTimeout(() => setCard(null), 400);
  };
  const keep = () => leaveT.current && clearTimeout(leaveT.current);

  const name = (r: Recipient | Person, slot: string) => (
    <button
      key={`${slot}-${r.address}`}
      type="button"
      className="ibo-person"
      data-slot={slot}
      onPointerEnter={() => enter(r.address)}
      onPointerLeave={leave}
      onClick={() => open(r.address, true)}
    >
      {r.name || r.address}
    </button>
  );
  const list = (rs: Recipient[], slot: string) =>
    rs.map((r, i) => (
      <span key={r.id}>
        {name(r, slot)}
        {i < rs.length - 1 && "; "}
      </span>
    ));
  const shown = card ? personOf(card.address) : null;

  return (
    <div className="ibo-read-scroll" ref={pane}>
      {copilot ? (
        <>
          <div className="ibo-read-subject olc-subject">
            <h1>{m.subject}</h1>
            <SummarizeButton on={!!copilot.summary && copilot.summary.state !== "ready"} onClick={copilot.onSummarize} />
          </div>
          {copilot.summary && <SummaryCard s={copilot.summary} onClose={copilot.onSummaryClose} onCite={copilot.onCite} onFeedback={copilot.onSummaryFeedback} />}
        </>
      ) : (
        <div className="ibo-read-subject">
          <h1>{m.subject}</h1>
        </div>
      )}
      <article className="ibo-card">
        {junk && (
          <div className="ibo-banner">
            <Fx n="info_20_regular" s={16} />
            <span>You marked this message as junk. We&apos;ll delete it after 30 days.</span>
            <span className="ibo-btn ibo-btn-sm">It&apos;s not junk</span>
          </div>
        )}
        <header className="ibo-card-head">
          <Av name={m.from.name} seed={m.from.address} s={40} />
          <div className="ibo-card-who">
            <div className="ibo-card-from">
              {name(m.from, "from")}
              <span className="ibo-addr">&lt;{m.from.address}&gt;</span>
            </div>
            <div className="ibo-card-to olx-to">
              To: <span className="ibo-to">{list(m.to, "to")}</span>
            </div>
            {m.cc && m.cc.length > 0 && (
              <div className="ibo-card-to olx-to">
                Cc: <span className="ibo-to">{list(m.cc, "cc")}</span>
              </div>
            )}
            {shown && card && (
              <ContactCard
                p={shown}
                variant={card.full ? "full" : "compact"}
                onEnter={keep}
                onLeave={leave}
                onCall={onCall}
                onExpand={() => open(card.address, true)}
              />
            )}
          </div>
          <div className="ibo-card-side">
            <span className="ibo-card-acts">
              <span className="ibo-ibtn" title="React">
                <Fx n="emoji_20_regular" s={20} />
              </span>
              {act(false, "ibo-ibtn ibo-t-purple", "Reply", <Fx n="arrow_reply_20_regular" s={20} />)}
              {act(true, "ibo-ibtn ibo-t-purple", "Reply all", <Fx n="arrow_reply_all_20_regular" s={20} />)}
              <span className="ibo-ibtn ibo-t-blue" title="Forward">
                <Fx n="arrow_forward_20_regular" s={20} />
              </span>
              <span className="ibo-menuwrap" data-ibo-menu="">
                <button type="button" className="ibo-ibtn" title="More actions" aria-label="More actions" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => onMenu?.()}>
                  <Fx n="more_horizontal_20_regular" s={20} />
                </button>
                {menuOpen && <MoreMenu onReport={(how) => onReport?.(how)} />}
              </span>
            </span>
            <span className="ibo-card-time">{m.when}</span>
          </div>
        </header>
        {m.attachments && m.attachments.length > 0 && (
          <div className="olx-atts olx-atts-read">
            {m.attachments.map((a) => (
              <AttachmentChip key={a.id} a={a} end="more" onOpen={() => onAttachment?.(a.id)} />
            ))}
          </div>
        )}
        <div className="ibo-body-text">
          {m.body.map((p, i) => (typeof p === "string" ? <p key={i}>{p}</p> : linkPara(p, i)))}
        </div>
        <div className="ibo-card-foot">
          {act(
            false,
            "ibo-btn",
            undefined,
            <>
              <span className="ibo-t-purple">
                <Fx n="arrow_reply_20_regular" s={16} />
              </span>
              Reply
            </>,
          )}
          {act(
            true,
            "ibo-btn",
            undefined,
            <>
              <span className="ibo-t-purple">
                <Fx n="arrow_reply_all_20_regular" s={16} />
              </span>
              Reply all
            </>,
          )}
          <span className="ibo-btn">
            <span className="ibo-t-blue">
              <Fx n="arrow_forward_20_regular" s={16} />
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

/** The message's More actions menu, as the approved inbox Outlook draws it:
 * Report opens its own submenu. */
export function MoreMenu({ onReport }: { onReport: (how: ReportHow) => void }) {
  const [sub, setSub] = useState(false);
  /* Report's submenu is placed beside the menu, whole and on top of the
   * email list, not clipped by the reading pane (inbox/flyout.ts). */
  const flyout = useFlyout(sub);
  return (
    <div className="ibo-menu ibo-menu-right" role="menu">
      <span className="ibo-mi" aria-disabled="true">
        <Fx n="arrow_reply_20_regular" s={20} />
        Reply
      </span>
      <span className="ibo-mi" aria-disabled="true">
        <Fx n="arrow_reply_all_20_regular" s={20} />
        Reply all
      </span>
      <span className="ibo-mi" aria-disabled="true">
        <Fx n="arrow_forward_20_regular" s={20} />
        Forward
      </span>
      <i className="ibo-mi-sep" />
      <span className="ibo-mi" aria-disabled="true">
        <Fx n="delete_20_regular" s={20} />
        Delete
      </span>
      <span className="ibo-mi" aria-disabled="true">
        <Fx n="mail_unread_20_regular" s={20} />
        Mark as unread
      </span>
      <span className="ibo-mi" aria-disabled="true">
        <Fx n="flag_20_regular" s={20} />
        Flag
      </span>
      <i className="ibo-mi-sep" />
      <span className="ibo-mi-wrap" ref={flyout.row} onPointerEnter={() => setSub(true)} onPointerLeave={() => setSub(false)}>
        <button type="button" role="menuitem" className="ibo-mi" aria-haspopup="menu" aria-expanded={sub} onClick={() => setSub(!sub)}>
          <span className="ibo-red">
            <Fx n="shield_error_20_regular" s={20} />
          </span>
          Report
          <Fx n="chevron_right_12_regular" s={12} className="ibo-mi-chev" />
        </button>
        {sub && (
          <div className="ibo-menu ibo-submenu" role="menu" ref={flyout.fly} style={flyout.style}>
            <ReportItems onReport={onReport} />
          </div>
        )}
      </span>
      <span className="ibo-mi" aria-disabled="true">
        <Fx n="print_20_regular" s={20} />
        Print
      </span>
    </div>
  );
}

/** Report phishing and Report junk, in the ribbon's menu and the submenu. */
export function ReportItems({ onReport }: { onReport: (how: ReportHow) => void }) {
  return (
    <>
      <button type="button" role="menuitem" className="ibo-mi" onClick={() => onReport("phishing")}>
        <span className="ibo-red">
          <Fx n="shield_error_20_regular" s={20} />
        </span>
        Report phishing
      </button>
      <button type="button" role="menuitem" className="ibo-mi" onClick={() => onReport("junk")}>
        <span className="ibo-amber">
          <Fx n="prohibited_20_regular" s={20} />
        </span>
        Report junk
      </button>
    </>
  );
}
