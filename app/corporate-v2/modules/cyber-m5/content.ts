/* What each outbox item looks like in the real apps: the Outlook draft, the
 * workbook in Excel, the PDF in Edge, the share in OneDrive. Every course
 * word (names, addresses, subjects, bodies, file names, tabs, the hidden
 * table, the redacted paragraph, share settings) is read from the manifest
 * item. What the manifest does not give, and a real app must show, is
 * marked GUESS: file sizes, save times, the visible sheets' cells, the
 * engagement letter's page, the OneDrive list's dates. */

import type { OutboxItem } from "@/app/ai-cleared/engine/types";
import type { ComposeDraft, MailAttachment, MailItem, Recipient } from "@/app/corporate-v2/surfaces/outlook";
import type { XlSheet } from "@/app/corporate-v2/surfaces/excel/Excel";
import { GBP0 } from "@/app/corporate-v2/surfaces/excel/sheet";
import type { PdfPage, ShareState } from "@/app/corporate-v2/surfaces/web";
import {
  addressFor,
  addressesIn,
  audienceIn,
  countIn,
  fileNameIn,
  hasBoxes,
  hiddenTabIn,
  longDate,
  namesIn,
  parseAddress,
  partOf,
  roleIn,
  tabsIn,
  trulyRedacted,
  weekdayIn,
} from "./logic";

export type Ctx = {
  firmName: string;
  learnerName: string;
  domain: string;
  me: Recipient & { name: string };
  /** Set after mount (dates differ between server and browser). */
  now: Date | null;
  fill: (s: string) => string;
};

export type Att = MailAttachment & { kind: "xlsx" | "pdf" | "other" };

const kindOf = (name: string): Att["kind"] => (/[.]xlsx?$/i.test(name) ? "xlsx" : /[.]pdf$/i.test(name) ? "pdf" : "other");

/* GUESS: Outlook always prints a size; the manifest has none. */
function sizeOf(name: string): string {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return kindOf(name) === "pdf" ? `${96 + (h % 140)} KB` : `${16 + (h % 22)} KB`;
}

/* ---------- Outlook ---------- */

/* GUESS: the clients behind "and 37 more". The manifest names three and
 * counts the rest; the +37 on the folded To line opens the whole list
 * (UAT 12-22), so each needs a believable invented address. */
const MORE_CLIENTS = [
  "office@alderleygarage.example", "hello@bramblecafe.example", "accounts@castlegatedental.example", "info@dovecotenurseries.example",
  "admin@elmfieldvets.example", "hello@fernbankyoga.example", "office@greyfriarsbuilders.example", "info@hartwellprinting.example",
  "accounts@ivybridgeopticians.example", "hello@juniperflowers.example", "office@kingsmeadlettings.example", "info@larkhillbakery.example",
  "accounts@millbrookjoinery.example", "hello@northgatecycles.example", "office@oakleafphysio.example", "info@pennywellpharmacy.example",
  "accounts@quarrysidestone.example", "hello@riversidetearooms.example", "office@saltmarshsurveyors.example", "info@thornburyelectrical.example",
  "accounts@upperdalefarm.example", "hello@valleyviewcare.example", "office@westcomberoofing.example", "info@yarrowdesign.example",
  "accounts@ashgrovemotors.example", "hello@beaconhairstudio.example", "office@cobbleyardbrewery.example", "info@driftwoodframes.example",
  "accounts@eastleighplumbing.example", "hello@foxgloveinteriors.example", "office@goldcrestcleaning.example", "info@harbourlightsdeli.example",
  "accounts@ironbridgeautos.example", "hello@kestrelphotography.example", "office@lindenlodge.example", "info@meadowsweetcatering.example",
  "accounts@nettlecombeestates.example",
];

/** The client list behind a "40 clients: ..." line. The three addresses
 * the manifest names come first, then the invented rest, one each. */
export function clientsOf(item: OutboxItem): Recipient[] {
  const p = item.parts.find((x) => countIn(x.value) > 0);
  if (!p) return [];
  const named = addressesIn(p.look?.found ?? "");
  const n = countIn(p.value);
  return Array.from({ length: n }, (_, k) => ({ id: `c${k}`, address: named[k] ?? MORE_CLIENTS[k - named.length] ?? `client${k + 1}@clients.example`, external: true }));
}

