import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  changePercent,
  formatDuration,
  getTrafficStats,
  parseQueryResponse,
  parseTrafficRange,
  plausibleStatsConfigured,
  previousPeriod,
  currentPeriod,
  seriesFrom,
} from "./plausibleStats";

const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

function connect() {
  vi.stubEnv("PLAUSIBLE_API_KEY", "test-key");
  vi.stubEnv("NEXT_PUBLIC_PLAUSIBLE_DOMAIN", "example.test");
}

function ok(body: unknown) {
  return { ok: true, status: 200, json: async () => body };
}

/* Today on the London calendar, the way the module ends every current range. */
const TODAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const isComparison = (dateRange: unknown) => Array.isArray(dateRange) && dateRange[1] !== TODAY;

/* A canned v2 answer for each query the module sends, keyed on what it asks for. */
function answer(body: { metrics: string[]; dimensions?: string[]; date_range: unknown }) {
  const dim = body.dimensions?.[0];
  if (!dim) {
    return isComparison(body.date_range)
      ? { results: [{ metrics: [500, 600, 1500, 200, 50], dimensions: [] }] }
      : { results: [{ metrics: [1000, 1300, 4200, 252, 41.5], dimensions: [] }] };
  }
  switch (dim) {
    case "time:day":
      return { results: [{ metrics: [10], dimensions: ["2026-12-01"] }, { metrics: [30], dimensions: ["2026-12-03"] }], meta: { time_labels: ["2026-12-01", "2026-12-02", "2026-12-03"] } };
    case "event:page":
      return { results: [{ metrics: [700, 900], dimensions: ["/"] }, { metrics: [200, 260], dimensions: ["/schools"] }] };
    case "visit:source":
      return { results: [{ metrics: [400], dimensions: ["Google"] }, { metrics: [300], dimensions: ["Direct / None"] }] };
    case "event:goal":
      return { results: [{ metrics: [25, 31, 2.5], dimensions: ["Sign Up"] }, { metrics: [4, 4, 0.4], dimensions: ["School Enquiry"] }] };
    case "visit:device":
      return { results: [{ metrics: [600], dimensions: ["Desktop"] }, { metrics: [400], dimensions: ["Mobile"] }] };
    case "visit:country_name":
      return { results: [{ metrics: [800], dimensions: ["United Kingdom"] }] };
    default:
      return { results: [] };
  }
}

describe("plausibleStatsConfigured", () => {
  it("needs both the key and the domain", () => {
    vi.stubEnv("PLAUSIBLE_API_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_PLAUSIBLE_DOMAIN", "example.test");
    expect(plausibleStatsConfigured()).toBe(false);
    vi.stubEnv("PLAUSIBLE_API_KEY", "k");
    vi.stubEnv("NEXT_PUBLIC_PLAUSIBLE_DOMAIN", "");
    expect(plausibleStatsConfigured()).toBe(false);
    connect();
    expect(plausibleStatsConfigured()).toBe(true);
  });
});

