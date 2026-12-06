import { staffPage } from "@/app/lib/staffPage";
import Link from "next/link";
import type { CSSProperties } from "react";
import { getPeopleStats } from "./analyticsData";
import {
  TRAFFIC_RANGES,
  changePercent,
  formatDuration,
  getTrafficStats,
  parseTrafficRange,
  plausibleStatsConfigured,
  type EntryRow,
  type PageRow,
  type ShareRow,
  type TrafficRange,
  type TrafficStats,
  type TrafficTotals,
} from "@/app/lib/plausibleStats";
import { Kpis } from "../bits";
import CountUp from "../CountUp";
import Sparkbars from "../Sparkbars";
import { TabbedPanel, VersionSwap } from "./Tabs";
import WorldMap from "./WorldMap";

/* /admin/analytics: who is visiting the site and what they do there, for
 * marketing. Traffic comes from Plausible (dormant until PLAUSIBLE_API_KEY
 * is set); sign-ups and school enquiries are counted live from the
 * database. No money on this page, by design: it is not a sales report. */
export const dynamic = "force-dynamic";

const RANGE_WORDS: Record<TrafficRange, string> = { "7d": "7 days", "30d": "30 days", month: "This month", "12mo": "12 months" };
const RANGE_SPAN: Record<TrafficRange, string> = { "7d": "Last 7 days", "30d": "Last 30 days", month: "Since the 1st of this month", "12mo": "Last 12 months" };

