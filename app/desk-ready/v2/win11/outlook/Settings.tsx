"use client";

/* Outlook Settings, as the new Outlook for Windows lays it out: the cog at
 * the top right opens a large window with the areas down the left
 * (Accounts, General, Mail, Calendar, People), the pages of the chosen area
 * beside them, and the page itself on the right. The page that works is
 * Accounts > Signatures: Add signature, the pencil to edit one, a name, the
 * editing box, the two boxes at the bottom that choose where it goes (new
 * messages, replies and forwards) and Save, as Microsoft's help describes
 * it. The other pages say what they are for. */

import { useSim } from "../ctx";
import type { OutlookState, SettingsSection } from "../types";
import { SETTINGS_PAGES } from "./olController";
import { ME, sigsOf } from "./mail";
import { OI } from "./olIcons";

const SECTION_ICON: Record<SettingsSection, (s?: number) => React.ReactElement> = {
  accounts: OI.person,
  general: OI.gear,
  mail: OI.envelope,
  calendar: OI.myDay,
  people: OI.addAccount,
};

/** What the pages that are not part of a lesson are for, in one line. */
const ABOUT: Record<string, string> = {
  Categories: "Categories are coloured labels you can put on emails, such as Invoices or Urgent, to find them again quickly.",
  Storage: "Storage shows how much space your mailbox is using, and lets you empty folders such as Deleted Items.",
  "Language and time": "Language and time sets the language Outlook uses, your time zone, and how dates are shown, such as 30/11/2026.",
  Appearance: "Appearance changes Outlook's colours, for example a dark background instead of a light one.",
  Notifications: "Notifications choose when Outlook tells you a new email has arrived.",
  "Privacy and data": "Privacy and data controls what information Outlook keeps and shares.",
  Layout: "Layout changes how your emails are shown, for example whether the reading pane is on the right.",
  "Junk email": "Junk email lists senders you always or never want to see in your Inbox.",
  Rules: "Rules do something to emails as they arrive, for example move every email from a supplier into its own folder.",
  View: "View sets how your calendar looks, such as which day the week starts on.",
  "Events and invitations": "Events and invitations choose what happens when someone invites you to a meeting.",
  Contacts: "Contacts sets how the names in your address book are listed.",
};

