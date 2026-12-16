"use client";

/* AI Fluent library, the `fileDesk` practice (module 103): the files for
 * one job on the learner's desk. One at a time, each goes on a pile in the
 * coach ("send it", "fix it first", "leave it out"), marked at once with
 * its reason; a file scanned on its side is drawn turned until it is on a
 * pile. Then the learner chooses the first line of the request. Scores
 * nothing; onComplete({}) is the last Next. The desk is a plain file
 * window, not a copy of any one vendor's screen. */

import "./files.css";
import { useEffect, useMemo, useState } from "react";
import type { FileDeskFile, FileDeskPractise } from "@/app/ai-cleared/engine/types";
import type { PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { askVerdict, deskDot, deskNextLabel, deskScore, deskSet, deskVerdict, LEAVE, pileLabel, type DeskPicks } from "./deskLogic";

const KIND_LABEL: Record<FileDeskFile["kind"], string> = { pdf: "PDF", scan: "Scan", doc: "Word", sheet: "Excel", photo: "Photo" };

export default function FileDeskPractice({ practise: p, fill, setCoach, onComplete, onBack }: PracticeProps<FileDeskPractise>) {
  const files = p.files;
  const n = files.length;
  const [i, setI] = useState(0);
  const [picks, setPicks] = useState<DeskPicks>({});
  const [chose, setChose] = useState<number | undefined>(undefined);
  const asking = i >= n;
  const f = files[Math.min(i, n - 1)];
  const picked = asking ? undefined : picks[f.id];
  const score = useMemo(() => deskScore(p, picks), [p, picks]);
  const set = useMemo(() => deskSet(p, picks), [p, picks]);

  /* a new file starts the coach at the top */
  useEffect(() => {
    document.querySelector(".cv2-coach-scroll")?.scrollTo({ top: 0 });
  }, [i]);

  useEffect(() => {
    if (!asking) {
      const v = picked !== undefined ? deskVerdict(p, f, picked) : null;
      setCoach({
        eyebrow: `Practise · file ${i + 1} of ${n}`,
        title: fill(f.name),
        task: i === 0 ? fill(p.task) : undefined,
        children: (
          <>
            {i === 0 && <p className="fds-scene">{fill(p.scene)}</p>}
            <p className="fds-ask">{picked === undefined ? "Look at the file. Which pile does it go on?" : "On its pile. Nothing has been sent."}</p>
            <div className="cvp-opts fds-opts" data-variant="text" role="group" aria-label="Which pile does it go on?">
              {p.piles.map((b) => {
                const state = picked === undefined ? "" : b.id === f.pile ? "right" : b.id === picked ? "wrong" : "";
                return (
                  <button key={b.id} type="button" className="cvp-opt fds-opt" data-state={state} disabled={picked !== undefined} onClick={() => setPicks((x) => (x[f.id] !== undefined ? x : { ...x, [f.id]: b.id }))}>
                    <b>{fill(b.label)}</b>
                    <small>{fill(b.hint)}</small>
                  </button>
                );
              })}
            </div>
            <ol className="fds-strip" aria-label={`${score.sorted} of ${score.total} on a pile, ${score.right} right`}>
              {files.map((x, k) => {
                const d = deskDot(p, picks, k);
                return (
                  <li key={x.id} data-state={d} data-now={k === i ? "true" : undefined}>
                    <span className="fds-sr">{`File ${k + 1}: ${d === "todo" ? "not on a pile" : d === "ok" ? "right" : "wrong"}`}</span>
                  </li>
                );
              })}
            </ol>
            {i === n - 1 && picked !== undefined && (
              <p className="fds-sum">
                {`${score.right} of ${score.total} on the right pile.`}
                {score.trapsMissed.length > 0 ? ` ${score.trapsMissed.length === 1 ? "One looked" : `${score.trapsMissed.length} looked`} right and was not: ${score.trapsMissed.map((x) => fill(x.name)).join(", ")}.` : " Every lookalike caught."}
              </p>
            )}
          </>
        ),
        verdict: v ? { tone: v.tone, title: fill(v.title), body: <p className="cvp-fb-p">{fill(v.body)}</p> } : null,
        hint: picked === undefined ? "One pick. You see why straight away." : undefined,
        back: i > 0 ? () => setI(i - 1) : onBack,
        next: { label: deskNextLabel(i, n, "Send it"), disabled: picked === undefined, onClick: () => setI(i + 1) },
      });
      return;
    }
    const v = chose !== undefined ? askVerdict(p, chose) : null;
    const right = p.ask.options.findIndex((o) => o.right);
    setCoach({
      eyebrow: "Practise · your first line",
      title: fill(p.ask.stem),
      children: (
        <div className="cvp-opts fds-opts" data-variant="text" role="group" aria-label={fill(p.ask.stem)}>
          {p.ask.options.map((o, k) => (
            <button key={k} type="button" className="cvp-opt" disabled={chose !== undefined} data-state={chose === undefined ? "" : k === right ? "right" : k === chose ? "wrong" : ""} onClick={() => setChose(k)}>
              {fill(o.text)}
            </button>
          ))}
        </div>
      ),
      verdict: v ? { tone: v.tone, title: fill(v.title), body: <p className="cvp-fb-p">{fill(v.body)}</p> } : null,
      back: () => setI(n - 1),
      next: { label: deskNextLabel(i, n, "Send it"), disabled: chose === undefined, onClick: () => onComplete({}) },
    });
  }, [asking, i, n, f, picked, chose, p, files, picks, score, fill, setCoach, onComplete, onBack]);

  const open = asking ? null : f;
  return (
    <div className="fds" data-screen="fileDesk" data-item={i} data-asking={asking ? "1" : "0"}>
      <div className="fds-win">
        <header className="fds-top">
          <span className="fds-folder" aria-hidden />
          <div className="fds-top-t">
            <b>{fill(p.title)}</b>
            <small>Your desk · {n} files</small>
          </div>
        </header>
        <div className="fds-body">
          <ul className="fds-list" aria-label="Files on your desk">
            {files.map((x, k) => {
              const pile = picks[x.id];
              return (
                <li key={x.id} data-now={!asking && k === i ? "true" : undefined} data-pile={pile ?? ""} data-right={pile === undefined ? "" : pile === x.pile ? "1" : "0"}>
                  <span className="fds-ico" data-kind={x.kind}>{KIND_LABEL[x.kind]}</span>
                  <span className="fds-name">
                    <b>{fill(x.name)}</b>
                    <small>{fill(x.meta)}</small>
                  </span>
                  {pile !== undefined && <em className="fds-tag">{fill(pileLabel(p, pile))}</em>}
                </li>
              );
            })}
          </ul>
          <section className="fds-view" aria-label={open ? fill(open.name) : "Ready to send"}>
            {open ? (
              <Preview f={open} upright={picked !== undefined} fill={fill} />
            ) : (
              <div className="fds-ready">
                <h3>Ready to send</h3>
                {set.length ? (
                  <ul>
                    {set.map((x) => (
                      <li key={x.id}>
                        <span className="fds-ico" data-kind={x.kind}>
                          {KIND_LABEL[x.kind]}
                        </span>
                        <span>
                          {fill(x.name)}
                          {picks[x.id] !== LEAVE && x.sideways ? <small> · turned the right way up</small> : null}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>Nothing on the send piles.</p>
                )}
                <p className="fds-ready-n">Your first line goes above the request, before the job itself.</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

/* One file, opened: its pages or lines on a sheet of paper. A file
 * scanned on its side is drawn turned until it is on a pile. */
function Preview({ f, upright, fill }: { f: FileDeskFile; upright: boolean; fill: (x: string) => string }) {
  const turned = !!f.sideways && !upright;
  return (
    <div className="fds-paper-wrap">
      <p className="fds-view-h">
        {fill(f.name)}
        {f.sideways && <small>{turned ? "Scanned on its side" : "Turned the right way up"}</small>}
      </p>
      <div className="fds-paper" data-kind={f.kind} data-turned={turned ? "1" : undefined}>
        {f.grid && (
          <table className="fds-grid">
            <thead>
              <tr>
                {f.grid.columns.map((c) => (
                  <th key={c}>{fill(c)}</th>
                ))}
              </tr>
            </thead>
            <tbody aria-label="Rows hidden">
              {Array.from({ length: f.grid.blankRows }, (_, r) => (
                <tr key={r}>
                  {f.grid!.columns.map((c, k) => (
                    <td key={c}>
                      <i style={{ width: `${42 + ((r * 7 + k * 13) % 5) * 11}%` }} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {f.preview.map((line, k) => (
          <p key={k}>{fill(line)}</p>
        ))}
      </div>
    </div>
  );
}
