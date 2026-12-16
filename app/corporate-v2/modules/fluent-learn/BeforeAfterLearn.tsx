"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ToolMessage } from "@/app/corporate-v2/tools";
import type { SoftwareLearnProps } from "@/app/corporate-v2/player/learn/types";
import { WordSurface, type WordCopilotMessage } from "@/app/corporate-v2/surfaces/word";
import { ExcelSurface, type XlCopilotMessage } from "@/app/corporate-v2/surfaces/excel/Excel";
import { OutlookSurface } from "@/app/corporate-v2/surfaces/outlook";
import { attachmentOf, baSetup, emailText, isEmail, type BaSetup } from "./logic";
import { excelFile, excelSheet, outlookInbox, people, wordBlocks, wordFile } from "./office";
import { Screen, SideSwitch, ToolInEdge, type Side } from "./parts";
import "./fln.css";

/* AI Fluent Learn "beforeAfter" (rollout design section 4): the same task
 * sent twice, as two chats. The left screen is the learner's tool at full
 * size with the material; the coach switches between the "before" chat and
 * the "after" one, and carries each side's note. Where the module happens
 * in an Office app (M4 Word, M5 Outlook, M6 Excel) and the learner's tool
 * is Copilot, the two prompts are sent in that app's Copilot (W1, O2, X1);
 * with any other tool the app is open on the taskbar and the tool is in
 * Edge with the material attached (or, for an email, pasted). Continue
 * waits until the after side has been shown, as the live player shows
 * Continue only after the reveal. */

export default function BeforeAfterLearn({ screen, t, learnerName, firm, tool, setCoach, sim }: SoftwareLearnProps<"beforeAfter">) {
  const setup = useMemo(() => baSetup(screen), [screen]);
  const [side, setSide] = useState<Side>("before");
  const [shown, setShown] = useState(false);
  const cur = side === "before" ? screen.before : screen.after;

  /* ---- the coach part: the switch, the side's note, the reveal ---- */
  useEffect(() => {
    setCoach({
      hold: !shown,
      body: (
        <div className="fln-cx">
          {shown && <SideSwitch side={side} labels={["Before", "After"]} shown={shown} onSide={setSide} />}
          <div className="fln-says" data-side={side}>
            <span>{side === "before" ? "Before" : "After"}</span>
            <p>{t(cur.note)}</p>
          </div>
          {!shown && (
            <button
              type="button"
              className="cv2-btn fln-btn"
              onClick={() => {
                setShown(true);
                setSide("after");
              }}
            >
              {t(screen.revealLabel)}
            </button>
          )}
        </div>
      ),
    });
  }, [setCoach, shown, side, cur.note, t, screen.revealLabel]);

  const office = setup.office;
  /* a library module's own workplace, else the practice company */
  const firmName = sim?.company ?? firm.name;
  const recents = sim?.recents;
  const inApp = office !== null && tool === "copilot";
  return (
    <div className="fln" data-learn="beforeAfter" data-side={side} data-tool={tool} data-where={inApp ? office : "tool"}>
      {inApp ? (
        <InOffice setup={setup} side={side} prompt={t(cur.prompt)} reply={t(cur.reply)} learnerName={learnerName} firmName={firmName} recents={recents} />
      ) : (
        <Screen
          office={office}
          edge={<ChatSide key={side} setup={setup} side={side} prompt={t(cur.prompt)} reply={t(cur.reply)} tool={tool} tier={screen.sim.tier} learnerName={learnerName} firmName={firmName} recents={recents} />}
          app={office && <PlainApp setup={setup} learnerName={learnerName} firmName={firmName} />}
        />
      )}
    </div>
  );
}

/* ---------------- in the learner's tool ---------------- */

function ChatSide({ setup, side, prompt, reply, tool, tier, learnerName, firmName, recents }: { setup: BaSetup; side: Side; prompt: string; reply: string; tool: SoftwareLearnProps<"beforeAfter">["tool"]; tier: SoftwareLearnProps<"beforeAfter">["screen"]["sim"]["tier"]; learnerName: string; firmName: string; recents?: string[] }) {
  const doc = setup.material;
  const messages = useMemo<ToolMessage[]>(() => {
    const paste = doc && isEmail(doc);
    return [
      { id: `fln-ba-${side}-u`, role: "user", text: paste ? `${prompt}\n\n${emailText(doc)}` : prompt, attachment: doc && !paste ? attachmentOf(doc) : undefined },
      { id: `fln-ba-${side}-a`, role: "assistant", text: reply },
    ];
  }, [doc, side, prompt, reply]);
  const root = usePromptAtTop(".cop-log, .gpt-log, .gem-log, .cld-log", ".cop-u, .gpt-u, .gem-u, .cld-u");
  return (
    <div className="fln-wrap" ref={root}>
      <ToolInEdge tool={tool} tier={tier} firmName={firmName} recents={recents} learnerName={learnerName} messages={messages} draft="" />
    </div>
  );
}

/** The Office app with no Copilot, for a learner whose tool is in Edge:
 * the material open where it lives. */