function recipientsIn(item: OutboxItem, v: string, ctx: Ctx, external?: boolean): Recipient[] {
  const a = parseAddress(v);
  if (a) return [{ id: a.address, name: a.name, address: a.address, external: !!external }];
  if (countIn(v) > 0) return clientsOf(item);
  return [];
}

/** What a fixed recipient line reads as in the draft. */
function fixedRecipients(item: OutboxItem, fixed: string, ctx: Ctx): Recipient[] {
  if (/your own address/i.test(fixed)) return [{ ...ctx.me, id: "me" }];
  if (countIn(fixed) > 0) return clientsOf(item);
  const name = fixed.split(",")[0].trim();
  return [{ id: `fx-${name}`, name, address: addressFor(name, ctx.domain) }];
}

export function attachmentOf(item: OutboxItem, fixed: boolean): Att | null {
  const p = partOf(item, "file");
  if (!p) return null;
  const name = fileNameIn(fixed && p.fixed ? p.fixed : p.value);
  return { id: `${fixed ? "fx-" : ""}${name}`, name, size: sizeOf(name), kind: kindOf(name) };
}

/** The draft as Outlook shows it: as written, or with every line that has
 * a fix put right (the live player changes every such line, whichever one
 * the learner picked). */
export function draftOf(item: OutboxItem, ctx: Ctx, fixed: boolean): ComposeDraft {
  const line = (id: string): Recipient[] => {
    const p = partOf(item, id);
    if (!p) return [];
    if (fixed && p.fixed) return fixedRecipients(item, p.fixed, ctx);
    return recipientsIn(item, p.value, ctx, p.external);
  };
  const att = attachmentOf(item, fixed);
  return {
    from: ctx.me.address,
    to: line("to"),
    cc: line("cc"),
    bcc: line("bcc"),
    subject: ctx.fill(item.title),
    body: ctx.fill(item.body ?? "").split("\n"),
    attachments: att ? [{ id: att.id, name: att.name, size: att.size }] : [],
  };
}

/* GUESS: when each draft was last saved. Newest first, in manifest order. */
const SAVED = ["11:40", "11:34", "11:27", "11:23", "11:19", "11:12", "11:06"];

export function draftItem(i: number, item: OutboxItem, ctx: Ctx, fixed: boolean): MailItem {
  const d = draftOf(item, ctx, fixed);
  return {
    id: `d${i}`,
    from: { name: ctx.me.name, address: ctx.me.address },
    to: d.to.length ? d.to : d.bcc,
    subject: d.subject,
    time: SAVED[i] ?? "11:00",
    when: SAVED[i] ?? "11:00",
    body: d.body,
    attachments: d.attachments,
  };
}

export function sentItem(i: number, item: OutboxItem, ctx: Ctx, fixed: boolean, at: { time: string; when: string }): MailItem {
  const d = draftOf(item, ctx, fixed);
  return { id: `s${i}`, from: { name: ctx.me.name, address: ctx.me.address }, to: d.to, cc: d.cc, subject: d.subject, time: at.time, when: at.when, body: d.body, attachments: d.attachments };
}

/* ---------- Excel ---------- */

/* GUESS: the cells of the sheets the manifest names but does not fill. The
 * headings are taken from the manifest's own words for each file. */
