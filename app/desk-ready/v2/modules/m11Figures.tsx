"use client";

import type { CSSProperties, ReactNode } from "react";
import { Figure, type FigPart } from "../shell/Figure";
import type { SpotProps } from "./m8Figures";

/* Module 11 figures: drawn copies of what a scam looks like on a work
 * computer, light look, with numbered parts named OUTSIDE the picture and
 * arrows to them, a caption saying what it is, and a legend that lights a
 * part on tap (spec section 5): a scam email in Outlook with the pointer on
 * its button, a lookalike sign-in page in Edge, a fake supplier email beside
 * the real one, a sign-in with a number to match on the phone, and an email
 * about to go to the wrong person. Every address is a made-up .example one;
 * the sign-in page is generic, never a copy of a real company's page. */

const UI = "'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif";
const C = { text: "#1f1f1f", text2: "#4a4a4a", text3: "#6b6b6b", line: "#d9d9d9", soft: "#f3f3f3", blue: "#0f6cbd", red: "#b4232a", warn: "#fff4ce", warnLine: "#f0d58c", edge: "#f7f7f7" };
const abs = (x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties => ({ position: "absolute", left: x, top: y, width: w, height: h, boxSizing: "border-box", ...extra });
const row = (extra?: CSSProperties): CSSProperties => ({ display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap", ...extra });
const t = (x: number, y: number, w: number, s: ReactNode, extra?: CSSProperties) => <span style={abs(x, y, w, 16, { fontFamily: UI, fontSize: 11, color: C.text, whiteSpace: "nowrap", ...extra })}>{s}</span>;
const avatar = (x: number, y: number, letters: string, bg: string) => <span style={abs(x, y, 30, 30, { borderRadius: "50%", background: bg, color: "#fff", fontFamily: UI, fontSize: 11, fontWeight: 600, display: "grid", placeItems: "center" })}>{letters}</span>;

/* ── 1. A scam email, pointer on its button ────────────────────────── */

const EW = 660;
const EH = 330;

function ScamEmailPicture() {
  return (
    <>
      <div style={abs(0, 0, EW, EH, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 8, overflow: "hidden" })} />
      <div style={abs(0, 0, EW, 34, row({ background: C.soft, borderBottom: `1px solid ${C.line}`, padding: "0 12px", gap: 16, fontFamily: UI, fontSize: 11.5, color: C.text2, borderRadius: "8px 8px 0 0" }))}>
        <span>Delete</span>
        <span>Archive</span>
        <b style={{ color: C.text, border: `1px solid ${C.blue}`, borderRadius: 4, padding: "3px 8px" }}>Report</b>
        <span>Reply</span>
        <span>Forward</span>
      </div>
      {t(18, 46, 420, <b style={{ fontSize: 15 }}>Your password expires today</b>, { height: 22 })}
      {avatar(18, 78, "M", "#5c6bc0")}
      <div style={abs(56, 76, 420, 36, { fontFamily: UI, fontSize: 11.5 })}>
        <div style={row()}>
          <b>Microsoft 365</b>
          <span style={{ color: C.text3 }}>&lt;no-reply@m365-mailbox-alerts.example&gt;</span>
        </div>
        <div style={{ color: C.text3 }}>To: Jordan Miles</div>
      </div>
      <span style={abs(520, 80, 66, 18, { fontFamily: UI, fontSize: 10, color: "#8a5a00", background: C.warn, border: `1px solid ${C.warnLine}`, borderRadius: 3, textAlign: "center", paddingTop: 1 })}>External</span>
      <div style={abs(18, 124, 560, 64, { fontFamily: UI, fontSize: 11.5, color: C.text, lineHeight: 1.5 })}>
        <div>Your Microsoft 365 password for jordan.miles@northfieldsupplies.example expires today.</div>
        <div>
          If you do not confirm within <b>24 hours</b>, your mailbox will be <b>locked</b> and your emails deleted.
        </div>
      </div>
      <span style={abs(18, 198, 210, 32, { fontFamily: UI, fontSize: 12, fontWeight: 600, color: "#fff", background: C.blue, borderRadius: 4, textAlign: "center", paddingTop: 7 })}>Keep my current password</span>
      <svg style={abs(190, 214, 16, 22)} viewBox="0 0 16 22" aria-hidden="true">
        <path d="M1 1v17l4.5-4.2 3 6.5 2.6-1.2-3-6.4H14z" fill="#fff" stroke="#000" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
      <div style={abs(0, EH - 30, EW, 30, row({ background: C.edge, borderTop: `1px solid ${C.line}`, padding: "0 12px", fontFamily: UI, fontSize: 11, color: C.text2, borderRadius: "0 0 8px 8px" }))}>
        https://login.microsoft365-account-check.example/keep-password
      </div>
    </>
  );
}
const SCAM_PARTS: FigPart[] = [
  { k: "name", n: 1, name: "The name", what: "Anyone can type any name here. It proves nothing.", at: [60, 84], side: "left", box: [56, 76, 90, 18] },
  { k: "addr", n: 2, name: "The real address", what: "Where it really came from. Not microsoft.com, and not Northfield: a made-up lookalike.", at: [470, 84], side: "top", box: [150, 76, 330, 18] },
  { k: "ext", n: 3, name: "External", what: "Outlook's tag for email from outside your organisation. Something claiming to be from your own IT, marked External, is a warning.", at: [586, 89], side: "right", box: [520, 80, 66, 18] },
  { k: "rush", n: 4, name: "The hurry", what: "Today, 24 hours, locked, deleted. Pressure is there to stop you thinking.", at: [578, 156], side: "right", box: [18, 140, 420, 20] },
  { k: "button", n: 5, name: "The button", what: "Its words can say anything. Point at it, do not click.", at: [18, 214], side: "left", box: [18, 198, 210, 32] },
  { k: "where", n: 6, name: "Where it really goes", what: "Pointing shows the real address. This one is a lookalike, not Microsoft's.", at: [330, 315], side: "bottom", box: [0, EH - 30, EW, 30] },
  { k: "report", n: 7, name: "Report", what: "Report, then Report phishing: IT hear about it and it leaves your inbox. Never reply.", at: [118, 17], side: "top", box: [100, 8, 56, 20] },
];
export function ScamEmailFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="A copy of a scam email in Outlook, with the pointer resting on its button. Real scams vary; these parts give most of them away." width={EW} height={EH} parts={SCAM_PARTS} focus={focus} label="A scam email in Outlook" route="elbow">
      <ScamEmailPicture />
    </Figure>
  );
}

