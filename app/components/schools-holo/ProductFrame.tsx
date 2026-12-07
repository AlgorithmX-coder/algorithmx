"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { TABS, pupilStatus, shotFull, shotSet, shotSrc, type Shot } from "@/app/schools/productData";
import { AXS } from "./content";
import { COURSES, type Course } from "./courses";
import { SCREENS, type StepId } from "./screens";
import { CONSOLES, MAPS, type ConsoleData, type CourseMap } from "./maps";
import { ICONS } from "./icons";

/* The product section: six tabs as a sticky vertical segmented list beside
 * a glass browser frame that slides between screens. The tabs show the chosen
 * course's real captures (with the Full size lightbox); the curriculum map,
 * and the class review for a course with no teacher capture yet, are built-in
 * screens drawn from maps.ts.
 * Arrow keys, Home and End move the tabs; prev/next loop. */

const F = AXS.product.frame;

export default function ProductFrame({ course }: { course: Course }) {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const tab = TABS[active];
  /* the chosen course's own screen for this step; the map, and a class
     review with no capture, are the built-in screens */
  const shot: Shot | null = SCREENS[course][tab.id as StepId] ?? null;
  const consoleData = !shot && tab.kind === "teacher" ? CONSOLES[course] ?? null : null;
  const map = tab.kind === "curriculum" ? MAPS[course] : null;
  const go = (i: number) => setActive((i + TABS.length) % TABS.length);

  const onKeyDown = (e: React.KeyboardEvent) => {
    let next: number | null = null;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") next = active + 1;
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") next = active - 1;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = TABS.length - 1;
    if (next === null) return;
    e.preventDefault();
    const idx = (next + TABS.length) % TABS.length;
    setActive(idx);
    listRef.current?.querySelectorAll<HTMLButtonElement>("[role=tab]")[idx]?.focus();
  };

  const openLb = (e: React.MouseEvent<HTMLElement>) => { triggerRef.current = e.currentTarget; setOpen(true); };
  const closeLb = () => setOpen(false);

  /* Lightbox: Esc closes, page scroll locks while open, focus goes to the
     close button and comes back to whatever opened it. */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    const back = triggerRef.current;
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; back?.focus(); };
  }, [open]);

  const caption = shot ? shot.caption : map ? map.caption : consoleData ? consoleData.caption : "";

  return (
    <div className="prodGrid">
      <div ref={listRef} role="tablist" aria-label={AXS.product.tablistAriaLabel} aria-orientation="vertical" className="tablist" data-reveal onKeyDown={onKeyDown}>
        {TABS.map((t, i) => {
          const on = i === active;
          return (
            <button key={t.id} role="tab" id={`sv-tab-${t.id}`} aria-selected={on} aria-controls="sv-frame" tabIndex={on ? 0 : -1} onClick={() => setActive(i)}>
              <span className="n">{t.n}</span><span className="t">{t.title}</span><span className="d">{t.desc}</span>
            </button>
          );
        })}
      </div>

      <div className="frame glass" id="sv-frame" role="tabpanel" aria-labelledby={`sv-tab-${tab.id}`} data-reveal style={{ "--d": ".1s" } as React.CSSProperties}>
        <div className="fbar">
          <span className="dots" aria-hidden="true"><i /><i /><i /></span>
          <span className="url"><i aria-hidden="true" /><span>{shot && tab.kind === "shot" ? COURSES[course].frameUrl : F.urlForMocks}</span></span>
          {!shot && <span className="pilot">{F.pilotChip}</span>}
          <span className="fnav" role="group" aria-label={F.navAriaLabel}>
            <button type="button" onClick={() => go(active - 1)} aria-label={F.prev.ariaLabel}>{F.prev.glyph}</button>
            <button type="button" onClick={() => go(active + 1)} aria-label={F.next.ariaLabel}>{F.next.glyph}</button>
          </span>
        </div>
        <div className="fbody">
          <div className="scene" key={`${tab.id}-${course}`}>
            {shot && (
              <>
                <button type="button" className="shotbtn" onClick={openLb} aria-label={`${F.openFullSizeAriaPrefix}${shot.caption}`}>
                  <img src={shotSrc(shot.img)} srcSet={shotSet(shot.img)} sizes="(max-width: 900px) 100vw, 1200px" alt={shot.caption} loading={active === 0 ? "eager" : "lazy"} />
                </button>
                <span className="fullsz" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={ICONS.search} /></svg>{F.fullSizeButton}</span>
              </>
            )}
            {consoleData && <ClassConsole d={consoleData} />}
            {map && <CurriculumMap m={map} accent={COURSES[course].accent} />}
          </div>
        </div>
        <div className="fcap">{caption}</div>
      </div>

      {/* Portalled to <body>: the section's reveal leaves a transform on an
          ancestor, which would trap position: fixed. */}
      {open && shot && createPortal(
        <div className="sv1-lb" role="dialog" aria-modal="true" aria-label={shot.caption} onClick={closeLb}>
          <button ref={closeRef} type="button" className="x" onClick={closeLb} aria-label={F.lightbox.closeAriaLabel}>{F.lightbox.closeGlyph}</button>
          <figure onClick={(e) => e.stopPropagation()}>
            <img src={shotFull(shot.img)} alt={shot.caption} />
            <figcaption>{shot.caption}</figcaption>
          </figure>
        </div>,
        document.body,
      )}
    </div>
  );
}

