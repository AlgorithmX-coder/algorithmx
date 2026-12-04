"use client";

import type { CSSProperties, ReactNode } from "react";
import { Figure, type FigPart } from "../shell/Figure";
import { WI, WordMark } from "../win11/word/wdIcons";
import { XI } from "../win11/excel/xlIcons";

/* Module 8 figures: drawn copies of Word for Microsoft 365 and Microsoft
 * Edge (the Word and Edge on the practice computer), light look, with
 * numbered parts named OUTSIDE the picture and arrows to them, a caption
 * naming the real product, and a legend that lights a part on tap (spec
 * section 5). The icons are the practice Word's own, so what the learner
 * reads here is what they click in the Do it. No Microsoft artwork. */

const UI = "'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif";
const BODY = "Aptos, Calibri, 'Segoe UI', system-ui, sans-serif";
const HEAD = "'Aptos Display', Aptos, 'Calibri Light', Calibri, 'Segoe UI', sans-serif";
const C = { brand: "#185abd", brandDark: "#11458f", frame: "#f3f3f3", canvas: "#e9e9e9", text: "#242424", text2: "#424242", text3: "#616161", accent: "#0f4761", ins: "#b5082e", ph: "#ededed", cmt: "#fbe6bd" };
const abs = (x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties => ({ position: "absolute", left: x, top: y, width: w, height: h, boxSizing: "border-box", fontFamily: UI, ...extra });

export const CAP_WORD = "This is a copy of Word for Microsoft 365, the word processor on most work computers. At your work the buttons may sit in slightly different places.";

const W = 660;
const TITLE_H = 30;
const TABS_Y = 30;
const RIB_Y = 56;
const RIB_H = 50;
const BODY_Y = 110;

type Tab = "home" | "insert" | "review";

/* ── the window round the page ─────────────────────────────────────── */

function Ribbon({ tab }: { tab: Tab }) {
  const small = (icon: ReactNode, label: string, x: number, y: number, w = 96) => (
    <span style={abs(x, y, w, 20, { display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: C.text, whiteSpace: "nowrap" })}>
      {icon}
      {label}
    </span>
  );
  const big = (icon: ReactNode, label: string, x: number, w = 46, on = false) => (
    <span style={abs(x, RIB_Y + 3, w, RIB_H - 6, { display: "flex", flexDirection: "column", alignItems: "center", gap: 2, fontSize: 10.5, color: C.text, textAlign: "center", lineHeight: 1.1, borderRadius: 4, background: on ? "#d5e3f7" : undefined, paddingTop: 2 })}>
      {icon}
      <span>{label}</span>
    </span>
  );
  const sep = (x: number) => <span style={abs(x, RIB_Y + 6, 1, RIB_H - 12, { background: "#d6d6d6" })} />;
  if (tab === "review")
    return (
      <>
        {big(WI.editor(24), "Editor", 8, 44)}
        {big(WI.wordCount(24), "Word Count", 54, 50)}
        {sep(110)}
        {big(WI.newComment(24), "New Comment", 116, 56)}
        {small(WI.deleteComment(14), "Delete", 176, RIB_Y + 4, 60)}
        {small(WI.prevComment(14), "Previous", 176, RIB_Y + 26, 64)}
        {sep(244)}
        {big(WI.track(24), "Track Changes", 250, 60, true)}
        <span style={abs(316, RIB_Y + 6, 92, 18, { border: "1px solid #c8c8c8", borderRadius: 3, fontSize: 10.5, color: C.text, padding: "1px 5px", background: "#fff", whiteSpace: "nowrap" })}>All Markup</span>
        {small(WI.reviewPane(14), "Reviewing Pane", 316, RIB_Y + 28, 96)}
        {sep(414)}
        {big(WI.accept(24), "Accept", 420, 44)}
        {big(WI.reject(24), "Reject", 466, 44)}
        {small(WI.prevChange(14), "Previous", 514, RIB_Y + 4, 70)}
        {small(WI.nextChange(14), "Next", 514, RIB_Y + 26, 70)}
        {sep(588)}
        {big(WI.compare(24), "Compare", 594, 52)}
      </>
    );
  return (
    <>
      {big(XI.paste(24), "Paste", 6, 40)}
      {sep(50)}
      <span style={abs(58, RIB_Y + 5, 86, 19, { border: "1px solid #c8c8c8", borderRadius: 3, fontSize: 10.5, color: C.text, padding: "1px 5px", background: "#fff" })}>Aptos (Body)</span>
      <span style={abs(148, RIB_Y + 5, 28, 19, { border: "1px solid #c8c8c8", borderRadius: 3, fontSize: 10.5, color: C.text, padding: "1px 5px", background: "#fff" })}>11</span>
      <span style={abs(58, RIB_Y + 27, 120, 20, { display: "flex", gap: 6, alignItems: "center", color: C.text })}>
        {XI.bold(15)}
        {XI.italic(15)}
        {XI.underline(15)}
        {WI.highlight(undefined, 15)}
        {XI.fontColor(undefined, 15)}
      </span>
      {sep(184)}
      <span style={abs(190, RIB_Y + 5, 82, 20, { display: "flex", gap: 7, alignItems: "center", color: C.text })}>
        {WI.bullets(16)}
        {WI.numbering(16)}
        {WI.multilevel(16)}
      </span>
      <span style={abs(190, RIB_Y + 27, 82, 20, { display: "flex", gap: 7, alignItems: "center", color: C.text })}>
        {XI.alignLeft(15)}
        {XI.alignCenter(15)}
        {XI.alignRight(15)}
      </span>
      {sep(278)}
      {(
        [
          ["Normal", "Normal", BODY, 12, C.text],
          ["No Spacing", "No Spacing", BODY, 12, C.text],
          ["Heading 1", "Heading 1", HEAD, 13, C.accent],
          ["Heading 2", "Heading 2", HEAD, 12, C.accent],
          ["Title", "Title", HEAD, 17, C.text],
        ] as const
      ).map(([k, label, font, size, color], i) => (
        <span key={k} style={abs(284 + i * 62, RIB_Y + 4, 60, 42, { border: "1px solid #e1e1e1", borderRadius: 3, background: "#fff", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1 })}>
          <span style={{ fontFamily: font, fontSize: size, color, lineHeight: 1.1, whiteSpace: "nowrap" }}>AaBbCc</span>
          <span style={{ fontSize: 9, color: C.text3, whiteSpace: "nowrap" }}>{label}</span>
        </span>
      ))}
      <span style={abs(596, RIB_Y + 4, 12, 42, { border: "1px solid #e1e1e1", borderRadius: 3, background: "#fff", fontSize: 9, color: C.text3, display: "grid", placeItems: "end center", paddingBottom: 2 })}>▾</span>
      {sep(614)}
      {small(WI.find(14), "Find", 618, RIB_Y + 4, 40)}
      {small(WI.replace(14), "Replace", 618, RIB_Y + 26, 40)}
    </>
  );
}

function Chrome({ file, saved = true, tab, H, status }: { file: string; saved?: boolean; tab: Tab; H: number; status: string }) {
  const tabs = ["File", "Home", "Insert", "Draw", "Design", "Layout", "References", "Mailings", "Review", "View", "Help"];
  const on = tab === "review" ? "Review" : tab === "insert" ? "Insert" : "Home";
  let tx = 10;
  return (
    <>
      <div style={abs(0, 0, W, H, { background: C.frame, border: "1px solid #c9c9c9", borderRadius: 8, overflow: "hidden" })} />
      <div style={abs(0, 0, W, TITLE_H, { background: C.brand, borderRadius: "8px 8px 0 0", display: "flex", alignItems: "center", gap: 8, padding: "0 10px", color: "#fff", fontSize: 12 })}>
        <span style={{ width: 18, height: 18, borderRadius: 3, background: "#fff", display: "grid", placeItems: "center" }}>
          <WordMark size={14} />
        </span>
        <span style={{ fontSize: 11.5 }}>AutoSave</span>
        <span style={{ width: 26, height: 13, borderRadius: 7, border: "1.3px solid #fff", position: "relative" }}>
          <span style={{ position: "absolute", left: 2, top: 2, width: 7, height: 7, borderRadius: "50%", background: "#fff" }} />
        </span>
        <span style={{ fontSize: 10.5, opacity: 0.9 }}>Off</span>
        <span style={{ display: "flex" }}>{XI.save(16)}</span>
        <span style={{ display: "flex" }}>{XI.undo(16)}</span>
      </div>
      <div style={abs(196, 6, 216, 18, { fontSize: 12, color: "#fff", whiteSpace: "nowrap", overflow: "hidden" })}>
        {file} {saved && <span style={{ opacity: 0.9 }}>{"•"} Saved to this PC</span>}
      </div>
      <div style={abs(420, 5, 140, 20, { borderRadius: 4, background: "rgba(255,255,255,.88)", display: "flex", alignItems: "center", gap: 5, padding: "0 7px", fontSize: 11, color: C.text3 })}>
        {XI.search(12)} Search
      </div>
      <span style={abs(580, 6, 64, 18, { display: "flex", justifyContent: "space-between", color: "#fff", fontSize: 13, lineHeight: "18px" })}>
        <span>{"–"}</span>
        <span>{"□"}</span>
        <span>{"✕"}</span>
      </span>
      {tabs.map((t) => {
        const w = t.length * 5.9 + 12;
        const x = tx;
        tx += w;
        const lit = t === on;
        return (
          <span key={t} style={abs(x, TABS_Y + 3, w, 20, { fontSize: 11, color: lit ? C.brandDark : C.text, fontWeight: lit ? 600 : 400, textAlign: "center", lineHeight: "20px", borderBottom: lit ? `2.5px solid ${C.brand}` : undefined })}>
            {t}
          </span>
        );
      })}
      <div style={abs(4, RIB_Y, W - 8, RIB_H, { background: "#fff", borderRadius: 6, border: "1px solid #e3e3e3" })} />
      <Ribbon tab={tab} />
      <div style={abs(4, BODY_Y, W - 8, H - BODY_Y - 24, { background: C.canvas })} />
      <div style={abs(0, H - 22, W, 22, { display: "flex", alignItems: "center", gap: 16, padding: "0 12px", fontSize: 10.5, color: C.text2, borderTop: "1px solid #dcdcdc", background: C.frame, borderRadius: "0 0 8px 8px" })}>
        <span>{status}</span>
        <span>English (United Kingdom)</span>
        <span style={{ flex: 1 }} />
        <span>Focus</span>
        <span style={{ width: 90, height: 2, background: "#9a9a9a", position: "relative" }}>
          <span style={{ position: "absolute", left: 44, top: -4, width: 3, height: 10, background: C.text2 }} />
        </span>
        <span>100%</span>
      </div>
    </>
  );
}

/** The white page, from x to x + w, from BODY_Y + 8 down to the status bar. */
const page = (x: number, w: number, H: number) => <div style={abs(x, BODY_Y + 8, w, H - BODY_Y - 34, { background: "#fff", boxShadow: "0 0 0 1px #d4d4d4, 0 1px 4px rgba(0,0,0,.08)" })} />;
const line = (x: number, y: number, w: number, t: ReactNode, extra?: CSSProperties) => (
  <span style={abs(x, y, w, 18, { fontFamily: BODY, fontSize: 11, color: C.text, whiteSpace: "nowrap", lineHeight: "18px", overflow: "hidden", ...extra })}>{t}</span>
);
const ph = (t: string) => <span style={{ background: C.ph, color: "#595959" }}>{t}</span>;

/* ── 1. a document with real structure ─────────────────────────────── */

const DOC_H = 430;
const PX = 186;
const PW = 380;
const TX = PX + 40;
const TW = PW - 80;

export function DocPicture({ fake }: { fake?: boolean }) {
  const h1 = (y: number, t: string) => (fake ? line(TX, y, TW, t) : line(TX, y, TW, t, { fontFamily: HEAD, fontSize: 15, color: C.accent, height: 22, lineHeight: "22px" }));
  const num = (y: number, n: number, t: string) => line(TX, y, TW, fake ? t : <><span style={{ display: "inline-block", width: 18 }}>{n}.</span>{t}</>);
  const bul = (y: number, t: string) => line(TX, y, TW, fake ? t : <><span style={{ display: "inline-block", width: 18 }}>{"•"}</span>{t}</>);
  return (
    <>
      <Chrome file="Goods-in procedure" tab="home" H={DOC_H} status={fake ? "Page 1 of 1   92 words" : "Page 1 of 1   104 words"} />
      {/* the Navigation pane */}
      <div style={abs(4, BODY_Y, 170, DOC_H - BODY_Y - 24, { background: "#fff", borderRight: "1px solid #dcdcdc", padding: "8px 10px", fontSize: 11, color: C.text })}>
        <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>Navigation</div>
        <div style={{ border: "1px solid #c8c8c8", borderRadius: 3, padding: "2px 6px", color: C.text3, fontSize: 10.5, marginBottom: 8 }}>Search document</div>
        <div style={{ display: "flex", gap: 12, fontSize: 10.5, marginBottom: 8 }}>
          <b style={{ fontWeight: 600, color: C.brandDark, borderBottom: `2px solid ${C.brand}` }}>Headings</b>
          <span>Pages</span>
          <span>Results</span>
        </div>
        {fake ? (
          <div style={{ color: C.text3, fontSize: 10.5, lineHeight: 1.4 }}>Create an interactive outline of your document. Add headings to it: on the Home tab, apply Heading styles.</div>
        ) : (
          ["When a delivery arrives", "After the delivery", "Who to ask"].map((t, i) => (
            <div key={t} style={{ padding: "3px 6px", borderRadius: 3, background: i === 0 ? "#d5e3f7" : undefined, fontSize: 11 }}>
              {t}
            </div>
          ))
        )}
      </div>
      {page(PX, PW, DOC_H)}
      {fake ? line(TX, 136, TW, "Goods-in procedure", { fontWeight: 700, fontSize: 15, height: 22, lineHeight: "22px" }) : line(TX, 132, TW, "Goods-in procedure", { fontFamily: HEAD, fontSize: 22, height: 30, lineHeight: "30px", letterSpacing: -0.3 })}
      {line(TX, 166, TW, "Operations Team. Owner: Sarah Patel.", { fontSize: 10, color: C.text2 })}
      {h1(188, "When a delivery arrives")}
      {num(212, 1, "Check the driver has a delivery note.")}
      {num(230, 2, "Count every pallet against the note.")}
      {num(248, 3, "Write anything short or damaged on it.")}
      {num(266, 4, "Put the goods away in the right bay.")}
      {h1(290, "After the delivery")}
      {bul(314, "Add it to the morning delivery report.")}
      {bul(332, "Tell Accounts about any shortage.")}
      {h1(356, "Who to ask")}
      {!fake && (
        <div style={abs(TX, 380, TW, 22, { display: "grid", gridTemplateColumns: "1fr 1.3fr 1fr", border: "1px solid #7a7a7a", fontFamily: BODY, fontSize: 10, color: C.text })}>
          {["Name", "Job", "Phone"].map((t) => (
            <span key={t} style={{ borderRight: "1px solid #7a7a7a", padding: "3px 5px", fontWeight: 600 }}>
              {t}
            </span>
          ))}
        </div>
      )}
    </>
  );
}

const DOC_PARTS: FigPart[] = [
  { k: "styles", n: 1, name: "Styles", what: "On the Home tab. Click in a line, then a style: Title for the name at the top, Heading 1 for each section, Normal for ordinary text.", at: [470, 106], side: "top", box: [282, 58, 330, 46] },
  { k: "lists", n: 2, name: "Bullets and Numbering", what: "Bullets for a list in any order. Numbering for steps that happen one after another.", at: [206, 66], side: "top", box: [188, 58, 70, 22] },
  { k: "title", n: 3, name: "Title", what: "The document's name, once, at the very top, in the Title style.", at: [568, 147], side: "right", box: [TX - 4, 130, 180, 34] },
  { k: "heading", n: 4, name: "Heading 1", what: "Each section starts with a real heading. Word lists it in the Navigation pane, and a screen reader says it is a heading.", at: [568, 199], side: "right", box: [TX - 4, 186, 170, 26] },
  { k: "numbered", n: 5, name: "A numbered list", what: "Steps in order. Add or move one and the numbers put themselves right.", at: [568, 240], side: "right", box: [TX - 4, 210, 260, 76] },
  { k: "bulleted", n: 6, name: "A bulleted list", what: "Points in no particular order.", at: [568, 332], side: "right", box: [TX - 4, 312, 260, 38] },
  { k: "table", n: 7, name: "A table", what: "Facts in rows and columns that line up: names, jobs and numbers. Insert, Table.", at: [568, 391], side: "right", box: [TX - 4, 376, TW + 8, 30] },
  { k: "nav", n: 8, name: "Navigation pane", what: "View, Navigation Pane. Every real heading is listed: click one to jump straight to it.", at: [6, 230], side: "left", box: [4, 110, 170, 140] },
];

const FAKE_PARTS: FigPart[] = [
  { k: "bold", n: 1, name: "Bold, size 16", what: "This line was made bold and big. It looks like a title, but Word sees ordinary Normal text.", at: [568, 147], side: "right", box: [TX - 4, 134, 170, 26] },
  { k: "plain", n: 2, name: "Plain lines", what: "The section names and the steps are all Normal text: no headings, no lists.", at: [568, 240], side: "right", box: [TX - 4, 186, 260, 100] },
  { k: "nav", n: 3, name: "Navigation pane: empty", what: "No real headings, so nothing to list and nothing to jump to.", at: [6, 210], side: "left", box: [4, 110, 170, 120] },
];

export function DocFigure({ focus, fake }: { focus?: string[]; fake?: boolean }) {
  return (
    <Figure caption={CAP_WORD} width={W} height={DOC_H} parts={fake ? FAKE_PARTS : DOC_PARTS} focus={focus} label={fake ? "A document with fake headings" : "A document with real structure"} route="elbow">
      <DocPicture fake={fake} />
    </Figure>
  );
}

/* ── 2. a letter from the template ─────────────────────────────────── */

const LET_H = 430;
const LX = 120;
const LW = 420;
const LTX = LX + 44;
const LTW = LW - 88;

export function LetterPicture() {
  return (
    <>
      <Chrome file="Document2" saved={false} tab="home" H={LET_H} status="Page 1 of 1   64 words" />
      {page(LX, LW, LET_H)}
      {line(LTX, 128, LTW, "Northfield Supplies", { fontWeight: 700, fontSize: 14, color: "#1f4e79", height: 20 })}
      {line(LTX, 146, LTW, "Unit 2, Abbey Trade Park, Leicester LE4 5AA. 01632 960 400", { fontSize: 8.5, color: "#595959" })}
      <span style={abs(LTX, 166, LTW, 1, { background: "#d4d4d4" })} />
      {line(LTX, 176, LTW, "4 December 2026")}
      {line(LTX, 196, LTW, <>Our ref: {ph("[Reference]")}</>)}
      {line(LTX, 222, LTW, <span style={{ background: "#c7dcf5", color: "#595959" }}>[Recipient name]</span>)}
      {line(LTX, 238, LTW, ph("[Company]"))}
      {line(LTX, 254, LTW, ph("[Street address]"))}
      {line(LTX, 270, LTW, ph("[Town and postcode]"))}
      {line(LTX, 296, LTW, <>Dear {ph("[Name]")},</>)}
      {line(LTX, 316, LTW, ph("[Subject of the letter]"), { fontFamily: HEAD, fontSize: 13.5, color: C.accent, height: 20, lineHeight: "20px" })}
      {line(LTX, 340, LTW, ph("[Write your letter here.]"))}
      {line(LTX, 362, LTW, "Yours sincerely,")}
      {line(LTX, 388, LTW, ph("[Your name]"))}
    </>
  );
}

const LETTER_PARTS: FigPart[] = [
  { k: "name", n: 1, name: "Document2, not the template", what: "Double-clicking the template made a new, unsaved document. The template itself stays as it was.", at: [300, 0], side: "top", box: [196, 4, 200, 22] },
  { k: "head", n: 2, name: "The letterhead", what: "The company name and address, already in place on every letter.", at: [LX + LW - 4, 146], side: "right", box: [LTX - 4, 126, 300, 40] },
  { k: "date", n: 3, name: "Today's date", what: "Typed over [Date], or put in with Insert, Date & Time.", at: [LX + LW - 4, 185], side: "right", box: [LTX - 4, 175, 110, 20] },
  { k: "ph", n: 4, name: "A placeholder", what: "Grey words in square brackets. Click once and the whole placeholder is chosen: just type, and your words replace it.", at: [LX + LW - 4, 231], side: "right", box: [LTX - 4, 221, 110, 20] },
  { k: "subject", n: 5, name: "The subject", what: "Already in the Heading 2 style. Type over it and it keeps the style.", at: [LX + LW - 4, 326], side: "right", box: [LTX - 4, 314, 160, 24] },
  { k: "sign", n: 6, name: "Your name", what: "The last placeholder. Read down the page: none should be left.", at: [LX + LW - 4, 397], side: "right", box: [LTX - 4, 386, 90, 20] },
];

export function LetterFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="This is a copy of Word for Microsoft 365, with a new letter just made from the company letterhead template." width={W} height={LET_H} parts={LETTER_PARTS} focus={focus} label="A new letter from the template" route="elbow">
      <LetterPicture />
    </Figure>
  );
}

