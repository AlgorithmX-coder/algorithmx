"use client";

import type { CSSProperties, ReactNode } from "react";
import { Figure, type FigPart } from "../shell/Figure";
import { DELIVERY, HARLOW_SAID, PAY_ROW, SUMMARY_FAULTS } from "../win11/copilot/jobs";

/* Module 12 figures: drawn copies of the work Copilot app and what goes in
 * and out of it, light look, numbered parts named OUTSIDE the picture with
 * arrows to them, a caption saying what it is, and a legend that lights a
 * part on tap (spec section 5): the Copilot window, a vague prompt beside a
 * good one, a formula taken apart, a summary beside its source, and a
 * prompt with the things that never go in. No vendor artwork: the mark is a
 * neutral sparkle and the name is set in type. */

const UI = "'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif";
const MONO = "'Cascadia Mono', Consolas, ui-monospace, monospace";
const C = { text: "#1b1b1b", text2: "#4a4a4a", text3: "#6b6b6b", line: "#e3e3e3", rail: "#f5f5f5", pill: "#f0f0f0", bubble: "#f2f2f2", green: "#107c10", red: "#b4232a", redSoft: "#fde7e9", warn: "#fff4ce", warnLine: "#f0d58c", blue: "#0f6cbd" };
const abs = (x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties => ({ position: "absolute", left: x, top: y, width: w, height: h, boxSizing: "border-box", ...extra });
const t = (x: number, y: number, w: number, s: ReactNode, extra?: CSSProperties) => <span style={abs(x, y, w, 16, { fontFamily: UI, fontSize: 11, color: C.text, whiteSpace: "nowrap", ...extra })}>{s}</span>;

function Mark({ x, y, size = 14 }: { x: number; y: number; size?: number }) {
  return (
    <svg style={abs(x, y, size, size)} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id="m12cp" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2BB8C9" />
          <stop offset=".5" stopColor="#4C6FE0" />
          <stop offset="1" stopColor="#9A4FD6" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="19" fill="url(#m12cp)" />
      <path d="M24 11c1.2 7.4 5.6 11.8 13 13-7.4 1.2-11.8 5.6-13 13-1.2-7.4-5.6-11.8-13-13 7.4-1.2 11.8-5.6 13-13z" fill="#fff" />
    </svg>
  );
}
function Shield({ x, y }: { x: number; y: number }) {
  return (
    <svg style={abs(x, y, 16, 16)} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3l8 3v6c0 4.8-3.4 8-8 9-4.6-1-8-4.2-8-9V6l8-3zM9 12l2 2 4-4" fill="none" stroke={C.green} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ── 1. The Copilot window ─────────────────────────────────────────── */

const CW = 660;
const CH = 330;

function CopilotPicture() {
  return (
    <>
      <div style={abs(0, 0, CW, CH, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 8, overflow: "hidden" })} />
      <div style={abs(0, 0, CW, 24, { background: C.rail, borderBottom: `1px solid ${C.line}`, borderRadius: "8px 8px 0 0" })} />
      <Mark x={10} y={5} />
      {t(30, 4, 200, "Microsoft 365 Copilot", { fontSize: 10.5, color: C.text2 })}
      <div style={abs(0, 24, 150, CH - 24, { background: C.rail, borderRight: `1px solid ${C.line}`, borderRadius: "0 0 0 8px" })} />
      {t(12, 34, 120, <b style={{ fontSize: 14 }}>Copilot</b>, { height: 20 })}
      <span style={abs(10, 62, 128, 22, { background: "#e6e6e6", borderRadius: 6 })} />
      {t(18, 65, 110, <b>+ New chat</b>)}
      {t(18, 90, 110, "Search")}
      {t(18, 110, 110, "Library")}
      {t(18, 136, 110, "Chats", { fontSize: 10, color: C.text3 })}
      {t(18, 154, 120, "Warehouse notes")}
      {t(18, 172, 120, "Harlow's number")}
      <span style={abs(14, 286, 20, 20, { borderRadius: "50%", background: "#dcdcdc", fontFamily: UI, fontSize: 10, fontWeight: 600, display: "grid", placeItems: "center" })}>J</span>
      {t(40, 289, 100, "Jordan Miles")}
      {t(14, 308, 136, "Northfield Supplies · work account", { fontSize: 9, color: C.text3 })}
      <span style={abs(166, 34, 52, 20, { background: C.pill, borderRadius: 5, fontFamily: UI, fontSize: 10.5, textAlign: "center", paddingTop: 2 })}>Work IQ</span>
      {t(226, 36, 40, "Auto")}
      <span style={abs(614, 32, 26, 24, { borderRadius: 6, background: "#e9f4e9" })} />
      <Shield x={619} y={36} />
      {t(220, 104, 380, <span style={{ fontSize: 20 }}>Hi Jordan, how can I help?</span>, { height: 28 })}
      <div style={abs(214, 142, 400, 66, { border: `1px solid ${C.line}`, borderRadius: 18, boxShadow: "0 2px 10px rgba(0,0,0,0.07)", background: "#fff" })} />
      {t(232, 154, 200, "Message Copilot", { color: C.text3, fontSize: 12 })}
      {t(232, 182, 20, <b>+</b>, { fontSize: 13 })}
      <span style={abs(584, 178, 22, 22, { borderRadius: "50%", background: C.text })} />
      {["Files", "Emails", "People", "Meetings"].map((p, i) => (
        <span key={p} style={abs(256 + i * 80, 222, 70, 22, { borderRadius: 11, border: "1px solid #dadada", background: C.pill, fontFamily: UI, fontSize: 10.5, textAlign: "center", paddingTop: 3 })}>
          {p}
        </span>
      ))}
      {t(318, 296, 230, "AI-generated content may be incorrect", { fontSize: 10, color: C.text3 })}
    </>
  );
}
const COP_PARTS: FigPart[] = [
  { k: "icon", n: 1, name: "Copilot", what: "The work Copilot, opened from the taskbar like any other app.", at: [16, 12], side: "left", box: [6, 2, 200, 20] },
  { k: "new", n: 2, name: "New chat", what: "A fresh start for a new job, so an old chat does not get mixed in.", at: [10, 73], side: "left", box: [10, 62, 128, 22] },
  { k: "chats", n: 3, name: "Your chats", what: "Every chat is kept here, to go back to.", at: [12, 163], side: "left", box: [12, 150, 130, 40] },
  { k: "shield", n: 4, name: "The shield", what: "Green shield: you are in the work Copilot, signed in with your work account. Your company decides which AI tools are safe for work.", at: [640, 44], side: "right", box: [612, 30, 30, 28] },
  { k: "box", n: 5, name: "The box", what: "Where you type, or paste, your prompt: what you want it to do. Enter sends it.", at: [614, 175], side: "right", box: [214, 142, 400, 66] },
  { k: "pills", n: 6, name: "Files and the others", what: "Add a file to your prompt, so Copilot works from it. Typing / in the box does the same.", at: [550, 244], side: "right", box: [256, 222, 310, 22] },
  { k: "line", n: 7, name: "May be incorrect", what: "It means it. Check what it gives you before you use it.", at: [433, 312], side: "bottom", box: [314, 292, 238, 20] },
];
export function CopilotFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="A drawing of the Microsoft 365 Copilot app on a work computer, before a chat starts. The real app's look changes from time to time; these parts stay." width={CW} height={CH} parts={COP_PARTS} focus={focus} label="The Copilot app at work" route="elbow">
      <CopilotPicture />
    </Figure>
  );
}

