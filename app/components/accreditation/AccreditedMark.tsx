import { COURSE_ACCREDITATION, type AccreditedCourse } from "@/app/lib/courseAccreditation";

/* The accreditation seal and its label for one course: a white chip that
 * reads on any ground, light or dark. Inline styles only, so it looks the
 * same inside every landing page's own scoped stylesheet. */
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
  return (
    <span
      className={className}
      data-accredited={a.scheme}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: Math.round(size * 0.22),
        padding: `${Math.round(size * 0.1)}px ${Math.round(size * 0.34)}px ${Math.round(size * 0.1)}px ${Math.round(size * 0.12)}px`,
        borderRadius: 999,
        background: "#fff",
        boxShadow: "inset 0 0 0 1px rgba(20,22,29,.1), 0 6px 18px -10px rgba(10,20,40,.45)",
        color: "#14161d",
        fontFamily: "var(--font-inter), system-ui, sans-serif",
        fontSize: Math.max(11, Math.round(size * 0.3)),
        fontWeight: 700,
        letterSpacing: ".01em",
        lineHeight: 1.15,
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={a.seal} alt={a.alt} width={size} height={size} decoding="async" style={{ display: "block", width: size, height: size, objectFit: "contain", flex: "none", borderRadius: "50%" }} />
      <span>{a.label}</span>
    </span>
  );
}
