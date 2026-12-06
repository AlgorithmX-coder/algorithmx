import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  changePercent,
  clearTrafficStatsMemo,
  formatDuration,
  getTrafficStats,
  liveWindow,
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
  clearTrafficStatsMemo();
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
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
/* The live count asks for a datetime range; every other query for dates. */
const isLive = (dateRange: unknown) => Array.isArray(dateRange) && String(dateRange[0]).includes("T");
const isComparison = (dateRange: unknown) => Array.isArray(dateRange) && !isLive(dateRange) && dateRange[1] !== TODAY;

type Body = { metrics: string[]; dimensions?: string[]; date_range: unknown };
const bodyOf = (init: unknown) => JSON.parse(String((init as RequestInit).body)) as Body;

/* A canned v2 answer for each query the module sends, keyed on what it asks for. */
function answer(body: Body) {
  const dims = (body.dimensions ?? []).join(",");
  if (!dims) {
    if (isLive(body.date_range)) return { results: [{ metrics: [3], dimensions: [] }] };
    return isComparison(body.date_range)
      ? { results: [{ metrics: [500, 600, 1500, 200, 50, 2.5], dimensions: [] }] }
      : { results: [{ metrics: [1000, 1300, 4200, 252, 41.5, 3.23], dimensions: [] }] };
  }
  switch (dims) {
    case "time:day":
      return { results: [{ metrics: [10], dimensions: ["2026-12-01"] }, { metrics: [30], dimensions: ["2026-12-03"] }], meta: { time_labels: ["2026-12-01", "2026-12-02", "2026-12-03"] } };
    case "time:month":
      return { results: [{ metrics: [90], dimensions: ["2026-12-01"] }], meta: { time_labels: ["2026-11-01", "2026-12-01"] } };
    case "event:page":
      return { results: [{ metrics: [700, 900, 62, 48], dimensions: ["/"] }, { metrics: [200, 260, 81.5, 125], dimensions: ["/schools"] }] };
    case "visit:entry_page":
      return { results: [{ metrics: [650, 800], dimensions: ["/"] }] };
    case "visit:exit_page":
      return { results: [{ metrics: [300, 320], dimensions: ["/schools"] }, { metrics: [5, 5], dimensions: [""] }] };
    case "visit:source":
      return { results: [{ metrics: [400, 40], dimensions: ["Google"] }, { metrics: [300, 30], dimensions: [""] }] };
    case "visit:channel":
      return { results: [{ metrics: [400, 40], dimensions: ["Organic Search"] }] };
    case "event:hostname":
      return { results: [{ metrics: [900, 90], dimensions: ["algorithmx.io"] }, { metrics: [100, 10], dimensions: ["www.algorithmx.co.uk"] }] };
    case "event:goal":
      return { results: [{ metrics: [25, 31, 2.5], dimensions: ["Sign Up"] }, { metrics: [4, 4, 0.4], dimensions: ["School Enquiry"] }] };
    case "visit:country,visit:country_name":
      return { results: [{ metrics: [800, 80], dimensions: ["GB", "United Kingdom"] }, { metrics: [120, 12], dimensions: ["us", "United States"] }] };
    case "visit:region_name":
      return { results: [{ metrics: [600, 60], dimensions: ["England"] }, { metrics: [9, 0.9], dimensions: [""] }] };
    case "visit:city_name":
      return { results: [{ metrics: [300, 30], dimensions: ["London"] }, { metrics: [7, 0.7], dimensions: ["(none)"] }] };
    case "visit:browser":
      return { results: [{ metrics: [600, 60], dimensions: ["Chrome"] }] };
    case "visit:browser,visit:browser_version":
      return { results: [{ metrics: [500, 50], dimensions: ["Chrome", "131"] }, { metrics: [10, 1], dimensions: ["Safari", "(not set)"] }] };
    case "visit:os":
      return { results: [{ metrics: [500, 50], dimensions: ["Windows"] }] };
    case "visit:os,visit:os_version":
      return { results: [{ metrics: [400, 40], dimensions: ["Windows", "11"] }] };
    case "visit:device":
      return { results: [{ metrics: [600, 60], dimensions: ["desktop"] }, { metrics: [400, 40], dimensions: ["Mobile"] }] };
    default:
      return { results: [] };
  }
}

