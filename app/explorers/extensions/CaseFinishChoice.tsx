"use client";

/* The choice at the end of a case that has an extension (owner ruling
 * 2026-12-26): move on to the next case, or solidify everything you've
 * learnt with the extension. Both are one tap; neither is pushed. Shown on
 * the case's rewards screen in place of the single "Next case" button. */

import { caseLabel } from "./index";
import type { ExplorersExtension } from "./types";
import "./extension.css";

export default function CaseFinishChoice({
  ext,
  done,
  nextCase,
  onNextCase,
  onExtension,
  onExit,
}: {
  ext: ExplorersExtension;
  /** The learner has finished this extension before. */
  done: boolean;
  /** The next case, when there is one: "Case 002 · Too Good To Be True". */
  nextCase?: string;
  onNextCase?: () => void;
  onExtension: () => void;
  onExit?: () => void;
}) {
  return (
    <section className="xoff" aria-labelledby="xoff-h">
      <div className="xoff-k">{caseLabel(ext.caseNo)} closed</div>
      <h2 id="xoff-h" className="xoff-h">What next, Agent?</h2>
      <div className="xoff-grid">
        {onNextCase ? (
          <button type="button" className="xoff-card" data-kind="next" onClick={onNextCase}>
            <span className="xoff-tag">Move on</span>
            <span className="xoff-t">{nextCase ?? "The next case"}</span>
            <span className="xoff-d">Carry straight on with the next case on your board.</span>
            <span className="xoff-go">START THE NEXT CASE →</span>
          </button>
        ) : (
          onExit && (
            <button type="button" className="xoff-card" data-kind="next" onClick={onExit}>
              <span className="xoff-tag">Move on</span>
              <span className="xoff-t">Back to your case board</span>
              <span className="xoff-d">See every case you have closed.</span>
              <span className="xoff-go">OPEN THE CASE BOARD →</span>
            </button>
          )
        )}
        <button type="button" className="xoff-card" data-kind="ext" data-done={done ? "" : undefined} onClick={onExtension}>
          <span className="xoff-tag">{done ? "✓ Extension done · play it again" : "+ Extension · optional"}</span>
          <span className="xoff-t">Solidify everything you&rsquo;ve learnt</span>
          <span className="xoff-d">
            {caseLabel(ext.caseNo)} Extension: {ext.title}. {ext.solidify} About {ext.minutes} minutes. Nothing rides on it.
          </span>
          <span className="xoff-go">TRY THE EXTENSION →</span>
        </button>
      </div>
      {onExit && onNextCase && (
        <button type="button" className="xoff-back" onClick={onExit}>
          ← BACK TO MISSIONS
        </button>
      )}
    </section>
  );
}
