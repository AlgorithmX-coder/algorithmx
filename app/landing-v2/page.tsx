import { Fredoka, Chakra_Petch, Fraunces } from "next/font/google";
import HomeHolo from "@/app/components/home-holo/HomeHolo";

/**
 * /landing-v2 - production homepage (re-exported by /).
 *
 * 2026-11-21: the Hologram Deck design replaces the sand laptop cinematic.
 * The owner reviewed ten full-page concepts in the landing lab, picked
 * Hologram Deck (light), iterated locally and asked for it live. Copy,
 * course structure and section order are unchanged from the page it
 * replaces; everything visual is new and lives in app/components/home-holo.
 * The previous composition (HeroCinematicV3, ProofBand, ProblemStats,
 * SubjectShowcase, Testimonials, FAQ, the shared Nav and Footer in sand
 * tone) is kept on disk and in git history.
 *
 * 2026-12-28: the hero laptop is now part of the office photograph (owner
 * asked for it live): it starts shut on the desk, opens, and the threat
 * globe lights on its screen. See home-holo/DeskLaptop.tsx. The earlier
 * floating hologram laptop (HoloMachine) is kept behind `desk={false}`.
 */

/* The hero headline's serif: upright 400 and italic 500. One variable file per
   style covers both weights; the optical size axis gives the finer display
   cut at headline size. Preloaded, because it is the first thing read. */
const fraunces = Fraunces({ variable: "--font-fraunces", style: ["normal", "italic"], axes: ["opsz"], subsets: ["latin"], display: "swap" });

/* The course lockups on the Cybersecurity track cards are set in each
   course's own face (the same marks the /cybersecurity cards use). Loaded
   here so only this page carries them, unpreloaded because they sit well
   below the fold. */
const fredoka = Fredoka({ variable: "--font-fredoka", weight: ["700"], subsets: ["latin"], display: "swap", preload: false });
const chakra = Chakra_Petch({ variable: "--font-chakra", weight: ["700"], subsets: ["latin"], display: "swap", preload: false });

export default function LandingV2() {
  return (
    <div className={`${fredoka.variable} ${chakra.variable} ${fraunces.variable}`} style={{ display: "contents" }}>
      <HomeHolo desk />
    </div>
  );
}
