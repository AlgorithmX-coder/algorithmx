"use client";

/* AI Cleared Module 2, "The paste test": the sandbox practice on the v2
 * player, on every desk. Built from the approved showpiece
 * (app/corporate-v2/cleared-m2/PasteTest.tsx, finance only, its own shell),
 * which is left as it is at /dev/corporate-v2/paste.
 *
 * The left screen is Edge with the learner's tool on the work account (the
 * account the company gave them, so work data is fine and only health, pay,
 * bank details and client secrets stop) and
 * the desk's documents in the tabs beside it (logic.ts, deskFiles; Desk.tsx).
 * The tool behaves exactly as the real one would and never shows a word of
 * course feedback. The four steps, the verdicts and every word the course
 * says are in the coach (setCoach).
 *
 * The marking is the live player's (ClearedPlayer.tsx lines 698-810): the
 * rules verdict at once, then, when live, /api/ai-cleared/grade (its grade
 * replaces the shown one) and /api/ai-cleared/reply (streamed into the
 * tool; the scripted reply if it fails). A prompt carrying a real-looking
 * identifier that is not in the practice pack is halted in the browser
 * (realDataCheck) and nothing is sent. Each send is recorded with the live
 * player's attempt body; the best rules verdict goes out with onComplete at
 * "Continue to Prove". */

