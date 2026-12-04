"use client";

/* The iOS Phone app in its Classic layout (Favourites, Recents, Contacts,
 * Keypad, Voicemail): Recents with the info button and a call's details,
 * the contacts list and a contact card whose numbers call, and the
 * dialler. Tapping a number anywhere calls onCall with that number, so a
 * learner can ring the number on file. UK English as a UK iPhone shows it
 * ("Favourites"). */

import { useState } from "react";
import { Glyph, Monogram } from "./icons";
import { formatDialled, KEY_LETTERS, monogram } from "./logic";

export type PhoneTab = "favourites" | "recents" | "contacts" | "keypad" | "voicemail";

export type RecentCall = {
  id: string;
  /** The contact's name; leave out for a number that is not a contact. */
  name?: string;
  number: string;
  /** "mobile", "work", or for unknown numbers where it is from, "United Kingdom". */
  label?: string;
  /** "15:05", "Yesterday", "Monday". */
  when: string;
  missed?: boolean;
  outgoing?: boolean;
  /** For the details screen: "Today", and a duration like "2 minutes". */
  day?: string;
  duration?: string;
  /** Opens this contact from the details screen. */
  contactId?: string;
};

export type PhoneContact = {
  id: string;
  name: string;
  /** Under the name on the card: company or job title. */
  subtitle?: string;
  numbers: { label: string; number: string }[];
  email?: string;
};

function TabBar({ tab, onTab }: { tab: PhoneTab; onTab: (t: PhoneTab) => void }) {
  const items: { id: PhoneTab; label: string; g: React.ReactNode }[] = [
    { id: "favourites", label: "Favourites", g: <Glyph.star s={19} /> },
    { id: "recents", label: "Recents", g: <Glyph.clock s={19} /> },
    { id: "contacts", label: "Contacts", g: <Glyph.personCircle s={19} /> },
    { id: "keypad", label: "Keypad", g: <Glyph.keypad s={17} /> },
    { id: "voicemail", label: "Voicemail", g: <Glyph.voicemail s={21} /> },
  ];
  return (
    <div className="iph-tabs ibp-glass">
      {items.map((it) => (
        <button key={it.id} type="button" className="iph-tab" data-on={tab === it.id} onClick={() => onTab(it.id)}>
          <span className="iph-tab-g">{it.g}</span>
          {it.label}
        </button>
      ))}
    </div>
  );
}

