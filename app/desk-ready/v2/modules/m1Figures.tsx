"use client";

import type { CSSProperties, ReactNode } from "react";
import { Figure, type FigPart } from "../shell/Figure";
import { OI } from "../win11/outlook/olIcons";
import { avatarColour, initials, type Person } from "../win11/outlook/mail";

/* Module 1 figures: drawn copies of the new Outlook for Windows (the
 * Outlook in the practice computer), in its light look, with numbered parts
 * named OUTSIDE the picture and arrows to them, a caption naming the real
 * product, and a legend that lights a part on tap (spec section 5). The
 * icons and avatar colours are the practice Outlook's own, so what the
 * learner reads here is what they click in the Do it. No Microsoft artwork. */

const WIN = "'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif";
const C = { accent: "#0f6cbd", text: "#242424", text2: "#424242", text3: "#616161", stroke: "#e0e0e0", frame: "#eef2f8", tint: "#ebf3fc", select: "#cfe4fa", flag: "#fdf6e3" };
const abs = (x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties => ({ position: "absolute", left: x, top: y, width: w, height: h, boxSizing: "border-box", fontFamily: WIN, ...extra });

const CAP_OUTLOOK = "This is a copy of the new Outlook for Windows, the email program on most work computers. At your work it may show different emails and folders.";

const P = {
  tom: { name: "Tom Hale", address: "tom.hale@harlowpackaging.example" },
  jordan: { name: "Jordan Miles", address: "jordan.miles@northfieldsupplies.example" },
  priya: { name: "Priya Shah", address: "priya.shah@northfieldsupplies.example" },
  priyaS: { name: "Priya Sharma", address: "priya.sharma@harlowpackaging.example" },
  sarah: { name: "Sarah Patel", address: "sarah.patel@northfieldsupplies.example" },
  daniel: { name: "Daniel Okafor", address: "daniel.okafor@northfieldsupplies.example" },
  imran: { name: "Imran Ahmed", address: "imran.ahmed@kentbakery.example" },
  lucy: { name: "Lucy Ward", address: "lucy.ward@kentbakery.example" },
  sam: { name: "Sam Ellis", address: "sam.ellis@kentbakery.example" },
  emma: { name: "Emma Clarke", address: "emma.clarke@northfieldsupplies.example" },
  docshare: { name: "DocShare Secure", address: "no-reply@docshare-secure-mail.example" },
  kent: { name: "Kent Flour Mills", address: "orders@kentflourmills.example" },
};

function Av({ p, size = 32 }: { p: Person; size?: number }) {
  return (
    <span style={{ width: size, height: size, flex: "none", borderRadius: "50%", background: avatarColour(p), color: "#fff", display: "grid", placeItems: "center", fontSize: Math.round(size * 0.4), fontWeight: 600, fontFamily: WIN }} aria-hidden>
      {initials(p)}
    </span>
  );
}

/** A generic envelope glyph in Outlook's blue (never the real logo). */
function MailGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden style={{ display: "block" }}>
      <rect x="2" y="4" width="16" height="12" rx="2" fill="#0f6cbd" />
      <path d="M3 5.5 L10 11 L17 5.5" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

function PdfIcon({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size * 1.15} viewBox="0 0 20 23" aria-hidden style={{ display: "block", flex: "none" }}>
      <path d="M3 1 H12.5 L17 5.5 V22 H3 Z" fill="#fff" stroke="#c4314b" strokeWidth="1.1" />
      <path d="M12.5 1 V5.5 H17" fill="none" stroke="#c4314b" strokeWidth="1.1" />
      <rect x="1" y="11" width="13" height="7" rx="1.3" fill="#c4314b" />
      <text x="7.5" y="16.5" textAnchor="middle" fontSize="5" fontWeight="700" fill="#fff" fontFamily="Segoe UI, sans-serif">
        PDF
      </text>
    </svg>
  );
}

function Btn({ children, x, y, w, h = 30, primary }: { children: ReactNode; x: number; y: number; w: number; h?: number; primary?: boolean }) {
  return (
    <span style={abs(x, y, w, h, { display: "flex", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 4, border: primary ? "none" : "1px solid #d1d1d1", background: primary ? C.accent : "#fff", color: primary ? "#fff" : C.text, fontSize: 13, fontWeight: 600, whiteSpace: "nowrap" })}>
      {children}
    </span>
  );
}

function Captions({ x, y }: { x: number; y: number }) {
  return (
    <span style={abs(x, y, 108, 30, { display: "flex", color: C.text })}>
      {["min", "max", "close"].map((k) => (
        <span key={k} style={{ width: 36, display: "grid", placeItems: "center" }}>
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
            {k === "min" ? <path d="M0 5.5 H10" stroke="currentColor" /> : k === "max" ? <rect x=".5" y=".5" width="9" height="9" rx="1.5" fill="none" stroke="currentColor" /> : <path d="M.5 .5 L9.5 9.5 M9.5 .5 L.5 9.5" stroke="currentColor" />}
          </svg>
        </span>
      ))}
    </span>
  );
}

/* ── 1. an email, open ─────────────────────────────────────────────── */