/* ── 2. A lookalike sign-in page ───────────────────────────────────── */

const LW = 660;
const LH = 320;

function LookalikePicture() {
  return (
    <>
      <div style={abs(0, 0, LW, LH, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 8, overflow: "hidden" })} />
      <div style={abs(0, 0, LW, 32, row({ background: "#e9e9e9", padding: "0 10px", borderRadius: "8px 8px 0 0" }))}>
        <span style={{ fontFamily: UI, fontSize: 11, background: "#fff", borderRadius: "6px 6px 0 0", padding: "7px 12px 6px", marginTop: 6 }}>Sign in to your account</span>
        <span style={{ fontFamily: UI, fontSize: 12, color: C.text3 }}>x</span>
      </div>
      <div style={abs(0, 32, LW, 36, row({ background: C.edge, borderBottom: `1px solid ${C.line}`, padding: "0 10px" }))}>
        <span style={{ fontFamily: UI, fontSize: 12, color: C.text3 }}>{"<   >"}</span>
        <span style={{ flex: 1, fontFamily: UI, fontSize: 11.5, background: "#fff", border: `1px solid ${C.line}`, borderRadius: 14, padding: "4px 12px", color: C.text }}>
          https://<b>login.microsoft365-account-check.example</b>/keep-password
        </span>
      </div>
      <div style={abs(200, 92, 260, 200, { background: "#fff", border: `1px solid ${C.line}`, boxShadow: "0 2px 6px rgba(0,0,0,0.1)", borderRadius: 4, padding: "18px 22px", fontFamily: UI })}>
        <div style={{ width: 22, height: 22, background: "#4f6bed", borderRadius: 3, marginBottom: 10 }} />
        <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>Sign in</div>
        <div style={{ fontSize: 10.5, color: C.text3, marginBottom: 10 }}>to keep your current password</div>
        <div style={{ borderBottom: "1px solid #888", fontSize: 11, color: C.text3, padding: "4px 0", marginBottom: 12 }}>Email or phone</div>
        <div style={{ borderBottom: "1px solid #888", fontSize: 11, color: C.text3, padding: "4px 0", marginBottom: 14 }}>Password</div>
        <div style={{ background: C.blue, color: "#fff", fontSize: 12, textAlign: "center", padding: "6px 0", width: 90, marginLeft: "auto" }}>Sign in</div>
      </div>
    </>
  );
}
const LOOK_PARTS: FigPart[] = [
  { k: "bar", n: 1, name: "The address bar", what: "Whose page it really is. Read the part before the first single slash: here it is not Microsoft's.", at: [330, 32], side: "top", box: [80, 38, 400, 24] },
  { k: "look", n: 2, name: "The look", what: "Colours, logo and layout are easy to copy. A page that looks right proves nothing.", at: [460, 120], side: "right", box: [200, 92, 260, 60] },
  { k: "boxes", n: 3, name: "The boxes", what: "Never type here. If you already have, change your password at once and tell IT.", at: [200, 210], side: "left", box: [222, 190, 216, 50] },
  { k: "close", n: 4, name: "Close the tab", what: "The safe way out: close it, then report the email it came from.", at: [180, 16], side: "top", box: [160, 8, 30, 20] },
];
export function LookalikeFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="A copy of a made-up lookalike sign-in page in Edge. Scam pages copy the look of a real one; they cannot use its address." width={LW} height={LH} parts={LOOK_PARTS} focus={focus} label="A lookalike sign-in page in Edge" route="elbow">
      <LookalikePicture />
    </Figure>
  );
}

