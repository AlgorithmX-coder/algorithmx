"use client";

/* Dev gallery for the Outlook and Excel surfaces. Every name, address,
 * subject, body and file comes from the Cyber Awareness manifests
 * (module5 outbox, module6 payments, module8 wrong Sam). Where the content
 * has no value yet (file sizes, sheet figures, a directory address), the
 * placeholder is marked PLACEHOLDER below. Nothing is sent. */

import "@/app/corporate-v2/inbox/inbox.css";
import "@/app/corporate-v2/tools/gallery.css";
import { useState } from "react";
import { Coach, Workstation } from "@/app/corporate-v2/shell/Workstation";
import { Desktop, type DeskApp } from "@/app/corporate-v2/inbox/Desktop";
import { FIRM, LEARNER } from "@/app/corporate-v2/inbox/data";
import { OutlookSurface, matchPeople, type ComposeDraft, type ComposeHandlers, type MailFolder, type MailItem, type Person, type Recipient } from "@/app/corporate-v2/surfaces/outlook";
import { ExcelSurface, type XlSheet } from "@/app/corporate-v2/surfaces/excel/Excel";
import { STATES, type StateId } from "./states";

const D = FIRM.domain;
const ME: Person = { name: LEARNER.name, address: LEARNER.address, company: FIRM.name };

/* ---------- people (module5, module6, module8) ---------- */
/* Addresses inside the firm follow the approved inbox's first.last form. */
const SAM_WHITLOCK: Recipient = { id: "sw", name: "Sam Whitlock", address: "sam.whitlock@harbourlets.example", external: true };
const SAM_FIELDING: Recipient = { id: "sf", name: "Sam Fielding", address: `sam.fielding@${D}` };
const ROWAN: Recipient = { id: "rt", name: "Rowan Tate", address: "rowan@tatejoinery.example", external: true };

const DIRECTORY: Person[] = [
  { name: "Helen Ashworth", address: `helen.ashworth@${D}`, title: "Managing Director", company: FIRM.name },
  { name: "Laura Benn", address: `laura.benn@${D}`, title: "Client Services Director", company: FIRM.name, mobile: "07700 900712" },
  { name: "Tom Hale", address: `tom.hale@${D}`, title: "Finance Director", department: "Finance", company: FIRM.name },
  { name: "Ola", address: `ola@${D}`, department: "Finance", company: FIRM.name },
  { name: "Priya Nair", address: `priya.nair@${D}`, title: FIRM.contactRole, company: FIRM.name },
  { name: "Sam Fielding", address: SAM_FIELDING.address, department: "Finance", company: FIRM.name },
  { name: LEARNER.name, address: LEARNER.address, company: FIRM.name },
];

const SIAN: Person = { name: "Sian Morgan", address: "sian.morgan@harnlininteriors.example", external: true, company: "Hamlin Interiors" };

/* ---------- drafts (module5 outbox) ---------- */
const LINDELL = { id: "lindell", name: "Lindell budget draft.xlsx", size: "18 KB" }; // PLACEHOLDER size
const TATE = { id: "tate", name: "Tate project costs.xlsx", size: "24 KB" }; // PLACEHOLDER size

const WRONG_SAM: ComposeDraft = {
  from: LEARNER.address,
  to: [SAM_WHITLOCK],
  cc: [],
  bcc: [],
  subject: "Budget draft for a second look",
  body: ["Hi Sam, could you give this a quick look before I send it to the Lindells on Friday? Thanks."],
  attachments: [LINDELL],
  savedAt: "11:12",
};

const TYPING: ComposeDraft = {
  ...WRONG_SAM,
  to: [],
  typing: { field: "to", text: "Sam", suggestions: [SAM_WHITLOCK, SAM_FIELDING], active: 0 },
};

/* Three addresses are named in the manifest; the other 37 are counted, not
 * shown, so they are numbered placeholders that never reach the screen. */
const CLIENTS: Recipient[] = [
  { id: "c1", address: "info@ashdownbakery.example", external: true },
  { id: "c2", address: "accounts@birchlanedental.example", external: true },
  { id: "c3", address: "hello@moxleyflorists.example", external: true },
  ...Array.from({ length: 37 }, (_, i) => ({ id: `c${i + 4}`, address: `client${i + 4}@placeholder.example`, external: true })),
];