/* File Explorer, Documents > Templates: the template beside a letter. */
const EXP_W = 560;
const EXP_H = 220;
export function TemplatesPicture() {
  const row = (y: number, icon: ReactNode, name: string, date: string, type: string, sel?: boolean) => (
    <div style={abs(150, y, 404, 26, { display: "grid", gridTemplateColumns: "190px 110px 1fr", alignItems: "center", fontSize: 11.5, color: C.text, background: sel ? "#cce8ff" : undefined, padding: "0 6px" })}>
      <span style={{ display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap" }}>
        {icon}
        {name}
      </span>
      <span style={{ color: C.text3 }}>{date}</span>
      <span style={{ color: C.text3, whiteSpace: "nowrap" }}>{type}</span>
    </div>
  );
  return (
    <>
      <div style={abs(0, 0, EXP_W, EXP_H, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 8, overflow: "hidden" })} />
      <div style={abs(0, 0, EXP_W, 32, { background: "#f3f3f3", borderBottom: "1px solid #e5e5e5", borderRadius: "8px 8px 0 0", display: "flex", alignItems: "center", gap: 8, padding: "0 12px", fontSize: 12, color: C.text })}>
        <span style={{ width: 14, height: 11, background: "#e8a317", borderRadius: 2 }} /> Templates
      </div>
      <div style={abs(10, 40, 540, 24, { border: "1px solid #d1d1d1", borderRadius: 4, fontSize: 11.5, color: C.text, padding: "3px 10px", whiteSpace: "nowrap" })}>
        {"This PC  >  Documents  >  Templates"}
      </div>
      <div style={abs(0, 72, 140, EXP_H - 72, { borderRight: "1px solid #e5e5e5", padding: "8px 12px", fontSize: 11.5, color: C.text, lineHeight: 2 })}>
        <div>Home</div>
        <div>Desktop</div>
        <div>Downloads</div>
        <div style={{ fontWeight: 600 }}>Documents</div>
        <div>Pictures</div>
      </div>
      <div style={abs(150, 76, 404, 22, { display: "grid", gridTemplateColumns: "190px 110px 1fr", fontSize: 11, color: C.text3, padding: "0 6px", borderBottom: "1px solid #eee" })}>
        <span>Name</span>
        <span>Date modified</span>
        <span>Type</span>
      </div>
      {row(104, WI.templateFile(18), "Northfield letterhead", "02/11/2026", "Microsoft Word Template", true)}
      {row(132, WI.docFile(18), "Old letter to Oak Street Deli", "10/11/2026", "Microsoft Word Document")}
    </>
  );
}
const TEMPLATES_PARTS: FigPart[] = [
  { k: "tpl", n: 1, name: "The template", what: "Its icon has a darker top edge, and its Type says Microsoft Word Template (.dotx). Double-click it for a new letter.", at: [154, 117], side: "left", box: [150, 104, 404, 26] },
  { k: "type", n: 2, name: "Type", what: "Microsoft Word Template, not Document: that is how you can tell them apart.", at: [500, 130], side: "bottom", box: [454, 104, 100, 26] },
  { k: "old", n: 3, name: "An old letter", what: "Never type a new letter over an old one: something from the last letter always slips through.", at: [154, 145], side: "left", box: [150, 132, 404, 26] },
];
export function TemplatesFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="This is a copy of File Explorer in Windows 11, open on Documents > Templates." width={EXP_W} height={EXP_H} parts={TEMPLATES_PARTS} focus={focus} label="The letterhead template in File Explorer" route="elbow">
      <TemplatesPicture />
    </Figure>
  );
}

