"use client";

/* Cyber Awareness Module 5 practise, "check the outbox", on the v2 player
 * (rollout design, section 5). The seven manifest items wait to go where
 * they really would: five drafts in Outlook, two shares in OneDrive in
 * Edge. Attachments open in their own apps: workbooks in Excel (where the
 * hidden tab is found with the real Unhide), PDFs in Edge's viewer (where
 * selecting across a black box shows the words are still there).
 *
 * The learner either uses the real control (Send in Outlook; Copy link or
 * Share in the share dialog; changing who can open it, the end date or the
 * permission in the dialog), or clicks the line on the screen that is
 * wrong and confirms it with "Fix this" in the coach, since no real app
 * has a "fix this line" button. The marking, the headlines, the summary
 * and its log are the live player's (logic.ts). Every word the course says
 * is in the coach; the apps show only what they would show. */

import "@/app/corporate-v2/inbox/inbox.css";
import "./outbox.css";
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import type { OutboxItem, OutboxPractise } from "@/app/ai-cleared/engine/types";
import type { PracticeCoach, PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { BrowserFrame, type BrowserTab } from "@/app/corporate-v2/shell/Workstation";
import { TB_ICON, WinDesk, type TaskbarApp } from "@/app/corporate-v2/surfaces/windows/WinDesk";
import { OutlookSurface, type ComposeHandlers, type MailFolder, type MailItem, type Person, type RecipientField } from "@/app/corporate-v2/surfaces/outlook";
import { ExcelSurface, type XlSheet } from "@/app/corporate-v2/surfaces/excel/Excel";
import { OneDriveFiles, PdfViewer, ShareDialog, type ShareState } from "@/app/corporate-v2/surfaces/web";
import { PDF_TAB_ICON } from "@/app/corporate-v2/cleared-m2/Documents";
import { applyLine, fixInDialog, shareCopyPick } from "./logic";
import { AppIcon } from "@/app/corporate-v2/inbox/icons";
import { ExcelMark } from "@/app/desk-ready/v2/win11/excel/xlIcons";
import { attachmentOf, draftItem, draftOf, hiddenIndex, oneDriveFiles, pdfHasBoxes, pdfOf, sentItem, shareOf, workbookOf, type Ctx } from "./content";
import { addressFor, bestLabel, countIn, domainOf, headlineFor, listMark, outboxVerdict, partOf, pickLabel, shareChange, TONE, type OutboxPick } from "./logic";

type Desk = "outlook" | "edge" | "excel";

/* The desktop clock, as on the approved inbox desktop. */
const CLOCK = "11:45";
type Look = "pill" | "more" | "open" | "unhide" | "select" | "audience";

const svg = (s: string) => `data:image/svg+xml;utf8,${encodeURIComponent(s)}`;
/* The OneDrive tab icon, as the web surfaces gallery draws it. */
const OD_ICON = svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><path d='M4.2 13h8.3a3 3 0 0 0 .4-6 4 4 0 0 0-7.6-.9A3.5 3.5 0 0 0 4.2 13z' fill='#0f6cbd'/></svg>");

/* How to look closer at a line on the real screen. The words of each look
 * ("Show who this is", "Open it and check every tab") are the manifest's;
 * these say where on the screen that is done, never what is wrong. */
const LOOK_HOW: Record<Look, string> = {
  pill: "Click the name in the To line.",
  more: "Click the + count in the To line.",
  open: "Click the attachment.",
  unhide: "Open the attachment, then right-click a sheet tab, or press and hold it.",
  select: "Open the attachment, then select the words across a black box.",
  audience: "Click who the link works for, under File link settings.",
};

/* Every workbook gets the same how, with or without a hidden tab, so the
 * hint never tells which one has one (UAT 12-22). */
const howFor = (p: OutboxItem["parts"][number], how: Look): Look => (p.id === "file" && how === "open" && /[.]xlsx?\b/i.test(p.value) ? "unhide" : how);

function lookOf(item: OutboxItem, id: string): Look | null {
  const p = partOf(item, id);
  if (!p?.look) return null;
  if (id === "to") return countIn(p.value) > 0 ? "more" : "pill";
  if (id === "access") return "audience";
  if (id === "file") return p.look.table ? "unhide" : p.preview ? "select" : "open";
  return "pill";
}

export default function Outbox({ practise, firm, firmName, learnerName, fill, setCoach, onComplete, onBack }: PracticeProps<OutboxPractise>) {
  const items = practise.items;
  const total = items.length;

  /* ---------- the learner's own mailbox and dates ---------- */
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  const ctx: Ctx = useMemo(() => {
    const domain = domainOf(firmName);
    return { firmName, learnerName, domain, me: { id: "me", name: learnerName, address: addressFor(learnerName.split(" ")[0], domain) }, now, fill };
  }, [firmName, learnerName, now, fill]);
  const names = firm.classNames;

  /* ---------- the practice's state ---------- */
  const [picks, setPicks] = useState<Record<number, OutboxPick>>({});
  const [looked, setLooked] = useState<Record<string, true>>({});
  const [sel, setSel] = useState<{ i: number; part: string } | null>(null);
  const [copied, setCopied] = useState<Record<number, string>>({});
  const [focus, setFocus] = useState<number | null>(null);
  const [summary, setSummary] = useState(false);
  const [sentAt, setSentAt] = useState<Record<number, { time: string; when: string }>>({});

  /* ---------- the apps' state ---------- */
  const [desk, setDesk] = useState<Desk>("outlook");
  const [folder, setFolder] = useState<MailFolder>("drafts");
  const [draftOpen, setDraftOpen] = useState<number | null>(null);
  const [mailOpen, setMailOpen] = useState<string | null>(null);
  const [tabs, setTabs] = useState<string[]>(["onedrive"]);
  const [tab, setTab] = useState("onedrive");
  const [shareOpen, setShareOpen] = useState<number | null>(null);
  /* A faulty share is put right in the dialog and marked on Copy link: the
   * dialog as the learner has it, and a count that reopens it after the
   * coach's "Fix this" changed it (with the calendar open, for the date). */
  const [shareNow, setShareNow] = useState<Record<number, ShareState>>({});
  const [shareSeed, setShareSeed] = useState<{ n: number; calendar: boolean; i: number; part: string } | null>(null);
  const [book, setBook] = useState<number | null>(null);
  const [books, setBooks] = useState<Record<number, XlSheet[]>>({});
  const [sheet, setSheet] = useState(0);

  const faultOf = (i: number) => items[i].fault ?? [];
  const fixedOn = (i: number) => !!picks[i] && faultOf(i).length > 0;
  const awayOn = (i: number) => items[i].kind === "email" && picks[i]?.act === "send" && !faultOf(i).length;
  const label = useCallback((i: number) => (id: string) => fill(partOf(items[i], id)?.label ?? id), [items, fill]);

  /* ---------- what the learner does ---------- */
  const look = useCallback((i: number, id: string) => setLooked((l) => (l[`${i}:${id}`] ? l : { ...l, [`${i}:${id}`]: true })), []);
  const point = useCallback(
    (i: number, id: string) => {
      if (picks[i] || !partOf(items[i], id)) return;
      setFocus(i);
      setSummary(false);
      setSel((s) => (s && s.i === i && s.part === id ? s : { i, part: id }));
    },
    [picks, items],
  );
  const decide = (i: number, pk: OutboxPick) => {
    if (picks[i]) return;
    if (pk.act === "fix" && !partOf(items[i], pk.part)) return;
    setPicks((p) => ({ ...p, [i]: pk }));
    setSel(null);
    setFocus(i);
    setSummary(false);
    if (items[i].kind === "email" && pk.act === "send" && !faultOf(i).length) {
      /* Sent: it leaves Drafts for Sent Items, and the reading pane empties. */
      /* Sent at the desktop clock's time. */
      const d = new Date();
      setSentAt((s) => ({ ...s, [i]: { time: CLOCK, when: `${d.toLocaleDateString("en-GB", { weekday: "short" })} ${d.toLocaleDateString("en-GB")} ${CLOCK}` } }));
      if (draftOpen === i) setDraftOpen(null);
    }
    if (fixedOn(i) || pk.act === "fix") setSheet(0);
  };

  /* Open an item in its own app, as the coach list does. */
  const show = (i: number) => {
    setFocus(i);
    setSummary(false);
    setSel(null);
    if (items[i].kind === "email") {
      setDesk("outlook");
      if (awayOn(i)) {
        setFolder("sent");
        setDraftOpen(null);
        setMailOpen(`s${i}`);
      } else {
        setFolder("drafts");
        setDraftOpen(i);
        setMailOpen(null);
      }
    } else {
      setDesk("edge");
      setTab("onedrive");
      setShareOpen(i);
    }
  };

  const openAttachment = (i: number) => {
    const a = attachmentOf(items[i], fixedOn(i));
    if (!a) return;
    setFocus(i);
    if (lookOf(items[i], "file") === "open") look(i, "file");
    if (a.kind === "xlsx") {
      setBook(i);
      setSheet(0);
      setDesk("excel");
    } else if (a.kind === "pdf") {
      const id = `pdf:${i}`;
      setTabs((t) => (t.includes(id) ? t : [...t, id]));
      setTab(id);
      setDesk("edge");
    }
  };

  /* ---------- Outlook ---------- */
  const drafts = items.map((it, i) => ({ it, i })).filter(({ it, i }) => it.kind === "email" && !awayOn(i));
  const sentList = items.map((it, i) => ({ it, i })).filter(({ i }) => awayOn(i) && sentAt[i]);
  const mailItems: MailItem[] =
    folder === "drafts"
      ? drafts.map(({ it, i }) => draftItem(i, it, ctx, fixedOn(i)))
      : folder === "sent"
        ? sentList.map(({ it, i }) => sentItem(i, it, ctx, false, sentAt[i])).reverse()
        : [];
  const people: Person[] = sentList.flatMap(({ it, i }) => draftOf(it, ctx, fixedOn(i)).to.map((r) => ({ name: r.name ?? r.address, address: r.address, external: r.external })));

  const fieldPart = (f: RecipientField) => (f === "to" ? "to" : f === "bcc" ? "bcc" : "cc");
  const composeHandlers: ComposeHandlers = {
    onPick: (p) => {
      const i = draftOpen;
      if (i === null) return;
      if (p.kind === "attachment") {
        /* The chip's × points at the attachment line; the chip opens it. */
        if (p.part === "remove") point(i, "file");
        else openAttachment(i);
        return;
      }
      if (p.kind === "more") {
        /* The +N on a folded line opens the whole list, as Outlook does
         * (UAT 12-22), and points at that line. */
        const id = fieldPart(p.field);
        if (lookOf(items[i], id) === "more" && !picks[i]) look(i, id);
        point(i, id);
        return;
      }
      if (p.kind === "recipient" || p.kind === "field") {
        const id = fieldPart(p.field);
        if (picks[i] || !partOf(items[i], id)) return;
        if (lookOf(items[i], id) === "pill" || lookOf(items[i], id) === "more") look(i, id);
        point(i, id);
      }
    },
    onShowBcc: () => draftOpen !== null && point(draftOpen, "bcc"),
    onSend: () => draftOpen !== null && decide(draftOpen, { act: "send" }),
  };
  /* ---------- the share dialog ---------- */
  const shareModel = shareOpen !== null && now ? shareOf(items[shareOpen], ctx, fixedOn(shareOpen)) : null;
  const shareStart = useRef<ShareState | null>(null);
  shareStart.current = shareModel?.state ?? null;
  const onShareChange = (st: ShareState) => {
    const i = shareOpen;
    if (i === null || picks[i] || !shareStart.current) return;
    if (fixInDialog(items[i])) {
      setShareNow((m) => ({ ...m, [i]: st }));
      return;
    }
    const part = shareChange(shareStart.current, st);
    if (part && partOf(items[i], part)) decide(i, { act: "fix", part });
  };
  /* Copy link (or Share to someone) is the moment a share goes. */
  const onShareGo = (st: ShareState) => {
    const i = shareOpen;
    if (i === null || picks[i]) return;
    if (!fixInDialog(items[i]) || !shareStart.current) return decide(i, { act: "send" });
    setShareNow((m) => ({ ...m, [i]: st }));
    decide(i, shareCopyPick(items[i], shareStart.current, st));
  };
  /* The coach's "Fix this" on a faulty share line puts it right in the
   * dialog (or opens the calendar for the date) rather than marking it. */
  const fixLine = (i: number, part: string) => {
    const it = items[i];
    if (it.kind === "share" && fixInDialog(it) && (it.fault ?? []).includes(part) && shareModel && shareOpen === i) {
      const { state, calendar } = applyLine(it, part, shareNow[i] ?? shareModel.state);
      setShareNow((m) => ({ ...m, [i]: state }));
      setShareSeed((z) => ({ n: (z?.n ?? 0) + 1, calendar, i, part }));
      setSel(null);
      return;
    }
    decide(i, { act: "fix", part });
  };
  const shareCapture = (e: MouseEvent) => {
    const i = shareOpen;
    if (i === null || picks[i]) return;
    const t = e.target as HTMLElement;
    if (t.closest(".shr-menu")) return;
    if (t.closest(".shr-role")) point(i, "perm");
    else if (t.closest(".shr-linkrow")) {
      if (lookOf(items[i], "access") === "audience") look(i, "access");
      point(i, "access");
    } else if (t.closest(".shr-expiry")) point(i, "ends");
    else if (t.closest(".shr-row") && !t.closest(".shr-row")?.querySelector(".shr-owner")) point(i, "with");
  };

  /* ---------- the PDF ---------- */
  const pdfAt = tab.startsWith("pdf:") ? Number(tab.slice(4)) : null;
  const found = useCallback(
    (i: number) => {
      if (lookOf(items[i], "file") !== "select") return;
      look(i, "file");
      point(i, "file");
    },
    [items, look, point],
  );
  const onSelection = useCallback(
    (text: string, covered: boolean) => {
      if (pdfAt !== null && covered && text.trim()) found(pdfAt);
    },
    [pdfAt, found],
  );
  const onCopy = (text: string, covered: string[]) => {
    if (pdfAt === null) return;
    setCopied((c) => ({ ...c, [pdfAt]: text.replace(/\s+/g, " ").trim() }));
    if (covered.some((w) => w.trim())) found(pdfAt);
  };
  const pdfCapture = (e: MouseEvent) => {
    if (pdfAt !== null && (e.target as HTMLElement).closest(".pdx-red")) found(pdfAt);
  };

  /* ---------- Excel ---------- */
  const sheetsOf = (i: number) => (fixedOn(i) ? workbookOf(items[i], true) : books[i] ?? workbookOf(items[i], false));
  const xlSheets = book !== null ? sheetsOf(book) : [];
  const onUnhide = (idx: number[]) => {
    const i = book;
    if (i === null) return;
    const base = sheetsOf(i);
    const h = hiddenIndex(base);
    setBooks((b) => ({ ...b, [i]: base.map((s, k) => (idx.includes(k) ? { ...s, hidden: false } : s)) }));
    if (h >= 0 && idx.includes(h) && lookOf(items[i], "file") === "unhide") {
      look(i, "file");
      point(i, "file");
    }
  };
  const onHide = (k: number) => {
    const i = book;
    if (i === null) return;
    const base = sheetsOf(i);
    setBooks((b) => ({ ...b, [i]: base.map((s, j) => (j === k ? { ...s, hidden: true } : s)) }));
    const first = base.findIndex((s, j) => j !== k && !s.hidden);
    setSheet(first < 0 ? 0 : first);
  };

  /* ---------- the coach ---------- */
  const doneCount = Object.keys(picks).length;
  const nextUndone = (() => {
    const from = focus ?? -1;
    for (let k = 1; k <= total; k++) {
      const j = (from + k) % total;
      if (!picks[j]) return j;
    }
    return null;
  })();
  const rightOn = (i: number) => !!picks[i] && outboxVerdict(items[i], picks[i]) === "right";

  const list = (
    <div className="ibc-list">
      {(["email", "share"] as const).map((kind) => {
        const rows = items.map((it, i) => ({ it, i })).filter(({ it }) => it.kind === kind);
        if (!rows.length) return null;
        return (
          <div key={kind} className="ibc-group">
            <div className="ibc-group-head">
              {kind === "email" ? <AppIcon app="outlook" s={14} /> : <img src={OD_ICON} width={14} height={14} alt="" />}
              {kind === "email" ? "Outlook · Drafts" : "OneDrive · Share"}
              <span>{rows.length}</span>
            </div>
            <ul className="cv2-list">
              {rows.map(({ it, i }) => (
                <li key={i} className={listMark(it, picks[i], focus === i && !summary)}>
                  <button type="button" className="ibc-row" onClick={() => show(i)}>
                    <span className="ibc-row-from">{fill(it.title)}</span>
                    <span className="ibc-row-time">{i + 1}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );

  const lookBlock = (i: number, after: boolean): ReactNode => {
    const it = items[i];
    const rows = it.parts.filter((p) => p.look);
    if (!rows.length) return null;
    return (
      <div className="cm5-looks">
        <span className="cv2-label">{after ? "Behind each line" : "Look closer"}</span>
        <ul>
          {rows.map((p) => {
            const seen = after || !!looked[`${i}:${p.id}`];
            const how = lookOf(it, p.id);
            return (
              <li key={p.id} data-seen={seen}>
                <span className="cm5-look-k">
                  {fill(p.label)} · {fill(p.look!.action)}
                </span>
                {seen ? (
                  <>
                    <span className="cm5-look-v">{fill(after ? p.look!.found : p.look!.seen ?? p.look!.found)}</span>
                    {p.look!.table && after && (
                      <table className="cm5-table">
                        <thead>
                          <tr>{p.look!.table.columns.map((c, k) => <th key={k} scope="col">{fill(c)}</th>)}</tr>
                        </thead>
                        <tbody>
                          {p.look!.table.rows.map((r, k) => (
                            <tr key={k}>{r.map((c, n) => <td key={n}>{fill(c)}</td>)}</tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                    {p.id === "file" && copied[i] && how === "select" && <q className="cm5-copied">{copied[i]}</q>}
                  </>
                ) : (
                  how && <span className="cm5-look-how">{LOOK_HOW[howFor(p, how)]}</span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    );
  };

  const meantBlock = (i: number) => {
    const it = items[i];
    return (
      <div className="cm5-meant">
        <span className="cv2-label">What you meant to do</span>
        <p className="cv2-p">{fill(it.meant)}</p>
        {it.cls && (
          <span className="cm5-cls" data-cls={it.cls}>
            Label <b>{names[it.cls]}</b>
          </span>
        )}
      </div>
    );
  };

  const HOW: Record<OutboxItem["kind"], ReactNode> = {
    email: (
      <>
        Check it against what you meant. If a line is wrong, click it on the screen (a name, the To or Bcc line, or the attachment&rsquo;s <span className="ibc-ctl">&times;</span>), then press <span className="ibc-ctl">Fix this</span> here. If it is all right, press <span className="ibc-ctl">Send</span>.
      </>
    ),
    share: (
      <>
        Check it against what you meant: who it is shared with, who the link works for, and when access ends (the <span className="ibc-ctl">Sharing settings</span> button). If a line is wrong, put it right in the dialog, or click it and press <span className="ibc-ctl">Fix this</span> here. When it is right, press <span className="ibc-ctl">Copy link</span>.
      </>
    ),
  };

  let coach: PracticeCoach;
  const f = focus !== null ? focus : null;
  if (summary) {
    const faulty = items.filter((x) => x.fault?.length).length;
    const right = items.filter((_, i) => rightOn(i)).length;
    coach = {
      eyebrow: "Practise · check the outbox",
      title: "That was your outbox.",
      children: (
        <>
          <p className="cv2-p">
            <b>
              {right} of {total}
            </b>{" "}
            called right. {faulty} needed fixing before they went. The habit underneath every one: read it as the person receiving it will, before you press Send.
          </p>
          <ol className="cm5-log">
            {items.map((x, i) => {
              const ok = rightOn(i);
              return (
                <li key={i} data-ok={ok}>
                  <span className="cm5-log-n">
                    {i + 1} · {x.kind === "share" ? "Share" : "Email"}
                  </span>
                  <span className="cm5-log-t">
                    {fill(x.title)}
                    <small>{fill(x.meant)}</small>
                  </span>
                  <span className="cm5-log-c">
                    <span>
                      You: <b>{picks[i] ? pickLabel(x, picks[i], label(i)) : "-"}</b>
                    </span>
                    {!ok && (
                      <span>
                        Best: <b>{bestLabel(x, label(i))}</b>
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ol>
        </>
      ),
      back: () => show(total - 1),
      next: { label: "Continue to Prove", onClick: () => onComplete({}) },
    };
  } else if (f !== null) {
    const it = items[f];
    const pk = picks[f];
    const where = it.kind === "share" ? "OneDrive" : "Outlook";
    const back = f > 0 ? () => show(f - 1) : onBack;
    if (!pk) {
      const s = sel && sel.i === f ? sel : null;
      const p = s ? partOf(it, s.part) : null;
      coach = {
        eyebrow: `Practise · ${where}`,
        title: fill(it.title),
        task: HOW[it.kind],
        children: (
          <>
            {meantBlock(f)}
            {lookBlock(f, false)}
            {shareSeed && shareSeed.i === f && !p && (
              <p className="cv2-p cm5-primed" aria-live="polite">
                {shareSeed.calendar ? (
                  <>Pick the day access ends on the calendar, then press <span className="ibc-ctl">Apply</span>. When the rest is right too, press <span className="ibc-ctl">Copy link</span>.</>
                ) : (
                  <>
                    <b>{fill(partOf(it, shareSeed.part)?.label ?? "")}</b> is put right in the dialog. When the rest is right too, press <span className="ibc-ctl">Copy link</span>.
                  </>
                )}
              </p>
            )}
            {p && (
              <div className="cm5-sel" aria-live="polite">
                <span className="cv2-label">The line you picked</span>
                <p className="cv2-p">
                  <b>{fill(p.label)}:</b> {fill(p.value)}
                  {p.external && <span className="cm5-ext">External</span>}
                </p>
                <button type="button" className="cv2-btn pri" onClick={() => fixLine(f, p.id)}>
                  Fix this
                </button>
              </div>
            )}
            {list}
          </>
        ),
        hint: `${f + 1} of ${total}`,
        back,
        next: { label: items.some((_, j) => j !== f && !picks[j]) ? "Next in the outbox" : "See what went out", onClick: () => {}, disabled: true },
      };
    } else {
      const v = outboxVerdict(it, pk);
      const fault = it.fault ?? [];
      const changed = fault.length ? it.parts.filter((p) => p.fixed !== undefined) : [];
      /* Put right in the dialog: the date is the one the learner picked. */
      const own = v === "right" && fixInDialog(it) ? shareNow[f] : undefined;
      coach = {
        eyebrow: `Practise · ${where}`,
        title: fill(it.title),
        /* The verdict leads the coach (as in the inbox showpiece), so it
         * is read before the details under it. */
        children: (
          <>
            <p className="ibc-done">You: {pickLabel(it, pk, label(f))}</p>
            <div className={`cv2-fb ${TONE[v]}`} role="status" aria-live="polite">
              <b className="h">{headlineFor(it, v, label(f), pk.act === "fix" ? pk.missed : undefined)}</b>
              <p className="cv2-p">{fill(it.why)}</p>
              {changed.length > 0 && (
                <ul className="cm5-now">
                  {changed.map((p) => (
                    <li key={p.id}>
                      <span>{fill(p.label)}, now</span>
                      {p.id === "ends" && own && own.link.expires ? own.link.expires : fill(p.fixed!)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {meantBlock(f)}
            {lookBlock(f, true)}
            {list}
          </>
        ),
        hint: `${f + 1} of ${total}`,
        back,
        next:
          nextUndone !== null
            ? { label: "Next in the outbox", onClick: () => show(nextUndone) }
            : { label: "See what went out", onClick: () => { setSummary(true); setFocus(null); } },
      };
    }
  } else {
    coach = {
      eyebrow: "Practise · check the outbox",
      title: "Your outbox",
      task: fill(practise.task),
      children: (
        <>
          {practise.scene && <p className="cv2-p">{fill(practise.scene)}</p>}
          {list}
        </>
      ),
      hint: `${doneCount} of ${total}`,
      back: onBack,
      next: doneCount === total ? { label: "See what went out", onClick: () => setSummary(true) } : { label: "Start with the first", onClick: () => show(nextUndone ?? 0) },
    };
  }

  /* The coach changes only when what it says changes. */
  const coachKey = JSON.stringify({ picks, looked, sel, copied, focus, summary, now: !!now, shareSeed });
  const coachRef = useRef(coach);
  coachRef.current = coach;
  useEffect(() => {
    setCoach(coachRef.current);
    const el = document.querySelector(".cv2-coach-scroll");
    if (el) el.scrollTop = 0;
    /* A picked line's "Fix this" can sit below the coach's fold on a laptop. */
    const t = window.setTimeout(() => {
      document.querySelector(".cm5-sel")?.scrollIntoView({ block: "nearest" });
    }, 80);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coachKey, fill, setCoach]);

  /* ---------- the screen ---------- */
  const apps: TaskbarApp[] = [
    { id: "explorer", label: "File Explorer", icon: TB_ICON.explorer },
    { id: "edge", label: "Microsoft Edge", icon: TB_ICON.edge, running: true, active: desk === "edge", onClick: () => setDesk("edge") },
    { id: "outlook", label: "Outlook", icon: TB_ICON.outlook, running: true, active: desk === "outlook", onClick: () => setDesk("outlook") },
    { id: "teams", label: "Microsoft Teams", icon: TB_ICON.teams, running: true },
    ...(book !== null ? [{ id: "excel", label: "Excel", icon: <ExcelMark size={24} />, running: true, active: desk === "excel", onClick: () => setDesk("excel") }] : []),
  ];

  const first = learnerName.split(" ")[0];
  const tenant = ctx.domain.split(".")[0];
  const edgeTabs: BrowserTab[] = tabs.map((id) => {
    if (id === "onedrive") return { id, title: "My files - OneDrive", icon: OD_ICON, url: `https://${tenant}-my.sharepoint.com/personal/${first.toLowerCase()}_${ctx.domain.replace(/[.]/g, "_")}/_layouts/15/onedrive.aspx` };
    const i = Number(id.slice(4));
    const name = attachmentOf(items[i], fixedOn(i))?.name ?? "";
    return { id, title: name, icon: PDF_TAB_ICON, url: `file:///C:/Users/${first}/Downloads/${encodeURIComponent(name)}` };
  });
  const shared = Object.fromEntries(items.map((it, i) => [i, it.kind === "share" && picks[i]?.act === "send"]));
  /* A share put right in the dialog shows as the learner left it, not
   * fixed for them; a seed from "Fix this" holds only until it is marked. */
  const ownShare = shareOpen !== null && fixInDialog(items[shareOpen]) && (!picks[shareOpen] || rightOn(shareOpen)) ? shareNow[shareOpen] : undefined;
  const seedHere = shareOpen !== null && !picks[shareOpen] && shareSeed?.i === shareOpen ? shareSeed : null;

  let win: ReactNode;
  if (desk === "excel" && book !== null) {
    win = (
      <ExcelSurface
        key={`${book}:${fixedOn(book)}`}
        fileName={attachmentOf(items[book], fixedOn(book))?.name ?? ""}
        user={learnerName}
        sheets={xlSheets}
        active={Math.min(sheet, xlSheets.length - 1)}
        onActivate={setSheet}
        onUnhide={onUnhide}
        onHide={onHide}
        onMinimise={() => setDesk("outlook")}
        onClose={() => {
          setDesk("outlook");
          setBook(null);
        }}
      />
    );
  } else if (desk === "edge") {
    const files = oneDriveFiles(items, ctx, shared);
    win = (
      <div className="cm5-edge">
        <BrowserFrame
          tabs={edgeTabs}
          active={tab}
          onTab={setTab}
          initials={first.slice(0, 1).toUpperCase()}
          onCloseTab={(id) => {
            if (id === "onedrive") return;
            setTabs((t) => t.filter((x) => x !== id));
            if (tab === id) setTab("onedrive");
          }}
        >
          {pdfAt !== null ? (
            <div className="cm5-fill" onMouseUpCapture={pdfCapture}>
              <PdfViewer
                key={`${pdfAt}:${fixedOn(pdfAt)}`}
                fileName={attachmentOf(items[pdfAt], fixedOn(pdfAt))?.name ?? ""}
                pages={pdfOf(items[pdfAt], ctx, fixedOn(pdfAt))}
                onCopy={onCopy}
                onSelectionChange={pdfHasBoxes(items[pdfAt]) ? onSelection : undefined}
              />
            </div>
          ) : shareModel && shareOpen !== null ? (
            <div className="cm5-fill" onClickCapture={shareCapture}>
              <ShareDialog
                key={`${shareOpen}:${picks[shareOpen]?.act === "fix" || fixedOn(shareOpen) ? "fx" : "o"}:${shareSeed?.i === shareOpen ? shareSeed.n : 0}`}
                itemName={shareModel.itemName}
                itemKind={shareModel.itemKind}
                orgName={firmName}
                initial={ownShare ?? shareModel.state}
                initialView={seedHere?.calendar ? "link-settings" : "share"}
                initialCalendar={!!seedHere?.calendar}
                directory={shareModel.directory}
                onChange={onShareChange}
                onCopyLink={onShareGo}
                onShare={onShareGo}
                onClose={() => setShareOpen(null)}
              >
                <OneDriveFiles owner="Me" initials={first.slice(0, 1).toUpperCase()} files={files} selected={shareModel.itemName} />
              </ShareDialog>
            </div>
          ) : (
            <OneDriveFiles owner="Me" initials={first.slice(0, 1).toUpperCase()} files={files} />
          )}
        </BrowserFrame>
      </div>
    );
  } else {
    const compose = draftOpen !== null && folder === "drafts" ? { draft: draftOf(items[draftOpen], ctx, fixedOn(draftOpen)), where: "inline" as const, collapseAfter: 3, expandMore: true } : null;
    win = (
      <div className="cm5-fill">
        <OutlookSurface
          key={`ol:${draftOpen ?? "-"}:${draftOpen !== null && fixedOn(draftOpen)}`}
          me={{ name: ctx.me.name, address: ctx.me.address, company: firmName }}
          module="mail"
          folder={folder}
          onFolder={(fd) => {
            setFolder(fd);
            setDraftOpen(null);
            setMailOpen(null);
          }}
          counts={{ drafts: drafts.length }}
          items={mailItems}
          openId={compose ? null : mailOpen}
          onOpen={(id) => {
            const i = Number(id.slice(1));
            if (id.startsWith("d")) {
              setDraftOpen(i);
              setMailOpen(null);
            } else setMailOpen(id);
            setFocus(i);
            setSummary(false);
            setSel(null);
          }}
          people={people}
          compose={compose}
          composeHandlers={composeHandlers}
        />
      </div>
    );
  }

  return (
    <div className="ibx-screen cm5">
      <div className="ibx-monitor">
        <WinDesk apps={apps} time={CLOCK} date={now ? now.toLocaleDateString("en-GB") : ""}>
          {win}
        </WinDesk>
      </div>
    </div>
  );
}
