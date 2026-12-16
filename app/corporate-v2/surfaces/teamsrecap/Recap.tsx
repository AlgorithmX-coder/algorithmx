"use client";

/* The new Microsoft Teams on a meeting's Recap tab (M1), as a props-driven
 * surface. Built from Microsoft's own support and Learn screenshots of
 * 2024 to 2026 ("Recap in Microsoft Teams", "Catch up on meetings with
 * Microsoft Copilot in Teams", "Intelligent recap for Teams calls,
 * meetings, and events") and on the approved inbox Teams' stylesheet
 * (inbox/teams.css, not edited) for the title bar, the app rail and the
 * chat list, so it cannot drift from the Teams chat surface:
 *
 *  - The meeting chat's header (title, Chat / Shared / Recap, Join, the
 *    attendee count) and the recap bar (date, Share, Copilot).
 *  - The recording card with Speakers (each speaker's turns drawn from
 *    the transcript), and the Files card.
 *  - AI summary: Meeting notes in sections with bullet points, and
 *    Follow-up tasks (by default only with Copilot, see aiNotes);
 *    Mentions; Transcript with speakers and times.
 *  - The Copilot pane, for questions about the meeting (only when the
 *    learner's tool is Copilot).
 *  - Pickable sentences: with `pickable`, every note line and task is a
 *    sentence that shades on hover the way a text selection would, and a
 *    click reports its index (see recapPickables for the order). Copilot
 *    replies given as `sentences` are pickable the same way.
 *
 * Content and every decision come from the caller; no course wording. */

import "@/app/corporate-v2/inbox/teams.css";
import "@/app/corporate-v2/tools/extras.css";
import "./recap.css";
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { WinCaps } from "@/app/corporate-v2/inbox/Desktop";
import { AppIcon, Fl } from "@/app/corporate-v2/inbox/icons";
import { avatarColour } from "@/app/corporate-v2/inbox/Outlook";
import { initials } from "@/app/corporate-v2/inbox/data";
import type { ToolId } from "@/app/corporate-v2/shell/Workstation";
import { ComposerStop, Md, sendKeys, useAutoGrow, useFollow } from "@/app/corporate-v2/tools/shared";
import { Sentences, useMaybe } from "@/app/corporate-v2/tools/extras";
import { FLT } from "./fluent";
import type { RecapChatRow, RecapCopilotState, RecapFile, RecapLine, RecapMention, RecapPerson, RecapSection, RecapTab, RecapTask } from "./types";

export type TeamsRecapProps = {
  me: { name: string };
  firmName: string;
  meeting: {
    title: string;
    /** As the date picker shows it: "02/12/2026 09:00 - 09:14". */
    when: string;
    /** The recording's length in seconds (default: the last transcript
     * line plus half a minute). */
    seconds?: number;
    attendees: RecapPerson[];
    /** On the recording's title card. */
    organiser?: string;
    recordedBy?: string;
    /** The recording's date as its title card prints it ("2026-12-02 09:00 UTC"). */
    recordedAt?: string;
    files?: RecapFile[];
  };
  notes: RecapSection[];
  tasks: RecapTask[];
  mentions?: RecapMention[];
  transcript: RecapLine[];
  /** The open tab (controlled when given). */
  tab?: RecapTab;
  onTab?: (t: RecapTab) => void;
  /** Note lines and tasks become pickable sentences. */
  pickable?: boolean;
  /** A note line or task was clicked: its index in recapPickables order. */
  onPickNote?: (index: number) => void;
  /** A time in the notes or transcript was clicked. Nothing plays. */
  onTime?: (at: string) => void;

  /** The learner's AI tool. Copilot's buttons and pane appear only when
   * this is "copilot". */
  tool?: ToolId;
  /** The AI summary (notes and follow-up tasks). It comes with a Copilot
   * or Teams Premium licence, so by default it shows only with tool
   * "copilot"; pass true for a firm on Teams Premium without Copilot, or
   * false to hide it. Without it the recap opens on the transcript. */
  aiNotes?: boolean;
  /** The Copilot pane: open when set (only with tool "copilot"). */
  copilot?: RecapCopilotState | null;
  /** Copilot on the header or recap bar, or the pane's close. */
  onCopilot?: (open: boolean) => void;

  /** "main": the Teams window with the app rail and chat list (default).
   * "window": the meeting popped out into its own window. */
  layout?: "main" | "window";
  /** Other chats in the list (main layout), newest first. */
  chats?: RecapChatRow[];
  /** The meeting row's preview line in the chat list. */
  listPreview?: string;
};

