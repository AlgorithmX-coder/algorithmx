/* Values, number formats and typing, the way Excel for Microsoft 365 does
 * them with UK settings: 14/11/2026 is a date, £4.50 is money, 25% is a
 * percentage, a leading apostrophe keeps text as text. Dates are serial
 * numbers (days since 30/12/1899) shown through a date format. Pure. */

export type ErrCode = "#DIV/0!" | "#NAME?" | "#VALUE!" | "#REF!" | "#N/A" | "#NUM!" | "#NULL!" | "#SPILL!" | "#CALC!";
export const ERRORS: ErrCode[] = ["#DIV/0!", "#NAME?", "#VALUE!", "#REF!", "#N/A", "#NUM!", "#NULL!", "#SPILL!", "#CALC!"];

export interface XlError {
  e: ErrCode;
}
export type Scalar = number | string | boolean | null | XlError;

export const err = (e: ErrCode): XlError => ({ e });
export const isErr = (v: unknown): v is XlError => !!v && typeof v === "object" && "e" in (v as object);

export type NumFmtType = "general" | "number" | "currency" | "accounting" | "shortDate" | "longDate" | "dayMonth" | "time" | "percent" | "fraction" | "scientific" | "text";

/** A number format. `dp` is decimal places; `sep` the thousands comma. */
export interface NumFmt {
  type: NumFmtType;
  dp?: number;
  sep?: boolean;
  /** Accounting without the £ is Excel's Comma Style. */
  symbol?: "£" | "";
}

export const GENERAL: NumFmt = { type: "general" };

/** The format code Excel would show in Format Cells > Custom. */
export function fmtCode(f: NumFmt | undefined): string {
  const t = f?.type ?? "general";
  const dec = (n = 2) => (n > 0 ? `.${"0".repeat(n)}` : "");
  switch (t) {
    case "general":
      return "General";
    case "number":
      return `${f?.sep ? "#,##0" : "0"}${dec(f?.dp ?? 2)}`;
    case "currency":
      return `£#,##0${dec(f?.dp ?? 2)}`;
    case "accounting":
      return f?.symbol === "" ? `_-* #,##0${dec(f?.dp ?? 2)}_-` : `_-£* #,##0${dec(f?.dp ?? 2)}_-`;
    case "shortDate":
      return "dd/mm/yyyy";
    case "longDate":
      return "dd mmmm yyyy";
    case "dayMonth":
      return "dd-mmm";
    case "time":
      return "hh:mm";
    case "percent":
      return `0${dec(f?.dp ?? 0)}%`;
    case "fraction":
      return "# ?/?";
    case "scientific":
      return `0${dec(f?.dp ?? 2)}E+00`;
    case "text":
      return "@";
  }
}

/** The name the Number Format box on the Home tab shows. */
export function fmtLabel(f: NumFmt | undefined): string {
  switch (f?.type ?? "general") {
    case "general":
      return "General";
    case "number":
      return "Number";
    case "currency":
      return "Currency";
    case "accounting":
      return "Accounting";
    case "shortDate":
      return "Short Date";
    case "longDate":
      return "Long Date";
    case "dayMonth":
      return "Custom";
    case "time":
      return "Time";
    case "percent":
      return "Percentage";
    case "fraction":
      return "Fraction";
    case "scientific":
      return "Scientific";
    default:
      return "Text";
  }
}

/* ---------- dates ---------- */

const EPOCH = Date.UTC(1899, 11, 30);
const DAY = 86_400_000;

export function serialFromYmd(y: number, m: number, d: number): number {
  return Math.round((Date.UTC(y, m - 1, d) - EPOCH) / DAY);
}

export function ymdFromSerial(serial: number): { y: number; m: number; d: number; dow: number } {
  const t = EPOCH + Math.floor(serial) * DAY;
  const dt = new Date(t);
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate(), dow: dt.getUTCDay() };
}