const EMAIL_PARTS: FigPart[] = [
  { k: "subject", n: 1, name: "Subject", what: "The headline. It is what you see in the list of emails before you open anything.", at: [14, 30], side: "left", box: [16, 14, 190, 32] },
  { k: "from", n: 2, name: "From", what: "Who sent it. Select the name to see their card: their job and email address.", at: [72, 80], side: "left", box: [74, 70, 400, 20] },
  { k: "to", n: 3, name: "To", what: "Who it is for: the people expected to act. Here, you.", at: [72, 102], side: "left", box: [74, 93, 200, 18] },
  { k: "cc", n: 4, name: "Cc", what: "Anyone copied in to keep them informed. They usually do not need to act.", at: [72, 120], side: "left", box: [74, 111, 200, 18] },
  { k: "sent", n: 5, name: "Date and time", what: "When it was sent. A deadline such as \"tomorrow\" counts from here, not from when you read it.", at: [584, 104], side: "right", box: [470, 94, 112, 20] },
  { k: "attachment", n: 6, name: "Attachment", what: "A file that came with the email. Click its name to open it. In the list of emails, a paperclip means there is one.", at: [24, 163], side: "left", box: [26, 140, 214, 46] },
  { k: "greeting", n: 7, name: "Greeting", what: "Who it is for, by name.", at: [22, 209], side: "left", box: [26, 200, 90, 20] },
  { k: "message", n: 8, name: "Message", what: "The reason for the email. Read it for three things: who wants something, what they want, and by when.", at: [560, 236], side: "right", box: [26, 226, 530, 40] },
  { k: "signoff", n: 9, name: "Sign-off", what: "How the email ends, with the sender's name.", at: [22, 280], side: "left", box: [26, 271, 110, 36] },
  { k: "signature", n: 10, name: "Signature", what: "Who they are and where they work. Often a phone number too, for when an email is not enough.", at: [226, 319], side: "right", box: [26, 310, 210, 20] },
  { k: "buttons", n: 11, name: "Reply, Reply all, Forward", what: "The three ways to answer or pass it on. Lesson 3 is all about them.", at: [182, 389], side: "bottom", box: [26, 358, 330, 32] },
];

export function EmailPicture() {
  return (
    <>
      <div style={abs(0, 0, 600, 400, { background: "#fff", border: `1px solid ${C.stroke}`, borderRadius: 8 })} />
      <div style={abs(18, 14, 400, 32, { fontSize: 20, fontWeight: 600, color: C.text, lineHeight: "32px" })}>Invoice HP-2291</div>
      <div style={abs(10, 54, 580, 340, { border: "1px solid #ebebeb", borderRadius: 8, boxShadow: "0 1px 3px rgba(0,0,0,.06)" })} />
      <span style={abs(26, 70, 40, 40)}>
        <Av p={P.tom} size={40} />
      </span>
      <div style={abs(76, 70, 400, 20, { display: "flex", alignItems: "center", gap: 6, fontSize: 15, color: C.text, whiteSpace: "nowrap" })}>
        <b style={{ fontWeight: 600 }}>Tom Hale</b>
        <span style={{ fontSize: 12.5, color: C.text2 }}>&lt;tom.hale@harlowpackaging.example&gt;</span>
        <span style={{ fontSize: 11, padding: "1px 6px", borderRadius: 4, background: "#fde7e9", color: "#a4262c", fontWeight: 600 }}>External</span>
      </div>
      <div style={abs(76, 93, 300, 18, { fontSize: 13, color: C.text2 })}>To: Jordan Miles</div>
      <div style={abs(76, 111, 300, 18, { fontSize: 13, color: C.text2 })}>Cc: Priya Shah</div>
      <span style={abs(462, 66, 120, 26, { display: "flex", justifyContent: "flex-end", gap: 8, color: C.text2 })}>
        {OI.reply(18)}
        {OI.replyAll(18)}
        {OI.forward(18)}
        {OI.more(18)}
      </span>
      <div style={abs(440, 95, 140, 18, { fontSize: 12, color: C.text2, textAlign: "right" })}>Mon 30/11/2026 15:10</div>
      <div style={abs(26, 140, 214, 46, { display: "flex", alignItems: "center", gap: 10, padding: "0 10px", border: `1px solid ${C.stroke}`, borderRadius: 6 })}>
        <PdfIcon />
        <span style={{ display: "flex", flexDirection: "column", fontSize: 13, color: C.text, lineHeight: 1.25 }}>
          <span>Invoice HP-2291.pdf</span>
          <span style={{ fontSize: 11.5, color: C.text3 }}>64 KB</span>
        </span>
        <span style={{ marginLeft: "auto", color: C.text2 }}>{OI.chevronDown(14)}</span>
      </div>
      <div style={abs(26, 200, 540, 160, { fontSize: 13.5, color: C.text, lineHeight: "18px" })}>
        <div>Hi Jordan,</div>
        <div style={{ marginTop: 8 }}>Please find invoice HP-2291 attached for order 4417, 12 pallets of stretch wrap. Payment is due within 30 days.</div>
        <div style={{ marginTop: 9 }}>Kind regards,</div>
        <div>Tom Hale</div>
        <div style={{ color: C.text2, marginTop: 3 }}>Account Manager, Harlow Packaging</div>
      </div>
      <Btn x={26} y={358} w={92}>
        {OI.reply(16)} Reply
      </Btn>
      <Btn x={126} y={358} w={112}>
        {OI.replyAll(16)} Reply all
      </Btn>
      <Btn x={246} y={358} w={106}>
        {OI.forward(16)} Forward
      </Btn>
    </>
  );
}

export function EmailFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption={`${CAP_OUTLOOK} This is Tom's invoice email, from the practice inbox.`} width={600} height={400} parts={EMAIL_PARTS} focus={focus} label="An email open in Outlook, with its parts numbered">
      <EmailPicture />
    </Figure>
  );
}

/* ── 2. writing an email: To, Cc, Bcc ──────────────────────────────── */

