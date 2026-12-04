"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { FirmRow } from "@/app/lib/aiClearedOps";
import { trialStatus } from "@/app/lib/trialStatus";
import { SearchIcon } from "../icons";
import { Fresh, NumMeter, initialOf } from "../bits";

/* Client-side search/filter/sort over an already-fetched list. See
 * SchoolsTable.tsx for why this stays in-browser rather than a new
 * API/pagination surface. */

type StatusFilter = "all" | "paid" | "trial" | "expired" | "revoked";
type SortKey = "activity-desc" | "activity-asc" | "name-asc" | "seats-desc" | "cleared-desc" | "created-desc";

const PLAN: Record<string, string> = { TEAM: "Team", FIRM: "Firm", ENTERPRISE: "Enterprise" };
const STATUS_LABEL: Record<StatusFilter, string> = { all: "All", paid: "Paid", trial: "Trial", expired: "Expired", revoked: "Revoked" };
const STATUSES = ["all", "paid", "trial", "expired", "revoked"] as const;
/* The filters worth flagging when something is in them. */
const STATUS_TONE: Partial<Record<StatusFilter, "warn" | "danger">> = { trial: "warn", expired: "danger", revoked: "danger" };

function statusOf(r: FirmRow): StatusFilter {
  if (r.revokedAt) return "revoked";
  const s = trialStatus(r.trialExpiresAt ? new Date(r.trialExpiresAt) : null);
  return s === "active" ? "trial" : s === "expired" ? "expired" : "paid";
}

function statusChip(r: FirmRow) {
  const s = statusOf(r);
  if (s === "revoked") return <span className="ad-chip expired">Access closed</span>;
  if (s === "trial") {
    const days = Math.max(0, Math.ceil((new Date(r.trialExpiresAt!).getTime() - Date.now()) / 86400000));
    return <span className="ad-chip trial">Trial &middot; {days}d left</span>;
  }
  if (s === "expired") return <span className="ad-chip expired">Trial ended</span>;
  return <span className="ad-chip paid">{r.paidVia === "stripe" ? "Paid (Stripe)" : "Paid (manual)"}</span>;
}

export default function FirmsTable({ rows }: { rows: FirmRow[] }) {
  const [q, setQ] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  /* A firm's team link, copied for staff to pass on. A firm whose console
     has never opened has none yet; opening the firm makes it. */
  const copyTeam = async (token: string) => {
    const url = `${window.location.origin}/ai-cleared/join/${token}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(token);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      window.prompt("Copy the team link", url);
    }
  };
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortKey>("activity-desc");

  const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "—");

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let out = rows.filter((r) => {
      if (status !== "all" && statusOf(r) !== status) return false;
      if (!needle) return true;
      return r.name.toLowerCase().includes(needle) || (r.sector ?? "").toLowerCase().includes(needle) || (r.contactName ?? "").toLowerCase().includes(needle);
    });
    out = [...out].sort((a, b) => {
      switch (sort) {
        case "name-asc": return a.name.localeCompare(b.name);
        case "seats-desc": return b.seatsPurchased - a.seatsPurchased;
        case "cleared-desc": return b.cleared - a.cleared;
        case "created-desc": return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case "activity-asc": return new Date(a.lastActivity ?? 0).getTime() - new Date(b.lastActivity ?? 0).getTime();
        default: return new Date(b.lastActivity ?? 0).getTime() - new Date(a.lastActivity ?? 0).getTime();
      }
    });
    return out;
  }, [rows, q, status, sort]);

  /* How many firms each filter would show, from the rows already here. */
  const counts = useMemo(
    () => Object.fromEntries(STATUSES.map((s) => [s, s === "all" ? rows.length : rows.filter((r) => statusOf(r) === s).length])) as Record<StatusFilter, number>,
    [rows],
  );

  return (
    <div className="ad-card ad-table-wrap">
      <div className="ad-controls">
        <label className="ad-search">
          <SearchIcon />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search firms…" aria-label="Search firms" />
        </label>
        <div className="ad-pills" role="group" aria-label="Filter by status">
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              className="ad-pill"
              aria-pressed={status === s}
              data-empty={s !== "all" && counts[s] === 0 ? "true" : undefined}
              data-tone={counts[s] > 0 ? STATUS_TONE[s] : undefined}
              onClick={() => setStatus(s)}
            >
              {STATUS_LABEL[s]} <span className="ad-pill-n">{counts[s]}</span>
            </button>
          ))}
        </div>
        <label className="ad-sort">
          Sort
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            <option value="activity-desc">Last activity, newest</option>
            <option value="activity-asc">Last activity, oldest</option>
            <option value="name-asc">Name, A–Z</option>
            <option value="seats-desc">Most seats</option>
            <option value="cleared-desc">Most cleared</option>
            <option value="created-desc">Signed up, newest</option>
          </select>
        </label>
        <span className="ad-count"><b>{filtered.length}</b> of {rows.length}</span>
      </div>

      <table className="ad-table ad-list ad-dense">
        <thead>
          <tr>
            <th>Firm</th><th>Plan</th><th>Seats</th>
            <th className="ad-num">Claimed</th><th className="ad-num">Cleared</th><th className="ad-num">Fluent</th><th className="ad-num">Certs</th>
            <th>Status</th><th>Last activity</th><th>Team link</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((r) => (
            <tr key={r.id}>
              <td className="ad-cell-main">
                <div className="ad-who">
                  <span className="ad-ava" aria-hidden="true">{initialOf(r.name)}</span>
                  <span>
                    <Link href={`/ai-cleared/ops/${r.slug}`}><b>{r.name}</b></Link>
                    <small>{r.sector ?? "—"}{r.contactName ? ` · ${r.contactName}` : ""}</small>
                  </span>
                </div>
              </td>
              <td data-label="Plan">{PLAN[r.plan]}</td>
              <td data-label="Seats"><NumMeter used={r.invited} of={r.seatsPurchased} label={`${r.invited} of ${r.seatsPurchased} seats invited`} /></td>
              <td data-label="Claimed" className="ad-num"><span className="ad-numcell">{r.claimed}</span></td>
              <td data-label="Cleared" className="ad-num"><span className="ad-numcell">{r.cleared}</span></td>
              <td data-label="Fluent" className="ad-num"><span className="ad-numcell">{r.fluentDone}</span></td>
              <td data-label="Certs" className="ad-num"><span className="ad-numcell">{r.certificates}</span></td>
              <td data-label="Status">{statusChip(r)}</td>
              <td data-label="Last activity"><Fresh at={r.lastActivity}>{day(r.lastActivity)}</Fresh></td>
              <td data-label="Team link">
                {r.teamToken
                  ? <button type="button" className="ad-link-btn" onClick={() => copyTeam(r.teamToken!)}>{copied === r.teamToken ? "Copied" : "Copy"}</button>
                  : <Link href={`/ai-cleared/ops/${r.slug}`} className="ad-link-btn" title="Opening the firm makes its team link">Make one</Link>}
              </td>
            </tr>
          ))}
          {filtered.length === 0 && <tr><td colSpan={10} className="ad-empty">{rows.length === 0 ? "No firms yet. Create one below." : "Nothing matches that search."}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
