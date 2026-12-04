"use client";

import type { CSSProperties, ReactNode } from "react";
import { Figure, type FigPart } from "../shell/Figure";
import { TI, ReactionGlyph, TeamsMark } from "../win11/teams/tmIcons";
import { avatarColour, initials, type Person } from "../win11/outlook/mail";
import { HARLOW_DAYS } from "../win11/teams/scripts";

/* The deadlines agreed in the Harlow call, named with their dates (always working days). */
const BY = HARLOW_DAYS.name;

/* Module 3 figures: drawn copies of the new Microsoft Teams for Windows and
 * the new Outlook for Windows calendar, the same ones the practice computer
 * runs, light look, numbered parts named OUTSIDE the picture with arrows, a
 * caption naming the real product, and a legend that lights a part on tap
 * (spec section 5). Generic icons only: no Microsoft artwork. */

const WIN = "'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif";
const C = { blue: "#0f6cbd", purple: "#5b5fc7", tint: "#e8ebfa", ink: "#242424", ink2: "#424242", muted: "#616161", line: "#e0e0e0", bg: "#f5f5f5", bg2: "#ebebeb", ev: "#cfe4fa", red: "#c4314b", green: "#107c10" };
const abs = (x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties => ({ position: "absolute", left: x, top: y, width: w, height: h, boxSizing: "border-box", fontFamily: WIN, ...extra });

const TEAMS_CAP = "This is a copy of the new Microsoft Teams for Windows, the chat and video call app on most work computers.";
const CAL_CAP = "This is a copy of the calendar in the new Outlook for Windows.";

const P = {
  daniel: { name: "Daniel Okafor", address: "daniel.okafor@northfieldsupplies.example" },
  sarah: { name: "Sarah Patel", address: "sarah.patel@northfieldsupplies.example" },
  priya: { name: "Priya Shah", address: "priya.shah@northfieldsupplies.example" },
  emma: { name: "Emma Clarke", address: "emma.clarke@northfieldsupplies.example" },
  tom: { name: "Tom Hale", address: "tom.hale@harlowpackaging.example" },
  jordan: { name: "Jordan Miles", address: "jordan.miles@northfieldsupplies.example" },
};

function Av({ p, size = 28, x, y }: { p: Person; size?: number; x?: number; y?: number }) {
  const s: CSSProperties = { width: size, height: size, flex: "none", borderRadius: "50%", background: avatarColour(p), color: "#fff", display: "grid", placeItems: "center", fontSize: Math.round(size * 0.38), fontWeight: 600, fontFamily: WIN };
  return x === undefined ? (
    <span style={s} aria-hidden>
      {initials(p)}
    </span>
  ) : (
    <span style={{ ...s, position: "absolute", left: x, top: y }} aria-hidden>
      {initials(p)}
    </span>
  );
}
const Txt = ({ x, y, w, children, s = 13, c = C.ink, b, h = 18 }: { x: number; y: number; w: number; children: ReactNode; s?: number; c?: string; b?: boolean; h?: number }) => (
  <div style={abs(x, y, w, h, { fontSize: s, color: c, fontWeight: b ? 600 : 400, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", lineHeight: `${h}px`, display: "flex", alignItems: "center", gap: 5 })}>{children}</div>
);
const Btn = ({ x, y, w, h = 28, children, primary, colour = C.blue, outline }: { x: number; y: number; w: number; h?: number; children: ReactNode; primary?: boolean; colour?: string; outline?: string }) => (
  <span style={abs(x, y, w, h, { display: "flex", alignItems: "center", justifyContent: "center", gap: 5, borderRadius: 4, border: primary ? "none" : `1px solid ${outline ?? "#d1d1d1"}`, background: primary ? colour : "#fff", color: primary ? "#fff" : outline ?? C.ink, fontSize: 12.5, fontWeight: 600, whiteSpace: "nowrap" })}>{children}</span>
);
const Toggle = ({ x, y, on }: { x: number; y: number; on: boolean }) => (
  <span style={abs(x, y, 36, 18, { borderRadius: 9, border: `1px solid ${on ? C.purple : C.muted}`, background: on ? C.purple : "#fff" })}>
    <span style={abs(on ? 20 : 3, 2.5, 11, 11, { borderRadius: "50%", background: on ? "#fff" : C.muted })} />
  </span>
);
const Frame = ({ w, h, children, bg = "#fff" }: { w: number; h: number; children?: ReactNode; bg?: string }) => <div style={abs(0, 0, w, h, { background: bg, border: `1px solid ${C.line}`, borderRadius: 8, overflow: "hidden" })}>{children}</div>;

/* ── Lesson 1: an invitation in Outlook ────────────────────────────── */

const INVITE_PARTS: FigPart[] = [
  { k: "title", n: 1, name: "What it is", what: "The meeting's name, and who sent it. It arrives in your Inbox like an email.", at: [20, 26], side: "left", box: [16, 12, 330, 40] },
  { k: "answer", n: 2, name: "Your answer", what: "Accept if you're free and will go. Tentative means maybe. Decline means no. Your answer goes back to the organiser.", at: [20, 82], side: "left", box: [16, 68, 300, 30] },
  { k: "propose", n: 3, name: "Propose new time", what: "When it clashes but you should be there: offer a time you are free.", at: [372, 70], side: "top", box: [276, 68, 170, 30] },
  { k: "join", n: 4, name: "Join", what: "A Teams meeting has a Join button. Press it a minute or two before it starts.", at: [580, 82], side: "right", box: [528, 68, 72, 30] },
  { k: "when", n: 5, name: "When", what: "The day and the time. This is the part to check against your calendar.", at: [20, 125], side: "left", box: [16, 114, 330, 22] },
  { k: "where", n: 6, name: "Where", what: "A room, or Microsoft Teams Meeting for a video call.", at: [20, 153], side: "left", box: [16, 142, 260, 22] },
  { k: "who", n: 7, name: "Who", what: "The organiser, and everyone invited.", at: [20, 181], side: "left", box: [16, 170, 330, 22] },
  { k: "day", n: 8, name: "Your day", what: "Your own calendar for that day, drawn beside the invitation. Two blocks side by side means a clash.", at: [600, 200], side: "right", box: [430, 112, 172, 170] },
];

export function InvitePicture({ clash }: { clash?: boolean }) {
  const ev = clash ? { title: "Warehouse walk-round", from: P.sarah, when: "Today, 11:30 to 12:00", where: "Warehouse, bay A", who: "Sarah Patel (organiser), you", top: 140, h: 22, teams: false } : { title: "Harlow Packaging visit", from: P.daniel, when: "Today, 14:00 to 14:45", where: "Microsoft Teams Meeting", who: "Daniel Okafor (organiser), you, Sarah Patel, Priya Shah, Tom Hale", top: 222, h: 33, teams: true };
  const hours = [10, 11, 12, 13, 14, 15];
  return (
    <>
      <Frame w={620} h={300} />
      <Av p={ev.from} size={32} x={16} y={16} />
      <Txt x={56} y={14} w={280} s={15} b>
        {ev.title}
      </Txt>
      <Txt x={56} y={33} w={280} s={12} c={C.muted}>
        {ev.from.name}
      </Txt>
      <Btn x={16} y={70} w={72}>
        {TI.tick(13)} Accept
      </Btn>
      <Btn x={94} y={70} w={92}>
        ? Tentative
      </Btn>
      <Btn x={192} y={70} w={78}>
        {TI.close(11)} Decline
      </Btn>
      <Btn x={276} y={70} w={170}>
        {TI.clock(13)} Propose new time
      </Btn>
      {ev.teams && (
        <Btn x={530} y={70} w={68} primary colour={C.purple}>
          {TI.video(14)} Join
        </Btn>
      )}
      <Txt x={16} y={116} w={330}>
        {TI.clock(13)} <b>{ev.when}</b>
      </Txt>
      <Txt x={16} y={144} w={330}>
        {TI.location(13)} {ev.where}
      </Txt>
      <Txt x={16} y={172} w={400}>
        {TI.people(13)} {ev.who}
      </Txt>
      {clash ? (
        <div style={abs(16, 206, 380, 26, { background: "#fdf3f4", color: "#a4262c", fontSize: 12.5, borderRadius: 4, padding: "0 10px", lineHeight: "26px" })}>Conflicts with Health and safety induction (11:30 to 12:30)</div>
      ) : (
        <div style={abs(16, 206, 380, 26, { color: C.green, fontSize: 12.5, lineHeight: "26px" })}>{TI.tick(12)} No conflicts: you're free then.</div>
      )}
      <Txt x={432} y={114} w={170} s={11.5} b>
        Today
      </Txt>
      {hours.map((h, i) => (
        <div key={h} style={abs(432, 134 + i * 28, 170, 1, { borderTop: "1px solid #eee" })}>
          <span style={{ position: "absolute", top: -1, fontSize: 9.5, color: C.muted }}>{h}:00</span>
        </div>
      ))}
      <div style={abs(470, 134 + 1.5 * 28, clash ? 60 : 128, 28, { background: C.ev, borderLeft: `3px solid ${C.blue}`, borderRadius: 3, fontSize: 9.5, padding: "1px 3px", overflow: "hidden" })}>Health and safety induction</div>
      <div style={abs(clash ? 534 : 470, clash ? 134 + 1.5 * 28 : 134 + 4 * 28, clash ? 64 : 128, clash ? 14 : 21, { background: `repeating-linear-gradient(135deg,#fff 0 4px,${C.tint} 4px 8px)`, border: `1px solid ${clash ? C.red : C.purple}`, borderLeft: `3px solid ${clash ? C.red : C.purple}`, borderRadius: 3, fontSize: 9.5, padding: "0 3px", overflow: "hidden" })}>{ev.title}</div>
    </>
  );
}

export function InviteFigure({ focus, clash }: { focus?: string[]; clash?: boolean }) {
  return (
    <Figure caption={`${CAL_CAP} This is a meeting invitation, open in your Inbox, with your day beside it.`} width={620} height={300} parts={INVITE_PARTS} focus={focus} label="A meeting invitation in Outlook, with its parts numbered">
      <InvitePicture clash={clash} />
    </Figure>
  );
}

/* ── Lesson 1: the calendar ────────────────────────────────────────── */

const CAL_PARTS: FigPart[] = [
  { k: "new", n: 1, name: "New event", what: "Books a meeting, or a reminder just for you.", at: [16, 22], side: "left", box: [10, 10, 100, 28] },
  { k: "views", n: 2, name: "Day, Work week, Week, Month", what: "How much you see at once. Work week shows Monday to Friday.", at: [330, 22], side: "top", box: [120, 10, 296, 28] },
  { k: "today", n: 3, name: "Today, back and forward", what: "Today jumps back to this week. The arrows move a week at a time.", at: [16, 60], side: "left", box: [10, 48, 160, 26] },
  { k: "date", n: 4, name: "Today's date", what: "Today is picked out in blue.", at: [420, 92], side: "top", box: [396, 82, 100, 22] },
  { k: "now", n: 5, name: "The time now", what: "The red line is the time now.", at: [600, 196], side: "right", box: [396, 190, 104, 12] },
  { k: "accepted", n: 6, name: "A meeting you've accepted", what: "Solid blue: it's in your calendar and you're going.", at: [600, 256], side: "right", box: [396, 236, 104, 42] },
  { k: "pending", n: 7, name: "Not answered yet", what: "Striped: an invitation you haven't answered. It holds the time until you do.", at: [72, 160], side: "left", box: [70, 146, 104, 28] },
  { k: "clash", n: 8, name: "A clash", what: "Two meetings at once sit side by side. You can't be at both.", at: [178, 128], side: "left", box: [176, 116, 104, 30] },
];

export function CalendarPicture() {
  const cols = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  const X = (i: number) => 70 + i * 108;
  const Y = (h: number) => 106 + (h - 9) * 30;
  const block = (i: number, h0: number, h1: number, title: string, o: { half?: "l" | "r"; striped?: boolean } = {}) => (
    <div style={abs(X(i) + (o.half === "r" ? 52 : 2), Y(h0), o.half ? 50 : 102, (h1 - h0) * 30 - 2, { background: o.striped ? `repeating-linear-gradient(135deg,#fff 0 4px,${C.ev} 4px 8px)` : C.ev, border: o.striped ? `1px dashed ${C.blue}` : "none", borderLeft: `3px solid ${C.blue}`, borderRadius: 3, fontSize: 9.5, padding: "1px 3px", overflow: "hidden", lineHeight: "11px" })}>{title}</div>
  );
  return (
    <>
      <Frame w={620} h={290} />
      <Btn x={12} y={12} w={96} primary>
        {TI.compose(13)} New event
      </Btn>
      {["Day", "Work week", "Week", "Month"].map((v, i) => (
        <span key={v} style={abs(122 + i * 74, 12, 70, 26, { display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: v === "Work week" ? C.blue : C.ink, fontWeight: v === "Work week" ? 600 : 400, background: v === "Work week" ? "#ebf3fc" : "none", borderRadius: 4, justifyContent: "center" })}>
          {v}
        </span>
      ))}
      <Btn x={12} y={48} w={56} h={24}>
        Today
      </Btn>
      <span style={abs(74, 50, 20, 20, { color: C.ink })}>{TI.back(14)}</span>
      <span style={abs(96, 50, 20, 20, { color: C.ink })}>{TI.forward(14)}</span>
      <Txt x={122} y={51} w={180} b>
        1 to 5 December
      </Txt>
      {cols.map((c, i) => (
        <Txt key={c} x={X(i) + 4} y={84} w={100} s={12} c={i === 3 ? C.blue : C.muted} b={i === 3}>
          {c} {i + 1}
        </Txt>
      ))}
      {[9, 10, 11, 12, 13, 14, 15].map((h) => (
        <div key={h} style={abs(20, Y(h), 592, 1, { borderTop: "1px solid #eee" })}>
          <span style={{ position: "absolute", left: 0, top: 1, fontSize: 9.5, color: C.muted }}>{h}:00</span>
        </div>
      ))}
      <div style={abs(X(3), 104, 108, 186, { background: "#f7fbff" })} />
      {block(0, 9, 9.5, "Huddle")}
      {block(1, 10.33, 11.33, "Supplier call", { striped: true })}
      {block(1, 9.33, 10.33, "Clash A", { half: "l" })}
      {block(1, 9.33, 10, "Clash B", { half: "r" })}
      {block(0, 10.33, 11.3, "Walk-round", { striped: true })}
      {block(3, 13.33, 14.67, "Harlow Packaging visit")}
      {block(4, 11, 12, "Stock count")}
      <div style={abs(X(3), Y(12.75), 108, 2, { background: C.red })} />
    </>
  );
}

export function CalendarFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption={`${CAL_CAP} This is the Work week view.`} width={620} height={290} parts={CAL_PARTS} focus={focus} label="Outlook's calendar, Work week view, with its parts numbered">
      <CalendarPicture />
    </Figure>
  );
}

/* ── Lesson 1: New event and the Scheduling Assistant ──────────────── */

const NEW_PARTS: FigPart[] = [
  { k: "send", n: 1, name: "Send", what: "Sends the invitation to everyone invited. With nobody invited it says Save.", at: [16, 24], side: "left", box: [10, 12, 72, 28] },
  { k: "title", n: 2, name: "Title", what: "What it's for, in a few words people can find later.", at: [16, 64], side: "left", box: [10, 52, 380, 26] },
  { k: "teams", n: 3, name: "Teams meeting", what: "Switch it on for a video call: everyone gets a Join button.", at: [600, 64], side: "right", box: [420, 52, 160, 26] },
  { k: "people", n: 4, name: "Invite attendees", what: "Type the first letters of a name and choose the person.", at: [16, 98], side: "left", box: [10, 86, 380, 26] },
  { k: "time", n: 5, name: "Date and time", what: "The day, the start and the end. Moving the start keeps the length.", at: [16, 132], side: "left", box: [10, 120, 330, 26] },
  { k: "assistant", n: 6, name: "Scheduling Assistant", what: "Shows everyone's day on one line, so you can see when they are all free.", at: [600, 132], side: "right", box: [430, 120, 150, 26] },
  { k: "busy", n: 7, name: "Busy times", what: "Blue bars are times people are already busy.", at: [600, 200], side: "right", box: [110, 168, 470, 78] },
  { k: "slot", n: 8, name: "Your meeting", what: "The box is your meeting. Green: everyone is free. Red: someone is busy.", at: [416, 247], side: "bottom", box: [394, 166, 44, 82] },
];

export function NewEventPicture({ bad }: { bad?: boolean }) {
  const X = (h: number) => 110 + (h - 12) * 84;
  const rows: [string, [number, number][]][] = [
    ["You", [[12, 12.5], [14, 14.75]]],
    ["Sarah Patel", [[12.5, 13.5], [14, 14.75], [15.5, 16.5]]],
    ["Priya Shah", [[13.5, 14], [14, 14.75], [16.5, 17.5]]],
  ];
  const slotH = bad ? 13 : 15;
  return (
    <>
      <Frame w={620} h={268} />
      <Btn x={10} y={12} w={72} primary>
        {TI.send(13)} Send
      </Btn>
      <Btn x={88} y={12} w={84}>
        {TI.trash(12)} Discard
      </Btn>
      <div style={abs(10, 52, 380, 26, { borderBottom: `1px solid ${C.blue}`, fontSize: 16, color: C.ink, lineHeight: "26px" })}>Harlow deliveries planning</div>
      <span style={abs(420, 56, 110, 20, { fontSize: 12, color: C.ink, display: "flex", alignItems: "center" })}>Teams meeting</span>
      <Toggle x={530} y={57} on />
      <div style={abs(10, 86, 380, 26, { borderBottom: "1px solid #d1d1d1", display: "flex", alignItems: "center", gap: 6, color: C.muted })}>
        {TI.people(14)}
        {[P.sarah, P.priya].map((p) => (
          <span key={p.name} style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#f0f0f0", borderRadius: 11, padding: "1px 8px 1px 2px", fontSize: 11.5, color: C.ink }}>
            <Av p={p} size={16} />
            {p.name}
          </span>
        ))}
      </div>
      <div style={abs(10, 120, 330, 26, { display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: C.ink })}>
        {TI.clock(14)}
        <span style={{ border: "1px solid #d1d1d1", borderRadius: 4, padding: "2px 6px" }}>Today</span>
        <span style={{ border: "1px solid #d1d1d1", borderRadius: 4, padding: "2px 6px" }}>{bad ? "13:00" : "15:00"}</span>
        to
        <span style={{ border: "1px solid #d1d1d1", borderRadius: 4, padding: "2px 6px" }}>{bad ? "13:30" : "15:30"}</span>
      </div>
      <Btn x={430} y={120} w={150} h={26} outline={C.blue}>
        Scheduling Assistant
      </Btn>
      {[12, 13, 14, 15, 16, 17].map((h) => (
        <span key={h} style={abs(X(h) - 6, 154, 30, 12, { fontSize: 9.5, color: C.muted })}>
          {h}:00
        </span>
      ))}
      {rows.map(([name, busy], i) => (
        <div key={name}>
          <Txt x={10} y={170 + i * 26} w={96} s={11.5}>
            {name}
          </Txt>
          <div style={abs(110, 170 + i * 26, 470, 20, { background: "#fafafa", backgroundImage: "linear-gradient(90deg,#ebebeb 1px,transparent 1px)", backgroundSize: "42px 100%" })} />
          {busy.map(([a, b2]) => (
            <span key={a} style={abs(X(a), 173 + i * 26, (b2 - a) * 84, 14, { background: C.blue, borderRadius: 2, opacity: 0.85 })} />
          ))}
        </div>
      ))}
      <span style={abs(X(slotH) - 1, 166, 44, 82, { border: `2px solid ${bad ? C.red : "#13a10e"}`, borderRadius: 3, background: bad ? "rgba(196,49,75,.08)" : "rgba(19,161,14,.08)" })} />
      <Txt x={110} y={250} w={470} s={11.5} c={bad ? "#a4262c" : C.green}>
        {bad ? "Someone is busy then: Sarah Patel is busy 12:30 to 13:30." : "Everyone is free then."}
      </Txt>
    </>
  );
}

export function NewEventFigure({ focus, bad }: { focus?: string[]; bad?: boolean }) {
  return (
    <Figure caption={`${CAL_CAP} This is New event, with the Scheduling Assistant open.`} width={620} height={268} parts={NEW_PARTS} focus={focus} label="A new event in Outlook with the Scheduling Assistant, parts numbered">
      <NewEventPicture bad={bad} />
    </Figure>
  );
}

/* ── Lesson 2: the reminder and the screen before you join ─────────── */

const PRE_PARTS: FigPart[] = [
  { k: "name", n: 1, name: "The meeting", what: "Which meeting you're about to join, and when.", at: [300, 22], side: "top", box: [200, 8, 220, 40] },
  { k: "preview", n: 2, name: "Your picture", what: "What the others will see. Nobody can see or hear you yet.", at: [16, 130], side: "left", box: [14, 58, 330, 160] },
  { k: "camera", n: 3, name: "Camera switch", what: "Purple is on. Set it the way the invitation asks.", at: [16, 236], side: "left", box: [14, 226, 70, 22] },
  { k: "effects", n: 4, name: "Effects and avatars", what: "Blurs or changes what's behind you.", at: [200, 262], side: "bottom", box: [120, 226, 140, 22] },
  { k: "audio", n: 5, name: "Computer audio", what: "Leave this chosen: you hear the meeting through your computer or headset.", at: [600, 76], side: "right", box: [360, 58, 246, 30] },
  { k: "mic", n: 6, name: "Microphone switch", what: "Teams starts with it on. Grey means muted: switch it off if you're asked to join muted.", at: [434, 124], side: "right", box: [372, 112, 70, 24] },
  { k: "noaudio", n: 7, name: "Don't use audio", what: "Only for when you're already in the room. With it, nobody can hear you.", at: [600, 223], side: "right", box: [360, 210, 246, 26] },
  { k: "join", n: 8, name: "Join now", what: "Goes in, with your camera and microphone set the way you chose.", at: [600, 258], side: "right", box: [530, 244, 76, 28] },
];

export function PreJoinPicture({ camera = true, mic = false }: { camera?: boolean; mic?: boolean }) {
  return (
    <>
      <Frame w={620} h={280} />
      <span style={abs(212, 12, 30, 30, { display: "grid", placeItems: "center" })}>
        <TeamsMark size={26} />
      </span>
      <Txt x={248} y={10} w={200} s={14} b>
        Harlow Packaging visit
      </Txt>
      <Txt x={248} y={29} w={200} s={11} c={C.muted}>
        Today, 14:00 to 14:45
      </Txt>
      <div style={abs(14, 58, 330, 160, { background: camera ? "linear-gradient(180deg,#c9d2da 0 58%,#8f9aa3 58%)" : C.bg, borderRadius: "6px 6px 0 0", border: `1px solid ${C.line}` })}>
        {camera ? <span style={abs(125, 40, 80, 120, { borderRadius: "40px 40px 0 0", background: "radial-gradient(ellipse 26% 24% at 50% 26%,#3b3632 96%,transparent 100%),radial-gradient(ellipse 50% 38% at 50% 100%,#34393f 96%,transparent 100%)" })} /> : <Txt x={80} y={70} w={200} s={12} b>{"Your camera is turned off"}</Txt>}
      </div>
      <div style={abs(14, 218, 330, 34, { border: `1px solid ${C.line}`, borderTop: "none", borderRadius: "0 0 6px 6px" })} />
      <span style={abs(20, 228, 18, 18, { color: C.muted })}>{camera ? TI.video(16) : TI.videoOff(16)}</span>
      <Toggle x={44} y={228} on={camera} />
      <span style={abs(122, 228, 140, 18, { fontSize: 11.5, color: C.purple, display: "flex", alignItems: "center", gap: 4 })}>{TI.effects(14)} Effects and avatars</span>
      <div style={abs(360, 58, 246, 84, { border: `1px solid ${C.line}`, borderRadius: 6 })} />
      <Txt x={372} y={64} w={180} s={12.5} b>
        Computer audio
      </Txt>
      <span style={abs(584, 66, 13, 13, { borderRadius: "50%", background: C.purple, boxShadow: "inset 0 0 0 3px #fff", border: `1px solid ${C.purple}` })} />
      <Txt x={372} y={90} w={200} s={11} c={C.muted}>
        PC Mic and Speakers
      </Txt>
      <span style={abs(374, 116, 16, 16, { color: C.muted })}>{mic ? TI.mic(15) : TI.micOff(15)}</span>
      <Toggle x={396} y={115} on={mic} />
      <span style={abs(446, 123, 140, 3, { background: "#c7c7c7", borderRadius: 2 })}>
        <span style={abs(0, 0, 86, 3, { background: C.purple })} />
      </span>
      {["Phone audio", "Room audio", "Don't use audio"].map((l, i) => (
        <div key={l} style={abs(360, 146 + i * 32, 246, 26, { border: `1px solid ${C.line}`, borderRadius: 6, fontSize: 12, color: C.ink, display: "flex", alignItems: "center", padding: "0 10px", justifyContent: "space-between" })}>
          {l}
          <span style={{ width: 12, height: 12, borderRadius: "50%", border: `1px solid ${C.muted}` }} />
        </div>
      ))}
      <Btn x={466} y={244} w={58}>
        Cancel
      </Btn>
      <Btn x={530} y={244} w={76} primary colour={C.purple}>
        Join now
      </Btn>
    </>
  );
}

export function PreJoinFigure({ focus, camera, mic }: { focus?: string[]; camera?: boolean; mic?: boolean }) {
  return (
    <Figure caption={`${TEAMS_CAP} This is the screen before you join a meeting.`} width={620} height={280} parts={PRE_PARTS} focus={focus} label="The screen before a Teams meeting, parts numbered">
      <PreJoinPicture camera={camera} mic={mic} />
    </Figure>
  );
}

const REM_PARTS: FigPart[] = [
  { k: "what", n: 1, name: "The meeting", what: "Which meeting is coming up, and when it starts.", at: [16, 50], side: "left", box: [14, 36, 300, 40] },
  { k: "join", n: 2, name: "Join", what: "Opens the screen before the meeting in Teams.", at: [16, 112], side: "left", box: [14, 100, 150, 28] },
  { k: "dismiss", n: 3, name: "Dismiss", what: "Puts the reminder away. You can still join from your calendar.", at: [340, 112], side: "right", box: [170, 100, 150, 28] },
];

export function ReminderFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="This is a copy of an Outlook reminder on Windows 11. It pops up above the clock 15 minutes before a meeting." width={334} height={140} parts={REM_PARTS} focus={focus} label="A meeting reminder, parts numbered">
      <>
        <div style={abs(0, 0, 334, 140, { background: "#f3f3f3", border: `1px solid ${C.line}`, borderRadius: 8 })} />
        <Txt x={14} y={10} w={200} s={11.5} c={C.muted}>
          Outlook
        </Txt>
        <Txt x={14} y={38} w={300} s={13.5} b>
          Harlow Packaging visit
        </Txt>
        <Txt x={14} y={58} w={300} s={12} c={C.ink2}>
          In 14 minutes, 14:00 to 14:45
        </Txt>
        <Btn x={14} y={100} w={150} primary>
          Join
        </Btn>
        <Btn x={170} y={100} w={150}>
          Dismiss
        </Btn>
      </>
    </Figure>
  );
}

