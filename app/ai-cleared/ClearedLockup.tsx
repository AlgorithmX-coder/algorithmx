import ClearedChip from "@/app/components/course-marks/ClearedChip";
import ByAlgorithmX from "@/app/components/ByAlgorithmX";

/* The AI Cleared lockup inside the course (owner 2026-12-09, "the logo
 * needs updating"): the course's own chip mark, the wordmark in the
 * landing's mono capitals with CLEARED in the course teal, and the real
 * "by AlgorithmX" byline. The same lockup the landing and the sign-in
 * pages wear, set for the light course ground. */
export default function ClearedLockup({ size = 30 }: { size?: number }) {
  return (
    <span className="cx-lock">
      <ClearedChip size={size} />
      <span className="cx-lock-col">
        <span className="cx-lock-name">
          AI <em>Cleared</em>
        </span>
        <span className="cx-lock-by">
          <ByAlgorithmX wordStyle={{ opacity: 0.7 }} />
        </span>
      </span>
      <style>{`
        .cx-lock { display: inline-flex; align-items: center; gap: 10px; white-space: nowrap; }
        .cx-lock-col { display: flex; flex-direction: column; gap: 4px; line-height: 1; }
        .cx-lock-name { font-family: var(--font-geist-mono), "Geist Mono", ui-monospace, Consolas, monospace; font-weight: 700; font-size: 12.5px; letter-spacing: 0.2em; text-transform: uppercase; color: #14161d; }
        .cx-lock-name em { font-style: normal; color: #0a7085; }
        .cx-lock-by { display: inline-flex; align-items: center; font-family: var(--font-geist-mono), "Geist Mono", ui-monospace, Consolas, monospace; font-weight: 500; font-size: 8.5px; letter-spacing: 0.22em; text-transform: uppercase; color: #14161d; }
      `}</style>
    </span>
  );
}