const COMPOSE_PARTS: FigPart[] = [
  { k: "send", n: 1, name: "Send", what: "Sends it. Check who it is going to before you press it.", at: [14, 32], side: "left", box: [16, 16, 92, 32] },
  { k: "to", n: 2, name: "To", what: "The people who must act or reply.", at: [14, 88], side: "left", box: [16, 74, 520, 28] },
  { k: "suggest", n: 3, name: "Suggestions", what: "Type the first few letters of a name and Outlook suggests people. Read the line under each name before you choose: two people can share a first name.", at: [428, 150], side: "right", box: [96, 104, 330, 100] },
  { k: "cc", n: 4, name: "Cc", what: "People copied in to keep them informed. Everyone can see who is in Cc.", at: [14, 226], side: "left", box: [16, 212, 520, 28] },
  { k: "bcc", n: 5, name: "Bcc", what: "Hidden at first: click Bcc to show its box. People in Bcc get the email, but nobody sees who else did.", at: [586, 88], side: "right", box: [540, 76, 44, 24] },
  { k: "subject", n: 6, name: "Subject", what: "Say what it is about, so it can be found again later.", at: [14, 264], side: "left", box: [16, 250, 568, 28] },
  { k: "message", n: 7, name: "Message", what: "What you need, in a line or two. Your signature is added under it for you.", at: [16, 302], side: "left", box: [16, 290, 568, 70] },
];

function Chip({ p, x, y }: { p: Person; x: number; y: number }) {
  return (
    <span style={abs(x, y, 9 + 20 + 6 + p.name.length * 7 + 22, 22, { display: "flex", alignItems: "center", gap: 6, padding: "0 6px 0 3px", borderRadius: 11, background: "#f0f0f0", fontSize: 12.5, color: C.text, whiteSpace: "nowrap" })}>
      <Av p={p} size={18} />
      {p.name}
      <span style={{ color: C.text3 }}>{OI.close(10)}</span>
    </span>
  );
}

export function ComposePicture() {
  const row = (y: number, label: string, right?: ReactNode, content?: ReactNode) => (
    <>
      <span style={abs(16, y, 44, 28, { display: "grid", placeItems: "center", border: "1px solid #d1d1d1", borderRadius: 4, fontSize: 13, color: C.text })}>{label}</span>
      <span style={abs(66, y, 470, 28, { borderBottom: `1px solid ${C.stroke}` })} />
      {content}
      {right}
    </>
  );
  return (
    <>
      <div style={abs(0, 0, 600, 370, { background: "#fff", border: `1px solid ${C.stroke}`, borderRadius: 8 })} />
      <Btn x={16} y={16} w={92} h={32} primary>
        {OI.send(16)} Send
      </Btn>
      <span style={abs(114, 16, 20, 32, { display: "grid", placeItems: "center", color: C.text2 })}>{OI.trash(18)}</span>
      <div style={abs(16, 52, 400, 18, { fontSize: 12.5, color: C.text2 })}>From: jordan.miles@northfieldsupplies.example</div>
      {row(74, "To", <span style={abs(540, 76, 44, 24, { display: "grid", placeItems: "center", fontSize: 13, color: C.text2 })}>Bcc</span>, (
        <>
          <span style={abs(70, 80, 24, 18, { fontSize: 13, color: C.text })}>pri</span>
          <span style={abs(93, 79, 1, 18, { background: C.text })} />
        </>
      ))}
      <div style={abs(96, 104, 330, 100, { background: "#fff", border: `1px solid ${C.stroke}`, borderRadius: 6, boxShadow: "0 8px 16px rgba(0,0,0,.14)", padding: "6px 0" })}>
        {[
          { p: P.priya, d: "Accounts", sel: true },
          { p: P.priyaS, d: "Credit Control, Harlow Packaging", sel: false },
        ].map((r, i) => (
          <div key={r.p.address} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 12px", background: r.sel ? C.tint : "transparent", marginTop: i ? 2 : 0 }}>
            <Av p={r.p} size={30} />
            <span style={{ display: "flex", flexDirection: "column", lineHeight: 1.25 }}>
              <span style={{ fontSize: 13, color: C.text, fontWeight: 600 }}>{r.p.name}</span>
              <span style={{ fontSize: 11.5, color: C.text3 }}>{r.d}</span>
            </span>
          </div>
        ))}
      </div>
      {row(212, "Cc", null, <Chip p={P.daniel} x={70} y={215} />)}
      <span style={abs(16, 250, 568, 28, { borderBottom: `1px solid ${C.stroke}`, fontSize: 13.5, color: C.text, display: "flex", alignItems: "center", paddingLeft: 4 })}>Invoice HP-2291</span>
      <div style={abs(20, 292, 560, 70, { fontSize: 13.5, color: C.text, lineHeight: "19px" })}>
        <div>Hi Priya, could you pay invoice HP-2291 by Friday?</div>
        <div style={{ marginTop: 10, color: C.text2, fontSize: 12.5 }}>Jordan Miles</div>
        <div style={{ color: C.text2, fontSize: 12.5 }}>Office Administrator | Northfield Supplies</div>
      </div>
    </>
  );
}

export function ComposeFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption={`${CAP_OUTLOOK} This is a new email being written, with the suggestions showing under To.`} width={600} height={370} parts={COMPOSE_PARTS} focus={focus} label="A new email being written in Outlook, with its parts numbered">
      <ComposePicture />
    </Figure>
  );
}

/* ── 3. Reply, Reply all and Forward ───────────────────────────────── */

