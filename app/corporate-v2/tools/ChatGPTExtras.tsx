"use client";

import { useLayoutEffect, useState, type ReactNode } from "react";
import type { ToolCitation, ToolMessage, ToolProps, ToolSettingsOpen } from "./types";
import { D } from "./drawn";
import { CONNECT_NOTE, CiteChip, SIGN_OUT_NOTE, SimSelect, Switch, UPGRADE_NOTE, citeLookup, faviconFor, opensText, signedInEmail, useDismiss, type Sim } from "./extras";
import "./chatgpt-x.css";

/* ChatGPT T1 to T2 additions: the account menu, the Settings dialog on
 * Data controls with the "Model improvement" dialog, the Temporary Chat
 * screen, the citation pills, the Sources button and the Search chip.
 * Setting names verified against help.openai.com (Data controls FAQ and
 * Temporary Chat FAQ, 2026-12-04): "Settings", "Data controls", "Improve
 * the model for everyone", "Temporary chat", 30 days. The other tab names
 * and row labels are from the signed-in app as remembered, not captured. */

export function GptAccountMenu({ p, sim, close, openSettings }: { p: ToolProps; sim: Sim; close: () => void; openSettings: (tab?: GptTab) => void }) {
  const ref = useDismiss(true, close);
  /* UAT 12-24 row 47: in a short window the menu ran off the top of the
   * rail with no way to reach its first rows. It keeps to the room above
   * the account row and scrolls inside. */
  useLayoutEffect(() => {
    const el = ref.current;
    const rail = el?.closest(".gpt-rail");
    const anchor = el?.parentElement;
    if (!el || !rail || !anchor) return;
    const fit = () => {
      const room = anchor.getBoundingClientRect().top - rail.getBoundingClientRect().top - 8;
      el.style.maxHeight = room > 0 ? `${Math.floor(room)}px` : "";
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [ref]);
  const note = (t: string) => { sim.say(t); close(); };
  const tier = p.tier ?? "enterprise";
  const work = tier === "enterprise";
  const switching = work || !!p.onSwitchAccount;
  return (
    <div className="gpt-am" ref={ref} role="menu">
      <div className="gpt-am-mail"><D n="user" /><span>{signedInEmail(p)}</span></div>
      {switching && (
        <>
          <div className="gpt-am-sep" />
          <div className="gpt-am-h">Workspaces</div>
          <button type="button" className="gpt-am-i" role="menuitem" onClick={() => { if (work) p.onSwitchAccount?.("personal"); close(); }}>
            <span className="gpt-am-ws">{(p.learnerName[0] || "P").toUpperCase()}</span>
            <span className="grow">Personal account</span>
            {!work && <D n="check" />}
          </button>
          <button type="button" className="gpt-am-i" role="menuitem" onClick={() => { if (!work) p.onSwitchAccount?.("work"); close(); }}>
            <span className="gpt-am-ws firm">{(p.firmName[0] || "W").toUpperCase()}</span>
            <span className="grow">{p.firmName}</span>
            {work && <D n="check" />}
          </button>
        </>
      )}
      <div className="gpt-am-sep" />
      {!work && <button type="button" className="gpt-am-i" role="menuitem" onClick={() => note(UPGRADE_NOTE)}><D n="gem" /><span className="grow">Upgrade plan</span></button>}
      <button type="button" className="gpt-am-i" role="menuitem" onClick={() => { openSettings("personalization"); close(); }}><D n="sliders" /><span className="grow">Personalization</span></button>
      <button type="button" className="gpt-am-i" role="menuitem" onClick={() => { openSettings(); close(); }}><D n="settings" /><span className="grow">Settings</span></button>
      <div className="gpt-am-sep" />
      <button type="button" className="gpt-am-i" role="menuitem" onClick={() => note(opensText("the Help Centre"))}><D n="help" /><span className="grow">Help</span><D n="chevronRight" className="tail" /></button>
      <button type="button" className="gpt-am-i" role="menuitem" onClick={() => note(SIGN_OUT_NOTE)}><D n="logout" /><span className="grow">Log out</span></button>
    </div>
  );
}

const TABS: { id: GptTab; label: string; icon: string }[] = [
  { id: "general", label: "General", icon: "settings" },
  { id: "notifications", label: "Notifications", icon: "bell" },
  { id: "personalization", label: "Personalization", icon: "sliders" },
  { id: "apps", label: "Apps", icon: "apps" },
  { id: "data", label: "Data controls", icon: "database" },
  { id: "security", label: "Security", icon: "lock" },
  { id: "account", label: "Account", icon: "user" },
];
export type GptTab = "general" | "notifications" | "personalization" | "apps" | "data" | "security" | "account";

/** What the learner sets in ChatGPT's settings, kept for the visit. The
 * training switch is the tool's own state (useToolExtras). */
export const GPT_PREFS = {
  theme: "System",
  accent: "Default",
  lang: "Auto-detect",
  voice: "Auto-detect",
  followups: true,
  push: true,
  tasks: "Push and email",
  custom: true,
  memories: true,
  history: true,
  mfa: false,
};
export type GptPrefs = typeof GPT_PREFS;

type SetProps = {
  p: ToolProps;
  open: ToolSettingsOpen;
  setOpen: (v: ToolSettingsOpen) => void;
  training: boolean;
  setTraining: (v: boolean) => void;
  prefs: GptPrefs;
  setPref: <K extends keyof GptPrefs>(k: K, v: GptPrefs[K]) => void;
  sim: Sim;
  /** The tab it opens on (Data controls unless the menu asked for another). */
  startTab?: GptTab;
};

export function GptSettings(props: SetProps) {
  if (!props.open) return null;
  return <GptSettingsDialog {...props} />;
}

function GptSettingsDialog({ p, setOpen, training, setTraining, prefs, setPref, sim, startTab = "data" }: SetProps) {
  const [tab, setTab] = useState<GptTab>(startTab);
  const [improve, setImprove] = useState(false);
  const work = (p.tier ?? "enterprise") === "enterprise";
  const email = signedInEmail(p);
  const label = TABS.find((t) => t.id === tab)?.label ?? "";
  const row = (text: ReactNode, control: ReactNode) => <div className="gpt-set-row"><span className="gpt-set-l">{text}</span>{control}</div>;
  const btn = (text: string, run: () => void, red?: boolean) => <button type="button" className={`gpt-set-btn${red ? " red" : ""}`} onClick={run}>{text}</button>;
  const sw = (k: "followups" | "push" | "custom" | "memories" | "history" | "mfa", text: string) => <Switch prefix="gpt" on={prefs[k]} onChange={(v) => setPref(k, v)} label={text} />;
  const sel = (k: "theme" | "accent" | "lang" | "voice" | "tasks", text: string, options: string[]) => <SimSelect value={prefs[k]} options={options} onChange={(v) => setPref(k, v)} label={text} />;
  const two = (b: string, s: string) => <><b>{b}</b><small>{s}</small></>;
  return (
    <div className="gpt-dim" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
      <div className="gpt-set" role="dialog" aria-label="Settings">
        <nav className="gpt-set-nav">
          <button type="button" className="gpt-ib gpt-set-x" aria-label="Close" onClick={() => setOpen(false)}><D n="close" /></button>
          {TABS.map((t) => (
            <button type="button" key={t.id} className="gpt-set-tab" data-on={t.id === tab ? "1" : "0"} aria-current={t.id === tab ? "page" : undefined} onClick={() => setTab(t.id)}>
              <D n={t.icon} /><span>{t.label}</span>
            </button>
          ))}
        </nav>
        <section className="gpt-set-pane" data-tab={tab}>
          <h2>{label}</h2>
          {tab === "general" && (
            <>
              {row("Theme", sel("theme", "Theme", ["System", "Light", "Dark"]))}
              {row("Accent color", sel("accent", "Accent color", ["Default", "Blue", "Green", "Purple", "Orange"]))}
              {row("Language", sel("lang", "Language", ["Auto-detect", "English (UK)", "English (US)", "Français", "Deutsch"]))}
              {row("Spoken language", sel("voice", "Spoken language", ["Auto-detect", "English", "French", "German"]))}
              {row("Show follow up suggestions in chats", sw("followups", "Show follow up suggestions in chats"))}
            </>
          )}
          {tab === "notifications" && (
            <>
              {row(two("Responses", "Get notified when ChatGPT replies to a request that takes a while."), sw("push", "Responses"))}
              {row(two("Tasks", "Get notified when tasks you have set up have updates."), sel("tasks", "Tasks", ["Push and email", "Push", "Email", "Off"]))}
            </>
          )}
          {tab === "personalization" && (
            <>
              {row(two("Custom instructions", "Tell ChatGPT how you would like it to reply."), sw("custom", "Custom instructions"))}
              {row(two("Reference saved memories", "Let ChatGPT save and use memories when it replies."), sw("memories", "Reference saved memories"))}
              {row(two("Reference chat history", "Let ChatGPT look back at earlier chats when it replies."), sw("history", "Reference chat history"))}
              {row("Saved memories", btn("Manage", () => sim.show({ title: "Saved memories", body: <p>ChatGPT has not saved any memories yet. Memories it keeps would be listed here, each one with a delete button.</p> })))}
            </>
          )}
          {tab === "apps" && (
            <>
              <p className="gpt-set-lead">Connect apps so ChatGPT can search and read them in a chat.</p>
              {["Google Drive", "Microsoft SharePoint", "Gmail", "GitHub"].map((a) => <div key={a}>{row(a, btn("Connect", () => sim.say(CONNECT_NOTE)))}</div>)}
            </>
          )}
          {tab === "data" && (
            <>
              {!work && (
                <button type="button" className="gpt-set-row link" onClick={() => setImprove(true)}>
                  <span>Improve the model for everyone</span>
                  <span className="v">{training ? "On" : "Off"}<D n="chevronRight" /></span>
                </button>
              )}
              {row("Shared links", btn("Manage", () => sim.show({ title: "Shared links", body: <p>You have no shared links. Links you make with Share would be listed here, so you can delete them.</p> })))}
              {row("Archived chats", btn("Manage", () => sim.show({ title: "Archived chats", body: <p>You have no archived chats.</p> })))}
              {row("Archive all chats", btn("Archive all", () => sim.show({
                title: "Archive all chats?",
                body: <p>In the real app, every chat moves out of your sidebar into Archived chats. This practice copy keeps your chats where they are.</p>,
                actions: [{ label: "Cancel" }, { label: "Archive all", tone: "primary", run: () => sim.say("Nothing was archived. This is a practice copy.") }],
              })))}
              {row("Delete all chats", btn("Delete all", () => sim.show({
                title: "Delete all chats?",
                body: <p>In the real app, this deletes every chat in your history. Nothing is deleted in this practice copy.</p>,
                actions: [{ label: "Cancel" }, { label: "Delete all", tone: "danger", run: () => sim.say("Nothing was deleted. This is a practice copy.") }],
              }), true))}
              {!work && row("Export data", btn("Export", () => sim.show({
                title: "Request data export",
                body: <p>In the real app, ChatGPT emails a download link with your account details and chats to {email}. Nothing is sent from this practice copy.</p>,
                actions: [{ label: "Cancel" }, { label: "Confirm export", tone: "primary", run: () => sim.say(`Export requested. In the real app, the email goes to ${email}.`) }],
              })))}
            </>
          )}
          {tab === "security" && (
            <>
              {row(two("Multi-factor authentication", "Ask for a code from your phone as well as your password when you sign in."), sw("mfa", "Multi-factor authentication"))}
              {row("Log out of this device", btn("Log out", () => sim.say(SIGN_OUT_NOTE)))}
              {row("Log out of all devices", btn("Log out all", () => sim.say(SIGN_OUT_NOTE), true))}
            </>
          )}
          {tab === "account" && (
            <>
              {row(two("Name", p.learnerName), null)}
              {row(two("Email", email), null)}
              {work
                ? row(two("Workspace", `${p.firmName}. Your workspace admin manages this account.`), null)
                : row("Delete account", btn("Delete", () => sim.show({
                  title: "Delete account?",
                  body: <p>In the real app, this deletes your account and your chats for good. Nothing is deleted in this practice copy.</p>,
                  actions: [{ label: "Cancel" }, { label: "Delete", tone: "danger", run: () => sim.say("Nothing was deleted. This is a practice copy.") }],
                }), true))}
            </>
          )}
        </section>
        {improve && (
          <div className="gpt-dim inner" onMouseDown={(e) => { if (e.target === e.currentTarget) setImprove(false); }}>
            <div className="gpt-mi-dlg" role="dialog" aria-label="Model improvement">
              <div className="gpt-mi-head">
                <h3>Model improvement</h3>
                <button type="button" className="gpt-ib" aria-label="Close" onClick={() => setImprove(false)}><D n="close" /></button>
              </div>
              <div className="gpt-mi-row">
                <div>
                  <b>Improve the model for everyone</b>
                  <p>Allow your content to be used to train our models, which makes ChatGPT better for you and everyone who uses it. We take steps to protect your privacy. <u>Learn more</u></p>
                </div>
                <Switch prefix="gpt" on={training} onChange={setTraining} label="Improve the model for everyone" />
              </div>
              <div className="gpt-mi-foot"><button type="button" className="gpt-mi-done" onClick={() => setImprove(false)}>Done</button></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function GptTemporaryHero() {
  return (
    <>
      <h1 className="gpt-temp-h">Temporary Chat</h1>
      <p className="gpt-temp-p">This chat won&rsquo;t appear in history, use or update ChatGPT&rsquo;s memory, or be used to train our models. For safety purposes, we may keep a copy of this chat for up to 30 days.</p>
    </>
  );
}

/** ChatGPT's inline source pill: the site, "+N" for a group. Dark on hover. */
export function gptCite(m: ToolMessage, onOpen?: (c: ToolCitation, id: string) => void) {
  const find = citeLookup(m);
  return (ns: number[], key: string) => {
    const cs = find(ns);
    return <CiteChip key={key} prefix="gpt" cites={cs} messageId={m.id} onOpen={onOpen} label={<>{cs[0]?.site.replace(/^www\./, "")}{cs.length > 1 && <span className="more">+{cs.length - 1}</span>}</>} />;
  };
}

/** The Sources button at the end of the action row, with the favicon stack. */
export function GptSources({ m, onOpen }: { m: ToolMessage; onOpen?: (c: ToolCitation, id: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const cs = m.citations ?? [];
  if (!cs.length) return null;
  return (
    <div className="gpt-src" ref={ref}>
      <button type="button" className="gpt-src-btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="stack">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {cs.slice(0, 3).map((c) => <img key={c.n} src={faviconFor(c.site)} alt="" />)}
        </span>
        Sources
      </button>
      {open && (
        <div className="gpt-src-list" role="dialog" aria-label="Sources">
          <div className="gpt-src-h">Citations</div>
          {cs.map((c) => (
            <button type="button" key={c.n} className="gpt-cite-row" onClick={() => { onOpen?.(c, m.id); setOpen(false); }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className="site"><img src={faviconFor(c.site)} alt="" />{c.site}</span>
              <b>{c.title}</b>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
