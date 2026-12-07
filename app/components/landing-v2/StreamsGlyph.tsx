/* The "Streams" nav glyph: three ascending bars in the core brand's
 * cyan-to-violet range (BrandCube's own palette), on the same dark chip as
 * the Cyber School atom (SchoolBrand.tsx) and the Cyber Secured shield
 * (SecuredShield.tsx), so the three nav links read as one family. A nav
 * sense for the course streams, not a product lockup - it doesn't join
 * the fixed set of course marks that never get redrawn. */
export function StreamsGlyph({ size = 28, idPrefix = "streamsG" }: { size?: number; idPrefix?: string }) {
  const svg = Math.round(size * (28 / 38));
  const id = (n: string) => `${idPrefix}${n}`;
  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * (11 / 38)),
        flex: "0 0 auto",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "radial-gradient(90% 90% at 50% 38%, rgba(0,229,255,0.22), #0a0e1f 72%)",
        border: "1px solid rgba(0,229,255,0.45)",
        boxShadow: "0 6px 18px -6px rgba(0,151,196,0.6), inset 0 0 12px rgba(0,229,255,0.14)",
      }}
    >
      <svg width={svg} height={svg} viewBox="0 0 72 72" style={{ display: "block", filter: "drop-shadow(0 0 3px rgba(0,229,255,0.85)) drop-shadow(0 0 8px rgba(124,92,255,0.45))" }}>
        <defs>
          <linearGradient id={id("A")} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#0097c4" /><stop offset="100%" stopColor="#8bf3ff" /></linearGradient>
          <linearGradient id={id("B")} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#6a4bff" /><stop offset="100%" stopColor="#c3b6ff" /></linearGradient>
          <linearGradient id={id("C")} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#00bcd4" /><stop offset="100%" stopColor="#ffffff" /></linearGradient>
        </defs>
        <rect x="13" y="38" width="11" height="22" rx="3.2" fill={`url(#${id("A")})`} />
        <rect x="30.5" y="25" width="11" height="35" rx="3.2" fill={`url(#${id("B")})`} />
        <rect x="48" y="11" width="11" height="49" rx="3.2" fill={`url(#${id("C")})`} />
      </svg>
    </span>
  );
}
