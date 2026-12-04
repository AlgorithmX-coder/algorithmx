"use client";

import { Ic } from "@/app/corporate-v2/surfaces/web";

/* The firm's own case management system, a client's file open on its
 * Overview (AI Cleared M3, situation 5). An ordinary in-house web app: it
 * copies no real product and carries no vendor logo, only the firm's name.
 * Everything shown comes in through props. Styles in cleared-m3.css,
 * prefix cc3-cs-. */

export type CaseClient = {
  name: string;
  /* "Surname, First", as the file is titled */
  file: string;
  ref: string;
  born: string;
  address: string;
  phone: string;
  email: string;
  ni: string;
};

export type CaseNote = { who: string; when: string; text: string };
export type CaseDoc = { name: string; added: string; by: string };

export default function CaseSystem({
  firmName,
  user,
  client,
  fileType,
  opened,
  supervisor,
  idCheck,
  notes,
  docs,
}: {
  firmName: string;
  user: { name: string; initials: string };
  client: CaseClient;
  fileType: string;
  opened: string;
  supervisor: string;
  idCheck: string;
  notes: CaseNote[];
  docs: CaseDoc[];
}) {
  return (
    <div className="cc3-cs">
      <header className="cc3-cs-top">
        <span className="cc3-cs-waffle" aria-hidden><Ic n="navigation_20_regular" /></span>
        <span className="cc3-cs-brand">
          {firmName}
          <i>Case management</i>
        </span>
        <label className="cc3-cs-gsearch">
          <Ic n="search_20_regular" s={16} />
          <input placeholder="Search clients, files and documents" aria-label="Search" />
        </label>
        <span className="cc3-cs-sp" />
        <span className="cc3-cs-tic" aria-hidden><Ic n="add_20_regular" /></span>
        <span className="cc3-cs-tic" aria-hidden><Ic n="alert_20_regular" /></span>
        <span className="cc3-cs-tic" aria-hidden><Ic n="question_circle_20_regular" /></span>
        <span className="cc3-cs-me" title={user.name}>{user.initials}</span>
      </header>
      <div className="cc3-cs-body">
        <nav className="cc3-cs-nav" aria-label="Main">
          {[
            ["home_20_regular", "Dashboard"],
            ["people_20_regular", "Clients"],
            ["folder_open_20_regular", "Files"],
            ["checkmark_20_regular", "Tasks"],
            ["document_20_regular", "Documents"],
            ["clock_20_regular", "Time"],
            ["data_bar_vertical_20_regular", "Reports"],
          ].map(([icon, label]) => (
            <button key={label} type="button" className={label === "Clients" ? "on" : ""}>
              <Ic n={icon} s={18} />
              {label}
            </button>
          ))}
        </nav>
        <main className="cc3-cs-main">
          <div className="cc3-cs-crumbs">
            <span>Clients</span>
            <Ic n="chevron_right_16_regular" s={12} />
            <b>{client.file}</b>
          </div>
          <div className="cc3-cs-head">
            <h1>{client.file}</h1>
            <span className="cc3-cs-pill">Open</span>
            <span className="cc3-cs-ref">{client.ref}</span>
            <span className="cc3-cs-sp" />
            <button type="button" className="cc3-cs-btn"><Ic n="edit_20_regular" s={16} />Edit</button>
            <button type="button" className="cc3-cs-btn"><Ic n="add_20_regular" s={16} />New task</button>
            <button type="button" className="cc3-cs-btn" aria-label="More"><Ic n="more_horizontal_20_regular" s={16} /></button>
          </div>
          <div className="cc3-cs-tabs" role="tablist">
            {["Overview", `Documents (${docs.length})`, "Notes", "Time", "Billing"].map((t, i) => (
              <button key={t} type="button" role="tab" aria-selected={i === 0} className={i === 0 ? "on" : ""}>{t}</button>
            ))}
          </div>
          <div className="cc3-cs-grid">
            <section className="cc3-cs-card">
              <h2><Ic n="person_20_regular" s={16} />Client details</h2>
              <dl className="cc3-cs-dl">
                <dt>Name</dt><dd>{client.name}</dd>
                <dt>Date of birth</dt><dd>{client.born}</dd>
                <dt>Address</dt><dd>{client.address}</dd>
                <dt>Mobile</dt><dd>{client.phone}</dd>
                <dt>Email</dt><dd>{client.email}</dd>
                <dt>NI number</dt><dd>{client.ni}</dd>
              </dl>
            </section>
            <section className="cc3-cs-card">
              <h2><Ic n="folder_open_20_regular" s={16} />File</h2>
              <dl className="cc3-cs-dl">
                <dt>Type</dt><dd>{fileType}</dd>
                <dt>Opened</dt><dd>{opened}</dd>
                <dt>Owner</dt><dd>{user.name}</dd>
                <dt>Supervisor</dt><dd>{supervisor}</dd>
                <dt>ID check</dt><dd><span className="cc3-cs-ok"><Ic n="checkmark_circle_20_filled" s={14} />{idCheck}</span></dd>
              </dl>
            </section>
          </div>
          <section className="cc3-cs-card">
            <h2><Ic n="note_20_regular" s={16} />Notes</h2>
            <ul className="cc3-cs-notes">
              {notes.map((n, i) => (
                <li key={i}>
                  <span className="cc3-cs-who">{n.who}<i>{n.when}</i></span>
                  <p>{n.text}</p>
                </li>
              ))}
            </ul>
          </section>
          <section className="cc3-cs-card cc3-cs-flush">
            <h2><Ic n="document_text_20_regular" s={16} />Documents</h2>
            <table className="cc3-cs-table">
              <thead>
                <tr><th>Name</th><th>Added</th><th>By</th></tr>
              </thead>
              <tbody>
                {docs.map((d) => (
                  <tr key={d.name}>
                    <td><span className="cc3-cs-doc"><Ic n="document_20_regular" s={16} />{d.name}</span></td>
                    <td>{d.added}</td>
                    <td>{d.by}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </main>
      </div>
    </div>
  );
}
