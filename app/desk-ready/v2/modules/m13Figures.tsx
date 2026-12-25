"use client";

import { Fragment, type CSSProperties, type ReactNode } from "react";
import { Figure, type FigPart } from "../shell/Figure";
import { GOOD_PROFILE } from "./m13Data";

/* Module 13 figures: drawn, light look, numbered parts named OUTSIDE the
 * picture with arrows to them, a caption saying what it is, and a legend
 * that lights a part on tap (spec section 5): a rough note becoming an
 * office-words line, a one-page UK CV, a jobs site, an agency's tests, and
 * the screen before a video interview. Every name and firm is made up. */

const UI = "'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif";
const MONO = "'Cascadia Mono', Consolas, ui-monospace, monospace";
const C = { text: "#1b1b1b", text2: "#4a4a4a", text3: "#6b6b6b", line: "#e3e3e3", rail: "#f5f5f5", slate: "#3d5a80", slateSoft: "#e8eef5", green: "#107c10", greenSoft: "#e9f4e9", red: "#b4232a", redSoft: "#fde7e9", amber: "#fff4ce", teams: "#5b5fc7" };
const abs = (x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties => ({ position: "absolute", left: x, top: y, width: w, height: h, boxSizing: "border-box", ...extra });
const t = (x: number, y: number, w: number, s: ReactNode, extra?: CSSProperties) => <span style={abs(x, y, w, 16, { fontFamily: UI, fontSize: 11, color: C.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", ...extra })}>{s}</span>;
const wrap = (x: number, y: number, w: number, h: number, s: ReactNode, extra?: CSSProperties) => <span style={abs(x, y, w, h, { fontFamily: UI, fontSize: 11, lineHeight: 1.4, color: C.text, whiteSpace: "normal", ...extra })}>{s}</span>;
const box = (x: number, y: number, w: number, h: number, extra?: CSSProperties) => <div style={abs(x, y, w, h, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 8, ...extra })} />;

/* ── 1. From a rough note to an office-words line ──────────────────── */

const LW = 660;
const LH = 300;

function LinesPicture() {
  const hl = (s: string, bg: string) => <span style={{ background: bg, borderRadius: 3, padding: "0 2px" }}>{s}</span>;
  return (
    <>
      {box(0, 0, 300, 150, { background: "#fffdf3", borderColor: "#e8dfb8" })}
      {t(14, 10, 260, <b>CV notes.txt</b>, { fontSize: 10.5, color: C.text3 })}
      {wrap(14, 34, 272, 110, "- stock count every monday. 400 lines. no mistakes at the audit\n- did the rota when Mandy was off. 12 staff, 3 months", { fontFamily: MONO, fontSize: 10.5, whiteSpace: "pre-wrap" })}
      <span style={abs(312, 64, 36, 20, { fontFamily: UI, fontSize: 18, color: C.slate, textAlign: "center" })}>&#8594;</span>
      {box(360, 0, 300, 150)}
      {t(374, 10, 260, <b>In office words</b>, { fontSize: 10.5, color: C.slate })}
      {/* 24px lines: each part's outline fits round its own words without touching the next line's */}
      {wrap(374, 34, 272, 54, <>{hl("Counted and recorded", C.slateSoft)} stock for {hl("400 lines every week", C.amber)}, {hl("with no errors at audit", C.greenSoft)}.</>, { lineHeight: "24px" })}
      {wrap(374, 88, 272, 54, <>{hl("Planned", C.slateSoft)} the weekly rota for {hl("12 staff for three months", C.amber)} while the manager was away.</>, { lineHeight: "24px" })}
      {box(0, 172, 660, 128)}
      {t(14, 182, 300, <b>Skills, by the names adverts use</b>, { fontSize: 10.5, color: C.slate })}
      {["Outlook: email, calendar, invitations", "Excel formulas and filters", "Teams calls, chat, sharing a screen", "OneDrive and SharePoint", "Spotting scams and phishing", "Using Copilot safely"].map((s, i) => (
        <span key={s} style={abs(14 + (i % 3) * 214, 210 + Math.floor(i / 3) * 40, 204, 28, { border: `1px solid ${C.line}`, borderRadius: 14, background: C.rail, fontFamily: UI, fontSize: 10.5, padding: "6px 10px", whiteSpace: "nowrap", overflow: "hidden" })}>
          {s}
        </span>
      ))}
    </>
  );
}
const LINE_PARTS: FigPart[] = [
  { k: "note", n: 1, name: "Your rough notes", what: "What you did, in your own words. Everything a recruiter needs is in there: it just isn't in order yet.", at: [0, 75], side: "left", box: [0, 0, 300, 150] },
  /* straight down into the card, right of its heading, onto the doing word's own outline */
  { k: "doing", n: 2, name: "A doing word first", what: "Counted, Planned, Trained, Served, Handled: what you did. Never \"responsible for\".", at: [470, 38], side: "top", box: [374, 38, 114, 15] },
  { k: "figure", n: 3, name: "A figure", what: "How many, how often, how much: 400 lines, 12 staff, three months. A number makes it real.", at: [660, 46], side: "right", box: [536, 38, 104, 15] },
  { k: "result", n: 4, name: "How it turned out", what: "No errors at audit. All of them stayed. The result says you did it well.", at: [490, 70], side: "right", box: [374, 62, 112, 15] },
  { k: "skills", n: 5, name: "Skills, by name", what: "Name each skill the way an advert does, so a recruiter searching for it finds you.", at: [330, 300], side: "bottom", box: [0, 172, 660, 128] },
];
export function LinesFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="Jordan's rough notes about the job at Coopers, and the same work in office words: a doing word, a figure and a result in every line, and the skills from this course by name." width={LW} height={LH} parts={LINE_PARTS} focus={focus} label="Rough notes into office words" route="elbow">
      <LinesPicture />
    </Figure>
  );
}

/* ── 2. A one-page UK CV ───────────────────────────────────────────── */

const CW = 460;
const CH = 400;

function CvPicture() {
  const h = (y: number, s: string) => (
    <>
      {t(28, y, 300, <b>{s}</b>, { fontSize: 12, color: C.slate })}
      <span style={abs(28, y + 17, 404, 1, { background: C.slate, opacity: 0.4 })} />
    </>
  );
  const line = (y: number, w: number) => <span style={abs(28, y, w, 6, { background: "#e4e7ec", borderRadius: 3 })} />;
  return (
    <>
      {box(0, 0, CW, CH, { borderRadius: 4, boxShadow: "0 2px 10px rgba(0,0,0,0.08)" })}
      {t(28, 18, 300, <b>Jordan Miles</b>, { fontSize: 20, height: 28 })}
      {t(28, 48, 404, "Leicester  |  07700 900461  |  jordan.miles@email.example", { fontSize: 10.5, color: C.text2 })}
      {h(76, "Profile")}
      {wrap(28, 98, 404, 46, GOOD_PROFILE, { fontSize: 9, color: C.text2 })}
      {h(150, "Skills")}
      {line(174, 220)}
      {line(184, 190)}
      {line(194, 240)}
      {h(210, "Experience")}
      {t(28, 232, 404, <b>Office Administrator (placement), Northfield Supplies</b>, { fontSize: 10 })}
      {t(28, 246, 300, "September 2026 to December 2026", { fontSize: 9.5, color: C.text3 })}
      {line(262, 380)}
      {t(28, 274, 404, <b>Carer for a family member</b>, { fontSize: 10 })}
      {t(28, 288, 300, "March 2025 to August 2026", { fontSize: 9.5, color: C.text3 })}
      {t(28, 304, 404, <b>Sales Assistant, Coopers Food Store</b>, { fontSize: 10 })}
      {t(28, 318, 300, "May 2019 to March 2025", { fontSize: 9.5, color: C.text3 })}
      {h(340, "Education")}
      {line(364, 260)}
      {line(374, 200)}
    </>
  );
}
const CV_PARTS: FigPart[] = [
  { k: "name", n: 1, name: "Your name, as the title", what: "Not \"Curriculum Vitae\": everyone can see it's a CV.", at: [0, 32], side: "left", box: [24, 16, 180, 30] },
  { k: "contact", n: 2, name: "Town, phone, email", what: "Just your town. No date of birth, photo, marital status or full address: a UK CV doesn't need them.", at: [460, 56], side: "right", box: [24, 46, 410, 20] },
  { k: "profile", n: 3, name: "Profile, three lines", what: "Who you are, what you've done (with a number), and the job you want.", at: [460, 118], side: "right", box: [24, 76, 410, 70] },
  { k: "skills", n: 4, name: "Skills, by name", what: "The ones an advert asks for, named the way it names them.", at: [0, 180], side: "left", box: [24, 150, 410, 54] },
  { k: "exp", n: 5, name: "Experience, newest first", what: "Your latest job at the top. Each with its dates, and lines with a doing word and a figure.", at: [460, 270], side: "right", box: [24, 210, 410, 124] },
  { k: "dates", n: 6, name: "Dates under each job", what: "Month and year, start to finish. A gap explained (like caring) is fine.", at: [0, 252], side: "left", box: [24, 249, 176, 10] },
  { k: "heads", n: 7, name: "Matching headings", what: "Every section a Heading 1, from Styles. They look the same, and CV software can find them.", at: [230, 400], side: "bottom", box: [24, 336, 410, 22] },
];
export function CvFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="A UK CV for an office job, the way Jordan's ends up: name, contact details, profile, skills, experience newest first, education. One or two pages, saved with your name, sent as a PDF." width={CW} height={CH} parts={CV_PARTS} focus={focus} label="A UK CV, part by part" route="elbow">
      <CvPicture />
    </Figure>
  );
}

