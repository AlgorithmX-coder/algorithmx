"use client";

import type { ReactNode } from "react";
import type { DataClass, FirmView, LearnCard, LearnScreen, Tool } from "@/app/ai-cleared/engine/types";
import { VENDOR_TERMS_INTRO } from "@/app/ai-cleared/content/vendors";
import { cardsFor, sameTint, sliceFor, softwareKind, withoutTapLine } from "../screens";
import { SoftwareLearnPlaceholder } from "./Placeholders";
import FlipList from "@/app/corporate-v2/modules/cyber-toggles/FlipList";
import ToolFactsBlock from "@/app/corporate-v2/modules/fluent-library/ToolFactsBlock";
import ApprovalFigure from "@/app/corporate-v2/modules/cleared-m6/ApprovalFigure";
import { eyebrowText } from "@/app/corporate-v2/shell/eyebrowText";
import type { LearnCoach, LearnVerdict } from "./types";

export type { LearnCoach, SoftwareLearnProps } from "./types";

/* Learn screens in the v2 look (rollout design section 4). Reading pages
 * (intro, cards, reveal, tiles, timeline, contact, and the toggles that
 * are not about software) fill the screen area as one calm page; cards,
 * reveal, tiles and those toggles show every item at once, nothing to tap
 * open. A screen about something visible in software renders its
 * named placeholder until that software view is built. Every word comes
 * from the manifest or, where the live player wrote it, the live player. */

/* `flipped`: the switches flipped on a toggles page, by item; an item
 * that has a key has been flipped at least once (the live player's gate). */
export type LearnState = { pick?: DataClass; shown?: boolean; flipped?: Record<number, boolean> };

/* What one Learn screen puts on the left and in the coach. */
export type LearnView = {
  page: ReactNode;
  /* Coach additions: a title when the coach asks something, the asking
   * itself, and a verdict once answered. */
  coachTitle?: string;
  coachBody?: ReactNode;
  verdict?: LearnVerdict | null;
  /* A manifest note shown in the coach above the module outline. */
  coachNote?: string;
  /* The pages the coach note quotes, linked under it. */
  coachNoteSources?: { label: string; href: string }[];
  next: { label: string; disabled?: boolean; onClick?: () => void };
  hint?: string;
};

type Ctx = {
  L: LearnScreen;
  part: number;
  parts: number;
  firm: FirmView;
  names: Record<DataClass, string>;
  t: (s: string) => string;
  st: LearnState;
  setSt: (patch: LearnState) => void;
  next: () => void;
  /* For software Learn screens (the Learn hook, learn/types.ts). */
  learnerName: string;
  tool: Tool;
  coach: LearnCoach | null;
  setCoach: (coach: LearnCoach | null) => void;
  /* A library module's own workplace, for the software screens. */
  sim?: { company: string; recents?: string[] };
};

/* The module's emblem on its intro screen: a chip cut like the AI Cleared
 * mark, the module number on its face. Hidden by the stylesheet except in
 * AI Cleared's own look (player.css, owner 2026-12-09). */
const PINS = ["M44 10v12", "M66 10v12", "M88 10v12", "M44 110v12", "M66 110v12", "M88 110v12", "M10 44h12", "M10 66h12", "M10 88h12", "M110 44h12", "M110 66h12", "M110 88h12"];
function Emblem({ n }: { n: string }) {
  return (
    <div className="cvp-emblem" aria-hidden="true">
      <svg viewBox="0 0 132 132" width="132" height="132" focusable="false">
        <defs>
          <linearGradient id="cvp-em-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0b3c48" />
            <stop offset="60%" stopColor="#0a6478" />
            <stop offset="100%" stopColor="#1d5fa8" />
          </linearGradient>
        </defs>
        <g stroke="#7fe3f2" strokeWidth="3" strokeLinecap="round">
          {PINS.map((d, i) => <path key={d} className="cvp-em-pin" style={{ animationDelay: `${i * 0.25}s` }} d={d} />)}
        </g>
        <rect x="22" y="22" width="88" height="88" rx="18" fill="url(#cvp-em-g)" />
        <rect x="30" y="30" width="72" height="72" rx="12" fill="none" stroke="rgba(159,246,255,0.45)" strokeWidth="1.5" />
        <text x="66" y="77" textAnchor="middle" fontFamily="var(--font-geist-mono), ui-monospace, monospace" fontSize="30" fontWeight="700" fill="#eaffff" letterSpacing="1">{n.padStart(2, "0")}</text>
      </svg>
    </div>
  );
}