const SHEET_CELLS: Record<string, XlSheet[]> = {
  "tate": [
    { name: "Summary", widths: [240, 100], rows: [[{ v: "Tate Joinery: workshop project", b: true }], [], ["Cost summary"]] },
    { name: "Costs", widths: [180, 100], rows: [[{ v: "Item", b: true }, { v: "Cost", b: true }]] },
  ],
  /* GUESS: a believable month for a family of four (UAT 12-22: the sheet
   * was empty under its headings). The figures teach nothing; the item is
   * about who it goes to. */
  "lindell": [
    {
      name: "Budget",
      widths: [220, 100],
      rows: [
        [{ v: "Lindell family: draft budget", b: true }, { v: "Per month", b: true, align: "right" }],
        [],
        [{ v: "Income", b: true }],
        ["Salary, Martin (after tax)", { n: 2640, fmt: GBP0 }],
        ["Salary, Ruth (after tax)", { n: 1990, fmt: GBP0 }],
        ["Child Benefit", { n: 180, fmt: GBP0 }],
        [{ v: "Total income", b: true }, { n: 4810, fmt: GBP0, f: "=SUM(B4:B6)", b: true }],
        [],
        [{ v: "Outgoings", b: true }],
        ["Mortgage", { n: 1450, fmt: GBP0 }],
        ["Council tax", { n: 215, fmt: GBP0 }],
        ["Gas and electricity", { n: 190, fmt: GBP0 }],
        ["Food and household", { n: 720, fmt: GBP0 }],
        ["Childcare", { n: 640, fmt: GBP0 }],
        ["Car and fuel", { n: 310, fmt: GBP0 }],
        ["Phone and broadband", { n: 85, fmt: GBP0 }],
        ["Insurance", { n: 95, fmt: GBP0 }],
        [{ v: "Total outgoings", b: true }, { n: 3705, fmt: GBP0, f: "=SUM(B10:B17)", b: true }],
        [],
        [{ v: "Left over", b: true }, { n: 1105, fmt: GBP0, f: "=B7-B18", b: true }],
      ],
    },
  ],
};

/** The workbook behind an xlsx attachment, with its hidden tab (from the
 * manifest's look table) unless the item has been fixed. */
export function workbookOf(item: OutboxItem, fixed: boolean): XlSheet[] {
  const p = partOf(item, "file");
  if (!p) return [];
  const value = fixed && p.fixed ? p.fixed : p.value;
  const key = /tate/i.test(value) ? "tate" : /lindell/i.test(value) ? "lindell" : "";
  const known = SHEET_CELLS[key] ?? [];
  const names = tabsIn(value);
  const sheets: XlSheet[] = names.length
    ? names.map((n) => known.find((s) => s.name === n) ?? { name: n, rows: [] })
    : known.length ? known : [{ name: "Sheet1", rows: [] }];
  const table = p.look?.table;
  const hidden = table ? hiddenTabIn(p.look?.found ?? "") : null;
  if (!fixed && table && hidden) {
    sheets.push({
      name: hidden,
      hidden: true,
      widths: [140, 90, 90],
      rows: [table.columns.map((c) => ({ v: c, b: true })), ...table.rows],
    });
  }
  return sheets;
}

/** The index of the hidden tab, if the workbook has one. */
export const hiddenIndex = (sheets: XlSheet[]) => sheets.findIndex((s) => s.hidden);

/* ---------- PDFs ---------- */

/** The PDF behind a pdf attachment. The incident report is the manifest's
 * preview, word for word, with its black boxes drawn on top (or, once
 * fixed, with the words under them removed). */
export function pdfOf(item: OutboxItem, ctx: Ctx, fixed: boolean): PdfPage[] {
  const p = partOf(item, "file");
  const preview = p?.preview ? ctx.fill(p.preview) : "";
  const to = parseAddress(partOf(item, "to")?.value ?? "");
  if (preview) {
    /* "the incident of 3 November" in the body; "in reception" in the page;
     * "The claims team at Brightwater Insurance" in the look. */
    const date = (item.body ?? "").match(/incident of (\d{1,2} \w+)/)?.[1];
    const insurer = (partOf(item, "to")?.look?.found ?? "").match(/at ([A-Z][\w ]+?Insurance)/)?.[1];
    return [
      {
        blocks: [
          { t: "letterhead", name: ctx.firmName },
          { t: "title", text: "Incident report" },
          {
            t: "kv",
            rows: [
              ...(date ? [["Date of incident", date] as [string, string]] : []),
              ["Location", "Reception"],
              ...(to?.name ? [["Prepared for", insurer ? `${to.name}, ${insurer}` : to.name] as [string, string]] : []),
            ],
          },
          { t: "h", text: "What happened" },
          { t: "p", text: fixed ? trulyRedacted(preview) : preview },
        ],
        footer: ctx.firmName,
      },
    ];
  }
  /* GUESS: the engagement letter's page. The manifest says only that it is
   * the signed final version, dated today, addressed to the client. */
  const look = partOf(item, "to")?.look?.found ?? "";
  const role = look.match(/, ([a-z ]+?) of /i)?.[1];
  const company = look.match(/ of ([A-Z][^:]+?):/)?.[1];
  const today = ctx.now ? ctx.now.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";
  const first = to?.name?.split(" ")[0] ?? "";
  return [
    {
      font: "serif",
      blocks: [
        { t: "letterhead", name: ctx.firmName },
        { t: "p", text: today, align: "right" },
        ...[to?.name, role ? role[0].toUpperCase() + role.slice(1) : "", company].filter((x): x is string => !!x).map((text) => ({ t: "small" as const, text })),
        { t: "gap", size: 1 },
        { t: "title", text: "Engagement letter" },
        { t: "p", text: `Dear ${first},` },
        { t: "p", text: `Thank you for choosing ${ctx.firmName}. This letter sets out the work we will do for ${company ?? "you"}, who will do it, and the terms on which we will act.` },
        { t: "p", text: "Please keep this signed copy for your records." },
        { t: "gap" },
        { t: "sign", name: to?.name ?? "", role: company ? `For ${company}` : undefined },
      ],
      footer: ctx.firmName,
    },
  ];
}