/* ── 3. A jobs site ────────────────────────────────────────────────── */

const JW = 660;
const JH = 320;

function JobsPicture() {
  const card = (y: number, title: string, firm: string, extra: string, warn = false) => (
    <>
      <div style={abs(170, y, 280, 66, { border: `1px solid ${warn ? "#f0c2c6" : C.line}`, borderRadius: 8, background: warn ? "#fffafa" : "#fff" })} />
      {t(182, y + 8, 260, <b>{title}</b>, { fontSize: 11.5 })}
      {t(182, y + 26, 260, firm, { color: C.text2 })}
      {t(182, y + 44, 260, extra, { fontSize: 10, color: warn ? C.red : C.text3 })}
    </>
  );
  return (
    <>
      {box(0, 0, JW, JH)}
      <div style={abs(0, 0, JW, 36, { background: C.slate, borderRadius: "8px 8px 0 0" })} />
      {t(14, 10, 120, <b>Roleways</b>, { color: "#fff", fontSize: 13 })}
      <span style={abs(150, 7, 170, 22, { background: "#fff", borderRadius: 4, fontFamily: UI, fontSize: 10.5, padding: "3px 8px" })}>admin</span>
      <span style={abs(326, 7, 170, 22, { background: "#fff", borderRadius: 4, fontFamily: UI, fontSize: 10.5, padding: "3px 8px" })}>Leicester</span>
      <span style={abs(502, 7, 70, 22, { background: "#f5b942", borderRadius: 4, fontFamily: UI, fontSize: 10.5, fontWeight: 700, textAlign: "center", paddingTop: 3 })}>Search</span>
      {t(14, 52, 140, <b>Job type</b>, { fontSize: 10.5 })}
      {["Any", "Full-time", "Part-time"].map((s, i) => <Fragment key={s}>{t(14, 70 + i * 18, 140, `${i === 1 ? "◉" : "○"} ${s}`, { fontSize: 10.5 })}</Fragment>)}
      {t(14, 132, 140, <b>Distance</b>, { fontSize: 10.5 })}
      {["Within 5 miles", "Within 10 miles", "Within 25 miles"].map((s, i) => <Fragment key={s}>{t(14, 150 + i * 18, 140, `${i === 1 ? "◉" : "○"} ${s}`, { fontSize: 10.5 })}</Fragment>)}
      {card(52, "Office Assistant, Work from Home", "QuickStart Admin", "£42,000 for 25 hours. Pay £49.99 for your DBS check.", true)}
      {card(126, "Office Administrator", "Marlowe Property Services", "Leicester LE1, 1.5 miles. £24,500 a year.")}
      {card(200, "Administrator", "Belgrave Wholesale", "Leicester LE4, 3 miles. £23,800 a year.")}
      <div style={abs(466, 52, 180, 214, { border: `1px solid ${C.line}`, borderRadius: 8, background: C.rail })} />
      {t(478, 60, 160, <b>What we&apos;re looking for</b>, { fontSize: 10.5 })}
      {["Helping customers", "Outlook, Word and Excel", "Records and files", "Appointments, a calendar", "Start in January"].map((s, i) => <Fragment key={s}>{t(478, 80 + i * 18, 160, `• ${s}`, { fontSize: 10.5 })}</Fragment>)}
      <span style={abs(478, 222, 156, 28, { background: C.slate, color: "#fff", borderRadius: 6, fontFamily: UI, fontSize: 11, fontWeight: 700, textAlign: "center", paddingTop: 6 })}>Apply now</span>
      {t(170, 282, 300, "Sites like Indeed and LinkedIn work the same way.", { fontSize: 10, color: C.text3 })}
    </>
  );
}
const JOB_PARTS: FigPart[] = [
  { k: "search", n: 1, name: "What and Where", what: "The kind of job, and the town. Short words find more: admin finds administrator and assistant.", at: [330, 0], side: "top", box: [146, 4, 430, 28] },
  { k: "filters", n: 2, name: "Filters", what: "Take away what you can't do: part-time, or too far to get to.", at: [16, 140], side: "left", box: [12, 46, 146, 180] },
  { k: "scam", n: 3, name: "Warning signs", what: "Asks you to pay, moves you to WhatsApp, pays far too much: a fake. Don't apply; report it.", at: [172, 85], side: "left", box: [168, 50, 284, 70], via: [[150, 44], [150, 85]] },
  { k: "result", n: 4, name: "A real advert", what: "Employer, place, pay. Open it and read the whole advert before you apply.", at: [172, 159], side: "bottom", box: [168, 124, 284, 70], via: [[150, 159]] },
  { k: "asks", n: 5, name: "What they ask for", what: "Your message answers each of these, one by one.", at: [660, 120], side: "right", box: [466, 52, 180, 160] },
  { k: "apply", n: 6, name: "Apply now", what: "Attach your CV as a PDF, and write a message for this job.", at: [660, 236], side: "right", box: [474, 218, 164, 36] },
];
export function JobsFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="A drawing of a jobs site (Roleways is made up for practice): a search, its filters, three results and an advert. Sites like Indeed and LinkedIn are laid out the same way." width={JW} height={JH} parts={JOB_PARTS} focus={focus} label="A jobs site, part by part" route="elbow">
      <JobsPicture />
    </Figure>
  );
}

