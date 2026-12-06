"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import "./deskHeroScreens.css";

/**
 * The Desk Ready hero's centrepiece: the practice computer itself, shown on a
 * laptop. Every picture is a real capture of the course's Windows 11 practice
 * computer (app/desk-ready/v2/win11) with Northfield Supplies' work on it,
 * saved as WebP under public/desk-ready/hero. No simulator code is imported
 * here: the landing only ships these pictures.
 *
 * Two layouts, for the owner to choose between (see /desk-ready/hero-lab):
 *   "all"  one screen with Outlook, Excel and Copilot open together.
 *   "tour" one app at a time, with labelled tabs underneath that move on by
 *          themselves every few seconds (paused on hover or focus, and not at
 *          all for anyone who asks for reduced motion).
 */

export type DeskHeroVariant = "all" | "tour";

const DIR = "/desk-ready/hero";
const W = 1600;
const H = 1000;

type Screen = { id: string; tab: string; file: string; alt: string };

const TOUR: ReadonlyArray<Screen> = [
  {
    id: "email",
    tab: "Email",
    file: "outlook",
    alt: "The practice Outlook: Jordan Miles's Northfield Supplies inbox, with Sarah's email about Oak Street Deli's delivery open in the reading pane.",
  },
  {
    id: "sheets",
    tab: "Spreadsheets",
    file: "excel",
    alt: "The practice Excel: the Invoice log December workbook, listing each supplier, invoice number, due date, amount and whether it is paid, due or on hold.",
  },
  {
    id: "ai",
    tab: "AI",
    file: "copilot",
    alt: "The practice Copilot: a clear request for a short, friendly email to a customer about a delivery change, and the full draft it wrote.",
  },
  {
    id: "meetings",
    tab: "Meetings",
    file: "teams",
    alt: "The practice Teams: a video meeting with four people about a supplier visit, with the live captions underneath and the call controls along the top.",
  },
  {
    id: "files",
    tab: "Files",
    file: "explorer",
    alt: "The practice File Explorer: the Documents folder, with folders for deliveries, invoices, letters, rotas, stock and timesheets, and a few files.",
  },
];

const ALL_ALT =
  "The practice Windows 11 desktop with three apps open at once: Outlook with an email about a short delivery, Excel with the Invoice log, and Copilot in front explaining one of its formulas in plain words, with the taskbar along the bottom.";

const CAPTION = "The practice computer you learn on. It runs in your browser.";

function Img({ file, alt, eager, className }: { file: string; alt: string; eager: boolean; className?: string }) {
  return (
    <img
      className={className}
      src={`${DIR}/${file}.webp`}
      srcSet={`${DIR}/${file}-960.webp 960w, ${DIR}/${file}.webp ${W}w`}
      sizes="(max-width: 980px) 94vw, 660px"
      width={W}
      height={H}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "low"}
      decoding="async"
      draggable={false}
    />
  );
}

/** The laptop: a thin dark bezel round the screen, a slim base under it. */
function Laptop({ children, label }: { children: ReactNode; label?: string }) {
  return (
    <div className="drh-laptop">
      <div className="drh-lid">
        <span className="drh-cam" aria-hidden />
        <div className="drh-screen" aria-label={label}>
          {children}
          <span className="drh-glass" aria-hidden />
        </div>
      </div>
      <div className="drh-base" aria-hidden>
        <span className="drh-notch" />
      </div>
    </div>
  );
}

function AllAtOnce() {
  return (
    <figure className="drh" data-variant="all">
      <Laptop>
        <picture>
          <source media="(max-width: 560px)" srcSet={`${DIR}/everything-phone.webp`} width={1200} height={750} />
          <Img file="everything" alt={ALL_ALT} eager className="drh-shot" />
        </picture>
      </Laptop>
      <figcaption className="drh-cap">{CAPTION}</figcaption>
    </figure>
  );
}

function OneAtATime() {
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const [still, setStill] = useState(true);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);

  /* No auto-advance for anyone who asks for reduced motion. Starts still, so
   * the server render and the first client render agree. */
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setStill(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const pick = (i: number, focus = false) => {
    const n = (i + TOUR.length) % TOUR.length;
    setActive(n);
    if (focus) tabs.current[n]?.focus();
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const k = e.key;
    if (k === "ArrowRight" || k === "ArrowDown") pick(active + 1, true);
    else if (k === "ArrowLeft" || k === "ArrowUp") pick(active - 1, true);
    else if (k === "Home") pick(0, true);
    else if (k === "End") pick(TOUR.length - 1, true);
    else return;
    e.preventDefault();
  };

  const screen = TOUR[active];

  return (
    <figure
      className="drh"
      data-variant="tour"
      data-held={held ? "true" : "false"}
      data-still={still ? "true" : "false"}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHeld(false);
      }}
    >
      <Laptop>
        <div className="drh-stack" role="tabpanel" id="drh-panel" aria-labelledby={`drh-tab-${screen.id}`}>
          {TOUR.map((s, i) => (
            <Img
              key={s.id}
              file={s.file}
              alt={i === active ? s.alt : ""}
              eager={i === 0}
              className={`drh-shot${i === active ? " on" : ""}`}
            />
          ))}
        </div>
      </Laptop>
      <div className="drh-tabs" role="tablist" aria-label="What the practice computer has on it" onKeyDown={onKey}>
        {TOUR.map((s, i) => (
          <button
            key={s.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`drh-tab-${s.id}`}
            aria-selected={i === active}
            aria-controls="drh-panel"
            tabIndex={i === active ? 0 : -1}
            className="drh-tab"
            onClick={() => pick(i)}
          >
            {s.tab}
            {/* the timer: when this bar fills, the next screen comes up */}
            {i === active && !still && <span className="drh-tick" aria-hidden onAnimationEnd={() => pick(active + 1)} />}
          </button>
        ))}
      </div>
      <figcaption className="drh-cap">{CAPTION}</figcaption>
    </figure>
  );
}

export default function DeskHeroScreens({ variant }: { variant: DeskHeroVariant }) {
  return variant === "all" ? <AllAtOnce /> : <OneAtATime />;
}