/* ── 2. A vague prompt and a good one ──────────────────────────────── */

const PW = 660;
const PH = 300;

function PromptPicture() {
  const hl = (s: string, bg: string) => <span style={{ background: bg, borderRadius: 3, padding: "0 2px" }}>{s}</span>;
  return (
    <>
      <div style={abs(0, 0, PW, PH, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 8 })} />
      {t(18, 14, 300, <b>A vague prompt</b>)}
      <div style={abs(18, 36, 300, 34, { background: C.bubble, borderRadius: 14, fontFamily: UI, fontSize: 11.5, padding: "8px 12px" })}>Write an email about a delivery change</div>
      <div style={abs(18, 82, 300, 200, { border: `1px solid ${C.line}`, borderRadius: 8, fontFamily: UI, fontSize: 10.5, color: C.text2, padding: "10px 12px", lineHeight: 1.55 })}>
        <div>Subject: Delivery Update</div>
        <div style={{ marginTop: 6 }}>Dear {hl("[Customer Name]", C.redSoft)},</div>
        <div style={{ marginTop: 6 }}>I wanted to provide you with an update regarding your recent delivery. {hl("[Insert details about the delivery here.]", C.redSoft)}</div>
        <div style={{ marginTop: 6 }}>Best regards,</div>
        <div>{hl("[Your Name]", C.redSoft)}</div>
      </div>
      {t(342, 14, 300, <b>A good prompt</b>)}
      <div style={abs(342, 36, 300, 112, { background: C.bubble, borderRadius: 14, fontFamily: UI, fontSize: 11.5, padding: "8px 12px", lineHeight: 1.6, whiteSpace: "normal" })}>
        Write a {hl("short", "#e3f0ff")}, {hl("friendly", "#e8f5e9")} email {hl("to Rita at Oak Street Deli", C.warn)}. Her delivery has moved from {DELIVERY.was} {hl(`to ${DELIVERY.now}`, "#f3e5f5")}, arriving {hl(`between ${DELIVERY.time}`, "#f3e5f5")}. Say sorry.
      </div>
      <div style={abs(342, 160, 300, 122, { border: `1px solid ${C.line}`, borderRadius: 8, fontFamily: UI, fontSize: 10.5, color: C.text2, padding: "10px 12px", lineHeight: 1.55 })}>
        <div>Hi Rita,</div>
        <div style={{ marginTop: 6 }}>Your delivery has moved to {DELIVERY.now}. It will arrive between {DELIVERY.wrongTime}.</div>
        <div style={{ marginTop: 6 }}>Sorry for any inconvenience.</div>
      </div>
    </>
  );
}
const PROMPT_PARTS: FigPart[] = [
  { k: "vague", n: 1, name: "No details in", what: "A prompt that says nothing specific gets an answer that says nothing specific.", at: [18, 52], side: "left", box: [18, 36, 300, 34] },
  { k: "gaps", n: 2, name: "Gaps to fill", what: "Square brackets are Copilot's gaps for you. Sent like this, they would go to the customer.", at: [18, 180], side: "left", box: [18, 82, 300, 200] },
  { k: "who", n: 3, name: "Who it is to", what: "The person and the company.", at: [642, 70], side: "right", box: [342, 54, 300, 18] },
  { k: "what", n: 4, name: "What has changed", what: "The real facts: the new day and the time.", at: [642, 108], side: "right", box: [342, 90, 300, 36] },
  { k: "tone", n: 5, name: "Tone and length", what: "Short, friendly, sorry: how it should sound and how long.", at: [342, 46], side: "top", box: [342, 36, 140, 20] },
  { k: "check", n: 6, name: "Still check it", what: `Even a good draft can change a detail: this one says ${DELIVERY.wrongTime}.`, at: [642, 220], side: "right", box: [342, 160, 300, 122] },
];
export function PromptFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="Two prompts to the work Copilot, and what each got back. The more you tell it, the better its first draft, and the draft is still yours to check." width={PW} height={PH} parts={PROMPT_PARTS} focus={focus} label="A vague prompt beside a good prompt" route="elbow">
      <PromptPicture />
    </Figure>
  );
}

