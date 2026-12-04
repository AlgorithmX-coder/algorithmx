"use client";

import type { BrowserTab } from "../shell/Workstation";
import type { ToolCitation } from "./types";
import { faviconFor } from "./extras";
import "./source.css";

/* What a citation opens in its new Edge tab (T2). Three cases:
 * - a real page: the site's own frame (GOV.UK and legislation.gov.uk in
 *   their own design, any other publisher as a plain article page) with
 *   the title and whatever body text the caller passes;
 * - "missing": the site exists, the page does not, so the site's own
 *   "Page not found";
 * - "no-site": the address does not exist at all, so Edge's own
 *   "can't reach this page".
 * The surface carries no course wording; the body text is the caller's. */

export type SourceKind = "page" | "missing" | "no-site";

export function sourceKind(c: ToolCitation): SourceKind {
  if (!c.invented) return "page";
  return c.missing ?? "missing";
}

function host(url: string) {
  const m = url.match(/^https?:\/\/([^/]+)/);
  return m ? m[1] : url;
}

const isGovUk = (c: ToolCitation) => /(^|\.)gov\.uk$/.test(host(c.url)) && !/legislation\.gov\.uk$/.test(host(c.url));
const isLegislation = (c: ToolCitation) => /legislation\.gov\.uk$/.test(host(c.url));

/** The tab a citation opens in. */
export function sourceTab(c: ToolCitation): BrowserTab {
  const kind = sourceKind(c);
  const h = host(c.url);
  const title =
    kind === "no-site" ? h
    : kind === "missing" ? (isGovUk(c) ? "Page not found - GOV.UK" : isLegislation(c) ? "Page not found - legislation.gov.uk" : "Page not found")
    : isGovUk(c) ? `${c.title} - GOV.UK` : c.title;
  const icon = kind === "no-site" ? EDGE_PAGE_ICON : faviconFor(c.site);
  return { id: `src-${c.n}-${h}`, title, icon, url: c.url };
}

const EDGE_PAGE_ICON = `data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><path d='M4 1.5h5.5L13 5v9.5H4z' fill='#fff' stroke='#6b6b6b'/><path d='M9.5 1.5V5H13' fill='none' stroke='#6b6b6b'/></svg>")}`;

export function SourcePage({ citation, body = [], date }: { citation: ToolCitation; body?: string[]; date?: string }) {
  const kind = sourceKind(citation);
  if (kind === "no-site") return <EdgeCantReach url={citation.url} />;
  if (isGovUk(citation)) return <GovUk citation={citation} body={body} date={date} missing={kind === "missing"} />;
  if (isLegislation(citation)) return <Legislation citation={citation} body={body} missing={kind === "missing"} />;
  return <Publisher citation={citation} body={body} date={date} missing={kind === "missing"} />;
}

function EdgeCantReach({ url }: { url: string }) {
  const h = host(url);
  return (
    <div className="src-edge">
      <div className="src-edge-in">
        <svg className="src-edge-art" viewBox="0 0 96 96" aria-hidden>
          <rect x="18" y="14" width="60" height="72" rx="6" fill="#f3f3f3" stroke="#c8c8c8" strokeWidth="2" />
          <path d="M30 34h36M30 44h28M30 54h32" stroke="#c8c8c8" strokeWidth="3" strokeLinecap="round" />
          <circle cx="66" cy="66" r="15" fill="#fff" stroke="#8a8a8a" strokeWidth="2.5" />
          <path d="M60 60l12 12M72 60L60 72" stroke="#8a8a8a" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <h1>Hmmm&hellip; can&rsquo;t reach this page</h1>
        <p>Check if there is a typo in <b>{h}</b>.</p>
        <ul>
          <li>If spelling is correct, try running Windows Network Diagnostics.</li>
        </ul>
        <p className="code">DNS_PROBE_FINISHED_NXDOMAIN</p>
        <div className="src-edge-btns">
          <button type="button" className="src-edge-btn pri">Refresh</button>
        </div>
      </div>
    </div>
  );
}

function Crown() {
  return (
    <svg className="src-crown" viewBox="0 0 32 30" aria-hidden>
      <path d="M3 22h26l1.6-11-6 4.2L16 4.5l-8.6 10.7L1.4 11z" fill="currentColor" />
      <rect x="4" y="24.5" width="24" height="3" fill="currentColor" />
    </svg>
  );
}

function GovUk({ citation, body, date, missing }: { citation: ToolCitation; body: string[]; date?: string; missing: boolean }) {
  return (
    <div className="src-gov">
      <header className="src-gov-head">
        <div className="src-gov-w">
          <span className="src-gov-logo"><Crown />GOV.UK</span>
          <span className="src-gov-menu">Menu <span aria-hidden>&#9662;</span></span>
        </div>
      </header>
      <div className="src-gov-bar" />
      <main className="src-gov-w src-gov-main">
        {missing ? (
          <>
            <h1>Page not found</h1>
            <p>If you entered a web address, check it is correct.</p>
            <p>You can <u>browse from the homepage</u> or use the search box above to find the information you need.</p>
          </>
        ) : (
          <>
            <div className="src-gov-crumb"><u>Home</u> <span>&rsaquo;</span> <u>Business and self-employed</u></div>
            <h1>{citation.title}</h1>
            {date && <p className="src-gov-meta">Last updated {date}</p>}
            {body.map((t, i) => <p key={i}>{t}</p>)}
          </>
        )}
      </main>
    </div>
  );
}

function Legislation({ citation, body, missing }: { citation: ToolCitation; body: string[]; missing: boolean }) {
  return (
    <div className="src-leg">
      <header className="src-leg-head">
        <span className="src-leg-logo"><Crown /><span><b>legislation</b>.gov.uk</span></span>
        <span className="src-leg-nav"><u>Home</u><u>Browse Legislation</u><u>New Legislation</u><u>Changes To Legislation</u><u>Search Legislation</u></span>
      </header>
      <main className="src-leg-main">
        {missing ? (
          <>
            <h1>Page Not Found</h1>
            <p>Sorry, we could not find the page you were looking for. It may have been moved or no longer exists.</p>
          </>
        ) : (
          <>
            <h1>{citation.title}</h1>
            {body.map((t, i) => <p key={i}>{t}</p>)}
          </>
        )}
      </main>
    </div>
  );
}

function Publisher({ citation, body, date, missing }: { citation: ToolCitation; body: string[]; date?: string; missing: boolean }) {
  const name = citation.site.replace(/^www\./, "");
  return (
    <div className="src-pub">
      <header className="src-pub-head">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={faviconFor(citation.site)} alt="" />
        <b>{name}</b>
        <span className="src-pub-nav"><u>About</u><u>Resources</u><u>News</u><u>Contact</u></span>
      </header>
      <main className="src-pub-main">
        {missing ? (
          <div className="src-pub-404">
            <div className="big">404</div>
            <h1>Page not found</h1>
            <p>Sorry, we can&rsquo;t find the page you&rsquo;re looking for. It may have been moved, or the address may be wrong.</p>
            <button type="button" className="src-pub-btn">Back to the homepage</button>
          </div>
        ) : (
          <article>
            <h1>{citation.title}</h1>
            {date && <p className="src-pub-meta">{date}</p>}
            {body.map((t, i) => <p key={i}>{t}</p>)}
          </article>
        )}
      </main>
    </div>
  );
}
