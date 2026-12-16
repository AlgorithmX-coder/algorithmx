/* One calm line for the signed-in portals: the courses are accredited and a
 * certificate follows completion. Inline styles only, so it reads the same
 * inside the school portal and the firm console. */
const SEAL = { ylea: "/logos/ylea-accredited-course-cpd26-126.webp", cpd: "/logos/cpd-accredited-course-cpd26-803.webp" } as const;
const ALT = { ylea: "YLEA Accredited Course", cpd: "CPD Accredited Course" } as const;

export function AccreditedStrip({
  seals,
  title,
  children,
  style,
}: {
  seals: ReadonlyArray<keyof typeof SEAL>;
  title: string;
  children: React.ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <div
      data-accredited-strip=""
      style={{
        display: "flex",
        alignItems: "center",
        gap: 16,
        flexWrap: "wrap",
        padding: "14px 20px 14px 16px",
        borderRadius: 16,
        background: "#fff",
        boxShadow: "inset 0 0 0 1px rgba(20,22,29,.09), 0 14px 34px -26px rgba(20,30,60,.5)",
        color: "#14161d",
        ...style,
      }}
    >
      <span style={{ display: "inline-flex", alignItems: "center", gap: 8, flex: "none" }}>
        {seals.map((s) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={s} src={SEAL[s]} alt={ALT[s]} width={48} height={48} decoding="async" style={{ display: "block", width: 48, height: 48, objectFit: "contain", borderRadius: "50%" }} />
        ))}
      </span>
      <span style={{ display: "flex", flexDirection: "column", gap: 3, flex: "1 1 240px", minWidth: 0 }}>
        <b style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.25 }}>{title}</b>
        <span style={{ fontSize: 13.5, lineHeight: 1.5, color: "#4a5468" }}>{children}</span>
      </span>
    </div>
  );
}
