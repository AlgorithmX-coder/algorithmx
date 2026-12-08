import { COURSE_ACCREDITATION, type AccreditedCourse } from "@/app/lib/courseAccreditation";

/* The accreditation seal for one course, with the one promise that matters
 * to a learner: a certificate at the end. A white chip that reads on any
 * ground, light or dark. Inline styles only, so it looks the same inside
 * every landing page's own scoped stylesheet. */
const TINT = { cpd: "#3d4f66", ylea: "#1c7f86" } as const;

export function AccreditedMark({
  course,
  size = 44,
  className,
  style,
}: {
  course: AccreditedCourse;
  /** Seal height in px. */
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}) {
  const a = COURSE_ACCREDITATION[course];
  const main = Math.max(11.5, Math.round(size * 0.31));
  return (
    <span
      className={className}
      data-accredited={a.scheme}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: Math.round(size * 0.24),
        padding: `${Math.round(size * 0.12)}px ${Math.round(size * 0.42)}px ${Math.round(size * 0.12)}px ${Math.round(size * 0.14)}px`,
        borderRadius: 999,
        background: "#fff",
        boxShadow: "inset 0 0 0 1px rgba(20,22,29,.1), 0 6px 18px -10px rgba(10,20,40,.45)",
        color: "#14161d",
        fontFamily: "var(--font-inter), system-ui, sans-serif",
        textAlign: "left",
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={a.seal} alt={a.alt} width={size} height={size} decoding="async" style={{ display: "block", width: size, height: size, objectFit: "contain", flex: "none", borderRadius: "50%" }} />
      <span style={{ display: "flex", flexDirection: "column", gap: 3 }}>
        <span style={{ fontSize: main, fontWeight: 700, letterSpacing: ".01em", lineHeight: 1.1 }}>{a.label}</span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: Math.max(8.5, Math.round(main * 0.72 * 10) / 10), fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", lineHeight: 1.1, color: TINT[a.scheme] }}>
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ display: "inline-block", flex: "none" }}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          Certificate on completion
        </span>
      </span>
    </span>
  );
}