/* ── 3. A fake supplier email beside the real one ──────────────────── */

const BW = 660;
const BH = 330;

function mailCard(x: number, title: string, addr: ReactNode, lines: ReactNode[], att?: string) {
  return (
    <div style={abs(x, 34, 310, 282, { background: "#fff", border: `1px solid ${C.line}`, borderRadius: 6, padding: "10px 12px", fontFamily: UI, fontSize: 11, lineHeight: 1.45 })}>
      <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 6, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</div>
      <div style={{ whiteSpace: "nowrap" }}>
        <b>Tom Hale</b>
      </div>
      <div style={{ color: C.text3, whiteSpace: "nowrap", marginBottom: 8 }}>{addr}</div>
      {att && <div style={{ display: "inline-block", border: `1px solid ${C.line}`, borderRadius: 4, padding: "3px 8px", marginBottom: 8, fontSize: 10.5 }}>{att}</div>}
      {lines.map((l, i) => (
        <div key={i} style={{ marginBottom: 4 }}>
          {l}
        </div>
      ))}
    </div>
  );
}
function BankComparePicture() {
  return (
    <>
      <div style={abs(0, 0, BW, BH, { background: C.soft, border: "1px solid #c9c9c9", borderRadius: 8 })} />
      {t(14, 10, 300, <b>Earlier: the real Tom</b>, { color: C.text2 })}
      {t(338, 10, 300, <b>Today: new bank details?</b>, { color: C.red })}
      {mailCard(12, "Invoice HP-2291", <>&lt;tom.hale@harlowpackaging.example&gt;</>, ["Hi Jordan, please find invoice HP-2291 attached for the pallet wrap.", "Kind regards, Tom", <span key="p" style={{ color: C.text3 }}>Harlow Packaging Ltd, 01632 960 552</span>])}
      {mailCard(
        338,
        "Change of bank details: please pay HP-2291 today",
        <>
          &lt;tom.hale@harlow<b style={{ color: C.red }}>-</b>packaging.example&gt;
        </>,
        [
          "Harlow has changed bank following an audit. Please update your records and pay to the new account today, as the old account closes tomorrow.",
          <span key="n">
            If you have any questions, call me directly on <b>01632 960 917</b>.
          </span>,
        ],
        "Harlow Packaging new bank details.pdf",
      )}
    </>
  );
}
const BANK_PARTS: FigPart[] = [
  { k: "name", n: 1, name: "The same name", what: "Both say Tom Hale. A name can be copied in seconds.", at: [338, 78], side: "top", box: [348, 72, 80, 16] },
  { k: "addr", n: 2, name: "One character off", what: "harlow-packaging, with a hyphen, is not harlowpackaging. Compare letter by letter with an email you know is real.", at: [648, 96], side: "right", box: [348, 88, 290, 16] },
  { k: "ask", n: 3, name: "New details, pay today", what: "A change of bank details with a deadline is the classic invoice scam.", at: [648, 170], side: "right", box: [348, 136, 290, 68] },
  { k: "number", n: 4, name: "Their phone number", what: "Never ring the number in the email. Ring the one you already had, on your own records.", at: [648, 222], side: "right", box: [348, 206, 290, 32] },
  { k: "real", n: 5, name: "The real one", what: "An email you know is genuine: the address, and the number on your Supplier list, to check against.", at: [12, 110], side: "left", box: [22, 88, 280, 16] },
];
export function BankCompareFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="Copies of two emails side by side: a supplier's real one, and a fake that copies its name to ask for a payment to new bank details." width={BW} height={BH} parts={BANK_PARTS} focus={focus} label="A fake supplier email beside the real one" route="elbow">
      <BankComparePicture />
    </Figure>
  );
}

