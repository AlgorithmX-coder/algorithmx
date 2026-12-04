"use client";

import { memo, useEffect, useRef } from "react";
import type { MotionValue } from "framer-motion";
import { JetBrains_Mono } from "next/font/google";
import { setupHiDpiCanvas } from "@/app/lib/gameEngine/canvas";
import { AX } from "./content";
import { buildGeo, createThreatGlobe, STAGE_H, STAGE_W, type ScanState } from "./threatGlobe";
import "./threat-globe.css";

/* What plays on the homepage laptop's screen: the live threat globe (landing
 * lab round 10, screen A) inside an analysis console (owner, 2026-11-29: "I
 * don't want the globe to be the whole centrepiece"). Live traffic, attack
 * types and a deep scan down the left, the globe with a turning tick ring and
 * a targeting reticle in the centre, the counter and "just stopped" feed on
 * the right, one status line at the foot. Every part reads the same attack
 * timeline, so the whole screen reacts to each attack together.
 *
 * The design is a fixed 620 x 410 stage. It is centred in whatever box the
 * laptop gives it and scaled to fit (contain) from that box's measured layout
 * size, so nothing inside reflows and nothing spills past the screen's
 * rounded corners. The loop runs only while the screen is lit, the hero is on
 * screen and the tab is visible; reduced motion gets one composed still.
 * `?globe=<seconds>` freezes the loop at that moment, for review shots. */

const mono = JetBrains_Mono({ weight: ["500", "700"], subsets: ["latin"], variable: "--tgs-mono", display: "swap" });

const GLOBE = { cx: 305, cy: 205, r: 108 };
const TRAFFIC = { w: 128, h: 52 };
const SCAN = { w: 128, h: 44 };
const BASE = 12480;
const START_T = 2.3;
const FEED_ROWS = 6, ROW_GAP = 30;
const CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" fill="rgba(95,224,168,.16)" stroke="#5fe0a8" stroke-width="1.4"/><path d="M4.6 8.3l2.2 2.2 4.6-4.8" fill="none" stroke="#5fe0a8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const fmt = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

/* the schedule is cheap (no dot clouds), so the server can print the same first count the client starts on */
const INITIAL_COUNT = fmt(BASE + createThreatGlobe(GLOBE).impactsUpTo(START_T));

