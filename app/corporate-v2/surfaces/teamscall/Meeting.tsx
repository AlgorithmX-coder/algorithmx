"use client";

/* The new Microsoft Teams meeting and call window, light theme, maximised.
 * Built from Microsoft's own 2026 images: the shipped meeting controls in
 * "The designs we didn't ship" (Microsoft Teams Blog: centred title, then
 * one bar with the info shield and timer on the left; Mic, Camera, Share;
 * React, Chat, People, More; Leave apart on the right; a light stage with
 * the camera-off participant as a centred avatar, a dark name label bottom
 * left and your own preview floating bottom right), the support article
 * "Use meeting controls in Microsoft Teams" (control bar with View, the
 * red Leave, and the More actions menu with Captions and Report a concern),
 * and "Representation of users outside of your organization" (External and
 * Unverified badges in the participant list). Live captions run along the
 * bottom of the stage with the speaker's picture and name.
 *
 * A 1:1 audio call is the same window with one participant whose camera is
 * off. Every name, line and state comes in through props. */

import "./teamscall.css";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { WinCaps } from "@/app/corporate-v2/inbox/Desktop";
import { Fl } from "@/app/corporate-v2/inbox/icons";
import { Fx } from "@/app/corporate-v2/surfaces/windows/icons";
import { Avatar, CameraArt, TrustBadge, type Trust } from "./parts";

export type CallPerson = {
  id: string;
  name: string;
  /** Under the name in the participant list, for example "Organizer". */
  role?: string;
  trust?: Trust;
  /** Camera on: the tile shows `art`, or the drawn caller picture. */
  camera?: boolean;
  art?: ReactNode;
  muted?: boolean;
  speaking?: boolean;
};

export type CaptionLine = { id: string; speaker: string; text: string };

export type MeetingPanel = "people" | null;

export type MeetingProps = {
  /** The window title: the meeting's name, or the other person's name on a call. */
  title: string;
  /** Seconds since the call started; the timer runs on from here. */
  elapsed: number;
  ticking?: boolean;
  /** Everyone else on the call, in stage order. */
  people: CallPerson[];
  me: { name: string; camera?: boolean; muted?: boolean };
  /** Organisers see Mute all and can admit from the lobby. */
  organizer?: boolean;
  /** Controlled side pane; leave undefined to let the window handle it. */
  panel?: MeetingPanel;
  onPanel?: (p: MeetingPanel) => void;
  /** Controlled captions switch; leave undefined to let More > Captions handle it. */
  captionsOn?: boolean;
  onCaptions?: (on: boolean) => void;
  /** The last few lines spoken; the newest is last. */
  captions?: CaptionLine[];
  /** People waiting in the lobby. */
  lobby?: { id: string; name: string; trust?: Trust }[];
  onAdmit?: (id: string) => void;
  onDeny?: (id: string) => void;
  recording?: boolean;
  onLeave?: () => void;
  onMic?: (muted: boolean) => void;
  onCamera?: (on: boolean) => void;
  onReportConcern?: () => void;
};