/* ── 3. proofing, and someone's changes ────────────────────────────── */

const PROOF_H = 360;
export function ProofPicture() {
  const wavy = (c: string, double = false): CSSProperties => ({ textDecorationLine: "underline", textDecorationStyle: double ? "double" : "wavy", textDecorationColor: c, textUnderlineOffset: 3 });
  return (
    <>
      <Chrome file="Fire drill notice" tab="review" H={PROOF_H} status="Page 1 of 1   78 words" />
      {page(24, 380, PROOF_H)}
      {line(56, 128, 320, "Fire drill on Thursday", { fontFamily: HEAD, fontSize: 20, height: 28, lineHeight: "28px" })}
      {line(56, 166, 330, "On Thursday at 11:00 we will have a fire drill. When you hear")}
      {line(56, 184, 330, "the alarm, leave by the nearest exit.")}
      {line(56, 210, 330, <>Fire wardens: <span style={wavy("#e3242b")}>remeber</span> to take <span style={wavy("#2b6fd6", true)}>a extra</span> look in the</>)}
      {line(56, 228, 330, "toilets and the kitchen on your way out.")}
      {line(56, 254, 330, <>You will <span style={wavy("#e3242b")}>recieve</span> a text when it is safe to go back in.</>)}
      {line(56, 280, 330, "Questions? Ask Sarah Patal, our fire warden.")}
      {/* the Editor pane */}
      <div style={abs(416, BODY_Y, 240, PROOF_H - BODY_Y - 24, { background: "#fff", borderLeft: "1px solid #dcdcdc", padding: "10px 12px", fontSize: 11.5, color: C.text })}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Editor</div>
        <div style={{ fontSize: 11, color: C.text3, marginBottom: 10 }}>Spelling: 2 &nbsp; Grammar: 1</div>
        <div style={{ fontSize: 10.5, color: C.text3 }}>Not in dictionary</div>
        <div style={{ fontSize: 13, margin: "2px 0 8px", ...wavy("#e3242b") }}>remeber</div>
        <div style={{ border: "1px solid #c8c8c8", borderRadius: 4, padding: "4px 8px", fontWeight: 600, marginBottom: 6 }}>remember</div>
        <div style={{ color: C.brandDark, fontSize: 11, lineHeight: 1.8 }}>
          Ignore Once
          <br />
          Ignore All
          <br />
          Add to Dictionary
        </div>
      </div>
    </>
  );
}
const PROOF_PARTS: FigPart[] = [
  { k: "editor", n: 1, name: "Editor", what: "On the Review tab. It takes you through every word Word is not sure of, one at a time.", at: [30, 70], side: "top", box: [8, 58, 44, 44] },
  { k: "red", n: 2, name: "Red wavy line", what: "A word Word does not know: usually a spelling slip.", at: [150, 228], side: "bottom", box: [118, 210, 50, 18] },
  { k: "blue", n: 3, name: "Blue double line", what: "Grammar: here, a extra should be an extra.", at: [230, 228], side: "bottom", box: [206, 210, 44, 18] },
  { k: "suggest", n: 4, name: "The suggestion", what: "Click it and the word is put right. Read it first: Word can suggest the wrong word.", at: [656, 228], side: "right", box: [426, 216, 220, 26] },
  { k: "name", n: 5, name: "Not marked: Patal", what: "Word cannot check names. Sarah's surname is Patel: check names against the source, never trust the spelling check for them.", at: [200, 298], side: "bottom", box: [56, 280, 260, 18] },
];
export function ProofFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="This is a copy of Word for Microsoft 365 on the Review tab, with the Editor pane open on the right." width={W} height={PROOF_H} parts={PROOF_PARTS} focus={focus} label="Checking spelling and grammar" route="elbow">
      <ProofPicture />
    </Figure>
  );
}

