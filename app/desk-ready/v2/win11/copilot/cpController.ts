/* The Copilot app on the practice computer, the doing side: open it, start
 * a chat, type or paste a prompt, attach a practice file, send it, watch
 * the scripted reply type out, copy a reply (or just the formula in it) to
 * the practice clipboard. A prompt with a guarded detail in it is held
 * back with a practice note and never sent. No React here, no network. */

import type { EventInput, SimState } from "../types";
import type { WmAction } from "../wm";
import { childrenOf, findByPath } from "../fs";
import { answer } from "./brain";
import { plainReply, titleFrom, type CopilotState, type CpChat, type CpMsg } from "./cpState";

/** A Copilot window: the chat it shows, the prompt box and what is attached. */
export interface CopilotWinState {
  kind: "copilot";
  chatId: string | null;
  draft: string;
  files: string[];
  /** The Files list under the box is open. */
  picker: boolean;
  /** The card the shield opens. */
  card: "shield" | null;
  /** A prompt the practice copy held back: what it saw. */
  held: string[] | null;
  /** A short practice note (a pill that is not set up here). */
  note: string | null;
  /** The reply whose Copy was just pressed, for the "Copied" tick. */
  copied: string | null;
  /** Thumbs given, by reply. */
  rated: Record<string, "up" | "down">;
}

export interface CopilotBase {
  get: () => SimState;
  set: (fn: (s: SimState) => SimState) => void;
  emit: (e: EventInput) => void;
  now: () => number;
  wm: (a: WmAction) => void;
  focusWin: (id: string) => void;
  closeTransient: () => void;
}

/** How long a reply takes: the dots (ticks below 0), then about this many ticks of typing. */
export const DOTS = 8;
export const TYPE_TICKS = 22;
/** Where the Files list looks for practice files, newest first. */
const FILE_ROOTS = ["Documents", "Desktop", "Downloads"];
const FILE_KINDS = /\.(docx|xlsx|txt|pdf|csv)$/i;

export type CopilotController = ReturnType<typeof createCopilotController>;

