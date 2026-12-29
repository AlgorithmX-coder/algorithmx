"use client";

/* The reusable surfaces an extension is built from: a three-way sort, pick one,
 * pick all that apply, a log audit, order the cards, and a note built from
 * slots. Built once, used by every module's extension (types.ts).
 *
 * Each one keeps what the learner did (keep.tsx), so a learner who leaves part
 * way comes back to the same picks; marks itself with marking.ts; and has the
 * module's help pattern: two hints, then "stuck? reveal". Options are shown in
 * a kept shuffled order so the right answer never sits in a fixed place. */

import { useMemo, type ReactNode } from "react";
import { useKeep, useKeepActive } from "../keep";
import { shuffle } from "../Engagement";
import type { BucketKey, ExtensionPart, Hints as HintPair, PickOption, ReflectionQuestion } from "./types";
import { markBuckets, markCompose, markLog, markOrder, markPickAll, moveCard, reflectionScore, reveal, scrambledOrder, type IndexPicks } from "./marking";

const BUCKETS: BucketKey[] = ["in", "out", "ask"];
const LETTER = (i: number) => String.fromCharCode(65 + i);

/** Option indexes in a kept shuffled order (see Engagement useShuffled: drawn on
 *  first render in the saved player, which never renders on the server). */
function useOrder(n: number, key: string): number[] {
  const live = useKeepActive();
  const [order] = useKeep<number[]>(key, () => (live ? shuffle(Array.from({ length: n }, (_, i) => i)) : Array.from({ length: n }, (_, i) => i)));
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
                    data-b={b}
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
              {m.wrongPicks.length > 0 ? "One of your picks does not belong. See why, then change it." : "Not the full set yet: at least one is missing."}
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

function LogSurface({ part, onSolved }: { part: Extract<ExtensionPart, { kind: "log" }>; onSolved: () => void }) {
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
  const msg = !bad
    ? null
    : m.unnamed > 0
      ? "Name the rule for every line you flag."
      : m.wrongFlags.length + m.wrongRules.length > 0
        ? `${m.wrongFlags.length + m.wrongRules.length} of your flags ${m.wrongFlags.length + m.wrongRules.length === 1 ? "is" : "are"} not right (marked amber, with a note on each).${m.missed > 0 ? " And the log has more slips than that." : ""}`
        : "Good so far, but the log has more slips than that.";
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
              <span className="tx">{ln.text}</span>
              <button type="button" className="fl" aria-pressed={on} disabled={solved} onClick={() => toggle(i)} aria-label={`${on ? "Unflag" : "Flag"} the ${ln.time} line`}>
                {solved ? (ln.rule ? "⚑ caught" : "✓ fine") : on ? "⚑ flagged" : "flag"}
              </button>
              {(on || (solved && ln.rule)) && (
                <div className="oxt-rules" role="group" aria-label={`Rule broken at ${ln.time}`}>
                  <em>rule broken:</em>
                  {part.rules.map((r) => (
                    <button key={r} type="button" data-on={f === r ? "" : undefined} aria-pressed={f === r} disabled={solved} onClick={() => rule(i, r)}>
                      {r}
                    </button>
                  ))}
                </div>
              )}
              {!solved && fb && (
                <div className="why" data-tone="warn">
                  <b>{fb.kind === "fine" ? "NOT A SLIP" : "RIGHT TO FLAG, WRONG RULE"}</b>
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
            CHECK THE LOG →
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
      <ol className="oxt-ord" aria-label="Night two, first job at the top">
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
function ComposeSurface({ part, n, callsign, onSolved }: { part: Extract<ExtensionPart, { kind: "compose" }>; n: string; callsign: string; onSolved: () => void }) {
  const [picks, setPicks] = useKeep<IndexPicks<number>>("picks", {});
  const [checked, setChecked] = useKeep("checked", false);
  const [solved, setSolved] = useKeep("solved", false);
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
          {part.slots.map((s, si) => {
            const p = picks[String(si)];
            const o = Number.isInteger(p) ? s.options[p] : undefined;
            return o ? <p key={si}>{o.text}</p> : <p key={si} className="gap">[{s.label.toLowerCase()}]</p>;
          })}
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

function SlotPicker({ index, label, options, picked, mark, locked, onPick }: { index: number; label: string; options: PickOption[]; picked: number | undefined; mark?: "right" | "wrong"; locked: boolean; onPick: (i: number) => void }) {
  const order = useOrder(options.length, `slot${index}-order`);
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
      return <LogSurface part={part} onSolved={onSolved} />;
    case "order":
      return <OrderSurface part={part} n={n} onSolved={onSolved} />;
    case "compose":
      return <ComposeSurface part={part} n={n} callsign={callsign} onSolved={onSolved} />;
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
  return (
    <div className="oxt-parts">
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