/* ── Lesson 3: the call ────────────────────────────────────────────── */

const BAR = [
  { k: "chat", label: "Chat", icon: TI.chat(17) },
  { k: "people", label: "People", icon: TI.people(17) },
  { k: "raise", label: "Raise", icon: TI.hand(17) },
  { k: "react", label: "React", icon: TI.react(17) },
  { k: "view", label: "View", icon: TI.view(17) },
  { k: "more", label: "More", icon: TI.more(17) },
  { k: "camera", label: "Camera", icon: TI.video(17) },
  { k: "mic", label: "Mic", icon: TI.micOff(17) },
  { k: "share", label: "Share", icon: TI.share(17) },
];
const barX = (i: number) => 96 + i * 64 + (i >= 6 ? 12 : 0);

/* The whole call: the controls (named one by one in the next figure), who is talking, captions, you, and Leave. */
const CALL_PARTS: FigPart[] = [
  { k: "controls", n: 1, name: "The controls", what: "Every button you need in a call sits along the top. The next picture names each one.", at: [380, 10], side: "top", box: [90, 4, 590, 40] },
  { k: "leave", n: 2, name: "Leave", what: "Takes you out of the meeting. It carries on for everyone else.", at: [748, 24], side: "right", box: [688, 12, 64, 26] },
  { k: "speaker", n: 3, name: "Who's talking", what: "A coloured outline goes round whoever is talking.", at: [10, 110], side: "left", box: [8, 54, 368, 112] },
  { k: "captions", n: 4, name: "Live captions", what: "What people say, written as they say it. Useful when the sound is poor.", at: [140, 250], side: "left", box: [138, 234, 440, 34] },
  { k: "you", n: 5, name: "You", what: "Your own picture. A crossed-out microphone means you're muted.", at: [750, 248], side: "right", box: [618, 218, 134, 70] },
];

