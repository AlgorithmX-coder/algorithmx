import type { CSSProperties, ReactNode } from "react";

/* Small presentational pieces shared by every admin screen. No hooks and
 * no data of their own, so server pages and client tables both use them.
 * Everything they show is passed in: nothing here reads the database. */

export type Tone = "ok" | "warn" | "danger";
export type SectionKey = "schools" | "organisations" | "firms" | "individuals";

export interface Kpi {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  /** 0..1, drawn as a thin bar under the value. */
  meter?: number;
  tone?: Tone;
}

/** A thin bar for "used of allowed". Over 1 turns red, exactly 1 amber. */
export function Meter({ used, of, label }: { used: number; of: number; label?: string }) {
  const ratio = of > 0 ? used / of : 0;
  return (
    <span
      className="ad-meter"
      role="img"
      aria-label={label ?? `${used} of ${of}`}
      data-full={of > 0 && used === of ? "true" : undefined}
      data-over={of > 0 && used > of ? "true" : undefined}
      style={{ "--v": Math.min(1, Math.max(0, ratio)) } as CSSProperties}
    >
      <i />
    </span>
  );
}

/** "12 / 30" with its bar underneath. */
export function NumMeter({ used, of, label }: { used: number; of: number; label?: string }) {
  return (
    <span className="ad-num-meter">
      <b>
        {used} <small>/ {of}</small>
      </b>
      <Meter used={used} of={of} label={label} />
    </span>
  );
}

/** Bucket a last-seen time: this week, this month, longer, or never. */
export function freshness(iso: string | Date | null, now = Date.now()): "week" | "month" | "old" | "never" {
  if (!iso) return "never";
  const days = (now - new Date(iso).getTime()) / 86400000;
  if (days <= 7) return "week";
  if (days <= 30) return "month";
  return "old";
}

const FRESH_WORDS = { week: "In the last 7 days", month: "In the last 30 days", old: "Over 30 days ago", never: "Not yet" } as const;

/** A date with a dot that says how recent it is. The words are in the
 *  title, so the colour is never the only signal. */
export function Fresh({ at, children }: { at: string | Date | null; children: ReactNode }) {
  const f = freshness(at);
  return (
    <span className="ad-fresh" data-fresh={f} title={FRESH_WORDS[f]}>
      {children}
    </span>
  );
}

/** The readout strip under a page title. */
export function Kpis({ items }: { items: Kpi[] }) {
  return (
    <dl className="ad-kpis">
      {items.map((k) => (
        <div key={k.label} className="ad-kpi" data-tone={k.tone}>
          <dt>{k.label}</dt>
          <dd className={`ad-kpi-value${typeof k.value === "number" || /^\d+$/.test(String(k.value)) ? "" : " is-text"}`}>{k.value}</dd>
          {k.sub !== undefined && <dd className="ad-kpi-sub">{k.sub}</dd>}
          {k.meter !== undefined && (
            <dd>
              <span className="ad-meter" aria-hidden="true" style={{ "--v": Math.min(1, Math.max(0, k.meter)) } as CSSProperties}>
                <i />
              </span>
            </dd>
          )}
        </div>
      ))}
    </dl>
  );
}

/** The first letter of a name, for the little square beside it. */
export function initialOf(s: string | null | undefined): string {
  return (s ?? "").trim().charAt(0).toUpperCase() || "?";
}
