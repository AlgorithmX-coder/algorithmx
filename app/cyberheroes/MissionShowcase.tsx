"use client";

/**
 * MISSION SHOWCASE - the week cards, on the sales page.
 *
 * Owner, 28 October 2026: "These cards ... now want to put them on the main
 * landing page of Cyber Heroes. So pick a few and then like fuzz out the
 * rest. Say purchase now or sign up now, to unlock, but pick out the good
 * ones, ones that are different ... pick a few different ones that hit
 * different kind of target markets."
 *
 * THEN, seeing them live: "I want you to make these the same size as they are
 * on the dashboard when you log on. Also, I want you to get rid of number 7,
 * and I want you to add on number 10, 11, 19, 04."
 *
 * SO THE GEOMETRY IS NOT LOCAL ANY MORE. Every number below that decides how
 * big a card is - 352 min height, 20 padding, a 24px radius, 46/10/17/12 type,
 * a 1200px container with a 3-up grid and a 16px gap - is copied from the
 * dashboard tile in app/dashboard/DashboardView.tsx, including both of its
 * scrim gradients. A parent who sees this page and then logs in should not be
 * able to tell the two apart. If the dashboard tile changes, change this with
 * it; they are the same object seen before and after paying.
 *
 * WHY THESE EIGHT. Each answers a different worry a parent arrives with, so
 * whichever one brought them here, a card speaks to it:
 *
 *   1  Passwords ............ the parent who wants the basics done properly
 *   3  Stranger Danger ...... the parent frightened of who is talking to them
 *   4  Scams and Tricks ..... the parent who got caught by one themselves
 *   6  Gaming Safety ........ the Roblox / Minecraft / Fortnite household
 *  10  YouTube .............. the parent losing an evening to the rabbit hole
 *  11  Emergency Protocol ... the parent whose real fear is "what if it happens"
 *  13  Screen Time .......... the parent arguing about the tablet every night
 *  19  Protecting Family .... the parent who wants something back from it
 *
 * They are also eight visually different pictures, which is the other half of
 * the job: the row has to look like a course with range, not eight variations
 * of one scene.
 *
 * The row is flex, not grid, on purpose. Eight cards into three columns leaves
 * an orphan row of two, and a grid would shove them left against a hole. Flex
 * with justify-content:center lets that last row sit centred while every card
 * keeps the dashboard's exact width.
 */

import Image from "next/image";
import { WEEK_THEMES } from "@/app/lesson/weekContent/weekThemes";
import { weekArtSrc, weekArtPosition } from "@/app/lesson/weekContent/weekArt";

interface Wk {
  w: number;
  title: string;
  sub: string;
}

/** The eight shown in full, in week order. */
const FEATURED = [1, 3, 4, 6, 10, 11, 13, 19];
/** The rest, blurred behind the unlock panel. Enough to read as "there is much
 *  more here", and every title is still named in the panel's own copy. */
const TEASED = Array.from({ length: 20 }, (_, i) => i + 1).filter((n) => !FEATURED.includes(n));

/* ── the dashboard tile's geometry, in one place ──────────────────────────
   Pulled out as constants so a future change here is obviously a change to
   something shared, not a local tweak. */
const TILE = {
  minHeight: 352,
  padding: 20,
  radius: 24,
  numberSize: 46,
  eyebrowSize: 10,
  titleSize: 17,
  subSize: 12,
  /** The width a tile has on the dashboard: 1200px container, 3 up, 16px gaps. */
  maxWidth: 368,
  basis: 320,
};

const accent = (w: number) => WEEK_THEMES[w]?.accent ?? "#36d6ff";

