"use client";

import { useEffect } from "react";
import { animate, useMotionValue } from "framer-motion";
import BrandCube from "@/app/components/BrandCube";
import HoloMachine from "./HoloMachine";
import DeskLaptop from "./DeskLaptop";
import { AX } from "./content";
import { ICONS, reduced } from "./fx";

/* The homepage hero.
 *
 * Left: an editorial serif headline with the real brand cube at the end of
 * its last line, a short teal rule, the lead line, one paragraph and a quiet
 * text link to the courses. It is plain HTML, readable from the very first
 * paint: no script, canvas or measuring runs before the words show. (It
 * replaces the headline that assembled itself out of dots on a canvas, which
 * kept the words back for almost three seconds.)
 *
 * Right: the laptop. With `desk` it is part of the office photograph
 * (DeskLaptop); without it, the earlier floating hologram laptop. */

const ACCENT = AX.hero.headlineAccent;
const CUT = ACCENT.lastIndexOf(" ") + 1;

/* the floating laptop opens once, 0 shut to 1 open and lit */
function FloatingLaptop() {
  const drive = useMotionValue(0);
  useEffect(() => {
    if (reduced()) { drive.set(1); return; }
    const ctl = animate(drive, 1, { duration: 1.8, ease: "easeInOut" });
    return () => ctl.stop();
  }, [drive]);
  return <HoloMachine drive={drive} />;
}

export default function HoloHero({ desk = false }: { desk?: boolean }) {
  return (
    <section className={desk ? "hero wrap desk" : "hero wrap"} id="hero">
      {desk && <DeskLaptop />}
      <div className="copy">
        <h1 className="h">
          {AX.hero.headlineLead}
          <em>
            {ACCENT.slice(0, CUT)}
            {/* the cube never wraps onto a line of its own: it holds on to the last word */}
            <span className="lastWord">{ACCENT.slice(CUT)}<span className="cubeSlot" aria-hidden="true"><BrandCube /></span></span>
          </em>
        </h1>
        <div className="heroRule" aria-hidden="true" />
        <div className="sub"><p className="subLead">{AX.hero.subLead}{AX.hero.subPunch}</p><p>{AX.hero.sub}</p></div>
        <a className="cta" href="#subjects"><span>{AX.hero.cta}</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS.arrow} /></svg></a>
      </div>
      <div className="stage holo" aria-label="AlgorithmX laptop">
        {!desk && <FloatingLaptop />}
      </div>
    </section>
  );
}
