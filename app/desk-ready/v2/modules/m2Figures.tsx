"use client";

import type { CSSProperties, ReactNode } from "react";
import { Figure, type FigPart } from "../shell/Figure";
import { OI } from "../win11/outlook/olIcons";
import { avatarColour, initials, type Person } from "../win11/outlook/mail";

/* Module 2 figures: drawn copies of the new Outlook for Windows (the
 * Outlook in the practice computer), light look, numbered parts named
 * OUTSIDE the picture with arrows in clear lanes, a caption naming the real
 * product, and a legend that lights a part on tap (spec section 5). The
 * icons are the practice Outlook's own. No Microsoft artwork. */

const WIN = "'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif";
const C = { accent: "#0f6cbd", text: "#242424", text2: "#424242", text3: "#616161", stroke: "#e0e0e0", frame: "#eef2f8", tint: "#ebf3fc", select: "#cfe4fa" };
const abs = (x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties => ({ position: "absolute", left: x, top: y, width: w, height: h, boxSizing: "border-box", fontFamily: WIN, ...extra });

const CAP = "This is a copy of the new Outlook for Windows, the email program on most work computers.";

const P = {
  tom: { name: "Tom Hale", address: "tom.hale@harlowpackaging.example" },
  jordan: { name: "Jordan Miles", address: "jordan.miles@northfieldsupplies.example" },
  sarah: { name: "Sarah Patel", address: "sarah.patel@northfieldsupplies.example" },
  imran: { name: "Imran Ahmed", address: "imran.ahmed@kentbakery.example" },
  priya: { name: "Priya Shah", address: "priya.shah@northfieldsupplies.example" },
  emma: { name: "Emma Clarke", address: "emma.clarke@northfieldsupplies.example" },
  unknown: { name: "K Lewis", address: "k.lewis@example.com" },
};

function Av({ p, size = 32 }: { p: Person; size?: number }) {
  return (
    <span style={{ width: size, height: size, flex: "none", borderRadius: "50%", background: avatarColour(p), color: "#fff", display: "grid", placeItems: "center", fontSize: Math.round(size * 0.4), fontWeight: 600, fontFamily: WIN }} aria-hidden>
      {initials(p)}
    </span>
  );
}

function Btn({ children, x, y, w, h = 30, primary }: { children: ReactNode; x: number; y: number; w: number; h?: number; primary?: boolean }) {
  return (
    <span style={abs(x, y, w, h, { display: "flex", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 4, border: primary ? "none" : "1px solid #d1d1d1", background: primary ? C.accent : "#fff", color: primary ? "#fff" : C.text, fontSize: 13, fontWeight: 600, whiteSpace: "nowrap" })}>
      {children}
    </span>
  );
}

function Chip({ p, x, y }: { p: Person; x: number; y: number }) {
  return (
    <span style={abs(x, y, 9 + 20 + 6 + p.name.length * 7 + 22, 22, { display: "flex", alignItems: "center", gap: 6, padding: "0 6px 0 3px", borderRadius: 11, background: "#f0f0f0", fontSize: 12.5, color: C.text, whiteSpace: "nowrap" })}>
      <Av p={p} size={18} />
      {p.name}
      <span style={{ color: C.text3 }}>{OI.close(10)}</span>
    </span>
  );
}

/** The top of a message being written: Send, To and the subject. */
function ComposeTop({ to, subject, w = 600 }: { to: Person; subject: string; w?: number }) {
  return (
    <>
      <Btn x={16} y={14} w={92} h={32} primary>
        {OI.send(16)} Send
      </Btn>
      <span style={abs(114, 14, 20, 32, { display: "grid", placeItems: "center", color: C.text2 })}>{OI.trash(18)}</span>
      <span style={abs(16, 56, 44, 28, { display: "grid", placeItems: "center", border: "1px solid #d1d1d1", borderRadius: 4, fontSize: 13, color: C.text })}>To</span>
      <span style={abs(66, 56, w - 82, 28, { borderBottom: `1px solid ${C.stroke}` })} />
      <Chip p={to} x={70} y={59} />
      <span style={abs(16, 92, w - 32, 28, { borderBottom: `1px solid ${C.stroke}`, fontSize: 13.5, color: C.text, display: "flex", alignItems: "center", paddingLeft: 4, fontWeight: 600 })}>{subject}</span>
    </>
  );
}

const line = (y: number, text: ReactNode, extra?: CSSProperties) => <div style={abs(20, y, 560, 19, { fontSize: 13.5, color: C.text, lineHeight: "19px", whiteSpace: "nowrap", ...extra })}>{text}</div>;

/* ── 1. a whole work email, being written ──────────────────────────── */

const WRITE_PARTS: FigPart[] = [
  { k: "send", n: 1, name: "Send", what: "Sends it. Read it through once before you press it.", at: [14, 30], side: "left", box: [16, 14, 92, 32] },
  { k: "to", n: 2, name: "To", what: "Who it is for. Choose them from the suggestions as you type.", at: [14, 70], side: "left", box: [16, 56, 210, 28] },
  { k: "subject", n: 3, name: "Subject", what: "What it is about, and the detail that matters: here, the order number. About 3 to 8 words.", at: [14, 106], side: "left", box: [16, 92, 568, 28] },
  { k: "greeting", n: 4, name: "Greeting", what: "Hi and their name, on its own line, with a comma after it.", at: [18, 147], side: "left", box: [18, 137, 64, 20] },
  { k: "point", n: 5, name: "The point", what: "Straight after the greeting: what has happened, with the facts the reader needs.", at: [528, 177], side: "right", box: [18, 167, 520, 20] },
  { k: "ask", n: 6, name: "The ask", what: "One clear question: what you need them to do.", at: [322, 197], side: "right", box: [18, 187, 300, 20] },
  { k: "signoff", n: 7, name: "Sign-off", what: "A polite word or two, a comma, then your first name on the next line.", at: [18, 237], side: "left", box: [18, 227, 70, 40] },
  { k: "signature", n: 8, name: "Signature", what: "Your full name, job, company and phone. Outlook adds it for you: you never type it.", at: [300, 315], side: "right", box: [18, 284, 280, 60] },
];

export function WritePicture() {
  return (
    <>
      <div style={abs(0, 0, 600, 360, { background: "#fff", border: `1px solid ${C.stroke}`, borderRadius: 8 })} />
      <ComposeTop to={P.tom} subject="Order 4452: 3 boxes crushed" />
      {line(138, "Hi Tom,")}
      {line(168, "Order 4452 came in this morning with 3 boxes crushed. The rest is fine.")}
      {line(188, "Could you let me know what you can do?")}
      {line(228, "Thanks,")}
      {line(247, "Jordan")}
      <div style={abs(20, 286, 400, 60, { fontSize: 12.5, color: C.text2, lineHeight: "19px" })}>
        <div>Jordan Miles</div>
        <div>Office Administrator | Northfield Supplies</div>
        <div>01632 960 409</div>
      </div>
    </>
  );
}

export function WriteFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption={`${CAP} This is a new email to Tom at Harlow Packaging, being written.`} width={600} height={360} parts={WRITE_PARTS} focus={focus} label="A whole work email being written in Outlook, with its parts numbered">
      <WritePicture />
    </Figure>
  );
}

