"use client";

import { Fragment, useEffect, useRef } from "react";
import HeroVideo from "../HeroVideo";
import HeroPortal from "./HeroPortal";
import { AXC } from "./content";
import { holoAccent, tilt } from "./fx";

/* The Hologram Office hero (owner 2026-12-05: "the background more full").
 *
 * The film fills the whole hero behind everything, as the homepage's office
 * photograph does (owner pick 2026-12-06, "blue hour over the City"): a tall
 * glass atrium at dusk over the City of London, teal light lines in the
 * ceiling, a few people at the far desks, its pale wall under the words on
 * the left. The film is the
 * REAL HeroVideo (poster, muted, loop, Pause video remembered, still under
 * reduced motion); a wash in the page colour keeps the words readable and
 * the bottom fades into the page.
 *
 * Left: eyebrow, the headline whose accent ("We have your firm covered.")
 * is drawn from coloured points that settle into the gradient type (the DOM
 * text stays underneath for assistive tech and search), the lede with its
 * bold spans, the two CTAs and the trust lines.
 *
 * Right: the portal. The course's real v2 workstation (HeroPortal), on a
 * glass pane that tilts a little to the pointer, with the tool chips under
 * it. */

const Arrow = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;

/* Wrap the lede's named phrases in <b>, verbatim text otherwise. */
function Lede({ text, bold }: { text: string; bold: ReadonlyArray<string> }) {
  const re = new RegExp(`(${bold.map((b) => b.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`);
  const parts = text.split(re);
  return <p className="lede">{parts.map((p, i) => (bold.includes(p) ? <b key={i}>{p}</b> : <Fragment key={i}>{p}</Fragment>))}</p>;
}

export default function OfficeHero({ checkoutLive }: { checkoutLive: boolean }) {
  const H = AXC.hero;
  const heroRef = useRef<HTMLElement>(null);
  const hwrapRef = useRef<HTMLDivElement>(null);
  const h1Ref = useRef<HTMLHeadingElement>(null);
  const accRef = useRef<HTMLSpanElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const rigRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stops: Array<() => void> = [];
    if (rigRef.current) stops.push(tilt(rigRef.current, 5));
    const cv = cvRef.current, hwrap = hwrapRef.current, h1 = h1Ref.current, acc = accRef.current, hero = heroRef.current;
    if (cv && hwrap && h1 && acc && hero) stops.push(holoAccent({ canvas: cv, hwrap, h1, acc, hero }));
    return () => stops.forEach((s) => s());
  }, []);

  const primary = checkoutLive ? H.ctaPrimary.whenCheckoutLive : H.ctaPrimary;

  return (
    <section className="hero" id="top" ref={heroRef}>
      <div className="hbg">
        <HeroVideo src="/corporate/blue-hour.mp4" poster="/corporate/blue-hour.jpg" />
      </div>
      <div className="wrap hgrid">
        <div className="copy">
          <div className="eyebrow">{H.eyebrow}</div>
          <div className="hwrap" ref={hwrapRef}>
            <h1 className="h1" ref={h1Ref}>
              <span className="ld">{H.headlineParts.plain}</span>
              <span className="acc" ref={accRef}>{H.headlineParts.gradient}</span>
            </h1>
            <canvas className="hcanvas" ref={cvRef} aria-hidden="true" />
          </div>
          <noscript><style>{`.kv1 .h1 .acc{opacity:1}`}</style></noscript>
          <Lede text={H.lede} bold={H.ledeBold} />
          <div className="ctas">
            <a className="btn primary" href={primary.href}>{primary.label}<Arrow /></a>
            <a className="btn ghost" href={H.ctaGhost.href}>{H.ctaGhost.label}</a>
          </div>
          <ul className="trust">{H.trust.map((t) => <li key={t}><i />{t}</li>)}</ul>
        </div>

        <div className="stage">
          <div className="rig" ref={rigRef}>
            <HeroPortal />
          </div>
        </div>
      </div>
    </section>
  );
}