/* ── 4. An agency's tests ──────────────────────────────────────────── */

const TW = 660;
const TH = 280;

function TestsPicture() {
  return (
    <>
      {box(0, 0, 320, TH)}
      {t(14, 10, 280, <b>Typing test</b>, { fontSize: 12, color: C.slate })}
      {wrap(14, 34, 292, 54, "Please find attached this week's delivery report. Two orders arrived late, and one was short by four boxes.", { fontSize: 10.5, background: C.rail, padding: 6, borderRadius: 4 })}
      {wrap(14, 98, 292, 74, "Please find attached this week's delivery report. Two orders arrived late, and one was short by|", { fontSize: 10.5, border: `1px solid ${C.slate}`, padding: 6, borderRadius: 4, fontFamily: MONO })}
      <span style={abs(14, 186, 140, 48, { background: C.greenSoft, borderRadius: 6 })} />
      {t(24, 192, 130, <b style={{ fontSize: 18 }}>98%</b>, { height: 24, color: C.green })}
      {t(24, 216, 130, "accuracy", { fontSize: 10, color: C.text2 })}
      <span style={abs(164, 186, 140, 48, { background: C.rail, borderRadius: 6 })} />
      {t(174, 192, 130, <b style={{ fontSize: 18 }}>34</b>, { height: 24 })}
      {t(174, 216, 130, "words a minute", { fontSize: 10, color: C.text2 })}
      {t(14, 248, 300, "Pass: 95% or better, at any steady speed.", { fontSize: 10, color: C.text3 })}
      {box(340, 0, 320, TH)}
      {t(354, 10, 200, <b>Excel test</b>, { fontSize: 12, color: C.slate })}
      <span style={abs(570, 8, 76, 24, { background: C.amber, borderRadius: 12, fontFamily: MONO, fontSize: 12, fontWeight: 700, textAlign: "center", paddingTop: 3 })}>7:42</span>
      {["Total the Amount column", "Sort by Customer, A to Z", "Count North with COUNTIF", "Format as currency", "Filter Region to North", "Save as the name asked"].map((s, i) => <Fragment key={s}>{t(354, 44 + i * 22, 290, `${i + 1}.  ${s}`, { fontSize: 10.5 })}</Fragment>)}
      <div style={abs(354, 186, 292, 70, { border: `1px solid ${C.line}`, borderRadius: 4, background: "#fff" })} />
      {["Customer", "Region", "Amount"].map((s, i) => <Fragment key={s}>{t(360 + i * 96, 190, 90, <b>{s}</b>, { fontSize: 9.5 })}</Fragment>)}
      {[["Ashby Deli", "East", "£64.20"], ["Bright Bakes", "North", "£210.75"]].map((r, j) => r.map((s, i) => <Fragment key={`${j}-${i}`}>{t(360 + i * 96, 208 + j * 16, 90, s, { fontSize: 9.5 })}</Fragment>))}
      {t(360, 240, 90, <b>Total</b>, { fontSize: 9.5 })}
      {t(552, 240, 90, <b>£1,386.15</b>, { fontSize: 9.5 })}
    </>
  );
}
const TEST_PARTS: FigPart[] = [
  { k: "passage", n: 1, name: "The passage", what: "Type exactly this: capitals, commas and full stops count.", at: [0, 60], side: "left", box: [12, 32, 296, 58] },
  { k: "box", n: 2, name: "Your typing", what: "Typed by you. Pasting is switched off, and an agency would spot it anyway.", at: [0, 135], side: "left", box: [12, 96, 296, 78] },
  { k: "score", n: 3, name: "Accuracy and speed", what: "Accuracy is what passes: 95% or better. Any steady speed will do.", at: [160, 280], side: "bottom", box: [12, 184, 294, 52] },
  { k: "clock", n: 4, name: "The clock", what: "It shows the time left. Running out doesn't fail you: right beats rushed.", at: [660, 20], side: "right", box: [566, 6, 82, 28] },
  { k: "tasks", n: 5, name: "The tasks", what: "Do them in order, exactly as asked: the right cell, the right range, the right name.", at: [660, 100], side: "right", box: [350, 40, 300, 136] },
];
export function TestsFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="The two tests an agency often sets for office work: a typing test (accuracy and words a minute) and a short Excel test in a real workbook, with a clock." width={TW} height={TH} parts={TEST_PARTS} focus={focus} label="An agency's typing and Excel tests" route="elbow">
      <TestsPicture />
    </Figure>
  );
}

