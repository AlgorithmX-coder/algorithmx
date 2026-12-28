"use client";

/* A Teams meeting in its own window, built against Microsoft's published
 * screenshots of the new Teams (2025/2026): the screen before you join
 * ("Computer audio", the camera and microphone switches, "Effects and
 * avatars", Join now), then the call: the control bar across the top
 * (Chat, People, Raise, React, View, More, Camera, Mic, Share, Leave),
 * video tiles with name labels and the speaker's outline, live captions,
 * the share tray (Screen, Window, Include sound), the presenter toolbar
 * with Stop sharing, the red border round what is shared, and the meeting
 * chat and People panels. */

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent as RMouseEvent } from "react";
import { useSim } from "../ctx";
import { Frame } from "../Frame";
import type { TeamsWinState } from "../types";
import type { Win } from "../wm";
import { avatarColour, initials, ME } from "../outlook/mail";
import { calOf, hm } from "../outlook/cal";
import { captionLines, currentAsk, speaking, talkOptions, type MeetingRun } from "./tmMeeting";
import { SCRIPTS } from "./scripts";
import { callPeople, galleryGrid } from "./stageLayout";
import { nameOf, personOf, TEAMS_PEOPLE, type TeamsPerson } from "./tmState";
import { ReactionGlyph, TeamsMark, TI } from "./tmIcons";
import { AppGlyph } from "../icons";

const MEET_REACTIONS = [
  { kind: "like", label: "Like" },
  { kind: "heart", label: "Love" },
  { kind: "applause", label: "Applause" },
  { kind: "laugh", label: "Laugh" },
  { kind: "surprise", label: "Surprise" },
];

/** Re-render every `ms` while mounted (speaker outline, captions, the timer). */
function useTicker(ms = 400) {
  const [, set] = useState(0);
  useEffect(() => {
    const t = setInterval(() => set((n) => n + 1), ms);
    return () => clearInterval(t);
  }, [ms]);
}

const fmtTimer = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const p = (n: number) => String(n).padStart(2, "0");
  return s >= 3600 ? `${Math.floor(s / 3600)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}` : `${p(Math.floor(s / 60))}:${p(s % 60)}`;
};

/* ---------- a person on the call ---------- */

/** A video tile: the person's picture at webcam framing, gently alive, or
 * (no picture, camera off) the large initials on dark grey, as Teams shows it. */
export function Portrait({ address, speaking: on, muted, hand, camera = true, small, delay = 0 }: { address: string; speaking?: boolean; muted?: boolean; hand?: number | boolean; camera?: boolean; small?: boolean; delay?: number }) {
  const p = personOf(address) as TeamsPerson;
  const [broken, setBroken] = useState(false);
  const photo = p.photo && camera && !broken ? `/desk-ready/v2/people/${p.photo}.webp` : null;
  return (
    <div className="tm-tile" data-speaking={on ? "true" : undefined} data-small={small ? "true" : undefined} data-sim={`meeting.tile.${p.name}`}>
      {photo ? (
        <img className="tm-tile-video" src={photo} alt="" draggable={false} onError={() => setBroken(true)} style={{ animationDelay: `${-delay}s` }} />
      ) : (
        <div className="tm-tile-off">
          <span className="tm-tile-disc" style={{ background: avatarColour(p) }}>
            {initials(p)}
          </span>
        </div>
      )}
      {hand ? (
        <span className="tm-tile-hand" title="Hand raised">
          {TI.hand(16, true)}
          {typeof hand === "number" ? <b>{hand}</b> : null}
        </span>
      ) : null}
      <span className="tm-tile-name">
        {muted && <span className="tm-tile-mic">{TI.micOff(13)}</span>}
        {p.name}
        {p.address.includes("harlowpackaging") || p.address.includes("marloweproperty") ? <i> (External)</i> : null}
      </span>
    </div>
  );
}

/** Your own picture: a webcam-like view of a person at a desk, or your initials. */
function SelfTile({ run, talking, small }: { run: MeetingRun | { camera: boolean; mic: boolean; bg: string; hand?: boolean }; talking?: boolean; small?: boolean }) {
  return (
    <div className="tm-tile tm-self" data-speaking={talking ? "true" : undefined} data-small={small ? "true" : undefined} data-bg={run.bg} data-sim="meeting.self">
      {run.camera ? (
        <div className="tm-selfcam" aria-hidden="true">
          <span className="tm-selfcam-room" />
          <span className="tm-selfcam-person" />
        </div>
      ) : (
        <div className="tm-tile-off">
          <span className="tm-tile-disc" style={{ background: avatarColour(ME) }}>
            JM
          </span>
        </div>
      )}
      {run.hand ? <span className="tm-tile-hand">{TI.hand(16, true)}</span> : null}
      <span className="tm-tile-name">
        {!run.mic && <span className="tm-tile-mic">{TI.micOff(13)}</span>}
        You
      </span>
    </div>
  );
}

