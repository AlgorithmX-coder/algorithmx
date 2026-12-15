"use client";

import type { ReactNode, RefObject } from "react";
import type { FirmView, LearnScreen, TextPart } from "@/app/ai-cleared/engine/types";
import { Md } from "@/app/corporate-v2/tools/shared";
import Drawer from "../drawer/Drawer";
import { Card } from "../learn/Learn";
import { cardsFor, withoutTapLine } from "../screens";
import { keyCardLabel, type KeyCardSet } from "./keyCards";
import "./keycard.css";

/* The Key card drawer (UAT 12-14, point 20). This module's key card open,
 * any second card of the module folded beneath it, then the earlier
 * modules the learner has reached, each folded to its title. Every word is
 * the Learn screen's own (keyCards.ts), drawn whole: nothing is tapped
 * open on a card you have already seen. saveButton (AI Fluent Notes) puts
 * "Save to my notes" under each card. */

export default function KeyCardDrawer({
  sets,
  t,
  firm,
  onClose,
  returnFocus,
  saveButton,
}: {
  sets: KeyCardSet[];
  t: (s: string) => string;
  firm: FirmView;
  onClose: () => void;
  returnFocus: RefObject<HTMLElement | null>;
  saveButton?: (L: LearnScreen, set: KeyCardSet) => ReactNode;
}) {
  const [own, ...earlier] = sets;
  if (!own) return null;
  const [key, ...more] = own.screens;
  return (
    <Drawer name="keycard" label="Key card" eyebrow={`${numbered(own.n, " · ")}${own.title}`} onClose={onClose} returnFocus={returnFocus}>
      <KeyCardView L={key} label={keyCardLabel(key, own.title)} t={t} firm={firm} action={saveButton?.(key, own)} />
      {more.map((L, i) => (
        <details key={i} className="cvp-kc-fold">
          <summary>{keyCardLabel(L, own.title)}</summary>
          <KeyCardView L={L} label={keyCardLabel(L, own.title)} t={t} firm={firm} action={saveButton?.(L, own)} />
        </details>
      ))}
      {earlier.length > 0 && (
        <section className="cvp-kc-earlier" aria-label="Earlier modules">
          <span className="cvp-label">Earlier modules</span>
          {earlier.map((s) => (
            <details key={s.n} className="cvp-kc-fold">
              <summary>
                {numbered(s.n, ": ")}{s.title}
              </summary>
              {s.screens.map((L, i) => (
                <KeyCardView key={i} L={L} label={keyCardLabel(L, s.title)} t={t} firm={firm} action={saveButton?.(L, s)} />
              ))}
            </details>
          ))}
        </section>
      )}
    </Drawer>
  );
}

function Parts({ parts, t }: { parts: TextPart[]; t: (s: string) => string }) {
  return (
    <>
      {parts.map((p, i) => (
        <span key={i} data-mark={p.mark}>
          {t(p.text)}
        </span>
      ))}
    </>
  );
}

/* One Learn screen as a card to keep: its heading, lead and body, all of it
 * shown, read from the manifest exactly as the Learn screen reads it. */
export function KeyCardView({ L, label, t, firm, action }: { L: LearnScreen; label: string; t: (s: string) => string; firm: FirmView; action?: ReactNode }) {
  const rawLead = "lead" in L ? L.lead : undefined;
  const lead = rawLead ? withoutTapLine(t(rawLead)) || undefined : undefined;
  const note = L.kind !== "intro" && "note" in L && typeof L.note === "string" ? t(L.note) : undefined;
  return (
    <article className="cvp-kc" data-kind={L.kind}>
      <span className="cvp-kc-eyebrow">{label}</span>
      <h3 className="cvp-kc-h">{withoutTapLine(t(L.heading))}</h3>
      {lead && <p className="cvp-kc-lead">{lead}</p>}
      {L.kind === "cards" && (
        <div className="cvp-cards" data-layout="grid" data-count={1}>
          {cardsFor(L, firm).map((c, k) => (
            <Card key={k} c={c} t={t} layout="grid" />
          ))}
        </div>
      )}
      {L.kind === "reveal" && (
        <ol className="cvp-reveal">
          {L.items.map((it, k) => (
            <li key={k}>
              <span className="cvp-n">{k + 1}</span>
              <div>
                <b>{t(it.title)}</b>
                <p>{t(it.body)}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
      {L.kind === "timeline" && (
        <div className="cvp-tls">
          {(
            [
              ["after", L.after],
              ["before", L.before],
            ] as const
          ).map(([tone, line]) => (
            <section key={tone} className="cvp-tl" data-tone={tone}>
              <div className="cvp-label">{t(line.label)}</div>
              <ol>
                {line.steps.map((s, k) => (
                  <li key={k}>
                    <span className="cvp-tl-n">{k + 1}</span>
                    <span>{t(s)}</span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
      {L.kind === "beforeAfter" && (
        <div className="cvp-kc-pair">
          <section className="cvp-kc-side" data-tone="after">
            <div className="cvp-label">After</div>
            <p className="cvp-kc-prompt">{t(L.after.prompt)}</p>
            <div className="cvp-kc-reply">
              <Md text={t(L.after.reply)} />
            </div>
            <p className="cvp-kc-sidenote">{t(L.after.note)}</p>
          </section>
          <section className="cvp-kc-side" data-tone="before">
            <div className="cvp-label">Before</div>
            <p className="cvp-kc-prompt">{t(L.before.prompt)}</p>
            <p className="cvp-kc-sidenote">{t(L.before.note)}</p>
          </section>
        </div>
      )}
      {L.kind === "compare" && (
        <div className="cvp-kc-pair">
          <section className="cvp-kc-side" data-tone="after">
            <div className="cvp-label">{t(L.after.label)}</div>
            <p className="cvp-kc-prompt">
              <Parts parts={L.after.parts} t={t} />
            </p>
            <p className="cvp-kc-sidenote">{t(L.after.note)}</p>
          </section>
          <section className="cvp-kc-side" data-tone="before">
            <div className="cvp-label">{t(L.before.label)}</div>
            <p className="cvp-kc-prompt">
              <Parts parts={L.before.parts} t={t} />
            </p>
          </section>
        </div>
      )}
      {L.kind === "toggles" && (
        <ul className="cvp-kc-toggles">
          {L.toggles.map((g, k) => (
            <li key={k}>
              <b>{t(g.label)}</b>
              <span>{t(g.on)}</span>
            </li>
          ))}
        </ul>
      )}
      {note && <p className="cvp-note">{note}</p>}
      {action}
    </article>
  );
}

/* Edition 1 cards carry their module number; a library module (101 and
 * up) never shows its number to a learner, only its title. */
function numbered(n: number, sep: string): string {
  return n < 100 ? `Module ${n}${sep}` : "";
}
