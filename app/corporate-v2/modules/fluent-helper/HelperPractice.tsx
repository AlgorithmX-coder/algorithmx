"use client";

/* AI Fluent library, the `helper` practice (module 208): a helper built on
 * the learner's documents, scripted so it plays without an AI key. It sits
 * in the learner's tool tab as a plain builder: the tool's real logo and
 * tab, but no copy of any one maker's builder screen (we have no capture of
 * each), so a note under it says the real one may look different.
 *
 * The learner: ticks which files go in (one is out of date, one is not for
 * everyone), sets what it does when the answer is not there, asks four test
 * questions they know the answers to and marks each answer (one is made
 * up), tells it what to do about the made-up one, checks the files again and
 * shares it, then sees what a colleague gets. Every answer is marked at once
 * with why; the last screen lists each check. Every control is a button or a
 * checkbox; the test chat is a live region. onComplete({}) scores nothing:
 * Prove decides the module. */

import "../fluent-taskrun/taskrun.css";
import "./helper.css";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import { practisesOf, resolveTrack, type HelperMark, type HelperPractise } from "@/app/ai-cleared/engine/types";
import type { PracticeCoach, PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { BrowserFrame, TOOLS } from "@/app/corporate-v2/shell/Workstation";
import { choiceVerdict, type Verdict } from "../fluent-taskrun/logic";
import { allMarked, answerOf, checksOf, colleagueVerdict, fileOf, inHelper, MARK_LABEL, markVerdict, pickVerdict, reduce, shareFilesVerdict, START, type Action, type HelperState } from "./logic";

const MARKS: HelperMark[] = ["right", "wrong", "none"];
export const BUILDER_NOTE = "A practice helper. Your tool's own screens may look and read differently.";

export default function HelperPractice({ practise: p, index, manifest, track, fill, setCoach, onComplete, onBack, learnerName, tool }: PracticeProps<HelperPractise>) {
  const reducer = useCallback((s: HelperState, a: Action) => reduce(p, s, a), [p]);
  const [s, dispatch] = useReducer(reducer, START);
  const [open, setOpen] = useState<string | null>(null);
  const last = useMemo(() => index >= practisesOf(resolveTrack(manifest, track).block).length - 1, [index, manifest, track]);
  const meta = TOOLS[tool];

  useEffect(() => {
    document.querySelector(".cv2-coach-scroll")?.scrollTo({ top: 0 });
  }, [s.phase]);

  /* On a phone the frame scrolls inside: bring the colleague's chat into view. */
  const testRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (s.phase === "colleague") testRef.current?.scrollIntoView({ block: "nearest" });
  }, [s.phase]);

  /* ---------- the coach ---------- */
  const v = (x: Verdict | null) => (x ? { tone: x.tone, title: fill(x.title), body: <p className="cvp-fb-p">{fill(x.body)}</p> } : null);
  const opts = (items: string[], picked: number | null, right: number, onPick: (i: number) => void, label: string): ReactNode => (
    <div className="cvp-opts ftr-opts" data-variant="text" role="group" aria-label={label}>
      {items.map((t, i) => (
        <button key={i} type="button" className="cvp-opt" disabled={picked !== null} data-state={picked === null ? "" : i === right ? "right" : i === picked ? "wrong" : ""} onClick={() => onPick(i)}>
          {t}
        </button>
      ))}
    </div>
  );
  const rightOf = (xs: { right?: boolean }[]) => xs.findIndex((x) => x.right);

  /* the last test answer that is waiting for a mark, if any */
  const unmarked = s.asked.find((id) => !s.marks[id]);
  const lastMarked = [...s.asked].reverse().find((id) => s.marks[id]);

  let coach: PracticeCoach;
  if (s.phase === "pick") {
    coach = {
      eyebrow: "Practise · build a helper",
      title: "Choose what goes in",
      task: fill(p.task),
      children: <p className="ftr-scene">{fill(p.scene)}</p>,
      verdict: v(s.firstPick ? pickVerdict(p, s.firstPick) : null),
      hint: s.knowledge ? undefined : "Tick the files it may answer from.",
      back: onBack,
      next: s.knowledge ? { label: "Set its rule", onClick: () => dispatch({ t: "toRule" }) } : { label: "Add these files", disabled: !s.ticked.length, onClick: () => dispatch({ t: "build" }) },
    };
  } else if (s.phase === "rule") {
    coach = {
      eyebrow: "Practise · when the answer is not there",
      title: "What should it do when the files do not say?",
      task: "Pick the instruction to give it.",
      children: opts(p.rule.map((x) => fill(x.text)), s.rulePick, rightOf(p.rule), (i) => dispatch({ t: "rule", pick: i }), "What should it do when the files do not say?"),
      verdict: v(s.rulePick === null ? null : choiceVerdict(p.rule, s.rulePick)),
      back: onBack,
      next: { label: "Test it", disabled: s.rulePick === null, onClick: () => dispatch({ t: "toTest" }) },
    };
  } else if (s.phase === "test") {
    const shown = unmarked ?? lastMarked;
    const a = shown ? answerOf(p, s, shown) : undefined;
    const q = p.questions.find((x) => x.id === shown);
    coach = {
      eyebrow: "Practise · test it",
      title: unmarked ? "Is that answer right?" : "Test it with questions you know",
      task: unmarked ? `Mark its answer to “${fill(q?.ask ?? "")}”. You can open a file to check.` : "Ask each question. You know what the files say, so mark every answer: right, wrong, or not in any document.",
      children: (
        <p className="fhb-count">
          {Object.keys(s.marks).length} of {p.questions.length} answers marked
        </p>
      ),
      verdict: !unmarked && a && shown && s.marks[shown] ? v(markVerdict(a, s.marks[shown])) : null,
      hint: unmarked ? "Mark it under the answer." : undefined,
      back: onBack,
      next: { label: "Deal with what you found", disabled: !allMarked(p, s), onClick: () => dispatch({ t: "toFix" }) },
    };
  } else if (s.phase === "fix") {
    const q = p.questions.find((x) => x.id === p.invented.id);
    coach = {
      eyebrow: "Practise · the made-up answer",
      title: "It gave a figure no file contains",
      task: `It answered “${fill(q?.ask ?? "")}” with a figure that is in none of your files. What do you do?`,
      children: opts(p.invented.fix.map((x) => fill(x.text)), s.fixPick, rightOf(p.invented.fix), (i) => dispatch({ t: "fix", pick: i }), "What do you do about the made-up answer?"),
      verdict: v(s.fixPick === null ? null : choiceVerdict(p.invented.fix, s.fixPick)),
      back: onBack,
      next: { label: "Get ready to share", disabled: s.fixPick === null, onClick: () => dispatch({ t: "toShare" }) },
    };
  } else if (s.phase === "share") {
    coach = {
      eyebrow: "Practise · share it",
      title: "Check the files, then choose who",
      task: "Anyone who can use the helper may get answers from every file in it. Take out anything that should not be there, then choose who can use it.",
      children: opts(p.share.map((x) => fill(x.text)), s.sharePick, rightOf(p.share), (i) => dispatch({ t: "share", pick: i }), "Who can use it?"),
      verdict: v(s.sharePick === null ? null : choiceVerdict(p.share, s.sharePick)),
      hint: s.sharePick === null ? "Remove files first, then choose who." : undefined,
      back: onBack,
      next: { label: "Try it as a colleague", disabled: s.sharePick === null, onClick: () => dispatch({ t: "toColleague" }) },
    };
  } else if (s.phase === "colleague") {
    coach = {
      eyebrow: "Practise · as a colleague",
      title: "What can a colleague get out of it?",
      task: `Now use it as ${fill(p.colleague.who.split(",")[0])}, one of the people you shared it with.`,
      children: <div className="ftr-note" data-tone={shareFilesVerdict(p, s).tone}><b>{fill(shareFilesVerdict(p, s).title)}</b> {fill(shareFilesVerdict(p, s).body)}</div>,
      verdict: v(colleagueVerdict(p, s)),
      back: onBack,
      next: { label: "See how you did", onClick: () => dispatch({ t: "finish" }) },
    };
  } else {
    const checks = checksOf(p, s);
    const ok = checks.filter((c) => c.tone === "ok").length;
    coach = {
      eyebrow: "Practise · how you did",
      title: `${ok} of ${checks.length} checks right`,
      task: "Each check, and why.",
      children: (
        <ol className="ftr-checks">
          {checks.map((c) => (
            <li key={c.id} data-tone={c.tone}>
              <span className="ftr-checks-mark" aria-hidden />
              <div>
                <b>{c.label}</b>
                <span className="ftr-sr">{c.tone === "ok" ? ": right." : c.tone === "warn" ? ": partly." : ": missed."}</span>
                <p>
                  <strong>{fill(c.title)}</strong> {fill(c.body)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      ),
      back: onBack,
      next: { label: last ? "Continue to Prove" : "Continue", onClick: () => onComplete({}) },
    };
  }

  const coachKey = JSON.stringify({ s, tool, last });
  const coachRef = useRef(coach);
  useEffect(() => {
    coachRef.current = coach;
  });
  useEffect(() => {
    setCoach(coachRef.current);
  }, [coachKey, setCoach]);

  /* ---------- the screen ---------- */
  const files = s.knowledge ? inHelper(s) : p.files.map((f) => f.id);
  const shared = s.sharePick !== null;
  const status = shared ? "Shared" : "Draft · only you can use it";
  const ruleText = s.rulePick === null ? null : fill(p.rule[s.rulePick].text);
  const fixText = s.fixPick !== null && p.invented.fix[s.fixPick].right ? fill(p.invented.fix[s.fixPick].text) : null;
  const colleagueView = s.phase === "colleague" || s.phase === "done";

  return (
    <div className="fhb" data-phase={s.phase}>
      <BrowserFrame tabs={[{ id: "tool", title: meta.tabTitle, icon: meta.logo, url: meta.url }]} active="tool" initials={learnerName.slice(0, 1).toUpperCase()}>
        <div className="ftr-app fhb-app">
          <header className="ftr-top">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={meta.logo} alt="" className="ftr-logo" />
            <div className="ftr-top-t">
              <b>{fill(p.title)}</b>
              <small>
                {meta.name} · practice helper · <span data-shared={shared ? "1" : "0"}>{status}</span>
              </small>
            </div>
          </header>
          <div className="fhb-cols">
            <section className="fhb-build" aria-label="The helper's set-up">
              <div className="fhb-sec">
                <h3>Instructions</h3>
                <p className="fhb-ins">{fill(p.instructions)}</p>
                {ruleText ? <p className="fhb-ins">{ruleText}</p> : <p className="fhb-ins fhb-empty">When the files do not say: not set yet.</p>}
                {fixText && s.phase !== "fix" && <p className="fhb-ins fhb-new">{fixText}</p>}
              </div>
              <div className="fhb-sec">
                <h3>{s.knowledge ? `Files it answers from (${files.length})` : "Your files"}</h3>
                <ul className="fhb-files">
                  {files.map((id) => {
                    const f = fileOf(p, id)!;
                    const ticked = s.ticked.includes(id);
                    const isOpen = open === id;
                    const back = s.addedBack.includes(id);
                    return (
                      <li key={id} data-open={isOpen ? "1" : "0"} data-kind={s.firstPick ? f.kind : undefined}>
                        <div className="fhb-file">
                          {!s.knowledge && (
                            <input type="checkbox" id={`fhb-t-${id}`} checked={ticked} onChange={() => dispatch({ t: "tick", id })} aria-label={`Add ${f.name}`} />
                          )}
                          <span className="fhb-ic" data-ext={f.name.split(".").pop()} aria-hidden />
                          <label htmlFor={s.knowledge ? undefined : `fhb-t-${id}`} className="fhb-fn">
                            <b>{f.name}</b>
                            <small>
                              {f.meta}
                              {back && " · put back"}
                            </small>
                          </label>
                          <button type="button" className="ftr-cbtn fhb-open" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : id)}>
                            {isOpen ? "Close" : "Open"}
                          </button>
                          {s.phase === "share" && !shared && (
                            <button type="button" className="ftr-cbtn" onClick={() => dispatch({ t: "remove", id })}>
                              Remove
                            </button>
                          )}
                        </div>
                        {isOpen && (
                          <ol className="fhb-lines" aria-label={`In ${f.name}`}>
                            {f.lines.map((l, i) => (
                              <li key={i}>{fill(l)}</li>
                            ))}
                          </ol>
                        )}
                      </li>
                    );
                  })}
                </ul>
                {s.removed.length > 0 && (
                  <p className="fhb-removed">
                    Removed: {s.removed.map((id) => fileOf(p, id)?.name).join(", ")}
                  </p>
                )}
              </div>
              {shared && (
                <div className="fhb-sec">
                  <h3>Who can use it</h3>
                  <p className="fhb-ins">{fill(p.share[s.sharePick!].text)}</p>
                </div>
              )}
            </section>

            <section ref={testRef} className="fhb-test" aria-label={colleagueView ? "The helper, as a colleague sees it" : "Test the helper"}>
              <h3>{colleagueView ? `As ${fill(p.colleague.who)}` : "Test"}</h3>
              {colleagueView ? (
                <ol className="fhb-chat" aria-live="polite">
                  <li className="fhb-q">{fill(p.colleague.ask)}</li>
                  <li className="fhb-a">{fill(inHelper(s).includes(p.colleague.file) ? p.colleague.leak : p.colleague.safe)}</li>
                </ol>
              ) : s.phase === "pick" || s.phase === "rule" ? (
                <p className="fhb-empty">{s.phase === "pick" ? "Add files, then you can try it out here." : "Set its rule, then try it out here."}</p>
              ) : (
                <>
                  <ol className="fhb-chat" aria-live="polite">
                    {s.asked.map((id) => {
                      const q = p.questions.find((x) => x.id === id)!;
                      const a = answerOf(p, s, id)!;
                      const m = s.marks[id];
                      const src = a.cites ? fileOf(p, a.cites)?.name : null;
                      return (
                        <li key={id} className="fhb-pair">
                          <p className="fhb-q">{fill(q.ask)}</p>
                          <div className="fhb-a">
                            <p>{fill(a.text)}</p>
                            {src && <span className="fhb-cite">{src}</span>}
                          </div>
                          {s.phase === "test" && (
                            <div className="fhb-marks" role="group" aria-label={`Mark the answer to: ${fill(q.ask)}`}>
                              {MARKS.map((k) => (
                                <button key={k} type="button" className="ftr-cbtn" disabled={!!m} data-state={m ? (k === a.mark ? "right" : k === m ? "wrong" : "") : ""} onClick={() => dispatch({ t: "mark", id, mark: k })}>
                                  {MARK_LABEL[k]}
                                </button>
                              ))}
                            </div>
                          )}
                          {m && s.phase !== "test" && <p className="fhb-you">You marked it: {MARK_LABEL[m].toLowerCase()}</p>}
                        </li>
                      );
                    })}
                    {fixText && s.phase !== "test" && (
                      <li className="fhb-pair">
                        <p className="fhb-q">{fill(p.questions.find((x) => x.id === p.invented.id)?.ask ?? "")}</p>
                        <div className="fhb-a">
                          <p>{fill(p.invented.after)}</p>
                        </div>
                      </li>
                    )}
                  </ol>
                  {s.phase === "test" && (
                    <div className="fhb-asks" role="group" aria-label="Questions to try">
                      {p.questions
                        .filter((q) => !s.asked.includes(q.id))
                        .map((q) => (
                          <button key={q.id} type="button" className="fhb-ask" disabled={!!unmarked} onClick={() => dispatch({ t: "ask", id: q.id })}>
                            {fill(q.ask)}
                          </button>
                        ))}
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
          <p className="fhb-note">{BUILDER_NOTE}</p>
        </div>
      </BrowserFrame>
    </div>
  );
}
