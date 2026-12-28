"use client";

/* Microsoft Edge (Windows 11, 2025/2026 look), small: tabs in the title
 * bar, Back, Forward and Refresh, the address bar, a favourites bar, the
 * PDF viewer for files on this PC, and Northfield's own HR site with a
 * file upload. Pages come from edgeController's PAGES. */

import "./edge.css";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useSim } from "../ctx";
import { Frame } from "../Frame";
import { findByPath } from "../fs";
import { BrowserGlyph } from "../icons";
import type { Win } from "../wm";
import { readPdf } from "../word/file";
import { DocPages } from "../word/PrintView";
import { readPaper } from "./paper";
import { PaperPdf, PaperPhoto } from "./PaperView";
import { HrBook } from "./HrBook";
import { FAVOURITES, HR_BOOK, HR_HOLIDAY, HR_HOME, NEW_TAB, PAGES, pageTitle, pathFromUrl } from "./edgeController";
import { CloudPage } from "./CloudPage";
import { CourierSite, HopwellMark } from "./courier/CourierSite";
import { isCourierUrl } from "./courier/courierData";
import { AgencySite, FernleyMark, JobsSite, RolewaysMark } from "./jobs/JobsSite";
import { isAgencyUrl, isJobsUrl } from "./jobs/jobsData";
import { FakeSignIn, HrSignIn } from "./secure/SecurePages";
import { isHrSignIn, isLookalike } from "./secure/secureData";
import { OD_HOST, SP_HOST, pathForUrl } from "../cloud";
import type { EdgeState, EdgeTab } from "./state";

