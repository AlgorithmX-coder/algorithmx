"use client";

/* Dev gallery for Copilot in Outlook (O2). The thread is AI Fluent Module 5's
 * finance material (desks/finance.ts SUPPLIER_QUERY): Marion Kettle's chaser
 * from Penrose Office Supplies and the two other emails in the list. Where
 * the course has no words yet (Marion's address, the draft Copilot writes,
 * the summary), the placeholder is marked PLACEHOLDER below: the v2 player
 * passes its own scripted text. Suggested prompts are Microsoft's own, from
 * its support screenshots. Nothing is sent. */

import "@/app/corporate-v2/inbox/inbox.css";
import "@/app/corporate-v2/tools/gallery.css";
import { useEffect, useRef, useState } from "react";
import { Coach, Workstation, type ToolId } from "@/app/corporate-v2/shell/Workstation";
import { Desktop } from "@/app/corporate-v2/inbox/Desktop";
import { FIRM, LEARNER } from "@/app/corporate-v2/inbox/data";
import { OutlookSurface, type ComposeDraft, type CopilotDraft, type CopilotSummary, type MailItem, type Person } from "@/app/corporate-v2/surfaces/outlook";
import { useToolChat } from "@/app/corporate-v2/tools/useToolChat";
import type { ToolMessage } from "@/app/corporate-v2/tools/types";
import { fluentScriptedReply } from "@/app/ai-fluent/engine/scripted";
import { SUPPLIER_QUERY } from "@/app/ai-fluent/desks/finance";
import { FLUENT_MODULE_5 } from "@/app/ai-fluent/manifests/module5";
import { STATES, type StateId } from "./states";

const D = FIRM.domain;
const ME: Person = { name: LEARNER.name, address: LEARNER.address, company: FIRM.name };
const MARION: Person = { name: "Marion Kettle", address: "marion.kettle@penroseofficesupplies.example", external: true, company: "Penrose Office Supplies", department: "Accounts" }; // PLACEHOLDER address
const HELEN: Person = { name: "Helen Okonkwo", address: `helen.okonkwo@${D}`, title: "Finance Director", company: FIRM.name };
const SAM: Person = { name: "Sam Whitlow", address: `sam.whitlow@${D}`, company: FIRM.name };

/* The chaser, as the manifest writes it, one line per paragraph. */
const CHASER = SUPPLIER_QUERY.sections![0].paragraphs[0].text;
const [GREETING, ...REST] = CHASER.split(/(?<=morning\.)\s/);
const [MAIN, SIGN] = REST.join(" ").split(/\s(?=Kind regards,)/);
const SUBJECT = SUPPLIER_QUERY.emails![0].subject;

const INBOX: MailItem[] = [
  {
    id: "penrose",
    from: MARION,
    to: [{ id: "me", name: ME.name, address: ME.address }],
    subject: SUBJECT,
    time: SUPPLIER_QUERY.emails![0].time,
    when: "Thu 04/12/2026 11:02",
    body: [GREETING, MAIN, "Kind regards,", SIGN.replace(/^Kind regards,\s*/, "")],
    unread: true,
  },
  {
    id: "helen",
    from: HELEN,
    to: [{ id: "me", name: ME.name, address: ME.address }],
    subject: SUPPLIER_QUERY.emails![1].subject,
    group: "Earlier this week",
    time: "Tue 16:40", // PLACEHOLDER time
    when: "Tue 02/12/2026 16:40",
    body: [SUPPLIER_QUERY.emails![1].preview],
  },
  {
    id: "sam",
    from: SAM,
    to: [{ id: "me", name: ME.name, address: ME.address }],
    subject: SUPPLIER_QUERY.emails![2].subject,
    group: "Earlier this week",
    time: "Mon 09:12", // PLACEHOLDER time
    when: "Mon 01/12/2026 09:12",
    body: [SUPPLIER_QUERY.emails![2].preview],
  },
];

const REPLY: ComposeDraft = {
  from: ME.address,
  to: [{ id: "mk", name: MARION.name, address: MARION.address, external: true }],
  cc: [],
  bcc: [],
  subject: `RE: ${SUBJECT}`,
  body: [""],
  attachments: [],
};
const NEW_MAIL: ComposeDraft = { from: ME.address, to: [], cc: [], bcc: [], subject: "", body: [""], attachments: [] };