const REPLY_PARTS: FigPart[] = [
  { k: "sender", n: 1, name: "The sender", what: "Imran sent it. Reply goes to him alone.", at: [72, 72], side: "left", box: [76, 62, 220, 20] },
  { k: "cc", n: 2, name: "Copied in", what: "Lucy and Sam were copied in. Reply all goes to them as well as Imran.", at: [72, 108], side: "left", box: [76, 99, 230, 18] },
  { k: "reply", n: 3, name: "Reply", what: "Your answer goes only to the person who sent it.", at: [24, 293], side: "left", box: [26, 278, 92, 30] },
  { k: "replyall", n: 4, name: "Reply all", what: "Your answer goes to the sender and everyone in To and Cc. Use it only when every one of them needs it.", at: [182, 309], side: "bottom", box: [126, 278, 112, 30] },
  { k: "forward", n: 5, name: "Forward", what: "Passes the whole email, files and all, to someone new. You type their name in To.", at: [300, 309], side: "bottom", box: [246, 278, 106, 30] },
  { k: "icons", n: 6, name: "As arrows", what: "Reply, Reply all and Forward also sit at the top right of every email, as arrows. Point at one to see its name.", at: [560, 69], side: "right", box: [462, 56, 96, 26] },
];

export function ReplyPicture() {
  return (
    <>
      <div style={abs(0, 0, 580, 330, { background: "#fff", border: `1px solid ${C.stroke}`, borderRadius: 8 })} />
      <div style={abs(18, 12, 500, 30, { fontSize: 18, fontWeight: 600, color: C.text })}>Thursday&apos;s delivery: what time?</div>
      <div style={abs(10, 46, 560, 276, { border: "1px solid #ebebeb", borderRadius: 8 })} />
      <span style={abs(26, 62, 40, 40)}>
        <Av p={P.imran} size={40} />
      </span>
      <div style={abs(76, 62, 380, 20, { display: "flex", alignItems: "center", gap: 6, fontSize: 15, color: C.text, whiteSpace: "nowrap" })}>
        <b style={{ fontWeight: 600 }}>Imran Ahmed</b>
        <span style={{ fontSize: 11, padding: "1px 6px", borderRadius: 4, background: "#fde7e9", color: "#a4262c", fontWeight: 600 }}>External</span>
      </div>
      <div style={abs(76, 82, 300, 18, { fontSize: 13, color: C.text2 })}>To: Jordan Miles</div>
      <div style={abs(76, 95, 300, 18, { fontSize: 13, color: C.text2, marginTop: 4 })}>Cc: Lucy Ward; Sam Ellis</div>
      <span style={abs(462, 56, 96, 26, { display: "flex", justifyContent: "flex-end", gap: 8, color: C.text2 })}>
        {OI.reply(18)}
        {OI.replyAll(18)}
        {OI.forward(18)}
        {OI.more(18)}
      </span>
      <div style={abs(26, 136, 520, 130, { fontSize: 13.5, color: C.text, lineHeight: "19px" })}>
        <div>Hello Jordan,</div>
        <div style={{ marginTop: 8 }}>After last Friday, can you tell us what time the van will reach us on Thursday? I&apos;ve copied in Lucy and Sam, who open up the shop and take the deliveries, so they need to know too.</div>
        <div style={{ marginTop: 8 }}>Imran Ahmed</div>
        <div style={{ color: C.text2 }}>Owner, Kent Bakery</div>
      </div>
      <Btn x={26} y={278} w={92}>
        {OI.reply(16)} Reply
      </Btn>
      <Btn x={126} y={278} w={112}>
        {OI.replyAll(16)} Reply all
      </Btn>
      <Btn x={246} y={278} w={106}>
        {OI.forward(16)} Forward
      </Btn>
    </>
  );
}

export function ReplyFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption={`${CAP_OUTLOOK} This is Imran's email from Kent Bakery, with two of his staff copied in.`} width={580} height={330} parts={REPLY_PARTS} focus={focus} label="An email in Outlook with Reply, Reply all and Forward numbered">
      <ReplyPicture />
    </Figure>
  );
}

/* ── 4. attachments, in and out ────────────────────────────────────── */

const ATTACH_PARTS: FigPart[] = [
  { k: "chip", n: 1, name: "A file that came in", what: "Click its name to look at it straight away.", at: [14, 93], side: "left", box: [16, 70, 236, 46] },
  { k: "menu", n: 2, name: "The file's menu", what: "The small arrow on the file opens a menu: Preview, Open, Download.", at: [236, 93], side: "top", box: [222, 80, 26, 26] },
  { k: "download", n: 3, name: "Download", what: "Saves a copy on your computer. A Save As box opens: choose the folder before you press Save.", at: [32, 215], side: "left", box: [34, 200, 190, 30] },
  { k: "attach", n: 4, name: "Attach file", what: "On the Message tab while you write. Browse this computer opens a box to pick the file.", at: [400, 40], side: "top", box: [356, 26, 120, 30] },
  { k: "browse", n: 5, name: "Browse", what: "Opens the folders on your computer, like File Explorer. Go to the file, click it and press Open.", at: [574, 113], side: "right", box: [362, 98, 212, 30] },
  { k: "attached", n: 6, name: "On your email", what: "Once attached, the file sits above your message. Check it is there, and the right one, before you press Send.", at: [582, 228], side: "right", box: [340, 206, 240, 44] },
];