/* The control bar on its own, every button named. Labels alternate above and below, so each has room. */
const BAR_PARTS: FigPart[] = [
  { k: "chat", n: 1, name: "Chat", what: "Type to everyone in the meeting: a hello, a link, or \"you've frozen\".", at: [barX(0) + 18, 6], side: "top", box: [barX(0), 4, 38, 40] },
  { k: "people", n: 2, name: "People", what: "Who is in the meeting, and whose microphone is on.", at: [barX(1) + 18, 44], side: "bottom", box: [barX(1), 4, 38, 40] },
  { k: "raise", n: 3, name: "Raise", what: "Puts up your hand when you'd like to speak, so you don't talk over anyone.", at: [barX(2) + 18, 6], side: "top", box: [barX(2), 4, 38, 40] },
  { k: "more", n: 4, name: "More", what: "More choices, such as Captions: the words people say, written along the bottom.", at: [barX(5) + 18, 44], side: "bottom", box: [barX(5), 4, 38, 40] },
  { k: "camera", n: 5, name: "Camera", what: "Turns your camera on or off. Off, people see your initials.", at: [barX(6) + 18, 6], side: "top", box: [barX(6), 4, 38, 40] },
  { k: "mic", n: 6, name: "Mic", what: "Mutes or unmutes you. A line through it means nobody can hear you.", at: [barX(7) + 18, 44], side: "bottom", box: [barX(7), 4, 38, 40] },
  { k: "share", n: 7, name: "Share", what: "Shows people your screen or one window.", at: [barX(8) + 18, 6], side: "top", box: [barX(8), 4, 38, 40] },
  { k: "leave", n: 8, name: "Leave", what: "Takes you out of the meeting. It carries on for everyone else.", at: [748, 25], side: "right", box: [688, 12, 64, 26] },
];

