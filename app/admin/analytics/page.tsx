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
  type RankRow,
  type TrafficRange,
  type TrafficStats,
  type TrafficTotals,
} from "@/app/lib/plausibleStats";
import { Kpis } from "../bits";
import CountUp from "../CountUp";
import Sparkbars from "../Sparkbars";

/* /admin/analytics: who is visiting the site and what they do there, for
 * marketing. Traffic comes from Plausible (dormant until PLAUSIBLE_API_KEY
 * is set); sign-ups and school enquiries are counted live from the
 * database. No money on this page, by design: it is not a sales report. */
export const dynamic = "force-dynamic";

const RANGE_WORDS: Record<TrafficRange, string> = { "7d": "7 days", "30d": "30 days", month: "This month", "12mo": "12 months" };
const RANGE_SPAN: Record<TrafficRange, string> = { "7d": "Last 7 days", "30d": "Last 30 days", month: "Since the 1st of this month", "12mo": "Last 12 months" };

const n = (v: number) => v.toLocaleString("en-GB");
const pct = (v: number) => `${Math.round(v * 10) / 10}%`;

/* "Up 12% on the period before", or nothing when there is no earlier figure. */
function trend(now: number, before: number | undefined): string | undefined {
  if (before === undefined) return undefined;
  const c = changePercent(now, before);
  if (c === null) return undefined;
  if (c === 0) return "Level with the period before";
  return `${c > 0 ? "Up" : "Down"} ${Math.abs(c)}% on the period before`;
}

function Rank({ rows, extra }: { rows: RankRow[]; extra?: (i: number) => string }) {
  if (rows.length === 0) return <p className="ad-an-empty">Nothing recorded in this period yet.</p>;
  const max = Math.max(1, ...rows.map((r) => r.visitors));
  return (
    <ol className="ad-rank">
      {rows.map((r, i) => (
        <li key={`${r.label}-${i}`}>
          <span className="ad-rank-label" title={r.label}>{r.label}</span>
          <span className="ad-rank-num">
            {n(r.visitors)}
            {extra && <small>{extra(i)}</small>}
          </span>
          <span className="ad-meter" aria-hidden="true">
            <i style={{ "--v": r.visitors / max } as CSSProperties} />
          </span>
        </li>
      ))}
    </ol>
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
            { label: "Visits", value: <CountUp value={t.visits} />, sub: trend(t.visits, p?.visits) },
            { label: "Page views", value: <CountUp value={t.pageviews} />, sub: trend(t.pageviews, p?.pageviews) },
            { label: "Average visit", value: formatDuration(t.visitDuration), sub: trend(t.visitDuration, p?.visitDuration) },
            { label: "Bounce rate", value: pct(t.bounceRate), sub: "Left after one page" },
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

      <div className="ad-grid-2">
        <section className="ad-card">
          <div className="ad-panel-head">
            <h2 className="ad-h2">Top pages</h2>
            <span className="ad-count">Visitors, then page views</span>
          </div>
          <Rank rows={stats.pages} extra={(i) => `${n(stats.pages[i].pageviews)} views`} />
        </section>
        <section className="ad-card">
          <div className="ad-panel-head">
            <h2 className="ad-h2">Where they came from</h2>
            <span className="ad-count">Visitors by source</span>
          </div>
          <Rank rows={stats.sources} />
        </section>
        <section className="ad-card">
          <div className="ad-panel-head">
            <h2 className="ad-h2">Goals</h2>
            <span className="ad-count">Visitors, times, share of all</span>
          </div>
          <Rank rows={stats.goals} extra={(i) => `${n(stats.goals[i].events)} times, ${pct(stats.goals[i].conversionRate)}`} />
        </section>
        <section className="ad-card">
          <div className="ad-panel-head">
            <h2 className="ad-h2">Devices and countries</h2>
            <span className="ad-count">Visitors</span>
          </div>
          <h3 className="ad-an-sub">Devices</h3>
          <Rank rows={stats.devices} />
          <h3 className="ad-an-sub">Countries</h3>
          <Rank rows={stats.countries} />
        </section>
      </div>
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
