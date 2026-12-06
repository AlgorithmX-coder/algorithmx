import Link from "next/link";
import { D } from "./tokens";
import { DESK_READY_BLUE, DeskLockup } from "./DeskLogo";

/* The course's top bar: the same Desk Ready lockup as the landing, a trail
 * of where you are, and one link back. Dark glass, sticky. Sizes are inline
 * (not styled-jsx) so nothing jumps on first paint. */
/* `ink` is the colour of the words: the light text of the dark course by
 * default, the page ink on a light page. The tile keeps its own blue either
 * way; "Ready" takes the blue that reads on that ground (`tone`, which
 * follows `ink` unless given). */
export function DeskWordmark({ ink = D.ink, tone }: { ink?: string; tone?: "dark" | "light" } = {}) {
  const ground = tone ?? (ink === D.ink ? "dark" : "light");
  return <DeskLockup ink={ink} ready={DESK_READY_BLUE[ground]} />;
}

export default function DeskHeader({ link, trail }: { link: { href: string; label: string }; trail?: string }) {
  return (
    <header style={{ position: "sticky", top: 0, zIndex: 20, background: "rgba(7,11,23,0.78)", backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)", borderBottom: `1px solid ${D.edge}` }}>
      <div style={{ maxWidth: 1180, margin: "0 auto", padding: "12px 16px", minHeight: 64, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14 }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 18, minWidth: 0 }}>
          <Link href="/desk-ready/course" style={{ textDecoration: "none" }} aria-label="Desk Ready: your desk">
            <DeskWordmark />
          </Link>
          {trail && (
            <span className="dr-trail" style={{ fontFamily: D.mono, fontSize: 11.5, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: D.faint, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", paddingLeft: 18, borderLeft: `1px solid ${D.edge}` }}>
              {trail}
            </span>
          )}
        </span>
        <Link
          href={link.href}
          style={{ flexShrink: 0, display: "inline-flex", alignItems: "center", minHeight: 42, padding: "0 18px", borderRadius: 999, border: `1px solid ${D.edgeStrong}`, background: D.glass, color: D.ink, fontFamily: D.display, fontSize: 15, fontWeight: 600, textDecoration: "none" }}
        >
          {link.label}
        </Link>
      </div>
      <style>{"@media (max-width: 720px) { .dr-trail { display: none !important; } }"}</style>
    </header>
  );
}