export function CallPicture({ hand, sharing }: { hand?: boolean; sharing?: boolean }) {
  return (
    <>
      <div style={abs(0, 0, 760, 296, { background: "#1f1f1f", borderRadius: 8, overflow: "hidden" })} />
      <div style={abs(0, 0, 760, 48, { background: C.bg, borderBottom: `1px solid ${C.line}`, borderRadius: "8px 8px 0 0" })} />
      <Txt x={10} y={15} w={70} s={11.5} b>
        06:12
      </Txt>
      {BAR.map((b, i) => (
        <span key={b.k} style={abs(barX(i), 6, 38, 38, { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1, fontSize: 9, color: b.k === "raise" && hand ? C.purple : C.ink })}>
          {b.icon}
          {b.label}
        </span>
      ))}
      <span style={abs(barX(5) + 40, 14, 1, 22, { background: "#d1d1d1" })} />
      <span style={abs(688, 12, 64, 26, { background: C.red, color: "#fff", borderRadius: 4, fontSize: 11.5, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 3 })}>{TI.leave(13)} Leave</span>
      {[P.daniel, P.tom, P.sarah, P.priya].map((p, i) => (
        <div key={p.name} style={abs(8 + (i % 2) * 376, 54 + Math.floor(i / 2) * 120, 368, 114, { background: "#292929", borderRadius: 6, boxShadow: i === 0 ? "inset 0 0 0 3px #7f85f5" : undefined })}>
          <span style={abs(160, 32, 48, 48, { borderRadius: "50%", background: avatarColour(p), color: "#fff", display: "grid", placeItems: "center", fontWeight: 600, fontSize: 17 })}>{initials(p)}</span>
          <span style={abs(6, 90, 150, 18, { background: "rgba(0,0,0,.62)", color: "#fff", fontSize: 10, borderRadius: 3, padding: "0 6px", lineHeight: "18px", whiteSpace: "nowrap" })}>{p.name}</span>
        </div>
      ))}
      <div style={abs(138, 234, 440, 34, { background: "rgba(20,20,20,.86)", borderRadius: 5, color: "#fff", fontSize: 10.5, padding: "3px 8px", lineHeight: "14px" })}>
        <b style={{ color: "#c7c7c7", fontSize: 9.5 }}>Daniel Okafor</b>
        <div>Jordan, could you share the rota, so Tom can see our delivery mornings?</div>
      </div>
      <div style={abs(618, 218, 134, 70, { background: "linear-gradient(180deg,#c9d2da 0 58%,#8f9aa3 58%)", borderRadius: 5, border: "2px solid #1f1f1f" })}>
        <span style={abs(4, 50, 60, 14, { background: "rgba(0,0,0,.62)", color: "#fff", fontSize: 9, borderRadius: 3, padding: "0 4px", display: "flex", alignItems: "center", gap: 2 })}>
          {TI.micOff(9)} You
        </span>
        {hand && <span style={abs(4, 4, 18, 18, { background: "#fff", color: "#c27b00", borderRadius: 3, display: "grid", placeItems: "center" })}>{TI.hand(12, true)}</span>}
      </div>
      {sharing && <span />}
    </>
  );
}

