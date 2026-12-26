"use client";

import { Fragment, useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { REPORT_KIND_LABEL, REPORT_STATUSES, REPORT_STATUS_LABEL, STAFF_NOTE_MAX, shortBuild, type ReportStatus } from "@/app/lib/problemReport";
import type { ProblemRow } from "./problemsData";
import { courseColor } from "../courseColors";

/* The reports, newest first, filtered in the browser by course and status
 * (the same in-browser approach as the Individuals list: one fetch, no
 * paging surface). A row opens its detail underneath it, where staff set
 * the status and keep a note; saving refreshes the page so the red number
 * on the nav moves with it. */

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default function ProblemsTable({ rows, openId }: { rows: ProblemRow[]; openId: string | null }) {
  const [course, setCourse] = useState("all");
  const [status, setStatus] = useState<"all" | "open" | ReportStatus>("open");
  const [open, setOpen] = useState<string | null>(openId && rows.some((r) => r.id === openId) ? openId : null);

  const courses = useMemo(() => {
    const n = new Map<string, number>();
    rows.forEach((r) => n.set(r.courseName, (n.get(r.courseName) ?? 0) + 1));
    return Array.from(n, ([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name));
  }, [rows]);

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        if (course !== "all" && r.courseName !== course) return false;
        if (status === "open") return r.status === "NEW" || r.status === "LOOKING" || r.id === open;
        return status === "all" || r.status === status;
      }),
    [rows, course, status, open],
  );

  return (
    <div className="ad-card ad-table-wrap">
      <div className="ad-controls">
        {courses.length > 1 && (
          <div className="ad-pills" role="group" aria-label="Filter by course">
            <button type="button" className="ad-pill" aria-pressed={course === "all"} onClick={() => setCourse("all")}>
              All courses <span className="ad-pill-n">{rows.length}</span>
            </button>
            {courses.map((c) => (
              <button key={c.name} type="button" className="ad-pill" data-course style={{ "--c": courseColor(c.name) } as CSSProperties} aria-pressed={course === c.name} onClick={() => setCourse(c.name)}>
                {c.name} <span className="ad-pill-n">{c.count}</span>
              </button>
            ))}
          </div>
        )}
        <label className="ad-sort">
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
            <option value="open">New and looking into it</option>
            <option value="all">Every status</option>
            {REPORT_STATUSES.map((s) => (
              <option key={s} value={s}>{REPORT_STATUS_LABEL[s]}</option>
            ))}
          </select>
        </label>
        <span className="ad-count"><b>{filtered.length}</b> of {rows.length}</span>
      </div>

      <table className="ad-table ad-list ad-prob-table">
        <thead>
          <tr><th>When</th><th>Course and screen</th><th>What went wrong</th><th>Who</th><th>Device</th><th>Status</th></tr>
        </thead>
        <tbody>
          {filtered.map((r) => {
            const isOpen = open === r.id;
            return (
              <Fragment key={r.id}>
                <tr className="ad-prob-row" data-open={isOpen ? "" : undefined} data-status={r.status}>
                  <td data-label="When"><span className="ad-date">{when(r.createdAt)}</span></td>
                  <td className="ad-cell-main" data-label="Course and screen">
                    <span className="ad-course" style={{ "--c": courseColor(r.courseName) } as CSSProperties}>{r.courseName}</span>
                    <button type="button" className="ad-prob-open" aria-expanded={isOpen} aria-controls={`prob-${r.id}`} onClick={() => setOpen(isOpen ? null : r.id)}>
                      {r.place}
                    </button>
                    {r.sameScreen > 1 && <span className="ad-prob-repeat">{r.sameScreen} reports on this screen</span>}
                  </td>
                  <td className="ad-wide" data-label="What went wrong">
                    {REPORT_KIND_LABEL[r.kind]}
                    {r.note && <q className="ad-prob-note">{r.note}</q>}
                  </td>
                  <td data-label="Who"><Who r={r} /></td>
                  <td data-label="Device">
                    <span className="ad-prob-device">{r.device}</span>
                    <small className="ad-prob-build">build {shortBuild(r.buildId)}</small>
                  </td>
                  <td data-label="Status"><span className="ad-prob-status" data-status={r.status}>{REPORT_STATUS_LABEL[r.status]}</span></td>
                </tr>
                {isOpen && (
                  <tr className="ad-prob-detail-row">
                    <td colSpan={6} className="ad-wide">
                      <Detail r={r} />
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
          {filtered.length === 0 && (
            <tr><td colSpan={6} className="ad-empty">{rows.length === 0 ? "No problems reported yet." : "Nothing matches those filters."}</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function Who({ r }: { r: ProblemRow }) {
  const w = r.who;
  if (w.type === "pupil") {
    return (
      <span className="ad-prob-who">
        <b>{w.name}</b>
        <small>
          Pupil, {w.className},{" "}
          {w.schoolSlug ? <Link href={`/admin/schools/${w.schoolSlug}`}>{w.schoolName}</Link> : w.schoolName}
        </small>
      </span>
    );
  }
  if (w.type === "deleted") return <span className="ad-prob-who"><small>Account deleted</small></span>;
  const holder = w.userId ? <Link href={`/admin/individuals/${w.userId}`}><b>{w.name ?? w.email}</b></Link> : <b>{w.name ?? w.email}</b>;
  return (
    <span className="ad-prob-who">
      {holder}
      <small>{w.type === "child" ? w.line : w.name ? w.email : ""}</small>
    </span>
  );
}

function Detail({ r }: { r: ProblemRow }) {
  const router = useRouter();
  const [status, setStatus] = useState<ReportStatus>(r.status);
  const [note, setNote] = useState(r.staffNote ?? "");
  const [state, setState] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const changed = status !== r.status || note.trim() !== (r.staffNote ?? "");

  const save = async () => {
    setState("saving");
    try {
      const res = await fetch("/api/admin/problems", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: r.id, status, staffNote: note.trim() || null }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setState("saved");
      router.refresh();
    } catch {
      setState("failed");
    }
  };

  const facts: [string, string][] = [
    ["Sent", new Date(r.createdAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })],
    ["Course", r.courseName],
    ["Screen", r.place],
    ["Page", r.path],
    ["What went wrong", REPORT_KIND_LABEL[r.kind]],
    ["Who", r.who.line],
    ["Device", r.device],
    ["Window", r.viewport ? `${r.viewport}${r.pixelRatio ? `, pixel ratio ${r.pixelRatio}` : ""}` : "-"],
    ["Language", r.language ?? "-"],
    ["Connection", r.online === false ? "Offline" : r.online ? "Online" : "-"],
    ["Build", r.buildId ?? "-"],
    ["Email to support", r.emailed ? "Sent" : "Held back (another went out recently)"],
    ["Same screen, 14 days", String(r.sameScreen)],
    ...(r.resolvedAt ? ([["Closed", new Date(r.resolvedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })]] as [string, string][]) : []),
  ];

  return (
    <div className="ad-prob-detail" id={`prob-${r.id}`}>
      <dl className="ad-prob-facts">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
        {r.note && (
          <div className="ad-prob-fact-wide">
            <dt>Their words</dt>
            <dd className="ad-prob-note-full">{r.note}</dd>
          </div>
        )}
        {r.userAgent && (
          <div className="ad-prob-fact-wide">
            <dt>Browser string</dt>
            <dd className="ad-prob-ua">{r.userAgent}</dd>
          </div>
        )}
      </dl>
      <div className="ad-prob-act">
        <div className="ad-pills" role="group" aria-label="Status">
          {REPORT_STATUSES.map((s) => (
            <button key={s} type="button" className="ad-pill" aria-pressed={status === s} onClick={() => { setStatus(s); setState("idle"); }}>
              {REPORT_STATUS_LABEL[s]}
            </button>
          ))}
        </div>
        <label className="ad-prob-staffnote">
          <span>Staff note</span>
          <textarea value={note} maxLength={STAFF_NOTE_MAX} rows={3} onChange={(e) => { setNote(e.target.value); setState("idle"); }} placeholder="What you found, what you changed" />
        </label>
        <div className="ad-prob-save">
          <button type="button" className="ad-btn ad-btn-pri" disabled={!changed || state === "saving"} onClick={save}>
            {state === "saving" ? "Saving" : "Save"}
          </button>
          <span role="status" aria-live="polite" className="ad-prob-saved" data-state={state}>
            {state === "saved" ? "Saved." : state === "failed" ? "That did not save. Try again." : ""}
          </span>
        </div>
      </div>
    </div>
  );
}
