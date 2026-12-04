"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BrowserFrame, Coach, TOOLS, Workstation, type BrowserTab, type ToolId } from "../shell/Workstation";
import { scriptedReply } from "@/app/ai-cleared/engine/scripted";
import { MODULE_4 } from "@/app/ai-cleared/manifests/module4";
import { FLUENT_MODULE_6 } from "@/app/ai-fluent/manifests/module6";
import { FLUENT_MODULE_7 } from "@/app/ai-fluent/manifests/module7";
import { GEMINI_HISTORY_URL, GeminiHistoryPage, SourcePage, ToolApp, signedInEmail, sourceTab, useToolChat, type ToolCitation, type ToolMessage, type ToolSettingsOpen, type ToolTier } from "./index";
import "./gallery.css";

/* The tool gallery: one tool, full size, for visual review against the
 * reference captures. The coach strip switches tool, tier, state and
 * (Copilot and Claude) theme. The composer is live with scripted replies.
 * The later states (settings, citations, sentences, temporary chat, the
 * account menu) show the T1 to T3 additions with content from the course
 * manifests; source tab bodies are review samples only. */

export type GalleryState = "empty" | "reply" | "settings" | "account" | "temporary" | "citations" | "citations-m4" | "sentences";

const SAMPLE: ToolMessage[] = [
  { id: "s1", role: "user", text: "Give me three tips for writing a clear work email, briefly." },
  {
    id: "s2",
    role: "assistant",
    text: "1. **Put the point first:** say what you need in the opening line, before any background.\n2. **One email, one topic:** a second request gets its own email, so neither gets lost.\n3. **End with the next step:** name who does what, and by when.",
  },
];

/* Fluent M7 Learn "sources": the reply and its four sources. Addresses
 * and the invented handbook's site are review samples. */
type SourcesLearn = { prompt: string; reply: string; sources: { label: string; real: boolean }[] };
const M7 = FLUENT_MODULE_7.learn.find((l) => l.kind === "sources") as unknown as SourcesLearn;
const M7_CITES: ToolCitation[] = [
  { n: 1, title: "Late Payment of Commercial Debts (Interest) Act 1998", site: "legislation.gov.uk", url: "https://www.legislation.gov.uk/ukpga/1998/20/contents" },
  { n: 2, title: "Late commercial payments: charging interest and debt recovery", site: "gov.uk", url: "https://www.gov.uk/late-commercial-payments-interest-debt-recovery" },
  { n: 3, title: "Bank Rate", site: "bankofengland.co.uk", url: "https://www.bankofengland.co.uk/monetary-policy/the-interest-rate-bank-rate" },
  { n: 4, title: "Late Payment Interest Calculator Handbook 2026", site: "fsb.org.uk", url: "https://www.fsb.org.uk/resources/late-payment-interest-calculator-handbook-2026", invented: true, missing: "missing" },
];
const M7_BODY: Record<number, string[]> = {
  1: ["An Act to make provision with respect to interest on the late payment of certain debts arising under commercial contracts for the supply of goods or services; and for connected purposes."],
  2: ["You can claim interest and debt recovery costs if another business is late paying for goods or services.", "If you agree a payment date, it must usually be within 30 days for public authorities or 60 days for business transactions."],
  3: ["Bank Rate is the single most important interest rate in the UK. In the news, it is sometimes called the Bank of England base rate or even just the interest rate."],
};

/* Cleared M4 Learn "sources": parenthesised markers; the invented journal
 * has no site at all, so its address does not resolve. */
const M4 = MODULE_4.learn.find((l) => l.kind === "sources") as unknown as SourcesLearn;
const M4_CITES: ToolCitation[] = [
  { n: 1, title: "Guidance on contract terms", site: "bics.org.uk", url: "https://www.bics.org.uk/guidance/contract-terms" },
  { n: 2, title: "Facilities Contracts Review, volume 12", site: "facilitiescontractsreview.co.uk", url: "https://www.facilitiescontractsreview.co.uk/volume-12", invented: true, missing: "no-site" },
  { n: 3, title: "Consumer Rights Act 2015, section 57", site: "legislation.gov.uk", url: "https://www.legislation.gov.uk/ukpga/2015/15/section/57" },
];

