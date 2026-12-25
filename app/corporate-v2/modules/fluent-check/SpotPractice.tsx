"use client";

/* AI Fluent practise "spot" on the v2 player (rollout design section 5):
 * a reply with one planted mistake, checked against its source, on the
 * learner's laptop.
 *
 *   M6   the reply about the desk's sheet; the sheet open in Excel
 *   M8   the recap of the desk's meeting; the transcript open in Teams
 *        (the meeting's Recap tab)
 *   M9   the desk's one-page note; its source open where it lives: the
 *        sheet in Excel (finance), the inbox in Outlook (general), the
 *        document in Word (the other seven desks)
 *
 * Where the reply is: a Copilot learner reads it in Copilot inside that
 * app (Excel's, Outlook's and the meeting's Copilot pane), as Copilot
 * really answers there. Word's Copilot pane cannot show a reply whose
 * sentences are picked, so for a Word document a Copilot learner reads it
 * in Copilot in Edge, as ChatGPT, Claude and Gemini learners always do: the
 * prompt sent with the file attached, the reply under it, and the source
 * open in its own app. They switch windows with the taskbar.
 *
 * The learner clicks the sentence in the reply (T3, onPickSentence). The
 * screen shows only what the software shows; the picks, the verdict and
 * its reason are in the coach. Marking is the live player's (logic.ts):
 * two tries; onComplete({ bestFluent }) on Continue once the check is
 * done. */