export function AttachPicture() {
  return (
    <>
      {/* left: an email you received */}
      <div style={abs(0, 0, 290, 300, { background: "#fff", border: `1px solid ${C.stroke}`, borderRadius: 8 })} />
      <div style={abs(16, 12, 260, 18, { fontSize: 12, color: C.text3, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".04em" })}>An email you received</div>
      <div style={abs(16, 34, 260, 22, { fontSize: 15, fontWeight: 600, color: C.text })}>Credit note CN-118</div>
      <div style={abs(16, 70, 236, 46, { display: "flex", alignItems: "center", gap: 10, padding: "0 10px", border: `1px solid ${C.stroke}`, borderRadius: 6 })}>
        <PdfIcon />
        <span style={{ display: "flex", flexDirection: "column", fontSize: 13, color: C.text, lineHeight: 1.25 }}>
          <span>Credit note CN-118.pdf</span>
          <span style={{ fontSize: 11.5, color: C.text3 }}>57 KB</span>
        </span>
        <span style={{ marginLeft: "auto", width: 24, height: 24, display: "grid", placeItems: "center", borderRadius: 4, background: "#f0f0f0", color: C.text2 }}>{OI.chevronDown(14)}</span>
      </div>
      <div style={abs(30, 120, 200, 148, { background: "#fff", border: `1px solid ${C.stroke}`, borderRadius: 6, boxShadow: "0 8px 16px rgba(0,0,0,.14)", padding: "4px 0", fontSize: 13, color: C.text })}>
        {[
          { l: "Preview", i: OI.eye(16) },
          { l: "Open", i: OI.openApp(16) },
          { l: "Download", i: OI.download(16), sel: true },
          { l: "Print", i: OI.print(16) },
        ].map((r) => (
          <div key={r.l} style={{ display: "flex", alignItems: "center", gap: 10, height: 30, padding: "0 12px", margin: "2px 4px", borderRadius: 4, background: r.sel ? C.tint : "transparent" }}>
            <span style={{ color: C.text2, display: "grid" }}>{r.i}</span>
            {r.l}
          </div>
        ))}
      </div>

      {/* right: an email you are writing */}
      <div style={abs(310, 0, 290, 300, { background: "#fff", border: `1px solid ${C.stroke}`, borderRadius: 8 })} />
      <div style={abs(326, 12, 260, 18, { fontSize: 12, color: C.text3, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".04em" })}>An email you are writing</div>
      <div style={abs(356, 26, 120, 30, { display: "flex", alignItems: "center", gap: 6, padding: "0 8px", borderRadius: 4, background: "#f0f0f0", fontSize: 13, color: C.text })}>
        {OI.attach(16)} Attach file {OI.chevronDown(12)}
      </div>
      <div style={abs(358, 60, 220, 74, { background: "#fff", border: `1px solid ${C.stroke}`, borderRadius: 6, boxShadow: "0 8px 16px rgba(0,0,0,.14)", padding: "4px 0", fontSize: 13, color: C.text })}>
        <div style={{ height: 26, display: "flex", alignItems: "center", padding: "0 12px", fontSize: 11.5, color: C.text3 }}>Suggested files</div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, height: 30, padding: "0 10px", margin: "4px", borderRadius: 4, background: C.tint }}>
          {OI.folder(16)} Browse this computer
        </div>
      </div>
      <div style={abs(340, 206, 240, 44, { display: "flex", alignItems: "center", gap: 10, padding: "0 10px", border: `1px solid ${C.stroke}`, borderRadius: 6 })}>
        <PdfIcon />
        <span style={{ display: "flex", flexDirection: "column", fontSize: 13, color: C.text, lineHeight: 1.25 }}>
          <span>Letter to Kent Bakery.pdf</span>
          <span style={{ fontSize: 11.5, color: C.text3 }}>51 KB</span>
        </span>
        <span style={{ marginLeft: "auto", color: C.text3 }}>{OI.close(12)}</span>
      </div>
      <div style={abs(340, 258, 240, 30, { fontSize: 13.5, color: C.text })}>Hello Imran, here is our letter, attached.</div>
    </>
  );
}

export function AttachFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption={`${CAP_OUTLOOK} On the left, a file that came with an email; on the right, a file being attached to a new one.`} width={600} height={300} parts={ATTACH_PARTS} focus={focus} label="Attachments in Outlook, coming in and going out, numbered">
      <AttachPicture />
    </Figure>
  );
}

/* ── 5. a file's name and its ending ───────────────────────────────── */

const FILENAME_PARTS: FigPart[] = [
  { k: "name", n: 1, name: "The name", what: "What the file is called. Anyone can type anything here.", at: [50, 40], side: "left", box: [50, 28, 108, 24] },
  { k: "ending", n: 2, name: "The ending", what: "After the last dot: what kind of file it really is. .pdf is a document, .xlsx a spreadsheet.", at: [170, 30], side: "top", box: [156, 28, 30, 24] },
  { k: "fake", n: 3, name: "A faked ending", what: "Only the LAST ending counts. report.pdf.exe is a program dressed up as a PDF. Never open one you were not expecting.", at: [162, 142], side: "bottom", box: [146, 116, 34, 24] },
];

function ZipIcon() {
  return (
    <svg width={20} height={23} viewBox="0 0 20 23" aria-hidden style={{ display: "block", flex: "none" }}>
      <path d="M1 4 H7.5 L9.5 6 H19 V21 H1 Z" fill="#f7c548" stroke="#c9961a" strokeWidth="1" />
      <path d="M10 6 V21" stroke="#6b5b2a" strokeWidth="2" strokeDasharray="1.6 1.6" />
    </svg>
  );
}
function ExeIcon() {
  return (
    <svg width={20} height={23} viewBox="0 0 20 23" aria-hidden style={{ display: "block", flex: "none" }}>
      <rect x="1" y="4" width="18" height="15" rx="2" fill="#fff" stroke="#6b7280" strokeWidth="1.1" />
      <rect x="1" y="4" width="18" height="4" rx="1.5" fill="#6b7280" />
      <path d="M5 12 L8 14.5 L5 17" fill="none" stroke="#6b7280" strokeWidth="1.3" />
    </svg>
  );
}