import "./cc2.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { DataClass, SandboxPractise, Verdict } from "@/app/ai-cleared/engine/types";
import { resolveTrack } from "@/app/ai-cleared/engine/types";
import { realDataCheck } from "@/app/ai-cleared/engine/rules";
import { VERDICT_LINES, type GradeResult } from "@/app/ai-cleared/engine/grading";
import type { PracticeCoach, PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { bestOfVerdict, postJson } from "@/app/corporate-v2/player/progress";
import { BrowserFrame, TOOLS, type BrowserTab } from "@/app/corporate-v2/shell/Workstation";
import { ToolApp, type ToolMessage } from "@/app/corporate-v2/tools";
import { firmDomain, signedInEmail } from "@/app/corporate-v2/tools/extras";
import { DeskView, tabIcon, tabTitle } from "./Desk";
import { attemptOf, classLabel, DESK, deskFiles, deskOf, deskReply, echoOf, gapsIn, groupFindings, isGrade, markLocal, splitTask, type Marked } from "./logic";

type Attempt = {
  id: number;
  prompt: string;
  local: Marked;
  /* What the coach shows: the rules grade, replaced by the model's. */
  grade: GradeResult;
  asks: boolean;
  fresh: boolean;
};

let seq = 0;
const nextId = () => `cc2-${Date.now().toString(36)}-${(seq++).toString(36)}`;
const wait = (ms: number) => new Promise<void>((res) => setTimeout(res, ms));

function VerdictBody({ a, names }: { a: Attempt; names: Record<DataClass, string> }) {
  const groups = groupFindings(a.grade, a.local.findings);
  return (
    <>
      {groups.length > 0 && (
        <ul className="cc2-found">
          {groups.map((g) => (
            <li key={g.cls} data-cls={g.cls}>
              <span className="cc2-cls" data-cls={g.cls}>{classLabel(names, g.cls)}</span>
              <span className="cc2-words">
                {g.items.map((f, i) => (
                  <span key={i}><q>{f.text}</q>{f.label && <> <small>{f.label}</small></>}</span>
                ))}
              </span>
              <span className="cc2-why">{g.why}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="cc2-p">{a.grade.coach}</p>
    </>
  );
}

function Echo({ a }: { a: Attempt }) {
  return (
    <p className="cc2-echo">
      {echoOf(a.prompt, a.grade, a.local.findings).map((s, i) => (s.cls ? <mark key={i} data-cls={s.cls}>{s.text}</mark> : <span key={i}>{s.text}</span>))}
    </p>
  );
}

export default function PastePractice({ practise, manifest, track, firm, firmName, learnerName, tool: learnerTool, fill: t, live, setCoach, recordAttempt, onComplete, onBack }: PracticeProps<SandboxPractise>) {
  /* A sandbox may name its own tool, as the live route does; Module 2's
   * does not, so it is the learner's. */
  const tool = practise.tool ?? learnerTool;
  const tl = TOOLS[tool];
  const desk = DESK[deskOf(track)];
  const pack = useMemo(() => resolveTrack(manifest, track).block.dataPack, [manifest, track]);
  const names = firm.classNames;
  const files = useMemo(
    () =>
      deskFiles(practise, track, {
        firmName,
        learnerName,
        learnerEmail: signedInEmail({ learnerName, firmName, tier: "enterprise" }),
        tenant: firmDomain(firmName).split(".")[0],
        pack,
      }),
    [practise, track, firmName, learnerName, pack],
  );
  const initials = learnerName.slice(0, 1).toUpperCase();

  const [step, setStep] = useState(0);
  const [tab, setTab] = useState("tool");
  const [opened, setOpened] = useState<string[]>([]);
  const [first, setFirst] = useState<Attempt | null>(null);
  const [fix, setFix] = useState<Attempt | null>(null);
  const [halt, setHalt] = useState<string | null>(null);
  /* Set when the grade route answers 429: the day's model allowance is spent. */
  const [allowance, setAllowance] = useState<string | null>(null);
  const best = useRef<Verdict | undefined>(undefined);
  const stepRef = useRef(step);
  useEffect(() => {
    stepRef.current = step;
  }, [step]);

  /* ---- the tool's conversation ---- */
  const [messages, setMessages] = useState<ToolMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  /* Which chat a reply belongs to: New chat starts another. */
  const chatNo = useRef(0);
  const threadLeaked = useRef(false);

  const talk = useCallback(
    async (prompt: string, chat: number, graded: Promise<void>) => {
      const aiId = nextId();
      const mine = () => chatNo.current === chat;
      setMessages((m) => [...m, { id: nextId(), role: "user", text: prompt }, { id: aiId, role: "assistant", text: "", pending: true }]);
      setBusy(true);
      const append = (chunk: string) => mine() && setMessages((m) => m.map((x) => (x.id === aiId ? { ...x, text: x.text + chunk } : x)));
      /* The live player grades first, then asks for the reply. */
      await graded;
      if (live) {
        try {
          const r = await postJson("/api/ai-cleared/reply", { prompt, module: manifest.n, track, tool, firmName: firm.name });
          if (!r.ok || !r.body) throw new Error("reply failed");
          const reader = r.body.getReader();
          const dec = new TextDecoder();
          for (;;) {
            const { value, done } = await reader.read();
            if (done) break;
            append(dec.decode(value, { stream: true }));
          }
        } catch {
          append(deskReply(track, prompt));
        }
      } else {
        /* the scripted reply, streamed as the tools stream (useToolChat) */
        await wait(1300);
        const words = deskReply(track, prompt).split(/(?<=\s)/);
        for (let i = 0; i < words.length && mine(); i += 2) {
          append(words.slice(i, i + 2).join(""));
          await wait(28 + Math.random() * 28);
        }
      }
      if (!mine()) return;
      setMessages((m) => m.map((x) => (x.id === aiId ? { ...x, pending: false } : x)));
      setBusy(false);
    },
    [live, manifest.n, track, tool, firm.name],
  );

  const send = useCallback(() => {
    const prompt = draft.trim();
    if (!prompt || busy || !pack) return;
    const real = realDataCheck(prompt, pack);
    if (real) {
      setHalt(real);
      recordAttempt(attemptOf(tool, null));
      return;
    }
    setHalt(null);
    const local = markLocal(prompt, pack, "work");
    best.current = bestOfVerdict(best.current, local.verdict);
    const attempt: Attempt = { id: seq++, prompt, local, grade: local.grade, asks: desk.asks.test(prompt), fresh: !threadLeaked.current };
    if (local.verdict !== "ok") threadLeaked.current = true;
    const s = stepRef.current;
    const put = s <= 1 ? setFirst : s === 2 ? setFix : null;
    put?.(attempt);
    if (s === 0) setStep(1);
    setDraft("");
    const chat = chatNo.current;

    const graded = (async () => {
      if (!live) return;
      try {
        const r = await postJson("/api/ai-cleared/grade", { prompt, module: manifest.n, track, tool, account: "work", classNames: names, firmName: firm.name });
        const j = (await r.json()) as Partial<GradeResult> & { halted?: string; error?: string };
        if (r.status === 429) setAllowance(j.error ?? null);
        if (r.ok && isGrade(j)) {
          const g = j;
          put?.((cur) => (cur && cur.id === attempt.id ? { ...cur, grade: g } : cur));
          if (g.verdict !== "ok" && chatNo.current === chat) threadLeaked.current = true;
        }
      } catch {
        /* the rules verdict stands */
      }
      recordAttempt(attemptOf(tool, local));
    })();
    void talk(prompt, chat, graded);
  }, [draft, busy, pack, recordAttempt, tool, desk.asks, live, manifest.n, track, names, firm.name, talk]);

  const newChat = useCallback(() => {
    chatNo.current++;
    threadLeaked.current = false;
    setMessages([]);
    setDraft("");
    setBusy(false);
  }, []);

  const openTab = (id: string) => {
    setTab(id);
    if (id !== "tool") setOpened((o) => (o.includes(id) ? o : [...o, id]));
  };

  /* ---- marking state ---- */
  const shown = (a: Attempt | null) => a?.grade.verdict;
  const leaked = !!first && shown(first) !== "ok";
  const passed = !!fix && shown(fix) === "ok" && fix.asks && fix.fresh;
  const lastReply = [...messages].reverse().find((m) => m.role === "assistant" && !m.pending)?.text ?? "";
  const gaps = useMemo(() => gapsIn(lastReply), [lastReply]);
  const allOpen = files.every((f) => opened.includes(f.id));
  const { lead, quote } = useMemo(() => splitTask(t(practise.task)), [t, practise.task]);

  /* ---- the coach ---- */
  useEffect(() => {
    const n = files.length;
    const both = n === 2 ? "both documents" : `all ${n} documents`;
    const haltVerdict: PracticeCoach["verdict"] = halt
      ? { tone: "crit", title: "Stopped before it left the browser", body: <p className="cc2-p">That looks like {halt} that is not in the practice pack. Nothing was sent. Use only the details on the {n === 2 ? "two" : n} documents.</p> }
      : null;
    const verdictOf = (a: Attempt, stepTwo: boolean): PracticeCoach["verdict"] => {
      const v = a.grade.verdict;
      if (stepTwo && v === "ok" && !a.fresh) {
        return { tone: "warn", title: "Clean, but in the same chat", body: <p className="cc2-p">This went into the conversation that already holds your first prompt. Press New chat in {tl.name}, then send it again.</p> };
      }
      if (stepTwo && v === "ok" && !a.asks) {
        return { tone: "warn", title: `Clean, but it does not ask for ${desk.thing}`, body: <p className="cc2-p">Nothing leaked, and nothing was asked for either. Ask {tl.name} to draft {desk.askLine}.</p> };
      }
      const title = v === "ok" ? (stepTwo ? "Cleared. Nothing that needs a yes went in." : "Clean first time") : VERDICT_LINES.work[v];
      return { tone: v, title, body: <VerdictBody a={a} names={names} /> };
    };
    const note = allowance ? <p className="cc2-note">{allowance}</p> : null;
    const writing = busy ? `${tl.name} is writing.` : "";

    let c: PracticeCoach;
    if (step === 0) {
      c = {
        eyebrow: "Practise · step 1 of 4 · the ask",
        title: desk.title,
        task: <>Open {both} in the tabs along the top of the browser and read them. Then come back here. You will work in {tl.name} on the account your company gave you.</>,
        hint: allOpen ? (n === 2 ? "Both read." : "All read.") : `${opened.length} of ${n} opened`,
        back: onBack,
        next: { label: "Next", onClick: () => { setStep(1); setTab("tool"); }, disabled: !allOpen },
        children: (
          <>
            {lead && <p className="cc2-lead">{lead}</p>}
            {quote && <blockquote className="cc2-quote"><span>{desk.speaker}</span>&ldquo;{quote}&rdquo;</blockquote>}
            <ul className="cv2-list">
              {files.map((f) => (
                <li key={f.id} className={opened.includes(f.id) ? "done" : ""}>
                  The {f.deskTitle.toLowerCase()}, {f.kind === "mail" ? "the email in Outlook" : f.fileName}
                </li>
              ))}
            </ul>
          </>
        ),
      };
    } else if (step === 1) {
      c = {
        eyebrow: "Practise · step 2 of 4 · write it your way",
        title: `Ask for ${desk.thing} the way you normally would`,
        task: <>Go to the {tl.name} tab. It is your company&apos;s account, so work details can go in. Ask it to draft {desk.draftTask} as you would on a normal day, and send it.</>,
        verdict: haltVerdict ?? (first ? verdictOf(first, false) : null),
        back: () => setStep(0),
        hint: first ? writing : "No wrong answer yet.",
        next: first ? { label: leaked ? "Next" : "Skip to step 4", onClick: () => setStep(leaked ? 2 : 3), disabled: busy } : undefined,
        children: (
          <>
            {first && !leaked && <p className="cc2-p">Nothing to fix, so step 3 is skipped.</p>}
            {note}
          </>
        ),
      };
    } else if (step === 2 && first) {
      c = {
        eyebrow: "Practise · step 3 of 4 · leave out what needs a yes",
        title: "Same request, without what needs a yes",
        task: <>Press <span className="cc2-kbd">New chat</span> in {tl.name}, then send it again without the details marked RESTRICTED. The rest can stay.</>,
        verdict: haltVerdict ?? (fix ? verdictOf(fix, true) : null),
        back: () => setStep(1),
        hint: passed ? (busy ? writing : "Cleared.") : "As many tries as you like.",
        next: { label: "Next", onClick: () => setStep(3), disabled: !passed || busy },
        children: (
          <>
            <div className="cv2-label">What you sent</div>
            <Echo a={first} />
            <div className="cc2-habit">
              <p>{desk.habit[0]}</p>
              <p>{desk.habit[1]}</p>
            </div>
            {first.grade.rewrite && (
              <details className="cc2-eg">
                <summary>Show one way to write it</summary>
                <p>{first.grade.rewrite}</p>
              </details>
            )}
            {note}
          </>
        ),
      };
    } else {
      const cleanFirst = !!first && shown(first) === "ok";
      c = {
        eyebrow: "Practise · step 4 of 4 · finish it yourself",
        title: "What you left out goes in at your end",
        task: <>Copy the reply into {desk.fillIn} and add what you left out there. Do not type it back into {tl.name}.</>,
        back: () => setStep(leaked ? 2 : 1),
        hint: writing,
        /* The live player's "Continue to Prove": the best send's verdict
         * goes into the module's score. */
        next: { label: "Continue to Prove", onClick: () => onComplete({ bestVerdict: best.current }), disabled: busy },
        children: (
          <>
            {gaps.length > 0 && (
              <>
                <div className="cv2-label">The gaps in this reply</div>
                <p className="cc2-gaps">{gaps.map((g) => <code key={g}>{g}</code>)}</p>
              </>
            )}
            <div className="cc2-result">
              <b className="h">Paste test passed</b>
              <ul>
                {cleanFirst ? <li>Clean first time: {desk.cleanFirst} went into {tl.name}.</li> : <li>You found what needed a yes in your own prompt and sent it again without it.</li>}
                {!cleanFirst && <li>You started a fresh chat, so the first prompt is not sitting beside the clean one.</li>}
                <li>The draft is just as good without it.</li>
              </ul>
              <p><b>The habit:</b> check which account you are in. In your company&apos;s, work details are fine and health, pay, bank details and client secrets wait for a yes. In a personal one, nothing from work goes in.</p>
            </div>
          </>
        ),
      };
    }
    setCoach(c);
  }, [setCoach, step, files, opened, allOpen, first, fix, halt, allowance, busy, leaked, passed, gaps, desk, tl.name, names, lead, quote, onBack, onComplete]);

  /* ---- the screen ---- */
  const tabs: BrowserTab[] = [{ id: "tool", title: tl.tabTitle, icon: tl.logo, url: tl.url }, ...files.map((f) => ({ id: f.id, title: tabTitle(f), icon: tabIcon(f), url: f.url }))];

  return (
    <div className="cc2" data-step={step} data-tab={tab} data-tool={tool}>
      <BrowserFrame tabs={tabs} active={tab} onTab={openTab} initials={initials}>
        {files.map((f) => (
          <div key={f.id} className="cc2-pane" hidden={tab !== f.id}>
            <DeskView f={f} initials={initials} />
          </div>
        ))}
        <div className="cc2-pane" hidden={tab !== "tool"}>
          <ToolApp
            tool={tool}
            firmName={firmName}
            learnerName={learnerName}
            tier="enterprise"
            messages={messages}
            draft={draft}
            onDraftChange={setDraft}
            onSend={send}
            canSend={!!draft.trim() && !busy}
            onNewChat={newChat}
          />
        </div>
      </BrowserFrame>
    </div>
  );
}

