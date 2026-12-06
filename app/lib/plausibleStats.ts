/**
 * Site traffic for the staff Analytics tab, from the Plausible Stats API v2.
 *
 * Server only. PLAUSIBLE_API_KEY is a Stats API key (a Business plan
 * feature) and must never reach a browser: it is read here, on the server,
 * and never given a NEXT_PUBLIC_ prefix. The site is the same domain the
 * tracking script reports to, NEXT_PUBLIC_PLAUSIBLE_DOMAIN.
 *
 * Every failure comes back as null, never as a thrown error, so a slow or
 * refusing Plausible costs the page one panel and nothing else.
 *
 * Rate limit arithmetic. The API allows 600 requests an hour per key. A
 * cold load sends 19 queries: 18 for the chosen range (totals, the period
 * before, the visitors series, top pages, entry pages, exit pages, sources,
 * channels, hostnames, goals, countries, regions, cities, browsers, browser
 * versions, operating systems, their versions, screen sizes) and 1 for the
 * live count. The page is force-dynamic, which switches off Next's fetch
 * cache, so the 18 range queries are memoised here, in memory, for five
 * minutes per range. One range kept warm costs at most 12 x 18 = 216 an
 * hour; all four kept warm, 864 (over the limit, but only if staff flick
 * through every range every five minutes for a whole hour). The live
 * count is never memoised: one query per page load. The memo lives in one
 * server instance's memory, so a second instance starts cold.
 *
 * No money on this tab, by design: revenue metrics are never asked for.
 */

/* PLAUSIBLE_API_ENDPOINT points the client at a local stub for screenshots.
   It is ignored in production, so the key can only ever go to Plausible. */
const DEFAULT_ENDPOINT = "https://plausible.io/api/v2/query";
function endpoint(): string {
  const override = process.env.PLAUSIBLE_API_ENDPOINT;
  return override && process.env.NODE_ENV !== "production" ? override : DEFAULT_ENDPOINT;
}

const MEMO_TTL_MS = 5 * 60 * 1000;
const LIVE_WINDOW_MS = 5 * 60 * 1000;

export const TRAFFIC_RANGES = ["7d", "30d", "month", "12mo"] as const;
export type TrafficRange = (typeof TRAFFIC_RANGES)[number];

export function parseTrafficRange(v: string | string[] | undefined): TrafficRange {
  const s = Array.isArray(v) ? v[0] : v;
  return (TRAFFIC_RANGES as readonly string[]).includes(s ?? "") ? (s as TrafficRange) : "30d";
}

export interface TrafficTotals {
  visitors: number;
  visits: number;
  pageviews: number;
  /** Seconds. */
  visitDuration: number;
  /** A percentage, 0 to 100. */
  bounceRate: number;
  /** Pages seen in an average visit. */
  viewsPerVisit: number;
}

export interface RankRow {
  label: string;
  visitors: number;
}

/** A row with its share of all visitors, 0 to 100. */
export interface ShareRow extends RankRow {
  percentage: number;
}

export interface CountryRow extends ShareRow {
  /** ISO 3166-1 alpha-2, upper case, e.g. "GB". */
  code: string;
}

export interface PageRow extends RankRow {
  pageviews: number;
  /** A percentage, 0 to 100; 0 when Plausible has not measured it. */
  scrollDepth: number;
  /** Seconds; 0 when Plausible has not measured it. */
  timeOnPage: number;
}

export interface EntryRow extends RankRow {
  visits: number;
}

export interface GoalRow extends RankRow {
  events: number;
  /** A percentage of all visitors, 0 to 100. */
  conversionRate: number;
}

export interface TrafficStats {
  range: TrafficRange;
  totals: TrafficTotals;
  /** The same figures for the period before, or null if that query failed. */
  previous: TrafficTotals | null;
  /** Unique visitors in the last five minutes, or null if that query failed. */
  live: number | null;
  /** One point per day, or per month for "12mo", oldest first, gaps as 0. */
  series: { label: string; visitors: number }[];
  granularity: "day" | "month";
  pages: PageRow[];
  entryPages: EntryRow[];
  exitPages: EntryRow[];
  sources: ShareRow[];
  channels: ShareRow[];
  hostnames: ShareRow[];
  goals: GoalRow[];
  /** Every country with a visitor, for the map; the list shows the top few. */
  countries: CountryRow[];
  regions: ShareRow[];
  cities: ShareRow[];
  browsers: ShareRow[];
  browserVersions: ShareRow[];
  os: ShareRow[];
  osVersions: ShareRow[];
  /** Plausible's "screen size": Desktop, Mobile, Tablet. */
  devices: ShareRow[];
}