const n = (v: number) => v.toLocaleString("en-GB");
const pct = (v: number) => `${Math.round(v * 10) / 10}%`;
const oneDecimal = (v: number) => v.toLocaleString("en-GB", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/* "Up 12% on the period before", or nothing when there is no earlier figure. */
function trend(now: number, before: number | undefined): string | undefined {
  if (before === undefined) return undefined;
  const c = changePercent(now, before);
  if (c === null) return undefined;
  if (c === 0) return "Level with the period before";
  return `${c > 0 ? "Up" : "Down"} ${Math.abs(c)}% on the period before`;
}

/* Bounce rate is already a percentage, and lower is better, so its change
   is told in percentage points and without praise or blame. */
function pointsTrend(now: number, before: TrafficTotals | undefined): string | undefined {
  if (!before || before.visitors <= 0) return undefined;
  const d = Math.round((now - before.bounceRate) * 10) / 10;
  if (d === 0) return "Level with the period before";
  const a = Math.abs(d);
  return `${a.toLocaleString("en-GB")} point${a === 1 ? "" : "s"} ${d < 0 ? "lower" : "higher"} than before`;
}

/** The flag for an ISO alpha-2 code, from regional indicator letters. */
function flag(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) return "";
  return String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

interface Row {
  label: string;
  visitors: number;
  /** Small words after the number: a share, a count of visits. */
  note?: string;
  /** Shown before the label, e.g. a flag. */
  lead?: string;
}

function Rank({ rows, cols }: { rows: Row[]; cols?: [string, string] }) {
  if (rows.length === 0) return <p className="ad-an-empty">Nothing recorded in this period yet.</p>;
  const max = Math.max(1, ...rows.map((r) => r.visitors));
  return (
    <>
      {cols && (
        <div className="ad-an-cols" aria-hidden="true">
          <span>{cols[0]}</span>
          <span>{cols[1]}</span>
        </div>
      )}
      <ol className="ad-rank">
        {rows.map((r, i) => (
          <li key={`${r.label}-${i}`}>
            <span className="ad-rank-label" title={r.label}>
              {r.lead && (
                <span className="ad-an-flag" aria-hidden="true">
                  {r.lead}
                </span>
              )}
              {r.label}
            </span>
            <span className="ad-rank-num">
              {n(r.visitors)}
              {r.note && <small>{r.note}</small>}
            </span>
            <span className="ad-meter" aria-hidden="true">
              <i style={{ "--v": r.visitors / max } as CSSProperties} />
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}

const shared = (rows: ShareRow[]): Row[] => rows.map((r) => ({ label: r.label, visitors: r.visitors, note: pct(r.percentage) }));
const visited = (rows: EntryRow[]): Row[] => rows.map((r) => ({ label: r.label, visitors: r.visitors, note: `${n(r.visits)} visit${r.visits === 1 ? "" : "s"}` }));

function PagesTable({ rows }: { rows: PageRow[] }) {
  if (rows.length === 0) return <p className="ad-an-empty">Nothing recorded in this period yet.</p>;
  const max = Math.max(1, ...rows.map((r) => r.visitors));
  /* Plausible shows a dash for a figure it has not measured yet. */
  const notYet = <span title="Not measured yet">-</span>;
  return (
    <div className="ad-table-wrap ad-an-tablewrap">
      <table className="ad-table ad-an-table">
        <thead>
          <tr>
            <th scope="col">Page</th>
            <th scope="col" className="ad-num">Visitors</th>
            <th scope="col" className="ad-num">Pageviews</th>
            <th scope="col" className="ad-num">Scroll depth</th>
            <th scope="col" className="ad-num">Time on page</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={`${r.label}-${i}`}>
              <td className="ad-an-page">
                <span title={r.label}>{r.label}</span>
                <span className="ad-meter" aria-hidden="true">
                  <i style={{ "--v": r.visitors / max } as CSSProperties} />
                </span>
              </td>
              <td className="ad-num ad-numcell">{n(r.visitors)}</td>
              <td className="ad-num">{n(r.pageviews)}</td>
              <td className="ad-num">{r.scrollDepth > 0 ? `${Math.round(r.scrollDepth)}%` : notYet}</td>
              <td className="ad-num">{r.timeOnPage > 0 ? formatDuration(r.timeOnPage) : notYet}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LiveBadge({ live }: { live: number }) {
  return (
    <span className="ad-an-live" data-live={live > 0 ? "on" : "off"} role="status">
      <span className="admin-live-dot" aria-hidden="true" />
      {live > 0 ? `${n(live)} current visitor${live === 1 ? "" : "s"}` : "Nobody on the site right now"}
    </span>
  );
}

function Traffic({ stats, range }: { stats: TrafficStats; range: TrafficRange }) {
  const t: TrafficTotals = stats.totals;
  const p = stats.previous ?? undefined;
  const unit = stats.granularity === "month" ? "month" : "day";
  return (
    <>
      <div className="ad-an-kpis">
        <Kpis
          items={[
            { label: "Unique visitors", value: <CountUp value={t.visitors} />, sub: trend(t.visitors, p?.visitors) },
            { label: "Total visits", value: <CountUp value={t.visits} />, sub: trend(t.visits, p?.visits) },
            { label: "Total pageviews", value: <CountUp value={t.pageviews} />, sub: trend(t.pageviews, p?.pageviews) },
            { label: "Views per visit", value: oneDecimal(t.viewsPerVisit), sub: trend(t.viewsPerVisit, p?.viewsPerVisit) },
            { label: "Bounce rate", value: pct(t.bounceRate), sub: pointsTrend(t.bounceRate, p) },
            { label: "Visit duration", value: formatDuration(t.visitDuration), sub: trend(t.visitDuration, p?.visitDuration) },
          ]}
        />
      </div>

      <section className="ad-card">
        <div className="ad-panel-head">
          <h2 className="ad-h2">Visitors a {unit}</h2>
          <span className="ad-count">{RANGE_SPAN[range]}</span>
        </div>
        <div className="ad-an-daily">
          <Sparkbars values={stats.series.map((s) => s.visitors)} label={`Unique visitors a ${unit}, ${RANGE_SPAN[range].toLowerCase()}`} />
          {stats.series.length > 1 && (
            <div className="ad-an-axis" aria-hidden="true">
              <span>{stats.series[0].label}</span>
              <span>{stats.series[stats.series.length - 1].label}</span>
            </div>
          )}
        </div>
      </section>

      <div className="ad-grid-2 ad-an-grid">
        <TabbedPanel
          title="Top sources"
          tabs={[
            { key: "sources", label: "Sources" },
            { key: "channels", label: "Channels" },
            { key: "hostnames", label: "Hostnames" },
          ]}
          panels={{
            sources: <Rank rows={shared(stats.sources)} cols={["Source", "Visitors"]} />,
            channels: <Rank rows={shared(stats.channels)} cols={["Channel", "Visitors"]} />,
            hostnames: <Rank rows={shared(stats.hostnames)} cols={["Hostname", "Visitors"]} />,
          }}
        />
        <TabbedPanel
          title="Pages"
          tabs={[
            { key: "top", label: "Top pages" },
            { key: "entry", label: "Entry pages" },
            { key: "exit", label: "Exit pages" },
          ]}
          panels={{
            top: <PagesTable rows={stats.pages} />,
            entry: <Rank rows={visited(stats.entryPages)} cols={["Entry page", "Visitors"]} />,
            exit: <Rank rows={visited(stats.exitPages)} cols={["Exit page", "Visitors"]} />,
          }}
        />
        <TabbedPanel
          title="Locations"
          top={<WorldMap countries={stats.countries} />}
          tabs={[
            { key: "countries", label: "Countries" },
            { key: "regions", label: "Regions" },
            { key: "cities", label: "Cities" },
          ]}
          panels={{
            countries: (
              <Rank
                rows={stats.countries.slice(0, 10).map((c) => ({ label: c.label, visitors: c.visitors, note: pct(c.percentage), lead: flag(c.code) || undefined }))}
                cols={["Country", "Visitors"]}
              />
            ),
            regions: <Rank rows={shared(stats.regions)} cols={["Region", "Visitors"]} />,
            cities: <Rank rows={shared(stats.cities)} cols={["City", "Visitors"]} />,
          }}
        />
        <TabbedPanel
          title="Devices"
          tabs={[
            { key: "browsers", label: "Browsers" },
            { key: "os", label: "Operating systems" },
            { key: "screens", label: "Screen sizes" },
          ]}
          panels={{
            browsers: (
              <VersionSwap
                main={<Rank rows={shared(stats.browsers)} cols={["Browser", "Visitors"]} />}
                versions={<Rank rows={shared(stats.browserVersions)} cols={["Browser version", "Visitors"]} />}
              />
            ),
            os: (
              <VersionSwap
                main={<Rank rows={shared(stats.os)} cols={["Operating system", "Visitors"]} />}
                versions={<Rank rows={shared(stats.osVersions)} cols={["Version", "Visitors"]} />}
              />
            ),
            screens: <Rank rows={shared(stats.devices)} cols={["Screen size", "Visitors"]} />,
          }}
        />
      </div>

      <section className="ad-card">
        <div className="ad-panel-head">
          <h2 className="ad-h2">Goals</h2>
          <span className="ad-count">Visitors, times, share of all</span>
        </div>
        <Rank
          rows={stats.goals.map((g) => ({ label: g.label, visitors: g.visitors, note: `${n(g.events)} times, ${pct(g.conversionRate)}` }))}
          cols={["Goal", "Visitors"]}
        />
      </section>
    </>
  );
}

export default async function AdminAnalyticsPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  if (!(await staffPage())) return null;
  const range = parseTrafficRange((await searchParams).range);
  const configured = plausibleStatsConfigured();
  const [traffic, people] = await Promise.all([configured ? getTrafficStats(range) : Promise.resolve(null), getPeopleStats()]);

  return (
    <div className="ad-page" data-section="analytics">
      <div className="ad-hero">
        <div>
          <p className="ad-kicker"><b>Analytics</b></p>
          <h1 className="ad-h1">Who is visiting, and what they do.</h1>
          <p className="ad-note">Traffic comes from Plausible. Sign-ups and enquiries are read live from the database.</p>
        </div>
      </div>

      <section className="ad-an-section" aria-labelledby="an-traffic">
        <div className="ad-an-head">
          <h2 className="ad-h2" id="an-traffic">Traffic</h2>
          {traffic && traffic.live !== null && <LiveBadge live={traffic.live} />}
          {configured && (
            <nav className="ad-pills" aria-label="Traffic period">
              {TRAFFIC_RANGES.map((r) => (
                <Link key={r} href={r === "30d" ? "/admin/analytics" : `/admin/analytics?range=${r}`} className="ad-pill" aria-current={r === range ? "page" : undefined} scroll={false}>
                  {RANGE_WORDS[r]}
                </Link>
              ))}
            </nav>
          )}
        </div>
        {traffic ? (
          <Traffic stats={traffic} range={range} />
        ) : (
          <section className="ad-card ad-an-off">
            <div className="ad-panel-head">
              <h2 className="ad-h2">{configured ? "No answer from Plausible" : "Not connected"}</h2>
            </div>
            <p className="ad-note">
              {configured
                ? "Plausible did not answer. Try the refresh button."
                : "Traffic needs a Plausible account on the Business plan. Add PLAUSIBLE_API_KEY and NEXT_PUBLIC_PLAUSIBLE_DOMAIN to the Vercel environment and this panel fills in."}
            </p>
          </section>
        )}
      </section>

      <section className="ad-an-section" aria-labelledby="an-people">
        <div className="ad-an-head">
          <h2 className="ad-h2" id="an-people">People</h2>
          <span className="ad-count">Read live, test accounts left out</span>
        </div>
        <div className="ad-an-kpis">
          <Kpis
            items={[
              { label: "Sign-ups, last 30 days", value: <CountUp value={people.signUps.last30} />, sub: "New accounts, pupils and staff left out" },
              { label: "Sign-ups, all time", value: <CountUp value={people.signUps.allTime} /> },
              { label: "Pupils", value: <CountUp value={people.pupils} />, sub: "Accounts schools have made" },
              { label: "School enquiries, 30 days", value: <CountUp value={people.enquiries.last30} />, sub: `${n(people.enquiries.allTime)} all time` },
              {
                label: "Enquiries waiting",
                value: <CountUp value={people.enquiries.waiting} />,
                tone: people.enquiries.waiting > 0 ? "warn" : undefined,
                sub: people.enquiries.waiting > 0 ? <Link href="/admin/schools">Answer them on Schools</Link> : "Nobody waiting",
              },
            ]}
          />
        </div>
        <section className="ad-card">
          <div className="ad-panel-head">
            <h2 className="ad-h2">Sign-ups a week</h2>
            <span className="ad-count">Last 12 weeks, this week on the right</span>
          </div>
          <div className="ad-an-daily">
            <Sparkbars values={people.signUps.series} label="Sign-ups a week, last 12 weeks" />
          </div>
        </section>
      </section>
    </div>
  );
}