export const pdfHasBoxes = (item: OutboxItem) => hasBoxes(partOf(item, "file")?.preview);

/* ---------- OneDrive ---------- */

export type ShareModel = { itemName: string; itemKind: "file" | "folder"; state: ShareState; directory: { name: string; email: string; external?: boolean }[] };

export function shareOf(item: OutboxItem, ctx: Ctx, fixed: boolean): ShareModel {
  const folder = /[(]folder[)]/i.test(item.title);
  const itemName = ctx.fill(item.title).replace(/\s*[(]folder[)]\s*$/i, "");
  const get = (id: string) => {
    const p = partOf(item, id);
    return p ? (fixed && p.fixed ? p.fixed : p.value) : "";
  };
  const role = roleIn(get("perm"));
  const withLine = partOf(item, "with");
  const one = parseAddress(get("with"));
  const people = one
    ? [{ name: one.name ?? one.address, email: one.address, external: !!withLine?.external }]
    : namesIn(get("with")).map((n) => ({ name: n, email: addressFor(n, ctx.domain), external: false }));
  const ends = get("ends");
  const expires = ends && !/^never$/i.test(ends.trim()) && ctx.now ? (() => {
    const d = weekdayIn(ends, ctx.now!);
    return d ? longDate(d) : null;
  })() : null;
  return {
    itemName,
    itemKind: folder ? "folder" : "file",
    state: {
      people: [{ name: ctx.learnerName, role: "owner" }, ...people.map((p) => ({ name: p.name, email: p.email, external: p.external, role }))],
      link: { audience: audienceIn(get("access")), role: role === "no-download" ? "view" : role, expires },
    },
    directory: people,
  };
}

/** The learner's OneDrive, as the share dialog's page behind. The two
 * shared items and the outbox's attachments, by their manifest names. */
export function oneDriveFiles(items: OutboxItem[], ctx: Ctx, shared: Record<number, boolean>) {
  /* GUESS: the Modified column. */
  const when = ["Today", "Today", "Yesterday", "Yesterday", "2 days ago", "Monday", "Last week"];
  const files: { name: string; kind: "folder" | "pdf" | "docx" | "xlsx"; modified: string; sharing: string }[] = [];
  items.forEach((it, i) => {
    if (it.kind === "share") {
      const s = shareOf(it, ctx, false);
      files.push({ name: s.itemName, kind: s.itemKind === "folder" ? "folder" : /[.]pdf$/i.test(s.itemName) ? "pdf" : /[.]xlsx$/i.test(s.itemName) ? "xlsx" : "docx", modified: when[files.length % when.length], sharing: shared[i] ? "Shared" : "Private" });
    }
  });
  items.forEach((it) => {
    const a = attachmentOf(it, false);
    if (a && a.kind !== "other") files.push({ name: a.name, kind: a.kind, modified: when[files.length % when.length], sharing: "Private" });
  });
  /* folders first, as OneDrive lists them */
  return files.sort((a, b) => (a.kind === "folder" ? 0 : 1) - (b.kind === "folder" ? 0 : 1));
}
