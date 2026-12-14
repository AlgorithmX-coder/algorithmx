import { RUBRIC_LABEL } from "@/app/ai-cleared/engine/types";
import { FLUENT_LINE, MOVE_LABEL, PART_NAME, hasExactFeedback, partMet, type ElementScore, type FluentGrade, type TurnScore } from "@/app/ai-fluent/engine/grading";

/* The coach's verdict body for a Fluent send (UAT 12-14, points 11 and
 * 18). With the grader's exact feedback: one row per rubric part, the
 * parts not met first and opened out (what it was looking for here, the
 * learner's own words or "Not there.", and how the grader would word it),
 * the parts met kept short (a tick, the name, the learner's words); what
 * a later send changed; and the one next move. A grade without the exact
 * feedback (the rules grade, served when the model is down or its answer
 * is cut off, and grades saved before it existed) shows the simple panel
 * it always did. Ticks and crosses carry text, never colour alone. */

export function GradeBody({ grade, send }: { grade: FluentGrade; send: number }) {
  const latest = grade.turns.length ? grade.turns[grade.turns.length - 1] : null;
  if (!hasExactFeedback(grade)) return <SimpleBody grade={grade} send={send} latest={latest} />;
  const parts = [...grade.elements].sort((a, b) => Number(partMet(a)) - Number(partMet(b)));
  const showTurn = latest && (latest.i > 0 || parts.length === 0);
  return (
    <div className="fll-grade" data-feedback="exact">
      {parts.length > 0 && (
        <ul className="fll-parts">
          {parts.map((e) => (
            <PartRow key={e.key} e={e} />
          ))}
        </ul>
      )}
      {showTurn && <TurnBlock t={latest} />}
      <p className="fll-next">
        <b>Next move.</b> {grade.coach}
      </p>
    </div>
  );
}

function Mark({ ok }: { ok: boolean }) {
  return (
    <span className="fll-mark" data-ok={ok ? "yes" : "no"}>
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
        <circle cx="8" cy="8" r="7.25" />
        {ok ? <path d="M4.6 8.3l2.3 2.3 4.6-4.9" /> : <path d="M5.4 5.4l5.2 5.2M10.6 5.4l-5.2 5.2" />}
      </svg>
      <span className="fll-sr">{ok ? "Met:" : "Not met:"}</span>
    </span>
  );
}

function Quote({ text }: { text: string }) {
  return <span className="fll-quote">{`“${text}”`}</span>;
}

function PartRow({ e }: { e: ElementScore }) {
  const met = partMet(e);
  const head = (
    <p className="fll-part-h">
      <Mark ok={met} />
      <b>{PART_NAME[e.key]}</b>
    </p>
  );
  if (met) {
    return (
      <li className="fll-part" data-met="yes">
        {head}
        {e.quote ? <Quote text={e.quote} /> : !e.lookingFor && e.why ? <span className="fll-part-why">{e.why}</span> : null}
      </li>
    );
  }
  return (
    <li className="fll-part" data-met="no">
      {head}
      <dl className="fll-dl">
        <dt>Looking for</dt>
        <dd>{e.lookingFor || e.why}</dd>
        <dt>In your prompt</dt>
        <dd>{e.quote ? <Quote text={e.quote} /> : <span className="fll-none">Not there.</span>}</dd>
        {e.suggestion && (
          <>
            <dt>How I would word it</dt>
            <dd className="fll-sugg">{e.suggestion}</dd>
          </>
        )}
      </dl>
    </li>
  );
}

function TurnBlock({ t }: { t: TurnScore }) {
  const moved = t.move === "moved";
  return (
    <div className="fll-change" data-move={t.move}>
      <p className="fll-part-h">
        <Mark ok={moved} />
        <b>{t.i === 0 ? "Your opening send" : MOVE_LABEL[t.move]}</b>
      </p>
      <dl className="fll-dl">
        <dt>What changed</dt>
        <dd>{t.why}</dd>
        {t.quote && (
          <>
            <dt>In your prompt</dt>
            <dd>
              <Quote text={t.quote} />
            </dd>
          </>
        )}
        {!moved && t.suggestion && (
          <>
            <dt>How I would word it</dt>
            <dd className="fll-sugg">{t.suggestion}</dd>
          </>
        )}
      </dl>
    </div>
  );
}

/** The simple panel (the live player's FluentPanel, moved into the coach):
 * the line, each part with its two dots and why, the move a later send
 * made, and the coach's line. */
function SimpleBody({ grade, send, latest }: { grade: FluentGrade; send: number; latest: TurnScore | null }) {
  return (
    <div className="fll-grade" data-feedback="simple">
      <p className="fll-line">
        Send {send}: {FLUENT_LINE[grade.verdict]}
      </p>
      {grade.elements.length > 0 && (
        <ul className="fll-els">
          {grade.elements.map((e) => (
            <li key={e.key} data-score={e.score}>
              <span className="fll-dots" role="img" aria-label={`${e.score} of 2`}>
                <i />
                <i />
              </span>
              <span>
                <b>{RUBRIC_LABEL[e.key]}</b> {e.why}
              </span>
            </li>
          ))}
        </ul>
      )}
      {latest && latest.i > 0 && (
        <p className="fll-move" data-move={latest.move}>
          <b>{MOVE_LABEL[latest.move]}.</b> {latest.why}
        </p>
      )}
      <p className="fll-line">{grade.coach}</p>
    </div>
  );
}
