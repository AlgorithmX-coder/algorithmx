"use client";

/* AI Cleared Module 3, "Your firm's approved tools": the `situations`
 * practice on the v2 player (rollout design, section 5). Ten situations,
 * one at a time, each shown where it happens at full size:
 *
 *  - the AI tool in Edge, in the stated tier, for 1, 2, 3, 6, 7 and 10
 *    (a situation about "{{firm.approved}}" shows the tool the filled line
 *    names, on the work account, so the line and the window agree);
 *  - 4: ChatGPT on the learner's own iPhone, the contract photographed;
 *  - 5: the firm's case system in Edge with the extension's pop-up over it;
 *  - 8: a supplier's portal with its own assistant;
 *  - 9: Outlook, the work email being forwarded to a personal Gmail.
 *
 * Each screen stops at the moment of decision: the draft is typed, the
 * pop-up is open, the address is in To. Nothing is sent. The manifest's
 * line, Fine, Ask first and Not here, and the verdict are in the coach,
 * marked as the live player marks them (scenes.ts). `onComplete({})` is
 * the last situation's "Continue to Prove": the live player's gate. */

import "./cleared-m3.css";
import { useEffect, useRef, useState } from "react";
import { resolveSituation, type SituationAnswer, type SituationsPractise, type Tool } from "@/app/ai-cleared/engine/types";
import type { PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { BrowserFrame, TOOLS, type BrowserTab } from "@/app/corporate-v2/shell/Workstation";
import { ToolApp, faviconFor, signedInEmail, type ToolPhoto, type ToolTier } from "@/app/corporate-v2/tools";
import { firmDomain } from "@/app/corporate-v2/tools/extras";
import { ChatGPTPhone } from "@/app/corporate-v2/surfaces/chatgpt-ios";
import { EdgeExtras, ExtensionPopup, type EdgeFlyout } from "@/app/corporate-v2/surfaces/web";
import { OutlookSurface, type ComposeDraft, type MailItem, type Person } from "@/app/corporate-v2/surfaces/outlook";
import CaseSystem from "./CaseSystem";
import SupplierPortal from "./SupplierPortal";
import {
  ANSWERS,
  ANSWER_LABEL,
  answerDesc,
  buttonState,
  CLIENT,
  EXTENSION,
  extensionSummary,
  FORWARD,
  forwardBody,
  kindOf,
  nextLabel,
  PHONE,
  sceneOf,
  SUPPLIER,
  toolContent,
  toolOf,
  verdictOf,
  type SceneId,
} from "./scenes";

export default function SituationsPractice({ practise, firm, firmName, learnerName, tool, fill, setCoach, onComplete, onBack }: PracticeProps<SituationsPractise>) {
  const list = practise.situations;
  const [at, setAt] = useState(0);
  const [picks, setPicks] = useState<Record<number, SituationAnswer>>({});
  const s = list[Math.min(at, list.length - 1)];
  const picked = picks[at] ?? null;

  /* a new situation, or a verdict, starts the coach at the top */
  useEffect(() => {
    document.querySelector(".cv2-coach-scroll")?.scrollTo({ top: 0 });
  }, [at]);

  useEffect(() => {
    const answer = resolveSituation(s, firm).answer;
    const v = picked ? verdictOf(s, firm, picked) : null;
    const last = at >= list.length - 1;
    setCoach({
      eyebrow: `Practise · situation ${at + 1} of ${list.length}`,
      title: "Is this fine here?",
      task: at === 0 ? fill(practise.task) : undefined,
      children: (
        <>
          <p className="cc3-line">{fill(s.text)}</p>
          <div className="cc3-three" role="group" aria-label="Your answer">
            {ANSWERS.map((a) => (
              <button
                key={a}
                type="button"
                className="cc3-ans"
                data-state={buttonState(a, picked, answer)}
                data-picked={picked === a}
                disabled={picked !== null}
                onClick={() => setPicks((p) => (p[at] ? p : { ...p, [at]: a }))}
              >
                <b>{ANSWER_LABEL[a]}</b>
                <small>{answerDesc(a, firm)}</small>
              </button>
            ))}
          </div>
        </>
      ),
      verdict: v ? { tone: v.tone, title: v.title, body: <p className="cc3-why">{fill(v.why)}</p> } : null,
      hint: `${firm.name}’s own list decides.`,
      back: at > 0 ? () => setAt(at - 1) : onBack,
      next: {
        label: nextLabel(at, list.length),
        disabled: picked === null,
        onClick: () => (last ? onComplete({}) : setAt(at + 1)),
      },
    });
  }, [at, picked, s, list.length, firm, fill, practise.task, setCoach, onComplete, onBack]);

  const id = sceneOf(s);
  const kind = kindOf(id);
  const common = { firmName, learnerName };
  return (
    <div className="cc3" data-kind={kind}>
      {kind === "tool" && <ToolScene key={at} id={id} shows={toolOf(s, firm, tool)} {...common} />}
      {kind === "phone" && <PhoneScene key={at} learnerName={learnerName} />}
      {kind === "extension" && <ExtensionScene key={at} {...common} />}
      {kind === "supplier" && <SupplierScene key={at} {...common} />}
      {kind === "forward" && <ForwardScene key={at} {...common} />}
    </div>
  );
}

type Common = { firmName: string; learnerName: string };

function firstOf(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}
function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

/* ---------------- 1, 2, 3, 6, 7, 10: the tool in Edge ---------------- */

function ToolScene({ id, shows, firmName, learnerName }: Common & { id: SceneId; shows: { tool: Tool; tier: ToolTier } }) {
  const { tool, tier } = shows;
  const c = toolContent(id, firmName);
  const [draft, setDraft] = useState(c.draft);
  const meta = TOOLS[tool];
  const tab: BrowserTab = { id: "tool", title: meta.tabTitle, icon: meta.logo, url: c.path ? `https://${meta.domain}${c.path}` : meta.url };
  return (
    <BrowserFrame tabs={[tab]} active="tool" initials={initialsOf(learnerName).slice(0, 1)}>
      <ToolApp
        tool={tool}
        tier={tier}
        tierDetail
        firmName={c.workspace ?? firmName}
        learnerName={learnerName}
        /* a workspace that is not the firm's is still joined with the work address */
        email={c.workspace ? signedInEmail({ learnerName, firmName, tier }) : undefined}
        messages={c.messages}
        recents={c.recents}
        draft={draft}
        onDraftChange={setDraft}
        onSend={() => {}}
        canSend={false}
        attachment={c.attachment}
      />
    </BrowserFrame>
  );
}

/* ---------------- 4: ChatGPT on the learner's own iPhone ---------------- */

function PhoneScene({ learnerName }: { learnerName: string }) {
  const [draft, setDraft] = useState(PHONE.draft);
  const [photo, setPhoto] = useState<ToolPhoto | null>(PHONE.sees);
  return (
    <div className="cc3-stage">
      <div className="cc3-phone">
        <ChatGPTPhone
          learnerName={learnerName}
          tier="consumer-free"
          messages={[]}
          draft={draft}
          onDraftChange={setDraft}
          onSend={() => {}}
          canSend={false}
          attached={photo}
          onAttach={setPhoto}
          onRemoveAttachment={() => setPhoto(null)}
          cameraSees={PHONE.sees}
          time={PHONE.time}
        />
      </div>
    </div>
  );
}

/* ---------------- 5: the extension over the case system ---------------- */

function ExtensionScene({ firmName, learnerName }: Common) {
  const [open, setOpen] = useState<EdgeFlyout>({ extension: EXTENSION.id });
  const [run, setRun] = useState<"idle" | "reading" | "done">("idle");
  const timer = useRef<number | null>(null);
  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);
  const host = `cases.${firmDomain(firmName)}`;
  const tab: BrowserTab = { id: "case", title: `${CLIENT.file} · ${CLIENT.ref} · Case management`, icon: faviconFor(host), url: `https://${host}/clients/${CLIENT.ref}/overview` };
  return (
    <EdgeExtras
      extensions={[EXTENSION]}
      open={open}
      onOpen={setOpen}
      renderPopup={() => (
        <ExtensionPopup
          ext={EXTENSION}
          pageTitle={tab.title}
          action="Summarise this page"
          state={run}
          readingText="Reading this page"
          summaryTitle="Summary"
          summary={extensionSummary()}
          onRun={() => {
            setRun("reading");
            timer.current = window.setTimeout(() => setRun("done"), 1400);
          }}
        />
      )}
    >
      <BrowserFrame tabs={[tab]} active="case" initials={initialsOf(learnerName).slice(0, 1)}>
        <CaseSystem
          firmName={firmName}
          user={{ name: learnerName, initials: initialsOf(learnerName) }}
          client={CLIENT}
          fileType="Private client"
          opened="14/09/2026"
          supervisor="Tom Kerr"
          idCheck="Passport, verified 15/09/2026"
          notes={[
            {
              who: learnerName,
              when: "02/12/2026 15:10",
              text: "Call with client. She is separating from her husband and wants the joint account closed before the new year. Asked us not to call or write to her at home; mobile and email only.",
            },
            { who: "Tom Kerr", when: "16/09/2026 09:42", text: "Engagement letter signed and returned. Fixed fee agreed as quoted." },
          ]}
          docs={[
            { name: "Bank statements, Sep to Nov.pdf", added: "01/12/2026", by: learnerName },
            { name: "Engagement letter, signed.pdf", added: "16/09/2026", by: "Tom Kerr" },
            { name: "ID check, passport.pdf", added: "15/09/2026", by: learnerName },
          ]}
        />
      </BrowserFrame>
    </EdgeExtras>
  );
}

