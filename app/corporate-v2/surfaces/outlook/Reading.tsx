"use client";

/* One message open in the reading pane, built on the approved inbox
 * Outlook's classes: the subject, the message card with the sender, the To
 * and Cc lines, the time, attachment chips, the body and Reply / Reply all /
 * Forward. Hovering a name opens the compact profile card; clicking opens
 * the full one. Works for Inbox and Sent Items alike. */

import { useEffect, useRef, useState } from "react";
import { AttachmentChip, Av } from "./bits";
import { ContactCard } from "./ContactCard";
import { Fx } from "./icons";
import type { MailItem, Person, Recipient } from "./types";

export type CardState = { address: string; full: boolean } | null;

export function Reading({
  m,
  people,
  initialCard = null,
  onCard,
  onAttachment,
  onCall,
}: {
  m: MailItem;
  /** Everyone whose card can open, by address (sender and recipients). */
  people?: Person[];
  initialCard?: CardState;
  onCard?: (address: string, full: boolean) => void;
  onAttachment?: (id: string) => void;
  onCall?: (number: string) => void;
}) {
  const [card, setCard] = useState<CardState>(initialCard);
  const hoverT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const leaveT = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => setCard(initialCard), [m.id]); // eslint-disable-line react-hooks/exhaustive-deps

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
    setCard({ address, full });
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
    <div className="ibo-read-scroll">
      <div className="ibo-read-subject">
        <h1>{m.subject}</h1>
      </div>
      <article className="ibo-card">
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
              <span className="ibo-ibtn ibo-t-purple" title="Reply">
                <Fx n="arrow_reply_20_regular" s={20} />
              </span>
              <span className="ibo-ibtn ibo-t-purple" title="Reply all">
                <Fx n="arrow_reply_all_20_regular" s={20} />
              </span>
              <span className="ibo-ibtn ibo-t-blue" title="Forward">
                <Fx n="arrow_forward_20_regular" s={20} />
              </span>
              <span className="ibo-ibtn" title="More actions">
                <Fx n="more_horizontal_20_regular" s={20} />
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
          {m.body.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        <div className="ibo-card-foot">
          <span className="ibo-btn">
            <span className="ibo-t-purple">
              <Fx n="arrow_reply_20_regular" s={16} />
            </span>
            Reply
          </span>
          <span className="ibo-btn">
            <span className="ibo-t-purple">
              <Fx n="arrow_reply_all_20_regular" s={16} />
            </span>
            Reply all
          </span>
          <span className="ibo-btn">
            <span className="ibo-t-blue">
              <Fx n="arrow_forward_20_regular" s={16} />
            </span>
            Forward
          </span>
        </div>
      </article>
    </div>
  );
}