/** The serial for a local time in ms (the simulator's clock). */
export function serialFromMs(ms: number): number {
  const d = new Date(ms);
  return serialFromYmd(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function validYmd(y: number, m: number, d: number) {
  if (m < 1 || m > 12 || d < 1 || y < 1900 || y > 9999) return false;
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return d <= last;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

function monthIndex(word: string): number {
  const w = word.toLowerCase();
  if (w.length < 3) return -1;
  return MONTHS.findIndex((m) => m.toLowerCase().startsWith(w) && (w.length === 3 || m.toLowerCase() === w || (w === "sept" && m === "September")));
}

/** A typed date the UK way, or undefined. Returns the serial and how it
 * should look (a full date, or day-month when no year was typed). */
export function parseDate(text: string, thisYear: number): { serial: number; fmt: NumFmt } | undefined {
  const t = text.trim();
  let m = /^(\d{1,2})[/-](\d{1,2})[/-](\d{2}|\d{4})$/.exec(t);
  if (m) {
    let y = Number(m[3]);
    if (m[3].length === 2) y += y < 30 ? 2000 : 1900;
    const mo = Number(m[2]);
    const d = Number(m[1]);
    return validYmd(y, mo, d) ? { serial: serialFromYmd(y, mo, d), fmt: { type: "shortDate" } } : undefined;
  }
  m = /^(\d{1,2})[/-](\d{1,2})$/.exec(t);
  if (m) {
    const d = Number(m[1]);
    const mo = Number(m[2]);
    return validYmd(thisYear, mo, d) ? { serial: serialFromYmd(thisYear, mo, d), fmt: { type: "dayMonth" } } : undefined;
  }
  m = /^(\d{1,2})[\s-]+([A-Za-z]{3,9})(?:[\s-]+(\d{2}|\d{4}))?$/.exec(t);
  if (m) {
    const mo = monthIndex(m[2]) + 1;
    if (mo < 1) return undefined;
    let y = m[3] ? Number(m[3]) : thisYear;
    if (m[3]?.length === 2) y += y < 30 ? 2000 : 1900;
    const d = Number(m[1]);
    if (!validYmd(y, mo, d)) return undefined;
    return { serial: serialFromYmd(y, mo, d), fmt: m[3] ? { type: m[2].length > 3 ? "longDate" : "shortDate" } : { type: "dayMonth" } };
  }
  return undefined;
}

export function parseTime(text: string): number | undefined {
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?$/i.exec(text.trim());
  if (!m) return undefined;
  let h = Number(m[1]);
  const min = Number(m[2]);
  const sec = Number(m[3] ?? 0);
  if (m[4]) {
    if (h < 1 || h > 12) return undefined;
    if (m[4].toLowerCase() === "pm" && h < 12) h += 12;
    if (m[4].toLowerCase() === "am" && h === 12) h = 0;
  }
  if (h > 23 || min > 59 || sec > 59) return undefined;
  return (h * 3600 + min * 60 + sec) / 86400;
}

/* ---------- typing into a cell ---------- */

export type Parsed =
  | { kind: "formula"; text: string }
  | { kind: "value"; v: number | string | boolean | null; fmt?: NumFmt; quote?: boolean };

/** A plain number with optional thousands commas grouped correctly. */
function plainNumber(t: string): { n: number; sep: boolean; dp: number } | undefined {
  const m = /^([+-])?(\d{1,3}(?:,\d{3})+|\d+)?(?:\.(\d+))?$/.exec(t);
  if (!m || (!m[2] && !m[3])) return undefined;
  const n = Number(`${m[1] ?? ""}${(m[2] ?? "0").replace(/,/g, "")}.${m[3] ?? "0"}`);
  if (!Number.isFinite(n)) return undefined;
  return { n, sep: !!m[2]?.includes(","), dp: m[3]?.length ?? 0 };
}

/**
 * What typing `text` into a cell stores, given the cell's current format.
 * Mirrors Excel with English (United Kingdom) settings.
 */
export function parseInput(text: string, current: NumFmt | undefined, thisYear: number): Parsed {
  if (text === "") return { kind: "value", v: null };
  if (text.startsWith("'")) return { kind: "value", v: text.slice(1), quote: true };
  if (current?.type === "text") return { kind: "value", v: text };
  if (text.startsWith("=") && text.length > 1) return { kind: "formula", text };
  const t = text.trim();
  const up = t.toUpperCase();
  if (up === "TRUE" || up === "FALSE") return { kind: "value", v: up === "TRUE" };
  // Money: £4.50, -£4.50, £1,250
  let m = /^(-)?£\s?(.+)$/.exec(t) ?? /^£(-)(.+)$/.exec(t);
  if (m) {
    const p = plainNumber(m[2]);
    if (p && p.n >= 0) return { kind: "value", v: m[1] ? -p.n : p.n, fmt: { type: "currency", dp: p.dp > 0 ? 2 : 0 } };
  }
  // Percentages: 25%, 12.5%
  m = /^(.+?)\s?%$/.exec(t);
  if (m) {
    const p = plainNumber(m[1]);
    if (p) return { kind: "value", v: round15(p.n / 100), fmt: { type: "percent", dp: Math.min(p.dp, 10) } };
  }
  const p = plainNumber(t);
  if (p) {
    // A cell already set to Percentage takes 20 as 20%.
    if (current?.type === "percent") return { kind: "value", v: round15(p.n / 100) };
    if (p.sep && (!current || current.type === "general")) return { kind: "value", v: p.n, fmt: { type: "number", dp: Math.min(p.dp, 2), sep: true } };
    return { kind: "value", v: p.n };
  }
  const time = parseTime(t);
  if (time !== undefined) return { kind: "value", v: time, fmt: current && current.type !== "general" ? undefined : { type: "time" } };
  const date = parseDate(t, thisYear);
  if (date) {
    const keep = current && (current.type === "shortDate" || current.type === "longDate" || current.type === "dayMonth");
    return { kind: "value", v: date.serial, fmt: keep ? undefined : date.fmt };
  }
  return { kind: "value", v: text };
}

export const round15 = (n: number) => (Number.isInteger(n) ? n : Number(n.toPrecision(15)));

/* ---------- showing a value ---------- */

function group(intPart: string): string {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function fixed(n: number, dp: number, sep: boolean): string {
  const s = Math.abs(n).toFixed(dp);
  const [i, d] = s.split(".");
  return (sep ? group(i) : i) + (d ? `.${d}` : "");
}

/** General format at full width: up to 10 significant digits, like Excel's
 * formula-free display in a wide column. */
export function generalNumber(n: number, maxChars = 11): string {
  if (n === 0) return "0";
  const abs = Math.abs(n);
  if (abs >= 1e11 || abs < 1e-9) {
    const e = n.toExponential(5).replace(/\.?0+e/, "e").replace("e+", "E+").replace("e-", "E-");
    return e.replace(/E([+-])(\d)$/, "E$10$2");
  }
  for (let sig = 10; sig >= 1; sig--) {
    let s = Number(n.toPrecision(sig)).toString();
    if (s.includes("e")) s = n.toFixed(Math.max(0, sig - Math.floor(Math.log10(abs)) - 1));
    if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
    if (s.length <= maxChars) return s;
  }
  return Math.round(n).toString();
}

/** A value as Excel shows it in a cell of unlimited width. */
export function formatValue(v: Scalar, fmt: NumFmt | undefined): string {
  if (v === null) return "";
  if (isErr(v)) return v.e;
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (typeof v === "string") return v;
  const f = fmt ?? GENERAL;
  const neg = v < 0 ? "-" : "";
  switch (f.type) {
    case "general":
      return generalNumber(v);
    case "text":
      return generalNumber(v);
    case "number":
      return neg + fixed(v, f.dp ?? 2, !!f.sep);
    case "currency":
      return `${neg}£${fixed(v, f.dp ?? 2, true)}`;
    case "accounting": {
      const sym = f.symbol === "" ? "" : "£";
      if (v === 0) return `${sym}${sym ? " " : ""}-`;
      return `${neg}${sym}${sym ? " " : ""}${fixed(v, f.dp ?? 2, true)}`;
    }
    case "percent":
      return `${neg}${fixed(v * 100, f.dp ?? 0, false)}%`;
    case "scientific":
      return v.toExponential(f.dp ?? 2).toUpperCase().replace(/E([+-])(\d)$/, "E$10$2");
    case "fraction": {
      const whole = Math.trunc(v);
      const frac = Math.abs(v - whole);
      let best = { n: 0, d: 1, e: frac };
      for (let d = 1; d <= 9; d++) {
        const n = Math.round(frac * d);
        const e = Math.abs(frac - n / d);
        if (e < best.e - 1e-12) best = { n, d, e };
      }
      if (best.n === 0) return String(whole);
      if (best.n === best.d) return String(whole + Math.sign(v));
      return `${whole !== 0 ? `${whole} ` : neg}${best.n}/${best.d}`;
    }
    case "shortDate":
    case "longDate":
    case "dayMonth": {
      if (v < 0 || v > 2958465) return "#".repeat(10);
      const { y, m, d } = ymdFromSerial(v);
      if (f.type === "shortDate") return `${pad2(d)}/${pad2(m)}/${y}`;
      if (f.type === "dayMonth") return `${pad2(d)}-${MONTHS[m - 1].slice(0, 3)}`;
      return `${pad2(d)} ${MONTHS[m - 1]} ${y}`;
    }
    case "time": {
      const secs = Math.round((((v % 1) + 1) % 1) * 86400);
      return `${pad2(Math.floor(secs / 3600) % 24)}:${pad2(Math.floor(secs / 60) % 60)}`;
    }
  }
}

/** What the formula bar shows for a constant (not a formula). */
export function editText(v: number | string | boolean | null, fmt: NumFmt | undefined, quote?: boolean): string {
  if (v === null) return "";
  if (typeof v === "string") return quote ? `'${v}` : v;
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  const t = fmt?.type;
  if (t === "shortDate" || t === "longDate" || t === "dayMonth") return formatValue(v, { type: "shortDate" });
  if (t === "time") return `${formatValue(v, { type: "time" })}:00`;
  if (t === "percent") return `${generalNumber(round15(v * 100), 15)}%`;
  return generalNumber(v, 15);
}

/** Numbers, dates and money sit on the right; text on the left; TRUE and
 * errors in the middle. */
export function autoAlign(v: Scalar): "left" | "right" | "center" {
  if (typeof v === "number") return "right";
  if (typeof v === "boolean" || isErr(v)) return "center";
  return "left";
}

/** Add or take away a decimal place, as the two Home tab buttons do. */
export function bumpDecimals(fmt: NumFmt | undefined, v: Scalar, delta: number): NumFmt {
  const f = fmt ?? GENERAL;
  if (f.type === "general" || f.type === "text") {
    const s = typeof v === "number" ? generalNumber(v) : "0";
    const dp = s.includes(".") ? s.split(".")[1].length : 0;
    return { type: "number", dp: Math.max(0, dp + delta), sep: false };
  }
  if (["shortDate", "longDate", "dayMonth", "time", "fraction"].includes(f.type)) return f;
  const cur = f.dp ?? (f.type === "percent" ? 0 : 2);
  return { ...f, dp: Math.max(0, Math.min(30, cur + delta)) };
}