const MANY: ComposeDraft = {
  from: LEARNER.address,
  to: CLIENTS,
  cc: [],
  bcc: [],
  bccOpen: true,
  subject: "Opening hours over the holidays",
  body: ["Dear all,", `Our office closes at 1pm on 24 December and reopens on 2 January. Season's greetings from everyone at ${FIRM.name}.`],
  attachments: [],
};

const TATE_DRAFT: ComposeDraft = {
  from: LEARNER.address,
  to: [ROWAN],
  cc: [],
  bcc: [],
  subject: "Project cost summary",
  body: ["Hi Rowan, as promised, the cost summary for the workshop project. Any questions, just shout."],
  attachments: [TATE],
};

/* ---------- mail (module8 Sent Items, module6 Hamlin) ---------- */
const SENT: MailItem[] = [
  {
    id: "wrong-sam",
    from: ME,
    to: [{ id: "sp", name: "Sam Patel", address: "sam.patel@hartwellgroup.example", external: true }],
    subject: "Client contact list", // PLACEHOLDER subject
    time: "11:14",
    when: "Thu 03/12/2026 11:14" /* PLACEHOLDER date: the caller sets the course day */,
    body: ["Hi Sam, here is the client contact list for the newsletter."], // PLACEHOLDER body
    attachments: [{ id: "list", name: "Client contact list.xlsx", size: "52 KB" }], // PLACEHOLDER file
  },
];

const INBOX: MailItem[] = [
  {
    id: "hamlin",
    from: SIAN,
    to: [{ id: "me", name: ME.name, address: ME.address }],
    subject: "Re: Office refit, final instalment",
    group: "Yesterday",
    time: "Wed 11:30",
    when: "Wed 02/12/2026 11:30",
    body: [
      "Hi both, thanks for the walk-round yesterday, glad you are happy with the meeting rooms. Please note our updated remittance details for the final instalment, attached. Could you settle it by Thursday so the fitters are not stood down?",
      "Many thanks,",
      "Sian",
    ],
    attachments: [{ id: "hamlin-pdf", name: "Hamlin final instalment.pdf", size: "96 KB" }], // PLACEHOLDER size
    unread: true,
  },
];

/* ---------- the workbook (module5 item 3) ---------- */
const SHEETS: XlSheet[] = [
  {
    name: "Summary",
    widths: [240, 100],
    rows: [[{ v: "Tate Joinery: workshop project", b: true }], [], ["Cost summary"]], // PLACEHOLDER figures not authored
  },
  { name: "Costs", widths: [180, 100], rows: [[{ v: "Item", b: true }, { v: "Cost", b: true }]] }, // PLACEHOLDER rows not authored
  {
    name: "Staff rates",
    hidden: true,
    widths: [140, 90, 90],
    rows: [
      [{ v: "Name", b: true }, { v: "Role", b: true }, { v: "Salary", b: true }],
      ["Ada Example", "Senior", "£40,000"],
      ["Ben Sample", "Junior", "£30,000"],
      ["Cara Specimen", "Trainee", "£25,000"],
    ],
  },
];

