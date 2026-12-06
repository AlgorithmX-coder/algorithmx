"use client";

/* Outlook's People and To Do, as the new Outlook for Windows lays them out.
 * People: the contact list with a search box, and a contact's card with
 * Send email. To Do: My Day, Important, Flagged email and Tasks, with Add a
 * task, the tick and the star. Tasks are kept with the mailbox (mail.todo,
 * saved with the practice computer); flagged emails are the mailbox's own. */

import "./panes.css";
import { useMemo, useRef, useState } from "react";
import { useSim } from "../ctx";
import type { OutlookState } from "../types";
import { Avatar } from "./bits";
import { OI } from "./olIcons";
import { cardLine, filterPeople, peopleList, type Card } from "./people";
import { LIST_NAME, applyTodo, countIn, flaggedEmail, tasksIn, todoOf, type TodoAction, type TodoList } from "./todo";

/* ---------- People ---------- */

export function PeoplePane({ id }: { o: OutlookState; id: string }) {
  const { ctl, s } = useSim();
  const m = ctl.mail;
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const all = useMemo(() => peopleList(s.mail.contacts), [s.mail.contacts]);
  const list = filterPeople(all, q);
  const card = all.find((c) => c.address === open) ?? null;

  const sendTo = (c: Card) => {
    m.setModule(id, "mail");
    ctl.wm({ type: "setTitle", id, title: "Mail - Jordan Miles - Outlook" });
    m.compose(id, "new");
    m.addRecipient(id, "to", { name: c.name, address: c.address }, "card");
  };

  /* A to Z, under their first letter */
  const groups: { letter: string; people: Card[] }[] = [];
  for (const c of list) {
    const letter = c.name[0]?.toUpperCase() ?? "#";
    const g = groups[groups.length - 1];
    if (g && g.letter === letter) g.people.push(c);
    else groups.push({ letter, people: [c] });
  }

  return (
    <div className="olp" data-sim="outlook.people">
      <div className="olc-ribbon">
        <span className="olk-newmail">
          <button className="olk-newmail-main" data-sim="outlook.people.new" onClick={() => m.note(id, "New contact", "New contact saves someone's name, email address and phone number, so Outlook suggests them when you write to them.")}>
            {OI.person(18)}
            <span>New contact</span>
          </button>
        </span>
        <span className="olk-rb-sep" />
        <button className="olc-rbtn" data-sim="outlook.people.sendEmail" disabled={!card} onClick={() => card && sendTo(card)}>
          {OI.envelope(16)} Send email
        </button>
      </div>
      <div className="olp-body">
        <nav className="olp-nav" aria-label="People">
          <div className="olp-nav-head">Contacts</div>
          <button className="olp-nav-item" data-active="true" data-sim="outlook.people.all">
            {OI.person(18)}
            <span>All contacts</span>
            <span className="olp-nav-n">{all.length}</span>
          </button>
        </nav>
        <section className="olp-list" aria-label="Contacts">
          <div className="olp-search">
            {OI.search(16)}
            <input data-sim="outlook.people.search" placeholder="Search contacts" aria-label="Search contacts" spellCheck={false} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
            {q && (
              <button className="olk-search-x" aria-label="Clear search" title="Clear search" onClick={() => setQ("")}>
                {OI.close(12)}
              </button>
            )}
          </div>
          <div className="olp-scroll">
            {!list.length && <div className="olp-none">No one matches {`"${q}"`}. Check the spelling, or try part of a name.</div>}
            {groups.map((g) => (
              <div key={g.letter} role="group" aria-label={g.letter}>
                <div className="olp-letter">{g.letter}</div>
                {g.people.map((c) => (
                  <button key={c.address} className="olp-row" data-selected={open === c.address} data-sim={`outlook.people.contact.${c.address}`} onClick={() => setOpen(c.address)}>
                    <Avatar p={c} size={32} />
                    <span className="olp-row-t">
                      <span className="olp-row-name">{c.name}</span>
                      <span className="olp-row-line">{cardLine(c) || c.address}</span>
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </section>
        <section className="olp-card" data-sim="outlook.people.card" aria-label="Contact card">
          {card ? (
            <>
              <div className="olp-card-head">
                <Avatar p={card} size={72} />
                <div>
                  <h2>{card.name}</h2>
                  {cardLine(card) && <p>{cardLine(card)}</p>}
                </div>
              </div>
              <div className="olp-card-acts">
                <button className="olk-btn" data-primary="true" data-sim="outlook.people.card.send" onClick={() => sendTo(card)}>
                  {OI.envelope(16)} Send email
                </button>
              </div>
              <h3 className="olp-card-h">Contact information</h3>
              <dl className="olp-info">
                <dt>Email</dt>
                <dd>
                  <button className="olp-mail" data-sim="outlook.people.card.email" onClick={() => sendTo(card)}>
                    {card.address}
                  </button>
                </dd>
                {card.phone && (
                  <>
                    <dt>Work phone</dt>
                    <dd>{card.phone}</dd>
                  </>
                )}
                {card.company && (
                  <>
                    <dt>Company</dt>
                    <dd>{card.company}</dd>
                  </>
                )}
                {card.title && (
                  <>
                    <dt>Job title</dt>
                    <dd>{card.title}</dd>
                  </>
                )}
              </dl>
            </>
          ) : (
            <div className="olp-empty">
              {OI.person(40)}
              <b>Select a contact to see their details</b>
              <span>{all.length} contacts</span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/* ---------- To Do ---------- */

const LISTS: TodoList[] = ["myday", "important", "flagged", "tasks"];

function ListIcon({ k }: { k: TodoList }) {
  if (k === "myday")
    return (
      <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
        <circle cx="10" cy="10" r="3.4" />
        <path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M4.7 15.3l1.4-1.4M13.9 6.1l1.4-1.4" />
      </svg>
    );
  if (k === "important") return OI.star(18);
  if (k === "flagged") return OI.flag(18);
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round">
      <path d="M3.5 9L10 3.5 16.5 9v7a1 1 0 0 1-1 1h-3.5v-4.5h-4V17H4.5a1 1 0 0 1-1-1z" />
    </svg>
  );
}

function Star({ on }: { on: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
      <path d="M10 2.8l2.2 4.6 5 .6-3.7 3.5 1 5L10 14l-4.5 2.5 1-5L2.8 8l5-.6z" fill={on ? "#0f6cbd" : "none"} stroke={on ? "#0f6cbd" : "currentColor"} strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
}

function Tick({ on }: { on: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="8" fill={on ? "#0f6cbd" : "none"} stroke={on ? "#0f6cbd" : "currentColor"} strokeWidth="1.3" />
      {on && <path d="M6.3 10.2l2.5 2.5 4.9-5" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}

export function TodoPane({ id }: { o: OutlookState; id: string }) {
  const { ctl, s, clock } = useSim();
  const m = ctl.mail;
  const [list, setList] = useState<TodoList>("myday");
  const [text, setText] = useState("");
  const [showDone, setShowDone] = useState(true);
  const input = useRef<HTMLInputElement>(null);
  const todo = todoOf(s.mail);
  const act = (a: TodoAction) => ctl.set((x) => ({ ...x, mail: { ...x.mail, todo: applyTodo(todoOf(x.mail), a) } }));
  const { open, done } = tasksIn(todo, list);
  const flagged = list === "flagged" ? flaggedEmail(s.mail) : [];

  const add = () => {
    if (!text.trim()) return;
    act({ type: "add", title: text, list, now: clock });
    setText("");
  };

  const row = (t: (typeof open)[number]) => (
    <div key={t.id} className="oltd-task" data-done={t.done} data-sim={`outlook.todo.task.${t.title}`}>
      <button className="oltd-tick" aria-label={t.done ? `Mark ${t.title} as not completed` : `Mark ${t.title} as completed`} aria-pressed={t.done} data-sim={`outlook.todo.task.${t.title}.tick`} onClick={() => act({ type: "toggle", id: t.id })}>
        <Tick on={t.done} />
      </button>
      <span className="oltd-task-t">
        <span className="oltd-task-name">{t.title}</span>
        <span className="oltd-task-sub">{[t.myDay && list !== "myday" ? "My Day" : "", "Tasks"].filter(Boolean).join(" · ")}</span>
      </span>
      <button className="oltd-star" aria-label={t.starred ? `Remove importance from ${t.title}` : `Mark ${t.title} as important`} aria-pressed={t.starred} data-sim={`outlook.todo.task.${t.title}.star`} onClick={() => act({ type: "star", id: t.id })}>
        <Star on={t.starred} />
      </button>
    </div>
  );

  return (
    <div className="oltd" data-sim="outlook.todo">
      <nav className="oltd-nav" aria-label="To Do lists">
        {LISTS.map((k) => {
          const n = countIn(s.mail, k);
          return (
            <button key={k} className="oltd-nav-item" data-active={list === k} data-sim={`outlook.todo.list.${k}`} onClick={() => setList(k)}>
              <span className="oltd-nav-ico" data-k={k}>
                <ListIcon k={k} />
              </span>
              <span>{LIST_NAME[k]}</span>
              {n > 0 && <span className="oltd-nav-n">{n}</span>}
            </button>
          );
        })}
      </nav>
      <section className="oltd-main" data-list={list} aria-label={LIST_NAME[list]}>
        <header className="oltd-head">
          <h2>{LIST_NAME[list]}</h2>
          {list === "myday" && <p>{new Date(clock).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</p>}
        </header>
        {list !== "flagged" && (
          <div className="oltd-add" data-focus={text ? "true" : undefined} onClick={() => input.current?.focus()}>
            {OI.plus(18)}
            <input
              ref={input}
              data-sim="outlook.todo.add"
              placeholder="Add a task"
              aria-label="Add a task"
              spellCheck={false}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Enter") {
                  e.preventDefault();
                  add();
                } else if (e.key === "Escape") setText("");
              }}
            />
            {text.trim() && (
              <button className="olk-btn" data-sim="outlook.todo.addButton" onClick={add}>
                Add
              </button>
            )}
          </div>
        )}
        <div className="oltd-scroll">
          {list === "flagged" ? (
            flagged.length ? (
              flagged.map((x) => (
                <div key={x.id} className="oltd-task" data-sim={`outlook.todo.flagged.${x.id}`}>
                  <button className="oltd-tick" aria-label={`Mark ${x.subject} as completed`} data-sim={`outlook.todo.flagged.${x.id}.tick`} onClick={() => m.flag(id, false, [x.id])}>
                    <Tick on={false} />
                  </button>
                  <button className="oltd-task-t oltd-open" data-sim={`outlook.todo.flagged.${x.id}.open`} onClick={() => (m.selectFolder(id, x.folder), m.openMessage(id, x.id))}>
                    <span className="oltd-task-name">{x.subject || "(No subject)"}</span>
                    <span className="oltd-task-sub">
                      {OI.envelope(12)} {x.from.name}
                    </span>
                  </button>
                  <span className="oltd-flag" title="Flagged">
                    {OI.flagFill(16)}
                  </span>
                </div>
              ))
            ) : (
              <div className="oltd-empty">
                {OI.flag(32)}
                <b>No flagged email</b>
                <span>Flag an email in Mail and it appears here, so you remember to come back to it.</span>
              </div>
            )
          ) : (
            <>
              {open.map(row)}
              {!open.length && !done.length && (
                <div className="oltd-empty">
                  <ListIcon k={list} />
                  <b>{list === "myday" ? "Focus on your day" : list === "important" ? "Nothing important yet" : "No tasks yet"}</b>
                  <span>{list === "myday" ? "Get things done with My Day, a list that starts fresh each day." : list === "important" ? "Star a task to put it here." : "Add a task above. Press Enter to save it."}</span>
                </div>
              )}
              {done.length > 0 && (
                <>
                  <button className="oltd-done-head" aria-expanded={showDone} data-sim="outlook.todo.completed" onClick={() => setShowDone((v) => !v)}>
                    {showDone ? OI.chevronDown(12) : OI.chevronRight(12)} Completed <span>{done.length}</span>
                  </button>
                  {showDone && done.map(row)}
                </>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