/** Just the control bar of a call, every button named. */
export function CallBarFigure({ focus, hand }: { focus?: string[]; hand?: boolean }) {
  return (
    <Figure caption={`${TEAMS_CAP} These are the controls along the top of a meeting.`} width={760} height={48} parts={BAR_PARTS} focus={focus} label="The controls of a Teams meeting, numbered">
      <div style={abs(0, 0, 760, 48, { overflow: "hidden", borderRadius: 8 })}>
        <CallPicture hand={hand} />
      </div>
    </Figure>
  );
}

export function CallFigure({ focus, hand }: { focus?: string[]; hand?: boolean }) {
  return (
    <Figure caption={`${TEAMS_CAP} This is a meeting in Teams, with the controls along the top.`} width={760} height={296} parts={CALL_PARTS} focus={focus} label="A Teams meeting with its controls numbered">
      <CallPicture hand={hand} />
    </Figure>
  );
}

/** "Which button?" on the control bar, for the quick check. */
export function BarSpot({ pick, marks }: { pick: (id: string) => void; marks: Record<string, "right" | "wrong"> }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 4, padding: 8, borderRadius: 8, border: `1px solid ${C.line}`, background: C.bg, fontFamily: WIN, width: "min(100%, 520px)" }}>
      {BAR.filter((b) => ["chat", "raise", "camera", "mic", "share"].includes(b.k)).map((b) => (
        <button key={b.k} type="button" className="dr2-spotbtn" data-mark={marks[b.k]} onClick={() => pick(b.k)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, padding: "8px 10px", minWidth: 70, fontSize: 13, color: C.ink, background: "#fff", borderRadius: 6 }}>
          {b.icon}
          {b.label}
        </button>
      ))}
    </div>
  );
}

/* ── Lesson 3: sharing ─────────────────────────────────────────────── */

const SHARE_PARTS: FigPart[] = [
  { k: "sound", n: 1, name: "Include sound", what: "Only for sharing a video with sound. Leave it off for a spreadsheet.", at: [16, 26], side: "left", box: [12, 12, 380, 28] },
  { k: "screen", n: 2, name: "Screen", what: "Your whole screen: every window on it, including your email. Avoid it.", at: [16, 100], side: "left", box: [12, 54, 132, 92] },
  { k: "window", n: 3, name: "Window", what: "One window only. Pick the one people need to see, like the rota in Excel.", at: [218, 127], side: "bottom", box: [150, 54, 136, 92] },
  { k: "private", n: 4, name: "A private window", what: "Your inbox: never share it. A new email could pop up for everyone to read.", at: [400, 100], side: "right", box: [292, 54, 104, 92] },
];