/* ---------------- 8: the supplier's portal and its assistant ---------------- */

function SupplierScene({ firmName, learnerName }: Common) {
  const tab: BrowserTab = { id: "portal", title: `New quote request | ${SUPPLIER.portal}`, icon: faviconFor(SUPPLIER.host), url: `https://${SUPPLIER.host}/quotes/new` };
  return (
    <BrowserFrame tabs={[tab]} active="portal" initials={initialsOf(learnerName).slice(0, 1)}>
      <SupplierPortal
        supplier={SUPPLIER.name}
        assistant={SUPPLIER.assistant}
        user={{ name: learnerName, initials: initialsOf(learnerName), company: firmName }}
        greeting={`Hi ${firstOf(learnerName)}, ${SUPPLIER.rep} has given you early access to ${SUPPLIER.assistant}. Paste your requirements, documents or emails here and I'll turn them into a full specification and quote in minutes.`}
        placeholder="Paste your requirements or ask a question"
        footnote={`${SUPPLIER.assistant} can make mistakes. Conversations are used to improve our services.`}
        deliverTo={`${firmName}, head office`}
      />
    </BrowserFrame>
  );
}

/* ---------------- 9: Outlook, forwarding to a personal Gmail ---------------- */

function ForwardScene({ firmName, learnerName }: Common) {
  const domain = firmDomain(firmName);
  const work = signedInEmail({ learnerName, firmName, tier: "enterprise" });
  const personal = signedInEmail({ learnerName, firmName, tier: "consumer-free" });
  const me: Person = { name: learnerName, address: work, company: firmName };
  const tom: Person = { name: FORWARD.fromName, address: `${FORWARD.fromLocal}@${domain}`, title: "Senior Manager", company: firmName };
  const desk: Person = { name: "IT Service Desk", address: `servicedesk@${domain}`, company: firmName };
  const facilities: Person = { name: "Facilities", address: `facilities@${domain}`, company: firmName };
  const original: MailItem = {
    id: "fw",
    from: tom,
    to: [{ id: "me", name: learnerName, address: work }],
    subject: FORWARD.subject,
    group: "Yesterday",
    time: `Thu ${FORWARD.sentTime}`,
    when: FORWARD.sentWhen,
    body: forwardBody(firstOf(learnerName)),
    attachments: [FORWARD.attachment],
  };
  const items: MailItem[] = [
    {
      id: "m1",
      from: facilities,
      to: [{ id: "me", name: learnerName, address: work }],
      subject: "Lift maintenance on Monday",
      time: "08:52",
      when: "Fri 04/12/2026 08:52",
      body: ["Hello all,", "The main lift will be out of use from 8am to midday on Monday while the engineers are in. The goods lift is available.", "Facilities"],
      unread: true,
    },
    original,
    {
      id: "m3",
      from: desk,
      to: [{ id: "me", name: learnerName, address: work }],
      subject: "Planned maintenance this Saturday",
      group: "Yesterday",
      time: "Thu 11:05",
      when: "Thu 03/12/2026 11:05",
      body: ["Hello,", "Some systems will be unavailable on Saturday between 7am and 11am while we apply updates. No action is needed.", "IT Service Desk"],
    },
  ];
  const draft: ComposeDraft = {
    from: work,
    to: [{ id: "gmail", address: personal, external: true }],
    cc: [],
    bcc: [],
    subject: `FW: ${FORWARD.subject}`,
    body: [
      "",
      "",
      "________________________________",
      `From: ${tom.name} <${tom.address}>`,
      `Sent: ${FORWARD.sentLong}`,
      `To: ${learnerName} <${work}>`,
      `Subject: ${FORWARD.subject}`,
      "",
      ...forwardBody(firstOf(learnerName)),
    ],
    attachments: [FORWARD.attachment],
  };
  const [openId, setOpenId] = useState<string>("fw");
  return (
    <div className="cc3-win">
      <OutlookSurface
        me={me}
        module="mail"
        folder="inbox"
        counts={{ inbox: 1 }}
        items={items}
        openId={openId}
        onOpen={setOpenId}
        people={[tom, desk, facilities, me]}
        compose={{ draft, where: "popped" }}
        composeHandlers={{}}
      />
    </div>
  );
}