/* ── 2. what the reader sees: the list of subjects ─────────────────── */

const LIST_PARTS: FigPart[] = [
  { k: "good", n: 1, name: "Says what is inside", what: "The thing, then what about it, with the number they will look up. Tom knows what it is before he opens it.", at: [410, 38], side: "right", box: [10, 12, 400, 54] },
  { k: "vague", n: 2, name: "Says nothing", what: "Question about what? It gets left until last, and is hard to find again later.", at: [410, 94], side: "right", box: [10, 68, 400, 54] },
  { k: "shout", n: 3, name: "Shouts", what: "Capital letters and exclamation marks read as shouting, and still do not say what it is about.", at: [410, 150], side: "right", box: [10, 124, 400, 54] },
  { k: "cut", n: 4, name: "Cut off", what: "Too long: the list, and every phone, cuts it off before the important part.", at: [410, 206], side: "right", box: [10, 180, 400, 54] },
];

export function ListPicture() {
  const rows: { p: Person; s: string; prev: string; t: string; unread?: boolean }[] = [
    { p: P.jordan, s: "Order 4452: 3 boxes crushed", prev: "Hi Tom, Order 4452 came in this morning with 3...", t: "10:42", unread: true },
    { p: P.unknown, s: "Question", prev: "Hi, I was wondering if you could help me with...", t: "10:15", unread: true },
    { p: P.unknown, s: "URGENT!!! PLEASE READ", prev: "Hello, Please can you look at this as soon as...", t: "09:58", unread: true },
    { p: P.unknown, s: "Hello, I am writing to ask about something that happ...", prev: "So yesterday afternoon I was in the warehouse...", t: "09:31" },
  ];
  return (
    <>
      <div style={abs(0, 0, 420, 244, { background: "#fff", border: `1px solid ${C.stroke}`, borderRadius: 8 })} />
      {rows.map((r, i) => (
        <div key={r.s} style={abs(10, 12 + i * 56, 400, 54, { display: "flex", gap: 8, padding: "6px 8px 6px 10px", borderLeft: `3px solid ${r.unread ? C.accent : "transparent"}`, borderBottom: "1px solid #f0f0f0" })}>
          <Av p={r.p} size={26} />
          <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", lineHeight: "15px" }}>
            <span style={{ fontSize: 12.5, color: C.text, fontWeight: r.unread ? 700 : 400 }}>{r.p.name}</span>
            <span style={{ display: "flex", gap: 4, fontSize: 12, color: r.unread ? C.accent : C.text, fontWeight: r.unread ? 600 : 400 }}>
              <span style={{ flex: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.s}</span>
              <span style={{ fontSize: 11, color: r.unread ? C.accent : C.text3 }}>{r.t}</span>
            </span>
            <span style={{ fontSize: 11.5, color: C.text3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.prev}</span>
          </span>
        </div>
      ))}
    </>
  );
}

export function ListFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption={`${CAP} This is the list of emails as Tom sees it, before he opens any of them.`} width={420} height={244} parts={LIST_PARTS} focus={focus} label="A list of emails in Outlook, with good and poor subjects numbered">
      <ListPicture />
    </Figure>
  );
}