const Thumb = ({ x, kind, title }: { x: number; kind: "screen" | "excel" | "outlook"; title: string }) => (
  <>
    <div style={abs(x, 56, 130, 70, { borderRadius: 4, border: `1px solid ${C.line}`, background: kind === "screen" ? "linear-gradient(135deg,#2b6fd6,#6fa7ef 55%,#c7d9f5)" : "#fff", overflow: "hidden" })}>
      {kind !== "screen" && <div style={abs(0, 0, 130, 9, { background: kind === "excel" ? "#107c41" : C.blue })} />}
      {kind === "excel" && <div style={abs(0, 9, 130, 61, { backgroundImage: "linear-gradient(#e3e3e3 1px,transparent 1px),linear-gradient(90deg,#e3e3e3 1px,transparent 1px)", backgroundSize: "16px 8px" })} />}
      {kind === "outlook" && [0, 1, 2, 3].map((i) => <div key={i} style={abs(6, 15 + i * 12, 100, 6, { background: "#dbe5f1", borderRadius: 2 })} />)}
    </div>
    <Txt x={x} y={128} w={130} s={10.5}>
      {title}
    </Txt>
  </>
);

export function ShareFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption={`${TEAMS_CAP} This is what opens when you press Share in a meeting.`} width={410} height={160} parts={SHARE_PARTS} focus={focus} label="The Share choices in a Teams meeting, numbered">
      <>
        <Frame w={410} h={160} />
        <Txt x={14} y={16} w={200} s={12.5}>
          Include sound
        </Txt>
        <Toggle x={350} y={17} on={false} />
        <Thumb x={14} kind="screen" title="Screen 1" />
        <Thumb x={154} kind="excel" title="Rota 2026 - Excel" />
        <Thumb x={294} kind="outlook" title="Mail - Outlook" />
      </>
    </Figure>
  );
}

const SHARING_PARTS: FigPart[] = [
  { k: "bar", n: 1, name: "The sharing bar", what: "Sits at the top of your screen while you share, with your camera and mic.", at: [140, 20], side: "top", box: [90, 6, 440, 34] },
  { k: "stop", n: 2, name: "Stop sharing", what: "Stops showing your window. Press it as soon as people have seen what they need.", at: [480, 20], side: "top", box: [440, 10, 84, 26] },
  { k: "border", n: 3, name: "The red border", what: "Goes round exactly what everyone can see. Check it's the window you meant.", at: [16, 150], side: "left", box: [30, 56, 380, 190] },
  { k: "mini", n: 4, name: "The meeting, made small", what: "The meeting shrinks to a small window while you share, so you can see who's talking.", at: [600, 210], side: "right", box: [440, 160, 168, 100] },
];

export function SharingFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption={`${TEAMS_CAP} This is your screen while you share the rota window.`} width={620} height={270} parts={SHARING_PARTS} focus={focus} label="Sharing one window in Teams, parts numbered">
      <>
        <div style={abs(0, 0, 620, 270, { background: "linear-gradient(135deg,#3b78d8,#86b1ee 60%,#cbdcf6)", borderRadius: 8 })} />
        <div style={abs(30, 56, 380, 190, { background: "#fff", outline: "4px solid #e8193c", borderRadius: 4, overflow: "hidden" })}>
          <div style={abs(0, 0, 380, 22, { background: "#107c41", color: "#fff", fontSize: 10.5, padding: "0 8px", lineHeight: "22px" })}>Rota 2026 - Excel</div>
          <div style={abs(0, 22, 380, 168, { backgroundImage: "linear-gradient(#e3e3e3 1px,transparent 1px),linear-gradient(90deg,#e3e3e3 1px,transparent 1px)", backgroundSize: "54px 18px" })} />
          {["Name", "Mon", "Tue", "Wed", "Thu", "Fri"].map((h, i) => (
            <span key={h} style={abs(4 + i * 54, 25, 50, 14, { fontSize: 9.5, fontWeight: 600 })}>
              {h}
            </span>
          ))}
        </div>
        <div style={abs(90, 6, 440, 34, { background: "#fff", borderRadius: 6, boxShadow: "0 4px 14px rgba(0,0,0,.3)", display: "flex", alignItems: "center", gap: 10, padding: "0 8px", fontSize: 10, fontFamily: WIN })}>
          <span style={{ width: 7, height: 7, borderRadius: "50%", background: C.red }} />
          06:40
          <span style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>{TI.video(13)} Camera</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>{TI.micOff(13)} Mic</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>{TI.control(13)} Give control</span>
        </div>
        <span style={abs(440, 10, 84, 26, { border: `1px solid ${C.red}`, color: C.red, background: "#fff", borderRadius: 4, fontSize: 11, fontWeight: 600, display: "grid", placeItems: "center" })}>Stop sharing</span>
        <div style={abs(440, 160, 168, 100, { background: "#1f1f1f", borderRadius: 6, border: "1px solid #444", overflow: "hidden" })}>
          <span style={abs(60, 20, 46, 46, { borderRadius: "50%", background: avatarColour(P.tom), color: "#fff", display: "grid", placeItems: "center", fontSize: 16, fontWeight: 600 })}>{initials(P.tom)}</span>
          <span style={abs(6, 76, 156, 18, { background: "#3d3d3d", color: "#fff", fontSize: 9.5, borderRadius: 3, textAlign: "center", lineHeight: "18px" })}>Return to the meeting</span>
        </div>
      </>
    </Figure>
  );
}

/* ── Lesson 4: Teams chat and channels ─────────────────────────────── */

const RAIL = ["Activity", "Chat", "Teams", "Calendar", "Calls"];

const TEAMS_PARTS: FigPart[] = [
  { k: "rail", n: 1, name: "The app bar", what: "Chat, Teams, Calendar and more. The red number says how many chats have news.", at: [16, 110], side: "left", box: [0, 40, 54, 220] },
  { k: "new", n: 2, name: "New message", what: "Starts a chat with someone new. Type their name in the To box.", at: [236, 16], side: "top", box: [222, 34, 28, 26] },
  { k: "list", n: 3, name: "Your chats", what: "Newest at the top. Bold with a number means messages you haven't read.", at: [150, 290], side: "bottom", box: [58, 66, 196, 130] },
  { k: "status", n: 4, name: "Status", what: "The dot on a picture: green available, red busy or in a call, yellow away.", at: [84, 93], side: "left", box: [62, 70, 34, 34] },
  { k: "messages", n: 5, name: "The conversation", what: "Their messages on the left, yours on the right in purple.", at: [600, 110], side: "right", box: [262, 70, 350, 130] },
  { k: "box", n: 6, name: "Type a message", what: "Enter sends it. Shift and Enter together starts a new line.", at: [400, 290], side: "bottom", box: [268, 226, 260, 30] },
  { k: "attach", n: 7, name: "Attach file", what: "The paperclip: Upload from this device adds a file from your computer.", at: [548, 290], side: "bottom", box: [536, 228, 26, 26] },
  { k: "send", n: 8, name: "Send", what: "Turns purple when there's something to send.", at: [600, 242], side: "right", box: [570, 228, 30, 26] },
];