/* ── 4. A sign-in with a number to match ───────────────────────────── */

const SW = 660;
const SH = 320;

function SignInPicture() {
  return (
    <>
      <div style={abs(0, 0, 420, SH, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 8, overflow: "hidden" })} />
      <div style={abs(0, 0, 420, 32, row({ background: C.edge, borderBottom: `1px solid ${C.line}`, padding: "0 10px", borderRadius: "8px 8px 0 0" }))}>
        <span style={{ flex: 1, fontFamily: UI, fontSize: 11, background: "#fff", border: `1px solid ${C.line}`, borderRadius: 14, padding: "3px 12px" }}>https://hr.northfieldsupplies.example/sign-in</span>
      </div>
      <div style={abs(70, 56, 280, 230, { fontFamily: UI, border: `1px solid ${C.line}`, borderRadius: 6, padding: 20, textAlign: "center" })}>
        <div style={{ fontWeight: 700, fontSize: 14 }}>Approve sign-in request</div>
        <div style={{ fontSize: 11, color: C.text3, margin: "8px 0 12px" }}>Open your Authenticator app, and enter the number shown to sign in.</div>
        <div style={{ fontSize: 40, fontWeight: 600, letterSpacing: 2 }}>47</div>
        <div style={{ fontSize: 10.5, color: C.text3, marginTop: 12 }}>No numbers in your app? Make sure it is up to date.</div>
      </div>
      <div style={abs(470, 0, 180, SH, { background: "#1f1f1f", borderRadius: 24, padding: 8 })} />
      <div style={abs(478, 16, 164, SH - 32, { background: "#fff", borderRadius: 16, fontFamily: UI, padding: "14px 12px" })}>
        <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 10 }}>Authenticator</div>
        <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 4 }}>Are you trying to sign in?</div>
        <div style={{ fontSize: 10, color: C.text3 }}>Northfield Supplies</div>
        <div style={{ fontSize: 10, color: C.text3, marginBottom: 10 }}>jordan.miles@...</div>
        <div style={{ fontSize: 10.5, marginBottom: 4 }}>Enter the number shown to sign in.</div>
        <div style={{ border: `2px solid ${C.blue}`, borderRadius: 4, height: 30, fontSize: 16, fontWeight: 600, textAlign: "center", paddingTop: 2, marginBottom: 14 }}>47</div>
        <div style={{ display: "grid", gap: 8 }}>
          <span style={{ border: `1px solid ${C.line}`, borderRadius: 4, textAlign: "center", fontSize: 11, padding: "6px 0" }}>No, it&apos;s not me</span>
          <span style={{ background: C.blue, color: "#fff", borderRadius: 4, textAlign: "center", fontSize: 11, padding: "6px 0" }}>Yes</span>
        </div>
      </div>
    </>
  );
}
const SIGN_PARTS: FigPart[] = [
  { k: "number", n: 1, name: "The number on your screen", what: "Only the sign-in in front of you shows it. It proves the request on your phone is yours.", at: [210, 300], side: "bottom", box: [170, 150, 80, 50] },
  { k: "ask", n: 2, name: "The request on your phone", what: "Which account and which organisation. Asking when you are not signing in means someone else has your password.", at: [560, 2], side: "top", box: [486, 44, 150, 60] },
  { k: "type", n: 3, name: "Type the number", what: "Type exactly the number your own screen shows. No number on your screen: it is not you.", at: [648, 160], side: "right", box: [486, 146, 148, 34] },
  { k: "no", n: 4, name: "No, it's not me", what: "For any request you did not start. Then tell IT what came, and when.", at: [470, 208], side: "left", box: [486, 194, 148, 26] },
  { k: "yes", n: 5, name: "Yes", what: "Only when you are signing in right now and the numbers match.", at: [648, 238], side: "right", box: [486, 226, 148, 26] },
];
export function SignInFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="A copy of a sign-in with a number to match: the page on your computer, and an Authenticator app on your phone. Apps differ a little; the idea is the same." width={SW} height={SH} parts={SIGN_PARTS} focus={focus} label="Signing in with a number to match" route="elbow">
      <SignInPicture />
    </Figure>
  );
}