/* Fluent M6 finance practice "spot": the prompt and the five sentences. */
type SpotPractise = { kind: "spot"; prompt: string; sentences: string[] };
const M6_SPOT = FLUENT_MODULE_6.tracks.finance?.practises?.find((p) => p.kind === "spot") as unknown as SpotPractise;

function stateMessages(state: GalleryState): ToolMessage[] {
  switch (state) {
    case "reply":
      return SAMPLE;
    case "citations":
      return [
        { id: "c1", role: "user", text: M7.prompt },
        { id: "c2", role: "assistant", text: M7.reply, citations: M7_CITES },
      ];
    case "citations-m4":
      return [
        { id: "d1", role: "user", text: M4.prompt },
        { id: "d2", role: "assistant", text: M4.reply, citations: M4_CITES, citeMarkers: "parens" },
      ];
    case "sentences":
      return [
        { id: "t1", role: "user", text: M6_SPOT.prompt },
        { id: "t2", role: "assistant", text: M6_SPOT.sentences.join(" "), sentences: M6_SPOT.sentences },
      ];
    default:
      return [];
  }
}

const IDS: ToolId[] = ["copilot", "chatgpt", "claude", "gemini"];
const TIERS: { id: ToolTier; label: string }[] = [
  { id: "enterprise", label: "Work account" },
  { id: "consumer-paid", label: "Personal, paid" },
  { id: "consumer-free", label: "Personal, free" },
];
const STATES: { id: GalleryState; label: string }[] = [
  { id: "empty", label: "Empty" },
  { id: "reply", label: "With a reply" },
  { id: "settings", label: "Settings" },
  { id: "account", label: "Account menu" },
  { id: "temporary", label: "Temporary chat" },
  { id: "citations", label: "Citations" },
  { id: "citations-m4", label: "Citations, no site" },
  { id: "sentences", label: "Clickable sentences" },
];

type ExtraTab = BrowserTab & { citation?: ToolCitation; history?: boolean };

