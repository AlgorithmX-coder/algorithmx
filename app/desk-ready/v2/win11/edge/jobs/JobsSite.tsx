"use client";

/* Two invented websites in Edge for Module 13. Roleways, a jobs site:
 * search, filters, adverts, Apply with your CV, Report this job and your
 * profile. Fernley Recruitment, an agency's test page: a typing test and an
 * Excel test with a countdown that never fails anyone. Neither copies a
 * real site. State lives in ctl.edge.jobs and s.web.jobs (jobsController). */

import "./jobs.css";
import { useEffect, useState, type ReactNode } from "react";
import { useSim } from "../../ctx";
import { emptyJobs } from "../../web/webState";
import type { EdgeTab } from "../state";
import {
  EXCEL_MINUTES,
  EXCEL_SAVE_NAME,
  EXCEL_TASKS,
  FR_EXCEL,
  FR_TESTS,
  FR_TYPING,
  JOB_TYPES,
  MILES,
  PASSAGE,
  PASS_MARK,
  REPORT_REASONS,
  RW_HOME,
  RW_PROFILE,
  agencyRoute,
  applyUrl,
  countdown,
  jobById,
  jobUrl,
  jobsRoute,
  reportUrl,
  search,
  type Job,
} from "./jobsData";

const stop = (x: React.KeyboardEvent) => x.stopPropagation();

/** Roleways' mark: a plum tile with an amber path that turns upward. Invented. */
export function RolewaysMark({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="9" fill="#4a2370" />
      <path d="M8 23 L14 17 L18 20 L24 10" fill="none" stroke="#f5b041" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="24" cy="10" r="2.6" fill="#f5b041" />
    </svg>
  );
}

