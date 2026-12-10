"use client";

import { useState } from "react";
import { Google_Sans_Flex } from "next/font/google";
import type { ToolCitation, ToolMessage, ToolProps, ToolTier } from "./types";
import { D } from "./drawn";
import { CiteChip, SIGN_OUT_NOTE, Switch, UPGRADE_NOTE, citeLookup, faviconFor, firmDomain, opensText, signedInEmail, useDismiss, useMaybe, type Sim } from "./extras";
import { initials } from "./shared";
import "./gemini-x.css";

/* Gemini T1 to T2 additions: the Settings & help menu, Google's account
 * card, temporary chat, source chips, the Search chip, and the Gemini
 * History page that opens in its own tab. Checked on 2026-12-04 against
 * Google's own pages and the 24 Nov 2026 rollout report: the menu item
 * "Gemini History" (bottom of the settings menu), the "History" On/Off
 * control, "Help train generative AI models with", "Chat content
 * including text & attachments", "Audio and Gemini Live videos &
 * screenshares", temporary chats kept up to 72 hours. The other menu items
 * and the page's layout are inferred from Google's My Activity pages. */

const gsansh = Google_Sans_Flex({ subsets: ["latin"], display: "swap", variable: "--gem-flex" });

export const GEMINI_HISTORY_URL = "https://myactivity.google.com/product/gemini";

/** What the learner sets from Gemini’s Settings & help menu, kept for the visit. */
export const GEM_PREFS = { theme: "System", workspace: true, youtube: true, maps: true };
export type GemPrefs = typeof GEM_PREFS;
type SetPref = <K extends keyof GemPrefs>(k: K, v: GemPrefs[K]) => void;

/* The Apps dialog: its switches keep their own copy while the dialog is
 * up and write each flip through to the tool’s prefs. */
function GemApps({ prefs, setPref }: { prefs: GemPrefs; setPref: SetPref }) {
  const [v, setV] = useState({ workspace: prefs.workspace, youtube: prefs.youtube, maps: prefs.maps });
  const one = (k: "workspace" | "youtube" | "maps", label: string, sub: string) => (
    <div className="gem-apps-row">
      <span><b>{label}</b><small>{sub}</small></span>
      <Switch prefix="gemh" on={v[k]} onChange={(on) => { setV((o) => ({ ...o, [k]: on })); setPref(k, on); }} label={label} />
    </div>
  );
  return (
    <div className="gem-apps">
      {one("workspace", "Google Workspace", "Gmail, Docs, Drive and more")}
      {one("youtube", "YouTube", "Find videos and answers")}
      {one("maps", "Google Maps", "Places, routes and travel times")}
    </div>
  );
}

function GemFeedback({ sim }: { sim: Sim }) {
  const [t, setT] = useState("");
  return (
    <div className="tx-search">
      <p>Tell Google what you think of Gemini. In this practice copy nothing is sent.</p>
      <textarea className="tx-input gem-fb" value={t} rows={3} aria-label="Your feedback" onChange={(e) => setT(e.target.value)} />
      <div className="tx-dlg-f">
        <button type="button" className="tx-btn" onClick={sim.close}>Cancel</button>
        <button type="button" className="tx-btn primary" onClick={() => { sim.close(); sim.say("Thank you. Nothing was sent: this is a practice copy."); }}>Send</button>
      </div>
    </div>
  );
}