/* ── 3. A formula taken apart ──────────────────────────────────────── */

const FW = 660;
const FH = 270;

function FormulaPicture() {
  const head = ["Supplier", "Invoice", "Amount", "Status"];
  const rows = [
    ["Harlow Packaging", "HP-2291", "576", "Paid"],
    ["Kent Flour Mills", "KF-1175", "1240", "Due"],
    ["Harlow Packaging", "HP-2318", "432", "Hold"],
    ["Brightwater Cups", "BW-5561", "666", "Hold"],
  ];
  const cw = [150, 90, 80, 80];
  const cx = (i: number) => 18 + cw.slice(0, i).reduce((a, b) => a + b, 0);
  return (
    <>
      <div style={abs(0, 0, FW, FH, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 8 })} />
      <div style={abs(18, 16, 624, 30, { border: `1px solid ${C.line}`, borderRadius: 4, fontFamily: MONO, fontSize: 13, padding: "5px 10px", whiteSpace: "nowrap" })}>
        =SUMIF(<span style={{ background: C.warn }}>A2:A9</span>,<span style={{ background: "#e8f5e9" }}>&quot;Harlow Packaging&quot;</span>,<span style={{ background: "#e3f0ff" }}>D2:D9</span>)
      </div>
      {head.map((h, i) => (
        <span key={h} style={abs(cx(i), 70, cw[i], 24, { background: "#f3f3f3", border: "1px solid #dcdcdc", fontFamily: UI, fontSize: 11, fontWeight: 600, padding: "4px 6px" })}>
          {h}
        </span>
      ))}
      {rows.map((r, ri) =>
        r.map((v, i) => (
          <span key={`${ri}-${i}`} style={abs(cx(i), 94 + ri * 24, cw[i], 24, { border: "1px solid #e6e6e6", fontFamily: UI, fontSize: 11, padding: "4px 6px", background: i === 0 && r[0] === "Harlow Packaging" ? C.warn : i === 2 && r[0] === "Harlow Packaging" ? "#e3f0ff" : "#fff", textAlign: i === 2 ? "right" : "left" })}>
            {v}
          </span>
        )),
      )}
      <span style={abs(470, 94, 160, 48, { border: `2px solid ${C.blue}`, borderRadius: 6, fontFamily: UI, fontSize: 11, padding: "6px 10px" })}>
        Harlow total
        <br />
        <b style={{ fontSize: 14 }}>1,296</b>
      </span>
      {t(18, 206, 620, "Plain words: on every row where column A says Harlow Packaging, take the amount in column D, and add them up.", { fontSize: 11.5, color: C.text2 })}
      {t(18, 230, 620, "Check you understand it: predict what changes before you change anything.", { fontSize: 11.5, color: C.text2 })}
    </>
  );
}
const FORM_PARTS: FigPart[] = [
  { k: "range", n: 1, name: "Where it looks", what: "A2:A9, the Supplier column.", at: [100, 16], side: "top", box: [84, 20, 56, 22] },
  { k: "what", n: 2, name: "What it looks for", what: "\"Harlow Packaging\": rows with exactly these words.", at: [210, 16], side: "top", box: [140, 20, 150, 22] },
  { k: "sum", n: 3, name: "What it adds", what: "D2:D9, the Amount column, on those rows only.", at: [320, 16], side: "top", box: [290, 20, 60, 22] },
  { k: "rows", n: 4, name: "The rows it picks", what: "Only Harlow's rows count. Change one of their amounts and the total changes.", at: [18, 154], side: "left", box: [18, 94, 400, 96] },
  { k: "total", n: 5, name: "The answer", what: "The cell shows the answer. The formula is in the formula bar: that is what you give Copilot.", at: [630, 118], side: "right", box: [470, 94, 160, 48] },
];
export function FormulaFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="A drawing of a SUMIF formula in Excel, taken apart the way Copilot explains it." width={FW} height={FH} parts={FORM_PARTS} focus={focus} label="A SUMIF formula taken apart" route="elbow">
      <FormulaPicture />
    </Figure>
  );
}

