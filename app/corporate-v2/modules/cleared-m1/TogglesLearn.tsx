"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BrowserFrame, TOOLS, type BrowserTab } from "@/app/corporate-v2/shell/Workstation";
import { GEMINI_HISTORY_URL, GeminiHistoryPage, ToolApp, signedInEmail, type ToolSettingsOpen, type ToolTier } from "@/app/corporate-v2/tools";
import type { SoftwareLearnProps } from "@/app/corporate-v2/player/learn/types";
import { D } from "@/app/corporate-v2/tools/drawn";
import { STEPS, WHERE, WHERE_ICON, allTouched, isOn, leftToFlip, showPlan, switchKind, switchTitle, trainingHiddenAtWork, type SwitchKind } from "./logic";
import "./cleared-m1.css";

export { isToolSwitches } from "./logic";

/* AI Cleared Module 1, Learn "the three switches" (rollout design section
 * 5, surface T1). The learner's own tool at full size in Edge, on a
 * personal account, with its real settings open on the data controls.
 * The three switches are the tool's own controls: the training switch in
 * settings (Gemini: on the Gemini History page, open in its own tab), the
 * temporary or incognito chat button, and the account menu's switch to the
 * firm's work account. The coach lists the three with what each does in
 * the state the tool is in now, in the manifest's words, between the lead
 * and the note (the Learn hook's body). Continue waits until each switch
 * has been flipped once, as in the live player. */

