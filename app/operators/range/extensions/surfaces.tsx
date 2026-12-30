"use client";

/* The reusable surfaces an extension is built from: a three-way sort, pick one,
 * pick all that apply, a log audit, order the cards, and a note built from
 * slots. Built once, used by every module's extension (types.ts).
 *
 * Each one keeps what the learner did (keep.tsx), so a learner who leaves part
 * way comes back to the same picks; marks itself with marking.ts; and has the
 * module's help pattern: two hints, then "stuck? reveal". Options are shown in
 * a kept shuffled order so the right answer never sits in a fixed place. */

import { useMemo, useRef, type ReactNode } from "react";
import { useFollowNewest } from "./follow";
import { checkLineLabel, notAnsweredLine } from "./wording";
import { useKeep, useKeepActive } from "../keep";
import { shuffle } from "../Engagement";
import type { BucketKey, EvidenceDoc, ExtensionPart, Hints as HintPair, PickOption, ReflectionQuestion } from "./types";
import { dealSeats, markBuckets, markCompose, markLog, markOrder, markPickAll, moveCard, pickAllMessage, reflectionScore, reveal, scrambledOrder, seatRight, type IndexPicks } from "./marking";

const BUCKETS: BucketKey[] = ["in", "out", "ask"];
const LETTER = (i: number) => String.fromCharCode(65 + i);

/** Option indexes in a kept shuffled order (see Engagement useShuffled: drawn on
 *  first render in the saved player, which never renders on the server).
 *  `arrange` may adjust a fresh order before it is kept. */
function useOrder(n: number, key: string, arrange: (order: number[]) => number[] = (o) => o): number[] {
  const live = useKeepActive();
  const [order] = useKeep<number[]>(key, () => (live ? arrange(shuffle(Array.from({ length: n }, (_, i) => i))) : Array.from({ length: n }, (_, i) => i)));
  return useMemo(() => {
    const fits = order.length === n && new Set(order).size === n && order.every((i) => Number.isInteger(i) && i >= 0 && i < n);
    return fits ? order : Array.from({ length: n }, (_, i) => i);
  }, [order, n]);
}