export default function Gallery({ initialTool, initialTier, initialState, initialTheme, initialDetail = false }: { initialTool: ToolId; initialTier: ToolTier; initialState: GalleryState; initialTheme: "light" | "dark"; initialDetail?: boolean }) {
  const [tool, setTool] = useState<ToolId>(initialTool);
  const [tier, setTier] = useState<ToolTier>(initialTier);
  const [state, setState] = useState<GalleryState>(initialState);
  const [theme, setTheme] = useState<"light" | "dark">(initialTheme);
  const [detail, setDetail] = useState(initialDetail);
  const [tabs, setTabs] = useState<ExtraTab[]>([]);
  const [active, setActive] = useState<string>(initialTool);
  const [picked, setPicked] = useState<number | null>(null);
  const [settings, setSettings] = useState<ToolSettingsOpen>(initialState === "settings" ? "data" : false);
  const [menu, setMenu] = useState(initialState === "account");
  const [temporary, setTemporary] = useState(initialState === "temporary");
  const [training, setTraining] = useState(true);
  const reply = useCallback((p: string) => scriptedReply(2, "finance", p), []);
  const chat = useToolChat({ reply });
  const { setMessages, newChat } = chat;
  const extended = state !== "empty" && state !== "reply";

  useEffect(() => {
    newChat();
    setMessages(stateMessages(state));
    setTabs([]);
    setActive(tool);
    setPicked(null);
    setSettings(state === "settings" ? "data" : false);
    setMenu(state === "account");
    setTemporary(state === "temporary");
  }, [state, tool, newChat, setMessages]);

  useEffect(() => {
    const q = new URLSearchParams({ tool, tier, state });
    if (theme === "dark") q.set("theme", "dark");
    if (detail) q.set("detail", "1");
    try {
      window.history.replaceState(null, "", `?${q.toString()}`);
    } catch {
      /* address bar not writable: nothing lost */
    }
  }, [tool, tier, state, theme, detail]);

  const open = useCallback((t: ExtraTab) => {
    setTabs((ts) => (ts.some((x) => x.id === t.id) ? ts : [...ts, t]));
    setActive(t.id);
  }, []);
  const openCitation = useCallback((c: ToolCitation) => open({ ...sourceTab(c), citation: c }), [open]);
  const openUrl = useCallback((url: string, title: string) => {
    if (url === GEMINI_HISTORY_URL) open({ id: "gem-history", title, url, icon: "/corporate-v2/brand/gemini.svg", history: true });
  }, [open]);

  const t = TOOLS[tool];
  const allTabs: BrowserTab[] = useMemo(() => [{ id: tool, title: t.tabTitle, icon: t.logo, url: t.url }, ...tabs], [tool, t, tabs]);
  const seg = <T extends string>(items: { id: T; label: string }[], on: T, set: (v: T) => void) => (
    <div className="gal-seg" role="group">
      {items.map((it) => (
        <button key={it.id} type="button" className={it.id === on ? "on" : ""} onClick={() => set(it.id)}>{it.label}</button>
      ))}
    </div>
  );
  const cur = tabs.find((x) => x.id === active);

  /* the T1 to T3 props, passed only in the new states so the first two
   * states render the tools exactly as approved */
  const extras = extended
    ? {
        tierDetail: detail,
        settingsOpen: settings,
        onSettingsOpenChange: setSettings,
        accountMenuOpen: menu,
        onAccountMenuOpenChange: setMenu,
        temporary,
        onTemporaryChange: setTemporary,
        training,
        onTrainingChange: setTraining,
        onSwitchAccount: (to: "work" | "personal") => setTier(to === "work" ? "enterprise" : "consumer-free"),
        onOpenUrl: openUrl,
        onOpenCitation: openCitation,
        webSearch: state === "citations" || state === "citations-m4",
        onPickSentence: (_id: string, i: number) => setPicked(i),
      }
    : detail
      ? { tierDetail: true }
      : {};

  return (
    <Workstation
      course="AI CLEARED"
      firm="Marlow Fenwick LLP"
      where="Tool gallery"
      steps={1}
      at={0}
      tool={tool}
      exitHref="/dev/corporate-v2"
      coach={
        <Coach eyebrow="Review" title="The four tools, full size" task="Compare each tool with the real one. The composer is live: type, press Enter, and a scripted reply streams in.">
          <div className="cv2-label">Tool</div>
          {seg(IDS.map((id) => ({ id, label: TOOLS[id].name })), tool, setTool)}
          <div className="cv2-label">Account</div>
          {seg(TIERS, tier, setTier)}
          <div className="cv2-label">State</div>
          {seg(STATES.slice(0, 2), state, setState)}
          {(tool === "copilot" || tool === "claude") && (
            <>
              <div className="cv2-label">Theme</div>
              {seg([{ id: "light" as const, label: "Light" }, { id: "dark" as const, label: "Dark" }], theme, setTheme)}
            </>
          )}
          <div className="cv2-label">More states</div>
          {seg(STATES.slice(2), state, setState)}
          <div className="cv2-label">Account row</div>
          {seg([{ id: "0", label: "As approved" }, { id: "1", label: "Plan spelled out" }], detail ? "1" : "0", (v) => setDetail(v === "1"))}
          {state === "sentences" && <p className="gal-note">Clicked sentence: {picked === null ? "none yet" : picked + 1}</p>}
        </Coach>
      }
    >
      <BrowserFrame tabs={allTabs} active={active} onTab={setActive} onCloseTab={(id) => { if (id === tool) return; setTabs((ts) => ts.filter((x) => x.id !== id)); setActive(tool); }} initials="H">
        <div className="gal-pane" data-on={active === tool ? "1" : "0"}>
          <ToolApp
            key={`${tool}-${tier}`}
            tool={tool}
            firmName="Marlow Fenwick LLP"
            learnerName="Hannah"
            tier={tier}
            theme={theme}
            messages={chat.messages}
            draft={chat.draft}
            onDraftChange={chat.setDraft}
            onSend={chat.send}
            canSend={chat.canSend}
            onNewChat={chat.newChat}
            {...extras}
          />
        </div>
        {cur && (
          <div className="gal-pane" data-on="1">
            {cur.history ? (
              <GeminiHistoryPage learnerName="Hannah" tier={tier} email={signedInEmail({ learnerName: "Hannah", firmName: "Marlow Fenwick LLP", tier })} training={training} onTrainingChange={setTraining} />
            ) : cur.citation ? (
              <SourcePage citation={cur.citation} body={M7_BODY[cur.citation.n] && state === "citations" ? M7_BODY[cur.citation.n] : []} date={cur.citation.site === "gov.uk" ? "6 April 2026" : undefined} />
            ) : null}
          </div>
        )}
      </BrowserFrame>
    </Workstation>
  );
}