export default function TogglesLearn({ screen, t, learnerName, firm, tool, setCoach }: SoftwareLearnProps<"toggles">) {
  const firmName = firm.name;
  const gemini = tool === "gemini";

  const [tier, setTier] = useState<ToolTier>("consumer-free");
  /* consumer tiers ship with training on */
  const [training, setTraining] = useState(true);
  const [temporary, setTemporary] = useState(false);
  const [settings, setSettings] = useState<ToolSettingsOpen>(gemini ? false : "data");
  const [menu, setMenu] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<SwitchKind, true>>>({});
  const [last, setLast] = useState<SwitchKind | null>(null);
  /* Owner 2026-12-10: show where each control is. Hovering a card glows
   * its control in the tool; "Show me" also brings it on screen. The glow
   * from "Show me" stays until that control is used. */
  const [hover, setHover] = useState<SwitchKind | null>(null);
  const [point, setPoint] = useState<SwitchKind | null>(null);
  /* Gemini keeps its training switch on the Gemini History page, which it
   * opens in a new tab: that tab is open and in front from the start. */
  const [historyTab, setHistoryTab] = useState(gemini);
  const [active, setActive] = useState<"tool" | "history">(gemini ? "history" : "tool");

  const touch = useCallback((k: SwitchKind) => {
    setTouched((m) => (m[k] ? m : { ...m, [k]: true }));
    setLast(k);
    setPoint((p) => (p === k ? null : p));
  }, []);
  const onTraining = useCallback((on: boolean) => { setTraining(on); touch("training"); }, [touch]);
  const onTemporary = useCallback((on: boolean) => { setTemporary(on); touch("temporary"); }, [touch]);
  const onSwitchAccount = useCallback((to: "work" | "personal") => {
    setTier(to === "work" ? "enterprise" : "consumer-free");
    touch("account");
  }, [touch]);
  const onOpenUrl = useCallback((url: string) => {
    if (url === GEMINI_HISTORY_URL) {
      setHistoryTab(true);
      setActive("history");
    }
  }, []);

  const showMe = useCallback((k: SwitchKind) => {
    const plan = showPlan(tool, k);
    /* UAT 12-24 row 48: the work account has no training switch, so
     * "Show me" goes back to the personal account first */
    if (k === "training" && tier === "enterprise" && trainingHiddenAtWork(tool)) setTier("consumer-free");
    setMenu(plan.menu);
    if (plan.settings === "closed") setSettings(false);
    else {
      /* reopen, so the settings land on their data section again */
      setSettings(false);
      window.requestAnimationFrame(() => setSettings("data"));
    }
    if (plan.tab === "history") setHistoryTab(true);
    setActive(plan.tab);
    setPoint(k);
  }, [tool, tier]);

  /* UAT 12-24 row 51: Claude lists "Help improve Claude" last on its
   * Privacy page, below the fold in a short window. When the settings
   * open, the page scrolls just far enough to show it. */
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (tool !== "claude" || !settings || active !== "tool") return;
    const id = window.requestAnimationFrame(() => {
      const sw = root.current?.querySelector<HTMLElement>('[aria-label="Help improve Claude"]');
      const row = sw?.closest<HTMLElement>(".cld-setp-row") ?? sw;
      const page = row?.closest<HTMLElement>(".cld-setp");
      if (!row || !page) return;
      const below = row.getBoundingClientRect().bottom - page.getBoundingClientRect().bottom;
      if (below > 0) page.scrollTop += below + 16;
    });
    return () => window.cancelAnimationFrame(id);
  }, [tool, settings, active, tier]);

  const kinds = useMemo(() => screen.toggles.map((g, i) => switchKind(g.label, i)), [screen.toggles]);
  const work = tier === "enterprise";
  const done = allTouched(kinds, touched);
  const left = leftToFlip(kinds, touched);

  /* ---- the coach part: the three switches, and the gate ---- */
  useEffect(() => {
    const world = { training, temporary, work };
    setCoach({
      hold: !done,
      body: (
        <div className="cc1-sws">
          <span className="cv2-label">In {TOOLS[tool].name}</span>
          {/* UAT 12-24 row 46: the gate, bold and at the top */}
          {!done && <p className="cc1-sw-hint">Flip each switch once to continue ({left} left)</p>}
          {screen.toggles.map((g, i) => {
            const k = kinds[i];
            const on = isOn(k, world);
            return (
              <section
                key={i}
                className="cc1-sw"
                data-on={on ? "1" : "0"}
                data-touched={touched[k] ? "1" : "0"}
                data-last={last === k ? "1" : "0"}
                data-point={point === k ? "1" : "0"}
                onMouseEnter={() => setHover(k)}
                onMouseLeave={() => setHover((h) => (h === k ? null : h))}
              >
                <div className="cc1-sw-head">
                  <b>{t(switchTitle(tool, k, g.label))}</b>
                  <span className="cc1-sw-state">{on ? "On" : "Off"}</span>
                </div>
                <small className="cc1-sw-where">
                  <span className="cc1-sw-ic" aria-hidden><D n={WHERE_ICON[tool][k].n} dashed={WHERE_ICON[tool][k].dashed} /></span>
                  {WHERE[tool][k]}
                </small>
                <p className="cc1-sw-steps">
                  {STEPS[tool][k]}{" "}
                  <button type="button" className="cc1-sw-show" onClick={() => showMe(k)} onFocus={() => setHover(k)} onBlur={() => setHover((h) => (h === k ? null : h))}>Show me</button>
                </p>
                <p className="cc1-sw-says">{t(on ? g.on : g.off)}</p>
                {k === "training" && work && !touched.training && trainingHiddenAtWork(tool) && (
                  <p className="cc1-sw-back">Your work account does not show this switch. Switch back to your personal account to flip it.</p>
                )}
              </section>
            );
          })}
        </div>
      ),
    });
  }, [setCoach, done, left, training, temporary, work, tool, screen.toggles, kinds, touched, last, t, point, showMe]);

  const tl = TOOLS[tool];
  const tabs: BrowserTab[] = [{ id: "tool", title: tl.tabTitle, icon: tl.logo, url: tl.url }];
  if (historyTab) tabs.push({ id: "history", title: "Gemini History", icon: "/corporate-v2/brand/gemini.svg", url: GEMINI_HISTORY_URL });
  const email = signedInEmail({ learnerName, firmName, tier });

  return (
    <div ref={root} className="cc1" data-screen="toggles" data-tool={tool} data-point={hover ?? point ?? undefined} data-settings={settings ? "1" : "0"} data-tab={active}>
      <BrowserFrame
        tabs={tabs}
        active={active}
        onTab={(id) => setActive(id === "history" ? "history" : "tool")}
        onCloseTab={(id) => {
          if (id !== "history") return;
          setHistoryTab(false);
          setActive("tool");
        }}
        initials={learnerName.slice(0, 1).toUpperCase()}
      >
        <div className="cc1-pane" data-on={active === "tool" ? "1" : "0"}>
          <ToolApp
            tool={tool}
            tier={tier}
            tierDetail
            firmName={firmName}
            learnerName={learnerName}
            messages={[]}
            draft=""
            onDraftChange={() => undefined}
            onSend={() => undefined}
            canSend={false}
            training={training}
            onTrainingChange={onTraining}
            temporary={temporary}
            onTemporaryChange={onTemporary}
            settingsOpen={settings}
            onSettingsOpenChange={setSettings}
            accountMenuOpen={menu}
            onAccountMenuOpenChange={setMenu}
            onSwitchAccount={onSwitchAccount}
            onOpenUrl={onOpenUrl}
          />
        </div>
        {historyTab && (
          <div className="cc1-pane" data-on={active === "history" ? "1" : "0"}>
            <GeminiHistoryPage learnerName={learnerName} tier={tier} email={email} training={training} onTrainingChange={onTraining} />
          </div>
        )}
      </BrowserFrame>
    </div>
  );
}
