/* Desk Ready v2 tokens: the light theme (docs/desk-ready/v2-module-spec.md
 * section 1). The v1 tokens in app/desk-ready/tokens.ts stay as they are,
 * because v1 is live. Every colour used by the v2 shell comes from here;
 * the stylesheet (dr2.css) repeats them as CSS custom properties set from
 * these values on the shell's root element. */

export const L = Object.freeze({
  page: "#F6F4EF",
  card: "#FFFFFF",
  line: "#E4E0D6",
  lineStrong: "#CFC9BB",
  shadow: "0 1px 2px rgba(20,20,40,.05), 0 8px 24px -12px rgba(20,20,40,.12)",
  shadowLift: "0 2px 4px rgba(20,20,40,.06), 0 22px 48px -20px rgba(20,20,40,.22)",

  ink: "#15181E",
  body: "#3B4252",
  /* the lightest text allowed on white: 4.8:1 */
  muted: "#6B7280",

  good: "#1F8A4C",
  goodTint: "#E7F4EC",
  warn: "#B45309",
  warnTint: "#FDF3E4",
  bad: "#C2362F",
  badTint: "#FBECEA",

  /* paper for the research clipping */
  paper: "#FBF7EC",
  paperEdge: "#D9CFB6",

  sans: "var(--lv2-font-display), 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
  display: "var(--lv2-font-display), 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
  /* inside drawings of Windows: resolves to the real font on Windows */
  win: "'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif",
});

/* One accent per Part, used in two shades: the accent and a 12% tint.
 * Part 0 is blue. A darker shade of the same hue is kept for text on the
 * tint, so it passes 4.5:1. */
export interface Accent {
  a: string;
  tint: string;
  deep: string;
}

export const PART_ACCENTS: readonly Accent[] = [
  /* Part 0, Getting comfortable: blue */
  { a: "#2457D6", tint: "#E5ECFB", deep: "#1A3F9E" },
  /* Part 1, Email: violet, so it never reads as Outlook's own blue in the
   * figures. #6B46C1 is 6.3:1 on white; #4C2E91 on the tint is 8.6:1. */
  { a: "#6B46C1", tint: "#EFEAFA", deep: "#4C2E91" },
  /* Part 2, Spreadsheets (Modules 4 to 7): a teal green, next to Excel's
   * green but never the same, so the course's own colour never reads as a
   * button in the figures, and never as the "good" green either.
   * #0E7A5F is 5.3:1 on white; #0A5845 on the tint is 7.4:1. */
  { a: "#0E7A5F", tint: "#E3F2EC", deep: "#0A5845" },
  /* Part 3, Documents (Module 8 on): a warm terracotta, away from Word's
   * blue in the figures, and redder than the warn amber and browner than
   * the bad red. #A8492A is 5.8:1 on white and 4.9:1 on its tint;
   * #7A3219 on the tint is 7.8:1. */
  { a: "#A8492A", tint: "#F8EAE3", deep: "#7A3219" },
  /* Part 4, The everyday office (Modules 10 to 12): a calm berry, pinker
   * than the terracotta before it and well away from the bad red.
   * #9A3D6B is 6.5:1 on white and 5.5:1 on its tint; #6E2A4C on the tint
   * is 8.5:1. */
  { a: "#9A3D6B", tint: "#F7E8EF", deep: "#6E2A4C" },
  /* Part 5, Getting the job (Module 13): a quiet slate blue, greyer than
   * Part 0's blue so the two never read as the same Part.
   * #3D5A80 is 7.1:1 on white and 5.9:1 on its tint; #2A3F5C on the tint
   * is 9.0:1. */
  { a: "#3D5A80", tint: "#E6ECF4", deep: "#2A3F5C" },
];

export function accentFor(part: number): Accent {
  return PART_ACCENTS[part] ?? PART_ACCENTS[0];
}

/* Brand colours for the real software the course touches, used on the
 * tools showcase with generic glyphs (never the real logo artwork). */
export const BRAND = Object.freeze({
  windows: "#0067C0",
  explorer: "#E8A317",
  notepad: "#2B6CB0",
  keyboard: "#4B5563",
  mouse: "#4B5563",
  /* the new Outlook for Windows' blue */
  outlook: "#0F6CBD",
  /* Excel's green */
  excel: "#107C41",
  /* Teams' purple */
  teams: "#5B5FC7",
  /* Word's blue */
  word: "#185ABD",
  /* Edge's blue-green */
  edge: "#0C8484",
});