/* ---------- the meeting window ---------- */

export function MeetingWin({ win, st }: { win: Win; st: TeamsWinState }) {
  const { ctl, s } = useSim();
  useTicker();
  const run = s.teams.meeting;
  const t = ctl.teams;
  const id = win.id;
  const ev = run ? calOf(s.mail).events.find((e) => e.id === run.eventId) : undefined;
  const title = run?.title ?? "Meeting";

  const bar = (drag: { onPointerDown: (e: React.PointerEvent) => void; onDoubleClick: () => void }, caps: React.ReactNode) =>
    run?.stage === "in" && !st.mini ? (
      <ControlBar run={run} winId={id} drag={drag} caps={caps} />
    ) : (
      <div className="tm-mtitle" onPointerDown={drag.onPointerDown} onDoubleClick={drag.onDoubleClick}>
        <TeamsMark size={16} />
        <span>{st.mini ? title : `${title} | Microsoft Teams`}</span>
        <span style={{ flex: 1 }} />
        {caps}
      </div>
    );

  return (
    <Frame win={win} className="tm-win tm-meetwin" bar={bar}>
      <div
        className="tm-meeting"
        data-stage={run?.stage ?? "none"}
        data-mini={st.mini ? "true" : undefined}
        onKeyDown={(e) => {
          if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "m") {
            e.preventDefault();
            t.toggleMic();
          }
        }}
      >
        {!run ? (
          <div className="tm-left">
            <p>This meeting has closed.</p>
            <button className="tm-btn" onClick={() => ctl.closeWin(id, true)}>
              Close
            </button>
          </div>
        ) : run.stage === "prejoin" ? (
          <PreJoin run={run} start={ev?.start} end={ev?.end} />
        ) : run.stage === "left" ? (
          <div className="tm-left" data-sim="meeting.leftscreen">
            <TeamsMark size={40} />
            <h2>You left the meeting</h2>
            <p>{title}</p>
            <div className="tm-left-row">
              <button className="tm-btn" data-primary="true" data-sim="meeting.rejoin" onClick={() => t.rejoin()}>
                Rejoin
              </button>
              <button className="tm-btn" data-sim="meeting.close" onClick={() => ctl.closeWin(id, true)}>
                Close
              </button>
            </div>
          </div>
        ) : st.mini ? (
          <MiniView run={run} />
        ) : (
          <Stage run={run} winId={id} />
        )}
      </div>
    </Frame>
  );
}

/* ---------- before you join ---------- */

function Toggle({ on, sim, label, onClick }: { on: boolean; sim: string; label: string; onClick: () => void }) {
  return (
    <button className="tm-toggle" role="switch" aria-checked={on} aria-label={label} title={label} data-on={on} data-sim={sim} onClick={onClick}>
      <span />
    </button>
  );
}

