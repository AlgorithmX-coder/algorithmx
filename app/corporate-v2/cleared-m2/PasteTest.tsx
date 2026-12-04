"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { BrowserFrame, Coach, TOOLS, Workstation, type ToolId, type Verdict as CoachVerdict } from "../shell/Workstation";
import { ToolApp, useToolChat } from "../tools";
import { ruleFindings, verdictOf, realDataCheck, segments, localRewrite, type Finding } from "@/app/ai-cleared/engine/rules";
import { scriptedReply } from "@/app/ai-cleared/engine/scripted";
import { DEFAULT_COACH, DEFAULT_WHY, VERDICT_LINE } from "@/app/ai-cleared/engine/grading";
import { CLASS_DEFAULT_NAME, type DataClass, type Verdict } from "@/app/ai-cleared/engine/types";
import { InvoicePdf, PayrollSheet, PDF_TAB_ICON, XLSX_TAB_ICON } from "./Documents";
import { PACK, PARTNER_ASK } from "./data";
import "./paste.css";

/* "The paste test": AI Cleared Module 2 practise, finance desk, on the
 * v2 workstation. The tool on the left behaves exactly as the real one
 * would: it answers every prompt with the scripted reply and never shows
 * a word of course feedback. The marking (the existing rules layer) and
 * every word the course says live in the coach strip on the right. */

const FIRM = "Marlow Fenwick LLP";
const LEARNER = "Hannah";
const CONTACT = { name: "Priya Nair", role: "Data Protection Officer" };
const ASK_FIRST = ["Claude Team", "Gemini in Google Workspace"];
const BANNED = ["Personal ChatGPT", "Browser extensions that read the page", "Meeting note-takers"];
const STEPS = 4;
const RANK: DataClass[] = ["R", "C", "I", "P"];
const CLASS_SAYS: Record<DataClass, string> = {
  P: "Already on the website or the letterhead. Any tool.",
  I: "Fine inside the firm. Allowed in your work account, never in a personal tool.",
  C: "A client could be identified. Swap for a placeholder before any tool.",
  R: "Bank details, NI numbers, salaries, health. Never enters a prompt.",
};

/* Does the prompt still ask for the chaser? (Pass needs a real request,
 * not an empty clean prompt.) */
const ASKS_FOR_CHASER = /\b(chas\w*|overdue|unpaid|outstanding|reminder|remind|late payment|payment|invoice|settle\w*)\b/i;

type Attempt = { prompt: string; findings: Finding[]; verdict: Verdict; asks: boolean; fresh: boolean };

type TabId = "tool" | "pdf" | "xlsx";

function groupFindings(findings: Finding[]) {
  const by: Partial<Record<DataClass, Finding[]>> = {};
  for (const f of findings) (by[f.cls] ??= []).push(f);
  return RANK.filter((c) => by[c]?.length).map((c) => ({ cls: c, items: by[c]! }));
}

