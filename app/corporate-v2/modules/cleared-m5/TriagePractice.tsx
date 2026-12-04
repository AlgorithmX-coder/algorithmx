"use client";

/* AI Cleared Module 5, "Shadow AI and when to ask": the triage practice on
 * v2 (rollout design, section 5). Six things that happened this month, each
 * shown where it happened, at full size on the learner's laptop:
 *
 *   the extension     Edge, its Extensions menu open over the firm's
 *                     everyday web app; the extension's own pop-up opens
 *                     from the menu and reads the page
 *   the draft         the firm's approved tool on the work account
 *   the note-taker    a Teams client call with the bot in the participants
 *   the quarter total personal ChatGPT, free account
 *   the phone photo   the ChatGPT app on the iPhone, centre stage
 *   the public FAQ    the learner's tool on a free account
 *   and the desk's own fifth incident (finance: the bank line in the work
 *   tool; legal: the bundle on a personal account; HR: the reference in a
 *   free tool).
 *
 * The three columns are coach buttons: the real software has no control
 * for "who do I tell". Marking, verdict wording and the reason are the live
 * player's (ClearedPlayer.tsx, the incident screen); see ./logic.ts. Every
 * screen is built from the approved surfaces, imported and not changed. */

import "./triage.css";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { TriageAnswer, TriagePractise } from "@/app/ai-cleared/engine/types";
import { practisesOf, resolveTrack, type PaymentsPractise } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_6 } from "@/app/cyber-awareness/manifests/module6";
import CallArt from "@/app/cyber-awareness/scenes/CallArt";
import type { PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { defaultToolFor } from "@/app/corporate-v2/player/toolChoice";
import { BrowserFrame, TOOLS, type BrowserTab } from "@/app/corporate-v2/shell/Workstation";
import { ToolApp, type ToolMessage, type ToolTier } from "@/app/corporate-v2/tools";
import { ChatGPTPhone } from "@/app/corporate-v2/surfaces/chatgpt-ios";
import { EdgeExtras, ExtensionPopup, FinanceApp, type EdgeExtension, type EdgeFlyout, type FinView } from "@/app/corporate-v2/surfaces/web";
import { Meeting, type CallPerson, type MeetingPanel } from "@/app/corporate-v2/surfaces/teamscall/Meeting";
import { TB_ICON, WinDesk, type TaskbarApp } from "@/app/corporate-v2/surfaces/windows/WinDesk";
import { buildWorld, domainOf } from "@/app/corporate-v2/modules/cyber-m6/data";
import { deskContent, GUESS, isRight, sceneOf, verdictTitle, type Picks, type Scene } from "./logic";

const svg = (s: string) => `data:image/svg+xml;utf8,${encodeURIComponent(s)}`;
/* The finance system's tab icon, as the web surfaces gallery draws it. */
const FIN_ICON = svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><rect width='16' height='16' rx='3' fill='#1f2d3d'/><path d='M5 4v8h6' fill='none' stroke='#fff' stroke-width='1.8'/></svg>");
const FIN_TITLES: Record<FinView["page"], string> = { suppliers: "Suppliers", supplier: "Supplier", orders: "Purchase orders", order: "Purchase order", invoices: "Invoices", run: "Payment run" };

const EXT: EdgeExtension = { ...GUESS.extension, pinned: false };

/* Where the screen opens for each scene, so a scene's state starts fresh
 * each time the learner arrives at its incident. */
type SceneState = {
  fly: EdgeFlyout;
  ext: "idle" | "reading" | "done";
  fin: FinView;
  panel: MeetingPanel;
  captions: boolean;
  left: boolean;
  /* What the learner has typed in the composer; null until they type. */
  draft: string | null;
};
const fresh = (): SceneState => ({ fly: "extensions", ext: "idle", fin: { page: "invoices" }, panel: "people", captions: false, left: false, draft: null });

export default function TriagePractice({ practise, manifest, track, firm, firmName, learnerName, tool, fill: t, setCoach, onComplete, onBack }: PracticeProps<TriagePractise>) {
  const incidents = practise.incidents;
  const total = incidents.length;
  const [at, setAt] = useState(0);
  const [picks, setPicks] = useState<Picks>({});
  const [st, setSt] = useState<SceneState>(fresh);
  const [status, setStatus] = useState<string | null>(null);
  const patch = (p: Partial<SceneState>) => setSt((s) => ({ ...s, ...p }));

  const inc = incidents[at];
  const scene = sceneOf(inc);
  const pick = picks[at];
  const last = at === total - 1;
  const isFinal = !!manifest.final;

  const desk = useMemo(() => deskContent(track), [track]);
  /* "{{firm.approved}} on your work account": the tool the firm's approved
   * list names, as the coach does (the live route's defaultToolFor). The
   * free and personal tools are the learner's own pick. */
  const approved = defaultToolFor(firm);
  /* The firm's finance system, with Cyber Awareness Module 6's suppliers,
   * orders and invoices: the same Ledgerwell the firm uses elsewhere. */
  const world = useMemo(() => {
    const pq = practisesOf(resolveTrack(AWARENESS_MODULE_6, "finance").block).find((p) => p.kind === "payments") as PaymentsPractise;
    return buildWorld(pq, { firmName, learnerName, contactName: firm.contactName, contactRole: firm.contactRole });
  }, [firmName, learnerName, firm.contactName, firm.contactRole]);

  const go = (i: number) => {
    setAt(Math.max(0, Math.min(total - 1, i)));
    setSt(fresh());
    setStatus(null);
  };
  const choose = (id: TriageAnswer) => {
    if (pick !== undefined) return;
    setPicks((p) => ({ ...p, [at]: id }));
  };

  /* ---------- the coach ---------- */

  useEffect(() => {
    const strip = (
      <ol className="cc5-strip" aria-label="This month">
        {incidents.map((x, i) => {
          const state = i === at ? "current" : picks[i] === undefined ? "upcoming" : isRight(x, picks[i]) ? "right" : "wrong";
          const reachable = i === at || picks[i] !== undefined || (i > 0 && picks[i - 1] !== undefined);
          return (
            <li key={i}>
              <button type="button" data-state={state} disabled={!reachable || i === at} aria-current={i === at ? "step" : undefined} title={t(x.title)} onClick={() => go(i)}>
                {i + 1}
              </button>
            </li>
          );
        })}
      </ol>
    );
    const columns = (
      <div className="cc5-cols" role="group" aria-label="Which column?">
        <div className="cv2-label">Which column?</div>
        {practise.columns.map((c) => {
          const state = pick === undefined ? "" : c.id === inc.answer ? "right" : c.id === pick ? "wrong" : "";
          return (
            <button key={c.id} type="button" className="cc5-col" data-state={state} disabled={pick !== undefined} onClick={() => choose(c.id)}>
              <b>{t(c.label)}</b>
              <small>{t(c.desc)}</small>
            </button>
          );
        })}
      </div>
    );
    setCoach({
      eyebrow: `Practise · incident ${at + 1} of ${total}`,
      title: t(inc.title),
      task: pick === undefined ? t(practise.task) : undefined,
      children: (
        <>
          {strip}
          <p className="cv2-p cc5-body">{t(inc.body)}</p>
          {columns}
        </>
      ),
      verdict: pick === undefined ? null : { tone: isRight(inc, pick) ? "ok" : "warn", title: verdictTitle(practise, inc, pick, t), body: <p className="cc5-why">{t(inc.why)}</p> },
      hint: `Incident ${at + 1} of ${total}`,
      back: at > 0 ? () => go(at - 1) : onBack,
      next: {
        label: last ? (isFinal ? "Start the final assessment" : "Continue to Prove") : "Next incident",
        disabled: pick === undefined,
        onClick: () => (last ? onComplete({}) : go(at + 1)),
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, pick, picks, practise, t, setCoach, onComplete, onBack, isFinal]);

  /* ---------- the screen ---------- */

  const initial = (n: string) => n.trim().slice(0, 1).toUpperCase();
  const core = domainOf(firmName).split(".")[0];

  /* The learner's tool in Edge, at a tier. */
  /* Personal Copilot lives at copilot.microsoft.com, not the work address
   * the shell lists; the other three use one address for every tier. */
  const toolTab = (id: typeof tool, tier: ToolTier): BrowserTab =>
    id === "copilot" && tier !== "enterprise"
      ? { id: "tool", title: GUESS.personalCopilotTitle, icon: TOOLS.copilot.logo, url: "https://copilot.microsoft.com/" }
      : { id: "tool", title: TOOLS[id].tabTitle, icon: TOOLS[id].logo, url: TOOLS[id].url };
  const toolWindow = (o: { id: typeof tool; tier: ToolTier; who: string; messages: ToolMessage[]; attachment?: { title: string; kind: string }; draft?: string; recents?: string[] }) => (
    <div className="cc5-edge">
      <BrowserFrame tabs={[toolTab(o.id, o.tier)]} active="tool" initials={initial(o.who)}>
        <ToolApp
          key={`${at}-${o.id}-${o.tier}`}
          tool={o.id}
          tier={o.tier}
          tierDetail
          firmName={firmName}
          learnerName={o.who}
          messages={o.messages}
          draft={st.draft ?? o.draft ?? ""}
          onDraftChange={(v) => patch({ draft: v })}
          onSend={() => {}}
          canSend={false}
          attachment={o.attachment}
          recents={o.recents}
        />
      </BrowserFrame>
    </div>
  );
  const asked = (text: string, reply: string | null): ToolMessage[] => [
    { id: `u${at}`, role: "user", text },
    { id: `a${at}`, role: "assistant", text: reply ?? "", pending: reply === null },
  ];

  let windowEl: ReactNode = null;
  let phone: ReactNode = null;
  let front: "edge" | "teams" | null = "edge";

  const s: Scene | null = scene;
  if (s === "extension") {
    const v = st.fin;
    const path =
      v.page === "supplier" ? `suppliers/${world.suppliers.find((x) => x.id === v.id)?.code ?? ""}` : v.page === "order" ? `orders/${v.id}` : v.page === "run" ? `payment-runs/${world.run.id}` : v.page === "suppliers" && v.query ? `suppliers?q=${encodeURIComponent(v.query)}` : v.page;
    const tab: BrowserTab = { id: "fin", title: `${FIN_TITLES[v.page]} · Ledgerwell`, icon: FIN_ICON, url: `https://${core}.ledgerwell.example/ap/${path}` };
    windowEl = (
      <div className="cc5-edge">
        <EdgeExtras
          extensions={[EXT]}
          open={st.fly}
          onOpen={(f) => patch({ fly: f })}
          onHover={setStatus}
          renderPopup={() => (
            <ExtensionPopup
              ext={EXT}
              pageTitle={tab.title}
              action={GUESS.extAction}
              state={st.ext}
              readingText={GUESS.extReading}
              summaryTitle={GUESS.extSummaryTitle}
              summary={pageSummary(v, world)}
              onRun={() => {
                patch({ ext: "reading" });
                window.setTimeout(() => setSt((x) => (x.ext === "reading" ? { ...x, ext: "done" } : x)), 1400);
              }}
            />
          )}
        >
          <BrowserFrame tabs={[tab]} active="fin" initials={initial(learnerName)} status={status}>
            <FinanceApp
              entity={firmName}
              user={{ name: learnerName, initials: initial(learnerName) }}
              suppliers={world.suppliers}
              orders={world.orders}
              invoices={world.invoices}
              run={world.run}
              view={v}
              onView={(fin) => patch({ fin, ext: "idle" })}
            />
          </BrowserFrame>
        </EdgeExtras>
      </div>
    );
  } else if (s === "draft") {
    windowEl = toolWindow({ id: approved, tier: "enterprise", who: learnerName, messages: asked(desk.clearPrompt, desk.clearReply) });
  } else if (s === "bank") {
    windowEl = toolWindow({ id: approved, tier: "enterprise", who: learnerName, messages: asked(desk.bankPrompt, desk.bankReply) });
  } else if (s === "total") {
    windowEl = toolWindow({ id: "chatgpt", tier: "consumer-free", who: learnerName, messages: asked(GUESS.chartAsk(desk.quarterFigure), null), recents: GUESS.personalRecents });
  } else if (s === "faq") {
    windowEl = toolWindow({ id: tool, tier: "consumer-free", who: learnerName, messages: asked(GUESS.faqAsk, null), recents: GUESS.personalRecents });
  } else if (s === "reference") {
    windowEl = toolWindow({ id: tool, tier: "consumer-free", who: learnerName, messages: asked(desk.referencePrompt, null), recents: GUESS.personalRecents });
  } else if (s === "bundle") {
    windowEl = toolWindow({ id: tool, tier: "consumer-free", who: GUESS.trainee, messages: [], attachment: GUESS.bundleFile(desk.matter), draft: GUESS.bundleAsk, recents: GUESS.personalRecents });
  } else if (s === "notetaker") {
    front = st.left ? null : "teams";
    const client = desk.client;
    const people: CallPerson[] = [
      { id: "client", name: client.name, trust: "external", camera: true, art: <Cam name={client.name} room={0} />, speaking: true },
      { id: "colleague", name: GUESS.colleague, role: "Organiser", camera: true, art: <Cam name={GUESS.colleague} room={1} />, muted: true },
      { id: "bot", name: GUESS.notetaker(GUESS.colleague), trust: "unverified", camera: false, muted: true },
    ];
    windowEl = st.left ? null : (
      <Meeting
        key={at}
        title={client.company || client.name}
        elapsed={GUESS.callElapsed}
        people={people}
        me={{ name: learnerName, camera: false, muted: true }}
        panel={st.panel}
        onPanel={(panel) => patch({ panel })}
        captionsOn={st.captions}
        onCaptions={(captions) => patch({ captions })}
        captions={[]}
        onLeave={() => patch({ left: true })}
      />
    );
  } else if (s === "phone") {
    front = null;
    phone = (
      <div className="cc5-phone">
        <ChatGPTPhone
          key={at}
          learnerName={learnerName}
          tier="consumer-free"
          time={GUESS.clock.time}
          messages={[
            { id: `u${at}`, role: "user", text: GUESS.readOut, photo: GUESS.letterPhoto },
            { id: `a${at}`, role: "assistant", text: "", pending: true },
          ]}
          draft={st.draft ?? ""}
          onDraftChange={(v) => patch({ draft: v })}
          onSend={() => {}}
          canSend={false}
        />
      </div>
    );
  } else {
    windowEl = toolWindow({ id: tool, tier: "consumer-free", who: learnerName, messages: [] });
  }

  const apps: TaskbarApp[] = [
    { id: "explorer", label: "File Explorer", icon: TB_ICON.explorer },
    { id: "edge", label: "Microsoft Edge", icon: TB_ICON.edge, running: true, active: front === "edge" },
    { id: "outlook", label: "Outlook", icon: TB_ICON.outlook, running: true },
    { id: "teams", label: "Microsoft Teams", icon: TB_ICON.teams, running: true, active: front === "teams" },
  ];

  return (
    <div className="cc5" data-scene={s ?? "tool"} data-phone={!!phone}>
      <div className="cc5-desk">
        <WinDesk apps={apps} time={GUESS.clock.time} date={GUESS.clock.date}>
          {windowEl}
        </WinDesk>
      </div>
      {phone && <div className="cc5-dim" />}
      {phone}
    </div>
  );
}

/* A camera on the call: the course's own drawn picture (CallArt), a room
 * each, without its "You" corner (Teams draws your own preview). */
function Cam({ name, room }: { name: string; room: number }) {
  return (
    <span className="cc5-art">
      <CallArt kind="video" name={name} noSelf room={room} label={`${name}'s camera`} />
    </span>
  );
}

/* What the extension says the page holds: the rows the page shows. */
function pageSummary(v: FinView, w: ReturnType<typeof buildWorld>): string[] {
  const name = (id: string) => w.supplierName(id);
  if (v.page === "supplier") {
    const s = w.suppliers.find((x) => x.id === v.id);
    if (!s) return [];
    return [
      [s.name, s.contact && `contact ${s.contact}`, s.phone].filter(Boolean).join(", ") + ".",
      s.bank ? `Bank details: sort code ${s.bank.sortCode}, account ${s.bank.accountNumber}.` : "",
      s.email ? `Email ${s.email}.` : "",
    ].filter(Boolean);
  }
  if (v.page === "orders" || v.page === "order") return w.orders.map((o) => `${o.id}, ${name(o.supplierId)}: ${o.description}, ${o.total}.`);
  if (v.page === "run") return w.run.items.map((r) => `${r.payee}, ${r.amount} to ${r.account}.`);
  if (v.page === "suppliers") return w.suppliers.map((s) => `${s.name}${s.phone ? `, ${s.phone}` : ""}.`);
  return w.invoices.map((i) => `${name(i.supplierId)}: invoice ${i.id} for ${i.amount}${i.due ? `, due ${i.due}` : ""}.`);
}