/* ── 5. Before a video interview ───────────────────────────────────── */

const VW = 660;
const VH = 300;

function InterviewPicture() {
  const sw = (x: number, y: number, on: boolean) => (
    <span style={abs(x, y, 30, 16, { borderRadius: 8, background: on ? C.teams : "#bdbdbd" })}>
      <span style={abs(on ? 16 : 2, 2, 12, 12, { borderRadius: "50%", background: "#fff" })} />
    </span>
  );
  return (
    <>
      {box(0, 0, VW, VH, { background: "#f5f5f5" })}
      {t(20, 14, 500, <b>Interview: Office Administrator, Marlowe Property Services</b>, { fontSize: 12 })}
      <div style={abs(20, 44, 360, 202, { borderRadius: 8, background: "linear-gradient(135deg,#9aa7b8,#c7cfd9)", filter: "saturate(0.8)" })} />
      <span style={abs(160, 90, 80, 80, { borderRadius: "50%", background: "#e7d3c1", border: "3px solid #fff" })} />
      {t(30, 222, 200, "Background blurred", { fontSize: 10, color: "#fff" })}
      {sw(30, 256, true)}
      {t(66, 256, 60, "Camera", { fontSize: 10.5 })}
      <span style={abs(140, 252, 150, 24, { border: `1px solid ${C.line}`, borderRadius: 4, background: "#fff", fontFamily: UI, fontSize: 10.5, padding: "4px 8px" })}>Effects and avatars</span>
      <div style={abs(400, 44, 240, 202, { background: "#fff", borderRadius: 8, border: `1px solid ${C.line}` })} />
      {t(414, 54, 200, "Type your name", { fontSize: 10, color: C.text3 })}
      <span style={abs(414, 72, 212, 26, { border: `1px solid ${C.teams}`, borderRadius: 4, fontFamily: UI, fontSize: 11, padding: "5px 8px" })}>Jordan Miles</span>
      {t(414, 112, 200, <b>Computer audio</b>, { fontSize: 11 })}
      {sw(414, 136, true)}
      {t(450, 136, 160, "Microphone on", { fontSize: 10.5 })}
      <span style={abs(414, 200, 212, 32, { background: C.teams, borderRadius: 6, color: "#fff", fontFamily: UI, fontSize: 12, fontWeight: 700, textAlign: "center", paddingTop: 7 })}>Join now</span>
      {t(400, 260, 240, "16:25. The interview starts at 16:30.", { fontSize: 10.5, color: C.text2 })}
    </>
  );
}
const INT_PARTS: FigPart[] = [
  { k: "name", n: 1, name: "Your full name", what: "Joining as a guest, you type it. It's what the interviewer sees.", at: [660, 85], side: "right", box: [410, 68, 220, 34] },
  { k: "camera", n: 2, name: "Camera on", what: "An interview is face to face, even on a screen.", at: [0, 264], side: "left", box: [26, 252, 90, 24] },
  { k: "bg", n: 3, name: "Background", what: "Blur it, so the interviewer looks at you, not your room.", at: [215, 300], side: "bottom", box: [136, 248, 158, 32] },
  { k: "mic", n: 4, name: "Microphone", what: "On to answer. Mute while they talk if it's noisy, then unmute before you speak.", at: [660, 144], side: "right", box: [410, 130, 210, 28] },
  { k: "join", n: 5, name: "Join now", what: "Five minutes early. Then share only the window you're asked for, and Leave at the end.", at: [660, 216], side: "right", box: [410, 196, 220, 40] },
];
export function InterviewFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="The screen before a Teams interview: you, your name, camera, microphone and background, set before anyone can see or hear you." width={VW} height={VH} parts={INT_PARTS} focus={focus} label="Before a video interview" route="elbow">
      <InterviewPicture />
    </Figure>
  );
}