const REV_H = 380;
export function ReviewPicture() {
  const ins: CSSProperties = { color: C.ins, textDecoration: "underline" };
  const del: CSSProperties = { color: C.ins, textDecoration: "line-through" };
  const bar = (y: number, h = 18) => <span style={abs(30, y, 2, h, { background: "#404040" })} />;
  return (
    <>
      <Chrome file="Goods-in procedure - Sarah's review" tab="review" H={REV_H} status="Page 1 of 1   Track Changes: On" />
      {page(24, 400, REV_H)}
      {line(56, 126, 340, "When a delivery arrives", { fontFamily: HEAD, fontSize: 15, color: C.accent, height: 22, lineHeight: "22px" })}
      {line(56, 152, 340, "1.  Check the driver has a delivery note.")}
      {bar(170, 36)}
      {line(56, 170, 340, <span style={ins}>2.  Check the delivery note against our purchase order.</span>)}
      {line(56, 188, 340, <>3.  Count every <span style={ins}>second </span>pallet against the note.</>)}
      {line(56, 206, 340, "4.  Write anything short or damaged on it.")}
      {bar(224)}
      {line(56, 224, 340, <span style={del}>5.  Fax a copy of the delivery note to the office.</span>)}
      {bar(250)}
      {line(56, 250, 340, <>Tell Accounts <span style={del}>within 5 days</span> <span style={ins}>on the same day</span>.</>)}
      {line(56, 282, 340, "Who to ask", { fontFamily: HEAD, fontSize: 15, color: C.accent, height: 22, lineHeight: "22px" })}
      {line(56, 308, 340, <>Not sure? Ask Sarah Patel on <span style={{ background: C.cmt }}>01632 960 412</span>.</>)}
      {/* the comment */}
      <span style={abs(318, 317, 118, 1, { background: "#c8a24a" })} />
      <div style={abs(436, 268, 214, 86, { background: "#fff", border: "1px solid #d1d1d1", borderRadius: 6, padding: "6px 9px", fontSize: 10.5, color: C.text, boxShadow: "0 1px 3px rgba(0,0,0,.08)" })}>
        <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 3 }}>
          <span style={{ width: 18, height: 18, borderRadius: "50%", background: "#8764b8", color: "#fff", fontSize: 8.5, display: "grid", placeItems: "center" }}>SP</span>
          <b style={{ fontWeight: 600 }}>Sarah Patel</b>
        </div>
        <div style={{ lineHeight: 1.35 }}>My extension has changed to 01632 960 415. Could you change it with Track Changes on?</div>
        <div style={{ color: C.brandDark, marginTop: 4 }}>Reply</div>
      </div>
    </>
  );
}
const REVIEW_PARTS: FigPart[] = [
  { k: "track", n: 1, name: "Track Changes", what: "On the Review tab. While it is on, every change you make is marked with your name, for others to accept or reject.", at: [280, 58], side: "top", box: [250, 59, 60, 44] },
  { k: "accept", n: 2, name: "Accept and Reject", what: "Click in a change, then Accept to keep it or Reject to undo it. Next goes to the next change.", at: [466, 58], side: "top", box: [420, 59, 90, 44] },
  { k: "ins", n: 3, name: "Added words", what: "Underlined, in the person's colour.", at: [24, 179], side: "left", box: [56, 170, 300, 18] },
  { k: "del", n: 4, name: "Removed words", what: "Struck through. Accept takes them out; Reject keeps them.", at: [24, 233], side: "left", box: [56, 224, 300, 18] },
  { k: "bar", n: 5, name: "Change bar", what: "A line in the margin beside every line that has a change.", at: [24, 259], side: "left", box: [28, 248, 8, 22] },
  { k: "comment", n: 6, name: "A comment", what: "A note in the margin, joined to the words it is about. Reply under it, so the answer stays in the same thread.", at: [656, 300], side: "right", box: [436, 268, 214, 86] },
];
export function ReviewFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="This is a copy of Word for Microsoft 365 on the Review tab, showing a colleague's tracked changes and a comment." width={W} height={REV_H} parts={REVIEW_PARTS} focus={focus} label="Tracked changes and a comment" route="elbow">
      <ReviewPicture />
    </Figure>
  );
}

