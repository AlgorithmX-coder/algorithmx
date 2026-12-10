import { Suspense } from "react";
import { Fredoka, Chakra_Petch, JetBrains_Mono, Nunito } from "next/font/google";
import OpenAtTop from "./OpenAtTop";

/**
 * Route-scoped brand fonts for /schools: the phase cards carry each
 * course's branded lockup (Cyber Heroes in Fredoka, Cyber Ops in Chakra
 * Petch; Explorers uses the app-wide Geist Mono). Same pattern as the
 * /cybersecurity layout. Page metadata stays in page.tsx.
 */
const fredoka = Fredoka({
  variable: "--font-fredoka",
  weight: ["700"],
  subsets: ["latin"],
  display: "swap",
});
/* The teacher-facing pages (classes, overview) run on Nunito for everything the
   adult reads and Fredoka for anything a class reads off a board. Declared
   here rather than in each of them, so the two can never drift apart. */
const nunito = Nunito({
  variable: "--font-nunito",
  weight: ["600", "700", "800"],
  subsets: ["latin"],
  display: "swap",
});
const chakra = Chakra_Petch({
  variable: "--font-chakra",
  weight: ["700"],
  subsets: ["latin"],
  display: "swap",
});

/* The lockup's face, and every label's, on the dead ends and the portal as on
   the landing page. Same variable name, so the landing is unaffected. */
const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  display: "swap",
});

export default function SchoolsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${fredoka.variable} ${chakra.variable} ${nunito.variable} ${jetbrains.variable}`} style={{ display: "contents" }}>
      {/* Reads the address, so it sits in its own boundary and never holds
          up a page that could otherwise be served whole. */}
      <Suspense fallback={null}>
        <OpenAtTop />
      </Suspense>
      {children}
    </div>
  );
}