export function TeamsPicture() {
  return (
    <>
      <Frame w={620} h={270} bg={C.bg2} />
      {RAIL.map((r, i) => (
        <span key={r} style={abs(4, 44 + i * 44, 46, 40, { display: "flex", flexDirection: "column", alignItems: "center", gap: 1, fontSize: 8.5, color: r === "Chat" ? C.purple : C.muted, fontWeight: r === "Chat" ? 600 : 400 })}>
          {r === "Chat" ? TI.chat(17, true) : r === "Activity" ? TI.activity(17) : r === "Teams" ? TI.teams(17) : r === "Calendar" ? TI.calendar(17) : TI.calls(17)}
          {r}
        </span>
      ))}
      <span style={abs(32, 86, 14, 14, { borderRadius: 7, background: C.red, color: "#fff", fontSize: 8.5, display: "grid", placeItems: "center", fontWeight: 700 })}>1</span>
      <div style={abs(56, 34, 200, 236, { background: C.bg, borderTopLeftRadius: 8 })} />
      <Txt x={66} y={38} w={100} s={14} b h={22}>
        Chat
      </Txt>
      <span style={abs(226, 38, 22, 22, { color: C.ink })}>{TI.compose(16)}</span>
      {[
        { p: P.daniel, last: "Four things before you go home...", unread: true, dot: "#13A10E" },
        { p: P.sarah, last: "Yes, it's working again.", dot: "#13A10E" },
        { p: P.priya, last: "Hi! I'm on extension 405...", dot: "#C4314B" },
        { p: P.emma, last: "Of course, thanks for letting...", dot: "#F8C21C" },
      ].map((c, i) => (
        <div key={c.p.name} style={abs(60, 70 + i * 32, 192, 30, { display: "flex", alignItems: "center", gap: 6, background: i === 1 ? "#fff" : "transparent", borderRadius: 5, padding: "0 4px" })}>
          <span style={{ position: "relative", display: "inline-flex" }}>
            <Av p={c.p} size={22} />
            <span style={{ position: "absolute", right: -1, bottom: -1, width: 7, height: 7, borderRadius: "50%", background: c.dot, border: "1.5px solid #fff" }} />
          </span>
          <span style={{ display: "flex", flexDirection: "column", minWidth: 0, fontSize: 10.5, fontWeight: c.unread ? 700 : 400, color: C.ink }}>
            {c.p.name}
            <span style={{ fontSize: 9.5, color: c.unread ? C.ink : C.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", width: 140 }}>{c.last}</span>
          </span>
        </div>
      ))}
      <div style={abs(256, 34, 364, 236, { background: C.bg })} />
      <div style={abs(256, 34, 364, 32, { background: "#fff", borderBottom: `1px solid ${C.line}`, display: "flex", alignItems: "center", gap: 6, padding: "0 10px", fontSize: 12, fontWeight: 600 })}>
        <Av p={P.sarah} size={20} /> Sarah Patel <span style={{ fontWeight: 400, fontSize: 11, color: C.muted, marginLeft: 8, borderBottom: `2px solid ${C.purple}` }}>Chat</span>
      </div>
      <div style={abs(268, 86, 220, 36, { background: "#fff", borderRadius: 5, fontSize: 10.5, padding: "3px 8px", boxShadow: "0 1px 2px rgba(0,0,0,.08)" })}>
        <span style={{ fontSize: 9, color: C.muted }}>Sarah Patel 14:40</span>
        <div>I've put you down for order desk shadowing.</div>
      </div>
      <div style={abs(398, 130, 206, 36, { background: C.tint, borderRadius: 5, fontSize: 10.5, padding: "3px 8px" })}>
        <span style={{ fontSize: 9, color: C.muted }}>15:12</span>
        <div>Is the warehouse printer fixed yet?</div>
      </div>
      <div style={abs(268, 172, 160, 22, { background: "#fff", borderRadius: 5, fontSize: 10.5, padding: "3px 8px" })}>Yes, it's working again.</div>
      <div style={abs(266, 224, 344, 34, { background: "#fff", border: `1px solid ${C.line}`, borderBottom: `2px solid ${C.purple}`, borderRadius: 5 })} />
      <Txt x={276} y={232} w={200} s={11} c={C.muted}>
        Type a message
      </Txt>
      <span style={abs(540, 232, 18, 18, { color: C.ink })}>{TI.attach(15)}</span>
      <span style={abs(576, 232, 18, 18, { color: C.purple })}>{TI.send(15, true)}</span>
    </>
  );
}

export function TeamsFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption={`${TEAMS_CAP} This is Chat, open on a quick question to Sarah.`} width={620} height={270} parts={TEAMS_PARTS} focus={focus} label="Teams chat, parts numbered">
      <TeamsPicture />
    </Figure>
  );
}

const CHANNEL_PARTS: FigPart[] = [
  { k: "team", n: 1, name: "Your team", what: "Everyone at Northfield Supplies is in this team.", at: [60, 64], side: "left", box: [58, 52, 196, 26] },
  { k: "channel", n: 2, name: "Channels", what: "A channel is a topic the whole team can read, like Deliveries.", at: [62, 110], side: "left", box: [58, 84, 196, 76] },
  { k: "post", n: 3, name: "A post", what: "News for everyone in the channel. Never put private things here.", at: [600, 100], side: "right", box: [268, 72, 340, 58] },
  { k: "reply", n: 4, name: "Reply", what: "Answers that post, so the conversation stays together.", at: [600, 148], side: "right", box: [268, 136, 80, 20] },
  { k: "files", n: 5, name: "Files", what: "The team's shared files, such as the rota.", at: [368, 50], side: "top", box: [352, 36, 36, 26] },
  { k: "start", n: 6, name: "Start a post", what: "Writes a new post in this channel, for the whole team.", at: [600, 236], side: "right", box: [268, 224, 112, 28] },
];

