/* Pure answer checks for the Cyber Ops range modules. Kept out of the module
 * files (which are client components full of JSX) so they can be unit tested
 * on their own. */

/* ───────────── Module 2: logins are typed in lowercase ───────────── */

export const LOWERCASE_NOTE = "Nearly. Logins are written in lowercase. Type it again with no capital letters.";

/** True when the answer is wrong only because of capital letters: the input
 *  has capitals, and its lowercase form would pass. Answers that genuinely
 *  contain capitals (passwords, keys) never trigger this, since their
 *  lowercase form fails too. */
export function wrongOnlyByCapitals(v: string, accept: (v: string) => boolean): boolean {
  return v !== v.toLowerCase() && !accept(v) && accept(v.toLowerCase());
}

/* ───────────── Module 2: search operators ("dorks") ───────────── */

export type DorkVerdict = { ok: true } | { ok: false; text: string };

/** What a search for each other file type turns up. Every one is a believable
 *  "nothing useful" result that points back towards the config file. */
const DORK_MISSES: Record<string, string> = {
  pdf: "2 results: a brochure and a price list. No secrets in those. A pasted config file is a different file type.",
  sql: "No results. Nobody has left a database dump public under this name. A pasted config file is a different file type.",
  log: "1 result: an old error log full of page-not-found lines. No passwords in it. A pasted config file is a different file type.",
  bak: "No results. No backup files are public under this name. A pasted config file is a different file type.",
  xls: "1 result: a spreadsheet of opening hours and phone numbers. No logins or keys in it. A pasted config file is a different file type.",
  xlsx: "1 result: a spreadsheet of opening hours and phone numbers. No logins or keys in it. A pasted config file is a different file type.",
  csv: "1 result: a list of shop opening hours. No logins or keys in it. A pasted config file is a different file type.",
  conf: "1 result: a sample server config from a help forum, with every password blanked out. Close, but the developer pasted the other kind of config file, the one that holds API keys and passwords.",
};

const NO_OPERATOR = "No useful results. Try a search operator (site:, filetype:) or the company name plus what you want.";
const UNKNOWN_TYPE = "No results for that file type. A pasted config file is a different file type.";

/** Only a search for the env file type (filetype:env, ext:env, filetype:.env)
 *  surfaces the leaked config. Any other file type gets its own "nothing
 *  useful" result; a search with no file-type operator gets the general nudge. */
export function dorkVerdict(q: string): DorkVerdict {
  const types = [...q.matchAll(/(?:filetype|ext)\s*:\s*\.?([a-z0-9]+)/gi)].map((m) => m[1].toLowerCase());
  if (types.includes("env")) return { ok: true };
  if (types.length === 0) return { ok: false, text: NO_OPERATOR };
  return { ok: false, text: DORK_MISSES[types[0]] ?? UNKNOWN_TYPE };
}
