"use client";

import { useState } from "react";
import { initialOf } from "./bits";

/** One adult, with the dates already written out by the server so staff and
 *  the server never disagree about which day it was. */
export interface PersonView {
  id: string;
  name: string | null;
  email: string | null;
  isHead: boolean;
  joined: string | null;
  invited: string | null;
  lastSignIn: string | null;
  /** The whole link, only while the invite is unused. */
  inviteLink: string | null;
}

/**
 * Who we set up at a school, and whoever has joined since.
 *
 * Reading and copying only. Adding and removing staff belong to the licence
 * holder, on /schools/overview.
 */
export default function PeopleCard({ people, lead }: { people: PersonView[]; lead: string }) {
  const [copied, setCopied] = useState<string | null>(null);
  const [byHand, setByHand] = useState<string | null>(null);

  async function copy(p: PersonView) {
    if (!p.inviteLink) return;
    setByHand(null);
    try {
      await navigator.clipboard.writeText(p.inviteLink);
      setCopied(p.id);
      window.setTimeout(() => setCopied((c) => (c === p.id ? null : c)), 2500);
    } catch {
      setByHand(p.inviteLink);
    }
  }

  return (
    <section className="ad-card ad-table-wrap">
      <div className="ad-panel-head">
        <div>
          <h2 className="ad-h2">People <span className="ad-n">{people.length}</span></h2>
          <p className="ad-note">Who has been set up here. An invite link only works for the address beside it.</p>
        </div>
      </div>
      {byHand && <div className="ad-err ad-inset">The browser would not copy it. Copy this link by hand: {byHand}</div>}
      <table className="ad-table ad-list">
        <thead>
          <tr><th>Person</th><th>Role</th><th>Status</th><th>Last signed in</th><th>Invite link</th></tr>
        </thead>
        <tbody>
          {people.map((p) => (
            <tr key={p.id}>
              <td className="ad-cell-main">
                <div className="ad-who">
                  <span className="ad-ava" aria-hidden="true">{initialOf(p.name ?? p.email)}</span>
                  {/* The name first, the address under it (owner, 2026-12-04). */}
                  <span>
                    {p.name && <b>{p.name}</b>}
                    {p.email ? (p.name ? <small><a href={`mailto:${p.email}`}>{p.email}</a></small> : <a href={`mailto:${p.email}`}>{p.email}</a>) : !p.name && "No name or email"}
                  </span>
                </div>
              </td>
              <td data-label="Role">{p.isHead ? "Licence holder" : lead}</td>
              <td data-label="Status">
                {p.joined ? (
                  <><span className="ad-chip paid">Joined</span><small>{p.joined}</small></>
                ) : (
                  <><span className="ad-chip trial">Not joined yet</span><small>Invited {p.invited}</small></>
                )}
              </td>
              <td data-label="Last signed in"><span className="ad-date">{p.lastSignIn ?? (p.joined ? "Not recorded" : "Never")}</span></td>
              <td data-label="Invite link">
                {p.inviteLink ? (
                  <button type="button" className="ad-link-btn" onClick={() => copy(p)} aria-label={`Copy the invite link for ${p.email}`}>
                    {copied === p.id ? "Copied" : "Copy invite link"}
                  </button>
                ) : (
                  <span className="dim">Not needed</span>
                )}
              </td>
            </tr>
          ))}
          {people.length === 0 && (
            <tr><td colSpan={5} className="ad-empty">Nobody has been set up here.</td></tr>
          )}
        </tbody>
      </table>
    </section>
  );
}