/* ── 3. a reply keeps the subject ──────────────────────────────────── */

const REPLY_PARTS: FigPart[] = [
  { k: "re", n: 1, name: "RE: and the same subject", what: "Reply fills the subject in for you, with RE: in front. Leave it alone, so the conversation stays together.", at: [14, 106], side: "left", box: [16, 92, 220, 28] },
  { k: "answer", n: 2, name: "Your answer", what: "Goes at the top, above their email.", at: [330, 157], side: "right", box: [18, 137, 310, 40] },
  { k: "quote", n: 3, name: "Their email, underneath", what: "What they asked, below a line. They can see your answer and their question together.", at: [442, 262], side: "right", box: [18, 210, 420, 100] },
];

export function ReplyPicture() {
  return (
    <>
      <div style={abs(0, 0, 600, 320, { background: "#fff", border: `1px solid ${C.stroke}`, borderRadius: 8 })} />
      <ComposeTop to={P.sarah} subject="RE: Bay C recount" />
      {line(138, "Hi Sarah,")}
      {line(157, "Yes, the recount is on the stock sheet now.")}
      <div style={abs(18, 196, 420, 1, { background: "#c8c8c8" })} />
      <div style={abs(20, 210, 420, 100, { fontSize: 12.5, color: C.text2, lineHeight: "18px" })}>
        <div>
          <b style={{ fontWeight: 600 }}>From:</b> Sarah Patel
        </div>
        <div>
          <b style={{ fontWeight: 600 }}>Subject:</b> Bay C recount
        </div>
        <div style={{ marginTop: 6 }}>Hi Jordan,</div>
        <div>Has the bay C recount gone on the stock sheet yet?</div>
      </div>
    </>
  );
}

export function ReplyFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption={`${CAP} This is a reply being written, with Sarah's email underneath.`} width={600} height={320} parts={REPLY_PARTS} focus={focus} label="A reply being written in Outlook, with its subject and the original email numbered">
      <ReplyPicture />
    </Figure>
  );
}

/* ── 4. Settings > Accounts > Signatures ───────────────────────────── */

const SIG_PARTS: FigPart[] = [
  { k: "cog", n: 1, name: "Settings", what: "The cog at the top right of Outlook opens Settings.", at: [586, 17], side: "right", box: [560, 6, 26, 24] },
  { k: "accounts", n: 2, name: "Accounts", what: "On the left of Settings. Signatures are kept here.", at: [14, 104], side: "left", box: [14, 92, 130, 26] },
  { k: "signatures", n: 3, name: "Signatures", what: "The page with your signatures on it. The pencil beside one edits it; Add signature makes a new one.", at: [14, 132], side: "left", box: [152, 120, 118, 26] },
  { k: "box", n: 4, name: "The signature", what: "Type it as it should look: name, job, company, phone. Nothing else.", at: [578, 186], side: "right", box: [286, 150, 290, 72] },
  { k: "ticks", n: 5, name: "Where it goes", what: "Tick both boxes, so it goes on new messages and on replies and forwards.", at: [578, 250], side: "right", box: [286, 232, 290, 36] },
  { k: "save", n: 6, name: "Save", what: "Nothing changes until you press Save.", at: [318, 308], side: "bottom", box: [286, 278, 64, 28] },
];

