"use client";

/* Outlook's People: the company directory. Left, the people folders; in the
 * middle, the directory list (filtered by what is typed in Outlook's search
 * box); right, the chosen colleague's contact details. Pressing a phone
 * number goes back to the caller through onCall; nothing dials. */

import { Av } from "./bits";
import { Fx } from "./icons";
import type { Person } from "./types";

export function matchPeople(people: Person[], q: string): Person[] {
  const t = q.trim().toLowerCase();
  if (!t) return people;
  return people.filter((p) => [p.name, p.address, p.title, p.department].some((f) => f?.toLowerCase().includes(t)));
}

export function PeopleFolders({ count }: { count: number }) {
  const row = (icon: string, name: string, active = false, n?: number) => (
    <button key={name} type="button" className="ibo-fp-item" data-active={active}>
      <span className="ibo-fp-ico">
        <Fx n={icon} s={20} />
      </span>
      <span className="ibo-fp-name">{name}</span>
      {n !== undefined && n > 0 && <span className="olx-fp-n">{n}</span>}
    </button>
  );
  return (
    <div className="ibo-folders" role="navigation" aria-label="People folders">
      {row("star_20_regular", "Favourites")}
      <div className="ibo-fp-head">
        <Fx n="chevron_down_12_regular" s={12} />
        Your contacts
      </div>
      {row("contact_card_20_regular", "All contacts")}
      {row("people_list_20_regular", "All contact lists")}
      <div className="ibo-fp-head">
        <Fx n="chevron_down_12_regular" s={12} />
        Directory
      </div>
      {row("organization_20_regular", "All users", true, count)}
      {row("people_20_regular", "All groups")}
    </div>
  );
}

export function PeopleList({ people, selected, query, onSelect }: { people: Person[]; selected?: string | null; query: string; onSelect?: (address: string) => void }) {
  const shown = matchPeople(people, query);
  const sorted = [...shown].sort((a, b) => a.name.localeCompare(b.name));
  let letter = "";
  return (
    <section className="ibo-list" aria-label="People list">
      <div className="ibo-list-head">
        <span className="ibo-list-title">{query.trim() ? "Search results" : "All users"}</span>
        <span className="ibo-ibtn" style={{ marginLeft: "auto" }} title="Sort">
          <Fx n="arrow_sort_20_regular" s={16} />
        </span>
      </div>
      <div className="ibo-list-scroll">
        {sorted.length === 0 ? (
          <div className="ibo-empty">
            <b>We didn&apos;t find anything</b>
            <span>Check the spelling or try a different search.</span>
          </div>
        ) : (
          sorted.map((p) => {
            const head = p.name[0].toUpperCase() !== letter && !query.trim();
            letter = p.name[0].toUpperCase();
            return (
              <div key={p.address}>
                {head && <div className="ibo-group olx-letter">{letter}</div>}
                <button type="button" className="olx-prow" data-selected={selected === p.address} onClick={() => onSelect?.(p.address)}>
                  <Av name={p.name} seed={p.address} s={32} />
                  <span className="olx-prow-text">
                    <span className="olx-prow-name">{p.name}</span>
                    <span className="olx-prow-sub">{[p.title, p.department].filter(Boolean).join(", ") || p.address}</span>
                  </span>
                </button>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

export function PersonDetails({ p, onCall, onEmail }: { p: Person | null; onCall?: (number: string, p: Person) => void; onEmail?: (p: Person) => void }) {
  if (!p) {
    return (
      <section className="ibo-read" aria-label="Contact details">
        <div className="ibo-read-empty">
          <Fx n="person_24_color" s={64} />
          <b>Select a person to see their details</b>
        </div>
      </section>
    );
  }
  const sub = [p.title, p.department].filter(Boolean).join(", ");
  const tel = (label: string, v?: string, icon = "call_20_regular") =>
    v ? (
      <div className="olx-pd-row">
        <Fx n={icon} s={20} />
        <span>
          <small>{label}</small>
          <button type="button" className="olx-pcf-link" onClick={() => onCall?.(v, p)}>
            {v}
          </button>
        </span>
      </div>
    ) : null;
  return (
    <section className="ibo-read" aria-label="Contact details">
      <div className="ibo-read-scroll olx-pd">
        <div className="olx-pd-top">
          <Av name={p.name} seed={p.address} s={96} />
          <div className="olx-pd-who">
            <h1>{p.name}</h1>
            {sub && <span>{sub}</span>}
            {p.company && <span className="olx-pd-co">{p.company}</span>}
          </div>
        </div>
        <div className="olx-pd-acts">
          <button type="button" className="ibo-btn" onClick={() => onEmail?.(p)}>
            <span className="ibo-t-blue">
              <Fx n="mail_20_regular" s={16} />
            </span>
            Send email
          </button>
          <span className="ibo-btn">
            <span className="ibo-t-purple">
              <Fx n="chat_20_regular" s={16} />
            </span>
            Chat
          </span>
          <span className="ibo-btn">
            <span className="ibo-t-blue">
              <Fx n="calendar_add_20_regular" s={16} />
            </span>
            Schedule a meeting
          </span>
          <span className="ibo-ibtn" title="More actions">
            <Fx n="more_horizontal_20_regular" s={20} />
          </span>
        </div>
        <div className="olx-pd-card">
          <b>Contact information</b>
          <div className="olx-pd-row">
            <Fx n="mail_20_regular" s={20} />
            <span>
              <small>Email</small>
              <span className="olx-pcf-mail">{p.address}</span>
            </span>
          </div>
          {tel("Work phone", p.workPhone)}
          {tel("Mobile", p.mobile, "phone_20_regular")}
          {p.office && (
            <div className="olx-pd-row">
              <Fx n="location_20_regular" s={20} />
              <span>
                <small>Office location</small>
                <span>{p.office}</span>
              </span>
            </div>
          )}
        </div>
        {p.manager && (
          <div className="olx-pd-card">
            <b>Organisation</b>
            <small className="olx-pd-small">Reports to</small>
            <div className="olx-pcf-mgr">
              <Av name={p.manager} seed={p.manager} s={32} />
              <span>{p.manager}</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