function Card({ wk, locked = false, small = false }: { wk: Wk; locked?: boolean; small?: boolean }) {
  const a = accent(wk.w);
  return (
    <div
      aria-hidden={locked || undefined}
      style={{
        position: "relative",
        overflow: "hidden",
        borderRadius: small ? 18 : TILE.radius,
        minHeight: small ? 168 : TILE.minHeight,
        padding: small ? 11 : TILE.padding,
        display: "flex",
        flexDirection: "column",
        background: "#0a0e1e",
        border: `1px solid ${a}${locked ? "22" : "3a"}`,
        boxShadow: locked ? "none" : `0 18px 40px -26px ${a}`,
        /* The blur goes on the whole card, art and words together, so a
         * locked week reads as "something is there" without giving it away. */
        filter: locked ? (small ? "blur(3.2px) saturate(0.92)" : "blur(7px) saturate(0.75)") : "none",
        opacity: locked ? (small ? 0.95 : 0.55) : 1,
        pointerEvents: locked ? "none" : undefined,
        userSelect: locked ? "none" : undefined,
        /* Sized like the dashboard tile, and allowed to grow into an orphan
         * row rather than leaving a hole on the right. */
        flex: small ? undefined : `1 1 ${TILE.basis}px`,
        maxWidth: small ? undefined : TILE.maxWidth,
      }}
    >
      <Image
        src={weekArtSrc(wk.w)}
        alt={locked ? "" : `${wk.title} mission artwork`}
        fill
        sizes={small ? "(max-width: 640px) 30vw, 180px" : "(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 368px"}
        style={{ objectFit: "cover", objectPosition: weekArtPosition(wk.w), zIndex: 0 }}
      />
      {/* Both scrims are the dashboard tile's, to the digit. They are what
          let words sit on a picture and still read. */}
      <span
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 1,
          background:
            "linear-gradient(180deg, rgba(8,12,28,0.38) 0%, rgba(8,12,28,0.00) 24%, rgba(8,12,28,0.00) 56%, rgba(8,12,28,0.34) 72%, rgba(8,12,28,0.74) 86%, rgba(8,12,28,0.92) 100%)",
        }}
      />
      <span
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 1,
          background: `linear-gradient(90deg, rgba(8,12,28,0.45) 0%, rgba(8,12,28,0.05) 52%, transparent 78%), linear-gradient(180deg, transparent 55%, ${a}1a 100%)`,
        }}
      />

      <span
        className="display-font"
        style={{
          position: "relative",
          zIndex: 2,
          fontSize: small ? 22 : TILE.numberSize,
          fontWeight: 800,
          lineHeight: 1,
          color: a,
        }}
      >
        {String(wk.w).padStart(2, "0")}
      </span>

      <div style={{ position: "relative", zIndex: 2, marginTop: "auto" }}>
        <div
          style={{
            fontFamily: "var(--font-jetbrains-mono), monospace",
            fontSize: small ? 8 : TILE.eyebrowSize,
            fontWeight: 800,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            color: a,
            marginBottom: 4,
          }}
        >
          Week {wk.w}
        </div>
        <h3
          className="display-font"
          style={{
            color: "#fff",
            fontSize: small ? 11.5 : TILE.titleSize,
            fontWeight: 700,
            lineHeight: 1.35,
            textShadow: "0 2px 10px rgba(5,8,20,0.95), 0 1px 3px rgba(5,8,20,0.9)",
          }}
        >
          {wk.title}
        </h3>
        <p
          style={{
            color: "#c5cdf0",
            fontSize: TILE.subSize,
            lineHeight: 1.55,
            marginTop: 4,
            textShadow: "0 2px 9px rgba(5,8,20,0.95), 0 1px 3px rgba(5,8,20,0.9)",
            display: small ? "none" : undefined,
          }}
        >
          {wk.sub}
        </p>
      </div>
    </div>
  );
}