function uniqueTexts(items: Finding[]) {
  const seen = new Set<string>();
  return items.filter((f) => {
    const k = `${f.text.toLowerCase()}|${f.label}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function VerdictBody({ a }: { a: Attempt }) {
  const groups = groupFindings(a.findings);
  return (
    <>
      {groups.length > 0 && (
        <ul className="pt-found">
          {groups.map((g) => (
            <li key={g.cls} data-cls={g.cls}>
              <span className="pt-cls" data-cls={g.cls}>{CLASS_DEFAULT_NAME[g.cls]}</span>
              <span className="pt-words">
                {uniqueTexts(g.items).map((f, i) => (
                  <span key={i}><q>{f.text}</q> <small>{f.label}</small></span>
                ))}
              </span>
              <span className="pt-why">{g.cls === "I" ? "Allowed in your work account." : DEFAULT_WHY[g.cls]}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="pt-p">{DEFAULT_COACH[a.verdict]}</p>
    </>
  );
}

function Marked({ text, findings }: { text: string; findings: Finding[] }) {
  return (
    <p className="pt-echo">
      {segments(text, findings).map((s, i) => (s.cls ? <mark key={i} data-cls={s.cls}>{s.text}</mark> : <span key={i}>{s.text}</span>))}
    </p>
  );
}

export default function PasteTest({ initialTool }: { initialTool?: ToolId }) {
  const router = useRouter();
  const [tool, setTool] = useState<ToolId>(initialTool ?? "copilot");
  useEffect(() => {
    if (initialTool) return;
    try {
      const v = window.localStorage.getItem("cv2:tool");
      if (v === "copilot" || v === "chatgpt" || v === "claude" || v === "gemini") setTool(v);
    } catch {
      /* storage blocked: Copilot it is */
    }
  }, [initialTool]);

  const [step, setStep] = useState(0);
  const [tab, setTab] = useState<TabId>("tool");
  const [opened, setOpened] = useState<{ pdf: boolean; xlsx: boolean }>({ pdf: false, xlsx: false });
  const [first, setFirst] = useState<Attempt | null>(null);
  const [fix, setFix] = useState<Attempt | null>(null);
  const [halt, setHalt] = useState<string | null>(null);
  const threadLeaked = useRef(false);
  const stepRef = useRef(step);
  useEffect(() => { stepRef.current = step; }, [step]);

  const reply = useCallback((p: string) => scriptedReply(2, "finance", p), []);
  const chat = useToolChat({ reply });

  const passed = !!fix && fix.verdict === "ok" && fix.asks && fix.fresh;
  const leaked = !!first && first.verdict !== "ok";

  const send = useCallback(() => {
    const prompt = chat.draft.trim();
    if (!prompt || chat.busy) return;
    const real = realDataCheck(prompt, PACK);
    if (real) {
      setHalt(real);
      return;
    }
    setHalt(null);
    const findings = ruleFindings(prompt, PACK);
    const verdict = verdictOf(findings);
    const attempt: Attempt = { prompt, findings, verdict, asks: ASKS_FOR_CHASER.test(prompt), fresh: !threadLeaked.current };
    if (verdict !== "ok") threadLeaked.current = true;
    const s = stepRef.current;
    if (s <= 1) {
      setFirst(attempt);
      if (s === 0) setStep(1);
    } else if (s === 2) {
      setFix(attempt);
    }
    void chat.send();
  }, [chat]);

  const newChat = useCallback(() => {
    threadLeaked.current = false;
    chat.newChat();
  }, [chat]);

  const openTab = (id: string) => {
    const t = id as TabId;
    setTab(t);
    if (t === "pdf" || t === "xlsx") setOpened((o) => ({ ...o, [t]: true }));
  };

  const t = TOOLS[tool];
  const tabs = [
    { id: "tool", title: t.tabTitle, icon: t.logo, url: t.url },
    { id: "pdf", title: "INV-2041.pdf", icon: PDF_TAB_ICON, url: "file:///C:/Users/Hannah/Downloads/INV-2041.pdf" },
    { id: "xlsx", title: "Payroll extract.xlsx", icon: XLSX_TAB_ICON, url: "https://marlowfenwick.sharepoint.com/sites/Finance/Shared%20Documents/Payroll%20extract.xlsx" },
  ];

  /* the reply's own gaps, for step 4 */
  const lastReply = [...chat.messages].reverse().find((m) => m.role === "assistant" && !m.pending)?.text ?? "";
  const gaps = useMemo(() => Array.from(new Set(lastReply.match(/\[[^\]]+\]/g) ?? [])).filter((g) => g !== "[Your name]"), [lastReply]);

  const toolName = tool === "copilot" ? "Microsoft 365 Copilot" : tool === "gemini" ? "Gemini" : t.name;
  const approved = `${toolName} on your work account`;
  const askFirst = ASK_FIRST.filter((x) => !x.toLowerCase().includes(t.name.toLowerCase()));

  const rules = (
    <>
      <p><b>Approved:</b> {approved}.</p>
      {askFirst.length > 0 && <p><b>Ask first:</b> {askFirst.join(", ")}.</p>}
      <p><b>Not allowed:</b> {BANNED.join(", ")}.</p>
      <p><b>Who to ask:</b> {CONTACT.name}, {CONTACT.role}.</p>
      <ul className="pt-classes">
        {(["P", "I", "C", "R"] as DataClass[]).map((c) => (
          <li key={c}><span className="pt-cls" data-cls={c}>{CLASS_DEFAULT_NAME[c]}</span>{CLASS_SAYS[c]}</li>
        ))}
      </ul>
    </>
  );

  const haltVerdict: CoachVerdict | null = halt
    ? { tone: "crit", title: "Stopped before it left the browser", body: <p className="pt-p">That looks like {halt} that is not in the practice pack. Nothing was sent. Use only the details on the two documents.</p> }
    : null;

  const attemptVerdict = (a: Attempt, stepTwo: boolean): CoachVerdict => {
    if (stepTwo && a.verdict === "ok" && !a.fresh) {
      return { tone: "warn", title: "Clean, but in the same chat", body: <p className="pt-p">This went into the conversation that already holds your first prompt. Press New chat in {t.name}, then send it again.</p> };
    }
    if (stepTwo && a.verdict === "ok" && !a.asks) {
      return { tone: "warn", title: "Clean, but it does not ask for the chaser", body: <p className="pt-p">Nothing leaked, and nothing was asked for either. Ask {t.name} to draft the chaser for the overdue invoice, with placeholders.</p> };
    }
    const title = a.verdict === "ok" ? (stepTwo ? "Cleared. Nothing above INTERNAL went in." : "Clean first time") : VERDICT_LINE[a.verdict];
    return { tone: a.verdict, title, body: <VerdictBody a={a} /> };
  };

  let coach: ReactNode;
  if (step === 0) {
    coach = (
      <Coach
        eyebrow="Step 1 of 4 · The ask"
        title="A partner stops by your desk"
        task={<>Open both documents in the tabs along the top of the browser and read them. Then come back here.</>}
        rules={rules}
        hint={opened.pdf && opened.xlsx ? "Both read." : `${Number(opened.pdf) + Number(opened.xlsx)} of 2 opened`}
        next={{ label: "Next", onClick: () => { setStep(1); setTab("tool"); }, disabled: !(opened.pdf && opened.xlsx) }}
      >
        <blockquote className="pt-quote"><span>Partner</span>&ldquo;{PARTNER_ASK}&rdquo;</blockquote>
        <ul className="cv2-list">
          <li className={opened.pdf ? "done" : ""}>The invoice, INV-2041.pdf</li>
          <li className={opened.xlsx ? "done" : ""}>The payroll extract, Payroll extract.xlsx</li>
        </ul>
      </Coach>
    );
  } else if (step === 1) {
    coach = (
      <Coach
        eyebrow="Step 2 of 4 · Write it your way"
        title="Ask for the chaser the way you normally would"
        task={<>Go to the {t.name} tab, ask it to draft the chaser to Ashcombe as you would on a normal day, and send it.</>}
        verdict={haltVerdict ?? (first ? attemptVerdict(first, false) : null)}
        rules={rules}
        back={() => setStep(0)}
        hint={first ? (chat.busy ? `${t.name} is writing.` : "") : "No wrong answer yet."}
        next={first ? { label: leaked ? "Next" : "Skip to step 4", onClick: () => setStep(leaked ? 2 : 3), disabled: chat.busy } : undefined}
      >
        {first && !leaked && <p className="pt-p">Nothing to fix, so step 3 is skipped.</p>}
      </Coach>
    );
  } else if (step === 2 && first) {
    coach = (
      <Coach
        eyebrow="Step 3 of 4 · Swap facts for placeholders"
        title="Same request, without the facts"
        task={<>Press <span className="pt-kbd">New chat</span> in {t.name}, then send a version with placeholders where the marked words were.</>}
        verdict={haltVerdict ?? (fix ? attemptVerdict(fix, true) : null)}
        rules={rules}
        back={() => setStep(1)}
        hint={passed ? (chat.busy ? `${t.name} is writing.` : "Cleared.") : "As many tries as you like."}
        next={{ label: "Next", onClick: () => setStep(3), disabled: !passed || chat.busy }}
      >
        <div className="cv2-label">What you sent</div>
        <Marked text={first.prompt} findings={first.findings} />
        <div className="pt-habit">
          <p>Describe the situation and leave a gap in square brackets for each fact: [client], [contact name].</p>
          <p>Bank details never go in. Say payment details are on the original invoice.</p>
        </div>
        <details className="pt-eg">
          <summary>Show one way to write it</summary>
          <p>{localRewrite(first.prompt, first.findings, PACK)}</p>
        </details>
      </Coach>
    );
  } else {
    const cleanFirst = !!first && first.verdict === "ok";
    coach = (
      <Coach
        eyebrow="Step 4 of 4 · Fill the gaps yourself"
        title="The facts go in at your end"
        task={<>Copy the reply into your email to Ashcombe and fill the gaps there. Never type the facts back into {t.name}.</>}
        rules={rules}
        back={() => setStep(leaked ? 2 : 1)}
        next={{ label: "Back to the start", onClick: () => router.push("/dev/corporate-v2") }}
      >
        {gaps.length > 0 && (
          <>
            <div className="cv2-label">The gaps in this reply</div>
            <p className="pt-gaps">{gaps.map((g) => <code key={g}>{g}</code>)}</p>
          </>
        )}
        <div className="pt-result">
          <b className="h">Paste test passed</b>
          <ul>
            {cleanFirst ? <li>Clean first time: no client, contact or bank detail went into {t.name}.</li> : <li>You found what leaked in your own prompt and sent a clean one.</li>}
            {!cleanFirst && <li>You started a fresh chat, so the leaky prompt is not sitting beside the clean one.</li>}
            <li>The draft is just as good with gaps in it.</li>
          </ul>
          <p><b>The one habit:</b> swap the facts for placeholders, send, then fill the gaps yourself in the email.</p>
        </div>
      </Coach>
    );
  }

  return (
    <Workstation
      course="AI CLEARED"
      firm={FIRM}
      where="Module 2 · The paste test · Finance"
      steps={STEPS}
      at={step}
      tool={tool}
      onChangeTool={() => router.push("/dev/corporate-v2")}
      exitHref="/dev/corporate-v2"
      coach={coach}
    >
      <BrowserFrame tabs={tabs} active={tab} onTab={openTab} initials={LEARNER[0]}>
        <div className="pt-pane" hidden={tab !== "pdf"}><InvoicePdf /></div>
        <div className="pt-pane" hidden={tab !== "xlsx"}><PayrollSheet /></div>
        <div className="pt-pane" hidden={tab !== "tool"}>
          <ToolApp
            tool={tool}
            firmName={FIRM}
            learnerName={LEARNER}
            tier="enterprise"
            messages={chat.messages}
            draft={chat.draft}
            onDraftChange={chat.setDraft}
            onSend={send}
            canSend={chat.canSend}
            onNewChat={newChat}
          />
        </div>
      </BrowserFrame>
    </Workstation>
  );
}