export function plausibleStatsConfigured(): boolean {
  return Boolean(process.env.PLAUSIBLE_API_KEY && process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN);
}

/* ── Parsing ─────────────────────────────────────────────────────────
   The documented answer is { results: [{ metrics: number[], dimensions:
   string[] }], meta: { time_labels?: string[] } }, metrics in the order
   they were asked for. Anything else is treated as empty rather than
   trusted. */

export interface QueryRow {
  metrics: number[];
  dimensions: string[];
}

export interface QueryResult {
  rows: QueryRow[];
  timeLabels: string[] | null;
}

function num(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

export function parseQueryResponse(body: unknown): QueryResult {
  const b = (body && typeof body === "object" ? body : {}) as { results?: unknown; meta?: { time_labels?: unknown } };
  const rows: QueryRow[] = Array.isArray(b.results)
    ? b.results.map((r) => {
        const row = (r && typeof r === "object" ? r : {}) as { metrics?: unknown; dimensions?: unknown };
        return {
          metrics: Array.isArray(row.metrics) ? row.metrics.map(num) : [],
          dimensions: Array.isArray(row.dimensions) ? row.dimensions.map((d) => (d == null ? "" : String(d))) : [],
        };
      })
    : [];
  const tl = b.meta?.time_labels;
  return { rows, timeLabels: Array.isArray(tl) ? tl.map(String) : null };
}

const TOTAL_METRICS = ["visitors", "visits", "pageviews", "visit_duration", "bounce_rate", "views_per_visit"];

function totalsFrom(r: QueryResult): TrafficTotals {
  const m = r.rows[0]?.metrics ?? [];
  return { visitors: num(m[0]), visits: num(m[1]), pageviews: num(m[2]), visitDuration: num(m[3]), bounceRate: num(m[4]), viewsPerVisit: num(m[5]) };
}

/** Plausible's own words for "no value": empty, "(none)" or "(not set)". */
function blank(v: string | undefined): boolean {
  const s = (v ?? "").trim();
  return s === "" || s === "(none)" || s === "(not set)";
}

/** A label as Plausible shows it: a blank value reads as the fallback. */
function labelOr(v: string | undefined, fallback: string): string {
  return blank(v) ? fallback : (v as string).trim();
}

/** Rows of [visitors, percentage] for one dimension. */
function shareFrom(r: QueryResult, fallback: string): ShareRow[] {
  return r.rows.map((x) => ({ label: labelOr(x.dimensions[0], fallback), visitors: num(x.metrics[0]), percentage: num(x.metrics[1]) }));
}

/** Regions and cities with no name are dropped, as Plausible does. */
function namedShareFrom(r: QueryResult): ShareRow[] {
  return r.rows.filter((x) => !blank(x.dimensions[0])).map((x) => ({ label: x.dimensions[0].trim(), visitors: num(x.metrics[0]), percentage: num(x.metrics[1]) }));
}

/** [name, version] rows joined as "Chrome 131"; a blank version leaves the name alone. */
function versionsFrom(r: QueryResult): ShareRow[] {
  return r.rows.map((x) => {
    const name = labelOr(x.dimensions[0], "Unknown");
    const version = x.dimensions[1];
    return { label: blank(version) ? name : `${name} ${version.trim()}`, visitors: num(x.metrics[0]), percentage: num(x.metrics[1]) };
  });
}

function entryFrom(r: QueryResult): EntryRow[] {
  return r.rows.map((x) => ({ label: labelOr(x.dimensions[0], "/"), visitors: num(x.metrics[0]), visits: num(x.metrics[1]) }));
}

/** "desktop" reads "Desktop". */
function capitalise(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

/* Plausible leaves out a day nobody visited; the bars need it as a zero.
   time_labels lists every day (or month) in the range, so fill from that
   when it came back, and fall back to the rows as given when it did not. */
export function seriesFrom(r: QueryResult): { label: string; visitors: number }[] {
  const byLabel = new Map(r.rows.map((x) => [x.dimensions[0] ?? "", num(x.metrics[0])]));
  const labels = r.timeLabels ?? [...byLabel.keys()].sort();
  return labels.map((label) => ({ label, visitors: byLabel.get(label) ?? 0 }));
}

/* ── Formatting ──────────────────────────────────────────────────── */

/** 252 seconds is "4m 12s"; under a minute is "42s". */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${s % 60}s` : `${s}s`;
}

/** The change from before to now, as a whole percentage, or null when there was nothing before. */
export function changePercent(now: number, before: number): number | null {
  if (!Number.isFinite(before) || before <= 0) return null;
  return Math.round(((now - before) / before) * 100);
}

/* ── Date ranges ─────────────────────────────────────────────────────
   Plausible's named ranges ("7d", "30d") end YESTERDAY: the first live day
   showed every readout at zero while the dashboard had visitors, because
   all of them were from today. So every query sends explicit dates that
   run up to and including today, worked out on the site's own calendar
   (Europe/London), and the comparison is the same length immediately
   before. "month" is the first of this month to today; "12mo" is the first
   of the month eleven months ago to today, so it always holds twelve
   calendar months including the current one. */

function iso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Midnight UTC of today's date as the London calendar has it. */
function londonToday(now: Date): Date {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const [y, m, d] = parts.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function currentPeriod(range: TrafficRange, now: Date = new Date()): [string, string] {
  const today = londonToday(now);
  const day = (n: number) => new Date(today.getTime() + n * 86400000);
  switch (range) {
    case "7d":
      return [iso(day(-6)), iso(today)];
    case "30d":
      return [iso(day(-29)), iso(today)];
    case "month":
      return [iso(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1))), iso(today)];
    case "12mo":
      return [iso(new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 11, 1))), iso(today)];
  }
}

export function previousPeriod(range: TrafficRange, now: Date = new Date()): [string, string] {
  const today = londonToday(now);
  const day = (n: number) => new Date(today.getTime() + n * 86400000);
  switch (range) {
    case "7d":
      return [iso(day(-13)), iso(day(-7))];
    case "30d":
      return [iso(day(-59)), iso(day(-30))];
    case "month": {
      /* The same days of last month: 1st to 5th against 1st to 5th. */
      const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 1));
      const lastDay = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 0)).getUTCDate();
      const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), Math.min(today.getUTCDate(), lastDay)));
      return [iso(start), iso(end)];
    }
    case "12mo": {
      /* The twelve calendar months before the current twelve. */
      const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 23, 1));
      const end = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 11, 0));
      return [iso(start), iso(end)];
    }
  }
}

/** The last five minutes as an ISO 8601 datetime range in UTC, "+00:00" form. */
export function liveWindow(now: Date = new Date()): [string, string] {
  const stamp = (d: Date) => `${d.toISOString().slice(0, 19)}+00:00`;
  return [stamp(new Date(now.getTime() - LIVE_WINDOW_MS)), stamp(now)];
}

/* ── Fetching ────────────────────────────────────────────────────── */

type DateRange = [string, string];

interface QueryBody {
  metrics: string[];
  date_range: DateRange;
  dimensions?: string[];
  order_by?: [string, "asc" | "desc"][];
  pagination?: { limit: number; offset?: number };
  include?: { time_labels?: boolean };
}

async function query(key: string, site: string, body: QueryBody, init: { cache?: RequestCache } = {}): Promise<QueryResult> {
  const res = await fetch(endpoint(), {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ site_id: site, ...body }),
    ...init,
  });
  if (!res.ok) {
    /* Plausible puts the reason in { error }; keep it short and never echo the key. */
    let why = "";
    try {
      const j = (await res.json()) as { error?: unknown };
      why = typeof j.error === "string" ? j.error.slice(0, 200) : "";
    } catch {
      /* not JSON */
    }
    throw new Error(`Plausible ${res.status}${why ? `: ${why}` : ""}`);
  }
  return parseQueryResponse(await res.json());
}

/* The range figures, memoised for five minutes per range (see the top of
   the file). Only a full answer is kept: a failure is tried again next load. */
type RangeStats = Omit<TrafficStats, "live">;
const memo = new Map<TrafficRange, { at: number; value: RangeStats }>();

/** For tests: forget every memoised answer. */
export function clearTrafficStatsMemo(): void {
  memo.clear();
}

async function rangeStats(key: string, site: string, range: TrafficRange): Promise<RangeStats | null> {
  const hit = memo.get(range);
  if (hit && Date.now() - hit.at < MEMO_TTL_MS) return hit.value;

  const granularity = range === "12mo" ? "month" : "day";
  const current = currentPeriod(range);
  const desc = (m: string): [string, "desc"] => [m, "desc"];
  /* One dimension (or two), ranked by visitors, with a cap. */
  const ranked = (dimensions: string[], metrics: string[], limit = 10) =>
    query(key, site, { metrics, date_range: current, dimensions, order_by: [desc("visitors")], pagination: { limit } });
  const SHARE = ["visitors", "percentage"];

  try {
    const [
      totals,
      previous,
      series,
      pages,
      entryPages,
      exitPages,
      sources,
      channels,
      hostnames,
      goals,
      countries,
      regions,
      cities,
      browsers,
      browserVersions,
      os,
      osVersions,
      devices,
    ] = await Promise.all([
      query(key, site, { metrics: TOTAL_METRICS, date_range: current }),
      /* The comparison is a nice-to-have: its failure leaves the rest standing. */
      query(key, site, { metrics: TOTAL_METRICS, date_range: previousPeriod(range) }).catch((e: unknown) => {
        console.error("[plausibleStats] previous period:", e instanceof Error ? e.message : e);
        return null;
      }),
      query(key, site, { metrics: ["visitors"], date_range: current, dimensions: [`time:${granularity}`], include: { time_labels: true } }),
      /* scroll_depth and time_on_page are only allowed with event:page. */
      ranked(["event:page"], ["visitors", "pageviews", "scroll_depth", "time_on_page"]),
      ranked(["visit:entry_page"], ["visitors", "visits"]),
      ranked(["visit:exit_page"], ["visitors", "visits"]),
      ranked(["visit:source"], SHARE),
      ranked(["visit:channel"], SHARE),
      ranked(["event:hostname"], SHARE),
      query(key, site, { metrics: ["visitors", "events", "conversion_rate"], date_range: current, dimensions: ["event:goal"], order_by: [desc("visitors")] }),
      /* Every country, so the map can shade each one. */
      ranked(["visit:country", "visit:country_name"], SHARE, 250),
      ranked(["visit:region_name"], SHARE),
      ranked(["visit:city_name"], SHARE),
      ranked(["visit:browser"], SHARE),
      ranked(["visit:browser", "visit:browser_version"], SHARE),
      ranked(["visit:os"], SHARE),
      ranked(["visit:os", "visit:os_version"], SHARE),
      ranked(["visit:device"], SHARE),
    ]);

    const value: RangeStats = {
      range,
      totals: totalsFrom(totals),
      previous: previous && previous.rows.length > 0 ? totalsFrom(previous) : null,
      series: seriesFrom(series),
      granularity,
      pages: pages.rows.map((x) => ({
        label: labelOr(x.dimensions[0], "/"),
        visitors: num(x.metrics[0]),
        pageviews: num(x.metrics[1]),
        scrollDepth: num(x.metrics[2]),
        timeOnPage: num(x.metrics[3]),
      })),
      entryPages: entryFrom(entryPages),
      exitPages: entryFrom(exitPages),
      sources: shareFrom(sources, "Direct / None"),
      channels: shareFrom(channels, "Direct"),
      hostnames: shareFrom(hostnames, "Unknown"),
      goals: goals.rows.map((x) => ({ label: labelOr(x.dimensions[0], "Unknown"), visitors: num(x.metrics[0]), events: num(x.metrics[1]), conversionRate: num(x.metrics[2]) })),
      countries: countries.rows.map((x) => ({
        code: blank(x.dimensions[0]) ? "" : x.dimensions[0].trim().toUpperCase(),
        label: labelOr(x.dimensions[1], "Unknown"),
        visitors: num(x.metrics[0]),
        percentage: num(x.metrics[1]),
      })),
      regions: namedShareFrom(regions),
      cities: namedShareFrom(cities),
      browsers: shareFrom(browsers, "Unknown"),
      browserVersions: versionsFrom(browserVersions),
      os: shareFrom(os, "Unknown"),
      osVersions: versionsFrom(osVersions),
      devices: shareFrom(devices, "Unknown").map((r) => ({ ...r, label: capitalise(r.label) })),
    };
    memo.set(range, { at: Date.now(), value });
    return value;
  } catch (e) {
    console.error("[plausibleStats]", e instanceof Error ? e.message : e);
    return null;
  }
}

/* Unique visitors in the last five minutes. Never cached, never memoised;
   a failure only hides the badge. */
async function liveVisitors(key: string, site: string): Promise<number | null> {
  try {
    const r = await query(key, site, { metrics: ["visitors"], date_range: liveWindow() }, { cache: "no-store" });
    return num(r.rows[0]?.metrics[0]);
  } catch (e) {
    console.error("[plausibleStats] live:", e instanceof Error ? e.message : e);
    return null;
  }
}

export async function getTrafficStats(range: TrafficRange): Promise<TrafficStats | null> {
  const key = process.env.PLAUSIBLE_API_KEY;
  const site = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
  if (!key || !site) return null;

  const [stats, live] = await Promise.all([rangeStats(key, site, range), liveVisitors(key, site)]);
  return stats ? { ...stats, live } : null;
}