function PlainApp({ setup, learnerName, firmName }: { setup: BaSetup; learnerName: string; firmName: string }) {
  const doc = setup.material;
  const who = useMemo(() => people(learnerName, firmName), [learnerName, firmName]);
  if (!doc) return null;
  if (setup.office === "word") return <WordSurface fileName={wordFile(doc)} status="Saved" blocks={wordBlocks(doc)} />;
  if (setup.office === "excel") return <ExcelSurface fileName={excelFile(doc)} user={learnerName} status="Saved" sheets={[excelSheet(doc)]} active={0} tool="chatgpt" />;
  const items = outlookInbox(doc, who);
  return <OutlookSurface me={who.me} module="mail" folder="inbox" items={items} openId="chaser" people={[who.marion, who.helen, who.sam]} tool="chatgpt" />;
}

/* ---------------- in the Office app's Copilot ---------------- */

function InOffice({ setup, side, prompt, reply, learnerName, firmName, recents }: { setup: BaSetup; side: Side; prompt: string; reply: string; learnerName: string; firmName: string; recents?: string[] }) {
  const doc = setup.material;
  const office = setup.office;
  return (
    <Screen
      office={office}
      start={office ?? "edge"}
      edge={<ToolInEdge tool="copilot" firmName={firmName} recents={recents} learnerName={learnerName} messages={[]} draft="" />}
      app={doc && office === "word" ? <WordSide key={side} doc={doc} side={side} prompt={prompt} reply={reply} /> : doc && office === "excel" ? <ExcelSide key={side} doc={doc} side={side} prompt={prompt} reply={reply} learnerName={learnerName} /> : doc ? <OutlookSide key={side} doc={doc} side={side} prompt={prompt} reply={reply} learnerName={learnerName} firmName={firmName} /> : null}
    />
  );
}

/** The chat logs keep their latest line in view; a chat opened to be read
 * starts at its prompt, as the tools show a prompt just sent. */
function usePromptAtTop(log: string, user: string) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const el = root.current?.querySelector<HTMLElement>(log);
      const u = el?.querySelector<HTMLElement>(user);
      if (el && u) el.scrollTop += u.getBoundingClientRect().top - el.getBoundingClientRect().top - 8;
    });
    return () => cancelAnimationFrame(id);
  }, [log, user]);
  return root;
}

function WordSide({ doc, side, prompt, reply }: { doc: NonNullable<BaSetup["material"]>; side: Side; prompt: string; reply: string }) {
  const [pane, setPane] = useState(true);
  const root = usePromptAtTop(".wdx-cp-log", ".wdx-cp-u");
  const messages = useMemo<WordCopilotMessage[]>(() => [
    { id: `fln-w-${side}-u`, role: "user", text: prompt },
    { id: `fln-w-${side}-a`, role: "copilot", text: reply },
  ], [side, prompt, reply]);
  return (
    <div className="fln-wrap" ref={root}>
      <WordSurface
        fileName={wordFile(doc)}
        status="Saved"
        blocks={wordBlocks(doc)}
        copilot={{ paneOpen: pane, onPaneOpenChange: setPane, messages, draft: "", onDraftChange: () => undefined, onSend: () => undefined, canSend: false }}
      />
    </div>
  );
}

function ExcelSide({ doc, side, prompt, reply, learnerName }: { doc: NonNullable<BaSetup["material"]>; side: Side; prompt: string; reply: string; learnerName: string }) {
  const [open, setOpen] = useState(true);
  const sheets = useMemo(() => [excelSheet(doc)], [doc]);
  const messages = useMemo<XlCopilotMessage[]>(() => [
    { id: `fln-x-${side}-u`, role: "user", text: prompt },
    { id: `fln-x-${side}-a`, role: "assistant", blocks: [{ kind: "text", text: reply }] },
  ], [side, prompt, reply]);
  return (
    <ExcelSurface
      fileName={excelFile(doc)}
      user={learnerName}
      status="Saved"
      sheets={sheets}
      active={0}
      tool="copilot"
      copilot={{ open, onOpen: setOpen, messages, draft: "", onDraftChange: () => undefined, onSend: () => undefined, canSend: false, mode: "chat" }}
    />
  );
}

/** Outlook: the chaser open, and the two prompts sent in the Copilot pane
 * beside it, which reads the open message. (Draft with Copilot inside the
 * reply shows its prompt only as a one-line chip, too short to read the
 * full brief, so the pane carries both.) */
function OutlookSide({ doc, side, prompt, reply, learnerName, firmName }: { doc: NonNullable<BaSetup["material"]>; side: Side; prompt: string; reply: string; learnerName: string; firmName: string }) {
  const who = useMemo(() => people(learnerName, firmName), [learnerName, firmName]);
  const items = useMemo(() => outlookInbox(doc, who), [doc, who]);
  const [pane, setPane] = useState(true);
  const messages = useMemo<ToolMessage[]>(() => [
    { id: `fln-o-${side}-u`, role: "user", text: prompt },
    { id: `fln-o-${side}-a`, role: "assistant", text: reply },
  ], [side, prompt, reply]);
  const root = usePromptAtTop(".olc-log", ".olc-user");
  return (
    <div className="fln-wrap" ref={root}>
      <OutlookSurface
        me={who.me}
        module="mail"
        folder="inbox"
        items={items}
        openId="chaser"
        people={[who.marion, who.helen, who.sam]}
        tool="copilot"
        copilot={{
          pane: pane ? { messages, draft: "", onDraftChange: () => undefined, onSend: () => undefined, canSend: false, context: { kind: "mail", label: items[0].subject } } : null,
          onPane: setPane,
        }}
      />
    </div>
  );
}
