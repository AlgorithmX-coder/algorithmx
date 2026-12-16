/* The marks in a photo line's text (see Photo.tsx): "{7}" is a seven
 * that passes for a one at a glance, "{smear}" is a rubbed-out patch. */

/* A line's text, split into plain runs and the two drawn marks. */
export function photoRuns(text: string): { t: "text" | "7" | "smear"; v: string }[] {
  return text
    .split(/(\{7\}|\{smear\})/)
    .filter((x) => x !== "")
    .map((x) => (x === "{7}" ? { t: "7" as const, v: "7" } : x === "{smear}" ? { t: "smear" as const, v: "" } : { t: "text" as const, v: x }));
}

/* What the line says once the marks are read the way a careful reader
 * would: the seven as 7, the smear as nothing. For tests and search. */
export function photoPlain(text: string): string {
  return photoRuns(text)
    .map((r) => (r.t === "smear" ? "" : r.v))
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}
