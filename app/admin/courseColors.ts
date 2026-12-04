import { displayCourseName } from "./courseNames";

/* Per-course identity colours for the admin portal - distinct from the
 * four section colours in admin.css (Schools/Organisations/Firms/
 * Individuals mark "which tab"; these mark "which course" inside a
 * row, mostly on the Individuals tab where one person can hold several).
 *
 * Tuned for the light console: each is ink weight, so it reads as text
 * on white and on its own 7% tint at better than 4.5:1 (WCAG AA), and
 * white text on a solid fill of it passes too (the pressed filter pill).
 *
 * Looked up by the name staff see, so a product still stored under an
 * old name ("CyberStart") takes the colour of the course it really is. */
export const COURSE_COLORS: Record<string, string> = {
  "Cyber Heroes": "#b4400d",
  "Cyber Explorers": "#036c4f",
  "Cyber Ops": "#7e22ce",
  "Cyber Pro": "#1d4ed8",
  "AI Cleared": "#0c6a84",
  "AI Fluent": "#0f766e",
  "Cyber Awareness": "#be185d",
  "Cyber Secured": "#0369a1",
  "Desk Ready": "#92400e",
};

const FALLBACK = "#475569";

export function courseColor(name: string): string {
  return COURSE_COLORS[displayCourseName(name)] ?? FALLBACK;
}