/* ── 4. A summary beside its source ────────────────────────────────── */

const SW = 660;
const SH = 300;

function SummaryPicture() {
  const bad = (s: string) => <span style={{ background: C.redSoft, color: C.red, borderRadius: 3, padding: "0 2px" }}>{s}</span>;
  return (
    <>
      <div style={abs(0, 0, SW, SH, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 8 })} />
      <div style={abs(0, 0, 326, SH, { borderRight: "1px solid #c9c9c9", background: "#fafafa", borderRadius: "8px 0 0 8px" })} />
      {t(14, 10, 300, <b>Returns policy.docx (Word)</b>)}
      <div style={abs(14, 34, 300, 250, { fontFamily: UI, fontSize: 10.5, color: C.text2, lineHeight: 1.5, whiteSpace: "normal" })}>
        <p style={{ margin: "0 0 6px" }}>Return within 14 days, unopened, in the original packaging.</p>
        <p style={{ margin: "0 0 6px" }}>Damaged goods: report within 48 hours with a photo; collected free and replaced.</p>
        <p style={{ margin: "0 0 6px" }}>Any other return: a collection charge of <b>£12.50</b> per order.</p>
        <p style={{ margin: "0 0 6px", background: C.warn }}>Chilled and frozen goods cannot be returned, unless they arrived damaged.</p>
        <p style={{ margin: "0 0 6px" }}>Refunds within 10 working days.</p>
      </div>
      {t(340, 10, 300, <b>Copilot&apos;s summary</b>)}
      <div style={abs(340, 34, 306, 250, { fontFamily: UI, fontSize: 10.5, color: C.text2, lineHeight: 1.5, whiteSpace: "normal" })}>
        <p style={{ margin: "0 0 6px" }}>- Unopened goods: return within 14 days.</p>
        <p style={{ margin: "0 0 6px" }}>- Damaged: report within 48 hours, with a photo.</p>
        <p style={{ margin: "0 0 6px" }}>- Other returns: {bad(`${SUMMARY_FAULTS.wrongAmount} collection charge`)}.</p>
        <p style={{ margin: "0 0 6px" }}>- Refunds within 10 working days.</p>
        <p style={{ margin: "0 0 6px" }}>- {bad(`Returns earn a ${SUMMARY_FAULTS.invented}`)}.</p>
      </div>
    </>
  );
}
const SUM_PARTS: FigPart[] = [
  { k: "source", n: 1, name: "The source", what: "The policy itself, snapped to one half of the screen. This is what you trust.", at: [14, 120], side: "left", box: [8, 30, 312, 140] },
  { k: "amount", n: 2, name: "A wrong amount", what: `Copilot says ${SUMMARY_FAULTS.wrongAmount}. The policy says ${SUMMARY_FAULTS.rightAmount}.`, at: [646, 88], side: "right", box: [340, 78, 306, 18] },
  { k: "invented", n: 3, name: "Made up", what: "No voucher anywhere in the policy. Copilot added it.", at: [646, 136], side: "right", box: [340, 126, 306, 18] },
  { k: "missing", n: 4, name: "Left out", what: "The chilled and frozen rule is in the policy, not the summary. Read both ways to find what is missing.", at: [14, 140], side: "left", box: [14, 130, 300, 34], via: [[14, 140]] },
];
export function SummaryFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="A drawing of a policy in Word, snapped beside Copilot's summary of it. Each line of one should be found in the other." width={SW} height={SH} parts={SUM_PARTS} focus={focus} label="A summary beside its source" route="elbow">
      <SummaryPicture />
    </Figure>
  );
}