/* ── 5. An email about to go to the wrong person ───────────────────── */

const CW = 660;
const CH = 300;

function WrongPersonPicture() {
  return (
    <>
      <div style={abs(0, 0, CW, CH, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 8, overflow: "hidden" })} />
      <div style={abs(0, 0, CW, 34, row({ background: C.soft, borderBottom: `1px solid ${C.line}`, padding: "0 12px", fontFamily: UI, fontSize: 11.5, gap: 12, borderRadius: "8px 8px 0 0" }))}>
        <span style={{ background: C.blue, color: "#fff", borderRadius: 4, padding: "4px 14px", fontWeight: 600 }}>Send</span>
        <span style={{ color: C.text2 }}>Discard</span>
        <span style={{ color: C.text2 }}>Attach file</span>
      </div>
      <div style={abs(12, 42, CW - 24, 26, row({ background: C.warn, border: `1px solid ${C.warnLine}`, borderRadius: 4, padding: "0 10px", fontFamily: UI, fontSize: 11 }))}>
        <b>Some recipients are outside your organisation.</b>
        <span style={{ color: C.text3 }}>sam.ellis@kentbakery.example</span>
      </div>
      <div style={abs(12, 76, CW - 24, 26, row({ borderBottom: `1px solid ${C.line}`, fontFamily: UI, fontSize: 11.5 }))}>
        <span style={{ width: 34, color: C.text3 }}>To</span>
        <span style={{ background: "#fde7e9", border: "1px solid #f1b8bd", borderRadius: 12, padding: "2px 10px" }}>Sam Ellis</span>
      </div>
      <div style={abs(12, 104, CW - 24, 26, row({ borderBottom: `1px solid ${C.line}`, fontFamily: UI, fontSize: 11.5 }))}>
        <span style={{ width: 34, color: C.text3 }}>Bcc</span>
        <span style={{ color: C.text3 }}>Customers go here: nobody sees anyone else</span>
      </div>
      {t(12, 140, 400, <b>December rota</b>)}
      <div style={abs(12, 166, 270, 34, row({ border: `1px solid ${C.line}`, borderRadius: 4, padding: "0 10px", fontFamily: UI, fontSize: 11 }))}>
        <span style={{ width: 16, height: 16, background: "#107c41", borderRadius: 2 }} />
        Warehouse rota December.xlsx
      </div>
      <div style={abs(12, 212, 600, 60, { fontFamily: UI, fontSize: 11.5, lineHeight: 1.5, color: C.text })}>
        <div>Hi Sam,</div>
        <div>Welcome to the warehouse. Here is the December rota.</div>
      </div>
      <div style={abs(290, 152, 330, 60, { background: "#fafafa", border: `1px dashed ${C.line}`, borderRadius: 6, padding: "6px 10px", fontFamily: UI, fontSize: 10.5, color: C.text2 })}>
        <div>
          Suggestions for <b>Sam</b>:
        </div>
        <div>Sam Ellis, Baker, Kent Bakery (used 2 days ago)</div>
        <div>Sam Evans, Warehouse Operative</div>
      </div>
    </>
  );
}
const WRONG_PARTS: FigPart[] = [
  { k: "tip", n: 1, name: "The warning line", what: "Outlook says when someone is outside Northfield. Unexpected? Stop and check the name.", at: [648, 55], side: "right", box: [12, 42, CW - 24, 26] },
  { k: "to", n: 2, name: "Who it is going to", what: "Read the whole name before Send. Sam Ellis is a customer's baker, not our Sam.", at: [12, 89], side: "left", box: [46, 78, 80, 22] },
  { k: "suggest", n: 3, name: "Suggestions", what: "The person you emailed most recently comes first, not the one you want. Read the job and company under each name.", at: [648, 182], side: "right", box: [290, 152, 330, 60] },
  { k: "bcc", n: 4, name: "Bcc", what: "Blind copy. Customers in Bcc cannot see each other's addresses.", at: [12, 117], side: "left", box: [12, 104, 300, 26] },
  { k: "file", n: 5, name: "The attachment", what: "Two files, nearly the same name: one has everyone's pay. Open it and check before you send.", at: [12, 183], side: "left", box: [12, 166, 270, 34] },
  { k: "send", n: 6, name: "Send", what: "Once it has gone, it has gone. If it goes wrong, tell your manager at once: what, to whom, when.", at: [36, 2], side: "top", box: [12, 6, 60, 24] },
];
export function WrongPersonFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="A copy of a new email in Outlook, about to go to the wrong Sam with the wrong file. Each numbered part is a check to make before Send." width={CW} height={CH} parts={WRONG_PARTS} focus={focus} label="An email about to go to the wrong person" route="elbow">
      <WrongPersonPicture />
    </Figure>
  );
}

/* ── spot picture for the quick checks ─────────────────────────────── */

/** Parts of an email header to pick from: which one tells you who really sent it? */
export function SenderSpot({ pick, marks }: SpotProps) {
  const b = (id: string, label: string, value: string) => (
    <button key={id} type="button" className="dr2-spotbtn" data-mark={marks[id]} onClick={() => pick(id)} style={{ display: "grid", gridTemplateColumns: "110px 1fr", alignItems: "center", textAlign: "left", width: "100%", padding: "8px 12px", fontFamily: UI, fontSize: 13, color: C.text, background: "#fff", border: "1px solid #d1d1d1", borderRadius: 6 }}>
      <span style={{ color: C.text3 }}>{label}</span>
      <b style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{value}</b>
    </button>
  );
  return (
    <div style={{ display: "grid", gap: 8, width: "min(100%, 460px)", padding: 14, borderRadius: 8, border: "1px solid #e0e0e0", background: "#fff" }}>
      {b("name", "Name", "Daniel Okafor")}
      {b("addr", "Address", "danielokafor.nfs@freemail.example")}
      {b("subject", "Subject", "Quick favour")}
      {b("sig", "Signed", "Daniel, Sent from my phone")}
    </div>
  );
}