export function SigPicture() {
  const tick = (y: number, label: string) => (
    <span style={abs(288, y, 290, 16, { display: "flex", alignItems: "center", gap: 7, fontSize: 12, color: C.text })}>
      <span style={{ width: 14, height: 14, borderRadius: 3, background: C.accent, display: "grid", placeItems: "center", color: "#fff" }}>{OI.check(10)}</span>
      {label}
    </span>
  );
  return (
    <>
      <div style={abs(0, 0, 600, 320, { background: C.frame, border: "1px solid #d4d7dd", borderRadius: 8 })} />
      <span style={abs(12, 8, 80, 20, { display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: C.text })}>Outlook</span>
      <span style={abs(560, 6, 26, 24, { display: "grid", placeItems: "center", color: C.text2 })}>{OI.gear(18)}</span>
      <div style={abs(6, 38, 588, 276, { background: "#fff", borderRadius: 8, boxShadow: "0 8px 24px rgba(0,0,0,.18)" })} />
      <div style={abs(6, 38, 140, 276, { background: C.frame, borderRadius: "8px 0 0 8px" })} />
      <div style={abs(16, 48, 120, 24, { fontSize: 15, fontWeight: 600, color: C.text })}>Settings</div>
      {["Accounts", "General", "Mail", "Calendar"].map((l, i) => (
        <span key={l} style={abs(14, 92 + i * 28, 130, 26, { display: "flex", alignItems: "center", gap: 8, padding: "0 8px", borderRadius: 4, fontSize: 12.5, color: C.text, background: i === 0 ? "#fff" : "transparent", fontWeight: i === 0 ? 600 : 400 })}>
          <span style={{ color: i === 0 ? C.accent : C.text2, display: "grid" }}>{[OI.person, OI.gear, OI.envelope, OI.myDay][i](15)}</span>
          {l}
        </span>
      ))}
      <div style={abs(152, 66, 118, 20, { fontSize: 13, fontWeight: 600, color: C.text })}>Accounts</div>
      {["Email accounts", "Signatures", "Categories"].map((l, i) => (
        <span key={l} style={abs(152, 92 + i * 28, 118, 26, { display: "flex", alignItems: "center", padding: "0 8px", borderRadius: 4, fontSize: 12.5, color: C.text, background: i === 1 ? C.tint : "transparent", fontWeight: i === 1 ? 600 : 400 })}>
          {l}
        </span>
      ))}
      <div style={abs(276, 48, 1, 260, { background: C.stroke })} />
      <div style={abs(286, 50, 200, 22, { fontSize: 16, fontWeight: 600, color: C.text })}>Signatures</div>
      <div style={abs(286, 80, 290, 16, { fontSize: 11.5, fontWeight: 600, color: C.text })}>Signature name</div>
      <div style={abs(286, 98, 290, 26, { border: "1px solid #d1d1d1", borderBottom: "1px solid #616161", borderRadius: 4, fontSize: 12.5, padding: "4px 8px", color: C.text })}>Jordan Miles</div>
      <div style={abs(286, 132, 290, 16, { fontSize: 11.5, fontWeight: 600, color: C.text })}>Signature</div>
      <div style={abs(286, 150, 290, 72, { border: "1px solid #d1d1d1", borderBottom: `2px solid ${C.accent}`, borderRadius: 4, fontSize: 12.5, padding: "5px 8px", color: C.text, lineHeight: "18px" })}>
        <div>Jordan Miles</div>
        <div>Office Administrator | Northfield Supplies</div>
        <div>01632 960 431</div>
      </div>
      {tick(232, "Use this signature for new messages")}
      {tick(252, "Use this signature for replies and forwards")}
      <Btn x={286} y={278} w={64} h={28} primary>
        Save
      </Btn>
      <Btn x={356} y={278} w={70} h={28}>
        Cancel
      </Btn>
    </>
  );
}

export function SigFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption={`${CAP} This is Settings, open at Accounts, then Signatures, with Jordan's signature being changed.`} width={600} height={320} parts={SIG_PARTS} focus={focus} label="Outlook Settings, open at the Signatures page, with its parts numbered">
      <SigPicture />
    </Figure>
  );
}

/* ── 5. a chaser: a reply to your own email ────────────────────────── */

