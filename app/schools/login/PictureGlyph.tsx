import type { CSSProperties } from "react";
import type { PictureKey } from "@/app/lib/pictures";

/**
 * The twelve picture-password pictures, drawn as glowing line icons.
 *
 * Owner, 2026-12-03: the 3D emoji looked babyish; make them more techy, but
 * simple enough for a child to remember. So the SAME twelve things (a child
 * who chose rocket, pizza, dog last week must still find a rocket, a pizza
 * and a dog), each in one bright colour of its own, drawn in a single
 * stroke weight on a dark glass tile. Colour and shape both tell them apart,
 * so a child who cannot read the label still finds theirs.
 *
 * Inline SVG on a 48 box. The fill under each stroke is the same colour at
 * low strength, which is what gives the neon its body.
 */

export const PICTURE_COLOUR: Record<PictureKey, string> = {
  rocket: "#ff5d8f",
  key: "#ffc83d",
  trophy: "#ffa630",
  gamepad: "#8b9bff",
  camera: "#3ee6d6",
  star: "#c38bff",
  dog: "#ff9f5a",
  mask: "#ff5dd8",
  shield: "#38bdf8",
  pizza: "#ff7a45",
  home: "#4ade80",
  cake: "#f78fc6",
};

const T = 0.16; // fill strength under a stroke

