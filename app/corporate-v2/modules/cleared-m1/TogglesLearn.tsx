"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { LearnScreen } from "@/app/ai-cleared/engine/types";
import { BrowserFrame, TOOLS, type BrowserTab } from "@/app/corporate-v2/shell/Workstation";
import { GEMINI_HISTORY_URL, GeminiHistoryPage, ToolApp, signedInEmail, type ToolSettingsOpen, type ToolTier } from "@/app/corporate-v2/tools";
import { WHERE, allTouched, isOn, switchKind, toolFromLabel, type SwitchKind } from "./logic";
import "./cleared-m1.css";

export { isToolSwitches } from "./logic";

/* AI Cleared Module 1, Learn "the three switches" (rollout design section
 * 5, surface T1). The learner's own tool at full size in Edge, on a
 * personal account, with its real settings open on the data controls.
 * The three switches are the tool's own controls: the training switch in
 * settings (Gemini: on the Gemini History page, open in its own tab), the
 * temporary or incognito chat button, and the account menu's switch to the
 * firm's work account. The coach lists the three with what each does in
 * the state the tool is in now, in the manifest's words.
 *
 * Same props as the player's TogglesLearn placeholder: the screen and the
 * player's fill. The player does not hand a Learn screen the tool, the
 * learner's name or a way to set the coach, so:
 *  - the tool is read back from the player's own {{tool}} fill, the firm
 *    from {{firm.name}};
 *  - the learner's name is an optional prop (the dev preview's name until
 *    the player passes it);
 *  - the coach part is portalled into the coach strip, between the lead
 *    and the note. The clean fix is a coach hook for software Learn
 *    screens in player/learn/Learn.tsx (see the builder's report). */

type Props = {
  screen: Extract<LearnScreen, { kind: "toggles" }>;
  t: (s: string) => string;
  learnerName?: string;
};

/* The dev preview's learner, until the player passes the real one. */
const FALLBACK_NAME = "Hannah";

export default function TogglesLearn({ screen, t, learnerName = FALLBACK_NAME }: Props) {
  const tool = toolFromLabel(t("{{tool}}"));
  const firmName = t("{{firm.name}}");
  const gemini = tool === "gemini";

  const [tier, setTier] = useState<ToolTier>("consumer-free");
  /* consumer tiers ship with training on */
  const [training, setTraining] = useState(true);
  const [temporary, setTemporary] = useState(false);
  const [settings, setSettings] = useState<ToolSettingsOpen>(gemini ? false : "data");
  const [menu, setMenu] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<SwitchKind, true>>>({});
  const [last, setLast] = useState<SwitchKind | null>(null);
  /* Gemini keeps its training switch on the Gemini History page, which it
   * opens in a new tab: that tab is open and in front from the start. */
  const [historyTab, setHistoryTab] = useState(gemini);
  const [active, setActive] = useState<"tool" | "history">(gemini ? "history" : "tool");

  const touch = useCallback((k: SwitchKind) => {
    setTouched((m) => (m[k] ? m : { ...m, [k]: true }));
    setLast(k);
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

  const kinds = useMemo(() => screen.toggles.map((g, i) => switchKind(g.label, i)), [screen.toggles]);
  const world = { training, temporary, work: tier === "enterprise" };
  const done = allTouched(kinds, touched);

  /* ---- the coach part, portalled into the coach strip ---- */
  const slot = useCoachSlot();
  const coach = (
    <div className="cc1-sws">
      <span className="cv2-label">In {TOOLS[tool].name}</span>
      {screen.toggles.map((g, i) => {
        const k = kinds[i];
        const on = isOn(k, world);
        return (
          <section key={i} className="cc1-sw" data-on={on ? "1" : "0"} data-touched={touched[k] ? "1" : "0"} data-last={last === k ? "1" : "0"}>
            <div className="cc1-sw-head">
              <b>{t(g.label)}</b>
              <span className="cc1-sw-state">{on ? "On" : "Off"}</span>
            </div>
            <small className="cc1-sw-where">{WHERE[tool][k]}</small>
            <p className="cc1-sw-says">{t(on ? g.on : g.off)}</p>
          </section>
        );
      })}
      {!done && <p className="cc1-sw-hint">Flip each switch once</p>}
    </div>
  );

  const tl = TOOLS[tool];
  const tabs: BrowserTab[] = [{ id: "tool", title: tl.tabTitle, icon: tl.logo, url: tl.url }];
  if (historyTab) tabs.push({ id: "history", title: "Gemini History", icon: "/corporate-v2/brand/gemini.svg", url: GEMINI_HISTORY_URL });
  const email = signedInEmail({ learnerName, firmName, tier });

  return (
    <div className="cc1" data-screen="toggles" data-tool={tool}>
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
            <GeminiHistoryPage learnerName={learnerName} email={email} training={training} onTrainingChange={onTraining} />
          </div>
        )}
      </BrowserFrame>
      {slot && createPortal(coach, slot)}
    </div>
  );
}

/* A place in the coach strip for this screen's part: after the lead, before
 * the note (or the firm's rules). Removed when the screen goes. */
function useCoachSlot(): HTMLElement | null {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const scroll = document.querySelector(".cv2-coach .cv2-coach-scroll");
    if (!scroll) return;
    const el = document.createElement("div");
    el.className = "cc1-coach-slot";
    const before = scroll.querySelector(":scope > .cvp-coach-note") ?? scroll.querySelector(":scope > .cv2-rules");
    if (before) scroll.insertBefore(el, before);
    else scroll.appendChild(el);
    setSlot(el);
    return () => {
      el.remove();
      setSlot(null);
    };
  }, []);
  return slot;
}