const I = {
  back: (s = 16) => (
    <svg width={s} height={s} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M13.5 8h-11M7 3.5 2.5 8 7 12.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  fwd: (s = 16) => (
    <svg width={s} height={s} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2.5 8h11M9 3.5 13.5 8 9 12.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  refresh: (s = 16) => (
    <svg width={s} height={s} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.5v3h-3" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  lock: (s = 14) => (
    <svg width={s} height={s} viewBox="0 0 16 16" aria-hidden="true">
      <rect x="3.5" y="7" width="9" height="6.5" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  ),
  file: (s = 14) => (
    <svg width={s} height={s} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4 1.5h5l3.5 3.5v9.5H4z M9 1.5V5h3.5" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
    </svg>
  ),
  plus: (s = 14) => (
    <svg width={s} height={s} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M8 2.5v11M2.5 8h11" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  ),
  x: (s = 10) => (
    <svg width={s} height={s} viewBox="0 0 10 10" aria-hidden="true">
      <path d="M1.5 1.5l7 7M8.5 1.5l-7 7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  ),
  star: (s = 16) => (
    <svg width={s} height={s} viewBox="0 0 16 16" aria-hidden="true">
      <path d="m8 2 1.8 3.8 4.2.5-3.1 2.9.8 4.1L8 11.3l-3.7 2 .8-4.1L2 6.3l4.2-.5z" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
    </svg>
  ),
  dots: (s = 16) => (
    <svg width={s} height={s} viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="3.5" cy="8" r="1.1" fill="currentColor" />
      <circle cx="8" cy="8" r="1.1" fill="currentColor" />
      <circle cx="12.5" cy="8" r="1.1" fill="currentColor" />
    </svg>
  ),
  tick: (s = 22) => (
    <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#107c10" />
      <path d="m7 12.5 3.2 3.2L17 9" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  pdf: (s = 16) => (
    <svg width={s} height={s} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 1.5h6.5L13 5v9.5H3z" fill="#fff" stroke="#c4314b" strokeWidth="1.1" />
      <rect x="1.5" y="7" width="9" height="5" rx="1" fill="#c4314b" />
      <text x="6" y="11" textAnchor="middle" fontSize="4" fontWeight="700" fill="#fff" fontFamily="Segoe UI, sans-serif">
        PDF
      </text>
    </svg>
  ),
  od: (s = 16) => (
    <svg width={s} height={s} viewBox="0 0 48 48" aria-hidden="true">
      <path d="M14 38h22.5a8.5 8.5 0 0 0 1.6-16.8A12 12 0 0 0 15.4 18 10 10 0 0 0 14 38z" fill="#0F6CBD" />
    </svg>
  ),
  sp: (s = 16) => (
    <svg width={s} height={s} viewBox="0 0 16 16" aria-hidden="true">
      <rect x="1" y="1" width="14" height="14" rx="3" fill="#03787C" />
      <text x="8" y="11.2" textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff" fontFamily="Segoe UI, sans-serif">
        S
      </text>
    </svg>
  ),
  nf: (s = 16) => (
    <svg width={s} height={s} viewBox="0 0 16 16" aria-hidden="true">
      <rect x="1" y="1" width="14" height="14" rx="3" fill="#1f4e79" />
      <text x="8" y="11.2" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#fff" fontFamily="Segoe UI, sans-serif">
        N
      </text>
    </svg>
  ),
};

const urlOf = (t: EdgeTab) => t.history[t.index];
const favicon = (url: string) => (pathFromUrl(url) ? I.pdf(16) : url.includes(OD_HOST) ? I.od(16) : url.includes(SP_HOST) ? I.sp(16) : isCourierUrl(url) ? <HopwellMark size={16} /> : isJobsUrl(url) ? <RolewaysMark size={16} /> : isAgencyUrl(url) ? <FernleyMark size={16} /> : url.includes("northfieldsupplies") ? I.nf(16) : <BrowserGlyph size={16} />);

/** The page area. Every tab and every page shares this one scrolling box,
 * so a new tab or page starts at its top, not at wherever the last one had
 * been scrolled to (a PDF opened at its bottom looked blank). */
function EdgeView({ tabId, url, children }: { tabId: string; url: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (ref.current) ref.current.scrollTop = 0;
  }, [tabId, url]);
  return (
    <div className="eg-view" ref={ref} data-sim="edge.page" data-url={url}>
      {children}
    </div>
  );
}

export function Edge({ win }: { win: Win }) {
  const { ctl, s, toDesign } = useSim();
  const e = s.apps[win.id] as EdgeState | undefined;
  if (!e || e.kind !== "edge") return null;
  const tabMenu = (i: number) => (x: React.MouseEvent) => {
    x.preventDefault();
    x.stopPropagation();
    const p = toDesign(x.clientX, x.clientY);
    const one = e.tabs.length < 2;
    ctl.openMenu({
      name: "edge.tab",
      x: p.x,
      y: p.y,
      items: [
        { id: "edgeTab.new", label: "New tab to the right", run: () => ctl.edge.addTab(id) },
        { id: "edgeTab.reload", label: "Refresh", shortcut: "Ctrl+R", run: () => (ctl.edge.switchTab(id, i), ctl.edge.refresh(id)) },
        { id: "edgeTab.duplicate", label: "Duplicate tab", run: () => ctl.edge.duplicateTab(id, i) },
        { id: "edgeTab.move", label: "Move tab to new window", disabled: one, run: () => ctl.edge.moveTabToNewWindow(id, i) },
        { id: "s1", sep: true },
        { id: "edgeTab.close", label: "Close tab", shortcut: "Ctrl+W", run: () => ctl.edge.closeTab(id, i) },
      ],
    });
  };
  const id = win.id;
  const ed = ctl.edge;
  const t = e.tabs[e.active];
  const url = urlOf(t);
  return (
    <Frame
      win={win}
      className="eg-win"
      blocked={false}
      bar={(drag, caps) => (
        <div className="eg-titlebar" onPointerDown={drag.onPointerDown} onDoubleClick={drag.onDoubleClick}>
          <div className="eg-tabs" onPointerDown={(x) => x.stopPropagation()} onDoubleClick={(x) => x.stopPropagation()}>
            {e.tabs.map((tb, i) => (
              <div key={tb.id} className="eg-tab" data-on={i === e.active || undefined} data-sim={`edge.tab.${i}`} onPointerDown={(x) => x.button === 0 && ed.switchTab(id, i)} onContextMenu={tabMenu(i)}>
                <span className="eg-tab-ico">{favicon(urlOf(tb))}</span>
                <span className="eg-tab-t">{pageTitle(urlOf(tb))}</span>
                <button
                  className="eg-tab-x"
                  aria-label="Close tab"
                  data-sim={`edge.tabClose.${i}`}
                  onPointerDown={(x) => x.stopPropagation()}
                  onClick={(x) => {
                    x.stopPropagation();
                    ed.closeTab(id, i);
                  }}
                >
                  {I.x(9)}
                </button>
              </div>
            ))}
            <button className="eg-newtab" aria-label="New tab" data-sim="edge.newTab" onClick={() => ed.addTab(id)}>
              {I.plus(14)}
            </button>
          </div>
          {caps}
        </div>
      )}
    >
      <div className="eg" data-win-id={id}>
        <div className="eg-toolbar">
          <button className="eg-btn" aria-label="Back" title="Back" data-sim="edge.back" disabled={t.index === 0} onClick={() => ed.go(id, -1)}>
            {I.back()}
          </button>
          <button className="eg-btn" aria-label="Forward" title="Forward" data-sim="edge.forward" disabled={t.index >= t.history.length - 1} onClick={() => ed.go(id, 1)}>
            {I.fwd()}
          </button>
          <button className="eg-btn" aria-label="Refresh" title="Refresh" data-sim="edge.refresh" onClick={() => ed.refresh(id)}>
            {I.refresh()}
          </button>
          <AddressBar id={id} tab={t} />
          <button className="eg-btn" aria-label="Add this page to favourites" title="Add this page to favourites" onClick={() => ctl.info("pinStart")}>
            {I.star()}
          </button>
          <span className="eg-avatar" title="Work profile: Jordan Miles">
            JM
          </span>
          <button className="eg-btn" aria-label="Settings and more" title="Settings and more" onClick={() => ctl.info("openWithOther")}>
            {I.dots()}
          </button>
        </div>
        <div className="eg-favs">
          {FAVOURITES.map((f) => (
            <button key={f.url} className="eg-fav" data-sim={`edge.fav.${f.label}`} onClick={() => ed.navigate(id, f.url)}>
              {favicon(f.url)} {f.label}
            </button>
          ))}
        </div>
        <EdgeView tabId={t.id} url={url}>
          <PageView id={id} tab={t} url={url} />
        </EdgeView>
      </div>
    </Frame>
  );
}

function AddressBar({ id, tab }: { id: string; tab: EdgeTab }) {
  const { ctl } = useSim();
  const url = urlOf(tab);
  const [text, setText] = useState<string | null>(null);
  useEffect(() => setText(null), [url]);
  const shown = text ?? (url === NEW_TAB ? "" : url);
  const secure = url.startsWith("https://");
  return (
    <div className="eg-address" data-focus={text !== null || undefined}>
      <span className="eg-addr-ico">{secure ? I.lock() : pathFromUrl(url) ? I.file() : null}</span>
      <input
        className="eg-field"
        data-sim="edge.address"
        aria-label="Address and search bar"
        placeholder="Search or enter web address"
        value={shown}
        spellCheck={false}
        onFocus={(x) => {
          setText(shown);
          x.currentTarget.select();
        }}
        onBlur={() => setText(null)}
        onChange={(x) => setText(x.target.value)}
        onKeyDown={(x) => {
          x.stopPropagation();
          if (x.key === "Enter") {
            ctl.edge.navigate(id, text ?? shown);
            (x.target as HTMLInputElement).blur();
          }
          if (x.key === "Escape") {
            setText(null);
            (x.target as HTMLInputElement).blur();
          }
        }}
      />
    </div>
  );
}

function PageView({ id, tab, url }: { id: string; tab: EdgeTab; url: string }) {
  const page = PAGES[url];
  if (page?.kind === "newtab") return <NewTab id={id} />;
  if (page?.kind === "hrHome") return <HrHome id={id} />;
  if (page?.kind === "hrHoliday") return <HrHoliday id={id} tab={tab} />;
  if (page?.kind === "hrBook")
    return (
      <HrChrome id={id} here="book">
        <HrBook id={id} tab={tab} />
      </HrChrome>
    );
  if (pathForUrl(url)) return <CloudPage id={id} tab={tab} url={url} />;
  if (isCourierUrl(url)) return <CourierSite id={id} tab={tab} url={url} />;
  if (isJobsUrl(url)) return <JobsSite id={id} tab={tab} url={url} />;
  if (isAgencyUrl(url)) return <AgencySite id={id} url={url} />;
  if (isHrSignIn(url)) return <HrSignIn id={id} />;
  if (isLookalike(url)) return <FakeSignIn id={id} tab={tab} />;
  const path = pathFromUrl(url);
  if (path) return <FileView path={path} />;
  return (
    <div className="eg-msgpage" data-sim="edge.offline">
      <h1>This page can&apos;t be reached</h1>
      <p>The practice computer only reaches Northfield&apos;s own sites, such as the HR site in your favourites.</p>
    </div>
  );
}

function NewTab({ id }: { id: string }) {
  const { ctl } = useSim();
  const [q, setQ] = useState("");
  return (
    <div className="eg-newtabpage">
      <div className="eg-search">
        <input
          className="eg-field"
          placeholder="Search the web"
          value={q}
          spellCheck={false}
          onChange={(x) => setQ(x.target.value)}
          onKeyDown={(x) => {
            x.stopPropagation();
            if (x.key === "Enter" && q.trim()) ctl.edge.navigate(id, q);
          }}
        />
      </div>
      <div className="eg-quick">
        {FAVOURITES.map((f) => (
          <button key={f.url} className="eg-quicklink" data-sim={`edge.quick.${f.label}`} onClick={() => ctl.edge.navigate(id, f.url)}>
            <span className="eg-quick-ico">{f.url.includes(OD_HOST) ? I.od(26) : f.url.includes(SP_HOST) ? I.sp(26) : isCourierUrl(f.url) ? <HopwellMark size={26} /> : isJobsUrl(f.url) ? <RolewaysMark size={26} /> : isAgencyUrl(f.url) ? <FernleyMark size={26} /> : I.nf(26)}</span>
            <span>{f.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function HrChrome({ id, children, here }: { id: string; children: React.ReactNode; here: "home" | "holiday" | "book" }) {
  const { ctl } = useSim();
  return (
    <div className="eg-hr">
      <header className="eg-hr-top">
        <span className="eg-hr-brand">
          {I.nf(26)}
          <b>Northfield Supplies</b>
          <span>HR</span>
        </span>
        <nav>
          <button data-on={here === "home" || undefined} data-sim="edge.hr.nav.home" onClick={() => ctl.edge.navigate(id, HR_HOME)}>
            Home
          </button>
          <button data-on={here === "book" || undefined} data-sim="edge.hr.nav.book" onClick={() => ctl.edge.navigate(id, HR_BOOK)}>
            Time off
          </button>
          <button data-on={here === "holiday" || undefined} data-sim="edge.hr.nav.holiday" onClick={() => ctl.edge.navigate(id, HR_HOLIDAY)}>
            Holiday forms
          </button>
          <button onClick={() => ctl.info("properties")}>Payslips</button>
          <button onClick={() => ctl.info("properties")}>Policies</button>
        </nav>
        <span className="eg-hr-user">Jordan Miles</span>
      </header>
      <main className="eg-hr-main">{children}</main>
    </div>
  );
}

function HrHome({ id }: { id: string }) {
  const { ctl } = useSim();
  return (
    <HrChrome id={id} here="home">
      <h1>Hello, Jordan</h1>
      <p className="eg-hr-lead">Everything HR in one place. Your holiday, payslips and the staff handbook.</p>
      <div className="eg-hr-cards">
        <button className="eg-hr-card" data-sim="edge.hr.book" onClick={() => ctl.edge.navigate(id, HR_BOOK)}>
          <b>Book time off</b>
          <span>See the days you have left and who is off, then send a request to your manager.</span>
        </button>
        <button className="eg-hr-card" data-sim="edge.hr.holiday" onClick={() => ctl.edge.navigate(id, HR_HOLIDAY)}>
          <b>Upload a holiday form</b>
          <span>Upload your completed holiday request form. Your manager approves it here.</span>
        </button>
        <div className="eg-hr-card" data-dim>
          <b>Payslips</b>
          <span>Your payslips for the last two years.</span>
        </div>
        <div className="eg-hr-card" data-dim>
          <b>Staff handbook</b>
          <span>Policies, from sickness to expenses.</span>
        </div>
      </div>
    </HrChrome>
  );
}

function HrHoliday({ id, tab }: { id: string; tab: EdgeTab }) {
  const { ctl } = useSim();
  const ed = ctl.edge;
  const u = tab.upload;
  if (u.sent)
    return (
      <HrChrome id={id} here="holiday">
        <div className="eg-hr-receipt" data-sim="edge.upload.receipt">
          {I.tick(30)}
          <div>
            <h1>Request received</h1>
            <p>
              Reference <b data-sim="edge.upload.ref">{u.sent.ref}</b>
            </p>
            <p>
              File: <b>{u.sent.name}</b>
            </p>
            <p>Emma Clarke in HR will email you once your manager has approved it.</p>
            <button className="eg-hr-btn eg-hr-btn2" data-sim="edge.upload.another" onClick={() => ed.another(id)}>
              Upload another form
            </button>
          </div>
        </div>
      </HrChrome>
    );
  return (
    <HrChrome id={id} here="holiday">
      <h1>Upload a holiday request</h1>
      <p className="eg-hr-lead">Fill in the holiday request form, save it as a PDF, then upload it here. HR keeps the PDF on your record.</p>
      <div className="eg-hr-form" data-sim="edge.upload.form">
        <label className="eg-hr-label">Completed form</label>
        <div className="eg-hr-file">
          <button className="eg-hr-choose" data-sim="edge.upload.choose" onClick={() => ed.chooseFile(id)}>
            Choose file
          </button>
          <span className="eg-hr-fname" data-sim="edge.upload.name">
            {u.name ?? "No file chosen"}
          </span>
          {u.name && (
            <button className="eg-hr-remove" aria-label="Remove file" data-sim="edge.upload.remove" onClick={() => ed.removeFile(id)}>
              {I.x(9)}
            </button>
          )}
        </div>
        <label className="eg-hr-label" htmlFor={`${id}-note`}>
          Note for HR (optional)
        </label>
        <textarea id={`${id}-note`} className="eg-field eg-hr-note" data-sim="edge.upload.note" value={u.note} onChange={(x) => ed.setNote(id, x.target.value)} onKeyDown={(x) => x.stopPropagation()} />
        {u.error && (
          <p className="eg-hr-error" role="alert">
            {u.error}
          </p>
        )}
        <button className="eg-hr-btn" data-sim="edge.upload.submit" onClick={() => ed.submit(id)}>
          Submit
        </button>
      </div>
    </HrChrome>
  );
}

/** A file from this PC: a PDF in Edge's viewer, or Edge's own message. */
function FileView({ path }: { path: string }) {
  const { s } = useSim();
  const [pages, setPages] = useState(1);
  const n = findByPath(s.fs, path);
  const name = path.split("/").pop() ?? path;
  if (!n || n.kind !== "file")
    return (
      <div className="eg-msgpage" data-sim="edge.fileMissing">
        <h1>Your file couldn&apos;t be accessed</h1>
        <p>It may have been moved, edited or deleted.</p>
      </div>
    );
  const pdf = readPdf(n.content);
  const paper = readPaper(n.content);
  const isPdf = name.toLowerCase().endsWith(".pdf");
  if (paper && !isPdf)
    return (
      <div className="eg-img" data-sim="edge.image">
        <PaperPhoto doc={paper} sim="edge.photo" />
      </div>
    );
  return (
    <div className="eg-pdf" data-sim="edge.pdf">
      <div className="eg-pdfbar">
        <span className="eg-pdf-name">{name}</span>
        <span className="eg-pdf-page" data-sim="edge.pdf.page">
          1 of {pages}
        </span>
        <span style={{ flex: 1 }} />
        <span className="eg-pdf-tools">Draw &nbsp; Highlight &nbsp; Erase</span>
      </div>
      <div className="eg-pdf-scroll">
        {paper ? (
          <PaperPdf doc={paper} sim="edge.pdf.paper" />
        ) : pdf ? (
          <DocPages doc={pdf.doc} scale={0.8} sim="edge.pdf.pages" onPages={setPages} />
        ) : isPdf && n.content ? (
          <div className="eg-pdf-plain">
            <pre>{n.content}</pre>
          </div>
        ) : (
          <div className="eg-pdf-plain">
            <p>
              <b>{name}</b>
            </p>
            <p>{isPdf ? "A PDF document." : "Edge can show PDFs, pictures and web pages. Open this file in its own app."}</p>
          </div>
        )}
      </div>
    </div>
  );
}