/* ── 4. making a PDF, and opening it in Edge ───────────────────────── */

const EXPORT_H = 300;
export function ExportPicture() {
  const nav = ["Home", "New", "Open", "Info", "Save", "Save As", "Print", "Share", "Export", "Close"];
  return (
    <>
      <div style={abs(0, 0, W, EXPORT_H, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 8, overflow: "hidden" })} />
      <div style={abs(0, 0, 150, EXPORT_H, { background: C.brand, borderRadius: "8px 0 0 8px", padding: "12px 0", color: "#fff", fontSize: 12 })}>
        <div style={{ padding: "0 16px 10px", fontSize: 18 }}>{"←"}</div>
        {nav.map((n) => (
          <div key={n} style={{ padding: "5px 16px", background: n === "Export" ? C.brandDark : undefined, fontWeight: n === "Export" ? 600 : 400 }}>
            {n}
          </div>
        ))}
      </div>
      <div style={abs(170, 14, 300, 30, { fontSize: 22, color: C.text, fontFamily: UI })}>Export</div>
      <div style={abs(170, 62, 460, 76, { border: "1px solid #c8c8c8", borderRadius: 4, display: "flex", gap: 12, padding: "10px 12px", background: "#f5f9ff" })}>
        <span style={{ display: "flex" }}>{WI.pdf(34)}</span>
        <span style={{ fontSize: 11.5, color: C.text }}>
          <b style={{ display: "block", fontWeight: 600, fontSize: 12.5, marginBottom: 3 }}>Create PDF/XPS Document</b>
          Preserves layout, formatting, fonts and images. Content can&apos;t be easily changed. Free viewers are available on the web.
        </span>
      </div>
      <div style={abs(170, 150, 460, 62, { border: "1px solid #e1e1e1", borderRadius: 4, display: "flex", gap: 12, padding: "10px 12px" })}>
        <span style={{ display: "flex" }}>{XI.file(30)}</span>
        <span style={{ fontSize: 11.5, color: C.text }}>
          <b style={{ display: "block", fontWeight: 600, fontSize: 12.5, marginBottom: 3 }}>Change File Type</b>
          Save as a Word Template (*.dotx): a starting point for new documents.
        </span>
      </div>
      <div style={abs(170, 228, 460, 56, { fontSize: 11.5, color: C.text2, lineHeight: 1.5 })}>
        Then in the box that opens: choose the folder, check the File name, and press Publish. Save as type is already PDF.
      </div>
    </>
  );
}
const EXPORT_PARTS: FigPart[] = [
  { k: "file", n: 1, name: "File, Export", what: "File on the ribbon opens this page. Export is near the bottom of the list on the left.", at: [6, 199], side: "left", box: [0, 190, 150, 22] },
  { k: "pdf", n: 2, name: "Create PDF/XPS Document", what: "Makes a PDF copy of the document as it is on screen now, fixes and all. The Word file stays as it was.", at: [656, 100], side: "right", box: [170, 62, 460, 76] },
  { k: "publish", n: 3, name: "Publish", what: "In the box that opens: the right folder, the right name, then Publish. Yes to replace an old PDF of the same name.", at: [656, 250], side: "right", box: [170, 228, 460, 40] },
];
export function ExportFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="This is a copy of the File tab in Word for Microsoft 365, on its Export page." width={W} height={EXPORT_H} parts={EXPORT_PARTS} focus={focus} label="Making a PDF" route="elbow">
      <ExportPicture />
    </Figure>
  );
}

