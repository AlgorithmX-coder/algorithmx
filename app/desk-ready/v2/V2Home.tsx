"use client";

import "./shell/dr2.css";
import { useEffect, useMemo, useState } from "react";
import { MODULES } from "./modules";
import { V2_READY, V2_HOME } from "./shell/catalogue";
import { accentFor } from "./shell/tokens";
import { KEY, PC_STORE, clearKeys, readNum, readStr, writeNum } from "./shell/store";
import { carryOn, whereIn, type Saved, type Where } from "./shell/home";
import { Arrow, Btn, Tick } from "./shell/ui";

/* The Desk Ready v2 home (light theme): the modules moved to v2 so far,
 * how far the learner has got in each, one big "Carry on", and, out of the
 * way at the bottom, the full reset of the shared practice computer. Every
 * module's "Back to all modules" lands here. */

const mods = V2_READY.map((id) => MODULES[id]);

export default function V2Home() {
  const [saved, setSaved] = useState<Record<string, Saved> | null>(null);
  const [last, setLast] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<null | "pc" | "all">(null);
  const [said, setSaid] = useState<string | null>(null);

  const read = () => {
    const s: Record<string, Saved> = {};
    for (const m of mods) s[m.id] = { beat: readNum(KEY.beat(m.id)), reached: readNum(KEY.reached(m.id)) };
    setSaved(s);
    setLast(readStr(KEY.last));
  };
  useEffect(read, []);

  const where = useMemo(() => (saved ? Object.fromEntries(mods.map((m) => [m.id, whereIn(m, saved[m.id])])) : null) as Record<string, Where> | null, [saved]);
  const next = saved ? carryOn(mods, saved, last) : null;
  const nextMod = next ? MODULES[next as keyof typeof MODULES] : null;

  /* "Carry on" opens the module at the beat it remembers. */
  const open = (id: string, beat?: number) => {
    if (beat !== undefined) writeNum(KEY.beat(id), beat);
    window.location.href = `${V2_HOME}/${id}`;
  };

  const resetPc = () => {
    clearKeys((k) => k === PC_STORE || k.startsWith("desk2:do:"));
    setConfirm(null);
    setSaid("Done. The practice computer is back to how it was on your first morning. Your progress through the modules is kept.");
  };
  const resetAll = () => {
    clearKeys(() => true);
    setConfirm(null);
    setSaid("Done. Everything is back to the start: the practice computer and your progress.");
    read();
  };

  return (
    <div className="dr2 dr2-home" style={{ ["--dr2-a" as string]: accentFor(0).a, ["--dr2-tint" as string]: accentFor(0).tint, ["--dr2-deep" as string]: accentFor(0).deep }}>
      <header className="dr2-top">
        <div className="dr2-top-in">
          <a className="dr2-back" href="/desk-ready/course">
            <Arrow dir="left" />
            <span>Course page</span>
          </a>
          <div className="dr2-top-title">
            <span className="dr2-top-course">Desk Ready</span>
            <span className="dr2-top-mod">All modules</span>
          </div>
        </div>
      </header>

      <main className="dr2-home-main">
        <section className="dr2-home-hero">
          <div className="dr2-eyebrow">Desk Ready</div>
          <h1 className="dr2-home-title">Your modules</h1>
          <p className="dr2-home-lede">Each module is a short run of lessons, practised on one pretend work computer that remembers everything you do on it, from one module to the next.</p>
        </section>

        {where && nextMod && (
          <a
            className="dr2-home-carry"
            href={`${V2_HOME}/${nextMod.id}`}
            onClick={(e) => {
              e.preventDefault();
              open(nextMod.id, where[nextMod.id].beat);
            }}
            style={{ ["--dr2-a" as string]: accentFor(nextMod.part).a, ["--dr2-tint" as string]: accentFor(nextMod.part).tint, ["--dr2-deep" as string]: accentFor(nextMod.part).deep }}
          >
            <span className="dr2-home-carry-k">{where[nextMod.id].status === "new" ? "Start here" : "Carry on"}</span>
            <span className="dr2-home-carry-title">
              Module {nextMod.number}: {nextMod.title}
            </span>
            <span className="dr2-home-carry-where">{where[nextMod.id].status === "new" ? `${nextMod.lessons.length} short lessons, about ${nextMod.lessons.reduce((n, l) => n + l.minutes, 0)} minutes` : where[nextMod.id].label}</span>
            <span className="dr2-btn" data-tone="primary" data-size="lg">
              {where[nextMod.id].status === "new" ? "Start" : "Carry on"} <Arrow />
            </span>
          </a>
        )}
        {where && !nextMod && (
          <div className="dr2-home-carry" data-done="">
            <span className="dr2-home-carry-k">All done</span>
            <span className="dr2-home-carry-title">You have finished every module here so far.</span>
            <span className="dr2-home-carry-where">Go through any of them again below. More modules are on their way.</span>
          </div>
        )}

        <ol className="dr2-home-list">
          {mods.map((m) => {
            const w = where?.[m.id];
            const a = accentFor(m.part);
            return (
              <li key={m.id} className="dr2-home-mod" data-status={w?.status} style={{ ["--dr2-a" as string]: a.a, ["--dr2-tint" as string]: a.tint, ["--dr2-deep" as string]: a.deep }}>
                <span className="dr2-home-num" aria-hidden>
                  {w?.status === "done" ? <Tick size={22} /> : m.number}
                </span>
                <div className="dr2-home-body">
                  <div className="dr2-home-part">{m.partLabel}</div>
                  <h2 className="dr2-home-modtitle">
                    Module {m.number}: {m.title}
                  </h2>
                  <p className="dr2-home-lessons">{m.lessons.map((l) => l.short).join(" · ")}</p>
                  <div className="dr2-home-prog" aria-label={`${w?.pct ?? 0}% done`}>
                    <span className="dr2-home-bar">
                      <i style={{ width: `${w?.pct ?? 0}%` }} />
                    </span>
                    <span className="dr2-home-state">{w ? (w.status === "started" ? `${w.pct}% done. ${w.label}` : w.label) : ""}</span>
                  </div>
                </div>
                <div className="dr2-home-acts">
                  <Btn tone={w?.status === "started" ? "primary" : "ghost"} onClick={() => open(m.id, w?.status === "done" ? 0 : w?.beat)}>
                    {w?.status === "done" ? "Go through it again" : w?.status === "started" ? "Carry on" : "Start"} <Arrow />
                  </Btn>
                </div>
              </li>
            );
          })}
        </ol>

        <section className="dr2-home-pc">
          <div className="dr2-home-pc-text">
            <h2>Your practice computer</h2>
            <p>Files you save, folders you make and emails you send stay on it, in this browser, from one module to the next. Got it into a muddle? Each step has its own Put this step back button. To start the whole computer again, use this.</p>
          </div>
          <div className="dr2-home-pc-acts">
            {confirm === null && (
              <>
                <button type="button" className="dr2-putback" onClick={() => setConfirm("pc")}>
                  Reset the practice computer
                </button>
                <button type="button" className="dr2-putback" onClick={() => setConfirm("all")}>
                  Start the whole course again
                </button>
              </>
            )}
            {confirm && (
              <div className="dr2-home-confirm" role="alertdialog" aria-label="Are you sure?">
                <p>{confirm === "pc" ? "Put the practice computer back to how it was on your first morning? Everything you saved, sent or filed on it goes. Your progress through the modules is kept." : "Start everything again? The practice computer and your progress through every module go back to the start."}</p>
                <span className="dr2-home-confirm-btns">
                  <Btn tone="primary" onClick={confirm === "pc" ? resetPc : resetAll}>
                    Yes, {confirm === "pc" ? "reset it" : "start again"}
                  </Btn>
                  <Btn tone="ghost" onClick={() => setConfirm(null)}>
                    No, keep it
                  </Btn>
                </span>
              </div>
            )}
            {said && (
              <p className="dr2-msg" data-tone="good" aria-live="polite">
                <Tick /> <span>{said}</span>
              </p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