describe("getTrafficStats", () => {
  it("returns null without asking anybody when the key is not set", async () => {
    vi.stubEnv("PLAUSIBLE_API_KEY", "");
    vi.stubEnv("NEXT_PUBLIC_PLAUSIBLE_DOMAIN", "example.test");
    expect(await getTrafficStats("30d")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("parses every panel from v2 answers and sends the key as a bearer token", async () => {
    connect();
    fetchMock.mockImplementation(async (_url: string, init: RequestInit) => ok(answer(JSON.parse(String(init.body)))));
    const s = await getTrafficStats("30d");
    expect(s).not.toBeNull();
    expect(s!.totals).toEqual({ visitors: 1000, visits: 1300, pageviews: 4200, visitDuration: 252, bounceRate: 41.5 });
    expect(s!.previous).toEqual({ visitors: 500, visits: 600, pageviews: 1500, visitDuration: 200, bounceRate: 50 });
    expect(s!.series).toEqual([
      { label: "2026-12-01", visitors: 10 },
      { label: "2026-12-02", visitors: 0 },
      { label: "2026-12-03", visitors: 30 },
    ]);
    expect(s!.granularity).toBe("day");
    expect(s!.pages[1]).toEqual({ label: "/schools", visitors: 200, pageviews: 260 });
    expect(s!.sources.map((r) => r.label)).toEqual(["Google", "Direct / None"]);
    expect(s!.goals[0]).toEqual({ label: "Sign Up", visitors: 25, events: 31, conversionRate: 2.5 });
    expect(s!.devices).toHaveLength(2);
    expect(s!.countries).toEqual([{ label: "United Kingdom", visitors: 800 }]);

    expect(fetchMock).toHaveBeenCalledTimes(8);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit & { headers: Record<string, string> }];
    expect(url).toBe("https://plausible.io/api/v2/query");
    expect(init.method).toBe("POST");
    expect(init.headers.Authorization).toBe("Bearer test-key");
    const sent = JSON.parse(String(init.body));
    expect(sent.site_id).toBe("example.test");
    /* Explicit dates ending today: Plausible's own "30d" stops at yesterday. */
    expect(sent.date_range).toEqual(currentPeriod("30d"));
    expect(sent.date_range[1]).toBe(TODAY);
  });

  it("asks for months, not days, over twelve months", async () => {
    connect();
    fetchMock.mockImplementation(async (_url: string, init: RequestInit) => ok(answer(JSON.parse(String(init.body)))));
    const s = await getTrafficStats("12mo");
    expect(s!.granularity).toBe("month");
    const dims = fetchMock.mock.calls.map(([, init]) => JSON.parse(String((init as RequestInit).body)).dimensions?.[0]);
    expect(dims).toContain("time:month");
    expect(dims).not.toContain("time:day");
  });

  it("returns null, and does not throw, when Plausible refuses", async () => {
    connect();
    fetchMock.mockResolvedValue({ ok: false, status: 401, json: async () => ({ error: "Invalid API key" }) });
    await expect(getTrafficStats("7d")).resolves.toBeNull();
  });

  it("returns null when the network fails", async () => {
    connect();
    fetchMock.mockRejectedValue(new Error("ECONNRESET"));
    await expect(getTrafficStats("7d")).resolves.toBeNull();
  });

  it("keeps the page when only the comparison fails", async () => {
    connect();
    fetchMock.mockImplementation(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      if (isComparison(body.date_range)) return { ok: false, status: 400, json: async () => ({ error: "bad range" }) };
      return ok(answer(body));
    });
    const s = await getTrafficStats("30d");
    expect(s).not.toBeNull();
    expect(s!.previous).toBeNull();
  });
});

describe("parsing and formatting", () => {
  it("treats a malformed answer as empty rather than trusting it", () => {
    expect(parseQueryResponse(null)).toEqual({ rows: [], timeLabels: null });
    expect(parseQueryResponse({ results: "nope" })).toEqual({ rows: [], timeLabels: null });
    expect(parseQueryResponse({ results: [{ metrics: [1, null, "x"], dimensions: [null, "a"] }] }).rows[0]).toEqual({ metrics: [1, 0, 0], dimensions: ["", "a"] });
  });
  it("falls back to the rows in date order when there are no time labels", () => {
    expect(seriesFrom({ rows: [{ metrics: [3], dimensions: ["2026-12-02"] }, { metrics: [1], dimensions: ["2026-12-01"] }], timeLabels: null })).toEqual([
      { label: "2026-12-01", visitors: 1 },
      { label: "2026-12-02", visitors: 3 },
    ]);
  });
  it("formats a visit length", () => {
    expect(formatDuration(252)).toBe("4m 12s");
    expect(formatDuration(42)).toBe("42s");
    expect(formatDuration(0)).toBe("0s");
    expect(formatDuration(60)).toBe("1m 0s");
  });
  it("works out a change and never divides by zero", () => {
    expect(changePercent(150, 100)).toBe(50);
    expect(changePercent(50, 100)).toBe(-50);
    expect(changePercent(10, 0)).toBeNull();
  });
  it("reads the range from the address and defaults to 30 days", () => {
    expect(parseTrafficRange("7d")).toBe("7d");
    expect(parseTrafficRange(["12mo", "7d"])).toBe("12mo");
    expect(parseTrafficRange("forever")).toBe("30d");
    expect(parseTrafficRange(undefined)).toBe("30d");
  });
  it("every current range runs up to and including today", () => {
    const now = new Date(Date.UTC(2026, 11, 5, 12));
    expect(currentPeriod("7d", now)).toEqual(["2026-11-29", "2026-12-05"]);
    expect(currentPeriod("30d", now)).toEqual(["2026-11-06", "2026-12-05"]);
    expect(currentPeriod("month", now)).toEqual(["2026-12-01", "2026-12-05"]);
    expect(currentPeriod("12mo", now)).toEqual(["2026-01-01", "2026-12-05"]);
    /* 23:30 UTC in July is already the 6th in London. */
    expect(currentPeriod("7d", new Date(Date.UTC(2026, 6, 5, 23, 30)))).toEqual(["2026-06-30", "2026-07-06"]);
  });
  it("compares with the same length just before", () => {
    const now = new Date(Date.UTC(2026, 11, 5, 12));
    expect(previousPeriod("7d", now)).toEqual(["2026-11-22", "2026-11-28"]);
    expect(previousPeriod("30d", now)).toEqual(["2026-10-07", "2026-11-05"]);
    expect(previousPeriod("month", now)).toEqual(["2026-11-01", "2026-11-05"]);
    expect(previousPeriod("12mo", now)).toEqual(["2025-01-01", "2025-12-31"]);
    expect(previousPeriod("month", new Date(Date.UTC(2026, 2, 31)))).toEqual(["2026-02-01", "2026-02-28"]);
  });
});