export default function MissionShowcase({
  weeks,
  accentText,
  btnGrad,
  btnGlow,
}: {
  weeks: Wk[];
  accentText: React.CSSProperties;
  btnGrad: string;
  btnGlow: string;
}) {
  const byWeek = new Map(weeks.map((w) => [w.w, w]));
  const featured = FEATURED.map((n) => byWeek.get(n)).filter(Boolean) as Wk[];
  const teased = TEASED.map((n) => byWeek.get(n)).filter(Boolean) as Wk[];
  const locked = weeks.length - featured.length;

  return (
    /* 1200px and these gutters are the dashboard's container, so a card here
       is the same width as a tile there, not merely the same proportions. */
    <section id="curriculum" className="max-w-[1200px] mx-auto px-4 sm:px-6 md:px-8 py-16 sm:py-24">
      <div className="text-center mb-10" data-scroll>
        <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">
          A Look <span style={accentText}>Inside</span>
        </h2>
        <p className="ch-sub text-base sm:text-lg max-w-2xl mx-auto">
          Every week is its own story, with its own artwork and its own villain to outwit. Here
          are eight of the twenty.
        </p>
      </div>

      <div
        className="flex flex-wrap justify-center"
        style={{ gap: 16 }}
        data-scroll
      >
        {featured.map((wk) => (
          <Card key={wk.w} wk={wk} />
        ))}
      </div>

      {/* ── the locked strip ───────────────────────────────────────────── */}
      <div id="unlock" style={{ position: "relative", marginTop: 16, scrollMarginTop: 110 }} data-scroll>
        <div className="grid gap-2.5 grid-cols-3 sm:grid-cols-6" style={{ pointerEvents: "none" }}>
          {teased.map((wk) => (
            <Card key={wk.w} wk={wk} locked small />
          ))}
        </div>

        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 14,
            textAlign: "center",
            padding: 20,
            /* Dark enough to read the words over, light enough that the
             * blurred cards still show through. If you cannot tell there is
             * something behind this panel, the tease has done nothing. */
            background:
              "radial-gradient(62% 80% at 50% 50%, rgba(10,14,30,0.80) 0%, rgba(10,14,30,0.62) 55%, rgba(10,14,30,0.28) 100%)",
            borderRadius: 22,
          }}
        >
          <span
            aria-hidden
            style={{
              width: 48,
              height: 48,
              borderRadius: "50%",
              display: "grid",
              placeItems: "center",
              background: "rgba(255,209,88,0.12)",
              border: "1px solid rgba(255,209,88,0.45)",
            }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffd158" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </svg>
          </span>

          <p className="display-font" style={{ color: "#fff", fontSize: 20, fontWeight: 800, lineHeight: 1.3 }}>
            {locked} more weeks locked
          </p>
          {/* Names what is actually still behind the blur. Weeks 4, 10, 11 and
              19 moved into the featured row, so they are no longer promised
              here. */}
          <p className="ch-sub" style={{ fontSize: 14, maxWidth: 460 }}>
            Cyberbullying, in-game spending, fake apps, photo sharing, smart speakers, AI chatbots,
            social media and the final mission. Enrol once and your child keeps all twenty.
          </p>

          {/* Carried over from the pricing section an earlier pass deleted.
              Those lines were the only place the page said what you actually
              get, and "no subscriptions, no renewals" is the strongest
              objection-handler on a page aimed at parents. */}
          <ul style={{ display: "flex", flexWrap: "wrap", gap: "6px 18px", justifyContent: "center", listStyle: "none", padding: 0, margin: "0 0 4px" }}>
            {["All 20 weeks, missions and boss battles", "4 milestone certificates", "Parent progress dashboard", "One-time payment, no subscriptions"].map((t) => (
              <li key={t} style={{ display: "inline-flex", alignItems: "center", gap: 7, color: "#c5cdf0", fontSize: 12.5 }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#7eff97" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 13l4.5 4.5L19 7" /></svg>
                {t}
              </li>
            ))}
          </ul>

          <a
            href="/cyberheroes/signup"
            className="inline-flex items-center gap-2 font-black px-7 py-3.5 rounded-full text-[15px] transition-all"
            style={{ background: btnGrad, boxShadow: btnGlow, color: "#fff", textDecoration: "none", textShadow: "0 1px 6px rgba(80,20,0,0.45)" }}
          >
            Enrol Now to Unlock for £99
            <span aria-hidden>→</span>
          </a>
        </div>
      </div>
    </section>
  );
}
