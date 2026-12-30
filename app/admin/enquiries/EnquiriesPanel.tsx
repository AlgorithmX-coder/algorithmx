"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export type EnquiryKind = "school" | "company";

/* The same words as STAGE_LABEL in enquiryThread.ts, which is server only. */
const STAGE_WORD: Record<string, string> = { new: "New", talking: "In conversation", invoiced: "Invoiced", paid: "Paid", onboarded: "Set up" };

export interface EnquiryItem {
  id: string;
  kind: EnquiryKind;
  name: string;
  email: string;
  /** Empty when they left it blank. */
  phone: string;
  /** The organisation's name: the school, the group or the company. */
  school: string;
  role: string;
  /** Schools only. Empty for a company. */
  phase: string;
  size: string;
  message: string;
  emailed: boolean;
  /** "new" until staff reply from /admin, then "talking". */
  stage: string;
  /** Pre-formatted on the server so both ends agree about the day. */
  came: string;
}

type KindFilter = "all" | EnquiryKind;
const KIND_FILTERS: readonly KindFilter[] = ["all", "school", "company"];
const KIND_FILTER_LABEL: Record<KindFilter, string> = { all: "All", school: "Schools", company: "Companies" };
const KIND_CHIP: Record<EnquiryKind, string> = { school: "School", company: "Company" };

/**
 * Everyone waiting for an answer: schools (and the clubs and groups that use
 * the schools form) and, since 2026-12-28, companies from the /corporate
 * form. One list, because every customer who is not an individual goes the
 * same way (owner): enquiry, conversation, invoice, paid, onboard.
 *
 * Before this, an enquiry was an email and nothing else: no list, no state,
 * no way to tell whether anyone had replied, and nothing at all if the email
 * failed to send. This is the working list, newest first, and ticking one
 * off is the only state it has.
 *
 * An enquiry whose email never went out is marked. That is the case this
 * screen exists for: the lead is safe here, but nobody was told, so nobody
 * is looking for it in their inbox.
 */
export default function EnquiriesPanel({ enquiries }: { enquiries: EnquiryItem[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [gone, setGone] = useState<Set<string>>(new Set());
  const [err, setErr] = useState<string | null>(null);

  const [kind, setKind] = useState<KindFilter>("all");

  const waiting = enquiries.filter((e) => !gone.has(e.id));
  const counts: Record<KindFilter, number> = {
    all: waiting.length,
    school: waiting.filter((e) => e.kind === "school").length,
    company: waiting.filter((e) => e.kind === "company").length,
  };
  const left = kind === "all" ? waiting : waiting.filter((e) => e.kind === kind);

  async function tick(id: string) {
    setBusy(id);
    setErr(null);
    try {
      const res = await fetch("/api/admin/enquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, handled: true }),
      });
      const j = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(j.error ?? "Something went wrong.");
      setGone((g) => new Set(g).add(id));
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  return (
    /* As wide as the page: the first render of this squeezed a head
       teacher's message into a column one word wide. */
    <section className="ad-card ad-table-wrap ad-enquiries" data-waiting={left.length > 0 ? "true" : undefined}>
      <div className="ad-panel-head">
        <div>
          <h2 className="ad-h2">
            Enquiries waiting{waiting.length > 0 && <span className="ad-n" data-tone="warn">{waiting.length}</span>}
          </h2>
          <p className="ad-note">
            {waiting.length === 0
              ? "Nothing waiting. Every enquiry from the schools and companies pages has been answered."
              : "From the forms on the schools and companies pages. Open one to reply to them from here; tick it off when it is finished."}
          </p>
        </div>
      </div>

      {waiting.length > 0 && (
        <div className="ad-controls">
          <div className="ad-pills ad-pills-kind" role="group" aria-label="Type">
            {KIND_FILTERS.map((k) => (
              <button
                key={k}
                type="button"
                className="ad-pill"
                aria-pressed={kind === k}
                data-empty={k !== "all" && counts[k] === 0 ? "true" : undefined}
                onClick={() => setKind(k)}
              >
                {KIND_FILTER_LABEL[k]} <span className="ad-pill-n">{counts[k]}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {waiting.length > 0 && left.length === 0 && (
        <p className="ad-note ad-inset">None waiting from {kind === "school" ? "schools" : "companies"}.</p>
      )}

      {left.length > 0 && (
        <table className="ad-table ad-list">
          <thead>
            <tr>
              <th style={{ width: "20%" }}>From</th>
              <th style={{ width: "22%" }}>Who</th>
              {/* The widest column on purpose: what they actually wrote is
                  the only part of this that cannot be summarised. */}
              <th style={{ width: "42%" }}>About</th>
              <th>Came</th>
              <th><span className="ad-sr">Done</span></th>
            </tr>
          </thead>
          <tbody>
            {left.map((e) => (
              <tr key={e.id}>
                <td className="ad-cell-main ad-top">
                  <span className="ad-enq-kind" data-kind={e.kind}>{KIND_CHIP[e.kind]}</span>
                  <Link className="ad-enq-open" href={`/admin/enquiries/${e.id}`}><b>{e.school}</b></Link>
                  <small>
                    {[e.phase, e.size === "Not given" ? "" : e.size].filter(Boolean).join(" · ") || "Size not given"}
                  </small>
                </td>
                <td className="ad-top" data-label="Who">
                  {e.name}
                  <small>
                    <a href={`mailto:${e.email}`}>{e.email}</a>
                  </small>
                  {e.phone && (
                    <small>
                      <a href={`tel:${e.phone.replace(/[^\d+]/g, "")}`}>{e.phone}</a>
                    </small>
                  )}
                  <small>{e.role}</small>
                </td>
                <td className="ad-top ad-wide ad-message" data-label="About">
                  {e.message || <span className="dim">No message</span>}
                  {/* The one thing staff cannot find out any other way. */}
                  {!e.emailed && (
                    <small className="ad-flag">
                      No email went out for this one, so nobody is looking for it in their inbox.
                    </small>
                  )}
                </td>
                <td className="ad-top" data-label="Came">
                  <span className="ad-date">{e.came}</span>
                  <small><span className={`ad-chip ${e.stage === "new" ? "trial" : "paid"}`}>{STAGE_WORD[e.stage] ?? STAGE_WORD.new}</span></small>
                </td>
                <td className="ad-top ad-num ad-enq-actions">
                  <Link className="ad-btn ad-btn-pri" href={`/admin/enquiries/${e.id}`}>{e.stage === "new" ? "Reply" : "Open"}</Link>
                  <button
                    type="button"
                    className="ad-btn"
                    onClick={() => tick(e.id)}
                    disabled={busy !== null}
                  >
                    {busy === e.id ? "Saving…" : "Done"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {err && <div className="ad-err ad-inset">{err}</div>}
    </section>
  );
}