/** Every pickable sentence in display order: each section's line, then its
 * bullets, section by section; then the follow-up tasks. onPickNote reports
 * an index into this list. */
export function recapPickables(notes: RecapSection[], tasks: RecapTask[]): string[] {
  const out: string[] = [];
  for (const s of notes) {
    if (s.text) out.push(s.text);
    for (const b of s.bullets ?? []) out.push(b);
  }
  for (const t of tasks) out.push(t.text);
  return out;
}

/** "13:40" or "1:02:05" to seconds. */
export function secondsOf(at: string): number {
  return at
    .split(":")
    .map((x) => Number(x) || 0)
    .reduce((acc, n) => acc * 60 + n, 0);
}

/** Seconds as the player prints them: "02:05", or "1:02:05" past an hour. */
export function clockOf(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  const mm = String(m).padStart(2, "0");
  const ss = String(sec).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Each speaker's turns as [start, end] seconds, from the transcript. */
export function speakerTurns(lines: RecapLine[], total: number): Map<string, [number, number][]> {
  const out = new Map<string, [number, number][]>();
  lines.forEach((l, i) => {
    const start = secondsOf(l.at);
    const end = i + 1 < lines.length ? secondsOf(lines[i + 1].at) : total;
    const list = out.get(l.speaker) ?? [];
    list.push([start, Math.max(start + 1, end)]);
    out.set(l.speaker, list);
  });
  return out;
}

/* Teams' speaker colours on the Speakers view, in order. */
const SPEAKER = ["#0f6cbd", "#498205", "#8764b8", "#ca5010", "#c50f1f", "#038387"];

function T({ n, s = 20, className }: { n: string; s?: number; className?: string }) {
  const icon = FLT[n];
  if (!icon) return <Fl n={n} s={s} className={className} />;
  return <svg width={s} height={s} viewBox={icon[0]} fill="currentColor" className={className} aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: icon[1] }} />;
}

function Av({ name, s, presence }: { name: string; s: number; presence?: boolean }) {
  return (
    <span className="ibt-av" style={{ width: s, height: s, background: avatarColour(name), fontSize: Math.round(s * 0.38) }} aria-hidden="true">
      {initials(name)}
      {presence && <i className="ibt-presence" />}
    </span>
  );
}