/* Microsoft Edge: a tab, the address bar, and the page. */
const EDGE_H = 360;
function EdgeChrome({ tab, address, H }: { tab: string; address: string; H: number }) {
  return (
    <>
      <div style={abs(0, 0, W, H, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 8, overflow: "hidden" })} />
      <div style={abs(0, 0, W, 36, { background: "#e8e8e8", borderRadius: "8px 8px 0 0" })} />
      <div style={abs(10, 6, 230, 30, { background: "#fff", borderRadius: "7px 7px 0 0", display: "flex", alignItems: "center", gap: 7, padding: "0 10px", fontSize: 11.5, color: C.text, whiteSpace: "nowrap", overflow: "hidden" })}>
        <span style={{ width: 12, height: 14, borderRadius: 2, background: tab.endsWith(".pdf") ? "#c4314b" : "#1f4e79", flex: "none" }} />
        {tab}
        <span style={{ flex: 1 }} />
        <span style={{ color: C.text3 }}>{"✕"}</span>
      </div>
      <span style={abs(246, 12, 20, 20, { color: C.text2, fontSize: 15, lineHeight: "18px", textAlign: "center" })}>+</span>
      <span style={abs(580, 9, 64, 18, { display: "flex", justifyContent: "space-between", color: C.text, fontSize: 13, lineHeight: "18px" })}>
        <span>{"–"}</span>
        <span>{"□"}</span>
        <span>{"✕"}</span>
      </span>
      <div style={abs(0, 36, W, 38, { background: "#fff", borderBottom: "1px solid #e5e5e5", display: "flex", alignItems: "center", gap: 14, padding: "0 12px", fontSize: 14, color: C.text2 })}>
        <span>{"←"}</span>
        <span style={{ color: "#b3b3b3" }}>{"→"}</span>
        <span>{"↻"}</span>
        <span style={{ flex: 1, height: 26, borderRadius: 13, background: "#f1f1f1", fontSize: 11.5, color: C.text, display: "flex", alignItems: "center", padding: "0 14px", whiteSpace: "nowrap", overflow: "hidden" }}>{address}</span>
        <span>{"☆"}</span>
        <span>{"…"}</span>
      </div>
    </>
  );
}