export function createCopilotController(b: CopilotBase) {
  const { get, set, emit } = b;
  const win = (id: string) => {
    const a = get().apps[id];
    return a && a.kind === "copilot" ? (a as CopilotWinState) : undefined;
  };
  const patch = (id: string, fn: (w: CopilotWinState) => CopilotWinState) =>
    set((s) => {
      const a = s.apps[id];
      return a && a.kind === "copilot" ? { ...s, apps: { ...s.apps, [id]: fn(a as CopilotWinState) } } : s;
    });
  const cp = () => get().copilot;
  const setCp = (fn: (c: CopilotState) => CopilotState) => set((s) => ({ ...s, copilot: fn(s.copilot) }));
  const mainId = () => get().wm.wins.find((w) => w.app === "copilot")?.id;

  function open(): string {
    b.closeTransient();
    const existing = mainId();
    if (existing) {
      b.focusWin(existing);
      return existing;
    }
    const id = `copilot-${get().wm.opened + 1}`;
    const latest = [...cp().chats].sort((x, y) => y.at - x.at)[0];
    const st: CopilotWinState = { kind: "copilot", chatId: latest?.id ?? null, draft: "", files: [], picker: false, card: null, held: null, note: null, copied: null, rated: {} };
    set((s) => ({ ...s, apps: { ...s.apps, [id]: st }, anim: { ...s.anim, [id]: "open" } }));
    b.wm({ type: "open", id, app: "copilot", title: "Copilot", bounds: { x: 70, y: 14, w: 1120, h: 630 } });
    emit({ type: "opened", app: "copilot", windowId: id });
    return id;
  }

  function newChat(id: string) {
    patch(id, (w) => ({ ...w, chatId: null, draft: "", files: [], picker: false, held: null, note: null }));
    emit({ type: "copilotNewChat" });
  }
  function openChat(id: string, chatId: string) {
    patch(id, (w) => ({ ...w, chatId, picker: false, held: null, note: null }));
  }
  function setDraft(id: string, text: string) {
    patch(id, (w) => ({ ...w, draft: text, held: null, note: null, picker: w.picker || (text === "/" && !w.draft) }));
  }
  /** Ctrl+V in the box: what is on the practice clipboard, at the caret. */
  function paste(id: string, at?: { start: number; end: number }) {
    const clip = get().clip;
    if (!clip || clip.kind !== "text") return false;
    const w = win(id);
    if (!w) return false;
    const s0 = at?.start ?? w.draft.length;
    const e0 = at?.end ?? w.draft.length;
    const draft = w.draft.slice(0, s0) + clip.text + w.draft.slice(e0);
    patch(id, (x) => ({ ...x, draft, held: null }));
    emit({ type: "pasted", target: "copilot", text: clip.text });
    return true;
  }

  /* ----- the shield, the pills, the Files list ----- */

  function shield(id: string) {
    const open = win(id)?.card !== "shield";
    patch(id, (w) => ({ ...w, card: open ? "shield" : null }));
    if (open) emit({ type: "copilotShield" });
  }
  function closeCard(id: string) {
    patch(id, (w) => ({ ...w, card: null }));
  }
  function pill(id: string, name: string) {
    if (name === "Files") return togglePicker(id);
    patch(id, (w) => ({ ...w, picker: false, note: `${name}: in this practice copy, only Files is set up. At work, ${name} lets Copilot use your ${name.toLowerCase()} when you ask it to.` }));
  }
  function togglePicker(id: string) {
    patch(id, (w) => ({ ...w, picker: !w.picker, note: null }));
  }
  /** The practice files the Files list offers, newest first. */
  function fileChoices(): { name: string; path: string }[] {
    const fs = get().fs;
    const out: { name: string; path: string; at: number }[] = [];
    const walk = (folderId: string, path: string, depth: number) => {
      for (const n of childrenOf(fs, folderId)) {
        if (n.kind === "folder" && depth < 2) walk(n.id, `${path}/${n.name}`, depth + 1);
        else if (n.kind === "file" && FILE_KINDS.test(n.name)) out.push({ name: n.name, path: `${path}/${n.name}`, at: n.modified });
      }
    };
    for (const r of FILE_ROOTS) {
      const f = findByPath(fs, r);
      if (f) walk(f.id, r, 0);
    }
    return out.sort((x, y) => y.at - x.at).slice(0, 8).map(({ name, path }) => ({ name, path }));
  }
  function attach(id: string, name: string) {
    patch(id, (w) => ({ ...w, files: w.files.includes(name) ? w.files : [...w.files, name], picker: false, draft: w.draft === "/" ? "" : w.draft }));
    emit({ type: "copilotAttached", name });
  }
  function removeFile(id: string, name: string) {
    patch(id, (w) => ({ ...w, files: w.files.filter((f) => f !== name) }));
  }

  /* ----- sending, and the reply typing out ----- */

  function send(id: string) {
    const w = win(id);
    if (!w) return;
    const text = w.draft.trim();
    if (!text && !w.files.length) return;
    const c = cp();
    const a = answer(c.jobs, text, w.files, c.guard);
    if (a.quality === "held") {
      patch(id, (x) => ({ ...x, held: a.held ?? [], picker: false }));
      emit({ type: "copilotHeld", prompt: text, found: a.held ?? [] });
      return;
    }
    const at = b.now();
    let seq = c.seq;
    const chatId = w.chatId && c.chats.some((ch) => ch.id === w.chatId) ? w.chatId : `cp-chat-${++seq}`;
    const user: CpMsg = { id: `cp-${++seq}`, role: "user", text, at, ...(w.files.length ? { files: [...w.files] } : {}), ...(a.job ? { job: a.job } : {}), quality: a.quality };
    const reply: CpMsg = { id: `cp-${++seq}`, role: "assistant", text: a.text, at: at + 1, shown: -DOTS, ...(a.job ? { job: a.job } : {}) };
    setCp((x) => {
      const had = x.chats.find((ch) => ch.id === chatId);
      const chat: CpChat = had ? { ...had, at, msgs: [...had.msgs, user, reply] } : { id: chatId, title: titleFrom(text || w.files[0] || ""), at, msgs: [user, reply] };
      return { ...x, seq, chats: [chat, ...x.chats.filter((ch) => ch.id !== chatId)] };
    });
    patch(id, (x) => ({ ...x, chatId, draft: "", files: [], picker: false, held: null, note: null }));
    emit({ type: "copilotAsked", chatId, msgId: user.id, replyId: reply.id, prompt: text, files: user.files ?? [], job: a.job, quality: a.quality, missing: a.missing });
  }

  /** Every reply still typing moves on one step. */
  function tick() {
    const c = cp();
    if (!c.chats.some((ch) => ch.msgs.some((m) => m.shown !== undefined))) return;
    const done: CpMsg[] = [];
    setCp((x) => ({
      ...x,
      chats: x.chats.map((ch) =>
        ch.msgs.some((m) => m.shown !== undefined)
          ? {
              ...ch,
              msgs: ch.msgs.map((m) => {
                if (m.shown === undefined) return m;
                const next = m.shown < 0 ? m.shown + 1 : m.shown + Math.max(3, Math.ceil(m.text.length / TYPE_TICKS));
                if (next < m.text.length) return { ...m, shown: next };
                const out = { ...m };
                delete out.shown;
                done.push(out);
                return out;
              }),
            }
          : ch,
      ),
    }));
    for (const m of done) emit({ type: "copilotReplied", msgId: m.id, job: m.job });
  }
  /** Is a reply still typing out? */
  const typing = () => cp().chats.some((ch) => ch.msgs.some((m) => m.shown !== undefined));
  /** Finish every reply at once (Do it for me, and tests). */
  function finish() {
    for (let i = 0; i < 400 && typing(); i++) tick();
  }

  function findMsg(msgId: string): CpMsg | undefined {
    for (const ch of cp().chats) {
      const m = ch.msgs.find((x) => x.id === msgId);
      if (m) return m;
    }
    return undefined;
  }

  /** Copy under a reply: the reply (or one formula from it) on the practice clipboard. */
  function copy(id: string, msgId: string, code?: string) {
    const m = findMsg(msgId);
    if (!m || m.role !== "assistant" || m.shown !== undefined) return;
    const text = code ?? plainReply(m.text);
    set((s) => ({ ...s, clip: { kind: "text", text } }));
    patch(id, (w) => ({ ...w, copied: code ? `${msgId}:code` : msgId }));
    emit({ type: "copied", source: "copilot", text });
    emit({ type: "copilotCopied", msgId, job: m.job, code: !!code, text });
  }
  function rate(id: string, msgId: string, how: "up" | "down") {
    patch(id, (w) => {
      const rated = { ...w.rated };
      if (rated[msgId] === how) delete rated[msgId];
      else rated[msgId] = how;
      return { ...w, rated };
    });
  }
  /** Regenerate: the scripted reply types out again. */
  function regenerate(msgId: string) {
    setCp((x) => ({ ...x, chats: x.chats.map((ch) => ({ ...ch, msgs: ch.msgs.map((m) => (m.id === msgId && m.role === "assistant" ? { ...m, shown: -DOTS } : m)) })) }));
    emit({ type: "copilotRegenerated", msgId });
  }

  return { open, mainId, newChat, openChat, setDraft, paste, shield, closeCard, pill, togglePicker, fileChoices, attach, removeFile, send, tick, typing, finish, copy, rate, regenerate };
}