function CopilotMark({ s = 20 }: { s?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="tmr-mark" src="/corporate-v2/brand/copilot.png" width={s} height={s} alt="" draggable={false} />;
}

const FILE_COLOUR: Record<RecapFile["kind"], [string, string]> = {
  word: ["#185ABD", "W"],
  excel: ["#107C41", "X"],
  powerpoint: ["#C43E1C", "P"],
  pdf: ["#D13438", "PDF"],
};

function FileIcon({ kind, s = 24 }: { kind: RecapFile["kind"]; s?: number }) {
  const [c, letter] = FILE_COLOUR[kind];
  return (
    <svg width={s} height={s} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M9 3h13l7 7v17a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" fill="#fff" stroke="#c8c8c8" />
      <path d="M22 3v5.5a1.5 1.5 0 0 0 1.5 1.5H29" fill="#f3f3f3" stroke="#c8c8c8" />
      <rect x="2" y="12" width={letter.length > 1 ? 17 : 13} height="13" rx="2" fill={c} />
      <text x={letter.length > 1 ? 10.5 : 8.5} y="21.6" textAnchor="middle" fontSize={letter.length > 1 ? 6.6 : 9} fontWeight="700" fill="#fff" fontFamily="Segoe UI, sans-serif">
        {letter}
      </text>
    </svg>
  );
}

function Thumbs({ label, onFeedback }: { label?: string; onFeedback?: (up: boolean) => void }) {
  const [v, setV] = useState<null | boolean>(null);
  const rate = (up: boolean) => {
    setV(up);
    onFeedback?.(up);
  };
  return (
    <span className="tmr-thumbs">
      {label && <span>{label}</span>}
      <button type="button" className="tmr-ib tmr-ib-sm" title="Like" aria-label="Like" aria-pressed={v === true} onClick={() => rate(true)}>
        <T n="thumb_like_20_regular" s={16} />
      </button>
      <button type="button" className="tmr-ib tmr-ib-sm" title="Dislike" aria-label="Dislike" aria-pressed={v === false} onClick={() => rate(false)}>
        <T n="thumb_dislike_20_regular" s={16} />
      </button>
    </span>
  );
}

export function TeamsRecapSurface(props: TeamsRecapProps) {
  const { me, firmName, meeting, layout = "main" } = props;
  const cp = props.tool === "copilot";
  const pane = cp ? props.copilot ?? null : null;
  const [tab, setTab] = useMaybe<RecapTab>(props.tab, props.onTab, "summary");
  /* A window as narrow as a phone shows one pane at a time, as the Teams
   * phone app does: the meeting filling the width with a back arrow to the
   * chat list, or the list, where the meeting's row brings it back. The CSS
   * decides by width (recap.css); this says which pane is in front. */
  const [toList, setToList] = useState(false);

  const header = (
    <header className="tmr-head">
      {layout === "main" && (
        <button type="button" className="tmr-ib tmr-back" title="Back to Chat" aria-label="Back to Chat" onClick={() => setToList(true)}>
          <Fl n="arrow_forward_20_regular" s={20} style={{ transform: "scaleX(-1)" }} />
        </button>
      )}
      <span className="tmr-tile" aria-hidden="true">
        <T n="calendar_ltr_20_regular" s={20} />
      </span>
      <h1 className="tmr-title" title={meeting.title}>
        {meeting.title}
      </h1>
      <nav className="tmr-tabs" aria-label="Meeting">
        <span className="tmr-tab">Chat</span>
        <span className="tmr-tab">Shared</span>
        <span className="tmr-tab" data-active="true" aria-current="page">
          Recap
        </span>
        <span className="tmr-ib tmr-ib-sm" title="Add a tab">
          <T n="add_circle_20_regular" s={18} />
        </span>
      </nav>
      <span className="tmr-head-acts">
        <span className="tmr-join">Join</span>
        <span className="tmr-count" title={`View participants`}>
          <T n="people_add_20_regular" s={20} />
          {meeting.attendees.length}
        </span>
        <span className="tmr-ib tmr-extra" title="Meeting details">
          <T n="text_bullet_list_ltr_20_regular" s={20} />
        </span>
        {cp && (
          <>
            <i className="tmr-vsep" />
            <button type="button" className="tmr-ib" title="Copilot" aria-label="Copilot" aria-pressed={!!pane} onClick={() => props.onCopilot?.(!pane)}>
              <CopilotMark s={20} />
            </button>
          </>
        )}
        {layout === "main" && (
          <span className="tmr-ib tmr-extra" title="Open in new window">
            <T n="window_new_20_regular" s={20} />
          </span>
        )}
      </span>
    </header>
  );

  const meetingEl = (
    <section className="tmr-meet" aria-label={meeting.title}>
      {header}
      <div className="tmr-bar">
        <span className="tmr-date">
          {meeting.when}
          <T n="chevron_down_20_regular" s={16} />
        </span>
        <span className="tmr-grow" />
        <span className="tmr-barbtn tmr-extra">
          <T n="share_20_regular" s={18} />
          Share
          <T n="chevron_down_12_regular" s={12} />
        </span>
        {cp && (
          <button type="button" className="tmr-barbtn" data-on={!!pane} onClick={() => props.onCopilot?.(!pane)}>
            <CopilotMark s={18} />
            Copilot
          </button>
        )}
        <span className="tmr-ib tmr-ib-sm tmr-extra" title="More options">
          <T n="more_horizontal_20_regular" s={18} />
        </span>
      </div>
      <div className="tmr-body">
        <div className="tmr-cols">
          <RecordingCard props={props} />
          <div className="tmr-right">
            {meeting.files && meeting.files.length > 0 && (
              <section className="tmr-card tmr-files" aria-label="Files">
                <div className="tmr-card-head">
                  <b>Files</b>
                  <span className="tmr-link">See all</span>
                </div>
                <div className="tmr-files-row">
                  {meeting.files.map((f) => (
                    <span key={f.name} className="tmr-file" title={f.name}>
                      <FileIcon kind={f.kind} s={22} />
                      <span>{f.name}</span>
                    </span>
                  ))}
                </div>
              </section>
            )}
            <NotesCard props={props} tab={tab} setTab={setTab} />
          </div>
        </div>
      </div>
    </section>
  );

  return (
    <div className="ibt tmr" data-layout={layout} data-copilot={!!pane} data-show={layout === "main" ? (toList ? "list" : "meet") : undefined}>
      {layout === "main" ? (
        <div className="ibt-titlebar">
          <span className="ibt-tb-nav" aria-hidden="true">
            <Fl n="arrow_forward_20_regular" s={16} style={{ transform: "scaleX(-1)" }} />
            <Fl n="arrow_forward_20_regular" s={16} />
          </span>
          <span className="ibt-search" aria-hidden="true">
            <Fl n="search_20_regular" s={16} />
            Search
          </span>
          <span className="ibt-tb-right" aria-hidden="true">
            <span className="ibt-tbi">
              <Fl n="more_horizontal_20_regular" s={18} />
            </span>
            <span className="ibt-me">
              <span className="ibt-me-org">{firmName}</span>
              <span className="ibt-av" style={{ width: 28, height: 28, background: "#5b5fc7", fontSize: 11 }}>
                {initials(me.name)}
                <i className="ibt-presence" />
              </span>
            </span>
          </span>
          <WinCaps />
        </div>
      ) : (
        <div className="ibt-titlebar tmr-wintitle">
          <span className="tmr-wintitle-l">
            <AppIcon app="teams" s={16} />
            <span>{meeting.title} | Microsoft Teams</span>
          </span>
          <WinCaps />
        </div>
      )}
      <div className="ibt-body">
        {layout === "main" && (
          <>
            <nav className="ibt-rail" aria-label="Apps">
              <RailBtn icon="alert_24_regular" label="Activity" />
              <RailBtn icon="chat_24_filled" label="Chat" active badge={(props.chats ?? []).filter((c) => c.unread).length} />
              <RailBtn icon="people_team_24_regular" label="Teams" />
              <RailBtn icon="calendar_24_regular" label="Calendar" />
              <RailBtn icon="call_24_regular" label="Calls" />
              <RailBtn icon="apps_24_regular" label="Apps" />
            </nav>
            <section className="ibt-list tmr-list" aria-label="Chat list">
              <div className="ibt-list-head">
                <b>Chat</b>
                <span className="ibt-ibtn" title="Filter">
                  <Fl n="filter_20_regular" s={18} />
                </span>
                <span className="ibt-ibtn" title="New message">
                  <Fl n="compose_20_regular" s={18} />
                </span>
              </div>
              {cp && (
                <div className="ibt-row tmr-row-copilot">
                  <CopilotMark s={32} />
                  <span className="ibt-row-main">
                    <span className="ibt-row-name">Copilot</span>
                  </span>
                </div>
              )}
              <div className="ibt-list-sec">
                <Fl n="chevron_down_12_regular" s={10} />
                Recent
              </div>
              <div
                className="ibt-row tmr-row"
                data-active="true"
                role="button"
                tabIndex={0}
                aria-label={`Open ${meeting.title}`}
                onClick={() => setToList(false)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setToList(false);
                  }
                }}
              >
                <span className="tmr-rowtile" aria-hidden="true">
                  <T n="calendar_ltr_20_regular" s={16} />
                </span>
                <span className="ibt-row-main">
                  <span className="ibt-row-l1">
                    <span className="ibt-row-name">{meeting.title}</span>
                    <span className="ibt-row-time">{meeting.when.split(" ")[0]}</span>
                  </span>
                  <span className="ibt-row-prev">{props.listPreview ?? " "}</span>
                </span>
              </div>
              {(props.chats ?? []).map((c) => (
                <div key={c.id} className="ibt-row tmr-row" data-unread={!!c.unread}>
                  <Av name={c.name} s={32} presence />
                  <span className="ibt-row-main">
                    <span className="ibt-row-l1">
                      <span className="ibt-row-name">{c.name}</span>
                      <span className="ibt-row-time">{c.time}</span>
                    </span>
                    <span className="ibt-row-prev">{c.preview}</span>
                  </span>
                </div>
              ))}
            </section>
          </>
        )}
        {meetingEl}
        {pane && <CopilotPane p={pane} onClose={() => props.onCopilot?.(false)} />}
      </div>
    </div>
  );
}