export function EdgePdfPicture() {
  return (
    <>
      <EdgeChrome tab="Kent Bakery price list 2027.pdf" address="file:///C:/Users/Jordan/Documents/Letters/Kent%20Bakery%20price%20list%202027.pdf" H={EDGE_H} />
      <div style={abs(0, 74, W, 30, { background: "#f7f7f7", borderBottom: "1px solid #e5e5e5", display: "flex", alignItems: "center", gap: 16, padding: "0 14px", fontSize: 11.5, color: C.text })}>
        <span>Kent Bakery price list 2027.pdf</span>
        <span style={{ color: C.text3 }}>1 of 1</span>
        <span style={{ flex: 1 }} />
        <span style={{ color: C.text2 }}>Draw &nbsp; Highlight &nbsp; Erase</span>
      </div>
      <div style={abs(0, 104, W, EDGE_H - 104, { background: "#e1e1e1", borderRadius: "0 0 8px 8px" })} />
      <div style={abs(170, 116, 320, EDGE_H - 116, { background: "#fff", boxShadow: "0 1px 4px rgba(0,0,0,.15)" })} />
      {line(200, 130, 260, "Northfield Supplies", { fontWeight: 700, fontSize: 12.5, color: "#1f4e79" })}
      {line(200, 160, 260, "1 December 2026", { fontSize: 9.5 })}
      {line(200, 178, 260, "Our ref: NS/4415", { fontSize: 9.5 })}
      {line(200, 198, 260, "Mr Imran Ahmed, Kent Bakery", { fontSize: 9.5 })}
      {line(200, 222, 260, "Your prices for 2027", { fontFamily: HEAD, fontSize: 12, color: C.accent })}
      {line(200, 244, 270, <>Our new price list starts on <span style={{ background: "#fff4b8" }}>4 January 2027</span>.</>, { fontSize: 9.5 })}
      {line(200, 262, 270, "Your flour, sugar and packaging prices stay the same.", { fontSize: 9.5 })}
    </>
  );
}
const EDGE_PDF_PARTS: FigPart[] = [
  { k: "tab", n: 1, name: "The PDF's name", what: "Edge opens a PDF in a tab of its own, named after the file.", at: [120, 6], side: "top", box: [10, 6, 230, 30] },
  { k: "address", n: 2, name: "Where it is", what: "A file on this computer, not a website: file:/// and the folders it is in.", at: [380, 74], side: "bottom", box: [80, 42, 520, 26] },
  { k: "check", n: 3, name: "Read it as they will", what: "This is exactly what Imran will see. Check the fix is in: 4 January 2027.", at: [490, 253], side: "right", box: [196, 240, 220, 22] },
];
export function EdgePdfFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="This is a copy of Microsoft Edge, the web browser in Windows 11, showing a PDF from this computer." width={W} height={EDGE_H} parts={EDGE_PDF_PARTS} focus={focus} label="A PDF open in Edge" route="elbow">
      <EdgePdfPicture />
    </Figure>
  );
}

/* ── 5. a form, and HR's website ───────────────────────────────────── */

const FORM_H = 400;
export function FormPicture() {
  const cc = (t: string, empty?: boolean): ReactNode => <span style={{ boxShadow: "0 0 0 1px #c6c6c6", background: empty ? "#ececec" : "#f6f6f6", color: empty ? "#6b6b6b" : C.text, padding: "0 2px" }}>{t}</span>;
  const row = (y: number, label: string, v: ReactNode) => (
    <div style={abs(160, y, 340, 22, { display: "grid", gridTemplateColumns: "150px 1fr", border: "1px solid #7a7a7a", borderTop: "none", fontFamily: BODY, fontSize: 10.5, color: C.text, alignItems: "center" })}>
      <span style={{ padding: "0 6px", borderRight: "1px solid #7a7a7a", height: "100%", display: "flex", alignItems: "center" }}>{label}</span>
      <span style={{ padding: "0 6px", whiteSpace: "nowrap" }}>{v}</span>
    </div>
  );
  return (
    <>
      <Chrome file="Holiday request form" tab="home" H={FORM_H} status="Page 1 of 1   56 words" />
      {page(124, 410, FORM_H)}
      {line(160, 124, 330, "Holiday request", { fontFamily: HEAD, fontSize: 20, height: 28, lineHeight: "28px" })}
      {line(160, 156, 330, "Your details", { fontFamily: HEAD, fontSize: 13, color: C.accent })}
      <span style={abs(160, 178, 340, 1, { background: "#7a7a7a" })} />
      {row(178, "Your name", cc("Jordan Miles"))}
      {row(200, "Job title", cc("Click or tap here to enter text.", true))}
      {row(222, "Team", <>{cc("Office")} ▾</>)}
      {line(160, 252, 330, "The holiday", { fontFamily: HEAD, fontSize: 13, color: C.accent })}
      <span style={abs(160, 274, 340, 1, { background: "#7a7a7a" })} />
      {row(274, "First day off", <>{cc("21/12/2026")} ▾</>)}
      {row(296, "Last day off", <>{cc("Click or tap to enter a date.", true)} ▾</>)}
      {row(318, "Working days off", cc("Click or tap here to enter text.", true))}
      {line(160, 350, 330, <>☐ I have checked these dates with my manager.</>, { fontSize: 10.5 })}
    </>
  );
}
const FORM_PARTS: FigPart[] = [
  { k: "box", n: 1, name: "A box to fill in", what: "Click the grey words and type. They go as soon as you start.", at: [536, 211], side: "right", box: [312, 202, 188, 18] },
  { k: "filled", n: 2, name: "Filled in", what: "Your words in place of the grey ones.", at: [536, 189], side: "right", box: [312, 180, 100, 18] },
  { k: "drop", n: 3, name: "A drop-down list", what: "Click it, then choose from the list: Office, Warehouse, Accounts or HR.", at: [536, 233], side: "right", box: [312, 224, 80, 18] },
  { k: "date", n: 4, name: "A date picker", what: "Click the arrow for a calendar, then the day. Use the arrows at the top to change month.", at: [536, 285], side: "right", box: [312, 276, 100, 18] },
  { k: "tick", n: 5, name: "A tick box", what: "Click it once to tick it.", at: [536, 359], side: "right", box: [158, 350, 20, 18] },
];
export function FormFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="This is a copy of Word for Microsoft 365 with HR's holiday form, part filled in." width={W} height={FORM_H} parts={FORM_PARTS} focus={focus} label="A form with boxes to fill in" route="elbow">
      <FormPicture />
    </Figure>
  );
}

