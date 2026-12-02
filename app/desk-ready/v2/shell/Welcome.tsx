"use client";

import type { ModuleDefV2 } from "./types";
import { SimSlot } from "./SimSlot";
import { Arrow, Btn, KeyCaps, ToolIcon } from "./ui";

/* Welcome: the editorial opener (spec section 3). Asymmetric and visual,
 * not a stack of cards: a hero with the live practice desktop idling beside
 * the title, a "start here" primer, numbered outcomes, the tools showcase,
 * a why-it-matters split with a sourced clipping, one big number on a full
 * band, and the jobs it leads to. */

export function Welcome({ mod, onStart }: { mod: ModuleDefV2; onStart: () => void }) {
  const w = mod.welcome;
  return (
    <div className="dr2-welcome">
      <section className="dr2-hero">
        <div className="dr2-hero-text">
          <div className="dr2-hero-kicker">
            <span className="dr2-hero-dot" aria-hidden />
            {mod.partLabel} <span aria-hidden>·</span> Module {mod.number}
          </div>
          <h1 className="dr2-hero-title">{mod.title}</h1>
          <p className="dr2-hero-tag">{w.tag}</p>
          <div className="dr2-hero-cta">
            <Btn size="lg" onClick={onStart}>
              Start <Arrow />
            </Btn>
            <span className="dr2-hero-meta">
              {mod.lessons.length} short lessons <span aria-hidden>·</span> about {mod.lessons.reduce((n, l) => n + l.minutes, 0)} minutes
            </span>
          </div>
        </div>
        <div className="dr2-hero-pic">
          <div className="dr2-hero-monitor">
            <SimSlot idle seed={w.hero ? { open: w.hero.open } : undefined} />
          </div>
          <div className="dr2-hero-stand" aria-hidden />
          <p className="dr2-hero-piccap">{w.hero?.caption ?? "A practice copy of Windows 11. You will use it in every lesson."}</p>
        </div>
      </section>

      <section className="dr2-primer">
        <div className="dr2-sect-label">New to this? Start here</div>
        <div className="dr2-primer-grid">
          <p className="dr2-primer-what">
            <b>{w.primer.term}.</b> {w.primer.what}
          </p>
          <div className="dr2-primer-ex">
            <div className="dr2-primer-exlabel">A real example</div>
            <div className="dr2-primer-exrow">
              {w.primer.key && (
                <>
                  <KeyCaps code={w.primer.key} />
                  <Arrow />
                </>
              )}
              <span>{w.primer.example}</span>
            </div>
            <p className="dr2-primer-returns">{w.primer.returns}</p>
          </div>
        </div>
      </section>

      <section>
        <div className="dr2-sect-label">In this module you will</div>
        <ol className="dr2-outcomes">
          {w.outcomes.map((o, i) => (
            <li key={i}>
              <span className="dr2-outcome-n">{String(i + 1).padStart(2, "0")}</span>
              <span>{o}</span>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <div className="dr2-sect-label">What you&apos;ll be using</div>
        <div className="dr2-tools">
          {w.tools.map((t) => (
            <div key={t.name} className="dr2-tool" data-here={t.here ? "" : undefined} style={{ ["--tool" as string]: t.color }}>
              {t.here && <span className="dr2-tool-here">You&apos;re here</span>}
              <span className="dr2-tool-icon">
                <ToolIcon glyph={t.glyph} color={t.color} />
              </span>
              <span className="dr2-tool-name">{t.name}</span>
              <span className="dr2-tool-blurb">{t.blurb}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="dr2-why">
        <div className="dr2-why-text">
          <div className="dr2-sect-label">Why it matters</div>
          <p>{w.why}</p>
          <p className="dr2-why-punch">{w.whyPunch}</p>
        </div>
        <aside className="dr2-clip" aria-label="From the research">
          <div className="dr2-clip-kicker">{w.clipping.kicker}</div>
          <p className="dr2-clip-fact">{w.clipping.fact}</p>
          <p className="dr2-clip-detail">{w.clipping.detail}</p>
          <p className="dr2-clip-source">Source: {w.clipping.source}</p>
        </aside>
      </section>

      <section className="dr2-bignum">
        <div className="dr2-bignum-stat">{w.now.stat}</div>
        <div className="dr2-bignum-body">
          <div className="dr2-bignum-label">{w.now.label}</div>
          <p>{w.now.body}</p>
          <p className="dr2-bignum-source">Source: {w.now.source}</p>
        </div>
      </section>

      <section>
        <div className="dr2-sect-label">Jobs this leads to</div>
        <div className="dr2-jobs">
          {w.jobs.map((j) => (
            <span key={j} className="dr2-job">
              {j}
            </span>
          ))}
        </div>
      </section>

      <div className="dr2-welcome-end">
        <Btn size="lg" onClick={onStart}>
          Start <Arrow />
        </Btn>
        <span className="dr2-hero-meta">First, meet the team you are working for.</span>
      </div>
    </div>
  );
}