/* ── 5. What never goes in ─────────────────────────────────────────── */

const NW = 660;
const NH = 250;

function NeverPicture() {
  const no = (s: string) => <span style={{ background: C.redSoft, color: C.red, textDecoration: "line-through", borderRadius: 3, padding: "0 2px" }}>{s}</span>;
  return (
    <>
      <div style={abs(0, 0, NW, NH, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 8 })} />
      {t(18, 14, 400, <b>A prompt, before you press Enter</b>)}
      <div style={abs(18, 40, 624, 96, { border: `1px solid ${C.line}`, borderRadius: 16, boxShadow: "0 2px 10px rgba(0,0,0,0.07)", fontFamily: UI, fontSize: 12, padding: "12px 16px", lineHeight: 1.7, whiteSpace: "normal" })}>
        How do I work out a week&apos;s holiday pay for {no(PAY_ROW.name)}, NI {no(PAY_ROW.ni)}, paid {PAY_ROW.rate} an hour for {PAY_ROW.hours} hours a week? Pay it to sort code {no(PAY_ROW.sort)}, account {no(PAY_ROW.account)}. My login is jordan.miles, password {no("Brick-Lemon-73")}.
      </div>
      <div style={abs(18, 150, 624, 40, { background: C.warn, border: `1px solid ${C.warnLine}`, borderRadius: 10, fontFamily: UI, fontSize: 11.5, padding: "10px 14px" })}>
        Keep: the rate and the hours. That is all the sum needs.
      </div>
      {t(18, 206, 620, `Copilot told Jordan Harlow's number was ${HARLOW_SAID}. What goes in can come out wrong too: check, then use.`, { fontSize: 11, color: C.text3 })}
    </>
  );
}
const NEVER_PARTS: FigPart[] = [
  { k: "name", n: 1, name: "Names", what: "Anything that says who someone is: name, NI number, address, date of birth.", at: [18, 70], side: "left", box: [20, 50, 300, 24] },
  { k: "bank", n: 2, name: "Bank details", what: "Sort codes and account numbers, anyone's.", at: [642, 96], side: "right", box: [300, 76, 340, 24] },
  { k: "password", n: 3, name: "Passwords and codes", what: "Yours or anyone's: never in an AI tool, an email or a chat.", at: [642, 120], side: "right", box: [300, 102, 340, 26] },
  { k: "keep", n: 4, name: "What it needs", what: "The job itself, without the people in it.", at: [18, 170], side: "left", box: [18, 150, 624, 40] },
];
export function NeverFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="A drawing of a prompt with the things that never go into an AI tool struck out. The same goes for ChatGPT and every other AI tool." width={NW} height={NH} parts={NEVER_PARTS} focus={focus} label="What never goes into a prompt" route="elbow">
      <NeverPicture />
    </Figure>
  );
}