function answerEverything() {
  fetchMock.mockImplementation(async (_url: string, init: RequestInit) => ok(answer(bodyOf(init))));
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
    answerEverything();
    const s = await getTrafficStats("30d");
    expect(s).not.toBeNull();
    expect(s!.totals).toEqual({ visitors: 1000, visits: 1300, pageviews: 4200, visitDuration: 252, bounceRate: 41.5, viewsPerVisit: 3.23 });
    expect(s!.previous).toEqual({ visitors: 500, visits: 600, pageviews: 1500, visitDuration: 200, bounceRate: 50, viewsPerVisit: 2.5 });
    expect(s!.live).toBe(3);
    expect(s!.series).toEqual([
      { label: "2026-12-01", visitors: 10 },
      { label: "2026-12-02", visitors: 0 },
      { label: "2026-12-03", visitors: 30 },
    ]);
    expect(s!.granularity).toBe("day");
    expect(s!.pages[1]).toEqual({ label: "/schools", visitors: 200, pageviews: 260, scrollDepth: 81.5, timeOnPage: 125 });
    expect(s!.entryPages).toEqual([{ label: "/", visitors: 650, visits: 800 }]);
    expect(s!.exitPages[1].label).toBe("/");
    expect(s!.sources).toEqual([
      { label: "Google", visitors: 400, percentage: 40 },
      { label: "Direct / None", visitors: 300, percentage: 30 },
    ]);
    expect(s!.channels[0]).toEqual({ label: "Organic Search", visitors: 400, percentage: 40 });
    expect(s!.hostnames.map((r) => r.label)).toEqual(["algorithmx.io", "www.algorithmx.co.uk"]);
    expect(s!.goals[0]).toEqual({ label: "Sign Up", visitors: 25, events: 31, conversionRate: 2.5 });
    expect(s!.countries).toEqual([
      { code: "GB", label: "United Kingdom", visitors: 800, percentage: 80 },
      { code: "US", label: "United States", visitors: 120, percentage: 12 },
    ]);
    /* A region or city with no name is dropped, as Plausible does. */
    expect(s!.regions).toEqual([{ label: "England", visitors: 600, percentage: 60 }]);
    expect(s!.cities).toEqual([{ label: "London", visitors: 300, percentage: 30 }]);
    expect(s!.browsers[0].label).toBe("Chrome");
    expect(s!.browserVersions.map((r) => r.label)).toEqual(["Chrome 131", "Safari"]);
    expect(s!.os[0].label).toBe("Windows");
    expect(s!.osVersions[0]).toEqual({ label: "Windows 11", visitors: 400, percentage: 40 });
    expect(s!.devices.map((r) => r.label)).toEqual(["Desktop", "Mobile"]);

    expect(fetchMock).toHaveBeenCalledTimes(19);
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

  it("asks for the right metrics with each dimension and never for money", async () => {
    connect();
    answerEverything();
    await getTrafficStats("30d");
    const bodies = fetchMock.mock.calls.map(([, init]) => bodyOf(init));
    const by = (dims: string) => bodies.find((b) => (b.dimensions ?? []).join(",") === dims)!;
    expect(by("event:page").metrics).toEqual(["visitors", "pageviews", "scroll_depth", "time_on_page"]);
    expect(by("visit:country,visit:country_name")).toMatchObject({ metrics: ["visitors", "percentage"], pagination: { limit: 250 }, order_by: [["visitors", "desc"]] });
    expect(by("visit:entry_page").metrics).toEqual(["visitors", "visits"]);
    const totals = bodies.find((b) => !b.dimensions && !isLive(b.date_range) && !isComparison(b.date_range))!;
    expect(totals.metrics).toContain("views_per_visit");
    for (const b of bodies) {
      expect(b.metrics).not.toContain("average_revenue");
      expect(b.metrics).not.toContain("total_revenue");
    }
  });

  it("counts live visitors over the last five minutes, uncached", async () => {
    connect();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(Date.UTC(2026, 11, 6, 10, 5, 30)));
    answerEverything();
    await getTrafficStats("7d");
    const liveCall = fetchMock.mock.calls.find(([, init]) => isLive(bodyOf(init).date_range))!;
    const init = liveCall[1] as RequestInit;
    expect(init.cache).toBe("no-store");
    expect(bodyOf(init)).toMatchObject({ metrics: ["visitors"], date_range: ["2026-12-06T10:00:30+00:00", "2026-12-06T10:05:30+00:00"] });
    expect(bodyOf(init).dimensions).toBeUndefined();
    expect(liveWindow(new Date(Date.UTC(2026, 0, 1, 0, 2)))).toEqual(["2025-12-31T23:57:00+00:00", "2026-01-01T00:02:00+00:00"]);
  });

  it("keeps the range figures for five minutes but asks for the live count every time", async () => {
    connect();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(Date.UTC(2026, 11, 6, 10, 0, 0)));
    answerEverything();
    const first = await getTrafficStats("30d");
    expect(fetchMock).toHaveBeenCalledTimes(19);

    vi.setSystemTime(new Date(Date.UTC(2026, 11, 6, 10, 4, 0)));
    const second = await getTrafficStats("30d");
    expect(fetchMock).toHaveBeenCalledTimes(20);
    expect(isLive(bodyOf(fetchMock.mock.calls[19][1]).date_range)).toBe(true);
    expect(second!.pages).toBe(first!.pages);

    /* Another range is its own entry. */
    await getTrafficStats("7d");
    expect(fetchMock).toHaveBeenCalledTimes(39);

    vi.setSystemTime(new Date(Date.UTC(2026, 11, 6, 10, 5, 1)));
    const third = await getTrafficStats("30d");
    expect(fetchMock).toHaveBeenCalledTimes(58);
    expect(third!.pages).not.toBe(first!.pages);
    expect(third!.pages).toEqual(first!.pages);
  });

  it("does not keep a failure: the next load asks again", async () => {
    connect();
    fetchMock.mockRejectedValue(new Error("ECONNRESET"));
    expect(await getTrafficStats("30d")).toBeNull();
    answerEverything();
    expect(await getTrafficStats("30d")).not.toBeNull();
  });

  it("asks for months, not days, over twelve months", async () => {
    connect();
    answerEverything();
    const s = await getTrafficStats("12mo");
    expect(s!.granularity).toBe("month");
    const dims = fetchMock.mock.calls.map(([, init]) => bodyOf(init).dimensions?.[0]);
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
      const body = bodyOf(init);
      if (isComparison(body.date_range)) return { ok: false, status: 400, json: async () => ({ error: "bad range" }) };
      return ok(answer(body));
    });
    const s = await getTrafficStats("30d");
    expect(s).not.toBeNull();
    expect(s!.previous).toBeNull();
  });

  it("keeps the page when only the live count fails", async () => {
    connect();
    fetchMock.mockImplementation(async (_url: string, init: RequestInit) => {
      const body = bodyOf(init);
      if (isLive(body.date_range)) throw new Error("timeout");
      return ok(answer(body));
    });
    const s = await getTrafficStats("30d");
    expect(s).not.toBeNull();
    expect(s!.live).toBeNull();
    expect(s!.totals.visitors).toBe(1000);
  });

  it("drops the whole panel when any other query fails", async () => {
    connect();
    fetchMock.mockImplementation(async (_url: string, init: RequestInit) => {
      const body = bodyOf(init);
      if ((body.dimensions ?? []).includes("visit:city_name")) return { ok: false, status: 400, json: async () => ({ error: "nope" }) };
      return ok(answer(body));
    });
    await expect(getTrafficStats("30d")).resolves.toBeNull();
  });

  it("sends queries to the stub endpoint outside production only", async () => {
    connect();
    answerEverything();
    vi.stubEnv("PLAUSIBLE_API_ENDPOINT", "http://127.0.0.1:3999/api/v2/query");
    await getTrafficStats("30d");
    expect(fetchMock.mock.calls[0][0]).toBe("http://127.0.0.1:3999/api/v2/query");

    clearTrafficStatsMemo();
    fetchMock.mockClear();
    vi.stubEnv("NODE_ENV", "production");
    await getTrafficStats("30d");
    expect(fetchMock.mock.calls[0][0]).toBe("https://plausible.io/api/v2/query");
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