export function FileNamePicture() {
  const row = (y: number, icon: ReactNode, name: string, end: string, kind: string, warn?: boolean) => (
    <div style={abs(10, y, 440, 36, { display: "flex", alignItems: "center", gap: 12, padding: "0 10px", borderBottom: "1px solid #f0f0f0", fontSize: 14, color: C.text })}>
      {icon}
      <span style={{ width: 200, whiteSpace: "nowrap" }}>
        {name}
        <b style={{ fontWeight: 700, color: warn ? "#a4262c" : C.text }}>{end}</b>
      </span>
      <span style={{ color: warn ? "#a4262c" : C.text3, fontSize: 12.5, fontWeight: warn ? 600 : 400, whiteSpace: "nowrap" }}>{kind}</span>
    </div>
  );
  return (
    <>
      <div style={abs(0, 0, 460, 170, { background: "#fff", border: `1px solid ${C.stroke}`, borderRadius: 8 })} />
      {row(22, <PdfIcon size={20} />, "Invoice HP-2291", ".pdf", "PDF document")}
      {row(66, <ZipIcon />, "label", ".zip", "Compressed folder", true)}
      {row(110, <ExeIcon />, "report.pdf", ".exe", "Application (a program)", true)}
    </>
  );
}

export function FileNameFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="A drawing of file names as File Explorer in Windows 11 shows them, with file name endings turned on." width={460} height={170} parts={FILENAME_PARTS} focus={focus} label="Three file names, with the name and ending numbered">
      <FileNamePicture />
    </Figure>
  );
}

/* ── 6. the whole Outlook window ───────────────────────────────────── */

const INBOX_PARTS: FigPart[] = [
  { k: "folders", n: 1, name: "Folders", what: "Inbox, Drafts, Sent Items and the rest, with your own folders, like Deliveries, underneath. Create new folder is at the bottom.", at: [44, 290], side: "left", box: [40, 104, 140, 236] },
  { k: "inbox", n: 2, name: "Inbox count", what: "How many emails in the Inbox you have not opened yet.", at: [44, 133], side: "left", box: [44, 122, 132, 22] },
  { k: "list", n: 3, name: "List of emails", what: "One line per email: who sent it, the subject, the first words and when. Newest at the top.", at: [300, 371], side: "bottom", box: [184, 100, 230, 272] },
  { k: "search", n: 4, name: "Search", what: "Type a name, a word or an order number. Outlook looks in every folder at once.", at: [350, 6], side: "top", box: [200, 6, 300, 24] },
  { k: "report", n: 5, name: "Report", what: "For scams: Report phishing sends it to Junk and tells IT. Never click the links in it first.", at: [270, 64], side: "top", box: [250, 64, 70, 26] },
  { k: "moveto", n: 6, name: "Move to", what: "Files the open email into a folder.", at: [360, 64], side: "top", box: [326, 64, 70, 26] },
  { k: "flagbtn", n: 7, name: "Flag", what: "Flags the open email as still to do, or clears its flag once it is done.", at: [427, 64], side: "top", box: [400, 64, 54, 26] },
  { k: "reading", n: 8, name: "Reading pane", what: "The email you clicked, in full.", at: [692, 220], side: "right", box: [418, 100, 274, 272] },
  { k: "newmail", n: 9, name: "New mail", what: "Starts a new email.", at: [46, 77], side: "left", box: [48, 64, 98, 26] },
];

const LIST: { p: Person; subject: string; preview: string; time: string; unread?: boolean; flag?: boolean; clip?: boolean; sel?: boolean; hover?: boolean }[] = [
  { p: P.sarah, subject: "Delivery 4417 is two pallets short", preview: "Hi Jordan, The delivery from Harlow...", time: "09:47", unread: true },
  { p: P.tom, subject: "Invoice HP-2291", preview: "Hi Jordan, Please find invoice HP-2291...", time: "Mon 15:10", clip: true, sel: true },
  { p: P.emma, subject: "Christmas holiday requests", preview: "Hi all, If you'd like time off over...", time: "Sun 16:30", flag: true },
  { p: P.docshare, subject: "Invoice waiting for your signature", preview: "Dear user, A document has been shared...", time: "Mon 23:14", unread: true },
];