function Recents({ calls, onCall, onInfo }: { calls: RecentCall[]; onCall: (n: string, name?: string) => void; onInfo: (id: string) => void }) {
  const [seg, setSeg] = useState<"all" | "missed">("all");
  const rows = seg === "all" ? calls : calls.filter((c) => c.missed);
  return (
    <div className="iph-pa-page">
      <div className="iph-pa-nav">
        <span className="iph-blue iph-pa-edit">Edit</span>
        <div className="iph-seg" role="group">
          <button type="button" data-on={seg === "all"} onClick={() => setSeg("all")}>
            All
          </button>
          <button type="button" data-on={seg === "missed"} onClick={() => setSeg("missed")}>
            Missed
          </button>
        </div>
        <span className="iph-pa-edit" />
      </div>
      <h1 className="ibp-title iph-pa-title">Recents</h1>
      <div className="iph-pa-scroll">
        {rows.map((c) => (
          <div key={c.id} className="iph-rec" data-missed={!!c.missed}>
            <span className="iph-rec-out" aria-hidden="true">
              {c.outgoing && (
                <svg width="10" height="10" viewBox="0 0 12 12">
                  <path d="M4 2.5h5.5V8M9.5 2.5L2.5 9.5" fill="none" stroke="#8e8e93" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              )}
            </span>
            <button type="button" className="iph-rec-main" onClick={() => onCall(c.number, c.name)}>
              <b>{c.name ?? c.number}</b>
              <small>{c.label ?? (c.name ? "mobile" : "United Kingdom")}</small>
            </button>
            <span className="iph-rec-when">{c.when}</span>
            <button type="button" className="iph-blue iph-rec-info" aria-label={`Details for ${c.name ?? c.number}`} onClick={() => onInfo(c.id)}>
              <Glyph.info s={17} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function CardActions({ number, onCall }: { number?: string; onCall: (n: string) => void }) {
  return (
    <div className="iph-card-acts">
      <span className="iph-card-act">
        <Glyph.message s={18} />
        message
      </span>
      <button type="button" className="iph-card-act" disabled={!number} onClick={() => number && onCall(number)}>
        <Glyph.handset s={18} />
        call
      </button>
      <span className="iph-card-act">
        <Glyph.video s={19} />
        video
      </span>
      <span className="iph-card-act">
        <Glyph.mail s={18} />
        mail
      </span>
    </div>
  );
}

export function ContactCard({ contact, backLabel = "Contacts", onBack, onCall }: { contact: PhoneContact; backLabel?: string; onBack?: () => void; onCall: (n: string, name?: string) => void }) {
  const call = (n: string) => onCall(n, contact.name);
  return (
    <div className="iph-card">
      <div className="iph-card-nav">
        <button type="button" className="ibp-glass ibp-round iph-card-back" aria-label={backLabel} onClick={() => onBack?.()}>
          <Glyph.chevronLeft s={13} />
        </button>
        <span className="ibp-glass ibp-pill iph-card-editbtn">Edit</span>
      </div>
      <div className="iph-card-scroll">
        <Monogram text={monogram(contact.name)} s={70} />
        <div className="iph-card-name">{contact.name}</div>
        {contact.subtitle && <div className="iph-card-sub">{contact.subtitle}</div>}
        <CardActions number={contact.numbers[0]?.number} onCall={call} />
        <div className="iph-card-box">
          {contact.numbers.map((n) => (
            <button key={n.number} type="button" className="iph-card-field" onClick={() => call(n.number)}>
              <small>{n.label}</small>
              <span className="iph-blue">{n.number}</span>
            </button>
          ))}
        </div>
        {contact.email && (
          <div className="iph-card-box">
            <div className="iph-card-field">
              <small>work</small>
              <span className="iph-blue">{contact.email}</span>
            </div>
          </div>
        )}
        <div className="iph-card-box iph-card-list">
          <span className="iph-blue">Send Message</span>
          <span className="iph-blue">Share Contact</span>
          <span className="iph-blue">Add to Favourites</span>
        </div>
      </div>
    </div>
  );
}

function CallInfo({ c, contact, onBack, onCall, onOpenContact }: { c: RecentCall; contact?: PhoneContact; onBack: () => void; onCall: (n: string, name?: string) => void; onOpenContact: () => void }) {
  const kind = c.missed ? "Missed Call" : c.outgoing ? "Outgoing Call" : "Incoming Call";
  return (
    <div className="iph-card">
      <div className="iph-card-nav">
        <button type="button" className="ibp-glass ibp-round iph-card-back" aria-label="Recents" onClick={onBack}>
          <Glyph.chevronLeft s={13} />
        </button>
        {contact && (
          <button type="button" className="ibp-glass ibp-pill iph-card-editbtn" onClick={onOpenContact}>
            Contact
          </button>
        )}
      </div>
      <div className="iph-card-scroll">
        <Monogram text={c.name ? monogram(c.name) : ""} s={70} />
        <div className="iph-card-name">{c.name ?? c.number}</div>
        {!c.name && c.label && <div className="iph-card-sub">{c.label}</div>}
        <CardActions number={c.number} onCall={(n) => onCall(n, c.name)} />
        <div className="iph-card-box iph-card-log">
          <b>{c.day ?? "Today"}</b>
          <div className="iph-card-logrow">
            <span>{c.when}</span>
            <span>{kind}</span>
            <span className="iph-grey">{c.missed ? "" : c.duration ?? ""}</span>
          </div>
        </div>
        <div className="iph-card-box">
          <button type="button" className="iph-card-field" onClick={() => onCall(c.number, c.name)}>
            <small>{c.name ? c.label ?? "mobile" : "phone"}</small>
            <span className="iph-blue">{c.number}</span>
          </button>
        </div>
        {!c.name && (
          <div className="iph-card-box iph-card-list">
            <span className="iph-blue">Create New Contact</span>
            <span className="iph-blue">Add to Existing Contact</span>
          </div>
        )}
        <div className="iph-card-box iph-card-list">
          <span className="ibp-red">Block Caller</span>
        </div>
      </div>
    </div>
  );
}

function Contacts({ contacts, onOpen, me }: { contacts: PhoneContact[]; onOpen: (id: string) => void; me?: string }) {
  const sorted = [...contacts].sort((a, b) => a.name.localeCompare(b.name));
  const letters: string[] = [];
  for (const c of sorted) {
    const l = c.name[0].toUpperCase();
    if (!letters.includes(l)) letters.push(l);
  }
  return (
    <div className="iph-pa-page">
      <div className="iph-pa-nav">
        <span className="iph-pa-edit" />
        <span />
        <span className="iph-blue iph-pa-plus" aria-hidden="true">
          <Glyph.plus s={15} />
        </span>
      </div>
      <h1 className="ibp-title iph-pa-title">Contacts</h1>
      <div className="iph-pa-search">
        <Glyph.search s={12} />
        Search
      </div>
      <div className="iph-pa-scroll">
        {me && (
          <div className="iph-me">
            <Monogram text={monogram(me)} s={40} />
            <span>
              <b>{me}</b>
              <small>My Card</small>
            </span>
          </div>
        )}
        {letters.map((l) => (
          <div key={l}>
            <div className="iph-letter">{l}</div>
            {sorted
              .filter((c) => c.name[0].toUpperCase() === l)
              .map((c) => {
                const parts = c.name.split(" ");
                const last = parts.length > 1 ? parts.pop() : "";
                return (
                  <button key={c.id} type="button" className="iph-crow" onClick={() => onOpen(c.id)}>
                    {parts.join(" ")} {last && <b>{last}</b>}
                  </button>
                );
              })}
          </div>
        ))}
      </div>
      <div className="iph-index" aria-hidden="true">
        {"ABCDEFGHIJKLMNOPQRSTUVWXYZ#".split("").map((l) => (
          <span key={l}>{l}</span>
        ))}
      </div>
    </div>
  );
}

export function Dialler({ initial = "", onCall }: { initial?: string; onCall: (n: string) => void }) {
  const [d, setD] = useState(initial);
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
  return (
    <div className="iph-dial">
      <div className="iph-dial-num" data-empty={!d}>
        {formatDialled(d)}
      </div>
      <div className="iph-dial-add">{d ? "Add Number" : ""}</div>
      <div className="iph-dial-keys">
        {keys.map((k) => (
          <button key={k} type="button" className="iph-dkey" aria-label={k} onClick={() => setD((x) => (x.length < 15 ? x + k : x))}>
            <b data-sym={k === "*" || k === "#"}>{k}</b>
            {KEY_LETTERS[k] && <small>{KEY_LETTERS[k]}</small>}
          </button>
        ))}
        <span />
        <button type="button" className="iph-dkey iph-green iph-dial-call" aria-label="Call" onClick={() => d && onCall(d)}>
          <Glyph.handset s={24} />
        </button>
        {d ? (
          <button type="button" className="iph-dial-del" aria-label="Delete" onClick={() => setD((x) => x.slice(0, -1))}>
            <Glyph.backspaceFill s={22} />
          </button>
        ) : (
          <span />
        )}
      </div>
    </div>
  );
}

export function PhoneApp({
  recents = [],
  contacts = [],
  me,
  initialTab = "recents",
  initialContact,
  initialInfo,
  initialDigits,
  onCall,
}: {
  recents?: RecentCall[];
  contacts?: PhoneContact[];
  /** The owner's name for "My Card". */
  me?: string;
  initialTab?: PhoneTab;
  /** Open on this contact's card. */
  initialContact?: string;
  /** Open on this recent call's details. */
  initialInfo?: string;
  initialDigits?: string;
  /** Any number tapped or dialled. */
  onCall: (number: string, name?: string) => void;
}) {
  const [tab, setTab] = useState<PhoneTab>(initialContact ? "contacts" : initialInfo ? "recents" : initialTab);
  const [contact, setContact] = useState<string | null>(initialContact ?? null);
  const [info, setInfo] = useState<string | null>(initialInfo ?? null);
  const openC = contacts.find((c) => c.id === contact);
  const openI = recents.find((c) => c.id === info);

  let page: React.ReactNode;
  if (tab === "contacts" && openC) page = <ContactCard contact={openC} onBack={() => setContact(null)} onCall={onCall} />;
  else if (tab === "contacts") page = <Contacts contacts={contacts} me={me} onOpen={setContact} />;
  else if (tab === "recents" && openI)
    page = (
      <CallInfo
        c={openI}
        contact={contacts.find((x) => x.id === openI.contactId)}
        onBack={() => setInfo(null)}
        onCall={onCall}
        onOpenContact={() => {
          setContact(openI.contactId ?? null);
          setTab("contacts");
        }}
      />
    );
  else if (tab === "recents") page = <Recents calls={recents} onCall={onCall} onInfo={setInfo} />;
  else if (tab === "keypad") page = <Dialler initial={initialDigits} onCall={(n) => onCall(n)} />;
  else
    page = (
      <div className="iph-pa-page">
        <div className="iph-pa-nav" />
        <h1 className="ibp-title iph-pa-title">{tab === "favourites" ? "Favourites" : "Voicemail"}</h1>
        <div className="iph-pa-empty">{tab === "favourites" ? "No Favourites" : "No Voicemail"}</div>
      </div>
    );

  return (
    <div className="iph-pa">
      {page}
      <TabBar
        tab={tab}
        onTab={(t) => {
          setTab(t);
          if (t !== "contacts") setContact(null);
          if (t !== "recents") setInfo(null);
        }}
      />
    </div>
  );
}
