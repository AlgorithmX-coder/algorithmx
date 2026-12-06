/**
 * Site traffic for the staff Analytics tab, from the Plausible Stats API v2.
 *
 * Server only. PLAUSIBLE_API_KEY is a Stats API key (a Business plan
 * feature) and must never reach a browser: it is read here, on the server,
 * and never given a NEXT_PUBLIC_ prefix. The site is the same domain the
 * tracking script reports to, NEXT_PUBLIC_PLAUSIBLE_DOMAIN.
 *
 * Every failure comes back as null, never as a thrown error, so a slow or
 * refusing Plausible costs the page one panel and nothing else. Each fetch
 * asks for a five-minute cache, kind to the API's rate limit (600 an hour);
 * a force-dynamic page may still fetch fresh, at eight queries a load.
 */

const ENDPOINT = "https://plausible.io/api/v2/query";
const REVALIDATE_SECONDS = 300;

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
}

export interface RankRow {
  label: string;
  visitors: number;
}

export interface PageRow extends RankRow {
  pageviews: number;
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
  /** One point per day, or per month for "12mo", oldest first, gaps as 0. */
  series: { label: string; visitors: number }[];
  granularity: "day" | "month";
  pages: PageRow[];
  sources: RankRow[];
  goals: GoalRow[];
  devices: RankRow[];
  countries: RankRow[];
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

function totalsFrom(r: QueryResult): TrafficTotals {
  const m = r.rows[0]?.metrics ?? [];
  return { visitors: num(m[0]), visits: num(m[1]), pageviews: num(m[2]), visitDuration: num(m[3]), bounceRate: num(m[4]) };
}

function rankFrom(r: QueryResult): RankRow[] {
  return r.rows.map((x) => ({ label: x.dimensions[0] || "(none)", visitors: num(x.metrics[0]) }));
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

async function query(key: string, site: string, body: QueryBody): Promise<QueryResult> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ site_id: site, ...body }),
    next: { revalidate: REVALIDATE_SECONDS },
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

const TOTAL_METRICS = ["visitors", "visits", "pageviews", "visit_duration", "bounce_rate"];

export async function getTrafficStats(range: TrafficRange): Promise<TrafficStats | null> {
  const key = process.env.PLAUSIBLE_API_KEY;
  const site = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
  if (!key || !site) return null;

  const granularity = range === "12mo" ? "month" : "day";
  const current = currentPeriod(range);
  const desc = (m: string): [string, "desc"] => [m, "desc"];

  try {
    const [totals, previous, series, pages, sources, goals, devices, countries] = await Promise.all([
      query(key, site, { metrics: TOTAL_METRICS, date_range: current }),
      /* The comparison is a nice-to-have: its failure leaves the rest standing. */
      query(key, site, { metrics: TOTAL_METRICS, date_range: previousPeriod(range) }).catch((e: unknown) => {
        console.error("[plausibleStats] previous period:", e instanceof Error ? e.message : e);
        return null;
      }),
      query(key, site, { metrics: ["visitors"], date_range: current, dimensions: [`time:${granularity}`], include: { time_labels: true } }),
      query(key, site, { metrics: ["visitors", "pageviews"], date_range: current, dimensions: ["event:page"], order_by: [desc("visitors")], pagination: { limit: 10 } }),
      query(key, site, { metrics: ["visitors"], date_range: current, dimensions: ["visit:source"], order_by: [desc("visitors")], pagination: { limit: 8 } }),
      query(key, site, { metrics: ["visitors", "events", "conversion_rate"], date_range: current, dimensions: ["event:goal"], order_by: [desc("visitors")] }),
      query(key, site, { metrics: ["visitors"], date_range: current, dimensions: ["visit:device"], order_by: [desc("visitors")] }),
      query(key, site, { metrics: ["visitors"], date_range: current, dimensions: ["visit:country_name"], order_by: [desc("visitors")], pagination: { limit: 6 } }),
    ]);

    return {
      range,
      totals: totalsFrom(totals),
      previous: previous && previous.rows.length > 0 ? totalsFrom(previous) : null,
      series: seriesFrom(series),
      granularity,
      pages: pages.rows.map((x) => ({ label: x.dimensions[0] || "/", visitors: num(x.metrics[0]), pageviews: num(x.metrics[1]) })),
      sources: rankFrom(sources),
      goals: goals.rows.map((x) => ({ label: x.dimensions[0] || "(none)", visitors: num(x.metrics[0]), events: num(x.metrics[1]), conversionRate: num(x.metrics[2]) })),
      devices: rankFrom(devices),
      countries: rankFrom(countries),
    };
  } catch (e) {
    console.error("[plausibleStats]", e instanceof Error ? e.message : e);
    return null;
  }
}