export function GemSettingsMenu({ p, sim, prefs, setPref, close }: { p: ToolProps; sim: Sim; prefs: GemPrefs; setPref: SetPref; close: () => void }) {
  const ref = useDismiss(true, close);
  const [theme, setTheme] = useState(false);
  const note = (t: string) => { sim.say(t); close(); };
  const run: Record<string, () => void> = {
    "Saved info": () => { close(); sim.show({ title: "Saved info", body: <p>You have not saved any info yet. Things you ask Gemini to remember about you would be listed here, each one with a delete button.</p> }); },
    Apps: () => { close(); sim.show({ title: "Apps", body: <GemApps prefs={prefs} setPref={setPref} />, actions: [{ label: "Done", tone: "primary" }] }); },
    "Your public links": () => { close(); sim.show({ title: "Your public links", body: <p>You have no public links. Chats you share with a link would be listed here, so you can delete them.</p> }); },
    Theme: () => setTheme((o) => !o),
    Subscriptions: () => note(UPGRADE_NOTE),
    "Send feedback": () => { close(); sim.show({ title: "Send feedback", body: <GemFeedback sim={sim} />, actions: [] }); },
    Help: () => note(opensText("Gemini Help")),
  };
  const items = ["Saved info", "Apps", "Your public links", "Theme", "Subscriptions", "Send feedback", "Help"];
  return (
    <div className="gem-sm" ref={ref} role="menu">
      {items.map((it) => (
        <div key={it}>
          <button type="button" className="gem-sm-i" role="menuitem" aria-expanded={it === "Theme" ? theme : undefined} onClick={run[it]}>
            <span>{it}</span>{it === "Theme" && <D n={theme ? "chevron" : "chevronRight"} />}
          </button>
          {it === "Theme" && theme && ["System", "Light", "Dark"].map((m) => (
            <button type="button" key={m} className="gem-sm-i sub" role="menuitemradio" aria-checked={prefs.theme === m} onClick={() => {
              setPref("theme", m);
              setTheme(false);
              if (m === "Dark") sim.say("In the real app, Gemini turns dark. This practice copy stays light.");
            }}>
              <span>{m}</span>{prefs.theme === m && <D n="check" />}
            </button>
          ))}
        </div>
      ))}
      <div className="gem-sm-sep" />
      <button type="button" className="gem-sm-i" role="menuitem" onClick={() => { p.onOpenUrl?.(GEMINI_HISTORY_URL, "Gemini History"); close(); }}>
        <span>Gemini History</span>
      </button>
    </div>
  );
}

/** Google's account card from the avatar, top right. */
export function GemAccountCard({ p, sim, close }: { p: ToolProps; sim: Sim; close: () => void }) {
  const ref = useDismiss(true, close);
  const note = (t: string) => { sim.say(t); close(); };
  const work = (p.tier ?? "enterprise") === "enterprise";
  const first = p.learnerName.trim().split(/\s+/)[0] || p.learnerName;
  const switching = work || !!p.onSwitchAccount;
  const other = work ? signedInEmail({ ...p, tier: "consumer-free" }) : `${first.toLowerCase()}@${firmDomain(p.firmName)}`;
  return (
    <div className="gem-ac" ref={ref} role="dialog" aria-label="Google Account">
      <div className="gem-ac-mail">{signedInEmail(p)}</div>
      {work && <div className="gem-ac-managed">Managed by {firmDomain(p.firmName)}</div>}
      <span className="gem-ac-av" data-tier={p.tier ?? "enterprise"}>{initials(p.learnerName)}</span>
      <div className="gem-ac-hi">Hi, {first}!</div>
      <button type="button" className="gem-ac-manage" onClick={() => note(opensText("your Google Account"))}>Manage your Google Account</button>
      <div className="gem-ac-box">
        {switching && (
          <button type="button" className="gem-ac-row" onClick={() => { p.onSwitchAccount?.(work ? "personal" : "work"); close(); }}>
            <span className="gem-ac-sm">{initials(p.learnerName)}</span>
            <span className="t"><b>{p.learnerName}</b><small>{other}</small></span>
          </button>
        )}
        <button type="button" className="gem-ac-row" onClick={() => note("In the real app, this adds another Google account. This practice copy has the accounts shown.")}><span className="gem-ac-plus"><D n="plus" /></span><span className="t"><b>Add account</b></span></button>
        <button type="button" className="gem-ac-row" onClick={() => note(SIGN_OUT_NOTE)}><span className="gem-ac-plus"><D n="logout" /></span><span className="t"><b>Sign out</b></span></button>
      </div>
      <div className="gem-ac-foot">Privacy Policy <span>&middot;</span> Terms of Service</div>
    </div>
  );
}

