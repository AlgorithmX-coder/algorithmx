/* What the courses call a learner, worked out in one place. Pure, with no
 * database import, so the server pages, the sign-up route and the client
 * forms share it.
 *
 * The workplace sign-up forms ask "What should we call you?" next to the
 * full name. When that is set it wins. Otherwise the first word of the
 * full name, after skipping a title, so "Mrs Jane Smith" is "Jane", not
 * "Mrs". Every greeting and sim uses this result as it is; nothing splits
 * the name again. */

/* Titles skipped at the start of a full name, with or without a full stop,
 * in any case. */
export const HONORIFICS: readonly string[] = ["mr", "mrs", "ms", "miss", "mx", "dr", "prof", "professor", "sir", "dame", "rev"];

const HONORIFIC = new Set(HONORIFICS);

function isHonorific(word: string): boolean {
  return HONORIFIC.has(word.toLowerCase().replace(/\.+$/, ""));
}

export const PREFERRED_NAME_MAX = 40;

/* A preferred name as stored: markup and control characters stripped,
 * white space collapsed, at most PREFERRED_NAME_MAX characters. Empty
 * becomes null (fall back to the full name). */
export function cleanPreferredName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const s = raw
    .replace(/<[^>]*>/g, " ")
    .replace(/[<>]/g, " ")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!s) return null;
  return s.slice(0, PREFERRED_NAME_MAX).trim();
}

/* Why a typed preferred name is refused, or null when it is fine. */
export function preferredNameProblem(raw: unknown): string | null {
  if (raw === undefined || raw === null || raw === "") return null;
  if (typeof raw !== "string") return "Enter the name you would like us to use.";
  if (raw.trim().length > PREFERRED_NAME_MAX) return `Keep it to ${PREFERRED_NAME_MAX} characters or fewer.`;
  return null;
}

export function firstNameOf(name: string | null | undefined, email: string | null | undefined, preferred?: string | null): string {
  const p = cleanPreferredName(preferred);
  if (p) return p;
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  const first = words.find((w) => !isHonorific(w));
  if (first) return first;
  /* Only a title ("Dr"): the title is still better than the email. */
  if (words.length) return words[0];
  const e = (email ?? "").split("@")[0];
  return e ? e.charAt(0).toUpperCase() + e.slice(1) : "there";
}