export default function SurfacesGallery({ initial }: { initial: StateId }) {
  const [state, setState] = useState<StateId>(initial);
  const [log, setLog] = useState("Nothing yet");
  const at = STATES.findIndex((s) => s.id === state);
  return (
    <Workstation
      course="CYBER AWARENESS"
      firm={FIRM.name}
      where="Surfaces · Outlook and Excel"
      steps={STATES.length}
      at={at}
      exitHref="/dev/corporate-v2"
      coach={
        <Coach eyebrow="Dev gallery" title={STATES[at].label} hint={`${at + 1} of ${STATES.length}`}>
          <div className="gal-seg" role="group" aria-label="State">
            {STATES.map((s) => (
              <button key={s.id} type="button" className={s.id === state ? "on" : ""} onClick={() => setState(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
          <p className="ibc-p" style={{ marginTop: 14 }}>
            <b>Last callback</b>
            <br />
            <code>{log}</code>
          </p>
        </Coach>
      }
    >
      <div className="ibx-screen">
        <div className="ibx-monitor">
          <Stage key={state} state={state} setState={setState} log={(s) => setLog(s)} />
        </div>
      </div>
    </Workstation>
  );
}

function Stage({ state, setState, log }: { state: StateId; setState: (s: StateId) => void; log: (s: string) => void }) {
  const excel = state === "excel" || state === "tabmenu" || state === "unhide" || state === "unhidden";
  const onApp = (a: DeskApp) => {
    if (a === "outlook" && excel) setState("compose");
  };
  return (
    /* Desktop has no Excel button yet: an Excel state passes an app id the
     * taskbar does not know, so neither Outlook nor Teams shows as active. */
    <Desktop app={(excel ? "excel" : "outlook") as DeskApp} onApp={onApp} badges={{ outlook: 1, teams: 0 }}>
      {excel ? <ExcelStage state={state} log={log} /> : <OutlookStage state={state} log={log} />}
    </Desktop>
  );
}

function OutlookStage({ state, log }: { state: StateId; log: (s: string) => void }) {
  const start: ComposeDraft | null =
    state === "compose" || state === "sendmenu" ? WRONG_SAM : state === "suggest" ? TYPING : state === "many" ? MANY : state === "popped" ? TATE_DRAFT : null;
  const [draft, setDraft] = useState<ComposeDraft | null>(start);
  const [folder, setFolder] = useState<MailFolder>(state === "sent" ? "sent" : "inbox");
  const [module, setModule] = useState<"mail" | "people">(state === "people" ? "people" : "mail");
  const [openId, setOpenId] = useState<string | null>(state === "sent" ? "wrong-sam" : state === "card" ? "hamlin" : null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(state === "people" ? `laura.benn@${D}` : null);

  const handlers: ComposeHandlers = {
    onPick: (p) => log(`onPick ${JSON.stringify(p)}`),
    onSuggestion: (field, r) => {
      log(`onSuggestion ${field} ${r.address}`);
      setDraft((d) => (d ? { ...d, typing: undefined, [field]: [...d[field], r] } : d));
    },
    onSend: () => log("onSend (nothing is sent)"),
    onDiscard: () => log("onDiscard"),
    onShowBcc: () => log("onShowBcc"),
    onPopOut: () => log("onPopOut"),
  };

  const items = folder === "sent" ? SENT : folder === "inbox" ? INBOX : [];
  const people = matchPeople(DIRECTORY, query);

  return (
    <OutlookSurface
      me={ME}
      module={module}
      onModule={setModule}
      folder={folder}
      onFolder={(f) => {
        setFolder(f);
        setOpenId(null);
      }}
      counts={{ inbox: 1 }}
      items={items}
      openId={draft && state !== "popped" ? null : openId}
      onOpen={setOpenId}
      people={[SIAN, ...DIRECTORY]}
      initialCard={state === "card" ? { address: SIAN.address, full: true } : null}
      onCard={(a, full) => log(`onCard ${a} ${full ? "full" : "compact"}`)}
      onAttachment={(id) => log(`onAttachment ${id}`)}
      compose={draft ? { draft, where: state === "popped" ? "popped" : "inline", initialMenu: state === "sendmenu", collapseAfter: state === "many" ? 3 : undefined } : null}
      composeHandlers={handlers}
      directory={people}
      query={query}
      onQuery={setQuery}
      selected={selected}
      onSelect={(a) => {
        setSelected(a);
        log(`onSelect ${a}`);
      }}
      onCall={(n, p) => log(`onCall ${n}${p ? ` (${p.name})` : ""}`)}
      onEmail={(p) => log(`onEmail ${p.address}`)}
    />
  );
}

function ExcelStage({ state, log }: { state: StateId; log: (s: string) => void }) {
  const [sheets, setSheets] = useState<XlSheet[]>(() => (state === "unhidden" ? SHEETS.map((s) => ({ ...s, hidden: false })) : SHEETS));
  const [active, setActive] = useState(state === "unhidden" ? 2 : 0);
  return (
    <ExcelSurface
      fileName="Tate project costs.xlsx"
      user={LEARNER.name}
      sheets={sheets}
      active={active}
      onActivate={(i) => {
        setActive(i);
        log(`onActivate ${i}`);
      }}
      onUnhide={(idx) => {
        log(`onUnhide ${JSON.stringify(idx)}`);
        setSheets((ss) => ss.map((s, i) => (idx.includes(i) ? { ...s, hidden: false } : s)));
      }}
      onHide={(i) => {
        log(`onHide ${i}`);
        setSheets((ss) => ss.map((s, j) => (j === i ? { ...s, hidden: true } : s)));
      }}
      initialUi={state === "tabmenu" ? { menuFor: 0 } : state === "unhide" ? { dialog: true } : undefined}
    />
  );
}
