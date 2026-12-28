"use client";

/* The new Outlook for Windows: Calendar. The ribbon (New event, Day, Work
 * week, Week, Month), the month picker and My calendars on the left, the
 * day grid with today's date and the red line at the time now, events
 * side by side when they clash, the event card, New event (title, Teams
 * meeting switch, Invite attendees, date and times, the Scheduling
 * Assistant, location, description, Send or Save, and your day beside it),
 * and the invitation card that sits on a meeting request in Mail. */

import "./calendar.css";
import { useSim } from "../ctx";
import type { CalView, EventDraft, OutlookCal, OutlookState } from "../types";
import { ME, avatarColour, initials, type Message } from "./mail";
import { DAY, HOUR, addDays, answersTo, calOf, clashes, dayStart, eventsBetween, hm, layoutDay, overlaps, span, weekStart, whoIsBusy, busyOf, type CalEvent } from "./cal";
import { TIMES, VIEW_LABEL, timeOn } from "./calController";
import { OI } from "./olIcons";
import { TI } from "../teams/tmIcons";

const FIRST = 8;
const LAST = 18;
const H = 44;

const dayLong = (t: number) => new Date(t).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const dShort = (t: number) => new Date(t).toLocaleDateString("en-GB", { weekday: "short", day: "numeric" });

function calOfWin(o: OutlookState, now: number): OutlookCal {
  return o.cal ?? { view: "workweek", day: now, open: null, draft: null, propose: null };
}

