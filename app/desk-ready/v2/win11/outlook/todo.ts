/* Outlook's To Do: My Day, Important, Flagged email and Tasks, as the new
 * Outlook for Windows lays them out. Tasks live with the mailbox
 * (mail.todo), so they are saved with the practice computer like
 * everything else; flagged emails are simply the mailbox's flagged
 * messages. Pure, so it can be tested on its own. */

import { F, type MailState, type Message } from "./mail";

export interface Task {
  id: string;
  title: string;
  done: boolean;
  /** Important (the star). */
  starred: boolean;
  /** Added to My Day. */
  myDay: boolean;
  created: number;
}

export interface TodoState {
  tasks: Task[];
  nextId: number;
}

export type TodoList = "myday" | "important" | "flagged" | "tasks";

export const LIST_NAME: Record<TodoList, string> = { myday: "My Day", important: "Important", flagged: "Flagged email", tasks: "Tasks" };

export const EMPTY_TODO: TodoState = { tasks: [], nextId: 1 };

export type TodoAction = { type: "add"; title: string; list: TodoList; now: number } | { type: "toggle"; id: string } | { type: "star"; id: string } | { type: "remove"; id: string };

export function todoOf(mail: Pick<MailState, "todo">): TodoState {
  return mail.todo ?? EMPTY_TODO;
}

export function applyTodo(t: TodoState, a: TodoAction): TodoState {
  switch (a.type) {
    case "add": {
      const title = a.title.replace(/\s+/g, " ").trim();
      if (!title || a.list === "flagged") return t;
      const task: Task = { id: `task-${t.nextId}`, title, done: false, starred: a.list === "important", myDay: a.list === "myday", created: a.now };
      return { tasks: [...t.tasks, task], nextId: t.nextId + 1 };
    }
    case "toggle":
      return { ...t, tasks: t.tasks.map((x) => (x.id === a.id ? { ...x, done: !x.done } : x)) };
    case "star":
      return { ...t, tasks: t.tasks.map((x) => (x.id === a.id ? { ...x, starred: !x.starred } : x)) };
    case "remove":
      return { ...t, tasks: t.tasks.filter((x) => x.id !== a.id) };
  }
}

/** The tasks in a list, newest first, the finished ones apart. */
export function tasksIn(t: TodoState, list: TodoList): { open: Task[]; done: Task[] } {
  const pick = list === "myday" ? t.tasks.filter((x) => x.myDay) : list === "important" ? t.tasks.filter((x) => x.starred) : list === "tasks" ? t.tasks : [];
  const order = [...pick].sort((a, b) => b.created - a.created);
  return { open: order.filter((x) => !x.done), done: order.filter((x) => x.done) };
}

/** Flagged email: every flagged message that is not deleted or junk, newest first. */
export function flaggedEmail(mail: Pick<MailState, "messages">): Message[] {
  return mail.messages.filter((m) => m.flagged && m.folder !== F.deleted && m.folder !== F.junk).sort((a, b) => b.time - a.time);
}

/** How many unfinished items a list shows in the navigation. */
export function countIn(mail: Pick<MailState, "messages" | "todo">, list: TodoList): number {
  if (list === "flagged") return flaggedEmail(mail).length;
  return tasksIn(todoOf(mail), list).open.length;
}
