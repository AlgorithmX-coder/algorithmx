/* "Do it for me" for the practice Copilot: each action moves the pretend
 * pointer to the real control, presses it, types or pastes where needed,
 * and waits for the scripted reply to finish typing, as the other apps'
 * actions do. Every event these cause carries auto: true. */

import type { PerformKit } from "../outlook/perform";
import type { CopilotWinState } from "./cpController";
import type { CpMsg } from "./cpState";

export const COPILOT_ACTIONS = new Set([
  "openCopilot", //       no argument
  "copilotShield", //     no argument (opens the shield's card, then closes it)
  "copilotNewChat", //    no argument
  "copilotAttach", //     file name (Files pill, then the file)
  "copilotAsk", //        text | { text?, before?, paste?: true, after?, files?: [name], newChat?: true }
  "copilotCopy", //       no argument | { job?, code?: true }  (the newest reply, or the newest for that job)
  "copilotPaste", //      no argument (Ctrl+V in the prompt box)
  "copilotClear", //      no argument (empties the prompt box)
]);

type A = Record<string, unknown>;

/** The formula in a reply, when it carries one on its own line. */
export const codeIn = (text: string): string | undefined => /^`([^`]+)`$/m.exec(text)?.[1];

export async function performCopilot(action: string, arg: unknown, k: PerformKit) {
  const { ctl, point, settle, sleep, st } = k;
  const c = ctl.copilot;
  const a = (arg && typeof arg === "object" ? arg : {}) as A;
  const str = typeof arg === "string" ? arg : "";
  const s = (key: string) => (typeof a[key] === "string" ? (a[key] as string) : "");
  const win = (id: string) => st().apps[id] as CopilotWinState;

  const ensure = async (): Promise<string> => {
    const id = c.mainId();
    const w = id ? st().wm.wins.find((x) => x.id === id) : undefined;
    if (!id || !w) {
      await point("taskbar.copilot", "Opening Copilot");
      const n = c.open();
      await settle();
      return n;
    }
    if (w.minimised || st().wm.focus !== id) {
      await point("taskbar.copilot", "Bringing Copilot to the front");
      ctl.focusWin(id);
      await settle();
    }
    if (win(id).card) c.closeCard(id);
    return id;
  };
  const typeChars = async (w: string, start: string, text: string) => {
    const ms = Math.max(8, Math.min(40, Math.round(2200 / Math.max(1, text.length))));
    let x = start;
    for (const ch of text) {
      x += ch;
      c.setDraft(w, x);
      await sleep(ms);
    }
  };
  const waitReply = async () => {
    const end = Date.now() + 9000;
    while (c.typing() && Date.now() < end) await sleep(150);
    if (c.typing()) c.finish();
    await settle();
  };
  const newest = (job?: string): CpMsg | undefined => {
    const w = c.mainId();
    const chatId = w ? win(w).chatId : null;
    const chats = st().copilot.chats;
    const pool = (chatId ? chats.filter((ch) => ch.id === chatId) : []).concat(chats.filter((ch) => ch.id !== chatId));
    for (const ch of pool) {
      const m = [...ch.msgs].reverse().find((x) => x.role === "assistant" && (!job || x.job === job));
      if (m) return m;
    }
    return undefined;
  };

  switch (action) {
    case "openCopilot": {
      await ensure();
      return;
    }
    case "copilotShield": {
      const w = await ensure();
      await point("copilot.shield", "Opening the shield");
      c.shield(w);
      await sleep(1400);
      c.closeCard(w);
      return;
    }
    case "copilotNewChat": {
      const w = await ensure();
      await point("copilot.newChat", "Starting a new chat");
      c.newChat(w);
      await settle();
      return;
    }
    case "copilotAttach": {
      const w = await ensure();
      const name = str || s("name");
      if (!win(w).picker) {
        await point("copilot.pill.Files", "Opening Files");
        c.togglePicker(w);
        await settle();
      }
      await point(`copilot.file.${name}`, `Adding ${name}`);
      c.attach(w, name);
      await settle();
      return;
    }
    case "copilotAsk": {
      let w = await ensure();
      if (a.newChat && win(w).chatId) {
        await point("copilot.newChat", "Starting a new chat");
        c.newChat(w);
        await settle();
        w = c.mainId() ?? w;
      }
      for (const f of Array.isArray(a.files) ? (a.files as string[]) : []) {
        if (win(w).files.includes(f)) continue;
        if (!win(w).picker) {
          await point("copilot.pill.Files", "Opening Files");
          c.togglePicker(w);
          await settle();
        }
        await point(`copilot.file.${f}`, `Adding ${f}`);
        c.attach(w, f);
        await settle();
      }
      await point("copilot.input", "Typing the prompt");
      if (win(w).draft) c.setDraft(w, "");
      const before = s("before") || (a.paste ? "" : s("text") || str);
      if (before) await typeChars(w, "", before);
      if (a.paste) {
        await sleep(200);
        c.paste(w);
        await settle();
        const after = s("after");
        if (after) await typeChars(w, win(w).draft, after);
      }
      await sleep(250);
      await point("copilot.send", "Sending it");
      c.send(w);
      await settle();
      await waitReply();
      return;
    }
    case "copilotCopy": {
      const w = await ensure();
      const m = newest(s("job") || undefined);
      if (!m) throw new Error("No reply to copy");
      if (win(w).chatId !== undefined) {
        const chat = st().copilot.chats.find((ch) => ch.msgs.some((x) => x.id === m.id));
        if (chat && chat.id !== win(w).chatId) {
          await point(`copilot.chat.${chat.id}`, "Opening the chat");
          c.openChat(w, chat.id);
          await settle();
        }
      }
      const code = a.code ? codeIn(m.text) : undefined;
      await point(code ? "copilot.code.copy" : `copilot.copy.${m.id}`, code ? "Copying the formula" : "Copying the reply");
      c.copy(w, m.id, code);
      await sleep(300);
      return;
    }
    case "copilotPaste": {
      const w = await ensure();
      await point("copilot.input", "Pressing Ctrl+V");
      c.paste(w);
      await settle();
      return;
    }
    case "copilotClear": {
      const w = await ensure();
      await point("copilot.input", "Clearing the box");
      c.setDraft(w, "");
      await settle();
      return;
    }
  }
}