/* Microsoft's own suggested prompts (support screenshots, 2025). */
const DRAFT_SUGGESTIONS = ["Short and friendly message", "Request information", "Give update", "Announcement", "Create newsletter"];
const PANE_SUGGESTIONS = ["Help me write an email", "Draft revised email from existing message", "Find recipients for my email"];

const PRACTISE = (FLUENT_MODULE_5.tracks.finance as unknown as { practise: { turns: { placeholder?: string }[] } }).practise;
const BRIEF_PROMPT = (PRACTISE.turns[0].placeholder ?? "").replace(/…/g, "").trim();

/* PLACEHOLDER: the draft Copilot writes. The player passes its scripted
 * reply; this one only restates the manifest's facts. */
const GENERATED = [
  "Dear Marion,",
  "Thank you for your email about PO-8897. The six operator chairs were never delivered: the carrier returned the consignment to your depot on the 9th after two attempts at the wrong unit number.",
  "Could you let us know a redelivery date? We will pay the invoice as soon as the chairs arrive, and we are keen to keep the account in good standing.",
  "Kind regards,",
  ME.name,
];

/* PLACEHOLDER: Summary by Copilot, restating the chaser. */
const SUMMARY: string[] = [
  "**Marion Kettle** says PO-8897, six operator chairs for £1,540, is unpaid at 38 days, outside the thirty-day terms. [1]",
  "**Marion** asks for payment by Friday or an explanation, otherwise the account will be placed on hold. [1]",
];

export default function CopilotGallery({ initial }: { initial: StateId }) {
  const [state, setState] = useState<StateId>(initial);
  const [log, setLog] = useState("Nothing yet");
  const at = STATES.findIndex((s) => s.id === state);
  useEffect(() => {
    try {
      window.history.replaceState(null, "", `?state=${state}`);
    } catch {
      /* address bar not writable: nothing lost */
    }
  }, [state]);
  return (
    <Workstation
      course="AI FLUENT"
      firm={FIRM.name}
      where="Surfaces · Copilot in Outlook"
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
          <Desktop app="outlook" onApp={() => undefined} badges={{ outlook: 1, teams: 0 }}>
            <Stage key={state} state={state} log={setLog} />
          </Desktop>
        </div>
      </div>
    </Workstation>
  );
}

function startDraft(state: StateId): CopilotDraft | null {
  if (state === "prompt" || state === "new") return { stage: "prompt", prompt: "", suggestions: DRAFT_SUGGESTIONS };
  if (state === "typed") return { stage: "prompt", prompt: BRIEF_PROMPT, tone: "direct", length: "short", suggestions: DRAFT_SUGGESTIONS };
  if (state === "generating") return { stage: "generating", prompt: BRIEF_PROMPT };
  if (state === "draft") return { stage: "draft", prompt: BRIEF_PROMPT, body: GENERATED };
  return null;
}