function Shape({ k }: { k: PictureKey }) {
  switch (k) {
    case "rocket":
      return (
        <>
          <path d="M24 5c6.5 5 9.5 12 9.5 20.5V33h-19v-7.5C14.5 17 17.5 10 24 5Z" fillOpacity={T} />
          <circle cx="24" cy="19" r="4" />
          <path d="M14.5 26.5 8.5 33v5.5l6-3M33.5 26.5l6 6.5v5.5l-6-3" />
          <path d="M20 37.5 24 44l4-6.5" />
        </>
      );
    case "key":
      return (
        <>
          <circle cx="15" cy="24" r="8.5" fillOpacity={T} />
          <circle cx="15" cy="24" r="3" />
          <path d="M23.5 24H43M36 24v6.5M41 24v5" />
        </>
      );
    case "trophy":
      return (
        <>
          <path d="M15 7h18v11a9 9 0 0 1-18 0Z" fillOpacity={T} />
          <path d="M15 11H9.5a5.5 5.5 0 0 0 6.5 8.5M33 11h5.5a5.5 5.5 0 0 1-6.5 8.5" />
          <path d="M24 27v7M17 41h14M19 34h10l1.5 7h-13Z" />
        </>
      );
    case "gamepad":
      return (
        <>
          <path d="M13 15h22a9.5 9.5 0 0 1 9.2 11.8l-1.9 7.6a5 5 0 0 1-8.6 2.1L29.5 32h-11l-4.2 4.5a5 5 0 0 1-8.6-2.1l-1.9-7.6A9.5 9.5 0 0 1 13 15Z" fillOpacity={T} />
          <path d="M13 23.5h7.5M16.75 19.75v7.5" />
          <circle cx="31" cy="21.5" r="1.4" fill="currentColor" fillOpacity={1} />
          <circle cx="35" cy="25.5" r="1.4" fill="currentColor" fillOpacity={1} />
        </>
      );
    case "camera":
      return (
        <>
          <path d="M6 16h8.5l3-5h13l3 5H42v22H6Z" fillOpacity={T} />
          <circle cx="24" cy="26.5" r="7" />
          <circle cx="24" cy="26.5" r="2.5" />
          <path d="M36 21h1.5" />
        </>
      );
    case "star":
      return (
        <>
          <path d="M22 5c1.6 9.4 5.3 13.6 14.5 15.2-9.2 1.6-12.9 5.8-14.5 15.2-1.6-9.4-5.3-13.6-14.5-15.2C16.7 18.6 20.4 14.4 22 5Z" fillOpacity={T} />
          <path d="M38 31c.6 3.4 2 5 5 5.5-3 .5-4.4 2.1-5 5.5-.6-3.4-2-5-5-5.5 3-.5 4.4-2.1 5-5.5Z" />
        </>
      );
    case "dog":
      return (
        <>
          <path d="M14 18c0-6.2 4.5-10.5 10-10.5S34 11.8 34 18v8.5c0 7-4.5 12.5-10 12.5s-10-5.5-10-12.5Z" fillOpacity={T} />
          <path d="M14.5 14c-5-1.5-8.5 3.5-6.5 11.5l6.2-3.5M33.5 14c5-1.5 8.5 3.5 6.5 11.5l-6.2-3.5" />
          <circle cx="19.5" cy="22" r="1.5" fill="currentColor" fillOpacity={1} />
          <circle cx="28.5" cy="22" r="1.5" fill="currentColor" fillOpacity={1} />
          <path d="M21.5 28.5h5L24 31.5Z" fill="currentColor" fillOpacity={1} />
          <path d="M20.5 34c2.3 1.6 4.7 1.6 7 0" />
        </>
      );
    case "mask":
      return (
        <>
          <path d="M4.5 17c6.5-3.5 13.5-3.5 19.5 1 6-4.5 13-4.5 19.5-1 0 9.5-4 15.5-10.5 15.5-4 0-6.5-3-9-6-2.5 3-5 6-9 6-6.5 0-10.5-6-10.5-15.5Z" fillOpacity={T} />
          <path d="M10.5 22.5c2.2-2.4 6.3-2.4 8.5.8-2.2 2.4-6.3 2.4-8.5-.8ZM29 23.3c2.2-3.2 6.3-3.2 8.5-.8-2.2 3.2-6.3 3.2-8.5.8Z" />
        </>
      );
    case "shield":
      return (
        <>
          <path d="M24 4.5 39.5 10.5V22c0 10.2-6.6 17.6-15.5 21.5C15.1 39.6 8.5 32.2 8.5 22V10.5Z" fillOpacity={T} />
          <path d="m16.5 23.5 5.5 5.5 10-10.5" />
        </>
      );
    case "pizza":
      return (
        <>
          <path d="M7 12.5c10.5-5.5 23.5-5.5 34 0L24 43.5Z" fillOpacity={T} />
          <path d="M9.5 17c9-4.2 20-4.2 29 0" />
          <circle cx="19" cy="21.5" r="2.6" />
          <circle cx="29" cy="22" r="2.6" />
          <circle cx="24" cy="30.5" r="2.4" />
        </>
      );
    case "home":
      return (
        <>
          <path d="M10.5 20.5V41h27V20.5L24 9Z" fillOpacity={T} />
          <path d="M5.5 24.5 24 8.5l18.5 16" />
          <path d="M20.5 41V31h7v10" />
        </>
      );
    case "cake":
      return (
        <>
          <path d="M8.5 25.5h31V41h-31Z" fillOpacity={T} />
          <path d="M8.5 30.5c2.6 2.8 5.2 2.8 7.75 0s5.2-2.8 7.75 0 5.2 2.8 7.75 0 5.2-2.8 7.75 0" />
          <path d="M17 25.5v-7M24 25.5v-7M31 25.5v-7" />
          <path d="M17 11.5c1.3 1.5 1.3 3 0 4-1.3-1-1.3-2.5 0-4ZM24 11.5c1.3 1.5 1.3 3 0 4-1.3-1-1.3-2.5 0-4ZM31 11.5c1.3 1.5 1.3 3 0 4-1.3-1-1.3-2.5 0-4Z" fill="currentColor" fillOpacity={1} />
        </>
      );
  }
}

export default function PictureGlyph({ k, size = 48 }: { k: PictureKey; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="currentColor"
      fillOpacity={0}
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ color: PICTURE_COLOUR[k] } as CSSProperties}
    >
      <Shape k={k} />
    </svg>
  );
}