/** Fernley Recruitment's mark: a green shield with an F. Invented. */
export function FernleyMark({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 2 L28 6 V15 C28 23 22.5 28 16 30 C9.5 28 4 23 4 15 V6 Z" fill="#2f5d50" />
      <path d="M12 9 H21 M12 9 V23 M12 15.5 H19" stroke="#f3efe4" strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/* ═════════════════════════ Roleways ═════════════════════════ */

/** The search this tab last showed, so a confirmation page can lead back to it. */
const lastResults = (tab: EdgeTab) => tab.history.slice(0, tab.index + 1).reverse().find((u) => jobsRoute(u)?.page === "results");

function Onward({ id, back }: { id: string; back?: string }) {
  const { ctl } = useSim();
  return (
    <p className="rw-actions">
      {back && (
        <button className="rw-btn" data-sim="jobs.toResults" onClick={() => ctl.edge.navigate(id, back)}>
          Back to your results
        </button>
      )}
      <button className="rw-btn2" onClick={() => ctl.edge.navigate(id, RW_HOME)}>
        Back to Find jobs
      </button>
    </p>
  );
}

export function JobsSite({ id, tab, url }: { id: string; tab: EdgeTab; url: string }) {
  const r = jobsRoute(url);
  if (!r) return null;
  const j = r.job ? jobById(r.job) : undefined;
  if (r.page === "results") return <Results id={id} url={url} />;
  if (r.page === "job" && j) return <Advert id={id} job={j} />;
  if (r.page === "apply" && j) return <Apply id={id} tab={tab} job={j} />;
  if (r.page === "applied" && j) return <Applied id={id} job={j} back={lastResults(tab)} />;
  if (r.page === "report" && j) return <Report id={id} job={j} />;
  if (r.page === "reported" && j) return <Reported id={id} job={j} back={lastResults(tab)} />;
  if (r.page === "profile") return <Profile id={id} />;
  if (r.page !== "home")
    return (
      <Chrome id={id}>
        <div className="rw-card rw-gone">
          <h1>This job is no longer here</h1>
          <p>It may have been filled or taken down. Search again for others like it.</p>
        </div>
      </Chrome>
    );
  return <Home id={id} />;
}

function Chrome({ id, children, here }: { id: string; children: ReactNode; here?: "find" | "profile" }) {
  const { ctl } = useSim();
  return (
    <div className="rw">
      <header className="rw-top">
        <button className="rw-logo" data-sim="jobs.home" onClick={() => ctl.edge.navigate(id, RW_HOME)} aria-label="Roleways home">
          <RolewaysMark size={26} />
          <b>Roleways</b>
        </button>
        <nav className="rw-nav">
          <button data-on={here === "find" || undefined} data-sim="jobs.nav.find" onClick={() => ctl.edge.navigate(id, RW_HOME)}>
            Find jobs
          </button>
          <button data-on={here === "profile" || undefined} data-sim="jobs.nav.profile" onClick={() => ctl.edge.navigate(id, RW_PROFILE)}>
            Your profile
          </button>
        </nav>
        <span className="rw-me" title="Signed in as Jordan Miles">
          <span className="rw-av">JM</span>
          Jordan Miles
        </span>
      </header>
      <main className="rw-main">{children}</main>
      <footer className="rw-foot">Roleways. Employers never ask you to pay to apply. Something wrong with an advert? Use Report this job.</footer>
    </div>
  );
}

function SearchBar({ id, big }: { id: string; big?: boolean }) {
  const { ctl } = useSim();
  const c = ctl.edge.jobs.view(id);
  if (!c) return null;
  const go = () => ctl.edge.jobs.find(id);
  return (
    <form
      className="rw-search"
      data-big={big || undefined}
      onSubmit={(e) => {
        e.preventDefault();
        go();
      }}
    >
      <label className="rw-field">
        <span>What</span>
        <input data-sim="jobs.what" value={c.what} placeholder="Job title or keyword" spellCheck={false} onKeyDown={stop} onChange={(e) => ctl.edge.jobs.setField(id, "what", e.target.value)} />
      </label>
      <label className="rw-field">
        <span>Where</span>
        <input data-sim="jobs.where" value={c.where} placeholder="Town or postcode" spellCheck={false} onKeyDown={stop} onChange={(e) => ctl.edge.jobs.setField(id, "where", e.target.value)} />
      </label>
      <button type="submit" className="rw-btn" data-sim="jobs.find">
        Find jobs
      </button>
    </form>
  );
}

function Home({ id }: { id: string }) {
  const { ctl } = useSim();
  return (
    <Chrome id={id} here="find">
      <section className="rw-hero">
        <h1>Find your next job</h1>
        <p>Search thousands of jobs near you, then apply with your CV in a few clicks.</p>
        <SearchBar id={id} big />
        <div className="rw-popular">
          <span>Popular near you:</span>
          {["Office administrator", "Receptionist", "Data entry"].map((t) => (
            <button
              key={t}
              onClick={() => {
                ctl.edge.jobs.setField(id, "what", t);
                ctl.edge.jobs.setField(id, "where", "Leicester");
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </section>
      <div className="rw-tips">
        <div className="rw-card">
          <b>Set up your profile</b>
          <p>A headline and two lines about you help employers find you.</p>
          <button className="rw-link" data-sim="jobs.home.profile" onClick={() => ctl.edge.navigate(id, RW_PROFILE)}>
            Go to your profile
          </button>
        </div>
        <div className="rw-card">
          <b>Staying safe</b>
          <p>Real employers never ask you to pay for a check or training to get a job, or to move the chat to a messaging app.</p>
        </div>
      </div>
    </Chrome>
  );
}

function Results({ id, url }: { id: string; url: string }) {
  const { ctl } = useSim();
  const r = jobsRoute(url);
  if (!r) return null;
  const list = search(r.q);
  return (
    <Chrome id={id} here="find">
      <SearchBar id={id} />
      <div className="rw-res">
        <aside className="rw-filters" aria-label="Filters">
          <div className="rw-fgroup">
            <b>Job type</b>
            {(["", ...JOB_TYPES] as const).map((t) => (
              <button key={t || "any"} className="rw-opt" data-on={r.q.jobType === t || undefined} data-sim={`jobs.type.${t || "Any"}`} onClick={() => ctl.edge.jobs.filter(id, { jobType: t })}>
                <span className="rw-radio" />
                {t || "Any"}
              </button>
            ))}
          </div>
          <div className="rw-fgroup">
            <b>Distance</b>
            {MILES.map((m) => (
              <button key={m} className="rw-opt" data-on={r.q.miles === m || undefined} data-sim={`jobs.miles.${m}`} onClick={() => ctl.edge.jobs.filter(id, { miles: m })}>
                <span className="rw-radio" />
                Within {m} miles
              </button>
            ))}
          </div>
        </aside>
        <section className="rw-list">
          <p className="rw-count" data-sim="jobs.count">
            {list.length ? `${list.length} job${list.length === 1 ? "" : "s"}${r.q.what ? ` for ${r.q.what}` : ""} near ${r.q.where || "you"}` : r.q.where && !/leicester|\ble\d/i.test(r.q.where) ? `No jobs found near ${r.q.where}. Try Leicester.` : "No jobs match. Try another job title, or fewer filters."}
          </p>
          {list.map((j) => (
            <button key={j.id} className="rw-job" data-sim={`jobs.result.${j.id}`} onClick={() => ctl.edge.jobs.open(id, j.id)}>
              <span className="rw-job-t">{j.title}</span>
              <span className="rw-job-e">
                {j.employer} · {j.town}
              </span>
              <span className="rw-tags">
                <i>{j.pay}</i>
                <i>{j.type}</i>
                <i>{j.miles < 1 ? "Under 1 mile" : `${j.miles} miles`}</i>
              </span>
              <span className="rw-job-b">{j.blurb}</span>
              <span className="rw-job-p">{j.posted}</span>
            </button>
          ))}
        </section>
      </div>
    </Chrome>
  );
}

function Advert({ id, job: j }: { id: string; job: Job }) {
  const { ctl, s } = useSim();
  const applied = (s.web.jobs ?? emptyJobs()).applied.some((a) => a.job === j.id);
  const reported = (s.web.jobs ?? emptyJobs()).reported.includes(j.id);
  return (
    <Chrome id={id} here="find">
      <div className="rw-ad" data-sim={`jobs.ad.${j.id}`}>
        <div className="rw-ad-main">
          <button className="rw-back" data-sim="jobs.back" onClick={() => ctl.edge.go(id, -1)}>
            Back to results
          </button>
          <h1>{j.title}</h1>
          <p className="rw-ad-e">
            {j.employer} · {j.town}
          </p>
          <p className="rw-tags">
            <i>{j.pay}</i>
            <i>{j.type}</i>
            <i>{j.hours}</i>
          </p>
          <h2>About the job</h2>
          {j.about.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <h2>What we&apos;re looking for</h2>
          <ul>
            {j.asks.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
          <h2>What we offer</h2>
          <ul>
            {j.offers.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </div>
        <aside className="rw-ad-side">
          <button className="rw-btn rw-wide" data-sim="jobs.apply" onClick={() => ctl.edge.navigate(id, applyUrl(j.id))}>
            {applied ? "Apply again" : "Apply now"}
          </button>
          <p className="rw-small">You apply with your CV and a short covering message. {j.employer} sees both.</p>
          <button className="rw-link" data-sim="jobs.report" onClick={() => ctl.edge.navigate(id, reportUrl(j.id))}>
            {reported ? "Reported. Thank you" : "Report this job"}
          </button>
        </aside>
      </div>
    </Chrome>
  );
}

function Apply({ id, tab, job: j }: { id: string; tab: EdgeTab; job: Job }) {
  const { ctl } = useSim();
  const c = ctl.edge.jobs.view(id);
  if (!c) return null;
  const u = tab.upload;
  return (
    <Chrome id={id} here="find">
      <div className="rw-card rw-apply">
        <h1>Apply: {j.title}</h1>
        <p className="rw-ad-e">
          {j.employer} · {j.town}
        </p>
        <div className="rw-row">
          <b>Your CV</b>
          <div className="rw-file">
            <button className="rw-btn2" data-sim="jobs.choose" onClick={() => ctl.edge.chooseFile(id)}>
              Choose file
            </button>
            {u.name ? (
              <span className="rw-chosen" data-sim="jobs.chosen">
                {u.name}
                <button aria-label="Remove the file" onClick={() => ctl.edge.removeFile(id)}>
                  Remove
                </button>
              </span>
            ) : (
              <span className="rw-small">No file chosen. PDF is best: it looks the same on every computer.</span>
            )}
          </div>
        </div>
        <label className="rw-row">
          <b>Covering message</b>
          <span className="rw-small">A few lines: why this job, and how you match what the advert asks for.</span>
          <textarea data-sim="jobs.message" rows={7} value={c.message} onKeyDown={stop} onChange={(e) => ctl.edge.jobs.setField(id, "message", e.target.value)} />
        </label>
        {c.error && (
          <p className="rw-err" role="alert" data-sim="jobs.error">
            {c.error}
          </p>
        )}
        <div className="rw-actions">
          <button className="rw-btn" data-sim="jobs.send" onClick={() => ctl.edge.jobs.apply(id)}>
            Send application
          </button>
          <button className="rw-link" onClick={() => ctl.edge.navigate(id, jobUrl(j.id))}>
            Cancel
          </button>
        </div>
      </div>
    </Chrome>
  );
}

function Applied({ id, job: j, back }: { id: string; job: Job; back?: string }) {
  return (
    <Chrome id={id} here="find">
      <div className="rw-card rw-done" data-sim="jobs.applied">
        <span className="rw-tick" aria-hidden>
          <svg width="30" height="30" viewBox="0 0 30 30">
            <path d="M8 15.5 L13 20.5 L22 10" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h1>Application sent</h1>
        <p>
          Your CV and message have gone to {j.employer} for {j.title}. We&apos;ve emailed you a copy.
        </p>
        <Onward id={id} back={back} />
      </div>
    </Chrome>
  );
}

function Report({ id, job: j }: { id: string; job: Job }) {
  const { ctl } = useSim();
  const c = ctl.edge.jobs.view(id);
  if (!c) return null;
  return (
    <Chrome id={id} here="find">
      <div className="rw-card rw-apply">
        <h1>Report this job</h1>
        <p className="rw-ad-e">
          {j.title} · {j.employer}
        </p>
        <p>Tell us what is wrong. Our safety team checks every report and takes fake adverts down.</p>
        <div className="rw-reasons">
          {REPORT_REASONS.map((x) => (
            <button key={x.k} className="rw-opt rw-check" data-on={c.reasons.includes(x.k) || undefined} data-sim={`jobs.reason.${x.k}`} role="checkbox" aria-checked={c.reasons.includes(x.k)} onClick={() => ctl.edge.jobs.toggleReason(id, x.k)}>
              <span className="rw-box" />
              {x.label}
            </button>
          ))}
        </div>
        {c.error && (
          <p className="rw-err" role="alert">
            {c.error}
          </p>
        )}
        <div className="rw-actions">
          <button className="rw-btn" data-sim="jobs.sendReport" onClick={() => ctl.edge.jobs.report(id)}>
            Send report
          </button>
          <button className="rw-link" onClick={() => ctl.edge.navigate(id, jobUrl(j.id))}>
            Cancel
          </button>
        </div>
      </div>
    </Chrome>
  );
}

function Reported({ id, job: j, back }: { id: string; job: Job; back?: string }) {
  return (
    <Chrome id={id} here="find">
      <div className="rw-card rw-done" data-sim="jobs.reported">
        <h1>Thank you for your report</h1>
        <p>Our safety team will check {j.employer}&apos;s advert today. Don&apos;t pay anything or message them while we look.</p>
        <Onward id={id} back={back} />
      </div>
    </Chrome>
  );
}

function Profile({ id }: { id: string }) {
  const { ctl } = useSim();
  const c = ctl.edge.jobs.view(id);
  if (!c) return null;
  return (
    <Chrome id={id} here="profile">
      <div className="rw-card rw-profile">
        <div className="rw-prof-head">
          <span className="rw-av rw-av-big">JM</span>
          <div>
            <h1>Jordan Miles</h1>
            <p className="rw-ad-e">Leicester · Open to work</p>
          </div>
        </div>
        <label className="rw-row">
          <b>Headline</b>
          <span className="rw-small">One line under your name: the job you want and what you bring.</span>
          <input data-sim="jobs.headline" value={c.headline} maxLength={120} spellCheck={false} onKeyDown={stop} onChange={(e) => ctl.edge.jobs.setField(id, "headline", e.target.value)} />
        </label>
        <label className="rw-row">
          <b>Summary</b>
          <span className="rw-small">Two lines about you: your experience, with a number, and your skills.</span>
          <textarea data-sim="jobs.summary" rows={3} value={c.summary} onKeyDown={stop} onChange={(e) => ctl.edge.jobs.setField(id, "summary", e.target.value)} />
        </label>
        {c.error && (
          <p className="rw-err" role="alert">
            {c.error}
          </p>
        )}
        <div className="rw-actions">
          <button className="rw-btn" data-sim="jobs.saveProfile" onClick={() => ctl.edge.jobs.saveProfile(id)}>
            Save profile
          </button>
          {c.saved && (
            <span className="rw-saved" role="status">
              Saved. Employers searching Roleways can see your profile.
            </span>
          )}
        </div>
      </div>
    </Chrome>
  );
}

/* ═════════════════════════ Fernley Recruitment ═════════════════════════ */

export function AgencySite({ id, url }: { id: string; url: string }) {
  const page = agencyRoute(url);
  return (
    <div className="fr">
      <AgencyTop id={id} />
      <main className="fr-main">{page === "typing" ? <Typing id={id} /> : page === "excel" ? <ExcelTest id={id} /> : <Tests id={id} />}</main>
      <footer className="fr-foot">Fernley Recruitment Ltd, Leicester. We never charge candidates a fee.</footer>
    </div>
  );
}

function AgencyTop({ id }: { id: string }) {
  const { ctl } = useSim();
  return (
    <header className="fr-top">
      <button className="fr-logo" data-sim="agency.home" onClick={() => ctl.edge.navigate(id, FR_TESTS)} aria-label="Fernley Recruitment: your tests">
        <FernleyMark size={28} />
        <span>
          <b>Fernley</b>
          <small>RECRUITMENT</small>
        </span>
      </button>
      <span className="fr-who">Candidate: Jordan Miles</span>
    </header>
  );
}

function Tests({ id }: { id: string }) {
  const { ctl, s } = useSim();
  const j = s.web.jobs ?? emptyJobs();
  const typing = j.typing ? (j.typing.accuracy >= PASS_MARK && !j.typing.pasted ? `Passed: ${j.typing.accuracy}% accurate, ${j.typing.wpm} words a minute` : `Not passed yet: ${j.typing.accuracy}% accurate`) : "Not taken yet";
  return (
    <>
      <h1 className="fr-h1">Your tests</h1>
      <p className="fr-lead">Before we put you forward for office jobs, we ask every candidate to take these two short tests. Take your time: accuracy matters more than speed.</p>
      <div className="fr-cards">
        <button className="fr-card" data-sim="agency.typing" onClick={() => ctl.edge.navigate(id, FR_TYPING)}>
          <b>Typing test</b>
          <span>Copy a short passage. Pass mark: {PASS_MARK}% accuracy, at any steady speed.</span>
          <i>{typing}</i>
        </button>
        <button className="fr-card" data-sim="agency.excel" onClick={() => ctl.edge.navigate(id, FR_EXCEL)}>
          <b>Excel test</b>
          <span>Six tasks in a real workbook, about {EXCEL_MINUTES} minutes.</span>
          <i>{j.excelStartedAt ? "Started" : "Not started yet"}</i>
        </button>
      </div>
    </>
  );
}

function Typing({ id }: { id: string }) {
  const { ctl, s } = useSim();
  const c = ctl.edge.jobs.view(id);
  if (!c) return null;
  const res = (s.web.jobs ?? emptyJobs()).typing;
  const passed = res && res.accuracy >= PASS_MARK && !res.pasted;
  return (
    <>
      <h1 className="fr-h1">Typing test</h1>
      <p className="fr-lead">Type the passage exactly as it is, with its capitals and full stops. The clock starts at your first key. Pasting is switched off.</p>
      <div className="fr-passage" data-sim="agency.passage">
        {PASSAGE}
      </div>
      {res ? (
        <div className="fr-result" data-pass={passed || undefined} data-sim="agency.result" role="status">
          <div>
            <b>{res.accuracy}%</b>
            <span>accuracy</span>
          </div>
          <div>
            <b>{res.wpm}</b>
            <span>words a minute</span>
          </div>
          <p>
            {passed ? "Passed. Well done." : res.pasted ? "Not passed: pasting was tried. Type it yourself." : `Not passed: the pass mark is ${PASS_MARK}%. Check each word against the passage and try again.`}
            {res.helped ? " Typed by Do it for me." : ""}
          </p>
          <button className="fr-btn2" data-sim="agency.retry" onClick={() => ctl.edge.jobs.retryTyping(id)}>
            Try again
          </button>
        </div>
      ) : (
        <>
          <textarea
            className="fr-type"
            data-sim="agency.typeBox"
            rows={4}
            spellCheck={false}
            value={c.typed}
            placeholder="Start typing here"
            onKeyDown={(e) => {
              e.stopPropagation();
              if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v") {
                e.preventDefault();
                ctl.edge.jobs.pasteTried(id);
              }
            }}
            onPaste={(e) => {
              e.preventDefault();
              ctl.edge.jobs.pasteTried(id);
            }}
            onDrop={(e) => {
              e.preventDefault();
              ctl.edge.jobs.pasteTried(id);
            }}
            onChange={(e) => ctl.edge.jobs.typeTest(id, e.target.value)}
          />
          {c.error && (
            <p className="fr-err" role="alert" data-sim="agency.error">
              {c.error}
            </p>
          )}
          <button className="fr-btn" data-sim="agency.finish" onClick={() => ctl.edge.jobs.finishTyping(id)}>
            Finish
          </button>
        </>
      )}
    </>
  );
}

function ExcelTest({ id }: { id: string }) {
  const { ctl, s } = useSim();
  const started = (s.web.jobs ?? emptyJobs()).excelStartedAt;
  const [, tick] = useState(0);
  useEffect(() => {
    if (started === null) return;
    const t = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, [started]);
  const left = started === null ? null : countdown(started, ctl.now());
  return (
    <>
      <h1 className="fr-h1">Excel test</h1>
      <div className="fr-excel">
        <div>
          <p className="fr-lead">Start the test and the workbook opens in Excel. Do the tasks in order, then save it as asked. Strict marking: each task is checked exactly.</p>
          <ol className="fr-tasks" data-sim="agency.tasks">
            {EXCEL_TASKS.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ol>
          <button className="fr-btn" data-sim="agency.startExcel" onClick={() => ctl.edge.jobs.startExcel()}>
            {started === null ? "Start the Excel test" : "Open a fresh copy of the workbook"}
          </button>
        </div>
        <div className="fr-clock" data-up={left?.up || undefined} data-sim="agency.clock" role="timer" aria-live="off">
          <span>Time left</span>
          <b>{left ? left.text : `${EXCEL_MINUTES}:00`}</b>
          <small>{left?.up ? "Time is up, but carry on: we mark what you save, however long it takes." : started === null ? "The clock starts when you press Start." : `Save it as ${EXCEL_SAVE_NAME} when you have finished.`}</small>
        </div>
      </div>
    </>
  );
}