function RailBtn({ icon, label, active, badge }: { icon: string; label: string; active?: boolean; badge?: number }) {
  return (
    <span className="ibt-rail-btn" data-active={!!active} title={label}>
      <span className="ibt-rail-ico">
        <Fl n={icon} s={22} />
        {!!badge && <i className="ibt-rail-badge">{badge}</i>}
      </span>
      <span className="ibt-rail-label">{label}</span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* The recording and Speakers                                          */
/* ------------------------------------------------------------------ */

function RecordingCard({ props }: { props: TeamsRecapProps }) {
  const { meeting, transcript } = props;
  const total = meeting.seconds ?? (transcript.length ? secondsOf(transcript[transcript.length - 1].at) + 30 : 60);
  const turns = useMemo(() => speakerTurns(transcript, total), [transcript, total]);
  /* Speakers in order of first word, then anyone who never spoke. */
  const speakers = useMemo(() => {
    const seen: string[] = [];
    transcript.forEach((l) => !seen.includes(l.speaker) && seen.push(l.speaker));
    meeting.attendees.forEach((a) => !seen.includes(a.name) && seen.push(a.name));
    return seen;
  }, [transcript, meeting.attendees]);
  const [view, setView] = useState<"speakers" | "topics" | "chapters">("speakers");
  const [all, setAll] = useState(false);
  const shown = all ? speakers : speakers.slice(0, 5);
  return (
    <section className="tmr-card tmr-rec" aria-label="Recording">
      <div className="tmr-video">
        <div className="tmr-video-brand">Microsoft Teams</div>
        <div className="tmr-video-title">{meeting.title}</div>
        {meeting.recordedAt && <div className="tmr-video-date">{meeting.recordedAt}</div>}
        <div className="tmr-video-by">
          {meeting.recordedBy && (
            <span>
              <small>Recorded by</small>
              {meeting.recordedBy}
            </span>
          )}
          {meeting.organiser && (
            <span>
              <small>Organised by</small>
              {meeting.organiser}
            </span>
          )}
        </div>
        <div className="tmr-seek" aria-hidden="true">
          <i />
        </div>
        <div className="tmr-controls" aria-hidden="true">
          <T n="play_20_regular" s={18} />
          <span className="tmr-skip">10</span>
          <span className="tmr-skip tmr-skip-f">10</span>
          <span className="tmr-time">
            {clockOf(0)} / {clockOf(total)}
          </span>
          <span className="tmr-grow" />
          <span className="tmr-cc">CC</span>
          <span className="tmr-speed">1x</span>
          <T n="settings_20_regular" s={16} />
          <T n="full_screen_maximize_20_regular" s={16} />
        </div>
        <span className="tmr-play" aria-hidden="true">
          <T n="play_24_filled" s={26} />
        </span>
      </div>
      <div className="tmr-pills tmr-pills-sm" role="tablist" aria-label="Recording view">
        {(["speakers", "topics", "chapters"] as const).map((v) => (
          <button key={v} type="button" role="tab" aria-selected={view === v} className="tmr-pill" data-on={view === v} onClick={() => setView(v)}>
            {v === "speakers" ? "Speakers" : v === "topics" ? "Topics" : "Chapters"}
          </button>
        ))}
      </div>
      <div className="tmr-speakers">
        {view === "speakers" &&
          shown.map((name) => {
            const colour = SPEAKER[speakers.indexOf(name) % SPEAKER.length];
            return (
              <div key={name} className="tmr-spk">
                <span className="tmr-spk-who">
                  <Av name={name} s={24} />
                  {name}
                </span>
                <span className="tmr-spk-line" aria-hidden="true">
                  {(turns.get(name) ?? []).map(([a, b], i) => (
                    <i key={i} style={{ left: `${(a / total) * 100}%`, width: `${Math.max(0.8, ((b - a) / total) * 100)}%`, background: colour }} />
                  ))}
                </span>
              </div>
            );
          })}
      </div>
      <div className="tmr-rec-foot">
        {view === "speakers" && speakers.length > 5 && (
          <button type="button" className="tmr-link" onClick={() => setAll(!all)}>
            {all ? "Show fewer speakers" : `Show all ${speakers.length} speakers`}
            <T n={all ? "chevron_up_20_regular" : "chevron_down_20_regular"} s={14} />
          </button>
        )}
        <span className="tmr-grow" />
        <Thumbs label="Is this info useful?" />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* AI summary, Mentions, Transcript                                    */
/* ------------------------------------------------------------------ */

function NotesCard({ props, tab: asked, setTab }: { props: TeamsRecapProps; tab: RecapTab; setTab: (t: RecapTab) => void }) {
  const mentions = props.mentions ?? [];
  const ai = props.aiNotes ?? props.tool === "copilot";
  const tab: RecapTab = !ai && asked === "summary" ? "transcript" : asked;
  const pill = (id: RecapTab | "custom", label: string) =>
    id === "custom" ? (
      <span key={id} className="tmr-pill" role="tab" aria-selected="false">
        {label}
      </span>
    ) : (
      <button key={id} type="button" role="tab" aria-selected={tab === id} className="tmr-pill" data-on={tab === id} onClick={() => setTab(id)}>
        {label}
      </button>
    );
  return (
    <section className="tmr-card tmr-notes" aria-label="Recap">
      <div className="tmr-pills" role="tablist">
        {ai && pill("summary", "AI summary")}
        {ai && pill("custom", "Custom summary")}
        {pill("mentions", mentions.length ? `Mentions (${mentions.length})` : "Mentions")}
        {pill("transcript", "Transcript")}
      </div>
      <div className="tmr-notes-scroll">
        {tab === "summary" && <Summary props={props} />}
        {tab === "mentions" && <Mentions list={mentions} />}
        {tab === "transcript" && <Transcript lines={props.transcript} onTime={props.onTime} />}
      </div>
    </section>
  );
}

function Summary({ props }: { props: TeamsRecapProps }) {
  const { notes, tasks, pickable, onPickNote } = props;
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const isOpen = (id: string) => open[id] ?? true;
  const allOpen = notes.every((s) => isOpen(s.id));
  let k = 0;
  const pick = (text: string): ReactNode => {
    const i = k++;
    if (!pickable) return text;
    return (
      <span
        className="tx-sent"
        role="button"
        tabIndex={0}
        onClick={() => onPickNote?.(i)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onPickNote?.(i);
          }
        }}
      >
        {text}
      </span>
    );
  };
  const copy = () => {
    try {
      void navigator.clipboard?.writeText(recapPickables(notes, tasks).join("\n"));
    } catch {
      /* clipboard refused: nothing lost */
    }
  };
  return (
    <div className="tmr-sum">
      <div className="tmr-sum-top">
        <span>AI-generated content may be incorrect</span>
        <button type="button" className="tmr-ib tmr-ib-sm" title="Copy" aria-label="Copy" onClick={copy}>
          <T n="copy_20_regular" s={16} />
        </button>
      </div>
      <div className="tmr-sum-h">
        <h2>Meeting notes</h2>
        <button type="button" className="tmr-link" onClick={() => setOpen(Object.fromEntries(notes.map((s) => [s.id, !allOpen])))}>
          {allOpen ? "Collapse all" : "Expand all"}
        </button>
      </div>
      <ul className="tmr-secs">
        {notes.map((s) => {
          const o = isOpen(s.id);
          const hasMore = !!s.bullets?.length;
          const line = s.text ? pick(s.text) : null;
          const bullets = (s.bullets ?? []).map((b) => pick(b));
          return (
            <li key={s.id} className="tmr-sec" data-open={o}>
              <button type="button" className="tmr-caret" aria-label={o ? "Collapse" : "Expand"} aria-expanded={o} disabled={!hasMore} onClick={() => setOpen((x) => ({ ...x, [s.id]: !o }))}>
                <T n={o && hasMore ? "caret_down_12_filled" : "caret_right_12_filled"} s={12} />
              </button>
              <div className="tmr-sec-body">
                <p>
                  <b>{s.heading}:</b> {line}
                  {s.at && (
                    <button type="button" className="tmr-at" onClick={() => props.onTime?.(s.at!)}>
                      {s.at}
                    </button>
                  )}
                </p>
                {hasMore && o && (
                  <ul className="tmr-bul">
                    {bullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="tmr-useful">
        <Thumbs label="Are these notes useful?" />
      </div>
      {tasks.length > 0 && (
        <>
          <div className="tmr-sum-h">
            <h2>Follow-up tasks</h2>
          </div>
          <ul className="tmr-tasks">
            {tasks.map((t) => (
              <li key={t.id}>
                <span className="tmr-check" aria-hidden="true">
                  <T n="checkbox_unchecked_20_regular" s={18} />
                </span>
                <span className="tmr-task-text">{pick(t.text)}</span>
                {t.owner && <span className="tmr-owner">@{t.owner}</span>}
              </li>
            ))}
          </ul>
          <div className="tmr-useful">
            <Thumbs label="Are these tasks useful?" />
          </div>
        </>
      )}
    </div>
  );
}

function Mentions({ list }: { list: RecapMention[] }) {
  return (
    <div className="tmr-sum">
      <div className="tmr-sum-top">
        <span>AI-generated content may be incorrect</span>
      </div>
      {list.map((m) => {
        const parts = m.text.split(m.name);
        return (
          <div key={m.id} className="tmr-mention">
            <span className="tmr-mention-av">
              <Av name={m.who} s={36} />
              <i aria-hidden="true">
                <T n="mention_20_regular" s={11} />
              </i>
            </span>
            <div>
              <div className="tmr-mention-who">
                <b>{m.who}</b> mentioned you <span className="tmr-dot">·</span> {m.at}
              </div>
              <p>
                {parts.map((p, i) => (
                  <span key={i}>
                    {i > 0 && <b className="tmr-named">{m.name}</b>}
                    {p}
                  </span>
                ))}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Transcript({ lines, onTime }: { lines: RecapLine[]; onTime?: (at: string) => void }) {
  return (
    <div className="tmr-tr">
      <div className="tmr-tr-tools">
        <span className="tmr-tr-search">
          <T n="search_20_regular" s={16} />
          Search transcript
        </span>
        <span className="tmr-ib tmr-ib-sm" title="More options">
          <T n="more_horizontal_20_regular" s={18} />
        </span>
      </div>
      {lines.map((l, i) => {
        const same = i > 0 && lines[i - 1].speaker === l.speaker;
        return (
          <div key={l.id} className="tmr-tr-line" data-cont={same}>
            {same ? <span className="tmr-tr-gap" /> : <Av name={l.speaker} s={28} />}
            <div className="tmr-tr-main">
              {!same && (
                <div className="tmr-tr-who">
                  <b>{l.speaker}</b>
                  <button type="button" className="tmr-tr-at" onClick={() => onTime?.(l.at)}>
                    {l.at}
                  </button>
                </div>
              )}
              <p>{l.text}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Copilot in the meeting                                              */
/* ------------------------------------------------------------------ */

function CopilotPane({ p, onClose }: { p: RecapCopilotState; onClose?: () => void }) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  useAutoGrow(ta, p.draft, 120);
  useFollow(log, p.messages);
  const busy = p.messages.some((m) => m.pending);
  const send = useCallback(() => {
    if (p.canSend && !busy) p.onSend();
  }, [p, busy]);
  return (
    <aside className="tmr-cp" aria-label="Copilot">
      <div className="tmr-cp-head">
        <CopilotMark s={22} />
        <b>Copilot</b>
        <span className="tmr-grow" />
        <button type="button" className="tmr-ib tmr-ib-sm" title="Close" aria-label="Close" onClick={() => onClose?.()}>
          <T n="dismiss_20_regular" s={18} />
        </button>
      </div>
      <div className="tmr-cp-log" ref={log}>
        <div className="tmr-cp-intro">
          <div>
            <T n="sparkle_20_regular" s={18} />
            <span>
              <b>Let AI handle the busywork</b>
              Copilot can generate notes, list tasks, and much more, so you don&apos;t have to.
            </span>
          </div>
          <div>
            <T n="search_info_20_regular" s={18} />
            <span>
              <b>Check the facts</b>A response could be inaccurate or incomplete. Share feedback to help Copilot improve.
            </span>
          </div>
          <div>
            <T n="eye_20_regular" s={18} />
            <span>
              <b>It&apos;s your Copilot</b>
              Other people in the meeting can&apos;t see this conversation.
            </span>
          </div>
        </div>
        {p.messages.map((m) =>
          m.role === "user" ? (
            <div key={m.id} className="tmr-cp-user">
              {m.text}
            </div>
          ) : (
            <div key={m.id} className="tmr-cp-reply">
              <div className="tmr-cp-reply-head">
                <b>Copilot</b>
                <span className="tmr-grow" />
                {!m.pending && (
                  <button
                    type="button"
                    className="tmr-ib tmr-ib-sm"
                    title="Copy"
                    aria-label="Copy"
                    onClick={() => {
                      try {
                        void navigator.clipboard?.writeText(m.text);
                      } catch {
                        /* clipboard refused: nothing lost */
                      }
                    }}
                  >
                    <T n="copy_20_regular" s={16} />
                  </button>
                )}
              </div>
              {m.pending && !m.text ? (
                <span className="tmr-dots" role="status" aria-label="Copilot is responding">
                  <i />
                  <i />
                  <i />
                </span>
              ) : (
                <div className="tmr-cp-text">{m.sentences && !m.pending ? <Sentences m={m} onPick={p.onPickSentence} /> : <Md text={m.text} />}</div>
              )}
              {!m.pending && m.text && (
                <div className="tmr-cp-foot">
                  <span>AI-generated content may be incorrect</span>
                  <span className="tmr-grow" />
                  <Thumbs onFeedback={(up) => p.onFeedback?.(m.id, up)} />
                </div>
              )}
            </div>
          ),
        )}
      </div>
      {(p.suggestions?.length ?? 0) > 0 && !busy && (
        <div className="tmr-cp-chips">
          {p.suggestions!.map((s) => (
            <button key={s} type="button" className="tmr-cp-chip" onClick={() => p.onSuggestion?.(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
      <div className="tmr-cp-prompts">
        <button type="button" className="tmr-cp-view" onClick={() => p.onViewPrompts?.()}>
          <T n="book_open_20_regular" s={16} />
          View prompts
        </button>
      </div>
      <ComposerStop note={p.stop} focus={ta} />
      <div className="tmr-cp-box" data-filled={!!p.draft}>
        <textarea
          ref={ta}
          className="tmr-cp-input"
          rows={1}
          value={p.draft}
          placeholder="Ask me anything about this meeting"
          aria-label="Ask me anything about this meeting"
          spellCheck={false}
          onChange={(e) => p.onDraftChange(e.target.value)}
          onKeyDown={sendKeys(p.canSend && !busy, p.onSend)}
        />
        <div className="tmr-cp-tools">
          <span className="tmr-grow" />
          <span className="tmr-ib tmr-ib-sm" title="Prompts">
            <T n="apps_add_in_20_regular" s={18} />
          </span>
          <i className="tmr-vsep" />
          <button type="button" className="tmr-cp-send" data-on={p.canSend && !busy} disabled={!p.canSend || busy} title="Send" aria-label="Send" onClick={send}>
            <T n="send_20_regular" s={18} />
          </button>
        </div>
      </div>
    </aside>
  );
}