function fmt(s: number) {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  const p = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${p(m)}:${p(ss)}` : `${p(m)}:${p(ss)}`;
}

export function Meeting(props: MeetingProps) {
  const { title, elapsed, ticking = true, people, me, organizer, captions = [], lobby = [], recording } = props;
  const [secs, setSecs] = useState(elapsed);
  const [muted, setMuted] = useState(!!me.muted);
  const [cam, setCam] = useState(!!me.camera);
  const [ownPanel, setOwnPanel] = useState<MeetingPanel>(null);
  const [ownCaps, setOwnCaps] = useState(false);
  const [more, setMore] = useState(false);
  const panel = props.panel !== undefined ? props.panel : ownPanel;
  const capsOn = props.captionsOn !== undefined ? props.captionsOn : ownCaps;

  useEffect(() => setSecs(elapsed), [elapsed]);
  useEffect(() => {
    if (!ticking) return;
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [ticking]);
  useEffect(() => {
    if (!more) return;
    const away = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest?.("[data-tmc-more]")) setMore(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMore(false);
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("keydown", esc);
    };
  }, [more]);

  const setPanel = (p: MeetingPanel) => {
    if (props.panel === undefined) setOwnPanel(p);
    props.onPanel?.(p);
  };
  const setCaps = (on: boolean) => {
    if (props.captionsOn === undefined) setOwnCaps(on);
    props.onCaptions?.(on);
  };
  const count = people.length + 1;

  return (
    <div className="tmc">
      <div className="tmc-titlebar">
        <span className="tmc-title">{title}</span>
        <WinCaps />
      </div>
      <div className="tmc-bar">
        <span className="tmc-bar-left">
          <span className="tmc-ib" title="Meeting info">
            <Fx n="shield_20_regular" s={18} />
          </span>
          {recording && (
            <span className="tmc-rec" title="Recording and transcription">
              <Fx n="record_16_filled" s={14} />
            </span>
          )}
          <span className="tmc-timer">{fmt(secs)}</span>
        </span>
        <span className="tmc-bar-mid">
          <span className="tmc-split">
            <button
              type="button"
              className="tmc-ctl"
              data-on={!muted}
              aria-pressed={!muted}
              onClick={() => {
                setMuted(!muted);
                props.onMic?.(!muted);
              }}
            >
              <Fx n={muted ? "mic_off_20_regular" : "mic_20_filled"} s={20} />
              <span>Mic</span>
            </button>
            <span className="tmc-chev" aria-hidden="true">
              <Fx n="chevron_down_12_regular" s={12} />
            </span>
          </span>
          <span className="tmc-split">
            <button
              type="button"
              className="tmc-ctl"
              data-on={cam}
              aria-pressed={cam}
              onClick={() => {
                setCam(!cam);
                props.onCamera?.(!cam);
              }}
            >
              <Fx n={cam ? "video_20_filled" : "video_off_20_regular"} s={20} />
              <span>Camera</span>
            </button>
            <span className="tmc-chev" aria-hidden="true">
              <Fx n="chevron_down_12_regular" s={12} />
            </span>
          </span>
          <button type="button" className="tmc-ctl">
            <Fx n="share_screen_start_20_regular" s={20} />
            <span>Share</span>
          </button>
          <i className="tmc-sep" />
          <button type="button" className="tmc-ctl">
            <Fx n="emoji_hand_20_regular" s={20} />
            <span>React</span>
          </button>
          <button type="button" className="tmc-ctl">
            <Fx n="chat_20_regular" s={20} />
            <span>Chat</span>
          </button>
          <button type="button" className="tmc-ctl" data-open={panel === "people"} onClick={() => setPanel(panel === "people" ? null : "people")}>
            <span className="tmc-ctl-ico">
              <Fx n="people_20_regular" s={20} />
              <b>{count}</b>
            </span>
            <span>People</span>
          </button>
          <button type="button" className="tmc-ctl">
            <Fx n="grid_20_regular" s={20} />
            <span>View</span>
          </button>
          <span className="tmc-more-wrap" data-tmc-more="">
            <button type="button" className="tmc-ctl" data-open={more} aria-haspopup="menu" aria-expanded={more} onClick={() => setMore(!more)}>
              <Fx n="more_horizontal_20_regular" s={20} />
              <span>More</span>
            </button>
            {more && (
              <MoreMenu
                captionsOn={capsOn}
                onCaptions={() => {
                  setCaps(!capsOn);
                  setMore(false);
                }}
                onReport={() => {
                  setMore(false);
                  props.onReportConcern?.();
                }}
              />
            )}
          </span>
        </span>
        <span className="tmc-bar-right">
          <span className="tmc-split">
            <button type="button" className="tmc-ctl tmc-leave" onClick={props.onLeave}>
              <span className="tmc-leave-pill">
                <Fx n="call_end_20_filled" s={20} />
              </span>
              <span>Leave</span>
            </button>
            <span className="tmc-chev" aria-hidden="true">
              <Fx n="chevron_down_12_regular" s={12} />
            </span>
          </span>
        </span>
      </div>
      <div className="tmc-body">
        <Stage people={people} me={{ ...me, camera: cam, muted }} captions={capsOn ? captions : null} lobby={lobby} organizer={organizer} onAdmit={props.onAdmit} onView={() => setPanel("people")} />
        {panel === "people" && (
          <People people={people} me={{ ...me, muted }} organizer={organizer} lobby={lobby} onAdmit={props.onAdmit} onDeny={props.onDeny} onClose={() => setPanel(null)} />
        )}
      </div>
    </div>
  );
}

function MoreMenu({ captionsOn, onCaptions, onReport }: { captionsOn: boolean; onCaptions: () => void; onReport: () => void }) {
  const tile = (icon: string, label: string, onClick?: () => void, on?: boolean) => (
    <button type="button" className="tmc-mtile" data-on={!!on} role="menuitem" onClick={onClick}>
      <Fx n={icon} s={22} />
      {label}
    </button>
  );
  return (
    <div className="tmc-menu" role="menu">
      <div className="tmc-mgrid">
        {tile("record_20_regular", "Record")}
        {tile("pen_20_regular", "Transcribe")}
        {tile("people_community_20_regular", "Facilitator")}
        {tile("translate_20_regular", "Interpreter")}
        {tile("timer_20_regular", "Timer")}
        {tile("note_20_regular", "Notes")}
        {tile("closed_caption_20_regular", "Captions", onCaptions, captionsOn)}
        {tile("layout_cell_four_20_regular", "Rooms")}
        {tile("chat_20_regular", "RTT")}
      </div>
      <span className="tmc-getapps">Get more apps and agents</span>
      <i className="tmc-msep" />
      <span className="tmc-mi">
        <Fx n="grid_20_regular" s={18} />
        View
        <Fx n="chevron_right_12_regular" s={12} className="tmc-mi-chev" />
      </span>
      <span className="tmc-mi">
        <Fx n="info_20_regular" s={18} />
        Join info
        <Fx n="chevron_right_12_regular" s={12} className="tmc-mi-chev" />
      </span>
      <span className="tmc-mi">
        <Fx n="settings_20_regular" s={18} />
        Settings
        <Fx n="chevron_right_12_regular" s={12} className="tmc-mi-chev" />
      </span>
      <button type="button" className="tmc-mi" role="menuitem" onClick={onReport}>
        <Fl n="shield_error_20_regular" s={18} />
        Report a concern
      </button>
      <span className="tmc-mi">
        <Fx n="question_circle_20_regular" s={18} />
        Help
      </span>
    </div>
  );
}

/* ---------- the stage ---------- */

/* The element's inner size, or with outer its border box. */
function useBox<T extends HTMLElement>(outer = false) {
  const ref = useRef<T>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setBox(outer ? { w: el.offsetWidth, h: el.offsetHeight } : { w: el.clientWidth, h: el.clientHeight });
    const ro = new ResizeObserver(read);
    ro.observe(el);
    read();
    return () => ro.disconnect();
  }, [outer]);
  return [ref, box] as const;
}

function NameChip({ p }: { p: { name: string; muted?: boolean; trust?: Trust } }) {
  return (
    <span className="tmc-chip">
      {p.muted && <Fx n="mic_off_16_filled" s={12} />}
      {p.name}
      {p.trust && <TrustBadge trust={p.trust} iconOnly small dark />}
    </span>
  );
}

function Tile({ p, style, full }: { p: CallPerson; style?: CSSProperties; full?: boolean }) {
  return (
    <div className="tmc-tile" data-camera={!!p.camera} data-speaking={!!p.speaking} data-full={!!full} style={style}>
      {p.camera ? (
        p.art ?? <CameraArt name={p.name} />
      ) : (
        <span className="tmc-tile-av">
          <span className="tmc-ring" data-speaking={!!p.speaking}>
            <Avatar name={p.name} s={full ? 120 : 72} />
          </span>
        </span>
      )}
      <NameChip p={p} />
    </div>
  );
}

function Stage({
  people,
  me,
  captions,
  lobby,
  organizer,
  onAdmit,
  onView,
}: {
  people: CallPerson[];
  me: { name: string; camera?: boolean; muted?: boolean };
  captions: CaptionLine[] | null;
  lobby: { id: string; name: string; trust?: Trust }[];
  organizer?: boolean;
  onAdmit?: (id: string) => void;
  onView: () => void;
}) {
  const [ref, box] = useBox<HTMLDivElement>();
  const [selfRef, self] = useBox<HTMLDivElement>(true);
  const n = people.length;
  // Fit n 16:9 tiles into the stage, as Teams' gallery does.
  let tile = { w: 0, h: 0, cols: 1 };
  /* Room kept under the gallery for your own preview (.tmc-self, 104px
   * high and 184px wide, 8px in from the corner; smaller in a window as
   * narrow as a phone, so it is measured) when the tiles would otherwise
   * run under it, as Teams keeps the gallery clear of it. */
  let selfPad = 0;
  if (n > 1 && box.w) {
    const gap = 6;
    const fit = (h: number) => {
      let best = { w: 0, h: 0, cols: 1 };
      for (let cols = 1; cols <= n; cols++) {
        const rows = Math.ceil(n / cols);
        // Teams lays a gallery out landscape: never more rows than columns.
        if (rows > cols) continue;
        const w = Math.min((box.w - gap * (cols - 1)) / cols, ((h - gap * (rows - 1)) / rows) * (16 / 9));
        if (w > best.w) best = { w, h: (w * 9) / 16, cols };
      }
      return best;
    };
    tile = fit(box.h);
    const rows = Math.ceil(n / tile.cols);
    const gridH = rows * tile.h + gap * (rows - 1);
    const gridW = tile.cols * tile.w + gap * (tile.cols - 1);
    const SELF_H = (self.h || 104) + 16;
    const SELF_W = (self.w || 184) + 16;
    if ((box.h + gridH) / 2 > box.h - SELF_H && (box.w + gridW) / 2 > box.w - SELF_W) {
      selfPad = SELF_H;
      tile = fit(box.h - SELF_H);
    }
  }
  const shown = (captions ?? []).slice(-2);
  return (
    <div className="tmc-stage" data-captions={!!captions}>
      <div className="tmc-gal" ref={ref} style={selfPad ? { paddingBottom: selfPad } : undefined}>
      {n === 1 ? (
        <Tile p={people[0]} full />
      ) : (
        <div className="tmc-grid" style={{ gridTemplateColumns: `repeat(${tile.cols}, ${Math.floor(tile.w)}px)` }}>
          {people.map((p) => (
            <Tile key={p.id} p={p} style={{ width: Math.floor(tile.w), height: Math.floor(tile.h) }} />
          ))}
        </div>
      )}
      <div className="tmc-self" ref={selfRef} data-camera={!!me.camera}>
        {me.camera ? <CameraArt name={me.name} label="Your camera" /> : <Avatar name={me.name} s={44} />}
        {me.muted && (
          <span className="tmc-self-mic">
            <Fx n="mic_off_16_filled" s={12} />
          </span>
        )}
      </div>
      {organizer && lobby.length > 0 && (
        <div className="tmc-lobbytoast" role="status">
          <b>Waiting in the lobby</b>
          <span className="tmc-lobby-who">
            {lobby[0].name}
            {lobby[0].trust && <TrustBadge trust={lobby[0].trust} small />}
            {lobby.length > 1 && ` and ${lobby.length - 1} more`}
          </span>
          <span className="tmc-lobby-btns">
            <button type="button" className="tmc-btn" onClick={onView}>
              View lobby
            </button>
            <button type="button" className="tmc-btn" data-primary="true" onClick={() => onAdmit?.(lobby[0].id)}>
              Admit
            </button>
          </span>
        </div>
      )}
      </div>
      {captions && (
        <div className="tmc-captions" aria-live="polite" aria-label="Live captions">
          {shown.length === 0 ? (
            <span className="tmc-cap-wait">Waiting for someone to speak...</span>
          ) : (
            shown.map((c) => (
              <div key={c.id} className="tmc-cap">
                <Avatar name={c.speaker} s={24} />
                <span>
                  <small>{c.speaker}</small>
                  {c.text}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- the participant list ---------- */

function People({
  people,
  me,
  organizer,
  lobby,
  onAdmit,
  onDeny,
  onClose,
}: {
  people: CallPerson[];
  me: { name: string; muted?: boolean };
  organizer?: boolean;
  lobby: { id: string; name: string; trust?: Trust }[];
  onAdmit?: (id: string) => void;
  onDeny?: (id: string) => void;
  onClose: () => void;
}) {
  const [openIn, setOpenIn] = useState(true);
  const row = (key: string, p: { name: string; role?: string; trust?: Trust; muted?: boolean; camera?: boolean }, you?: boolean) => (
    <div className="tmc-prow" key={key}>
      <Avatar name={p.name} s={32} />
      <span className="tmc-prow-main">
        <span className="tmc-prow-name">
          <span className="tmc-prow-n">{you ? `${p.name} (You)` : p.name}</span>
          {p.trust && <TrustBadge trust={p.trust} small />}
        </span>
        {p.role && <small>{p.role}</small>}
      </span>
      <span className="tmc-prow-ico" title={p.muted ? "Muted" : "Unmuted"}>
        <Fx n={p.muted ? "mic_off_20_regular" : "mic_20_regular"} s={16} />
      </span>
      <span className="tmc-prow-more" aria-hidden="true">
        <Fx n="more_horizontal_20_regular" s={16} />
      </span>
    </div>
  );
  return (
    <aside className="tmc-panel" aria-label="Participants">
      <div className="tmc-panel-head">
        <b>Participants</b>
        <button type="button" className="tmc-ib" aria-label="Close" onClick={onClose}>
          <Fx n="dismiss_20_regular" s={16} />
        </button>
      </div>
      <div className="tmc-invite">
        <span className="tmc-invite-box">
          <Fx n="person_add_20_regular" s={16} />
          Invite someone or dial a number
        </span>
        <span className="tmc-share">
          <Fx n="share_20_regular" s={16} />
          Share invite
        </span>
      </div>
      <div className="tmc-plist">
        {lobby.length > 0 && (
          <>
            <div className="tmc-psec">
              <Fx n="chevron_down_12_regular" s={10} />
              Waiting in lobby ({lobby.length})
              {organizer && <span className="tmc-psec-act">Admit all</span>}
            </div>
            {lobby.map((l) => (
              <div className="tmc-prow" key={l.id}>
                <Avatar name={l.name} s={32} />
                <span className="tmc-prow-main">
                  <span className="tmc-prow-name">
                    <span className="tmc-prow-n">{l.name}</span>
                    {l.trust && <TrustBadge trust={l.trust} small />}
                  </span>
                </span>
                {organizer && (
                  <>
                    <button type="button" className="tmc-ib tmc-deny" title="Deny" aria-label={`Deny ${l.name}`} onClick={() => onDeny?.(l.id)}>
                      <Fx n="dismiss_20_regular" s={16} />
                    </button>
                    <button type="button" className="tmc-ib tmc-admit" title="Admit" aria-label={`Admit ${l.name}`} onClick={() => onAdmit?.(l.id)}>
                      <Fx n="checkmark_16_filled" s={16} />
                    </button>
                  </>
                )}
              </div>
            ))}
          </>
        )}
        <button type="button" className="tmc-psec" onClick={() => setOpenIn(!openIn)}>
          <Fx n="chevron_down_12_regular" s={10} style={openIn ? undefined : { transform: "rotate(-90deg)" }} />
          In this meeting ({people.length + 1})
          {organizer && <span className="tmc-psec-act">Mute all</span>}
        </button>
        {openIn && (
          <>
            {row("me", { name: me.name, muted: me.muted, role: organizer ? "Organiser" : undefined }, true)}
            {people.map((p) => row(p.id, p))}
          </>
        )}
      </div>
    </aside>
  );
}