const HR_H = 360;
export function HrPicture() {
  return (
    <>
      <EdgeChrome tab="Holiday upload" address="https://hr.northfieldsupplies.example/holiday" H={HR_H} />
      <div style={abs(0, 74, W, 40, { background: "#1f4e79", display: "flex", alignItems: "center", gap: 14, padding: "0 16px", color: "#fff", fontSize: 12 })}>
        <b style={{ fontWeight: 700 }}>Northfield Supplies</b>
        <span style={{ opacity: 0.85 }}>HR</span>
        <span style={{ flex: 1 }} />
        <span>Home</span>
        <span style={{ fontWeight: 600, borderBottom: "2px solid #fff" }}>Holiday</span>
        <span>Payslips</span>
        <span>Jordan Miles</span>
      </div>
      <div style={abs(40, 130, 560, 26, { fontSize: 18, fontWeight: 600, color: C.text })}>Upload a holiday request</div>
      <div style={abs(40, 160, 560, 20, { fontSize: 11.5, color: C.text2 })}>Fill in the holiday request form, save it as a PDF, then upload it here.</div>
      <div style={abs(40, 196, 300, 18, { fontSize: 11.5, fontWeight: 600, color: C.text })}>Completed form</div>
      <div style={abs(40, 216, 120, 28, { border: "1px solid #8a8a8a", borderRadius: 4, background: "#f5f5f5", fontSize: 11.5, color: C.text, display: "grid", placeItems: "center" })}>Choose file</div>
      <div style={abs(170, 222, 300, 18, { fontSize: 11.5, color: C.text })}>Holiday request Jordan Miles.pdf</div>
      <div style={abs(40, 260, 300, 18, { fontSize: 11.5, fontWeight: 600, color: C.text })}>Note for HR (optional)</div>
      <div style={abs(40, 280, 360, 30, { border: "1px solid #8a8a8a", borderRadius: 4 })} />
      <div style={abs(40, 320, 90, 28, { background: "#1f4e79", borderRadius: 4, color: "#fff", fontSize: 12, fontWeight: 600, display: "grid", placeItems: "center" })}>Submit</div>
    </>
  );
}
const HR_PARTS: FigPart[] = [
  { k: "address", n: 1, name: "The HR site", what: "Northfield's own HR website. In Edge, it is in the favourites bar: Northfield HR, or Holiday upload.", at: [380, 74], side: "bottom", box: [80, 42, 520, 26] },
  { k: "choose", n: 2, name: "Choose file", what: "Opens a box like Open in Word: go to the folder and pick the file.", at: [40, 230], side: "left", box: [40, 216, 120, 28] },
  { k: "name", n: 3, name: "The file chosen", what: "Check the name before you submit: it should end .pdf, not .docx.", at: [470, 231], side: "right", box: [168, 220, 300, 22] },
  { k: "submit", n: 4, name: "Submit", what: "Sends it. A Request received page with a reference shows it arrived.", at: [40, 334], side: "left", box: [40, 320, 90, 28] },
];
export function HrFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="This is a copy of Microsoft Edge on Northfield's HR website, with a file chosen to upload. Every company's HR site looks different; the steps are the same." width={W} height={HR_H} parts={HR_PARTS} focus={focus} label="Uploading a form on the HR site" route="elbow">
      <HrPicture />
    </Figure>
  );
}

/* ── a spot-the-button picture for the quick checks ────────────────── */

export type SpotProps = { pick: (id: string) => void; marks: Record<string, "right" | "wrong"> };

/** A row of Word buttons, as on the ribbon, to pick from. */
export function ButtonsSpot({ pick, marks, buttons }: SpotProps & { buttons: { id: string; icon: ReactNode; label: string }[] }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10, width: "min(100%, 560px)", padding: 14, borderRadius: 8, border: "1px solid #e0e0e0", background: "#fff", fontFamily: UI }}>
      {buttons.map((b) => (
        <button key={b.id} type="button" className="dr2-spotbtn" data-mark={marks[b.id]} onClick={() => pick(b.id)} style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 4, minWidth: 92, padding: "10px 12px", fontFamily: UI, fontSize: 13, color: C.text, background: "#fff", border: "1px solid #d1d1d1", borderRadius: 6 }}>
          {b.icon}
          {b.label}
        </button>
      ))}
    </div>
  );
}
export const SPOT = {
  heading1: { id: "heading1", icon: <span style={{ fontFamily: HEAD, fontSize: 16, color: C.accent }}>AaBbCc</span>, label: "Heading 1" },
  bold: { id: "bold", icon: XI.bold(22), label: "Bold" },
  size: { id: "size", icon: <span style={{ fontSize: 15, border: "1px solid #c8c8c8", padding: "0 6px" }}>16</span>, label: "Font size" },
  numbering: { id: "numbering", icon: WI.numbering(24), label: "Numbering" },
  bullets: { id: "bullets", icon: WI.bullets(24), label: "Bullets" },
  track: { id: "track", icon: WI.track(24), label: "Track Changes" },
  acceptAll: { id: "acceptAll", icon: WI.accept(24), label: "Accept All" },
  newComment: { id: "newComment", icon: WI.newComment(24), label: "New Comment" },
  pdf: { id: "pdf", icon: WI.pdf(24), label: "Create PDF/XPS" },
  save: { id: "save", icon: XI.save(24), label: "Save" },
  editor: { id: "editor", icon: WI.editor(24), label: "Editor" },
};