export function ChannelFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption={`${TEAMS_CAP} This is the Northfield Supplies team, open on its Deliveries channel.`} width={620} height={270} parts={CHANNEL_PARTS} focus={focus} label="A Teams channel, parts numbered">
      <>
        <Frame w={620} h={270} bg={C.bg2} />
        <div style={abs(56, 34, 200, 236, { background: C.bg, borderTopLeftRadius: 8 })} />
        <Txt x={66} y={38} w={100} s={14} b h={22}>
          Teams
        </Txt>
        <div style={abs(60, 54, 190, 22, { display: "flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 600 })}>
          <span style={{ width: 18, height: 18, borderRadius: 3, background: "#4f6bed", color: "#fff", fontSize: 8, display: "grid", placeItems: "center" }}>NS</span>
          Northfield Supplies
        </div>
        {["General", "Deliveries", "Warehouse"].map((c, i) => (
          <div key={c} style={abs(60, 86 + i * 24, 190, 22, { paddingLeft: 30, fontSize: 11, lineHeight: "22px", background: c === "Deliveries" ? "#fff" : "transparent", fontWeight: c === "Deliveries" ? 600 : 400, borderRadius: 4 })}>
            {c}
          </div>
        ))}
        <div style={abs(256, 34, 364, 236, { background: C.bg })} />
        <div style={abs(256, 34, 364, 30, { background: "#fff", borderBottom: `1px solid ${C.line}`, display: "flex", alignItems: "center", gap: 10, padding: "0 10px", fontSize: 11.5 })}>
          <b>Deliveries</b>
          <span style={{ borderBottom: `2px solid ${C.purple}` }}>Posts</span>
          <span style={{ color: C.muted }}>Files</span>
        </div>
        <div style={abs(268, 72, 340, 84, { background: "#fff", borderRadius: 5, boxShadow: "0 1px 2px rgba(0,0,0,.1)" })} />
        <Av p={P.sarah} size={20} x={276} y={78} />
        <Txt x={302} y={77} w={290} s={10} b>
          Sarah Patel
        </Txt>
        <div style={abs(302, 94, 296, 34, { fontSize: 10.5, lineHeight: "14px" })}>Kent Flour Mills are delivering 40 sacks on Thursday between 07:00 and 09:00.</div>
        <span style={abs(276, 138, 70, 16, { fontSize: 10, color: C.purple, display: "flex", alignItems: "center", gap: 3 })}>{TI.reply(11)} Reply</span>
        <Btn x={268} y={224} w={112} primary colour={C.purple}>
          {TI.compose(12)} Start a post
        </Btn>
      </>
    </Figure>
  );
}

/* ── Lesson 5: the actions ─────────────────────────────────────────── */

const ACT_PARTS: FigPart[] = [
  { k: "to", n: 1, name: "To", what: "Everyone with an action. Others from the meeting can go on Cc.", at: [16, 56], side: "left", box: [12, 46, 420, 22] },
  { k: "subject", n: 2, name: "Subject", what: "Names the meeting, so anyone can find it later.", at: [16, 86], side: "left", box: [12, 76, 420, 22] },
  { k: "opening", n: 3, name: "One opening line", what: "Says what this is. No need to write up everything that was said.", at: [16, 140], side: "left", box: [12, 130, 330, 20] },
  { k: "who", n: 4, name: "Who", what: "One named person per action. Never \"we\" or \"someone\".", at: [40, 214], side: "bottom", box: [12, 156, 56, 62] },
  { k: "what", n: 5, name: "What", what: "What they agreed to do, in a few words.", at: [200, 214], side: "bottom", box: [70, 156, 270, 62] },
  { k: "when", n: 6, name: "By when", what: "A real day, as it was said in the meeting. Never \"soon\".", at: [468, 186], side: "right", box: [344, 156, 120, 62] },
  { k: "signoff", n: 7, name: "Sign-off", what: "Thanks, and your name.", at: [12, 238], side: "left", box: [12, 224, 80, 30] },
];

export function ActionsFigure({ focus }: { focus?: string[] }) {
  const L = (y: number, who: string, what: string, when: string) => (
    <>
      <Txt x={14} y={y} w={56} s={12} b>
        {who}
      </Txt>
      <Txt x={72} y={y} w={268} s={12}>
        {what}
      </Txt>
      <Txt x={346} y={y} w={120} s={12}>
        {when}
      </Txt>
    </>
  );
  return (
    <Figure caption="This is a copy of the new Outlook for Windows. This is an email with the actions from a meeting." width={620} height={262} parts={ACT_PARTS} focus={focus} label="An actions email, parts numbered">
      <>
        <Frame w={620} h={262} />
        <Btn x={12} y={10} w={70} primary>
          {TI.send(12)} Send
        </Btn>
        <div style={abs(12, 46, 420, 22, { borderBottom: `1px solid ${C.line}`, fontSize: 11.5, display: "flex", alignItems: "center", gap: 6 })}>
          <span style={{ color: C.muted }}>To</span> Sarah Patel; Priya Shah <span style={{ color: C.muted, marginLeft: 10 }}>Cc</span> Daniel Okafor
        </div>
        <div style={abs(12, 76, 420, 22, { borderBottom: `1px solid ${C.line}`, fontSize: 12, fontWeight: 600, lineHeight: "22px" })}>Actions from the Harlow Packaging visit</div>
        <Txt x={14} y={108} w={300} s={12}>
          Hi Sarah and Priya,
        </Txt>
        <Txt x={14} y={130} w={330} s={12}>
          Here are the actions from today's call with Tom:
        </Txt>
        {L(158, "Sarah:", "clear bay C for Harlow's delivery", `by ${BY.sarahBy}`)}
        {L(178, "Priya:", "set Harlow up on the payment system", `by ${BY.priyaBy}`)}
        {L(198, "Me:", "update the delivery rota", `by ${BY.tomorrow}`)}
        <Txt x={14} y={226} w={100} s={12}>
          Thanks,
        </Txt>
        <Txt x={14} y={242} w={100} s={12}>
          Jordan
        </Txt>
      </>
    </Figure>
  );
}

const RECAP_PARTS: FigPart[] = [
  { k: "chat", n: 1, name: "The meeting's chat", what: "Every Teams meeting has its own chat, named after the meeting.", at: [16, 80], side: "left", box: [8, 66, 200, 30] },
  { k: "recap", n: 2, name: "Recap", what: "After the meeting: the transcript of what everyone said.", at: [414, 50], side: "top", box: [396, 36, 40, 26] },
  { k: "said", n: 3, name: "Who said what", what: "Each line has the person's name. Look for anyone saying they'll do something.", at: [600, 104], side: "right", box: [224, 80, 384, 40] },
  { k: "action", n: 4, name: "An action", what: `Who, what and by when, said out loud: Sarah will clear bay C by ${BY.sarahBy}.`, at: [600, 170], side: "right", box: [224, 150, 384, 40] },
];

export function RecapFigure({ focus }: { focus?: string[] }) {
  const line = (y: number, p: Person, text: string) => (
    <>
      <Av p={p} size={20} x={230} y={y} />
      <Txt x={256} y={y - 2} w={340} s={10} b>
        {p.name}
      </Txt>
      <Txt x={256} y={y + 12} w={350} s={11}>
        {text}
      </Txt>
    </>
  );
  return (
    <Figure caption={`${TEAMS_CAP} This is a meeting's chat after the call, open on Recap.`} width={620} height={220} parts={RECAP_PARTS} focus={focus} label="A meeting recap in Teams, parts numbered">
      <>
        <Frame w={620} h={220} bg={C.bg} />
        <div style={abs(0, 34, 214, 186, { background: C.bg, borderRight: `1px solid ${C.line}` })} />
        <div style={abs(8, 66, 200, 30, { background: "#fff", borderRadius: 5, display: "flex", alignItems: "center", gap: 6, padding: "0 6px", fontSize: 10.5, fontWeight: 600 })}>
          <span style={{ width: 20, height: 20, borderRadius: "50%", background: C.tint, color: C.purple, display: "grid", placeItems: "center" }}>{TI.calendar(11)}</span>
          Harlow Packaging visit
        </div>
        <div style={abs(214, 34, 406, 30, { background: "#fff", borderBottom: `1px solid ${C.line}`, display: "flex", alignItems: "center", gap: 14, padding: "0 10px", fontSize: 11 })}>
          <b>Harlow Packaging visit</b>
          <span style={{ color: C.muted }}>Chat</span>
          <span style={{ borderBottom: `2px solid ${C.purple}`, fontWeight: 600 }}>Recap</span>
        </div>
        {line(86, P.tom, "Thanks, I can see the rota. Thursday mornings look clear.")}
        {line(120, P.daniel, "Perfect. You can stop sharing now, Jordan.")}
        {line(156, P.sarah, `I'll clear bay C for Harlow's Thursday delivery, by ${BY.sarahBy}.`)}
        {line(190, P.priya, `And I'll set Harlow up on our payment system by ${BY.priyaBy}.`)}
      </>
    </Figure>
  );
}

export { ReactionGlyph };