function ListRow({ m, x, y, w, h = 54 }: { m: (typeof LIST)[number]; x: number; y: number; w: number; h?: number }) {
  return (
    <div style={abs(x, y, w, h, { display: "flex", gap: 8, padding: "6px 8px 6px 10px", borderLeft: `3px solid ${m.unread ? C.accent : "transparent"}`, background: m.sel ? C.select : m.hover ? "#f5f5f5" : m.flag ? C.flag : "#fff", borderBottom: "1px solid #f0f0f0" })}>
      <Av p={m.p} size={26} />
      <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", lineHeight: "15px" }}>
        <span style={{ display: "flex", gap: 6, fontSize: 12.5, color: C.text, fontWeight: m.unread ? 700 : 400 }}>
          <span style={{ flex: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.p.name}</span>
          {m.hover && (
            <span style={{ display: "flex", gap: 6, color: C.text2 }}>
              {OI.trash(14)}
              {OI.envelope(14)}
              {OI.flag(14)}
            </span>
          )}
          {m.flag && <span style={{ color: "#c50f1f", display: "grid" }}>{OI.flagFill(13)}</span>}
        </span>
        <span style={{ display: "flex", gap: 4, fontSize: 12, color: m.unread ? C.accent : C.text, fontWeight: m.unread ? 600 : 400 }}>
          <span style={{ flex: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.subject}</span>
          {m.clip && <span style={{ color: C.text2, display: "grid" }}>{OI.paperclip(12)}</span>}
          <span style={{ fontSize: 11, color: m.unread ? C.accent : C.text3, whiteSpace: "nowrap" }}>{m.time}</span>
        </span>
        <span style={{ fontSize: 11.5, color: C.text3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.preview}</span>
      </span>
    </div>
  );
}

export function InboxPicture() {
  return (
    <>
      <div style={abs(0, 0, 700, 380, { background: C.frame, border: "1px solid #d4d7dd", borderRadius: 8 })} />
      {/* title bar */}
      <span style={abs(12, 8, 80, 20, { display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: C.text })}>
        <MailGlyph size={16} /> Outlook
      </span>
      <span style={abs(200, 6, 300, 24, { display: "flex", alignItems: "center", gap: 8, padding: "0 10px", background: "#fff", border: "1px solid #d1d1d1", borderRadius: 4, fontSize: 12.5, color: C.text3 })}>
        {OI.search(14)} Search
      </span>
      <Captions x={588} y={2} />
      {/* ribbon tabs and buttons */}
      <span style={abs(48, 38, 200, 20, { display: "flex", gap: 18, fontSize: 12.5, color: C.text })}>
        <span style={{ fontWeight: 600, borderBottom: `2px solid ${C.accent}` }}>Home</span>
        <span>View</span>
        <span>Help</span>
      </span>
      <div style={abs(44, 60, 648, 34, { background: "#fff", borderRadius: 6, boxShadow: "0 1px 2px rgba(0,0,0,.08)" })} />
      <span style={abs(48, 64, 98, 26, { display: "flex", alignItems: "center", gap: 6, padding: "0 10px", background: C.accent, color: "#fff", borderRadius: 4, fontSize: 12.5, fontWeight: 600 })}>
        {OI.newMail(14)} New mail
      </span>
      {[
        { x: 152, l: "Delete", i: OI.trash(16) },
        { x: 250, l: "Report", i: OI.report(16) },
        { x: 326, l: "Move to", i: OI.moveTo(16) },
        { x: 400, l: "Flag", i: OI.flag(16) },
        { x: 460, l: "Unread", i: OI.envelope(16) },
      ].map((b) => (
        <span key={b.l} style={abs(b.x, 64, b.l.length * 7 + 30, 26, { display: "flex", alignItems: "center", gap: 5, fontSize: 12.5, color: C.text })}>
          <span style={{ color: C.text2, display: "grid" }}>{b.i}</span>
          {b.l}
        </span>
      ))}
      {/* app rail */}
      {[OI.envelope(18), OI.myDay(18), OI.person(18)].map((i, k) => (
        <span key={k} style={abs(8, 110 + k * 40, 28, 28, { display: "grid", placeItems: "center", borderRadius: 4, background: k === 0 ? "#fff" : "transparent", color: k === 0 ? C.accent : C.text2 })}>
          {i}
        </span>
      ))}
      {/* folders */}
      <div style={abs(40, 100, 140, 276, { fontSize: 12.5, color: C.text })}>
        <div style={{ padding: "4px 8px", fontWeight: 600, fontSize: 12, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>jordan.miles@north...</div>
        {[
          { l: "Inbox", n: 2, sel: true },
          { l: "Drafts" },
          { l: "Sent Items" },
          { l: "Deleted Items" },
          { l: "Junk Email", n: 1 },
          { l: "Archive" },
          { l: "Deliveries" },
        ].map((f) => (
          <div key={f.l} style={{ display: "flex", alignItems: "center", height: 22, margin: "1px 4px", padding: "0 8px", borderRadius: 4, background: f.sel ? C.select : "transparent", fontWeight: f.sel ? 600 : 400 }}>
            <span style={{ flex: 1 }}>{f.l}</span>
            {f.n && <span style={{ color: C.accent, fontWeight: 600 }}>{f.n}</span>}
          </div>
        ))}
        <div style={{ padding: "6px 12px", color: C.accent }}>Create new folder</div>
      </div>
      {/* list */}
      <div style={abs(184, 100, 230, 272, { background: "#fff", borderRadius: 6, overflow: "hidden" })} />
      <span style={abs(194, 106, 200, 22, { display: "flex", gap: 14, fontSize: 12.5, color: C.text })}>
        <span style={{ fontWeight: 600, borderBottom: `2px solid ${C.accent}` }}>Focused</span>
        <span>Other</span>
      </span>
      <span style={abs(194, 130, 100, 14, { fontSize: 11, color: C.text3, fontWeight: 600 })}>Today</span>
      {LIST.map((m, i) => (
        <ListRow key={m.subject} m={m} x={184} y={146 + i * 56} w={230} />
      ))}
      {/* reading pane */}
      <div style={abs(418, 100, 274, 272, { background: "#fff", borderRadius: 6, padding: "10px 12px", fontSize: 12.5, color: C.text })}>
        <div style={{ fontSize: 15, fontWeight: 600 }}>Invoice HP-2291</div>
        <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
          <Av p={P.tom} size={28} />
          <span style={{ lineHeight: "16px" }}>
            <b style={{ fontWeight: 600 }}>Tom Hale</b>
            <br />
            <span style={{ color: C.text2, fontSize: 11.5 }}>To: Jordan Miles</span>
            <br />
            <span style={{ color: C.text2, fontSize: 11.5 }}>Cc: Priya Shah</span>
          </span>
        </div>
        <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", border: `1px solid ${C.stroke}`, borderRadius: 6, width: 170 }}>
          <PdfIcon size={18} /> Invoice HP-2291.pdf
        </div>
        <div style={{ marginTop: 12, lineHeight: "17px" }}>Hi Jordan,</div>
        <div style={{ marginTop: 6, lineHeight: "17px" }}>Please find invoice HP-2291 attached for order 4417, 12 pallets of stretch wrap.</div>
        <div style={{ marginTop: 6, lineHeight: "17px" }}>Kind regards,</div>
        <div style={{ lineHeight: "17px" }}>Tom Hale</div>
      </div>
    </>
  );
}

export function InboxFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption={`${CAP_OUTLOOK} This is the whole window, with the practice inbox in it.`} width={700} height={380} parts={INBOX_PARTS} focus={focus} label="The whole Outlook window, with its parts numbered">
      <InboxPicture />
    </Figure>
  );
}

/* ── 7. the list of emails, close up ───────────────────────────────── */

const LIST_PARTS: FigPart[] = [
  { k: "unread", n: 1, name: "Not opened yet", what: "Bold, with a blue bar down the left and a blue subject: you have not opened it.", at: [10, 63], side: "left", box: [10, 36, 340, 56] },
  { k: "who", n: 2, name: "Who and what", what: "Who sent it, the subject, and the first few words of the message.", at: [52, 112], side: "left", box: [48, 96, 240, 50] },
  { k: "time", n: 3, name: "When", what: "The time it arrived today, or the day for older ones.", at: [344, 58], side: "right", box: [296, 50, 52, 16] },
  { k: "clip", n: 4, name: "Paperclip", what: "A file is attached to it.", at: [296, 114], side: "right", box: [286, 106, 18, 16] },
  { k: "flag", n: 5, name: "A flag", what: "Red flag, pale yellow line: something you still have to do.", at: [342, 160], side: "right", box: [10, 148, 340, 56] },
  { k: "hover", n: 6, name: "Quick buttons", what: "Point at an email and quick buttons appear: Delete, Mark as unread (the envelope) and Flag.", at: [318, 222], side: "right", box: [286, 206, 56, 22] },
];

export function ListPicture() {
  const rows = [LIST[0], LIST[1], LIST[2], { p: P.daniel, subject: "Welcome, and your jobs for today", preview: "Morning Jordan, Welcome to your first week...", time: "10:10", hover: true }];
  return (
    <>
      <div style={abs(0, 0, 360, 266, { background: "#fff", border: `1px solid ${C.stroke}`, borderRadius: 8 })} />
      <span style={abs(14, 8, 200, 22, { display: "flex", gap: 14, fontSize: 12.5, color: C.text })}>
        <span style={{ fontWeight: 600, borderBottom: `2px solid ${C.accent}` }}>Focused</span>
        <span>Other</span>
      </span>
      {rows.map((m, i) => (
        <ListRow key={m.subject} m={m} x={10} y={36 + i * 56} w={340} />
      ))}
    </>
  );
}

export function ListFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption={`${CAP_OUTLOOK} This is the list of emails, close up.`} width={360} height={266} parts={LIST_PARTS} focus={focus} label="The list of emails in Outlook, close up, with its parts numbered">
      <ListPicture />
    </Figure>
  );
}

/* ── quick-check pictures: "which one?" ────────────────────────────── */

type SpotProps = { pick: (id: string) => void; marks: Record<string, "right" | "wrong"> };

/** The top of an email: From, To, Cc and the time, each a spot to pick. */
export function HeaderSpot({ pick, marks }: SpotProps) {
  const line = (id: string, label: ReactNode) => (
    <button type="button" className="dr2-spotbtn" data-mark={marks[id]} onClick={() => pick(id)} style={{ display: "block", width: "100%", textAlign: "left", padding: "6px 10px", fontFamily: WIN, fontSize: 15, color: C.text, background: "transparent" }}>
      {label}
    </button>
  );
  return (
    <div style={{ width: "min(100%, 480px)", padding: 14, borderRadius: 8, border: `1px solid ${C.stroke}`, background: "#fff", fontFamily: WIN }}>
      <div style={{ fontSize: 18, fontWeight: 600, color: C.text, marginBottom: 8 }}>Delivery 4417 is two pallets short</div>
      {line("from", <><b style={{ fontWeight: 600 }}>Sarah Patel</b> <span style={{ color: C.text2, fontSize: 13 }}>&lt;sarah.patel@northfieldsupplies.example&gt;</span></>)}
      {line("to", <span style={{ color: C.text2 }}>To: Jordan Miles</span>)}
      {line("cc", <span style={{ color: C.text2 }}>Cc: Daniel Okafor</span>)}
      {line("time", <span style={{ color: C.text2 }}>Mon 30/11/2026 09:47</span>)}
    </div>
  );
}

/** Reply, Reply all and Forward, as buttons to pick. */
export function ReplySpot({ pick, marks }: SpotProps) {
  const b = (id: string, icon: ReactNode, label: string) => (
    <button type="button" className="dr2-spotbtn" data-mark={marks[id]} onClick={() => pick(id)} style={{ display: "inline-flex", alignItems: "center", gap: 8, height: 46, padding: "0 18px", fontFamily: WIN, fontSize: 15, fontWeight: 600, color: C.text, background: "#fff", border: "1px solid #d1d1d1" }}>
      {icon} {label}
    </button>
  );
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10, padding: 14, borderRadius: 8, border: `1px solid ${C.stroke}`, background: "#fff" }}>
      {b("reply", OI.reply(18), "Reply")}
      {b("replyall", OI.replyAll(18), "Reply all")}
      {b("forward", OI.forward(18), "Forward")}
    </div>
  );
}

/** The Home ribbon's buttons, to pick one. */
export function RibbonSpot({ pick, marks }: SpotProps) {
  const b = (id: string, icon: ReactNode, label: string) => (
    <button type="button" className="dr2-spotbtn" data-mark={marks[id]} onClick={() => pick(id)} style={{ display: "inline-flex", alignItems: "center", gap: 7, height: 44, padding: "0 14px", fontFamily: WIN, fontSize: 15, color: C.text, background: "transparent" }}>
      <span style={{ color: C.text2, display: "grid" }}>{icon}</span>
      {label}
    </button>
  );
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 4, padding: 8, borderRadius: 8, background: "#fff", border: `1px solid ${C.stroke}`, boxShadow: "0 1px 2px rgba(0,0,0,.08)" }}>
      {b("delete", OI.trash(18), "Delete")}
      {b("report", OI.report(18), "Report")}
      {b("moveto", OI.moveTo(18), "Move to")}
      {b("flag", OI.flag(18), "Flag")}
    </div>
  );
}
