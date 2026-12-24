"use client";

/* Northfield HR: Book time off. The days you have left, a month calendar
 * with bank holidays and the team's time off on it, the days you pick, a
 * warning when someone else is off or you have too few days, and your
 * requests with Cancel. State lives in s.web (see web/webState.ts). */

import "./hrBook.css";
import { useSim } from "../ctx";
import type { EdgeTab } from "./state";
import { BANK_HOLIDAYS, clashesFor, dayList, isWeekend, leftToBook, longDay, monthGrid, monthLabel, shortDay, workingDays, ymd } from "../web/leave";

const TOTAL = 25;
const initials = (n: string) =>
  n
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

export function HrBook({ id, tab }: { id: string; tab: EdgeTab }) {
  const { ctl, s, clock } = useSim();
  const lv = ctl.edge.leave;
  const l = lv.of(tab);
  const web = s.web;
  const today = ymd(new Date(clock));
  const left = leftToBook(web.balance, web.leave);
  const live = web.leave.filter((r) => r.status !== "cancelled");
  const to = l.to ?? l.from;
  const days = l.from && to ? workingDays(l.from, to) : [];
  const clashes = l.from && to ? clashesFor(l.from, to, web.teamLeave) : [];
  const over = days.length > left;
  const inRange = (d: string) => !!l.from && d >= l.from && d <= (to ?? l.from);
  const sent = l.sent ? web.leave.find((r) => r.id === l.sent) : undefined;

  return (
    <div className="hrb">
      <div className="hrb-head">
        <h1>Book time off</h1>
        <p>Pick your first and last day off on the calendar, check nobody else on the team is off, then send it to your manager.</p>
      </div>
      <div className="hrb-cols">
        <section className="hrb-cal" data-sim="hr.book.calendar" aria-label="Calendar">
          <div className="hrb-cal-top">
            <button className="hrb-nav" aria-label="Previous month" data-sim="hr.book.prev" onClick={() => lv.month(id, -1)}>
              <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <b data-sim="hr.book.month">{monthLabel(l.month)}</b>
            <button className="hrb-nav" aria-label="Next month" data-sim="hr.book.next" onClick={() => lv.month(id, 1)}>
              <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                <path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
          <div className="hrb-grid" role="grid">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <span key={d} className="hrb-dow">
                {d}
              </span>
            ))}
            {monthGrid(l.month)
              .flat()
              .map((d, i) => {
                if (!d) return <span key={`x${i}`} className="hrb-day" data-empty />;
                const bank = BANK_HOLIDAYS[d];
                const off = web.teamLeave.filter((t) => d >= t.from && d <= t.to && !isWeekend(d) && !bank);
                const mine = live.filter((r) => d >= r.from && d <= r.to && !isWeekend(d) && !bank);
                return (
                  <button
                    key={d}
                    className="hrb-day"
                    data-sim={`hr.day.${d}`}
                    data-weekend={isWeekend(d) || undefined}
                    data-bank={bank ? true : undefined}
                    data-past={d < today || undefined}
                    data-today={d === today || undefined}
                    data-picked={inRange(d) && !isWeekend(d) && !bank ? true : undefined}
                    data-clash={inRange(d) && off.length ? true : undefined}
                    aria-label={`${longDay(d)}${bank ? `, ${bank}` : ""}${off.length ? `, off: ${off.map((o) => o.who).join(", ")}` : ""}`}
                    onClick={() => lv.pick(id, d)}
                  >
                    <span className="hrb-num">{Number(d.slice(8))}</span>
                    {bank && <span className="hrb-bank">Bank holiday</span>}
                    {off.map((o) => (
                      <span key={o.who} className="hrb-chip" data-status={o.status} title={`${o.who} (${o.status === "approved" ? "approved" : "waiting for approval"})`}>
                        {initials(o.who)} {o.who.split(" ")[0]}
                      </span>
                    ))}
                    {mine.map((r) => (
                      <span key={r.id} className="hrb-chip" data-me data-status={r.status}>
                        You
                      </span>
                    ))}
                  </button>
                );
              })}
          </div>
          <div className="hrb-key">
            <span>
              <i data-k="team" /> Someone on your team is off
            </span>
            <span>
              <i data-k="me" /> Your time off
            </span>
            <span>
              <i data-k="bank" /> Bank holiday
            </span>
          </div>
        </section>

        <aside className="hrb-side">
          <section className="hrb-card" data-sim="hr.book.balance">
            <h2>Annual leave this year</h2>
            <div className="hrb-balance">
              <div>
                <b>{TOTAL}</b>
                <span>days a year</span>
              </div>
              <div>
                <b>{TOTAL - left}</b>
                <span>taken or booked</span>
              </div>
              <div data-strong>
                <b data-sim="hr.book.left">{left}</b>
                <span>left to book</span>
              </div>
            </div>
          </section>

          <section className="hrb-card" data-sim="hr.book.form">
            <h2>Your request</h2>
            {sent ? (
              <div className="hrb-sent" data-sim="hr.book.sent">
                <b>Request {sent.id} sent for review</b>
                <span>
                  {shortDay(sent.from)}
                  {sent.to !== sent.from ? ` to ${shortDay(sent.to)}` : ""}, {sent.days} {sent.days === 1 ? "day" : "days"}. Daniel Okafor will look at it here, and you will get an email when he has.
                </span>
              </div>
            ) : (
              <>
                <div className="hrb-pick">
                  <div>
                    <span className="hrb-label">First day off</span>
                    <b data-sim="hr.book.from">{l.from ? shortDay(l.from) : "Pick on the calendar"}</b>
                  </div>
                  <div>
                    <span className="hrb-label">Last day off</span>
                    <b data-sim="hr.book.to">{to ? shortDay(to) : "Pick on the calendar"}</b>
                  </div>
                  <div>
                    <span className="hrb-label">Working days</span>
                    <b data-sim="hr.book.days">{days.length || "-"}</b>
                  </div>
                </div>
                {clashes.map((c) => (
                  <p key={c.who} className="hrb-warn" role="alert" data-sim="hr.book.clash">
                    {c.who} is off on {dayList(c.days)}. Only one of the office team can be off at a time.
                  </p>
                ))}
                {over && (
                  <p className="hrb-warn" role="alert" data-sim="hr.book.over">
                    This uses {days.length} days and you have {left} left to book.
                  </p>
                )}
                {l.error && (
                  <p className="hrb-error" role="alert">
                    {l.error}
                  </p>
                )}
                <label className="hrb-label" htmlFor={`${id}-lnote`}>
                  Note for your manager (optional)
                </label>
                <textarea id={`${id}-lnote`} className="hrb-note" data-sim="hr.book.note" value={l.note} onChange={(x) => lv.note(id, x.target.value)} onKeyDown={(x) => x.stopPropagation()} />
                <div className="hrb-btns">
                  <button className="hrb-btn" data-sim="hr.book.send" onClick={() => lv.submit(id)}>
                    Send request
                  </button>
                  <button className="hrb-btn hrb-btn2" data-sim="hr.book.clear" onClick={() => lv.clear(id)}>
                    Clear
                  </button>
                </div>
              </>
            )}
          </section>

          <section className="hrb-card" data-sim="hr.book.requests">
            <h2>Your requests</h2>
            {web.leave.length === 0 ? (
              <p className="hrb-muted">None yet this year.</p>
            ) : (
              <ul className="hrb-reqs">
                {web.leave.map((r) => (
                  <li key={r.id} data-status={r.status} data-sim={`hr.req.${r.id}`}>
                    <span>
                      <b>
                        {shortDay(r.from)}
                        {r.to !== r.from ? ` to ${shortDay(r.to)}` : ""}
                      </b>
                      <small>
                        {r.days} {r.days === 1 ? "day" : "days"} . {r.status === "pending" ? "Waiting for approval" : r.status === "approved" ? "Approved" : "Cancelled"}
                      </small>
                    </span>
                    {r.status !== "cancelled" &&
                      (l.confirm === r.id ? (
                        <span className="hrb-confirm">
                          Cancel it?
                          <button data-sim="hr.req.cancelYes" onClick={() => lv.cancel(id, r.id)}>
                            Yes
                          </button>
                          <button data-sim="hr.req.cancelNo" onClick={() => lv.askCancel(id, null)}>
                            No
                          </button>
                        </span>
                      ) : (
                        <button className="hrb-link" data-sim={`hr.req.cancel.${r.id}`} onClick={() => lv.askCancel(id, r.id)}>
                          Cancel
                        </button>
                      ))}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
