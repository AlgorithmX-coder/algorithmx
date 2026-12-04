/* The staff admin portal's own small token set. Copied from (not imported
 * from) app/ai-cleared/engine/tokens, which is explicitly scoped to
 * app/ai-cleared - /admin is a neutral area that spans schools, firms
 * and individuals, so it keeps its own copy rather than reaching into
 * one product's engine folder.
 *
 * "Command Deck" (2026-12-03): light, with the brand light (cyan to
 * violet) as the constant and one hue per customer segment, each in two
 * weights: an ink colour that is safe for text on white (WCAG AA), and a
 * bright glow colour for decoration only. admin.css is the source of
 * truth for every page under /admin and /admin-login; these values mirror
 * it for the rare TSX that needs a colour in code. Change a colour there
 * first, then here. */
export const K = Object.freeze({
  ground: "#f3f5f9",
  panel: "#ffffff",
  sunk: "#f6f8fb",
  edge: "rgba(15,23,42,0.16)",
  edgeSoft: "rgba(15,23,42,0.09)",

  ink: "#0b1220",
  body: "#263043",
  muted: "#465163",
  faint: "#596578",

  accent: "#0c6a84",
  accentInk: "#0c6a84",
  accentSoft: "rgba(12,106,132,0.09)",
  onAccent: "#ffffff",
  violet: "#6d28d9",

  ok: "#036c4f",
  okSoft: "rgba(3,108,79,0.08)",
  warn: "#9a4507",
  warnSoft: "rgba(217,119,6,0.1)",
  danger: "#be123c",
  dangerSoft: "rgba(190,18,60,0.07)",

  /* Ink weight: safe for text. */
  sections: {
    schools: "#b4400d",
    organisations: "#036c4f",
    firms: "#0c6a84",
    individuals: "#6d28d9",
  },
  /* Glow weight: decoration only, never text. */
  sectionGlow: {
    schools: "#fb923c",
    organisations: "#34d399",
    firms: "#22d3ee",
    individuals: "#a78bfa",
  },

  glassStrong: "rgba(255,255,255,0.82)",

  sans: "var(--font-inter), Inter, system-ui, -apple-system, 'Segoe UI', sans-serif",
  display: "var(--font-space-grotesk), 'Space Grotesk', var(--font-inter), Inter, system-ui, sans-serif",
  mono: "var(--font-geist-mono), 'Geist Mono', ui-monospace, Consolas, monospace",

  /* One scale, used everywhere, so spacing is a decision made once. */
  space: { xs: "4px", sm: "8px", md: "12px", lg: "16px", xl: "24px", xxl: "32px", xxxl: "48px" },
  radius: { sm: "8px", md: "12px", lg: "16px", full: "999px" },
  shadow: "0 1px 2px rgba(15,23,42,0.04), 0 8px 24px -16px rgba(15,23,42,0.22)",
  shadowHover: "0 1px 2px rgba(15,23,42,0.06), 0 18px 40px -22px rgba(15,23,42,0.38)",
});
