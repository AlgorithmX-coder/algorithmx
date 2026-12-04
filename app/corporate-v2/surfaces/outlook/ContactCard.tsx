"use client";

/* Microsoft's profile card, as Outlook opens it on a name. "compact" is the
 * hover card of the approved inbox Outlook (same classes, same look);
 * "full" is the card opened by a click: larger, with every contact detail
 * Outlook holds for the person, the address large enough to read letter by
 * letter and selectable as text. */

import { Av } from "./bits";
import { Fx } from "./icons";
import type { Person } from "./types";

export function ContactCard({
  p,
  variant,
  onEnter,
  onLeave,
  onCall,
  onExpand,
}: {
  p: Person;
  variant: "compact" | "full";
  onEnter?: () => void;
  onLeave?: () => void;
  onCall?: (number: string) => void;
  onExpand?: () => void;
}) {
  const sub = [p.title, p.department].filter(Boolean).join(", ");
  if (variant === "compact") {
    return (
      <div className="ibo-pcard" role="dialog" aria-label={`Contact card for ${p.name}`} onPointerEnter={onEnter} onPointerLeave={onLeave}>
        <div className="ibo-pcard-top">
          <Av name={p.name} seed={p.address} s={56} />
          <div className="ibo-pcard-who">
            <b>{p.name}</b>
            {sub ? <span className="ibo-ellipsis">{sub}</span> : <span className="ibo-ellipsis">{p.address}</span>}
          </div>
        </div>
        <Acts />
        <div className="ibo-pcard-sec">
          <b>Contact</b>
          <div className="ibo-pcard-row">
            <Fx n="mail_20_regular" s={16} />
            <span>
              <small>Email</small>
              <span className="ibo-pcard-mail">{p.address}</span>
            </span>
          </div>
          <button type="button" className="olx-pc-more" onClick={onExpand}>
            Show more
            <Fx n="chevron_down_12_regular" s={12} />
          </button>
        </div>
      </div>
    );
  }
  const rows: { icon: string; label: string; value: string; kind?: "mail" | "tel" }[] = [{ icon: "mail_20_regular", label: "Email", value: p.address, kind: "mail" }];
  if (p.workPhone) rows.push({ icon: "call_20_regular", label: "Work phone", value: p.workPhone, kind: "tel" });
  if (p.mobile) rows.push({ icon: "phone_20_regular", label: "Mobile", value: p.mobile, kind: "tel" });
  if (p.office) rows.push({ icon: "location_20_regular", label: "Office location", value: p.office });
  if (p.company) rows.push({ icon: "building_20_regular", label: "Company", value: p.company });
  return (
    <div className="ibo-pcard olx-pcard-full" role="dialog" aria-label={`Contact card for ${p.name}`} onPointerEnter={onEnter} onPointerLeave={onLeave}>
      <div className="olx-pcf-top">
        <Av name={p.name} seed={p.address} s={72} />
        <div className="olx-pcf-who">
          <b>{p.name}</b>
          {sub && <span>{sub}</span>}
          {p.company && !sub && <span>{p.company}</span>}
        </div>
      </div>
      <Acts />
      <div className="olx-pcf-tabs" role="tablist">
        <span className="olx-pcf-tab" data-active="true" role="tab" aria-selected="true">
          Contact
        </span>
        {p.manager && (
          <span className="olx-pcf-tab" role="tab" aria-selected="false">
            Organisation
          </span>
        )}
      </div>
      <div className="olx-pcf-sec">
        <b>Contact information</b>
        {rows.map((r) => (
          <div key={r.label} className="olx-pcf-row">
            <Fx n={r.icon} s={20} />
            <span>
              <small>{r.label}</small>
              {r.kind === "tel" ? (
                <button type="button" className="olx-pcf-val olx-pcf-link" onClick={() => onCall?.(r.value)}>
                  {r.value}
                </button>
              ) : (
                <span className={`olx-pcf-val${r.kind === "mail" ? " olx-pcf-mail" : ""}`}>{r.value}</span>
              )}
            </span>
            {r.kind === "mail" && (
              <span className="ibo-ibtn olx-pcf-copy" title="Copy">
                <Fx n="copy_20_regular" s={16} />
              </span>
            )}
          </div>
        ))}
      </div>
      {p.manager && (
        <div className="olx-pcf-sec">
          <b>Reports to</b>
          <div className="olx-pcf-mgr">
            <Av name={p.manager} seed={p.manager} s={32} />
            <span>{p.manager}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function Acts() {
  return (
    <div className="ibo-pcard-acts">
      <span title="Send email">
        <Fx n="mail_20_regular" s={20} />
      </span>
      <span title="Chat">
        <Fx n="chat_20_regular" s={20} />
      </span>
      <span title="Call">
        <Fx n="call_20_regular" s={20} />
      </span>
      <span title="More options">
        <Fx n="more_horizontal_20_regular" s={20} />
      </span>
    </div>
  );
}