import "./flc.css";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { practisesOf, resolveTrack, type SpotPractise } from "@/app/ai-cleared/engine/types";
import type { PracticeCoach, PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { BrowserFrame, TOOLS } from "@/app/corporate-v2/shell/Workstation";
import { ToolApp, type ToolMessage } from "@/app/corporate-v2/tools";
import { ExcelSurface, type XlCopilotBlock, type XlCopilotMessage } from "@/app/corporate-v2/surfaces/excel/Excel";
import { ExcelMark } from "@/app/desk-ready/v2/win11/excel/xlIcons";
import { WordMark, WordSurface } from "@/app/corporate-v2/surfaces/word";
import { OutlookSurface, type Person } from "@/app/corporate-v2/surfaces/outlook";
import { TeamsRecapSurface, type RecapTab } from "@/app/corporate-v2/surfaces/teamsrecap";
import { TB_ICON, WinDesk, type TaskbarApp } from "@/app/corporate-v2/surfaces/windows/WinDesk";
import { domainOf } from "@/app/corporate-v2/modules/cyber-m6/data";
import {
  addPick,
  APP_NAME,
  appOf,
  attachmentOf,
  copilotInApp,
  fileNameOf,
  layoutOf,
  mailItemsOf,
  meetingDate,
  meetingOf,
  nextLabel,
  recapLinesOf,
  sheetsOf,
  speakersOf,
  spotHeading,
  spotHint,
  spotMiss,
  spotState,
  spotSteps,
  spotTaskbar,
  VERDICT_TONE,
  wordBlocksOf,
} from "./logic";


export default function SpotPractice({ practise, index, manifest, track, firmName: courseFirm, learnerName, tool, fill, setCoach, onComplete, onBack }: PracticeProps<SpotPractise>) {
  /* The account and documents belong to the scene's own organisation when it
   * names one (a school, a care company); otherwise to the practice company. */
  const firmName = practise.firm ?? courseFirm;
  const doc = practise.material;
  const app = doc ? appOf(doc) : null;
  /* The reply in the app's own Copilot pane, or in the tool in Edge. */
  const inPane = tool === "copilot" && !!app && copilotInApp(app);
  const err = practise.errorIndex;
  const sentences = useMemo(() => practise.sentences.map(fill), [practise.sentences, fill]);
  const prompt = fill(practise.prompt);
  const layout = layoutOf(sentences);
  const count = useMemo(() => practisesOf(resolveTrack(manifest, track).block).length, [manifest, track]);

  const [picked, setPicked] = useState<number[]>([]);
  /* Two windows: the reply first, the source behind it on the taskbar. */
  const [front, setFront] = useState<"edge" | "app">("edge");
  const [pane, setPane] = useState(true);
  const [sheet, setSheet] = useState(0);
  const [mailOpen, setMailOpen] = useState<string | null>("e0");
  const [recapTab, setRecapTab] = useState<RecapTab>("transcript");
  const [draft, setDraft] = useState("");
  /* The laptop's clock is the real one, read after mount (as the M6 to M9
   * loops do), so the inbox and the meeting are dated from today. */
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  const today = now ?? new Date(2026, 11, 4, 10, 12);
  /* The taskbar: the story's clock when the practice sets one (logic.ts). */
  const bar = spotTaskbar(practise, now);

  const pick = (i: number) => {
    const next = addPick(picked, i, err);
    if (next) setPicked(next);
  };
  const s = spotState(picked, err);
  /* AI Cleared: a first pick that is not the mistake says so, and why
   * (UAT 24 Dec, row 28). AI Fluent keeps its quiet second try. */
  const miss = manifest.course !== "ai-fluent" ? spotMiss(picked, err, practise.miss ? fill(practise.miss) : undefined) : null;

  /* ---------- the coach ---------- */
  const coach: PracticeCoach = {
    eyebrow: "Practise · spot the mistake",
    title: "Spot the mistake",
    task: fill(practise.task),
    /* UAT 12-14 point 24: how to check, as two plain steps in place of
     * "... is open in Word. Switch with the taskbar." */
    guide: doc && app && !s.done ? { id: `spot:${manifest.n}:${index}:${inPane ? "pane" : "edge"}`, steps: spotSteps(doc.title, app, inPane, practise.find ? fill(practise.find) : undefined) } : null,
    children: (
      <>
        {picked.length > 0 && (
          <div className="flc-quotes">
            {picked.map((i) => (
              <blockquote key={i} className="flc-quote" data-tone={i === err ? "ok" : "crit"}>
                {sentences[i]}
              </blockquote>
            ))}
            {s.done && !s.found && (
              <blockquote className="flc-quote" data-tone="mark">
                {sentences[err]}
              </blockquote>
            )}
          </div>
        )}
      </>
    ),
    verdict:
      s.done && s.verdict
        ? { tone: VERDICT_TONE[s.verdict], title: spotHeading(picked, err), body: <p className="flc-p">{fill(practise.why)}</p> }
        : miss
          ? { tone: "warn", title: miss.title, body: <p className="flc-p">{miss.body}</p> }
          : null,
    /* The Fluent rating word belongs to AI Fluent; AI Cleared Module 7
     * reuses this practice and shows no rating once the check is done. */
    hint: (s.done || miss) && manifest.course !== "ai-fluent" ? undefined : spotHint(picked, err),
    back: onBack,
    next: { label: nextLabel(index, count, !!manifest.final), disabled: !s.done, onClick: () => s.verdict && onComplete({ bestFluent: s.verdict }) },
  };
  const coachKey = JSON.stringify({ picked, inPane, tool, app });
  const coachRef = useRef(coach);
  coachRef.current = coach;
  useEffect(() => {
    setCoach(coachRef.current);
  }, [coachKey, setCoach]);
  /* the verdict can land below the coach's fold on a laptop */
  const showsVerdict = s.done || !!miss;
  useEffect(() => {
    if (!showsVerdict) return;
    const id = window.setTimeout(() => document.querySelector(".cv2-coach .cv2-fb")?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 80);
    return () => window.clearTimeout(id);
  }, [showsVerdict, picked.length]);

  /* ---------- the screen ---------- */
  const first = learnerName.trim() || learnerName;
  const initial = first.slice(0, 1).toUpperCase();
  const domain = domainOf(firmName);
  const me: Person = { name: learnerName, address: `${first.toLowerCase().replace(/[^a-z]/g, "")}@${domain}`, company: firmName };
  const onPickSentence = (_id: string, i: number) => pick(i);

  /* The prompt and the reply, as the learner's tool shows them. */
  const toolMessages: ToolMessage[] = [
    { id: "flc-u", role: "user", text: prompt, attachment: doc ? attachmentOf(doc) : undefined },
    { id: "flc-a", role: "assistant", text: sentences.join(layout === "lines" ? "\n\n" : " "), sentences, sentenceLayout: layout },
  ];
  const paneMessages: ToolMessage[] = [
    { id: "flc-u", role: "user", text: prompt },
    { id: "flc-a", role: "assistant", text: sentences.join(" "), sentences, sentenceLayout: layout },
  ];

  let appWindow: ReactNode = null;
  if (doc && app === "excel") {
    const blocks: XlCopilotBlock[] = layout === "lines" ? sentences.map((x) => ({ kind: "sentences", sentences: [x] })) : [{ kind: "sentences", sentences }];
    const xlMessages: XlCopilotMessage[] = [
      { id: "flc-u", role: "user", text: prompt },
      { id: "flc-a", role: "assistant", blocks },
    ];
    appWindow = (
      <ExcelSurface
        fileName={fileNameOf(doc)}
        user={learnerName}
        status="Saved"
        sheets={sheetsOf(doc)}
        active={sheet}
        onActivate={setSheet}
        initialSelection="A1"
        tool={inPane ? "copilot" : tool}
        copilot={
          inPane
            ? {
                open: pane,
                onOpen: setPane,
                messages: xlMessages,
                draft,
                onDraftChange: setDraft,
                onSend: () => undefined,
                canSend: false,
                onPickSentence,
                mode: "chat",
              }
            : undefined
        }
      />
    );
  } else if (doc && app === "word") {
    appWindow = <WordSurface fileName={fileNameOf(doc)} status="Saved" blocks={wordBlocksOf(doc)} zoom="fit" language="English (United Kingdom)" copilot={null} />;
  } else if (doc && app === "outlook") {
    const colleagues = [learnerName];
    const items = mailItemsOf(doc, me, domain, colleagues, today);
    appWindow = (
      <OutlookSurface
        me={me}
        module="mail"
        folder="inbox"
        counts={{ inbox: items.filter((m) => m.unread).length }}
        items={items.map((m) => (m.id === mailOpen ? { ...m, unread: false } : m))}
        openId={mailOpen}
        onOpen={setMailOpen}
        people={items.map((m) => m.from)}
        tool={inPane ? "copilot" : tool}
        copilot={
          inPane
            ? {
                pane: pane
                  ? {
                      messages: paneMessages,
                      draft,
                      onDraftChange: setDraft,
                      onSend: () => undefined,
                      canSend: false,
                      onPickSentence,
                    }
                  : null,
                onPane: setPane,
              }
            : undefined
        }
      />
    );
  } else if (doc && app === "teams") {
    const { lines, seconds } = recapLinesOf(doc);
    const { day, minutes } = meetingOf(doc.kind);
    const speakers = speakersOf(doc);
    const date = meetingDate(day, today);
    const end = `09:${String(minutes).padStart(2, "0")}`;
    appWindow = (
      <TeamsRecapSurface
        me={{ name: learnerName }}
        firmName={firmName}
        meeting={{
          title: doc.title,
          when: `${date} 09:00 - ${end}`,
          seconds,
          attendees: [...speakers.map((name) => ({ name })), ...(speakers.includes(learnerName) ? [] : [{ name: learnerName }])],
          organiser: speakers[0],
          recordedBy: speakers[0],
          recordedAt: `${date.split("/").reverse().join("-")} 09:00 UTC`,
        }}
        notes={[]}
        tasks={[]}
        transcript={lines}
        tab={recapTab}
        onTab={setRecapTab}
        tool={inPane ? "copilot" : tool}
        aiNotes={false}
        copilot={
          inPane && pane
            ? {
                messages: paneMessages,
                draft,
                onDraftChange: setDraft,
                onSend: () => undefined,
                canSend: false,
                onPickSentence,
              }
            : null
        }
        onCopilot={setPane}
        listPreview={`Meeting ended: ${minutes}m`}
      />
    );
  }

  const tl = TOOLS[tool];
  const edgeWindow = inPane ? null : (
    <BrowserFrame tabs={[{ id: "tool", title: tl.tabTitle, icon: tl.logo, url: tl.url }]} active="tool" initials={initial}>
      <ToolApp
        tool={tool}
        tier="enterprise"
        firmName={firmName}
        learnerName={learnerName}
        recents={manifest.sim?.recents}
        messages={toolMessages}
        draft={draft}
        onDraftChange={setDraft}
        onSend={() => undefined}
        canSend={false}
        onPickSentence={onPickSentence}
      />
    </BrowserFrame>
  );

  const showing: "edge" | "app" = !app ? "edge" : inPane ? "app" : front;
  const appIcon = app === "excel" ? <ExcelMark size={24} /> : app === "word" ? <WordMark s={24} /> : null;
  const apps: TaskbarApp[] = [
    { id: "explorer", label: "File Explorer", icon: TB_ICON.explorer },
    { id: "edge", label: "Microsoft Edge", icon: TB_ICON.edge, running: !inPane, active: showing === "edge", onClick: inPane ? undefined : () => setFront("edge") },
    { id: "outlook", label: "Outlook", icon: TB_ICON.outlook, running: true, active: app === "outlook" && showing === "app", onClick: app === "outlook" ? () => setFront("app") : undefined },
    { id: "teams", label: "Microsoft Teams", icon: TB_ICON.teams, running: true, active: app === "teams" && showing === "app", onClick: app === "teams" ? () => setFront("app") : undefined },
    ...(appIcon && app ? [{ id: app, label: APP_NAME[app], icon: appIcon, running: true, active: showing === "app", onClick: () => setFront("app") }] : []),
  ];

  return (
    <div className="flc" data-practice="spot" data-app={app ?? "none"} data-where={inPane ? "pane" : "edge"} data-front={showing}>
      <WinDesk apps={apps} time={bar.time} date={bar.date}>
        {edgeWindow && (
          <div className="flc-win" data-win="edge" hidden={showing !== "edge"}>
            {edgeWindow}
          </div>
        )}
        {appWindow && (
          <div className="flc-win" data-win="app" hidden={showing !== "app"}>
            {appWindow}
          </div>
        )}
      </WinDesk>
    </div>
  );
}