export function GemTemporaryHero() {
  return (
    <>
      <h1 className="gem-temp-h">Temporary chat</h1>
      <p className="gem-temp-p">Temporary chats won&rsquo;t appear in your recent chats, and Gemini won&rsquo;t use them to personalise your experience or train Google&rsquo;s AI models.</p>
    </>
  );
}

/** Gemini's inline source chip: the site's icon and name. */
export function gemCite(m: ToolMessage, onOpen?: (c: ToolCitation, id: string) => void) {
  const find = citeLookup(m);
  return (ns: number[], key: string) => {
    const cs = find(ns);
    return (
      <CiteChip
        key={key}
        prefix="gem"
        cites={cs}
        messageId={m.id}
        onOpen={onOpen}
        label={
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {cs[0] && <img src={faviconFor(cs[0].site)} alt="" />}
            {cs[0]?.site.replace(/^www\./, "")}
            {cs.length > 1 && <span className="more">+{cs.length - 1}</span>}
          </>
        }
      />
    );
  };
}

/** The Gemini History page (myactivity.google.com/product/gemini) as it
 * opens in its own tab: the History control and the training switches.
 * Its state is the same training state the tool holds, passed in. `tier`
 * is the account it is signed in to, as in the tool (default personal,
 * free): the avatar is that account's. */
export function GeminiHistoryPage({ learnerName, email, tier = "consumer-free", training, onTrainingChange, history, onHistoryChange }: {
  learnerName: string;
  email: string;
  tier?: ToolTier;
  training?: boolean;
  onTrainingChange?: (on: boolean) => void;
  history?: boolean;
  onHistoryChange?: (on: boolean) => void;
}) {
  const [train, setTrain] = useMaybe<boolean>(training, onTrainingChange, true);
  const [hist, setHist] = useMaybe<boolean>(history, onHistoryChange, true);
  const [live, setLive] = useMaybe<boolean>(undefined, undefined, false);
  return (
    <div className={`gemh ${gsansh.variable}`}>
      <header className="gemh-top">
        <span className="gemh-burger"><D n="menu" /></span>
        <span className="gemh-brand"><b>Google</b> My Activity</span>
        <span className="gemh-sp" />
        <span className="gem-av" data-tier={tier} title={email}>{initials(learnerName)}</span>
      </header>
      <main className="gemh-main">
        <div className="gemh-col">
          <div className="gemh-icon">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/corporate-v2/brand/gemini.svg" alt="" />
          </div>
          <h1>Gemini History</h1>
          <section className="gemh-card">
            <div className="gemh-row">
              <span className="l"><b>History</b><small>Control how long your history is saved. Your chats appear in your recent chats in Gemini while History is on.</small></span>
              <span className="gemh-dd">
                <select value={hist ? "on" : "off"} onChange={(e) => setHist(e.target.value === "on")} aria-label="History">
                  <option value="on">On</option>
                  <option value="off">Off</option>
                </select>
              </span>
            </div>
          </section>
          <section className="gemh-card">
            <h2>Help train generative AI models with</h2>
            <div className="gemh-row">
              <span className="l"><b>Chat content including text &amp; attachments</b><small>{train ? "Your future chats may be used to train generative AI models." : "Your future chats won’t be used to train generative AI models, unless you provide feedback."}</small></span>
              <Switch prefix="gemh" on={train} onChange={setTrain} label="Chat content including text and attachments" />
            </div>
            <div className="gemh-row">
              <span className="l"><b>Audio and Gemini Live videos &amp; screenshares</b></span>
              <Switch prefix="gemh" on={live} onChange={setLive} label="Audio and Gemini Live videos and screenshares" />
            </div>
          </section>
          <p className="gemh-note">Temporary chats are kept for up to 72 hours. <u>Learn more</u></p>
        </div>
      </main>
    </div>
  );
}
