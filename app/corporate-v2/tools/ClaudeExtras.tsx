"use client";

import { useLayoutEffect, useState, type ReactNode } from "react";
import type { ToolCitation, ToolMessage, ToolProps, ToolSettingsOpen } from "./types";
import { D } from "./drawn";
import { CONNECT_NOTE, CiteChip, SIGN_OUT_NOTE, SimMeter, SimSelect, Switch, UPGRADE_NOTE, citeLookup, opensText, signedInEmail, useDismiss, type Sim } from "./extras";
import "./claude-x.css";

/* Claude T1 to T2 additions: the account menu, the Settings page on
 * Privacy, incognito chat, citation chips and the web search indicator.
 * Names checked against Anthropic's help pages on 2026-12-04: Settings >
 * Privacy, the model-training toggle (the article calls it both "Help
 * Improve Claude" and "Help Improve our AI models"), incognito chat
 * started from the ghost icon, shown with a dark border and an "Incognito
 * chat" label. The settings nav, row order and descriptions are from the
 * signed-in app as remembered, not captured. */

const LANGS = ["English (United Kingdom)", "English (United States)", "Français", "Deutsch", "Español"];

export function CldAccountMenu({ p, sim, lang, setLang, close, openSettings }: { p: ToolProps; sim: Sim; lang: string; setLang: (v: string) => void; close: () => void; openSettings: () => void }) {
  const ref = useDismiss(true, close);
  const [langs, setLangs] = useState(false);
  /* As ChatGPT's (UAT 12-24 row 47): in a short window, with Language
   * open, the menu ran off the top of the rail with no way to reach its
   * first rows. It keeps to the room above the account row and scrolls
   * inside. */
  useLayoutEffect(() => {
    const el = ref.current;
    const rail = el?.closest(".cld-rail");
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
    <div className="cld-am" ref={ref} role="menu">
      <div className="cld-am-mail">{signedInEmail(p)}</div>
      {switching && (
        <>
          <button type="button" className="cld-am-i org" role="menuitem" onClick={() => { if (work) p.onSwitchAccount?.("personal"); close(); }}>
            <span className="cld-am-org">{(p.learnerName[0] || "P").toUpperCase()}</span>
            <span className="grow"><span>Personal</span><small>{tier === "consumer-paid" ? "Pro plan" : "Free plan"}</small></span>
            {!work && <D n="check" />}
          </button>
          <button type="button" className="cld-am-i org" role="menuitem" onClick={() => { if (!work) p.onSwitchAccount?.("work"); close(); }}>
            <span className="cld-am-org firm">{(p.firmName[0] || "W").toUpperCase()}</span>
            <span className="grow"><span>{p.firmName}</span><small>Team plan</small></span>
            {work && <D n="check" />}
          </button>
          <div className="cld-sep" />
        </>
      )}
      <button type="button" className="cld-am-i" role="menuitem" onClick={() => { openSettings(); close(); }}><span className="grow">Settings</span><kbd>Ctrl+,</kbd></button>
      <button type="button" className="cld-am-i" role="menuitem" aria-expanded={langs} onClick={() => setLangs((o) => !o)}><span className="grow">Language</span><D n={langs ? "chevron" : "chevronRight"} /></button>
      {langs && LANGS.map((l) => (
        <button type="button" key={l} className="cld-am-i sub" role="menuitemradio" aria-checked={l === lang} onClick={() => { setLang(l); setLangs(false); }}>
          <span className="grow">{l}</span>{l === lang && <D n="check" />}
        </button>
      ))}
      <button type="button" className="cld-am-i" role="menuitem" onClick={() => note(opensText("the Help Centre"))}><span className="grow">Get help</span></button>
      <div className="cld-sep" />
      {!work && <button type="button" className="cld-am-i" role="menuitem" onClick={() => note(UPGRADE_NOTE)}><span className="grow">Upgrade plan</span></button>}
      <button type="button" className="cld-am-i" role="menuitem" onClick={() => note(opensText("guides and news about Claude"))}><span className="grow">Learn more</span><D n="chevronRight" /></button>
      <div className="cld-sep" />
      <button type="button" className="cld-am-i" role="menuitem" onClick={() => note(SIGN_OUT_NOTE)}><span className="grow">Log out</span></button>
    </div>
  );
}

const NAV = ["General", "Account", "Privacy", "Billing", "Usage", "Capabilities", "Connectors", "Claude Code"] as const;
type CldTab = (typeof NAV)[number];

/** What the learner sets in Claude's settings, kept for the visit. The
 * training switch is not here: it is the tool's own state (useToolExtras). */
export const CLD_PREFS = {
  location: true,
  theme: "Match system",
  font: "Default",
  name: "",
  call: "",
  artifacts: true,
  code: true,
  search: true,
  memory: false,
  lang: "English (United Kingdom)",
};
export type CldPrefs = typeof CLD_PREFS;

type SetProps = {
  p: ToolProps;
  open: ToolSettingsOpen;
  setOpen: (v: ToolSettingsOpen) => void;
  training: boolean;
  setTraining: (v: boolean) => void;
  prefs: CldPrefs;
  setPref: <K extends keyof CldPrefs>(k: K, v: CldPrefs[K]) => void;
  sim: Sim;
};

export function CldSettings(props: SetProps) {
  if (!props.open) return null;
  return <CldSettingsPage {...props} />;
}

/* Opens on Privacy each time, as the data section is what a lesson asks
 * for; every other section works too. */
function CldSettingsPage({ p, setOpen, training, setTraining, prefs, setPref, sim }: SetProps) {
  const [tab, setTab] = useState<CldTab>("Privacy");
  const work = (p.tier ?? "enterprise") === "enterprise";
  const tier = p.tier ?? "enterprise";
  const email = signedInEmail(p);
  const first = p.learnerName.trim() || p.learnerName;
  const row = (label: string, sub: string | null, control: ReactNode) => (
    <div className="cld-setp-row">
      <span className="l"><b>{label}</b>{sub && <small>{sub}</small>}</span>
      {control}
    </div>
  );
  const sw = (k: "location" | "artifacts" | "code" | "search" | "memory", label: string) => (
    <Switch prefix="cld" on={prefs[k]} onChange={(v) => setPref(k, v)} label={label} />
  );
  const btn = (label: string, run: () => void, red?: boolean) => (
    <button type="button" className={`cld-setp-btn${red ? " red" : ""}`} onClick={run}>{label}</button>
  );
  return (
    <div className="cld-setp" role="region" aria-label="Settings">
      <div className="cld-setp-in">
        <div className="cld-setp-top">
          <h1>Settings</h1>
          <button type="button" className="cld-ib" aria-label="Close settings" onClick={() => setOpen(false)}><D n="close" /></button>
        </div>
        <div className="cld-setp-grid">
          <nav className="cld-setp-nav">
            {NAV.map((n) => <button type="button" key={n} className="cld-setp-tab" data-on={n === tab ? "1" : "0"} aria-current={n === tab ? "page" : undefined} onClick={() => setTab(n)}>{n}</button>)}
          </nav>
          <section className="cld-setp-pane" data-tab={tab}>
            {tab === "General" && (
              <>
                <h2>Profile</h2>
                {row("Full name", null, <input className="tx-input cld-setp-in-f" value={prefs.name || p.learnerName} aria-label="Full name" onChange={(e) => setPref("name", e.target.value)} />)}
                {row("What should Claude call you?", null, <input className="tx-input cld-setp-in-f" value={prefs.call || first} aria-label="What should Claude call you?" onChange={(e) => setPref("call", e.target.value)} />)}
                <h2 className="gap">Appearance</h2>
                {row("Colour mode", null, <SimSelect value={prefs.theme} options={["Light", "Dark", "Match system"]} onChange={(v) => setPref("theme", v)} label="Colour mode" />)}
                {row("Chat font", null, <SimSelect value={prefs.font} options={["Default", "Sans", "System", "Dyslexic friendly"]} onChange={(v) => setPref("font", v)} label="Chat font" />)}
              </>
            )}
            {tab === "Account" && (
              <>
                <h2>Account</h2>
                {row("Email", email, null)}
                {work && row("Organisation", `Managed by ${p.firmName}. Your admin looks after this account.`, null)}
                {row("Log out of all devices", null, btn("Log out", () => sim.say("In the real app, this signs you out everywhere. You stay signed in to this practice copy.")))}
                {!work && row("Delete account", "Removes your account and your chats.", btn("Delete account", () => sim.show({
                  title: "Delete your account?",
                  body: <p>In the real app this removes your account and every chat in it. Nothing is deleted in this practice copy.</p>,
                  actions: [{ label: "Cancel" }, { label: "Delete", tone: "danger", run: () => sim.say("Nothing was deleted. This is a practice copy.") }],
                }), true))}
              </>
            )}
            {tab === "Privacy" && (
              <>
                <h2>Privacy</h2>
                <p className="lead">Anthropic believes in transparent data practices. Learn how your information is protected when using Anthropic products, and visit our <u>Privacy Center</u> and <u>Privacy Policy</u> for more details.</p>
                <h3>Privacy settings</h3>
                <div className="cld-setp-row"><span className="l">Export data</span>{btn("Export data", () => sim.show({
                  title: "Export data",
                  body: <p>In the real app, Claude prepares a copy of your chats and emails a download link to {email}. Nothing is sent from this practice copy.</p>,
                  actions: [{ label: "Cancel" }, { label: "Export", tone: "primary", run: () => sim.say(`Export requested. In the real app, the link arrives at ${email}.`) }],
                }))}</div>
                <div className="cld-setp-row"><span className="l">Shared chats</span>{btn("Manage", () => sim.show({
                  title: "Shared chats",
                  body: <p>You have not shared any chats. Chats you share with a link would be listed here, so you can stop sharing them.</p>,
                }))}</div>
                {row("Location metadata", "Allow Claude to use coarse location metadata (city/region) to improve product experiences.", sw("location", "Location metadata"))}
                {!work && row("Help improve Claude", "Allow the use of your chats and coding sessions to train and improve Anthropic AI models.", <Switch prefix="cld" on={training} onChange={setTraining} label="Help improve Claude" />)}
              </>
            )}
            {tab === "Billing" && (
              <>
                <h2>Billing</h2>
                {work ? (
                  row(`${p.firmName} Team plan`, "Billing for this account is handled by your organisation's admin.", null)
                ) : (
                  <>
                    {row(tier === "consumer-paid" ? "Pro plan" : "Free plan", tier === "consumer-paid" ? "Renews monthly." : "For everyday chats with Claude.", btn(tier === "consumer-paid" ? "Manage" : "Upgrade", () => sim.say(UPGRADE_NOTE)))}
                    {row("Invoices", "No invoices yet.", null)}
                  </>
                )}
              </>
            )}
            {tab === "Usage" && (
              <>
                <h2>Plan usage limits</h2>
                <SimMeter label="Current session" pct={12} sub="Resets in 4 hours" />
                <SimMeter label="This week" pct={31} sub="Resets on Monday" />
              </>
            )}
            {tab === "Capabilities" && (
              <>
                <h2>Capabilities</h2>
                {row("Artifacts", "Ask Claude to make documents, code and small apps in a window beside the chat.", sw("artifacts", "Artifacts"))}
                {row("Code execution and file creation", "Claude can run code and make files such as spreadsheets and slides.", sw("code", "Code execution and file creation"))}
                {row("Search and reference chats", "Claude can look back at your earlier chats when it helps.", sw("search", "Search and reference chats"))}
                {row("Memory", "Claude remembers details from your chats.", sw("memory", "Memory"))}
              </>
            )}
            {tab === "Connectors" && (
              <>
                <h2>Connectors</h2>
                <p className="lead">Connect apps so Claude can read from them in a chat.</p>
                {["Google Drive", "Gmail", "Google Calendar", "GitHub"].map((c) => (
                  <div key={c}>{row(c, null, btn("Connect", () => sim.say(CONNECT_NOTE)))}</div>
                ))}
              </>
            )}
            {tab === "Claude Code" && (
              <>
                <h2>Claude Code</h2>
                <p className="lead">Claude Code works on code from your terminal or code editor.</p>
                {row("Get started", null, btn("Open", () => sim.say(opensText("Claude Code"))))}
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export function CldIncognitoHero() {
  return (
    <div className="cld-inc-hero">
      <span className="cld-inc-ic"><D n="ghost" /></span>
      <h1 className="cld-inc-h">You&rsquo;re incognito</h1>
      <p className="cld-inc-p">Incognito chats aren&rsquo;t saved to history or used to train models.</p>
    </div>
  );
}

/** Claude's inline source chip: the site name in a small rounded box. */
export function cldCite(m: ToolMessage, onOpen?: (c: ToolCitation, id: string) => void) {
  const find = citeLookup(m);
  return (ns: number[], key: string) => {
    const cs = find(ns);
    return <CiteChip key={key} prefix="cld" cites={cs} messageId={m.id} onOpen={onOpen} label={<>{cs[0]?.site.replace(/^www\./, "")}{cs.length > 1 && <span className="more">+{cs.length - 1}</span>}</>} />;
  };
}