/** The days a view shows. */
export function viewDays(view: CalView, day: number): number[] {
  if (view === "day") return [dayStart(day)];
  const mon = weekStart(day);
  if (view === "workweek") return [0, 1, 2, 3, 4].map((i) => addDays(mon, i));
  if (view === "week") return [-1, 0, 1, 2, 3, 4, 5].map((i) => addDays(mon, i));
  const first = new Date(new Date(day).getFullYear(), new Date(day).getMonth(), 1).getTime();
  const start = weekStart(first);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export function CalendarPane({ o, id }: { o: OutlookState; id: string }) {
  const { ctl, clock } = useSim();
  const c = ctl.cal;
  const cs = calOfWin(o, clock);
  const days = viewDays(cs.view, cs.day);
  const title =
    cs.view === "month"
      ? new Date(cs.day).toLocaleDateString("en-GB", { month: "long", year: "numeric" })
      : cs.view === "day"
        ? dayLong(cs.day)
        : `${new Date(days[0]).getDate()} to ${new Date(days[days.length - 1]).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`;
  return (
    <div className="olc" data-sim="outlook.calendar">
      <div className="olc-ribbon">
        <span className="olk-newmail">
          <button className="olk-newmail-main" data-sim="outlook.cal.new" onClick={() => c.newEvent(id)}>
            {OI.newMail(18)}
            <span>New event</span>
          </button>
        </span>
        <span className="olk-rb-sep" />
        {(["day", "workweek", "week", "month"] as CalView[]).map((v) => (
          <button key={v} className="olc-rbtn" data-on={cs.view === v} data-sim={`outlook.cal.view.${v}`} onClick={() => c.setView(id, v)}>
            {TI.calendar(16)}
            {VIEW_LABEL[v]}
          </button>
        ))}
        <span className="olk-rb-sep" />
        <button className="olc-rbtn" data-sim="outlook.cal.share" onClick={() => ctl.mail.note(id, "Share", "Share lets a colleague see your calendar, so they can see when you are free before they book a meeting with you.")}>
          {TI.people(16)} Share
        </button>
        <button className="olc-rbtn" data-sim="outlook.cal.print" onClick={() => ctl.mail.note(id, "Print", "Print puts your calendar on paper, for a day, a week or a month.")}>
          {TI.notes(16)} Print
        </button>
      </div>
      <div className="olc-body">
        <aside className="olc-side">
          <MiniMonth day={cs.day} today={clock} onPick={(d) => c.goDay(id, d)} />
          <div className="olc-mycal">
            <div className="olc-mycal-h">My calendars</div>
            <label className="olc-mycal-row">
              <span className="olc-check" /> Calendar
            </label>
            <label className="olc-mycal-row">
              <span className="olc-check olc-check-off" /> UK holidays
            </label>
          </div>
        </aside>
        <section className="olc-main">
          {cs.draft ? (
            <EventForm id={id} d={cs.draft} />
          ) : (
            <>
              <div className="olc-nav">
                <button className="olk-btn" data-sim="outlook.cal.today" onClick={() => c.go(id, 0)}>
                  Today
                </button>
                <button className="olk-ibtn" aria-label="Previous" data-sim="outlook.cal.prev" onClick={() => c.go(id, -1)}>
                  {TI.back(16)}
                </button>
                <button className="olk-ibtn" aria-label="Next" data-sim="outlook.cal.next" onClick={() => c.go(id, 1)}>
                  {TI.forward(16)}
                </button>
                <b className="olc-title">{title}</b>
              </div>
              {cs.view === "month" ? <MonthGrid id={id} days={days} cs={cs} /> : <DayGrid id={id} days={days} />}
              {cs.open && <EventCard id={id} eventId={cs.open} />}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function MiniMonth({ day, today, onPick }: { day: number; today: number; onPick: (d: number) => void }) {
  const days = viewDays("month", day);
  const month = new Date(day).getMonth();
  return (
    <div className="olc-mini">
      <div className="olc-mini-h">{new Date(day).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</div>
      <div className="olc-mini-grid">
        {["M", "T", "W", "T", "F", "S", "S"].map((x, i) => (
          <span key={i} className="olc-mini-wd">
            {x}
          </span>
        ))}
        {days.map((d) => (
          <button key={d} className="olc-mini-d" data-out={new Date(d).getMonth() !== month} data-today={dayStart(d) === dayStart(today)} data-on={dayStart(d) === dayStart(day)} onClick={() => onPick(d)}>
            {new Date(d).getDate()}
          </button>
        ))}
      </div>
    </div>
  );
}

function EventBlock({ id, ev, style }: { id: string; ev: CalEvent; style: React.CSSProperties }) {
  const { ctl } = useSim();
  return (
    <button
      className="olc-ev"
      style={style}
      data-resp={ev.response}
      data-cancelled={ev.cancelled ? "true" : undefined}
      data-short={(ev.end - ev.start) / HOUR < 0.75 || undefined}
      data-sim={`outlook.cal.event.${ev.id}`}
      title={`${ev.title}, ${span(ev.start, ev.end)}`}
      onClick={(e) => {
        e.stopPropagation();
        ctl.cal.openEvent(id, ev.id);
      }}
    >
      <b>{ev.cancelled ? `Canceled: ${ev.title}` : ev.title}</b>
      <span>{ev.teams ? "Microsoft Teams Meeting" : ev.location}</span>
    </button>
  );
}

function DayGrid({ id, days }: { id: string; days: number[] }) {
  const { ctl, s, clock } = useSim();
  const cal = calOf(s.mail);
  const top = (t: number) => (new Date(t).getHours() + new Date(t).getMinutes() / 60 - FIRST) * H;
  return (
    <div className="olc-grid">
      <div className="olc-days" style={{ gridTemplateColumns: `52px repeat(${days.length}, 1fr)` }}>
        <span />
        {days.map((d) => (
          <span key={d} className="olc-day" data-today={dayStart(d) === dayStart(clock)}>
            <b>{new Date(d).getDate()}</b> {new Date(d).toLocaleDateString("en-GB", { weekday: days.length > 5 ? "short" : "long" })}
          </span>
        ))}
      </div>
      <div className="olc-times" style={{ gridTemplateColumns: `52px repeat(${days.length}, 1fr)`, height: (LAST - FIRST) * H }}>
        <div className="olc-hours">
          {Array.from({ length: LAST - FIRST }, (_, i) => (
            <span key={i} style={{ top: i * H }}>
              {String(FIRST + i).padStart(2, "0")}:00
            </span>
          ))}
        </div>
        {days.map((d) => (
          <div
            key={d}
            className="olc-col"
            data-today={dayStart(d) === dayStart(clock)}
            data-sim={`outlook.cal.day.${new Date(d).getDate()}`}
            onDoubleClick={(e) => {
              const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
              const k = r.height / ((LAST - FIRST) * H);
              const y = (e.clientY - r.top) / k;
              const half = Math.floor(y / (H / 2));
              ctl.cal.newEvent(id, dayStart(d) + (FIRST * 2 + half) * (HOUR / 2));
            }}
          >
            {Array.from({ length: (LAST - FIRST) * 2 }, (_, i) => (
              <i key={i} data-half={i % 2 === 1} style={{ top: i * (H / 2) }} />
            ))}
            {layoutDay(eventsBetween(cal, dayStart(d), dayStart(d) + DAY)).map(({ ev, col, cols }) => (
              <EventBlock key={ev.id} id={id} ev={ev} style={{ top: Math.max(0, top(ev.start)), height: Math.max(18, ((ev.end - ev.start) / HOUR) * H - 2), left: `calc(${(col / cols) * 100}% + 2px)`, width: `calc(${100 / cols}% - 4px)` }} />
            ))}
            {dayStart(d) === dayStart(clock) && top(clock) >= 0 && top(clock) <= (LAST - FIRST) * H && <span className="olc-now" style={{ top: top(clock) }} />}
          </div>
        ))}
      </div>
    </div>
  );
}

function MonthGrid({ id, days, cs }: { id: string; days: number[]; cs: OutlookCal }) {
  const { ctl, s, clock } = useSim();
  const cal = calOf(s.mail);
  const month = new Date(cs.day).getMonth();
  return (
    <div className="olc-month">
      {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((w) => (
        <span key={w} className="olc-month-wd">
          {w}
        </span>
      ))}
      {days.map((d) => {
        const evs = eventsBetween(cal, dayStart(d), dayStart(d) + DAY);
        return (
          <div key={d} className="olc-month-d" data-out={new Date(d).getMonth() !== month} data-today={dayStart(d) === dayStart(clock)} onDoubleClick={() => ctl.cal.newEvent(id, dayStart(d) + 9 * HOUR)}>
            <span className="olc-month-n">{new Date(d).getDate() === 1 ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : new Date(d).getDate()}</span>
            {evs.slice(0, 3).map((ev) => (
              <button key={ev.id} className="olc-month-ev" data-resp={ev.response} data-sim={`outlook.cal.event.${ev.id}`} onClick={() => ctl.cal.openEvent(id, ev.id)}>
                {hm(ev.start)} {ev.title}
              </button>
            ))}
            {evs.length > 3 && <span className="olc-more">{evs.length - 3} more</span>}
          </div>
        );
      })}
    </div>
  );
}

const RESP_LABEL: Record<string, string> = { accepted: "Accepted", tentative: "Tentative", declined: "Declined", none: "Not yet answered", organiser: "You're the organiser" };

function EventCard({ id, eventId }: { id: string; eventId: string }) {
  const { ctl, s, clock } = useSim();
  const c = ctl.cal;
  const ev = calOf(s.mail).events.find((e) => e.id === eventId);
  if (!ev) return null;
  const answers = ev.response === "organiser" ? answersTo(s.mail, ev.id) : {};
  const clash = clashes(calOf(s.mail), ev, ev.id);
  return (
    <div className="olc-card" data-sim="outlook.cal.card" onPointerDown={(e) => e.stopPropagation()}>
      <div className="olc-card-h">
        <b>{ev.cancelled ? `Canceled: ${ev.title}` : ev.title}</b>
        <button className="olk-ibtn" aria-label="Close" data-sim="outlook.cal.card.close" onClick={() => c.openEvent(id, null)}>
          {TI.close(14)}
        </button>
      </div>
      {/* Join sits at the top, as in Outlook: always in view, however long the invitation */}
      {ev.teams && !ev.cancelled && ev.end > clock && (
        <div className="olc-card-join">
          <button className="olk-btn" data-primary="true" data-sim="outlook.cal.card.join" onClick={() => c.join(ev.id, "outlook calendar")}>
            {TI.video(16)} Join
          </button>
        </div>
      )}
      <div className="olc-card-row">
        {TI.clock(15)} {dayLong(ev.start)}, {span(ev.start, ev.end)}
      </div>
      <div className="olc-card-row">
        {TI.location(15)} {ev.teams ? "Microsoft Teams Meeting" : ev.location || "No location"}
      </div>
      <div className="olc-card-row">
        {TI.people(15)}
        <span>
          {ev.organiser.address === ME.address ? "You" : ev.organiser.name} (organiser)
          {ev.required.map((p) => (
            <span key={p.address} className="olc-card-att">
              {p.name}
              {answers[p.address.toLowerCase()] ? <i> {RESP_LABEL[answers[p.address.toLowerCase()] === "proposed" ? "tentative" : answers[p.address.toLowerCase()]]}</i> : ev.response === "organiser" && ev.sent ? <i> No response yet</i> : null}
            </span>
          ))}
        </span>
      </div>
      {clash.length > 0 && !ev.cancelled && <div className="olc-clash">Conflicts with {clash.map((x) => x.title).join(" and ")}</div>}
      {ev.body && <p className="olc-card-body">{ev.body}</p>}
      <div className="olc-card-foot">
        {ev.cancelled ? (
          <button className="olk-btn" data-primary="true" data-sim="outlook.cal.card.remove" onClick={() => c.removeFromCalendar(ev.id)}>
            Remove from calendar
          </button>
        ) : ev.response === "organiser" ? (
          <>
            <button className="olk-btn" data-sim="outlook.cal.card.edit" onClick={() => c.editEvent(id, ev.id)}>
              {TI.edit(14)} Edit
            </button>
            <button className="olk-btn" data-sim="outlook.cal.card.delete" onClick={() => c.removeEvent(id, ev.id)}>
              {TI.trash(14)} Delete
            </button>
          </>
        ) : (
          <RespondButtons eventId={ev.id} winId={id} current={ev.response} />
        )}
      </div>
    </div>
  );
}

function RespondButtons({ eventId, winId, current, msgId }: { eventId: string; winId: string; current: string; msgId?: string }) {
  const { ctl } = useSim();
  const c = ctl.cal;
  return (
    <span className="olc-resp" data-sim="outlook.invite.buttons">
      <button className="olc-respbtn" data-on={current === "accepted"} data-sim="outlook.invite.accept" onClick={() => c.answer(eventId, "accepted", { msgId })}>
        {TI.tick(14)} Accept
      </button>
      <button className="olc-respbtn" data-on={current === "tentative"} data-sim="outlook.invite.tentative" onClick={() => c.answer(eventId, "tentative", { msgId })}>
        <span className="olc-q">?</span> Tentative
      </button>
      <button className="olc-respbtn" data-on={current === "declined"} data-sim="outlook.invite.decline" onClick={() => c.answer(eventId, "declined", { msgId })}>
        {TI.close(12)} Decline
      </button>
      <button className="olc-respbtn" data-sim="outlook.invite.propose" onClick={() => c.openPropose(winId, eventId, msgId)}>
        {TI.clock(14)} Propose new time
      </button>
    </span>
  );
}

/* ---------- the invitation in Mail ---------- */

export function InviteCard({ x, winId }: { x: Message; winId: string }) {
  const { ctl, s, clock } = useSim();
  const ev = x.invite ? calOf(s.mail).events.find((e) => e.id === x.invite!.eventId) : undefined;
  if (!x.invite) return null;
  const kind = x.invite.kind;
  if (kind !== "request" && kind !== "cancelled") {
    const word = kind === "accepted" ? "accepted" : kind === "tentative" ? "tentatively accepted" : kind === "declined" ? "declined" : "proposed a new time for";
    return (
      <div className="olc-inv" data-sim="outlook.invite">
        <div className="olc-inv-resp" data-kind={kind}>
          {kind === "accepted" ? TI.tick(16) : kind === "declined" ? TI.close(14) : TI.clock(16)}
          <span>
            {x.from.address === ME.address ? "You" : x.from.name} {word} this meeting{ev ? `: ${ev.title}, ${dayLong(ev.start)}, ${span(ev.start, ev.end)}` : "."}
          </span>
        </div>
      </div>
    );
  }
  if (!ev) return <div className="olc-inv olc-inv-gone">This meeting is no longer in your calendar.</div>;
  const day = eventsBetween(calOf(s.mail), dayStart(ev.start), dayStart(ev.start) + DAY).filter((e) => e.id !== ev.id);
  const clash = clashes(calOf(s.mail), ev, ev.id);
  const from = Math.max(FIRST, new Date(ev.start).getHours() - 2);
  const to = Math.min(LAST, Math.max(from + 4, new Date(ev.end).getHours() + 2));
  const HH = 22;
  const top = (t: number) => (new Date(t).getHours() + new Date(t).getMinutes() / 60 - from) * HH;
  return (
    <div className="olc-inv" data-sim="outlook.invite">
      {ev.cancelled || kind === "cancelled" ? (
        <div className="olc-inv-cancel">
          <b>This meeting has been cancelled.</b>
          <button className="olk-btn" data-primary="true" data-sim="outlook.invite.remove" onClick={() => ctl.cal.removeFromCalendar(ev.id, x.id)}>
            Remove from calendar
          </button>
        </div>
      ) : (
        <>
          <div className="olc-inv-top">
            {ev.response === "none" ? <RespondButtons eventId={ev.id} winId={winId} current={ev.response} msgId={x.id} /> : <RespondButtons eventId={ev.id} winId={winId} current={ev.response} msgId={x.id} />}
            {ev.teams && ev.end > clock && (
              <button className="olk-btn olc-inv-join" data-sim="outlook.invite.join" onClick={() => ctl.cal.join(ev.id, "outlook invite")}>
                {TI.video(16)} Join
              </button>
            )}
          </div>
          {ev.response !== "none" && <div className="olc-inv-said">{ev.response === "accepted" ? "You accepted this meeting." : ev.response === "tentative" ? (ev.proposed ? `You proposed a new time: ${span(ev.proposed.start, ev.proposed.end)}.` : "You tentatively accepted this meeting.") : "You declined this meeting."}</div>}
        </>
      )}
      <div className="olc-inv-body">
        <div className="olc-inv-facts">
          <div>
            {TI.clock(15)} <b>{dayLong(ev.start)}</b>, {span(ev.start, ev.end)}
          </div>
          <div>
            {TI.location(15)} {ev.teams ? "Microsoft Teams Meeting" : ev.location || "No location"}
          </div>
          <div>
            {TI.people(15)} {ev.organiser.name} (organiser), {ev.required.map((p) => (p.address === ME.address ? "you" : p.name)).join(", ")}
          </div>
          {clash.length > 0 && !ev.cancelled && <div className="olc-clash">Conflicts with {clash.map((c) => `${c.title} (${span(c.start, c.end)})`).join(" and ")}</div>}
          {!clash.length && !ev.cancelled && <div className="olc-free">{TI.tick(14)} No conflicts: you're free then.</div>}
        </div>
        <div className="olc-inv-day" aria-label="Your calendar that day" data-sim="outlook.invite.day">
          <div className="olc-inv-day-h">{dShort(ev.start)}</div>
          <div className="olc-inv-day-g" style={{ height: (to - from) * HH }}>
            {Array.from({ length: to - from }, (_, i) => (
              <span key={i} className="olc-inv-hr" style={{ top: i * HH }}>
                {String(from + i).padStart(2, "0")}:00
              </span>
            ))}
            {day
              .filter((e) => e.end > at0(ev.start, from) && e.start < at0(ev.start, to))
              .map((e) => (
                <span key={e.id} className="olc-inv-ev" data-clash={overlaps(e, ev)} style={{ top: Math.max(0, top(e.start)), height: Math.max(12, ((e.end - e.start) / HOUR) * HH - 2) }}>
                  {e.title}
                </span>
              ))}
            <span className="olc-inv-ev olc-inv-this" data-clash={clash.length > 0} style={{ top: Math.max(0, top(ev.start)), height: Math.max(12, ((ev.end - ev.start) / HOUR) * HH - 2) }}>
              {ev.title}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

const at0 = (t: number, h: number) => dayStart(t) + h * HOUR;

/* ---------- Propose new time ---------- */

export function ProposeBox({ id }: { id: string }) {
  const { ctl, s } = useSim();
  const o = s.apps[id] as OutlookState;
  const p = o.cal?.propose;
  if (!p) return null;
  const ev = calOf(s.mail).events.find((e) => e.id === p.eventId);
  const start = timeOn(p.day, p.start);
  const end = timeOn(p.day, p.end);
  const busy = start !== null && end !== null && end > start ? clashes(calOf(s.mail), { start, end }, p.eventId) : [];
  return (
    <div className="olk-modal" onPointerDown={(e) => e.stopPropagation()}>
      <div className="olk-dialog olc-propose" role="dialog" aria-label="Propose new time" data-sim="outlook.propose">
        <h2>Propose new time</h2>
        <p className="olk-muted">
          {ev?.title}: {ev ? `${dayLong(ev.start)}, ${span(ev.start, ev.end)}` : ""}
        </p>
        <div className="olc-form-row">
          <label>Date</label>
          <input type="date" data-sim="outlook.propose.day" value={new Date(p.day).toLocaleDateString("en-CA")} onChange={(e) => e.target.value && ctl.cal.setPropose(id, { day: new Date(`${e.target.value}T00:00`).getTime() })} />
        </div>
        <div className="olc-form-row">
          <label>Start</label>
          <TimeSelect sim="outlook.propose.start" value={p.start} onChange={(v) => ctl.cal.setPropose(id, { start: v })} />
          <label style={{ marginLeft: 12 }}>End</label>
          <TimeSelect sim="outlook.propose.end" value={p.end} onChange={(v) => ctl.cal.setPropose(id, { end: v })} />
        </div>
        {busy.length > 0 ? <div className="olc-clash">You're busy then: {busy.map((b) => `${b.title} (${span(b.start, b.end)})`).join(", ")}</div> : <div className="olc-free">{TI.tick(14)} You're free then.</div>}
        {p.error && <div className="olc-err">{p.error}</div>}
        <div className="olk-dialog-foot">
          <button className="olk-btn" data-primary="true" data-sim="outlook.propose.send" onClick={() => ctl.cal.sendPropose(id)}>
            Send
          </button>
          <button className="olk-btn" data-sim="outlook.propose.cancel" onClick={() => ctl.cal.closePropose(id)}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

function TimeSelect({ sim, value, onChange }: { sim: string; value: string; onChange: (v: string) => void }) {
  const list = TIMES.includes(value) ? TIMES : [...TIMES, value].sort();
  return (
    <select className="olc-select" data-sim={sim} value={value} onChange={(e) => onChange(e.target.value)}>
      {list.map((t) => (
        <option key={t} value={t}>
          {t}
        </option>
      ))}
    </select>
  );
}

/* ---------- New event ---------- */

function EventForm({ id, d }: { id: string; d: EventDraft }) {
  const { ctl, s } = useSim();
  const c = ctl.cal;
  const sug = d.input.trim() ? c.suggestions(d) : [];
  const start = timeOn(d.day, d.start);
  const end = timeOn(d.day, d.end);
  const slot = start !== null && end !== null && end > start ? { start, end } : null;
  const cal = calOf(s.mail);
  const busy = slot ? whoIsBusy(cal, slot, d.required, d.existing ? d.id : undefined) : [];
  const day = eventsBetween(cal, d.day, d.day + DAY).filter((e) => e.id !== d.id);
  return (
    <div className="olc-form" data-sim="outlook.ev.form">
      <div className="olc-form-bar">
        {d.required.length ? (
          <button className="olk-btn" data-primary="true" data-sim="outlook.ev.send" onClick={() => c.saveDraft(id, true)}>
            {TI.send(16)} Send
          </button>
        ) : (
          <button className="olk-btn" data-primary="true" data-sim="outlook.ev.save" onClick={() => c.saveDraft(id, false)}>
            Save
          </button>
        )}
        <button className="olk-btn" data-sim="outlook.ev.discard" onClick={() => c.discardDraft(id)}>
          {TI.trash(14)} Discard
        </button>
        <span style={{ flex: 1 }} />
        <span className="olc-form-k">Busy</span>
        <span className="olc-form-k">Reminder: 15 minutes before</span>
      </div>
      {d.error && <div className="olc-err" data-sim="outlook.ev.error">{d.error}</div>}
      <div className="olc-form-cols">
        <div className="olc-form-left">
          <div className="olc-form-title">
            <input data-sim="outlook.ev.title" placeholder="Add a title" value={d.title} onChange={(e) => c.setDraft(id, { title: e.target.value })} />
            <span className="olc-teams">
              <span>Teams meeting</span>
              <button className="olc-switch" role="switch" aria-checked={d.teams} data-on={d.teams} data-sim="outlook.ev.teams" onClick={() => c.setDraft(id, { teams: !d.teams })}>
                <span />
              </button>
            </span>
          </div>
          <div className="olc-form-row olc-form-people">
            {TI.people(18)}
            <div className="olc-people">
              {d.required.map((r) => (
                <span key={r.address} className="olk-chip" data-invalid={r.invalid ? "true" : undefined}>
                  <span className="olc-chipav" style={{ background: avatarColour(r) }}>
                    {initials(r)}
                  </span>
                  {r.name}
                  <button aria-label={`Remove ${r.name}`} onClick={() => c.removeAttendee(id, r.address)}>
                    {TI.close(10)}
                  </button>
                </span>
              ))}
              <input
                data-sim="outlook.ev.to"
                placeholder={d.required.length ? "" : "Invite attendees"}
                value={d.input}
                spellCheck={false}
                onChange={(e) => c.setInput(id, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === "Tab" || e.key === ";") {
                    if (d.input.trim()) {
                      e.preventDefault();
                      c.commitInput(id);
                    }
                  }
                }}
              />
              {sug.length > 0 && (
                <div className="olc-sug" data-sim="outlook.ev.suggestions">
                  {sug.map((p) => (
                    <button key={p.address} className="olc-sug-row" data-sim={`outlook.ev.pick.${p.address}`} onMouseDown={(e) => e.preventDefault()} onClick={() => c.addAttendee(id, p)}>
                      <span className="olc-chipav" style={{ background: avatarColour(p) }}>
                        {initials(p)}
                      </span>
                      <span>
                        {p.name}
                        <span className="olk-muted">{p.address}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="olc-form-row">
            {TI.clock(18)}
            <input className="olc-date" type="date" data-sim="outlook.ev.day" value={new Date(d.day).toLocaleDateString("en-CA")} onChange={(e) => e.target.value && c.setDraft(id, { day: new Date(`${e.target.value}T00:00`).getTime() })} />
            <TimeSelect sim="outlook.ev.start" value={d.start} onChange={(v) => c.setDraft(id, { start: v })} />
            <span className="olk-muted">to</span>
            <TimeSelect sim="outlook.ev.end" value={d.end} onChange={(v) => c.setDraft(id, { end: v })} />
            <button className="olk-btn olc-sa" data-on={d.assistant} data-sim="outlook.ev.assistant" onClick={() => c.setDraft(id, { assistant: !d.assistant })}>
              Scheduling Assistant
            </button>
          </div>
          {d.assistant && <Assistant id={id} d={d} />}
          {busy.length > 0 && (
            <div className="olc-clash" data-sim="outlook.ev.busy">
              {busy.map((b) => (b.who.address === ME.address ? `You have ${b.title ?? "something"} then (${span(b.start, b.end)})` : `${b.who.name} is busy then (${span(b.start, b.end)})`)).join(". ")}.
            </div>
          )}
          {!d.teams && (
            <div className="olc-form-row">
              {TI.location(18)}
              <input className="olc-line" data-sim="outlook.ev.location" placeholder="Add a location" value={d.location} onChange={(e) => c.setDraft(id, { location: e.target.value })} />
            </div>
          )}
          {d.teams && (
            <div className="olc-form-row olc-teamsnote">
              {TI.video(18)} A Teams meeting link is added when you send it.
            </div>
          )}
          <textarea className="olc-desc" data-sim="outlook.ev.body" placeholder="Add a description or attach documents" value={d.body} onChange={(e) => c.setDraft(id, { body: e.target.value })} />
        </div>
        <div className="olc-form-day" aria-label="Your day">
          <div className="olc-inv-day-h">{dayLong(d.day)}</div>
          <div className="olc-form-dayg">
            {Array.from({ length: LAST - FIRST }, (_, i) => (
              <span key={i} className="olc-inv-hr" style={{ top: i * 30 }}>
                {String(FIRST + i).padStart(2, "0")}:00
              </span>
            ))}
            {day.map((e) => (
              <span key={e.id} className="olc-inv-ev" data-clash={!!slot && overlaps(e, slot)} style={{ top: Math.max(0, ((e.start - d.day) / HOUR - FIRST) * 30), height: Math.max(12, ((e.end - e.start) / HOUR) * 30 - 2) }}>
                {e.title}
              </span>
            ))}
            {slot && (
              <span className="olc-inv-ev olc-inv-this" data-clash={busy.some((b) => b.who.address === ME.address)} style={{ top: Math.max(0, ((slot.start - d.day) / HOUR - FIRST) * 30), height: Math.max(12, ((slot.end - slot.start) / HOUR) * 30 - 2) }}>
                {d.title || "New event"}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Everyone's day on one timeline: busy blocks, and the meeting's box (green when all are free). */
function Assistant({ id, d }: { id: string; d: EventDraft }) {
  const { ctl, s } = useSim();
  const cal = calOf(s.mail);
  const start = timeOn(d.day, d.start);
  const end = timeOn(d.day, d.end);
  const people = [ME, ...d.required];
  const W = 34;
  const x = (t: number) => ((t - d.day) / HOUR - FIRST) * W;
  const ok = start !== null && end !== null && whoIsBusy(cal, { start, end }, d.required, d.existing ? d.id : undefined).length === 0;
  const pick = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const k = r.width / ((LAST - FIRST) * W);
    const hrs = (e.clientX - r.left) / k / W + FIRST;
    const half = Math.floor(hrs * 2) / 2;
    const len = start !== null && end !== null ? end - start : HOUR / 2;
    const st = d.day + half * HOUR;
    ctl.cal.setDraft(id, { start: hm(st), end: hm(st + len) });
  };
  return (
    <div className="olc-sa-panel" data-sim="outlook.ev.assistantPanel">
      <div className="olc-sa-head">
        <span />
        <div className="olc-sa-hours" style={{ width: (LAST - FIRST) * W }}>
          {Array.from({ length: LAST - FIRST }, (_, i) => (
            <span key={i} style={{ left: i * W }}>
              {FIRST + i}
            </span>
          ))}
        </div>
      </div>
      {people.map((p) => (
        <div key={p.address} className="olc-sa-row">
          <span className="olc-sa-name">{p.address === ME.address ? "You" : p.name}</span>
          <div className="olc-sa-line" style={{ width: (LAST - FIRST) * W }} onClick={pick}>
            {busyOf(cal, p.address, d.day + FIRST * HOUR, d.day + LAST * HOUR, d.existing ? d.id : undefined).map((b, i) => (
              <span key={i} className="olc-sa-busy" style={{ left: Math.max(0, x(b.start)), width: Math.max(4, x(b.end) - Math.max(0, x(b.start))) }} />
            ))}
          </div>
        </div>
      ))}
      {start !== null && end !== null && <span className="olc-sa-slot" data-ok={ok} style={{ left: 110 + x(start), width: Math.max(6, x(end) - x(start)), height: people.length * 26 + 4 }} />}
      <div className="olc-sa-status" data-ok={ok}>
        {ok ? "Everyone is free then." : "Someone is busy then. Click a clear spot on the timeline to move the meeting."}
      </div>
    </div>
  );
}