/* ---------- help: two hints, then stuck? reveal ---------- */
function Hints({ hints, onReveal, done }: { hints: HintPair; onReveal: () => void; done: boolean }) {
  const [shown, setShown] = useKeep("hints", 0);
  if (done && shown === 0) return null;
  return (
    <div className="oxt-hints">
      {hints.slice(0, shown).map((h, i) => (
        <div key={i} className="oxt-hint">
          <b>hint</b>
          {h}
        </div>
      ))}
      {!done && (
        <div className="oxt-hlinks">
          {shown < hints.length && (
            <button type="button" onClick={() => setShown(shown + 1)}>
              {shown === 0 ? "hint" : "another hint"}
            </button>
          )}
          {shown === 1 && <span>then: stuck? reveal</span>}
          {shown >= hints.length && (
            <button type="button" data-kind="reveal" onClick={onReveal}>
              stuck? reveal
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** The frame every part sits in: a numbered title, the prompt, the surface. */
function PartCard({ n, title, prompt, solved, children, bar }: { n: string; title: string; prompt?: string; solved: boolean; children: ReactNode; bar?: ReactNode }) {
  return (
    <section className="oxt-card" data-solved={solved ? "" : undefined} aria-label={title}>
      {bar}
      <div className="bd">
        <div className="oxt-ph">
          <span className="n">{solved ? `✓ ${n}` : n}</span>
          <h3>{title}</h3>
        </div>
        {prompt && <p className="oxt-prompt">{prompt}</p>}
        {children}
      </div>
    </section>
  );
}

/* ---------- three-way sort ---------- */
function BucketSurface({ part, n, onSolved }: { part: Extract<ExtensionPart, { kind: "buckets" }>; n: string; onSolved: () => void }) {
  const [picks, setPicks] = useKeep<IndexPicks<BucketKey>>("picks", {});
  const [checked, setChecked] = useKeep("checked", false);
  const [solved, setSolved] = useKeep("solved", false);
  const order = useOrder(part.items.length, "order");
  const m = markBuckets(part.items, picks);
  function check() {
    setChecked(true);
    if (m.solved) {
      setSolved(true);
      onSolved();
    }
  }
  function doReveal() {
    setPicks(reveal.buckets(part.items));
    setChecked(true);
    setSolved(true);
    onSolved();
  }
  return (
    <PartCard n={n} title={part.title} prompt={part.prompt} solved={solved}>
      <div className="oxt-bk">
        {order.map((i) => {
          const it = part.items[i];
          const p = picks[String(i)];
          const wrong = checked && !solved && m.wrong.includes(i);
          const mark = solved ? "right" : wrong ? "wrong" : undefined;
          return (
            <div key={i} className="oxt-bk-row" data-mark={mark}>
              <span className="lb">{it.label}</span>
              <span className="opts" role="group" aria-label={`Where does "${it.label}" go?`}>
                {BUCKETS.map((b) => (
                  <button
                    key={b}
                    type="button"
                    className="oxt-tog"
                    data-on={p === b ? "" : undefined}
                    aria-pressed={p === b}
                    disabled={solved}
                    onClick={() => {
                      setPicks((x) => ({ ...x, [String(i)]: b }));
                      setChecked(false);
                    }}
                  >
                    {part.labels[b]}
                  </button>
                ))}
              </span>
              {(wrong || solved) && <span className="note">↳ {it.note}</span>}
            </div>
          );
        })}
      </div>
      {!solved && (
        <div className="oxt-checkrow">
          <button type="button" className="oxt-btn" onClick={check} disabled={!m.allPicked}>
            CHECK THE SORT →
          </button>
          {checked && !m.solved && (
            <span className="oxt-msg" data-tone="bad" role="status">
              {m.wrong.length === 1 ? "One is in the wrong place (marked red). Read why, then move it." : `${m.wrong.length} are in the wrong place (marked red). Read why, then move them.`}
            </span>
          )}
          {!m.allPicked && <span className="oxt-msg" data-tone="warn">Place every item first.</span>}
        </div>
      )}
      {solved && (
        <p className="oxt-msg" data-tone="ok" role="status" style={{ margin: "12px 0 0" }}>
          ✓ {part.solved}
        </p>
      )}
      <Hints hints={part.hints} onReveal={doReveal} done={solved} />
    </PartCard>
  );
}

/* ---------- pick one ---------- */
function PickSurface({ part, n, onSolved }: { part: Extract<ExtensionPart, { kind: "pick" }>; n: string; onSolved: () => void }) {
  const [wrong, setWrong] = useKeep<number[]>("wrong", []);
  const [solved, setSolved] = useKeep("solved", false);
  const order = useOrder(part.options.length, "order");
  function pick(i: number) {
    if (solved || wrong.includes(i)) return;
    if (part.options[i].correct) {
      setSolved(true);
      onSolved();
    } else setWrong((w) => [...w, i]);
  }
  return (
    <PartCard n={n} title={part.title} prompt={part.prompt} solved={solved}>
      {part.docs && part.docs.length > 0 && <DocViewer docs={part.docs} />}
      <Options options={part.options} order={order} wrong={wrong} solved={solved} onPick={pick} />
      {!solved && wrong.length > 0 && (
        <p className="oxt-msg" data-tone="warn" style={{ margin: "10px 0 0" }} role="status">
          Not quite. Read why, then pick another.
        </p>
      )}
      <Hints
        hints={part.hints}
        done={solved}
        onReveal={() => {
          setSolved(true);
          onSolved();
        }}
      />
    </PartCard>
  );
}

/** `pickedOnly`: once solved, give the reason for the right answer and the wrong
 *  tries only (the reflection), rather than for every option (the stages). */
function Options({ options, order, wrong, solved, onPick, pickedOnly = false }: { options: PickOption[]; order: number[]; wrong: number[]; solved: boolean; onPick: (i: number) => void; pickedOnly?: boolean }) {
  return (
    <div className="oxt-opts">
      {order.map((i, pos) => {
        const o = options[i];
        const isWrong = wrong.includes(i);
        const mark = solved && o.correct ? "right" : isWrong ? "wrong" : solved ? "dim" : undefined;
        return (
          <div key={i}>
            <button type="button" className="oxt-opt" data-mark={mark} disabled={solved || isWrong} onClick={() => onPick(i)}>
              <span className="k" aria-hidden="true">{solved && o.correct ? "✓" : isWrong ? "✗" : LETTER(pos)}</span>
              <span>{o.text}</span>
            </button>
            {((solved && (!pickedOnly || o.correct)) || isWrong) && (
              <div className="oxt-why" data-right={o.correct ? "" : undefined}>
                <b>{o.correct ? "WHY THIS WORKS" : "WHY NOT"}</b>
                {o.reason}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ---------- pick all that apply ---------- */
function PickAllSurface({ part, n, onSolved }: { part: Extract<ExtensionPart, { kind: "pickAll" }>; n: string; onSolved: () => void }) {
  const [picked, setPicked] = useKeep<number[]>("picked", []);
  const [checked, setChecked] = useKeep("checked", false);
  const [solved, setSolved] = useKeep("solved", false);
  const order = useOrder(part.options.length, "order");
  const m = markPickAll(part.options, picked);
  function toggle(i: number) {
    if (solved) return;
    setChecked(false);
    setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]));
  }
  function check() {
    setChecked(true);
    if (m.solved) {
      setSolved(true);
      onSolved();
    }
  }
  return (
    <PartCard n={n} title={part.title} prompt={part.prompt} solved={solved}>
      {part.docs && part.docs.length > 0 && <DocViewer docs={part.docs} />}
      <div className="oxt-all">{"//"} pick ALL that apply</div>
      <div className="oxt-opts">
        {order.map((i) => {
          const o = part.options[i];
          const on = picked.includes(i);
          const bad = checked && on && !o.correct;
          const mark = solved && o.correct ? "right" : bad ? "wrong" : on ? "picked" : solved ? "dim" : undefined;
          return (
            <div key={i}>
              <button type="button" className="oxt-opt" data-mark={mark} aria-pressed={on} disabled={solved} onClick={() => toggle(i)}>
                <span className="k" aria-hidden="true">{solved && o.correct ? "✓" : bad ? "✗" : on ? "▣" : "▢"}</span>
                <span>{o.text}</span>
              </button>
              {(solved || bad) && (
                <div className="oxt-why" data-right={o.correct ? "" : undefined}>
                  <b>{o.correct ? "BELONGS" : "DOES NOT BELONG"}</b>
                  {o.reason}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {!solved && (
        <div className="oxt-checkrow">
          <button type="button" className="oxt-btn" onClick={check} disabled={picked.length === 0}>
            CHECK MY PICKS →
          </button>
          {checked && !m.solved && (
            <span className="oxt-msg" data-tone="warn" role="status">
              {pickAllMessage(m)}
            </span>
          )}
        </div>
      )}
      <Hints
        hints={part.hints}
        done={solved}
        onReveal={() => {
          setPicked(reveal.pickAll(part.options));
          setChecked(true);
          setSolved(true);
          onSolved();
        }}
      />
    </PartCard>
  );
}

/* ---------- the log audit ---------- */
import { logFeedback } from "./marking";

function LogSurface({ part, n, onSolved }: { part: Extract<ExtensionPart, { kind: "log" }>; n: string; onSolved: () => void }) {
  const [flags, setFlags] = useKeep<IndexPicks<string>>("flags", {});
  const [checked, setChecked] = useKeep("checked", false);
  const [solved, setSolved] = useKeep("solved", false);
  const m = markLog(part.lines, flags);
  function toggle(i: number) {
    if (solved) return;
    setChecked(false);
    setFlags((f) => {
      const next = { ...f };
      if (next[String(i)] !== undefined) delete next[String(i)];
      else next[String(i)] = "";
      return next;
    });
  }
  function rule(i: number, r: string) {
    if (solved) return;
    setChecked(false);
    setFlags((f) => ({ ...f, [String(i)]: r }));
  }
  function check() {
    setChecked(true);
    if (m.solved) {
      setSolved(true);
      onSolved();
    }
  }
  const bad = checked && !m.solved;
  const t = { rule: part.terms?.rule ?? "rule", ruleLabel: part.terms?.ruleLabel ?? "rule broken:", slips: part.terms?.slips ?? "slips", source: part.terms?.source ?? "the log" };
  const wrongCount = m.wrongFlags.length + m.wrongRules.length;
  const msg = !bad
    ? null
    : m.unnamed > 0
      ? `Name the ${t.rule} for every line you flag.`
      : wrongCount > 0
        ? `${wrongCount} of your flags ${wrongCount === 1 ? "is" : "are"} not right (marked amber, with a note on each).${m.missed > 0 ? ` And ${t.source} has more ${t.slips} than that.` : ""}`
        : `Good so far, but ${t.source} has more ${t.slips} than that.`;
  // Under each wrong flag: "not a slip" and why, or "right to flag, wrong rule" and a clue.
  const feedback = bad ? logFeedback(part.lines, flags) : {};
  return (
    <section className="oxt-card" data-solved={solved ? "" : undefined} aria-label={part.title}>
      <div className="tb">
        <i style={{ background: "#f26d72" }} aria-hidden="true" />
        <i style={{ background: "#e8a33d" }} aria-hidden="true" />
        <i style={{ background: "#55d98c" }} aria-hidden="true" />
        <span>{part.file}</span>
        <em>{part.window}</em>
      </div>
      <div className="oxt-ph" data-in="log">
        <span className="n">{solved ? `✓ ${n}` : n}</span>
        <h3>{part.title}</h3>
      </div>
      <div className="oxt-log">
        {part.lines.map((ln, i) => {
          const f = flags[String(i)];
          const on = f !== undefined;
          const state = solved ? (ln.rule ? "caught" : "ok") : on ? "on" : undefined;
          const wrong = bad && (m.wrongFlags.includes(i) || m.wrongRules.includes(i));
          const fb = feedback[String(i)];
          return (
            <div key={i} className="oxt-ln" data-flag={state} data-mark={wrong ? "wrong" : undefined}>
              <span className="ts">{ln.time}</span>
              {/* A line of code keeps its indent, and so does the part of it that wraps. */}
              <span className="tx" style={/^ +/.test(ln.text) ? { paddingLeft: `${ln.text.search(/\S/)}ch` } : undefined}>{ln.text}</span>
              <button type="button" className="fl" aria-pressed={on} disabled={solved} onClick={() => toggle(i)} aria-label={/^\d+$/.test(ln.time) ? `${on ? "Unflag" : "Flag"} line ${ln.time}` : `${on ? "Unflag" : "Flag"} the ${ln.time} line`}>
                {solved ? (ln.rule ? (on ? "⚑ caught" : "⚑ shows it too") : "✓ fine") : on ? "⚑ flagged" : "flag"}
              </button>
              {(on || (solved && ln.rule)) && (
                <div className="oxt-rules" role="group" aria-label={part.terms?.ruleLabel ? `${t.ruleLabel.replace(/:$/, "")}, line ${ln.time}` : `Rule broken at ${ln.time}`}>
                  <em>{t.ruleLabel}</em>
                  {part.rules.map((r) => (
                    <button key={r} type="button" data-on={(solved ? ln.rule : f) === r ? "" : undefined} aria-pressed={(solved ? ln.rule : f) === r} disabled={solved} onClick={() => rule(i, r)}>
                      {r}
                    </button>
                  ))}
                </div>
              )}
              {!solved && fb && (
                <div className="why" data-tone="warn">
                  <b>{fb.kind === "fine" ? `NOT ${/^[aeiou]/i.test(t.slips) ? "AN" : "A"} ${t.slips.replace(/s$/, "").toUpperCase()}` : `RIGHT TO FLAG, WRONG ${t.rule.toUpperCase()}`}</b>
                  {fb.text}
                </div>
              )}
              {solved && (
                <div className="why">
                  <b>{ln.rule ? ln.rule.toUpperCase() : "FINE"}</b>
                  {ln.note}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="oxt-counter">
        <span className="c" role="status">
          {solved ? (
            <span style={{ color: "var(--green)" }}>✓ {part.solved}</span>
          ) : (
            <>
              <b>{m.flagged}</b> {m.flagged === 1 ? "line" : "lines"} flagged
              {msg ? <> · {msg}</> : null}
            </>
          )}
        </span>
        {!solved && (
          <button type="button" className="oxt-btn" onClick={check} disabled={m.flagged === 0}>
            {checkLineLabel(part.terms?.source)}
          </button>
        )}
      </div>
      <div style={{ padding: "0 14px 14px" }}>
        <Hints
          hints={part.hints}
          done={solved}
          onReveal={() => {
            setFlags(reveal.log(part.lines));
            setChecked(true);
            setSolved(true);
            onSolved();
          }}
        />
      </div>
    </section>
  );
}

/* ---------- order the cards ---------- */
function OrderSurface({ part, n, onSolved }: { part: Extract<ExtensionPart, { kind: "order" }>; n: string; onSolved: () => void }) {
  const live = useKeepActive();
  const count = part.cards.length;
  const [order, setOrder] = useKeep<number[]>("order", () => (live ? scrambledOrder(count) : Array.from({ length: count }, (_, i) => count - 1 - i)));
  const [checked, setChecked] = useKeep("checked", false);
  const [solved, setSolved] = useKeep("solved", false);
  const safe = order.length === count && new Set(order).size === count ? order : Array.from({ length: count }, (_, i) => i);
  const m = markOrder(part.cards, safe);
  function move(pos: number, dir: -1 | 1) {
    setChecked(false);
    setOrder(moveCard(safe, pos, dir));
  }
  function check() {
    setChecked(true);
    if (m.solved) {
      setSolved(true);
      onSolved();
    }
  }
  return (
    <PartCard n={n} title={part.title} prompt={part.prompt} solved={solved}>
      <ol className="oxt-ord" aria-label={`${part.title}, first at the top`}>
        {safe.map((ci, pos) => {
          const c = part.cards[ci];
          const wrong = checked && !solved && m.wrongPositions.includes(pos);
          return (
            <li key={ci} data-mark={solved ? "right" : wrong ? "wrong" : undefined}>
              <span className="no" aria-hidden="true">{pos + 1}</span>
              <span className="tx">
                {c.text}
                {solved && <span className="tag">{c.tag}</span>}
              </span>
              {!solved && (
                <span className="mv">
                  <button type="button" onClick={() => move(pos, -1)} disabled={pos === 0} aria-label={`Move "${c.text}" up`}>
                    ↑
                  </button>
                  <button type="button" onClick={() => move(pos, 1)} disabled={pos === safe.length - 1} aria-label={`Move "${c.text}" down`}>
                    ↓
                  </button>
                </span>
              )}
            </li>
          );
        })}
      </ol>
      {!solved && (
        <div className="oxt-checkrow">
          <button type="button" className="oxt-btn" onClick={check}>
            CHECK THE ORDER →
          </button>
          {checked && !m.solved && (
            <span className="oxt-msg" data-tone="bad" role="status">
              {m.wrongPositions.length} {m.wrongPositions.length === 1 ? "card is" : "cards are"} in the wrong place (marked red).
            </span>
          )}
        </div>
      )}
      {solved && (
        <p className="oxt-msg" data-tone="ok" role="status" style={{ margin: "12px 0 0" }}>
          ✓ {part.solved}
        </p>
      )}
      <Hints
        hints={part.hints}
        done={solved}
        onReveal={() => {
          setOrder(reveal.order(part.cards));
          setChecked(true);
          setSolved(true);
          onSolved();
        }}
      />
    </PartCard>
  );
}

/* ---------- a note built from slots ---------- */
import { noteLines } from "./marking";

function ComposeSurface({ part, n, callsign, onSolved }: { part: Extract<ExtensionPart, { kind: "compose" }>; n: string; callsign: string; onSolved: () => void }) {
  const [picks, setPicks] = useKeep<IndexPicks<number>>("picks", {});
  const [checked, setChecked] = useKeep("checked", false);
  const [solved, setSolved] = useKeep("solved", false);
  // Where the right line sits in each slot: dealt once for the whole note, so no letter runs.
  const [seats] = useKeep<number[]>("seats", () => dealSeats(part.slots.map((s) => s.options.length)));
  const m = markCompose(part.slots, picks);
  function check() {
    setChecked(true);
    if (m.solved) {
      setSolved(true);
      onSolved();
    }
  }
  return (
    <PartCard n={n} title={part.title} prompt={part.prompt} solved={solved}>
      <div className="oxt-cmp">
        {part.slots.map((s, si) => (
          <SlotPicker
            key={si}
            index={si}
            label={s.label}
            options={s.options}
            seat={seats[si]}
            picked={picks[String(si)]}
            mark={solved ? "right" : checked && m.wrong.includes(si) ? "wrong" : undefined}
            locked={solved}
            onPick={(oi) => {
              setChecked(false);
              setPicks((p) => ({ ...p, [String(si)]: oi }));
            }}
          />
        ))}
        <div className="oxt-letter" aria-live="polite">
          <div className="hd">
            <span>
              To: <b>{part.to}</b>
            </span>
            <span>
              Subject: <b>{part.subject}</b>
            </span>
          </div>
          <p>{part.greeting}</p>
          {noteLines(part.slots, picks).map((l, si) =>
            l.kind === "text" ? (
              <p key={si}>{l.text}</p>
            ) : l.kind === "gap" ? (
              <p key={si} className="gap">
                [{l.label.toLowerCase()}]
              </p>
            ) : null,
          )}
          <div className="so">{part.signoff.replace("{callsign}", callsign)}</div>
        </div>
      </div>
      {!solved && (
        <div className="oxt-checkrow">
          <button type="button" className="oxt-btn" onClick={check} disabled={!m.allPicked}>
            CHECK THE NOTE →
          </button>
          {checked && !m.solved && (
            <span className="oxt-msg" data-tone="bad" role="status">
              {m.wrong.length === 1 ? "One slot needs another look (marked red)." : `${m.wrong.length} slots need another look (marked red).`}
            </span>
          )}
          {!m.allPicked && <span className="oxt-msg" data-tone="warn">Fill every slot first.</span>}
        </div>
      )}
      {solved && (
        <p className="oxt-msg" data-tone="ok" role="status" style={{ margin: "12px 0 0" }}>
          ✓ {part.solved}
        </p>
      )}
      <Hints
        hints={part.hints}
        done={solved}
        onReveal={() => {
          setPicks(reveal.compose(part.slots));
          setChecked(true);
          setSolved(true);
          onSolved();
        }}
      />
    </PartCard>
  );
}

function SlotPicker({ index, label, options, seat, picked, mark, locked, onPick }: { index: number; label: string; options: PickOption[]; seat: number; picked: number | undefined; mark?: "right" | "wrong"; locked: boolean; onPick: (i: number) => void }) {
  const right = options.findIndex((o) => o.correct);
  const order = useOrder(options.length, `slot${index}-order`, (o) => seatRight(o, right, seat));
  const o = Number.isInteger(picked) ? options[picked as number] : undefined;
  return (
    <div className="oxt-slot" data-mark={mark}>
      <div className="sl">
        <i aria-hidden="true">{index + 1}</i>
        {label}
      </div>
      <div className="oxt-opts" role="radiogroup" aria-label={label}>
        {order.map((i, pos) => {
          const on = picked === i;
          const m = locked ? (options[i].correct ? "right" : "dim") : on ? (mark === "wrong" ? "wrong" : "picked") : undefined;
          return (
            <button key={i} type="button" role="radio" aria-checked={on} className="oxt-opt" data-mark={m} disabled={locked} onClick={() => onPick(i)}>
              <span className="k" aria-hidden="true">{locked && options[i].correct ? "✓" : m === "wrong" ? "✗" : on ? "●" : LETTER(pos)}</span>
              <span>{options[i].text}</span>
            </button>
          );
        })}
      </div>
      {(mark === "wrong" || locked) && o && (
        <div className="oxt-why" data-right={o.correct ? "" : undefined}>
          <b>{o.correct ? "WHY THIS WORKS" : "WHY NOT"}</b>
          {o.reason}
        </div>
      )}
      {locked && !o?.correct && (
        <div className="oxt-why" data-right="">
          <b>WHY THIS WORKS</b>
          {options.find((x) => x.correct)?.reason}
        </div>
      )}
    </div>
  );
}

/* ---------- work it out from the documents and type it ---------- */
import { ANSWER_BLANK, markAnswer, probeAnswer, probeChanged, probeOptions, probePath, probeProof, probeReveal, probeSent, probeStart, PROBE_MANY, type AnswerMark } from "./marking";

/** The documents a part is worked out from, one open at a time, with a tick on
 *  each one read. Every line is shown: nothing a question needs is hidden. */
function DocViewer({ docs }: { docs: EvidenceDoc[] }) {
  const [tab, setTab] = useKeep("tab", 0);
  const [seen, setSeen] = useKeep<number[]>("seen", [0]);
  const at = Number.isInteger(tab) && tab >= 0 && tab < docs.length ? tab : 0;
  const doc = docs[at];
  return (
    <div className="oxt-docs">
      {/* One source is already open: nothing to count, and nothing else to open. */}
      {docs.length > 1 && (
        <div className="oxt-docs-k">
          {seen.filter((i) => i < docs.length).length} of {docs.length} sources read · open each one
        </div>
      )}
      <div className="oxt-doctabs" role="tablist" aria-label="Sources">
        {docs.map((d, i) => (
          <button
            key={d.title}
            type="button"
            role="tab"
            aria-selected={i === at}
            data-on={i === at ? "" : undefined}
            data-seen={seen.includes(i) ? "" : undefined}
            onClick={() => {
              setTab(i);
              setSeen((s) => (s.includes(i) ? s : [...s, i]));
            }}
          >
            <span className="tg">
              {seen.includes(i) && <i aria-hidden="true">✓ </i>}
              {d.tag}
            </span>
            <span className="tt">{d.title}</span>
          </button>
        ))}
      </div>
      <div className="oxt-doc" role="tabpanel" aria-label={doc.title}>
        <div className="hd">
          <b>{doc.tag}</b>
          <span>{doc.via}</span>
        </div>
        <div className="bd">
          <div className="t">{doc.title}</div>
          {doc.lines.map((l, i) => (
            <div key={i} className="ln">
              {l || " "}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AnswerSurface({ part, n, onSolved }: { part: Extract<ExtensionPart, { kind: "answer" }>; n: string; onSolved: () => void }) {
  const [value, setValue] = useKeep("value", "");
  const [mark, setMark] = useKeep<AnswerMark | null>("mark", null);
  const [solved, setSolved] = useKeep("solved", false);
  const blank = value.trim() === "";
  const inputId = `oxt-ans-${part.id}`;
  function check() {
    const m = markAnswer(part, value);
    setMark(m);
    if (m.state === "right") {
      setSolved(true);
      onSolved();
    }
  }
  return (
    <PartCard n={n} title={part.title} prompt={part.prompt} solved={solved}>
      <DocViewer docs={part.docs} />
      <div className="oxt-ans" data-mark={solved ? "right" : mark && mark.state !== "right" && mark.state !== "blank" ? "wrong" : undefined}>
        <label htmlFor={inputId}>{part.label}</label>
        <div className="row">
          <input
            id={inputId}
            type="text"
            value={value}
            placeholder={part.placeholder}
            disabled={solved}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            onChange={(e) => {
              setValue(e.target.value);
              setMark(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !blank && !solved) check();
            }}
          />
          {!solved && (
            <button type="button" className="oxt-btn" onClick={check} disabled={blank}>
              CHECK →
            </button>
          )}
        </div>
        {!solved && blank && (
          <p className="oxt-msg" data-tone="warn">
            {part.label ? notAnsweredLine(part.label) : ANSWER_BLANK}
          </p>
        )}
        {!solved && mark && mark.state !== "right" && mark.state !== "blank" && (
          <div className="oxt-why" role="status">
            <b>{mark.state === "case" ? "NEARLY" : "NOT YET"}</b>
            {mark.note}
          </div>
        )}
      </div>
      {solved && (
        <p className="oxt-msg" data-tone="ok" role="status" style={{ margin: "12px 0 0" }}>
          ✓ {part.solved}
        </p>
      )}
      <Hints
        hints={part.hints}
        done={solved}
        onReveal={() => {
          setValue(part.accept[0] ?? "");
          setMark({ state: "right" });
          setSolved(true);
          onSolved();
        }}
      />
    </PartCard>
  );
}

/* ---------- send a request to the practice system and read the reply ---------- */

type Sent = { v: Record<string, string>; r: number };

/** What changed from the starting values, for the list of requests sent. */
function sentSummary(part: Extract<ExtensionPart, { kind: "probe" }>, v: Record<string, string>): string {
  const changed = probeChanged(part, v);
  if (changed.length === 0) return part.fields.map((f) => `${f.label} ${v[f.key]}`).join(" · ");
  return part.fields
    .filter((f) => changed.includes(f.key))
    .map((f) => `${f.label} ${v[f.key]}`)
    .join(" · ");
}

function ProbeReplyView({ part, r }: { part: Extract<ExtensionPart, { kind: "probe" }>; r: number }) {
  if (r === PROBE_MANY) {
    return (
      <div className="oxt-reply" data-kind="blocked" role="status">
        <div className="st">Not sent</div>
        <div className="nt">{part.oneAtATime}</div>
      </div>
    );
  }
  const rep = r >= 0 ? part.replies[r] : undefined;
  const body = rep ?? part.fallback;
  if (rep?.blocked) {
    return (
      <div className="oxt-reply" data-kind="blocked" role="status">
        <div className="st">Not sent: outside this job</div>
        <div className="nt">{rep.note}</div>
      </div>
    );
  }
  const ok = body.status >= 200 && body.status < 300;
  return (
    <div className="oxt-reply" data-kind={rep?.needed ? "proof" : ok ? "ok" : "no"} role="status">
      <div className="st">
        HTTP {body.status} · {body.title}
      </div>
      {body.lines.map((l, i) => (
        <div key={i} className="ln">
          {l || " "}
        </div>
      ))}
      <div className="nt">
        {rep?.needed && <b>PROVED · </b>}
        {body.note}
      </div>
    </div>
  );
}

function ProbeSurface({ part, n, onSolved }: { part: Extract<ExtensionPart, { kind: "probe" }>; n: string; onSolved: () => void }) {
  const [values, setValues] = useKeep<Record<string, string>>("values", () => probeStart(part));
  const [sent, setSent] = useKeep<Sent[]>("sent", []);
  const [solved, setSolved] = useKeep("solved", false);
  const v = { ...probeStart(part), ...values };
  const proof = probeProof(
    part,
    sent.map((s) => s.r),
  );
  const last = sent[sent.length - 1];
  const changed = probeChanged(part, v);
  function send() {
    if (solved) return;
    const next = [...sent, { v, r: probeAnswer(part, v) }];
    setSent(next);
    if (probeProof(part, next.map((s) => s.r)).solved) {
      setSolved(true);
      onSolved();
    }
  }
  const bar = (
    <div className="tb">
      <i style={{ background: "#f26d72" }} aria-hidden="true" />
      <i style={{ background: "#e8a33d" }} aria-hidden="true" />
      <i style={{ background: "#55d98c" }} aria-hidden="true" />
      <span>{part.host}</span>
      <em>practice range</em>
    </div>
  );
  return (
    <PartCard n={n} title={part.title} prompt={part.prompt} solved={solved} bar={bar}>
      <div className="oxt-req">
        <div className="rl">
          <b data-m={part.method}>{part.method}</b> {probePath(part, v)}
        </div>
        {part.fields.map((f) => (
          <div key={f.key} className="fd">
            <div className="lb">{f.label}</div>
            <div className="ch" role="radiogroup" aria-label={f.label}>
              {probeOptions(f, sent.map((s) => s.v)).map((o) => (
                <button
                  key={o}
                  type="button"
                  role="radio"
                  aria-checked={v[f.key] === o}
                  data-on={v[f.key] === o ? "" : undefined}
                  disabled={solved}
                  onClick={() => setValues((x) => ({ ...probeStart(part), ...x, [f.key]: o }))}
                >
                  {o}
                </button>
              ))}
            </div>
            {f.found && probeOptions(f, sent.map((s) => s.v)).length < f.options.length && <div className="enc">{f.found.note}</div>}
            {f.encode && (
              <div className="enc">
                sent as: <span>{probeSent(f, v[f.key])}</span>
              </div>
            )}
          </div>
        ))}
        {!solved && (
          <div className="oxt-checkrow">
            <button type="button" className="oxt-btn" onClick={send}>
              SEND REQUEST →
            </button>
            {changed.length > 0 && (
              <button type="button" className="oxt-btn" data-tone="ghost" onClick={() => setValues(probeStart(part))}>
                Back to the starting values
              </button>
            )}
          </div>
        )}
      </div>
      {last && <ProbeReplyView part={part} r={last.r} />}
      <p className="oxt-msg" data-tone={solved ? "ok" : sent.length ? "warn" : undefined} role="status" style={{ margin: "12px 0 0" }}>
        {solved
          ? `✓ ${part.solved}`
          : sent.length === 0
            ? "Nothing sent yet: pick the values, then send the request."
            : `Proved so far: ${proof.found} of ${proof.needed}. Keep testing, one change at a time.`}
      </p>
      {sent.length > 0 && (
        <div className="oxt-sentlist">
          <div className="k">Requests sent · newest first</div>
          <ol>
            {[...sent]
              .map((s, i) => ({ s, i }))
              .reverse()
              .slice(0, 10)
              .map(({ s, i }) => {
                const rep = s.r >= 0 ? part.replies[s.r] : undefined;
                const out = s.r === PROBE_MANY || rep?.blocked ? "not sent" : `${(rep ?? part.fallback).status} ${(rep ?? part.fallback).title}`;
                return (
                  <li key={i} data-proof={rep?.needed ? "" : undefined}>
                    <span className="q">{sentSummary(part, s.v)}</span>
                    <span className="a">
                      {rep?.needed ? "✓ " : ""}
                      {out}
                    </span>
                  </li>
                );
              })}
          </ol>
        </div>
      )}
      <Hints
        hints={part.hints}
        done={solved}
        onReveal={() => {
          const extra = probeReveal(part).filter((x) => !sent.some((s) => s.r === x.reply));
          const next = [...sent, ...extra.map((x) => ({ v: x.values, r: x.reply }))];
          setSent(next);
          if (extra.length) setValues(extra[extra.length - 1].values);
          setSolved(true);
          onSolved();
        }}
      />
    </PartCard>
  );
}

/** One part of a stage, whatever its kind. `n` numbers it inside the stage ("1 of 5"). */
export function ExtensionPartView({ part, n, callsign, onSolved }: { part: ExtensionPart; n: string; callsign: string; onSolved: () => void }) {
  switch (part.kind) {
    case "buckets":
      return <BucketSurface part={part} n={n} onSolved={onSolved} />;
    case "pick":
      return <PickSurface part={part} n={n} onSolved={onSolved} />;
    case "pickAll":
      return <PickAllSurface part={part} n={n} onSolved={onSolved} />;
    case "log":
      return <LogSurface part={part} n={n} onSolved={onSolved} />;
    case "order":
      return <OrderSurface part={part} n={n} onSolved={onSolved} />;
    case "compose":
      return <ComposeSurface part={part} n={n} callsign={callsign} onSolved={onSolved} />;
    case "answer":
      return <AnswerSurface part={part} n={n} onSolved={onSolved} />;
    case "probe":
      return <ProbeSurface part={part} n={n} onSolved={onSolved} />;
  }
}

/* ---------- the reflection: five questions after the last stage ---------- */

type Tries = IndexPicks<number[]>;

function ReflectQuestion({ q, i, total, moduleNo, picks, onPick }: { q: ReflectionQuestion; i: number; total: number; moduleNo: number; picks: number[]; onPick: (opt: number) => void }) {
  const order = useOrder(q.options.length, `order${i}`);
  const right = q.options.findIndex((o) => o.correct);
  const solved = picks.includes(right);
  const wrong = picks.filter((p) => p !== right);
  return (
    <PartCard n={`${i + 1} of ${total}`} title={q.q} solved={solved}>
      <p className="oxt-idea">
        Module {moduleNo} idea · <b>{q.idea}</b>
      </p>
      <Options options={q.options} order={order} wrong={wrong} solved={solved} onPick={onPick} pickedOnly />
      {!solved && wrong.length > 0 && (
        <p className="oxt-msg" data-tone="warn" style={{ margin: "10px 0 0" }} role="status">
          Not quite. Read why, then try another.
        </p>
      )}
    </PartCard>
  );
}

/** The reflection: each question opens once the one before is answered. A wrong
 *  pick shows its reason and can be followed by another try, as many as it takes.
 *  Kept under "tries" (question index to the options picked, in order), which
 *  ReflectionResult reads for the debrief. Counts towards nothing. */
export function ReflectionRun({ questions, moduleNo, onDone }: { questions: ReflectionQuestion[]; moduleNo: number; onDone: () => void }) {
  const [tries, setTries] = useKeep<Tries>("tries", {});
  const picksOf = (i: number) => (Array.isArray(tries[String(i)]) ? tries[String(i)] : []);
  const answered = (i: number) => picksOf(i).includes(questions[i].options.findIndex((o) => o.correct));
  const open = questions.findIndex((_, i) => !answered(i));
  const shown = open < 0 ? questions.length : open + 1;
  const score = reflectionScore(questions, tries);
  const listRef = useRef<HTMLDivElement>(null);
  // The newest open question (or the done box) comes into view.
  useFollowNewest(listRef, score.done ? shown + 1 : shown);
  return (
    <div className="oxt-parts" ref={listRef}>
      {questions.slice(0, shown).map((q, i) => (
        <ReflectQuestion
          key={i}
          q={q}
          i={i}
          total={questions.length}
          moduleNo={moduleNo}
          picks={picksOf(i)}
          onPick={(opt) => {
            if (answered(i) || picksOf(i).includes(opt)) return;
            setTries((t) => ({ ...t, [String(i)]: [...(Array.isArray(t[String(i)]) ? t[String(i)] : []), opt] }));
          }}
        />
      ))}
      {!score.done && shown < questions.length && <div className="oxt-wait">Question {shown + 1} opens when this one is answered.</div>}
      {score.done && (
        <div className="oxt-cleared">
          <b>
            ✓ Reflection done · {score.firstTry} of {score.total} right first time
          </b>
          <button type="button" className="oxt-btn" onClick={onDone}>
            See the debrief →
          </button>
        </div>
      )}
    </div>
  );
}

/** The reflection's result for the debrief ("Reflection: 5 of 5 · 4 right first time"). */
export function ReflectionResult({ questions }: { questions: ReflectionQuestion[] }) {
  const [tries] = useKeep<Tries>("tries", {});
  const s = reflectionScore(questions, tries);
  if (s.answered === 0) return null;
  return (
    <span className="oxt-rscore">
      Reflection: <b>{s.answered} of {s.total}</b> · <b>{s.firstTry}</b> right first time
    </span>
  );
}