function PreJoin({ run, start, end }: { run: MeetingRun; start?: number; end?: number }) {
  const { ctl } = useSim();
  const t = ctl.teams;
  const [effects, setEffects] = useState(false);
  const p = run.pre;
  const when = start && end ? `${new Date(start).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })} · ${hm(start)} to ${hm(end)}` : "";
  const audio: { k: typeof p.audio; label: string; icon: React.ReactNode }[] = [
    { k: "phone", label: "Phone audio", icon: TI.phone(18) },
    { k: "room", label: "Room audio", icon: TI.room(18) },
    { k: "none", label: "Don't use audio", icon: TI.noAudio(18) },
  ];
  return (
    <div className="tm-pre" data-sim="meeting.prejoin">
      <div className="tm-pre-head">
        <TeamsMark size={34} />
        <div>
          <h2>{run.title}</h2>
          <p>{when}</p>
        </div>
      </div>
      <div className="tm-pre-body">
        <div className="tm-pre-video">
          {run.guest && (
            <label className="tm-pre-name">
              <span>Type your name</span>
              <input data-sim="meeting.prejoin.name" value={p.name ?? ""} placeholder="Your name" spellCheck={false} onKeyDown={(e) => e.stopPropagation()} onChange={(e) => t.prejoinSet("name", e.target.value)} />
            </label>
          )}
          <div className="tm-pre-preview" data-bg={p.bg}>
            {p.camera ? (
              <div className="tm-selfcam" aria-hidden="true">
                <span className="tm-selfcam-room" />
                <span className="tm-selfcam-person" />
              </div>
            ) : (
              <div className="tm-pre-off">
                {TI.videoOff(22)}
                <b>Your camera is turned off</b>
              </div>
            )}
          </div>
          <div className="tm-pre-vbar">
            <span className="tm-pre-ico">{p.camera ? TI.video(18) : TI.videoOff(18)}</span>
            <Toggle on={p.camera} sim="meeting.prejoin.camera" label={p.camera ? "Turn camera off" : "Turn camera on"} onClick={() => t.prejoinSet("camera", !p.camera)} />
            <span className="tm-vsep" />
            <button className="tm-link" data-sim="meeting.prejoin.effects" onClick={() => setEffects((x) => !x)}>
              {TI.effects(18)} Effects and avatars
            </button>
            <span style={{ flex: 1 }} />
            <button className="tm-ibtn" title="Device settings" aria-label="Device settings" data-sim="meeting.prejoin.settings" onClick={() => setEffects((x) => !x)}>
              {TI.gear(18)}
            </button>
          </div>
          {effects && (
            <div className="tm-effects" data-sim="meeting.prejoin.effectsPanel">
              <div className="tm-effects-h">Backgrounds</div>
              <div className="tm-effects-row">
                {(
                  [
                    ["none", "None"],
                    ["blur", "Standard blur"],
                    ["office", "Office"],
                    ["plain", "Plain wall"],
                  ] as const
                ).map(([k, label]) => (
                  <button key={k} className="tm-bgpick" data-bg={k} data-on={p.bg === k} data-sim={`meeting.bg.${k}`} onClick={() => t.setBackground(k)}>
                    <span />
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="tm-pre-audio">
          <div className="tm-acard" data-on={p.audio === "computer"}>
            <button className="tm-arow" data-sim="meeting.prejoin.audio.computer" onClick={() => t.prejoinSet("audio", "computer")}>
              {TI.computer(20)}
              <b>Computer audio</b>
              <span className="tm-radio" data-on={p.audio === "computer"} />
            </button>
            {p.audio === "computer" && (
              <div className="tm-adevice">
                <div className="tm-adevice-name">
                  PC Mic and Speakers <span style={{ flex: 1 }} /> {TI.gear(16)}
                </div>
                <div className="tm-adevice-row">
                  <span className="tm-pre-ico">{p.mic ? TI.mic(18) : TI.micOff(18)}</span>
                  <Toggle on={p.mic} sim="meeting.prejoin.mic" label={p.mic ? "Mute microphone" : "Unmute microphone"} onClick={() => t.prejoinSet("mic", !p.mic)} />
                  <span className="tm-pre-ico" style={{ marginLeft: 14 }}>
                    {TI.speaker(18)}
                  </span>
                  <span className="tm-slider">
                    <span style={{ width: "62%" }} />
                  </span>
                </div>
              </div>
            )}
          </div>
          {audio.map((a) => (
            <div key={a.k} className="tm-acard" data-on={p.audio === a.k}>
              <button className="tm-arow" data-sim={`meeting.prejoin.audio.${a.k}`} onClick={() => t.prejoinSet("audio", a.k)}>
                {a.icon}
                <span>{a.label}</span>
                <span className="tm-radio" data-on={p.audio === a.k} />
              </button>
            </div>
          ))}
        </div>
      </div>
      <div className="tm-pre-foot">
        <button className="tm-btn" data-sim="meeting.prejoin.cancel" onClick={() => t.cancelPrejoin()}>
          Cancel
        </button>
        <button className="tm-btn" data-primary="true" data-sim="meeting.prejoin.join" disabled={!!run.guest && !(p.name ?? "").trim()} title={run.guest && !(p.name ?? "").trim() ? "Type your name first" : undefined} onClick={() => t.joinNow()}>
          Join now
        </button>
      </div>
    </div>
  );
}

/* ---------- the control bar ---------- */

function CtlBtn({ sim, icon, label, on, onClick, chevron, onChevron, badge, danger }: { sim: string; icon: React.ReactNode; label: string; on?: boolean; onClick: (e: RMouseEvent) => void; chevron?: boolean; onChevron?: (e: RMouseEvent) => void; badge?: number; danger?: boolean }) {
  return (
    <span className="tm-cbw" data-danger={danger ? "true" : undefined}>
      <button className="tm-cb" data-on={on ? "true" : undefined} data-sim={sim} title={label} aria-label={label} aria-pressed={on} onClick={onClick}>
        <span className="tm-cb-ico">
          {icon}
          {badge ? <i className="tm-cb-badge">{badge}</i> : null}
        </span>
        <span className="tm-cb-label">{label}</span>
      </button>
      {chevron && (
        <button className="tm-cb-chev" aria-label={`${label} options`} data-sim={`${sim}.options`} onClick={onChevron}>
          {TI.chevron(12)}
        </button>
      )}
    </span>
  );
}

function ControlBar({ run, winId, drag, caps }: { run: MeetingRun; winId: string; drag: { onPointerDown: (e: React.PointerEvent) => void; onDoubleClick: () => void }; caps: React.ReactNode }) {
  const { ctl, s, toDesign } = useSim();
  const t = ctl.teams;
  const [pop, setPop] = useState<null | "react" | "share">(null);
  const elapsed = run.joinedAt ? Date.now() - run.joinedAt : 0;
  const menu = (name: string, e: RMouseEvent, items: Parameters<typeof ctl.openMenu>[0]["items"]) => {
    e.stopPropagation();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const p = toDesign(r.left, r.bottom);
    ctl.openMenu({ name, x: p.x, y: p.y + 4, items, dropdown: true });
  };
  useEffect(() => {
    if (!run.tray && pop === "share") setPop(null);
  }, [run.tray, pop]);
  const people = callPeople(run, calOf(s.mail).events.find((e) => e.id === run.eventId)).length;
  return (
    <div className="tm-cbar" onPointerDown={drag.onPointerDown} onDoubleClick={drag.onDoubleClick}>
      <div className="tm-cbar-left">
        <span className="tm-timer" data-sim="meeting.timer">
          {fmtTimer(elapsed)}
        </span>
        <span className="tm-cbar-title">{run.title}</span>
      </div>
      <div className="tm-cbar-right" onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
        <CtlBtn sim="meeting.chat" icon={TI.chat(20, run.panel === "chat")} label="Chat" on={run.panel === "chat"} onClick={() => t.setPanel("chat")} />
        <CtlBtn sim="meeting.people" icon={TI.people(20, run.panel === "people")} label="People" on={run.panel === "people"} badge={people + 1} onClick={() => t.setPanel("people")} />
        <CtlBtn sim="meeting.raise" icon={TI.hand(20, run.hand)} label={run.hand ? "Lower" : "Raise"} on={run.hand} onClick={() => t.toggleHand()} />
        <span style={{ position: "relative" }}>
          <CtlBtn sim="meeting.react" icon={TI.react(20)} label="React" on={pop === "react"} onClick={() => setPop((x) => (x === "react" ? null : "react"))} />
          {pop === "react" && (
            <div className="tm-reactpop" data-sim="meeting.reactions">
              {MEET_REACTIONS.map((r) => (
                <button
                  key={r.kind}
                  className="tm-reactbtn"
                  title={r.label}
                  aria-label={r.label}
                  data-sim={`meeting.reaction.${r.kind}`}
                  onClick={() => {
                    t.meetingReact(r.kind);
                    setPop(null);
                  }}
                >
                  <ReactionGlyph kind={r.kind} size={26} />
                </button>
              ))}
              <span className="tm-reactsep" />
              <button
                className="tm-reactbtn tm-reacthand"
                data-sim="meeting.reaction.hand"
                onClick={() => {
                  t.toggleHand();
                  setPop(null);
                }}
              >
                {TI.hand(22, run.hand)}
                <span>{run.hand ? "Lower hand" : "Raise hand"}</span>
              </button>
            </div>
          )}
        </span>
        <CtlBtn
          sim="meeting.view"
          icon={TI.view(20)}
          label="View"
          onClick={(e) =>
            menu("meeting.view", e, [
              { id: "view.gallery", label: "Gallery", checked: run.view === "gallery", run: () => t.setMeetingView("gallery") },
              { id: "view.speaker", label: "Speaker", checked: run.view === "speaker", run: () => t.setMeetingView("speaker") },
              { id: "view.sep", sep: true },
              { id: "view.full", label: "Full screen", run: () => ctl.wm({ type: "maximise", id: winId }) },
            ])
          }
        />
        <CtlBtn
          sim="meeting.more"
          icon={TI.more(20)}
          label="More"
          onClick={(e) =>
            menu("meeting.more", e, [
              { id: "more.record", label: "Record and transcribe", icon: "info", run: () => t.note(winId, "Record and transcribe", "Recording keeps a video of the meeting, and a transcript of what was said. Only the organiser or a presenter can start it, and everyone is told when it starts.") },
              { id: "more.captions", label: run.captions ? "Turn off captions" : "Captions", checked: run.captions, run: () => t.setCaptions(!run.captions) },
              { id: "more.notes", label: "Notes", run: () => t.note(winId, "Notes", "Meeting notes are shared notes everyone in the meeting can add to, such as the agenda and the actions.") },
              { id: "more.sep", sep: true },
              { id: "more.info", label: "Join info", run: () => t.note(winId, "Join info", `${run.title}. Join on Microsoft Teams from the invite in your calendar.`) },
              { id: "more.settings", label: "Settings", run: () => t.note(winId, "Device settings", "Here you choose which camera, microphone and speakers Teams uses. This practice computer has one of each, already chosen.") },
              { id: "more.help", label: "Help", run: () => t.note(winId, "Help", "Help answers questions about Teams meetings. At work you can also ask your IT team.") },
            ])
          }
        />
        <span className="tm-cbsep" />
        <CtlBtn
          sim="meeting.camera"
          icon={run.camera ? TI.video(20) : TI.videoOff(20)}
          label="Camera"
          on={run.camera}
          onClick={() => t.toggleCamera()}
          chevron
          onChevron={(e) =>
            menu("meeting.cameraopts", e, [
              { id: "cam.dev", label: "Integrated Camera", checked: true },
              { id: "cam.sep", sep: true },
              { id: "cam.none", label: "No background", checked: run.bg === "none", run: () => t.setBackground("none") },
              { id: "cam.blur", label: "Standard blur", checked: run.bg === "blur", run: () => t.setBackground("blur") },
              { id: "cam.office", label: "Office background", checked: run.bg === "office", run: () => t.setBackground("office") },
            ])
          }
        />
        <CtlBtn
          sim="meeting.mic"
          icon={run.mic ? TI.mic(20) : TI.micOff(20)}
          label="Mic"
          on={run.mic}
          onClick={() => t.toggleMic()}
          chevron
          onChevron={(e) =>
            menu("meeting.micopts", e, [
              { id: "mic.dev", label: "Microphone Array", checked: true },
              { id: "mic.spk", label: "Speakers", checked: true },
              { id: "mic.sep", sep: true },
              { id: "mic.settings", label: "More audio settings", run: () => t.note(winId, "Audio settings", "Here you choose your microphone and speakers, and how much background noise Teams takes out.") },
            ])
          }
        />
        <span style={{ position: "relative" }}>
          <CtlBtn sim="meeting.share" icon={TI.share(20)} label="Share" on={run.tray} onClick={() => t.setTray(!run.tray)} />
          {run.tray && <ShareTray />}
        </span>
        <span className="tm-cbsep" />
        <span className="tm-leavew">
          <button className="tm-leave" data-sim="meeting.leave" title="Leave" onClick={() => t.leave("leave")}>
            {TI.leave(18)}
            Leave
          </button>
          <button className="tm-leave-chev" aria-label="Leave options" data-sim="meeting.leave.options" onClick={(e) => menu("meeting.leaveopts", e, [{ id: "leave.leave", label: "Leave", run: () => t.leave("leave") }])}>
            {TI.chevron(12)}
          </button>
        </span>
        {caps}
      </div>
    </div>
  );
}

/* ---------- the share tray ---------- */

function MiniWin({ app }: { app: string }) {
  const colour = app === "excel" ? "#107C41" : app === "outlook" ? "#0F6CBD" : app === "teams" ? "#5B5FC7" : app === "notepad" ? "#3B82C4" : "#6B7280";
  return (
    <span className="tm-thumbwin" aria-hidden="true">
      <span className="tm-thumbwin-bar" style={{ background: colour }} />
      {app === "excel" ? (
        <span className="tm-thumbwin-grid" />
      ) : app === "outlook" ? (
        <span className="tm-thumbwin-mail">
          <i />
          <i />
          <i />
          <i />
        </span>
      ) : (
        <span className="tm-thumbwin-plain">
          <AppGlyph app={app} size={26} />
        </span>
      )}
    </span>
  );
}

function ShareTray() {
  const { ctl, s } = useSim();
  const t = ctl.teams;
  const sound = t.getSoundPref();
  const [, force] = useState(0);
  const wins = s.wm.wins.filter((w) => !(w.app === "teams" && ctl.teams.tmOf(w.id)?.role === "meeting"));
  /* The tray hangs below the Share button. With many windows open it is
   * taller than the meeting window, so it stops at the window's bottom
   * edge (or the taskbar, if that is higher) and scrolls: the last row and
   * its names can always be seen. Measured on screen, then turned back
   * into the sim's own pixels, as the whole desktop is scaled to fit. */
  const ref = useRef<HTMLDivElement>(null);
  const [maxH, setMaxH] = useState<number | undefined>(undefined);
  useLayoutEffect(() => {
    const el = ref.current;
    const win = el?.closest<HTMLElement>(".w11-win");
    if (!el || !win) return;
    const fit = () => {
      const wr = win.getBoundingClientRect();
      const scale = win.offsetHeight ? wr.height / win.offsetHeight : 1;
      const floor = [wr.bottom];
      const desk = el.closest(".w11")?.querySelector(".w11-desktop");
      if (desk) floor.push(desk.getBoundingClientRect().bottom);
      const room = Math.floor((Math.min(...floor) - el.getBoundingClientRect().top) / (scale || 1)) - 8;
      setMaxH(Math.max(140, room));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(win);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className="tm-tray" data-sim="meeting.tray" style={maxH ? { maxHeight: maxH } : undefined} onPointerDown={(e) => e.stopPropagation()}>
      <div className="tm-tray-top">
        <span>Include sound</span>
        <Toggle
          on={sound}
          sim="meeting.tray.sound"
          label="Include sound"
          onClick={() => {
            t.setSoundPref(!sound);
            force((n) => n + 1);
          }}
        />
      </div>
      <div className="tm-tray-h">Screen</div>
      <div className="tm-tray-row">
        <button className="tm-thumb" data-sim="meeting.tray.screen" onClick={() => t.shareScreen()}>
          <span className="tm-thumbscreen" aria-hidden="true">
            <span />
          </span>
          <span className="tm-thumb-t">Screen 1</span>
        </button>
      </div>
      <div className="tm-tray-h">Window</div>
      <div className="tm-tray-row tm-tray-wins">
        {wins.length === 0 && <span className="tm-muted">No windows are open. Open the file you want to show first.</span>}
        {wins.map((w) => {
          const app = w.app === "app" ? w.appKey ?? "app" : w.app;
          return (
            <button key={w.id} className="tm-thumb" data-sim={`meeting.tray.window.${w.id}`} data-app={app} title={w.title} onClick={() => t.shareWindow(w.id)}>
              <MiniWin app={app} />
              <span className="tm-thumb-t">
                <AppGlyph app={app} size={12} /> {w.title}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- the stage ---------- */

function Stage({ run, winId }: { run: MeetingRun; winId: string }) {
  const { ctl, s } = useSim();
  const t = ctl.teams;
  const st = s.apps[winId] as TeamsWinState | undefined;
  const now = Date.now();
  const script = run.script ? SCRIPTS[run.script] : undefined;
  const ev = calOf(s.mail).events.find((e) => e.id === run.eventId);
  const people = callPeople(run, ev);
  const who = speaking(run, now, SCRIPTS);
  const ask = currentAsk(run, SCRIPTS);
  const meTalking = !!run.talkingAt && now - run.talkingAt < 4500;
  const recent = captionLines(run, now, SCRIPTS);
  const speakerFirst = run.view === "speaker" && who && who !== ME.address ? [who, ...people.filter((p) => p !== who)] : people;
  const grid = galleryGrid(people.length);
  // With a panel open or the Talk card showing, the strip is narrower: just the latest line.
  const showLines = run.panel || ask?.want.kind === "speak" ? recent.slice(-1) : recent;
  return (
    <div className="tm-stagewrap">
      <div className="tm-stage" data-view={run.view} data-count={people.length}>
        {/* The people, in a grid that shrinks to leave room for the strip under it. */}
        <div className="tm-gallery" data-view={run.view} style={run.view === "speaker" ? undefined : { gridTemplateColumns: `repeat(${grid.cols}, 1fr)`, gridTemplateRows: `repeat(${grid.rows}, 1fr)` }}>
          {speakerFirst.map((a, i) => (
            <Portrait key={a} address={a} speaking={who === a} muted={who !== a && a !== script?.organiser && i % 2 === 1} delay={i * 2.3} camera={true} />
          ))}
        </div>
        {/* Under the gallery, as in Teams: live captions, then your own picture at the right. */}
        <div className="tm-bottom">
          <div className="tm-captions" data-sim="meeting.captions" data-on={run.captions} aria-live="polite">
            {run.captions &&
              showLines.map((x, i) => (
                <div key={`${x.at}-${i}`} className="tm-cap">
                  <span className="tm-cap-av">
                    <MiniAvatar address={x.who} size={22} />
                  </span>
                  <span>
                    <b>{x.who === ME.address ? "Jordan Miles" : nameOf(x.who)}</b>
                    {x.text}
                  </span>
                </div>
              ))}
            {run.captions && !showLines.length && <span className="tm-cap-wait">Live captions are on. What people say shows here.</span>}
          </div>
          {ask?.want.kind === "speak" && ask.want.weaker && (
            <div className="tm-talk tm-talk2" data-sim="meeting.talkbox">
              <span className="tm-talk-k">Your turn to speak: choose your answer</span>
              {talkOptions(ask.want).map((line, i) => (
                <span key={i} className="tm-talk-opt">
                  <span className="tm-talk-line">{"“"}{line}{"”"}</span>
                  <button className="tm-btn" data-primary="true" data-sim={ask.want.kind === "speak" && line === ask.want.line ? "meeting.talk" : "meeting.talkWeak"} onClick={() => t.talk(line)}>
                    {TI.mic(16)} Say this
                  </button>
                </span>
              ))}
              <span className="tm-talk-why">Practice: Say this speaks the answer out loud.</span>
            </div>
          )}
          {ask?.want.kind === "speak" && !ask.want.weaker && (
            <div className="tm-talk" data-sim="meeting.talkbox">
              <span className="tm-talk-k">Your turn to speak</span>
              <span className="tm-talk-line">{"“"}{ask.want.line}{"”"}</span>
              <button className="tm-btn" data-primary="true" data-sim="meeting.talk" onClick={() => t.talk(ask.want.kind === "speak" ? ask.want.line : "")}>
                {TI.mic(16)} Talk
              </button>
              <span className="tm-talk-why">Practice: Talk says the line out loud.</span>
            </div>
          )}
          <div className="tm-selfwrap">
            <SelfTile run={run} talking={meTalking} small />
          </div>
        </div>
        <div className="tm-floats" aria-hidden="true">
          {run.reactions.map((r) => (
            <span key={r.id} className="tm-float">
              <ReactionGlyph kind={r.kind} size={34} />
            </span>
          ))}
        </div>
        {run.mutedTalkAt && now - run.mutedTalkAt < 10_000 && (
          <div className="tm-mutednote" role="status" data-sim="meeting.mutedNote">
            {TI.micOff(18)}
            <span>Your microphone is muted</span>
            <button className="tm-btn" data-primary="true" data-sim="meeting.unmute" onClick={() => t.toggleMic()}>
              Unmute
            </button>
            <button className="tm-ibtn" aria-label="Dismiss" onClick={() => t.dismissMuted()}>
              {TI.close(14)}
            </button>
          </div>
        )}
      </div>
      {run.panel && <SidePanel run={run} />}
      {st?.note && (
        <div className="tm-notecard" role="dialog" data-sim="teams.note">
          <b>{st.note.title}</b>
          <p>{st.note.body}</p>
          <button className="tm-btn" data-primary="true" data-sim="teams.note.ok" onClick={() => t.closeNote(winId)}>
            OK
          </button>
        </div>
      )}
    </div>
  );
}

export function MiniAvatar({ address, size = 32 }: { address: string; size?: number }) {
  const p = personOf(address) as TeamsPerson;
  const [broken, setBroken] = useState(false);
  const photo = p.photo && !broken ? `/desk-ready/v2/people/${p.photo}.webp` : null;
  const style: CSSProperties = { width: size, height: size, fontSize: Math.round(size * 0.38), background: avatarColour(p) };
  return photo ? <img className="tm-av" src={photo} alt="" style={style} onError={() => setBroken(true)} draggable={false} /> : <span className="tm-av" style={style}>{initials(p)}</span>;
}

function SidePanel({ run }: { run: MeetingRun }) {
  const { ctl, s } = useSim();
  const t = ctl.teams;
  const [text, setText] = useState("");
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [run.chat.length, run.panel]);
  const script = run.script ? SCRIPTS[run.script] : undefined;
  const people = callPeople(run, calOf(s.mail).events.find((e) => e.id === run.eventId));
  const now = Date.now();
  const who = speaking(run, now, SCRIPTS);
  if (run.panel === "people")
    return (
      <aside className="tm-side" data-sim="meeting.peoplePanel">
        <div className="tm-side-h">
          <b>Participants</b>
          <span style={{ flex: 1 }} />
          <button className="tm-ibtn" aria-label="Close" data-sim="meeting.people.close" onClick={() => t.setPanel(null)}>
            {TI.close(14)}
          </button>
        </div>
        <div className="tm-side-search">
          <span>Invite someone or dial a number</span>
          {TI.search(14)}
        </div>
        <button className="tm-btn tm-side-share" onClick={() => t.note(ctl.teams.meetingWinId() ?? "", "Share invite", "Share invite copies the link to this meeting, so you can send it to someone who wasn't invited.")}>
          Share invite
        </button>
        <div className="tm-side-sec">In this meeting ({people.length + 1})</div>
        <div className="tm-plist">
          {[...people, ME.address].map((a) => {
            const me = a === ME.address;
            const muted = me ? !run.mic : who !== a;
            return (
              <div key={a} className="tm-prow" data-sim={`meeting.person.${nameOf(a)}`}>
                <MiniAvatar address={a} size={32} />
                <span className="tm-prow-name">
                  {me ? "Jordan Miles (You)" : nameOf(a)}
                  {a === script?.organiser && <i>Organiser</i>}
                  {a.includes("harlowpackaging") && <i>External</i>}
                </span>
                {me && run.hand && <span className="tm-handbadge">1 {TI.hand(13, true)}</span>}
                <span className="tm-prow-mic" data-on={!muted}>
                  {muted ? TI.micOff(16) : TI.mic(16)}
                </span>
              </div>
            );
          })}
        </div>
      </aside>
    );
  return (
    <aside className="tm-side" data-sim="meeting.chatPanel">
      <div className="tm-side-h">
        <b>Meeting chat</b>
        <span style={{ flex: 1 }} />
        <button className="tm-ibtn" aria-label="Close" data-sim="meeting.chat.close" onClick={() => t.setPanel(null)}>
          {TI.close(14)}
        </button>
      </div>
      <div className="tm-mchat" ref={list}>
        {run.chat.length === 0 && <p className="tm-muted" style={{ padding: 16 }}>Messages you send here go to everyone in the meeting.</p>}
        {run.chat.map((m) => {
          const mine = m.from === ME.address;
          return (
            <div key={m.id} className="tm-mmsg" data-mine={mine}>
              {!mine && <MiniAvatar address={m.from} size={28} />}
              <div className="tm-bubble">
                {!mine && <b className="tm-bubble-who">{nameOf(m.from)}</b>}
                <span>{m.text}</span>
              </div>
            </div>
          );
        })}
      </div>
      <form
        className="tm-mchat-box"
        onSubmit={(e) => {
          e.preventDefault();
          t.meetingChat(text);
          setText("");
        }}
      >
        <textarea
          data-sim="meeting.chat.input"
          placeholder="Type a message"
          value={text}
          rows={2}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              t.meetingChat(text);
              setText("");
            }
          }}
        />
        <button className="tm-sendbtn" type="submit" aria-label="Send" data-sim="meeting.chat.send" data-on={!!text.trim()}>
          {TI.send(18, !!text.trim())}
        </button>
      </form>
    </aside>
  );
}

/** The small meeting window while you share: the person talking, and a way back. */
function MiniView({ run }: { run: MeetingRun }) {
  const { ctl } = useSim();
  const now = Date.now();
  const script = run.script ? SCRIPTS[run.script] : undefined;
  const who = speaking(run, now, SCRIPTS) ?? script?.people[0];
  const line = run.said.filter((x) => !x.chat).slice(-1)[0];
  return (
    <div className="tm-mini" data-sim="meeting.mini">
      {who && who !== ME.address ? <Portrait address={who} speaking small /> : <SelfTile run={run} small talking />}
      {run.captions && line && now - line.at < 12_000 && (
        <div className="tm-mini-cap">
          <b>{line.who === ME.address ? "You" : nameOf(line.who).split(" ")[0]}:</b> {line.text}
        </div>
      )}
      <button className="tm-mini-back" data-sim="meeting.expand" onClick={() => ctl.teams.expand()}>
        Return to the meeting
      </button>
    </div>
  );
}

/* ---------- while you share: the presenter toolbar and the red border ---------- */

export function PresenterBar() {
  const { ctl, s } = useSim();
  useTicker(1000);
  const run = s.teams.meeting;
  if (!run || run.stage !== "in" || !run.share) return null;
  const t = ctl.teams;
  const elapsed = run.joinedAt ? Date.now() - run.joinedAt : 0;
  const info = (title: string, body: string) => ctl.dialog({ title, icon: "info", body, buttons: [{ id: "ok", label: "OK", primary: true }] });
  return (
    <div className="tm-presenter" data-sim="presenter" onPointerDown={(e) => e.stopPropagation()}>
      <span className="tm-pgrip">{TI.dots(14)}</span>
      <span className="tm-prec" />
      <span className="tm-ptime">{fmtTimer(elapsed)}</span>
      <button className="tm-pb" data-sim="presenter.camera" onClick={() => t.toggleCamera()}>
        {run.camera ? TI.video(18) : TI.videoOff(18)}
        <span>Camera</span>
      </button>
      <button className="tm-pb" data-sim="presenter.mic" onClick={() => t.toggleMic()}>
        {run.mic ? TI.mic(18) : TI.micOff(18)}
        <span>Mic</span>
      </button>
      <span className="tm-psep" />
      <button className="tm-pb" data-sim="presenter.control" onClick={() => info("Give control", "Give control lets someone else in the meeting use your mouse and keyboard on what you're sharing. Only give it to people you trust, and take it back when they've finished.")}>
        {TI.control(18)}
        <span>Give control</span>
      </button>
      <button className="tm-pb" data-sim="presenter.audio" data-on={run.share.sound} onClick={() => t.setSound(!run.share!.sound)}>
        {TI.shareAudio(18)}
        <span>Share audio</span>
      </button>
      <span className="tm-psep" />
      <button
        className="tm-pb"
        data-sim="presenter.chat"
        onClick={() => {
          t.expand();
          t.setPanel("chat");
        }}
      >
        {TI.chat(18)}
        <span>Chat</span>
      </button>
      <button
        className="tm-pb"
        data-sim="presenter.people"
        onClick={() => {
          t.expand();
          t.setPanel("people");
        }}
      >
        {TI.people(18)}
        <span>People</span>
      </button>
      <button className="tm-pstop" data-sim="presenter.stop" onClick={() => t.stopShare()}>
        Stop sharing
      </button>
      <span className="tm-pgrip">{TI.pin(14)}</span>
      <span className="tm-ptitle">You are sharing {run.share.kind === "screen" ? "your screen" : run.share.title}</span>
    </div>
  );
}

/** The red border round the whole screen while it is shared. */
export function ScreenShareFrame() {
  const { s } = useSim();
  const run = s.teams.meeting;
  if (!run || run.stage !== "in" || run.share?.kind !== "screen") return null;
  return <div className="tm-sharescreen" aria-hidden="true" />;
}

export { TEAMS_PEOPLE };