const CHASE_PARTS: FigPart[] = [
  { k: "to", n: 1, name: "Back to them", what: "Reply to your own email, in Sent Items, and it goes back to the person you wrote to.", at: [14, 70], side: "left", box: [16, 56, 220, 28] },
  { k: "subject", n: 2, name: "The same subject", what: "RE: and your first subject, so it joins the same conversation.", at: [14, 106], side: "left", box: [16, 92, 200, 28] },
  { k: "nudge", n: 3, name: "A calm reminder", what: "Short and friendly, with no blame: assume they are busy, not rude.", at: [424, 168], side: "right", box: [18, 158, 404, 20] },
  { k: "when", n: 4, name: "By when", what: "Say clearly what you need, and by when.", at: [400, 188], side: "right", box: [18, 178, 380, 20] },
  { k: "first", n: 5, name: "Your first email", what: "Underneath, so they have everything without hunting for it.", at: [462, 286], side: "right", box: [18, 250, 440, 70] },
];

export function ChasePicture() {
  return (
    <>
      <div style={abs(0, 0, 600, 330, { background: "#fff", border: `1px solid ${C.stroke}`, borderRadius: 8 })} />
      <ComposeTop to={P.imran} subject="RE: Invoice 4420" />
      {line(138, "Hello Imran,")}
      {line(158, "Just following up on my email below about invoice 4420.")}
      {line(178, "Could you let me know by Friday when it will be paid?")}
      {line(208, "Kind regards,", { fontSize: 12.5 })}
      {line(225, "Jordan", { fontSize: 12.5 })}
      <div style={abs(18, 246, 440, 1, { background: "#c8c8c8" })} />
      <div style={abs(20, 252, 440, 70, { fontSize: 12, color: C.text2, lineHeight: "17px" })}>
        <div>
          <b style={{ fontWeight: 600 }}>From:</b> Jordan Miles <b style={{ fontWeight: 600, marginLeft: 8 }}>Sent:</b> Monday 23 November
        </div>
        <div>
          <b style={{ fontWeight: 600 }}>Subject:</b> Invoice 4420
        </div>
        <div style={{ marginTop: 4 }}>Invoice 4420, for £312.50, was due on 16 November. Could you let me know...</div>
      </div>
    </>
  );
}

export function ChaseFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption={`${CAP} This is a polite chaser: a reply to your own email from Sent Items, with the first one underneath.`} width={600} height={330} parts={CHASE_PARTS} focus={focus} label="A chaser being written in Outlook, with its parts numbered">
      <ChasePicture />
    </Figure>
  );
}

/* ── quick-check pictures ──────────────────────────────────────────── */

type SpotProps = { pick: (id: string) => void; marks: Record<string, "right" | "wrong"> };

/** The lines of a finished email, each a spot to pick. */
export function EndSpot({ pick, marks }: SpotProps) {
  const b = (id: string, label: ReactNode) => (
    <button type="button" className="dr2-spotbtn" data-mark={marks[id]} onClick={() => pick(id)} style={{ display: "block", width: "100%", textAlign: "left", padding: "6px 10px", fontFamily: WIN, fontSize: 15, color: C.text, background: "transparent", lineHeight: 1.45 }}>
      {label}
    </button>
  );
  return (
    <div style={{ width: "min(100%, 480px)", padding: 12, borderRadius: 8, border: `1px solid ${C.stroke}`, background: "#fff", fontFamily: WIN }}>
      {b("greeting", "Hi Sarah,")}
      {b("message", "Yes, I can cover the goods-in desk at 2pm.")}
      {b("signoff", (
        <>
          Thanks,
          <br />
          Jordan
        </>
      ))}
      {b("signature", (
        <span style={{ color: C.text2, fontSize: 14 }}>
          Jordan Miles
          <br />
          Office Administrator | Northfield Supplies
          <br />
          01632 960 431
        </span>
      ))}
    </div>
  );
}

/** Three subjects in a list, to pick the best. */
export function SubjectSpot({ pick, marks }: SpotProps) {
  const b = (id: string, subject: string) => (
    <button type="button" className="dr2-spotbtn" data-mark={marks[id]} onClick={() => pick(id)} style={{ display: "flex", flexDirection: "column", width: "100%", textAlign: "left", padding: "8px 12px", fontFamily: WIN, color: C.text, background: "transparent", borderLeft: `3px solid ${C.accent}` }}>
      <span style={{ fontSize: 13, fontWeight: 700 }}>Jordan Miles</span>
      <span style={{ fontSize: 15, color: C.accent, fontWeight: 600 }}>{subject}</span>
    </button>
  );
  return (
    <div style={{ width: "min(100%, 440px)", display: "flex", flexDirection: "column", gap: 4, padding: 10, borderRadius: 8, border: `1px solid ${C.stroke}`, background: "#fff" }}>
      {b("hi", "Hi Priya")}
      {b("payslip", "Payslip for November has not arrived")}
      {b("shout", "PAYSLIP PROBLEM, PLEASE READ!!!")}
    </div>
  );
}