function ThreatGlobeScreen({ lit }: { lit?: MotionValue<number> }) {
  const S = AX.hero.screen;
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<HTMLCanvasElement>(null);
  const trafficRef = useRef<HTMLCanvasElement>(null);
  const scanRef = useRef<HTMLCanvasElement>(null);
  const numRef = useRef<HTMLSpanElement>(null);
  const rowsRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<HTMLSpanElement>(null);
  const footRef = useRef<HTMLDivElement>(null);
  const footTextRef = useRef<HTMLSpanElement>(null);
  const sweepRef = useRef<HTMLSpanElement>(null);
  const barRefs = useRef<(HTMLDivElement | null)[]>([]);
  const fillRefs = useRef<(HTMLSpanElement | null)[]>([]);

  /* fit the 620 x 410 stage into the screen box (layout size, so the laptop's own 3D transforms do not count) */
  useEffect(() => {
    const root = rootRef.current, stage = stageRef.current;
    if (!root || !stage) return;
    const fit = () => {
      const w = root.clientWidth, h = root.clientHeight;
      if (w > 0 && h > 0) stage.style.setProperty("--tgs-s", String(Math.min(w / STAGE_W, h / STAGE_H)));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(root);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const root = rootRef.current, gc = globeRef.current, tc = trafficRef.current, sc = scanRef.current;
    const numEl = numRef.current, rowsEl = rowsRef.current, stateEl = stateRef.current;
    const footEl = footRef.current, footText = footTextRef.current, sweep = sweepRef.current;
    if (!root || !gc || !tc || !sc || !numEl || !rowsEl || !stateEl || !footEl || !footText || !sweep) return;

    let gx: CanvasRenderingContext2D, tx: CanvasRenderingContext2D, sx: CanvasRenderingContext2D;
    const sizeCanvases = () => {
      /* The globe is shown scaled down inside the laptop (on iPad about half
         its drawn size), so a retina buffer is pixels nobody sees, redrawn
         every frame. 1.25x still sits above the size it is shown at. */
      const a = setupHiDpiCanvas(gc, { logicalWidth: STAGE_W, logicalHeight: STAGE_H, setCssSize: true, maxDpr: 1.25 });
      const b = setupHiDpiCanvas(tc, { logicalWidth: TRAFFIC.w, logicalHeight: TRAFFIC.h, setCssSize: true });
      const c = setupHiDpiCanvas(sc, { logicalWidth: SCAN.w, logicalHeight: SCAN.h, setCssSize: true });
      if (!a || !b || !c) return false;
      gx = a.ctx; tx = b.ctx; sx = c.ctx;
      return true;
    };
    if (!sizeCanvases()) return;

    const globe = createThreatGlobe(GLOBE);
    const geo = buildGeo();
    const fixedParam = parseFloat(new URLSearchParams(window.location.search).get("globe") ?? "");
    const fixed = Number.isFinite(fixedParam) ? fixedParam : null;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduce = mq.matches;
    let T = fixed ?? (reduce ? globe.stillT : START_T);

    /* ---- the right column ---- */
    const timers = new Set<number>();
    let shownCount = -1;
    const setCount = (n: number, bump: boolean) => {
      if (n === shownCount) return;
      shownCount = n; numEl.textContent = fmt(BASE + n);
      if (bump && !reduce) { numEl.removeAttribute("data-bump"); void numEl.offsetWidth; numEl.setAttribute("data-bump", "1"); }
    };
    const placeRows = () => {
      for (const r of Array.from(rowsEl.children) as HTMLElement[]) {
        if (r.getAttribute("data-new") !== "1") r.style.transform = `translateY(${Number(r.getAttribute("data-i")) * ROW_GAP}px)`;
      }
    };
    const makeRow = (kind: number, idx: number) => {
      const r = document.createElement("div");
      r.className = "tgs-row"; r.setAttribute("data-i", String(idx));
      r.innerHTML = `${CHECK}<span></span>`;
      (r.lastChild as HTMLElement).textContent = S.threats[kind] ?? "";
      return r;
    };
    const fillRows = (kinds: number[]) => {
      rowsEl.textContent = "";
      kinds.forEach((k, i) => rowsEl.appendChild(makeRow(k, i)));
      placeRows();
    };
    const pushRow = (kind: number) => {
      for (const r of Array.from(rowsEl.children) as HTMLElement[]) {
        const idx = Number(r.getAttribute("data-i")) + 1;
        r.setAttribute("data-i", String(idx));
        if (idx >= FEED_ROWS) { const id = window.setTimeout(() => { timers.delete(id); r.remove(); }, 600); timers.add(id); }
      }
      const nr = makeRow(kind, 0);
      nr.setAttribute("data-new", "1"); nr.style.transform = "translateX(16px)";
      rowsEl.insertBefore(nr, rowsEl.firstChild);
      placeRows();
      void nr.offsetWidth;
      nr.removeAttribute("data-new"); nr.style.transform = "translateY(0px)";
    };

    /* ---- the console: words and bars change only when the timeline says so ---- */
    let shownState: ScanState | "" = "", shownHot = "";
    const syncConsole = (t: number) => {
      const st = globe.status(t);
      if (st.state !== shownState) {
        shownState = st.state;
        stateEl.setAttribute("data-state", st.state);
        stateEl.textContent = S.scanStates[st.state];
        const foot = st.state === "found" ? "analysing" : "secure";
        footEl.setAttribute("data-state", foot);
        footText.textContent = S.foot[foot];
      }
      const hot = st.state === "scanning" ? "" : `${st.type}:${st.state}`;
      if (hot !== shownHot) {
        shownHot = hot;
        barRefs.current.forEach((el, j) => { if (el) el.setAttribute("data-hot", j === st.type ? st.state : ""); });
      }
      globe.bars(t).forEach((v, j) => { const f = fillRefs.current[j]; if (f) f.style.transform = `scaleX(${v.toFixed(4)})`; });
      const ph = (((t % 2.5) + 2.5) % 2.5) / 2.5; // 8 sweeps a loop
      sweep.style.transform = `translateX(${(-100 + 433 * ph).toFixed(2)}%)`;
    };

    const syncHud = (prevT: number | null, curT: number) => {
      const n = globe.impactsUpTo(curT);
      if (prevT == null) { fillRows(globe.lastTypes(curT, FEED_ROWS)); setCount(n, false); return; }
      const hits = globe.hitsBetween(prevT, curT);
      hits.forEach(([, kind]) => pushRow(kind));
      if (hits.length) setCount(n, true);
    };

    const draw = (t: number) => {
      globe.render(gx, t, geo);
      globe.renderTraffic(tx, t, TRAFFIC.w, TRAFFIC.h);
      globe.renderScan(sx, t, SCAN.w, SCAN.h);
      syncConsole(t);
    };

    /* ---- clock: runs only while lit, on screen, visible, and motion is allowed ---- */
    let raf = 0, last = 0, running = false;
    let onScreen = true, isLit = lit ? lit.get() > 0.01 : true;
    const frame = (ts: number) => {
      if (!running) return;
      const dt = last ? Math.min(0.1, (ts - last) / 1000) : 0;
      last = ts;
      const prev = T; T += dt;
      syncHud(prev, T);
      draw(T);
      raf = requestAnimationFrame(frame);
    };
    const update = () => {
      const want = onScreen && isLit && !document.hidden && !reduce && fixed == null;
      root.setAttribute("data-run", want ? "1" : "0");
      if (want && !running) { running = true; last = 0; raf = requestAnimationFrame(frame); }
      else if (!want && running) { running = false; cancelAnimationFrame(raf); }
    };

    syncHud(null, T);
    draw(T);
    update();

    const io = new IntersectionObserver((ents) => { onScreen = ents.some((e) => e.isIntersecting); update(); }, { threshold: 0 });
    io.observe(root);
    const offLit = lit?.on("change", (v) => { const nl = v > 0.01; if (nl !== isLit) { isLit = nl; update(); } });
    const onVis = () => update();
    document.addEventListener("visibilitychange", onVis);
    const onMotion = () => {
      reduce = mq.matches;
      if (reduce && fixed == null) { T = globe.stillT; syncHud(null, T); draw(T); }
      update();
    };
    mq.addEventListener("change", onMotion);
    let rt = 0;
    const onResize = () => { window.clearTimeout(rt); rt = window.setTimeout(() => { if (sizeCanvases()) draw(T); }, 150); };
    window.addEventListener("resize", onResize);

    return () => {
      running = false; cancelAnimationFrame(raf);
      io.disconnect(); offLit?.();
      document.removeEventListener("visibilitychange", onVis);
      mq.removeEventListener("change", onMotion);
      window.removeEventListener("resize", onResize);
      window.clearTimeout(rt);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [lit, S]);

  return (
    <div className={`tgs ${mono.variable}`} ref={rootRef} data-run="0" aria-hidden="true">
      <div className="tgs-stage" ref={stageRef}>
        <canvas className="tgs-globe" ref={globeRef} />
        <div className="tgs-frame"><i /><i /><i /><i /></div>
        <div className="tgs-bar">
          <span className="tgs-os">{S.os}</span>
          <span className="tgs-up"><span className="tgs-dot" />{S.status}</span>
        </div>

        <div className="tgs-panel tgs-traffic">
          <span className="tgs-label">{S.traffic}</span>
          <canvas ref={trafficRef} />
        </div>
        <div className="tgs-panel tgs-types">
          <span className="tgs-label">{S.types}</span>
          <div className="tgs-brows">
            {S.typeBars.map((b, j) => (
              <div className="tgs-brow" key={b} data-hot="" ref={(el) => { barRefs.current[j] = el; }}>
                <span className="tgs-blabel">{b}</span>
                <div className="tgs-track"><span className="tgs-fill" ref={(el) => { fillRefs.current[j] = el; }} /></div>
              </div>
            ))}
          </div>
        </div>
        <div className="tgs-panel tgs-scan">
          <span className="tgs-label">{S.scan}</span>
          <canvas ref={scanRef} />
          <span className="tgs-state" ref={stateRef} data-state="scanning">{S.scanStates.scanning}</span>
        </div>

        <div className="tgs-panel tgs-feed">
          <span className="tgs-label">{S.stopped}</span>
          <div className="tgs-rows" ref={rowsRef} />
        </div>
        <div className="tgs-panel tgs-count">
          <span className="tgs-label">{S.blocked}</span>
          <span className="tgs-num" ref={numRef}>{INITIAL_COUNT}</span>
        </div>

        <div className="tgs-foot" ref={footRef} data-state="secure">
          <span className="tgs-dot" />
          <span className="tgs-ftext" ref={footTextRef}>{S.foot.secure}</span>
          <span className="tgs-ftrack"><span className="tgs-sweep" ref={sweepRef} /></span>
        </div>
      </div>
    </div>
  );
}

export default memo(ThreatGlobeScreen);