function Page({ eyebrow, heading: rawHeading, lead: rawLead, note, wide, intro, children }: { eyebrow: string; heading: string; lead?: string; note?: string; wide?: boolean; intro?: string; children?: ReactNode }) {
  /* Nothing here is tapped open, so a closing "Tap each…" sentence is
   * dropped from the heading and the lead alike (withoutTapLine). */
  const heading = withoutTapLine(rawHeading);
  const lead = rawLead ? withoutTapLine(rawLead) || undefined : undefined;
  return (
    <article className="cvp-page" data-wide={wide ? "true" : undefined} data-intro={intro ? "true" : undefined}>
      <div className="cvp-page-in">
        <div className="cvp-intro">
          {intro && <Emblem n={intro} />}
          <div className="cvp-intro-text">
            <div className="cvp-eyebrow">{eyebrow}</div>
            <h1 className="cvp-h1">{heading}</h1>
            {lead && <p className="cvp-lead">{lead}</p>}
            {children}
            {note && <p className="cvp-note">{note}</p>}
          </div>
        </div>
      </div>
    </article>
  );
}

export function Card({ c, t, layout, n }: { c: LearnCard; t: (s: string) => string; layout: "row" | "grid"; n?: number }) {
  /* a source whose label fills to nothing is for another tool (forCopilot) */
  const sources = c.sources?.map((s) => ({ ...s, label: t(s.label) })).filter((s) => s.label);
  return (
    <section className="cvp-card" data-tint={c.tint ?? "accent"} data-layout={layout}>
      <div className="cvp-card-main">
        <div className="cvp-card-head">
          {n !== undefined && <span className="cvp-card-n" aria-hidden="true">{n}</span>}
          <h2 className="cvp-card-title">{t(c.title)}</h2>
          {c.tag && <span className="cvp-card-tag">{eyebrowText(t(c.tag))}</span>}
        </div>
        {c.rows ? (
          <div className="cvp-card-rows">
            {c.rows.map((r) => (
              <p key={r.label} className="cvp-card-row">
                <b>{t(r.label)}</b>
                {t(r.text)}
              </p>
            ))}
          </div>
        ) : (
          <p className="cvp-card-body">{t(c.body)}</p>
        )}
      </div>
      {(c.summary || c.detail || c.link || !!sources?.length) && (
        <div className="cvp-card-more">
          {c.summary && (
            <p className="cvp-card-sum">
              <span className="cvp-card-sum-h">In short</span> {t(c.summary)}
            </p>
          )}
          {c.detail &&<p className="cvp-card-detail">{t(c.detail)}</p>}
          {c.link && (
            <a className="cvp-link" href={c.link.href} target="_blank" rel="noopener noreferrer">
              {c.link.label} <span aria-hidden>↗</span>
            </a>
          )}
          {!!sources?.length && (
            <div className="cvp-srcs">
              <span className="cvp-srcs-h">Sources</span>
              {sources.map((s) => (
                <a key={s.href} className="cvp-link" href={s.href} target="_blank" rel="noopener noreferrer">
                  {s.label} <span aria-hidden>↗</span>
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export function learnView({ L, part, parts, firm, names, t, st, setSt, next, learnerName, tool, coach, setCoach, sim }: Ctx): LearnView {
  const lastPart = part === parts - 1;
  const eyebrow = eyebrowText(t(L.eyebrow)) + (parts > 1 ? `, ${part + 1} of ${parts}` : "");
  const sw = softwareKind(L);

  if (sw) {
    const lead = "lead" in L && L.lead ? t(L.lead) : undefined;
    const note = "note" in L && typeof L.note === "string" ? t(L.note) : undefined;
    /* The screen sets its own coach lines, verdict and gate through
     * setCoach (learn/types.ts). Keyed on the tool: the stored pick lands
     * after mount, and a screen starts again in the tool it now shows. */
    return {
      page: <SoftwareLearnPlaceholder key={tool} kind={sw} screen={L} t={t} learnerName={learnerName} firm={firm} tool={tool} setCoach={setCoach} sim={sim} />,
      coachTitle: t(L.heading),
      coachBody: (
        <>
          {lead && <p className="cv2-p">{lead}</p>}
          {coach?.body}
          {note && <p className="cvp-coach-note cvp-coach-key">{note}</p>}
        </>
      ),
      verdict: coach?.verdict ?? null,
      next: { label: "cta" in L && L.cta ? L.cta : "Continue", disabled: !!coach?.hold },
    };
  }

  switch (L.kind) {
    case "intro":
      return {
        page: (
          <Page eyebrow={eyebrow} heading={t(L.heading)} lead={t(L.lead)} note={L.note ? t(L.note) : undefined} intro={/Module ([0-9]+)/i.exec(t(L.eyebrow))?.[1]}>
            {null}
          </Page>
        ),
        next: { label: L.cta },
        hint: "Each screen has one thing to do.",
      };

    case "cards": {
      const all = cardsFor(L, firm);
      const cards = sliceFor(all, part, parts);
      const lead = L.source === "vendors.terms" ? VENDOR_TERMS_INTRO : L.lead;
      const layout = L.columns === 1 || all.length === 1 ? "row" : "grid";
      const mono = sameTint(cards);
      /* A figure goes above the first part's cards; its callouts number the
       * cards, counted across every part. */
      const first = all.indexOf(cards[0]);
      /* The screen's closing note is the point of the cards: it goes in
       * the coach, under the module, so the cards keep the page. */
      return {
        page: (
          <Page eyebrow={eyebrow} heading={withoutTapLine(t(L.heading))} lead={part === 0 && lead ? t(lead) : undefined} wide>
            {L.figure && part === 0 && <ApprovalFigure f={L.figure} tool={tool} last={all.length} t={t} />}
            <div className="cvp-cards" data-layout={layout} data-count={cards.length} data-mono={mono ? "true" : undefined}>
              {cards.map((c, k) => <Card key={k} c={c} t={t} layout={layout} n={L.figure ? first + k + 1 : undefined} />)}
            </div>
          </Page>
        ),
        coachNote: lastPart && L.note ? t(L.note) : undefined,
        coachNoteSources: lastPart && L.note ? L.noteSources : undefined,
        next: { label: "Continue" },
      };
    }

    case "reveal": {
      const offset = sliceFor(L.items.map((_, k) => k), part, parts)[0] ?? 0;
      const items = sliceFor(L.items, part, parts);
      return {
        page: (
          <Page eyebrow={eyebrow} heading={t(L.heading)} lead={part === 0 && L.lead ? t(L.lead) : undefined} wide>
            <ol className="cvp-reveal">
              {items.map((it, k) => (
                <li key={k}>
                  <span className="cvp-n">{offset + k + 1}</span>
                  <div>
                    <b>{t(it.title)}</b>
                    <p>{t(it.body)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Page>
        ),
        next: { label: "Continue" },
      };
    }

    case "tiles": {
      const tiles = sliceFor(L.tiles, part, parts);
      const picked = st.pick;
      const ask = lastPart;
      return {
        page: (
          <Page eyebrow={eyebrow} heading={t(L.heading)} wide>
            <div className="cvp-tiles" data-count={tiles.length}>
              {tiles.map((tile) => (
                <section key={tile.cls} className="cvp-tile" data-cls={tile.cls}>
                  <span className="cvp-cls" data-cls={tile.cls}>{names[tile.cls]}</span>
                  <b>{t(tile.title)}</b>
                  <p>{t(tile.body)}</p>
                </section>
              ))}
            </div>
          </Page>
        ),
        coachTitle: ask ? L.check.question : undefined,
        coachBody: ask ? (
          <>
            <blockquote className="cvp-snip">&ldquo;{L.check.snippet}&rdquo;</blockquote>
            <div className="cvp-opts" role="group" aria-label={L.check.question}>
              {L.check.options.map((o) => {
                const state = picked === undefined ? "" : o === L.check.answer ? "right" : o === picked ? "wrong" : "";
                return (
                  <button key={o} type="button" className="cvp-opt" data-state={state} disabled={picked !== undefined} onClick={() => setSt({ pick: o })}>
                    {names[o]}
                  </button>
                );
              })}
            </div>
          </>
        ) : undefined,
        verdict:
          ask && picked !== undefined
            ? { tone: picked === L.check.answer ? "ok" : "warn", title: picked === L.check.answer ? "Correct." : `It is ${names[L.check.answer]}.`, body: <p className="cvp-fb-p">{t(L.check.why)}</p> }
            : null,
        next: { label: "Continue", disabled: ask && picked === undefined },
      };
    }

    case "toggles": {
      /* Not about software (cyber-toggles/logic.ts): a reading page. Every
       * switch starts off, as in the live player; flipping one turns its
       * first words into the second. Continue waits until each switch on
       * this part has been flipped once (the live player's gate, and its
       * hint); the note goes in the coach on the last part, as for cards. */
      const flipped = st.flipped ?? {};
      const offset = sliceFor(L.toggles.map((_, k) => k), part, parts)[0] ?? 0;
      const items = sliceFor(L.toggles, part, parts);
      const touched = items.every((_, k) => offset + k in flipped);
      return {
        page: (
          <Page eyebrow={eyebrow} heading={t(L.heading)} lead={part === 0 && L.lead ? t(L.lead) : undefined} wide>
            <FlipList items={items} offset={offset} flipped={flipped} t={t} onFlip={(i) => setSt({ flipped: { ...flipped, [i]: !flipped[i] } })} />
          </Page>
        ),
        coachNote: lastPart && L.note ? t(L.note) : undefined,
        next: { label: "Continue", disabled: !touched },
        hint: touched ? undefined : "Flip each switch once",
      };
    }

    case "timeline": {
      const shown = !!st.shown;
      const Line = ({ label, steps, tone }: { label: string; steps: string[]; tone: "before" | "after" }) => (
        <section className="cvp-tl" data-tone={tone}>
          <div className="cvp-label">{label}</div>
          <ol>
            {steps.map((s, k) => (
              <li key={k}>
                <span className="cvp-tl-n">{k + 1}</span>
                <span>{t(s)}</span>
              </li>
            ))}
          </ol>
        </section>
      );
      return {
        page: (
          <Page eyebrow={eyebrow} heading={t(L.heading)} lead={L.lead ? t(L.lead) : undefined} note={shown ? t(L.note) : undefined} wide>
            <div className="cvp-tls" data-shown={shown ? "true" : "false"}>
              <Line label={L.before.label} steps={L.before.steps} tone="before" />
              {shown ? (
                <Line label={L.after.label} steps={L.after.steps} tone="after" />
              ) : L.prompt ? (
                <div className="cvp-tl-wait" data-ask="true">
                  <p className="cvp-tl-ask">{t(L.prompt)}</p>
                </div>
              ) : (
                <div className="cvp-tl-wait" aria-hidden />
              )}
            </div>
          </Page>
        ),
        next: shown ? { label: "Continue" } : { label: L.revealLabel, onClick: () => setSt({ shown: true }) },
      };
    }

    case "toolFacts":
      /* AI Fluent library: the per-tool block, read from toolFacts.ts at
       * render time. Keyed on the tool: the stored pick lands after mount. */
      return {
        page: (
          <Page eyebrow={eyebrow} heading={t(L.heading)} lead={L.lead ? t(L.lead) : undefined} wide>
            <ToolFactsBlock key={tool} topics={L.topics} tool={tool} />
          </Page>
        ),
        coachNote: L.note ? t(L.note) : undefined,
        next: { label: "Continue" },
      };

    case "contact":
      return {
        page: (
          <Page eyebrow={eyebrow} heading={t(L.heading)} lead={t(L.lead)} note={L.note ? t(L.note) : undefined}>
            <div className="cvp-contact">
              <span className="cvp-contact-av" aria-hidden>{firm.contactName.slice(0, 1).toUpperCase()}</span>
              <div>
                <b>{firm.contactName.charAt(0).toUpperCase() + firm.contactName.slice(1)}</b>
                <small>{firm.contactRole || "Who you tell at work, straight away"}</small>
              </div>
            </div>
            <div className="cvp-label">What to say</div>
            <ol className="cvp-script">
              {L.script.map((s, k) => <li key={k}>{t(s)}</li>)}
            </ol>
          </Page>
        ),
        next: { label: "Continue to Practise" },
      };
  }

  /* Unreachable: every other kind is software-shaped (handled above). */
  return { page: null, next: { label: "Continue", onClick: next } };
}
