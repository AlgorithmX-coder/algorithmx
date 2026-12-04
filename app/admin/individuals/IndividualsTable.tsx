"use client";

import { useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import type { IndividualRow } from "@/app/lib/individualOps";
import { SearchIcon } from "../icons";
import { courseColor } from "../courseColors";
import { displayCourseName } from "../courseNames";
import { Fresh, initialOf } from "../bits";

/* Client-side search/filter/sort over an already-fetched list. See
 * SchoolsTable.tsx for why this stays in-browser rather than a new
 * API/pagination surface. Filter is by course rather than status -
 * individuals don't have a paid/trial concept the way orgs do.
 *
 * Courses are filtered by the name staff SEE (displayCourseName), so the
 * "Cyber Ops" pill finds a row whose product is still called CyberStart. */

type SortKey = "active-desc" | "active-asc" | "name-asc" | "created-desc";

export default function IndividualsTable({ rows }: { rows: IndividualRow[] }) {
  const [q, setQ] = useState("");
  const [course, setCourse] = useState("all");
  const [sort, setSort] = useState<SortKey>("active-desc");

  const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—");

  /* Every course anyone holds, with how many people hold it: the pills
     and the mix bar above the table are both drawn from this. */
  const courses = useMemo(() => {
    const held = new Map<string, number>();
    rows.forEach((r) => {
      new Set(r.products.map((p) => displayCourseName(p.name))).forEach((n) => held.set(n, (held.get(n) ?? 0) + 1));
    });
    return Array.from(held, ([name, n]) => ({ name, n })).sort((a, b) => a.name.localeCompare(b.name));
  }, [rows]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let out = rows.filter((r) => {
      if (course !== "all" && !r.products.some((p) => displayCourseName(p.name) === course)) return false;
      if (!needle) return true;
      return (r.name ?? "").toLowerCase().includes(needle) || r.email.toLowerCase().includes(needle);
    });
    out = [...out].sort((a, b) => {
      switch (sort) {
        case "name-asc": return (a.name ?? a.email).localeCompare(b.name ?? b.email);
        case "created-desc": return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case "active-asc": return new Date(a.lastActive ?? 0).getTime() - new Date(b.lastActive ?? 0).getTime();
        default: return new Date(b.lastActive ?? 0).getTime() - new Date(a.lastActive ?? 0).getTime();
      }
    });
    return out;
  }, [rows, q, course, sort]);

  return (
    <div className="ad-card ad-table-wrap">
      <div className="ad-controls">
        <label className="ad-search">
          <SearchIcon />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or email…" aria-label="Search individuals" />
        </label>
        {courses.length > 1 && (
          <div className="ad-pills" role="group" aria-label="Filter by course">
            <button type="button" className="ad-pill" aria-pressed={course === "all"} onClick={() => setCourse("all")}>
              All <span className="ad-pill-n">{rows.length}</span>
            </button>
            {courses.map((c) => (
              <button
                key={c.name}
                type="button"
                className="ad-pill"
                data-course
                style={{ "--c": courseColor(c.name) } as CSSProperties}
                aria-pressed={course === c.name}
                onClick={() => setCourse(c.name)}
              >
                {c.name} <span className="ad-pill-n">{c.n}</span>
              </button>
            ))}
          </div>
        )}
        <label className="ad-sort">
          Sort
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            <option value="active-desc">Last active, newest</option>
            <option value="active-asc">Last active, oldest</option>
            <option value="name-asc">Name, A–Z</option>
            <option value="created-desc">Signed up, newest</option>
          </select>
        </label>
        <span className="ad-count"><b>{filtered.length}</b> of {rows.length}</span>
      </div>

      {courses.length > 1 && (
        <div className="ad-mix" aria-hidden="true">
          {courses.map((c) => (
            <span key={c.name} title={`${c.name}: ${c.n}`} style={{ "--c": courseColor(c.name), "--n": c.n } as CSSProperties} />
          ))}
        </div>
      )}

      <table className="ad-table ad-list">
        <thead>
          <tr><th>Person</th><th>Courses</th><th>Children</th><th>Signed up</th><th>Last active</th></tr>
        </thead>
        <tbody>
          {filtered.map((r) => (
            <tr key={r.id}>
              <td className="ad-cell-main">
                <div className="ad-who">
                  <span className="ad-ava" aria-hidden="true">{initialOf(r.name ?? r.email)}</span>
                  <span>
                    <Link href={`/admin/individuals/${r.id}`}><b>{r.name ?? r.email}</b></Link>
                    <small>{r.name ? r.email : ""}</small>
                  </span>
                </div>
              </td>
              <td className="ad-wide" data-label="Courses">
                {r.products.length ? (
                  <div className="ad-course-list">
                    {r.products.map((p) => (
                      <span key={p.slug} className="ad-course" style={{ "--c": courseColor(p.name) } as CSSProperties}>{displayCourseName(p.name)}</span>
                    ))}
                  </div>
                ) : "—"}
              </td>
              <td data-label="Children">
                {r.children.length ? (
                  <span className="ad-kids"><span className="ad-n">{r.children.length}</span><span>{r.children.map((c) => c.name).join(", ")}</span></span>
                ) : "—"}
              </td>
              <td data-label="Signed up"><span className="ad-date">{day(r.createdAt)}</span></td>
              <td data-label="Last active"><Fresh at={r.lastActive}>{day(r.lastActive)}</Fresh></td>
            </tr>
          ))}
          {filtered.length === 0 && <tr><td colSpan={5} className="ad-empty">{rows.length === 0 ? "No individual sign-ups yet." : "Nothing matches that search."}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