/* ── Class console (tab 05, courses with no teacher capture) ─────────── */

const SEGS = 6;

function ClassConsole({ d }: { d: ConsoleData }) {
  const T = AXS.product.teacherMock;
  const n = d.pupils.length;
  const done = d.pupils.filter((p) => p[1] === 100).length;
  const not = d.pupils.filter((p) => p[1] === 0).length;
  const counts = [done, n - done - not, not];
  const avg = Math.round(d.pupils.reduce((a, p) => a + p[1], 0) / n);
  const R = 40, CIRC = 2 * Math.PI * R;
  return (
    <div className="tcx" style={{ "--a": d.accent } as React.CSSProperties}>
      <div className="tcbar">
        <span className="crumb"><b>Class console</b><i>/</i>{d.place}<i>/</i>{d.cls}</span>
        <span className="sync"><i />Synced</span>
        <span className="tbtn">{T.lockButton}</span>
      </div>
      <div className="tchead">
        <div className="gauge">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r={R} className="trk" />
            <circle cx="50" cy="50" r={R} className="val" strokeDasharray={`${(avg / 100) * CIRC} ${CIRC}`} />
            <circle cx="50" cy="50" r="47" className="tick" />
          </svg>
          <b>{avg}<small>%</small></b>
        </div>
        <div className="tcttl">
          <div className="k">{d.course} · module {d.unitN} of {d.unitOf}</div>
          <h4>{d.unit}</h4>
          <div className="mods" aria-hidden="true">{Array.from({ length: d.unitOf }, (_, i) => <i key={i} className={i + 1 < d.unitN ? "d" : i + 1 === d.unitN ? "c" : ""} />)}</div>
        </div>
        <div className="tcstats">{T.stats.map((label, i) => <div key={label} data-s={i}><b>{String(counts[i]).padStart(2, "0")}</b><span>{label}</span></div>)}</div>
      </div>
      <div className="tcgrid">
        <div className="roster">
          <div className="k">Roster · {n} of {n} shown</div>
          <ul>
            {d.pupils.map(([name, pct]) => {
              const lit = Math.round((pct / 100) * SEGS);
              return (
                <li key={name} data-st={pct === 100 ? "d" : pct === 0 ? "n" : "p"}>
                  <span className="nm">{name}</span>
                  <span className="segs" aria-hidden="true">{Array.from({ length: SEGS }, (_, i) => <i key={i} className={i < lit ? "on" : ""} />)}</span>
                  <em>{pupilStatus(pct)}</em>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="miss">
          <div className="k">{T.missedEyebrow}</div>
          <div className="q">{d.missed.q}</div>
          <div className="mbar" aria-hidden="true"><i style={{ width: `${(d.missed.n / n) * 100}%` }} /></div>
          <div className="n">{d.missed.n} of {n} {T.missedTail}</div>
          <p>{d.missed.why}</p>
          <span className="tbtn solid">{T.missedButton}</span>
        </div>
      </div>
    </div>
  );
}

/* ── Curriculum map (tab 06) ─────────────────────────────────────────── */

function CurriculumMap({ m, accent }: { m: CourseMap; accent: string }) {
  const C = AXS.product.curriculumMock;
  const used = new Set(m.rows.map((r) => r.tag));
  const lit = m.all.filter((t) => used.has(t)).length;
  const R = 40, CIRC = 2 * Math.PI * R;
  return (
    <div className="cmx" style={{ "--a": accent } as React.CSSProperties}>
      <div className="cmxtop">
        <div className="cring">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r={R} className="trk" />
            <circle cx="50" cy="50" r={R} className="val" strokeDasharray={`${(lit / m.all.length) * CIRC} ${CIRC}`} />
          </svg>
          <b>{lit}<small>/{m.all.length}</small></b>
        </div>
        <div className="ttl"><div className="k">{m.eyebrow}</div><h4>{C.title}</h4></div>
        <span className="dl"><span aria-hidden="true">↓</span> {C.downloadButton}</span>
      </div>
      <div className="cmxhead" aria-hidden="true">{m.columns.map((c) => <span key={c}>{c}</span>)}</div>
      <ol className="cmxrows">
        {m.rows.map((r, i) => (
          <li key={r.k} style={{ "--c": m.colour[r.tag] ?? accent, "--i": i } as React.CSSProperties}>
            <span className="node"><i /></span>
            <span className="les"><b>{r.k}</b><span>{r.title}</span></span>
            <span className="link" aria-hidden="true" />
            <span className="tag"><i />{r.tag}</span>
            <span className="link b" aria-hidden="true" />
            <span className="out">{r.out}</span>
          </li>
        ))}
      </ol>
      <div className="cmxfoot">
        <span className="bars" aria-hidden="true">{m.all.map((t) => <i key={t} className={used.has(t) ? "on" : ""} style={{ "--c": m.colour[t] ?? accent } as React.CSSProperties} />)}</span>
        <span className="lg">{m.legend(lit, m.all.length)}</span>
      </div>
    </div>
  );
}
