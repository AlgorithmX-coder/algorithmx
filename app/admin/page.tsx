import { staffPage } from "@/app/lib/staffPage";
import Link from "next/link";
import type { CSSProperties } from "react";
import { auth } from "@/app/lib/auth";
import { getOverview, type Section } from "./overviewData";
import { firstNameFor } from "./greeting";
import { myName } from "./me";
import { SchoolIcon, FirmIcon, IndividualsIcon, ArrowIcon } from "./icons";
import CountUp from "./CountUp";
import Sparkbars from "./Sparkbars";

/* /admin: the overview. Three segment tiles with live counts and a
 * twelve-week sign-up trend each (schools include every other learning
 * group since 2026-12-04: one package, one segment), the last few sign-ups across every
 * segment, and the short list of things that are waiting on a person.
 * All of it from createdAt and a handful of counts - see overviewData. */
export const dynamic = "force-dynamic";

const TILES: { section: Section; href: string; label: string; note: string; Icon: typeof SchoolIcon }[] = [
  { section: "schools", href: "/admin/schools", label: "Schools", note: "Schools, clubs and learning groups", Icon: SchoolIcon },
  { section: "firms", href: "/admin/firms", label: "Firms", note: "Cyber Secured seats and trials", Icon: FirmIcon },
  { section: "individuals", href: "/admin/individuals", label: "Individuals", note: "Direct course sign-ups", Icon: IndividualsIcon },
];

function ago(d: Date, now: number): string {
  const s = Math.max(0, Math.round((now - d.getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.round(h / 24);
  if (days < 14) return `${days}d ago`;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export default async function AdminIndexPage() {
  if (!(await staffPage())) return null;
  const session = await auth();
  /* Read from the database, not the session, so a rename from the sidebar
   * shows here at once. firstNameFor skips titles such as "Miss". */
  const [name, data] = await Promise.all([session?.user?.id ? myName(session.user.id) : Promise.resolve(null), getOverview()]);
  const now = Date.now();

  const london = new Date(now);
  const hour = Number(london.toLocaleString("en-GB", { hour: "numeric", hour12: false, timeZone: "Europe/London" }));
  const greeting = hour < 5 ? "Still up" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const first = firstNameFor(name);
  const today = london.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/London" });
  const total = Object.values(data.counts).reduce((a, b) => a + b, 0);
  const thisMonth = Object.values(data.series).reduce((a, s) => a + s.slice(-4).reduce((x, y) => x + y, 0), 0);
  const waiting = data.attention.length;
  const share = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

  return (
    <div className="ad-page" data-section="overview">
      <div className="ad-hero">
        <div>
          <p className="ad-kicker"><b>Mission control</b> &middot; {today}</p>
          <h1 className="ad-h1">{greeting}, {first}.</h1>
          <p className="ad-note">Every number here is read live.</p>
        </div>
        {/* The three numbers the day starts with, from the same data the
            tiles and lists below are drawn from. */}
        <dl className="ad-readout">
          <div>
            <dt>Customer{total === 1 ? "" : "s"}, three segments</dt>
            <dd><CountUp value={total} /></dd>
          </div>
          <div>
            <dt>New, last four weeks</dt>
            <dd>+<CountUp value={thisMonth} /></dd>
          </div>
          <div data-tone={waiting > 0 ? "warn" : "ok"}>
            <dt>Needs attention</dt>
            <dd><CountUp value={waiting} /></dd>
          </div>
        </dl>
      </div>

      {/* Every customer on one bar, split by segment. */}
      <div
        className="ad-segbar"
        role="img"
        aria-label={`Customers by segment: ${TILES.map((t) => `${data.counts[t.section]} ${t.label.toLowerCase()}`).join(", ")}`}
      >
        {TILES.map((t) => (
          <span key={t.section} className={t.section} style={{ "--n": data.counts[t.section] } as CSSProperties} />
        ))}
      </div>

      <div className="ad-tiles">
        {TILES.map((t) => {
          const series = data.series[t.section];
          const last4 = series.slice(-4).reduce((a, b) => a + b, 0);
          return (
            <Link key={t.href} href={t.href} className={`ad-tile ${t.section}`}>
              <span className="ad-tile-top">
                <span className="ad-tile-icon"><t.Icon /></span>
                <span className="ad-tile-arrow"><ArrowIcon /></span>
              </span>
              <span className="ad-tile-count"><CountUp value={data.counts[t.section]} /></span>
              <span className="ad-tile-label">{t.label}<span className="ad-tile-share">{share(data.counts[t.section])}%</span></span>
              <span className="ad-tile-note">{t.note}</span>
              <span className="ad-tile-foot">
                <Sparkbars values={series} label={`${t.label} sign-ups, last 12 weeks`} />
                <span className="ad-tile-trend"><b>+{last4}</b> 4 wks</span>
              </span>
            </Link>
          );
        })}
      </div>

      <div className="ad-grid-2">
        {/* First, because it is the only list here with somebody waiting at
            the other end of it. */}
        <section className="ad-card">
          <div className="ad-panel-head">
            <h2 className="ad-h2">Needs attention {waiting > 0 && <span className="ad-n" data-tone="warn">{waiting}</span>}</h2>
            <span className="ad-count">{waiting === 0 ? "Nothing waiting" : `${waiting} item${waiting === 1 ? "" : "s"}`}</span>
          </div>
          {waiting > 0 ? (
            <div className="ad-attn">
              {data.attention.map((a) => (
                <Link key={a.key} href={a.href} className={`ad-attn-item ${a.tone}`}>
                  <span className="ad-attn-dot" aria-hidden="true" />
                  <span className="ad-attn-main"><b>{a.title}</b><small>{a.sub}</small></span>
                  <span className="ad-attn-go">{a.go} &rarr;</span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="ad-clear"><span className="ad-attn-dot" aria-hidden="true" />All clear. No enquiries waiting, no trials about to end, nothing closed.</div>
          )}
        </section>

        <section className="ad-card">
          <div className="ad-panel-head">
            <h2 className="ad-h2">Recent</h2>
            <span className="ad-count">Newest sign-ups, every segment</span>
          </div>
          <div className="ad-feed">
            {data.recent.map((r) => (
              <Link key={r.key} href={r.href} className={`ad-feed-item ${r.section}`}>
                <span className="ad-feed-avatar" aria-hidden="true">{r.name.trim().charAt(0).toUpperCase() || "?"}</span>
                <span className="ad-feed-main"><b>{r.name}</b><small>{r.sub}</small></span>
                <span className="ad-feed-side">
                  <span className="ad-feed-tag">{r.tag}</span>
                  <span className="ad-feed-when">{ago(r.at, now)}</span>
                </span>
              </Link>
            ))}
            {data.recent.length === 0 && <div className="ad-clear">Nobody has signed up yet.</div>}
          </div>
        </section>
      </div>
    </div>
  );
}