function Stage({ state, log }: { state: StateId; log: (s: string) => void }) {
  const tool: ToolId = state === "chatgpt" ? "chatgpt" : "copilot";
  const composing = ["help", "prompt", "typed", "generating", "draft", "kept", "new"].includes(state);
  const [compose, setCompose] = useState<ComposeDraft | null>(composing ? (state === "new" ? NEW_MAIL : state === "kept" ? { ...REPLY, body: GENERATED } : REPLY) : null);
  const [cd, setCd] = useState<CopilotDraft | null>(startDraft(state));
  const [summary, setSummary] = useState<CopilotSummary | null>(state === "summary" ? { state: "shown", paragraphs: SUMMARY } : { state: "ready" });
  const [paneOpen, setPaneOpen] = useState(state === "pane" || state === "chat");
  const timer = useRef<number | null>(null);
  useEffect(() => () => void (timer.current && window.clearTimeout(timer.current)), []);

  const chat = useToolChat({
    reply: (p) => fluentScriptedReply(p, 1, "email"),
    onSent: (p) => log(`pane onSend ${JSON.stringify(p)}`),
  });
  const seeded = useRef(false);
  useEffect(() => {
    if (state !== "chat" || seeded.current) return;
    seeded.current = true;
    const reply = fluentScriptedReply(BRIEF_PROMPT + " under 120 words, firm, for the supplier", 1, "email");
    const sentences = reply
      .split(/\n+/)
      .flatMap((l) => l.split(/(?<=[.?!:])\s+(?=[A-Z*\d])/))
      .map((s) => s.replace(/^[-\d.\s]+/, "").replace(/\*\*/g, ""))
      .filter(Boolean);
    const seed: ToolMessage[] = [
      { id: "u1", role: "user", text: BRIEF_PROMPT },
      { id: "a1", role: "assistant", text: reply, sentences, sentenceLayout: "lines" },
    ];
    chat.setMessages(seed);
  }, [state, chat]);

  const generate = (prompt: string) => {
    setCd({ stage: "generating", prompt });
    timer.current = window.setTimeout(() => setCd({ stage: "draft", prompt, body: GENERATED }), 1600);
  };

  return (
    <OutlookSurface
      me={ME}
      module="mail"
      folder="inbox"
      counts={{ inbox: 1 }}
      items={INBOX}
      openId={compose ? null : "penrose"}
      onOpen={(id) => log(`onOpen ${id}`)}
      people={[MARION, HELEN, SAM]}
      compose={compose ? { draft: compose, where: "inline", quoted: compose === NEW_MAIL || state === "new" ? undefined : INBOX[0] } : null}
      composeHandlers={{ onSend: () => log("onSend (nothing is sent)"), onDiscard: () => log("onDiscard"), onPick: (p) => log(`onPick ${JSON.stringify(p)}`) }}
      tool={tool}
      copilot={{
        draft: cd,
        draftHandlers: {
          onOpen: () => {
            log("draft onOpen");
            setCd({ stage: "prompt", prompt: "", suggestions: DRAFT_SUGGESTIONS });
          },
          onClose: () => {
            log("draft onClose");
            setCd(null);
          },
          onPromptChange: (v) => setCd((d) => (d && d.stage === "prompt" ? { ...d, prompt: v } : d)),
          onTone: (t) => {
            log(`draft onTone ${t}`);
            setCd((d) => (d && d.stage === "prompt" ? { ...d, tone: t } : d));
          },
          onLength: (l) => {
            log(`draft onLength ${l}`);
            setCd((d) => (d && d.stage === "prompt" ? { ...d, length: l } : d));
          },
          onGenerate: () => {
            if (cd?.stage === "prompt") {
              log(`draft onGenerate ${JSON.stringify(cd.prompt)}`);
              generate(cd.prompt);
            }
          },
          onKeep: () => {
            log("draft onKeep");
            if (cd?.stage === "draft") setCompose((c) => (c ? { ...c, body: cd.body } : c));
            setCd(null);
          },
          onDiscard: () => {
            log("draft onDiscard");
            setCd(null);
          },
          onRegenerate: () => {
            log("draft onRegenerate");
            if (cd) generate(cd.prompt);
          },
          onRefineChange: (v) => setCd((d) => (d && d.stage === "draft" ? { ...d, refine: v } : d)),
          onAdjust: (a) => {
            log(`draft onAdjust ${JSON.stringify(a)}`);
            if (cd) generate(cd.prompt);
          },
          onFeedback: (up) => log(`draft onFeedback ${up}`),
        },
        summary,
        onSummarize: () => {
          log("onSummarize");
          setSummary({ state: "loading" });
          timer.current = window.setTimeout(() => setSummary({ state: "shown", paragraphs: SUMMARY }), 1400);
        },
        onSummaryClose: () => {
          log("onSummaryClose");
          setSummary({ state: "ready" });
        },
        onCite: (n) => log(`onCite ${n}`),
        onSummaryFeedback: (up) => log(`onSummaryFeedback ${up}`),
        pane: paneOpen
          ? {
              messages: chat.messages,
              draft: chat.draft,
              onDraftChange: chat.setDraft,
              onSend: chat.send,
              canSend: chat.canSend,
              onNewChat: () => {
                log("pane onNewChat");
                chat.newChat();
              },
              suggestions: chat.messages.length ? ["Make it more formal", "Make it shorter"] : PANE_SUGGESTIONS, // first two: PLACEHOLDER chips
              onSuggestion: (s) => {
                log(`pane onSuggestion ${s}`);
                chat.setDraft(s);
              },
              context: compose ? { kind: "draft", label: compose.subject || "Draft" } : { kind: "mail", label: SUBJECT },
              placeholder: compose ? "Describe what you'd like to edit" : undefined,
              onPickSentence: (id, i) => log(`pane onPickSentence ${id} ${i}`),
              onFeedback: (id, up) => log(`pane onFeedback ${id} ${up}`),
            }
          : null,
        onPane: (open) => {
          log(`onPane ${open}`);
          setPaneOpen(open);
        },
      }}
    />
  );
}