export function SettingsPanel({ o, id }: { o: OutlookState; id: string }) {
  const { ctl, s } = useSim();
  const m = ctl.mail;
  const st = o.settings;
  if (!st) return null;
  const sec = SETTINGS_PAGES[st.section];
  const sigs = sigsOf(s.mail);
  const e = st.edit;

  let page: React.ReactNode;
  if (st.page === "Signatures") {
    page = (
      <>
        <h2 className="olk-set-h">Signatures</h2>
        <p className="olk-set-intro">A signature goes at the end of the emails you send: your name, your job and how to reach you. You can save more than one and choose which goes where.</p>
        {e ? (
          <div className="olk-set-form" data-sim="outlook.sig.form">
            <label className="olk-set-label" htmlFor={`${id}-signame`}>
              Signature name
            </label>
            <input
              id={`${id}-signame`}
              className="olk-set-input"
              data-sim="outlook.sig.name"
              spellCheck={false}
              placeholder="Give it a name"
              value={e.name}
              onChange={(ev) => m.sigPatch(id, { name: ev.target.value })}
            />
            <label className="olk-set-label" htmlFor={`${id}-sigtext`}>
              Signature
            </label>
            <textarea id={`${id}-sigtext`} className="olk-set-text" data-sim="outlook.sig.text" spellCheck={false} rows={5} placeholder="Type your signature here" value={e.text} onChange={(ev) => m.sigPatch(id, { text: ev.target.value })} />
            <label className="olk-set-check">
              <input type="checkbox" data-sim="outlook.sig.forNew" checked={e.forNew} onChange={(ev) => m.sigPatch(id, { forNew: ev.target.checked })} />
              <span>Use this signature for new messages</span>
            </label>
            <label className="olk-set-check">
              <input type="checkbox" data-sim="outlook.sig.forReply" checked={e.forReply} onChange={(ev) => m.sigPatch(id, { forReply: ev.target.checked })} />
              <span>Use this signature for replies and forwards</span>
            </label>
            {e.error && (
              <p className="olk-set-error" role="alert">
                {e.error}
              </p>
            )}
            <div className="olk-set-acts">
              <button className="olk-btn" data-primary="true" data-sim="outlook.sig.save" onClick={() => m.sigSave(id)}>
                Save
              </button>
              <button className="olk-btn" data-sim="outlook.sig.cancel" onClick={() => m.sigCancel(id)}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="olk-set-list" data-sim="outlook.sig.list">
              {sigs.list.length === 0 && <p className="olk-set-muted">You have no signatures yet.</p>}
              {sigs.list.map((x) => (
                <div key={x.name} className="olk-set-sig" data-sim={`outlook.sig.row.${x.name}`}>
                  <div className="olk-set-sig-main">
                    <b>{x.name}</b>
                    <span className="olk-set-sig-prev">{x.text.split("\n").slice(0, 3).join(" · ") || "(empty)"}</span>
                    <span className="olk-set-tags">
                      {sigs.onNew === x.name && <span className="olk-set-tag">New messages</span>}
                      {sigs.onReply === x.name && <span className="olk-set-tag">Replies and forwards</span>}
                    </span>
                  </div>
                  <button className="olk-ibtn" title="Edit signature" aria-label={`Edit signature ${x.name}`} data-sim={`outlook.sig.edit.${x.name}`} onClick={() => m.sigEdit(id, x.name)}>
                    {OI.pencil(16)}
                  </button>
                  <button className="olk-ibtn" title="Delete signature" aria-label={`Delete signature ${x.name}`} data-sim={`outlook.sig.delete.${x.name}`} onClick={() => m.sigDelete(id, x.name)}>
                    {OI.trash(16)}
                  </button>
                </div>
              ))}
            </div>
            <button className="olk-set-add" data-sim="outlook.sig.add" onClick={() => m.sigEdit(id, null)}>
              {OI.plus(16)} Add signature
            </button>
            {st.savedAt && (
              <p className="olk-set-saved" role="status">
                {OI.check(14)} Saved. New messages you start from now on use it.
              </p>
            )}
          </>
        )}
      </>
    );
  } else if (st.page === "Email accounts") {
    page = (
      <>
        <h2 className="olk-set-h">Email accounts</h2>
        <p className="olk-set-intro">The email accounts Outlook is using.</p>
        <div className="olk-set-sig">
          <span className="olk-set-acct">{OI.person(20)}</span>
          <div className="olk-set-sig-main">
            <b>{ME.name}</b>
            <span className="olk-set-sig-prev">{ME.address}</span>
            <span className="olk-set-tags">
              <span className="olk-set-tag">Primary account</span>
            </span>
          </div>
        </div>
      </>
    );
  } else if (st.page === "Compose and reply") {
    page = (
      <>
        <h2 className="olk-set-h">Compose and reply</h2>
        <p className="olk-set-intro">How new messages and replies look when you start them, such as the font and size.</p>
        <p className="olk-set-intro">Your email signature has its own page, under Accounts.</p>
        <button className="olk-btn" data-sim="outlook.settings.goSignatures" onClick={() => m.settingsGo(id, "accounts", "Signatures")}>
          Go to Signatures
        </button>
      </>
    );
  } else {
    page = (
      <>
        <h2 className="olk-set-h">{st.page}</h2>
        <p className="olk-set-intro">{ABOUT[st.page] ?? `${st.page} changes how Outlook works.`}</p>
        <p className="olk-set-muted">This page is not part of the lessons, so nothing on it changes here.</p>
      </>
    );
  }

  return (
    <div className="olk-set-modal" onPointerDown={(ev) => ev.stopPropagation()}>
      <div className="olk-set" role="dialog" aria-label="Settings" data-sim="outlook.settings">
        <nav className="olk-set-nav" aria-label="Settings areas">
          <div className="olk-set-title">Settings</div>
          <div className="olk-set-search" aria-hidden="true">
            {OI.search(14)} <span>Search settings</span>
          </div>
          {(Object.keys(SETTINGS_PAGES) as SettingsSection[]).map((k) => (
            <button key={k} className="olk-set-navbtn" data-active={st.section === k} data-sim={`outlook.settings.section.${k}`} onClick={() => m.settingsGo(id, k)}>
              <span className="olk-set-navico">{SECTION_ICON[k](18)}</span>
              {SETTINGS_PAGES[k].label}
            </button>
          ))}
        </nav>
        <nav className="olk-set-pages" aria-label={`${sec.label} pages`}>
          <div className="olk-set-pages-h">{sec.label}</div>
          {sec.pages.map((p) => (
            <button key={p} className="olk-set-pagebtn" data-active={st.page === p} data-sim={`outlook.settings.page.${p}`} onClick={() => m.settingsGo(id, st.section, p)}>
              {p}
            </button>
          ))}
        </nav>
        <section className="olk-set-page" data-page={st.page}>
          <button className="olk-ibtn olk-set-close" title="Close" aria-label="Close Settings" data-sim="outlook.settings.close" onClick={() => m.closeSettings(id)}>
            {OI.close(14)}
          </button>
          {page}
        </section>
      </div>
    </div>
  );
}
