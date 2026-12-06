/* "Do it for me" for Word: each action moves the pretend pointer to the
 * real control (a word on the page, a ribbon button, a box in a dialog),
 * presses it, types at a person's pace where typing is needed, and waits.
 * Every event these cause carries auto: true. Text on the page is found by
 * what it says, so a step names it the way the learner reads it. */

import { findByPath } from "../fs";
import type { PerformKit } from "../outlook/perform";
import { changeList, findAll, finalText, index, paraOf, paraText, type StyleName } from "./doc";
import { docIssues } from "./spell";
import { posToDom } from "./Page";
import type { WordState } from "./state";

/** The action names, and what each takes. */
export const WORD_ACTIONS = new Set([
  "openWord", //           no argument (the Start screen)
  "newDocument", //        no argument (Blank document)
  "openDocument", //       "Documents/Deliveries/Goods-in procedure.docx" | { path, via?: "explorer" | "word" }   (explorer: double-click; word: File > Open)
  "enableEditingWord", //  no argument (Protected View bar)
  "wordTab", //            "review"   (clicks a ribbon tab)
  "clickText", //          "Who to ask" | { text, at?: "start" | "end", nth? }   (puts the cursor there)
  "selectText", //         "Who to ask" | { text, nth? }   (drags across it)
  "selectParas", //        { from, to }   (drags from the start of one paragraph to the end of another)
  "moveParas", //          { from, to?, before }   (selects whole paragraphs, Ctrl+X, clicks before `before`, Ctrl+V)
  "deleteParas", //        { from, to? }   (selects whole paragraphs, Delete)
  "deleteBlanks", //       { after }   (selects the empty lines straight after that paragraph, Delete)
  "typeText", //           "Dear Mr Ahmed," | { text, enter? }   (types at the cursor; enter: press Enter after)
  "wordKey", //            "Enter" | "Backspace" | "Tab" | "Delete" | { key, times? }
  "replaceText", //        { text, with, nth? }   (selects it, then types over it)
  "applyStyle", //         { text, style } | { texts: string[], style }   (Home > Styles)
  "applyList", //          { from, to, kind: "bullet" | "number" } | { text, kind }   (Home > Paragraph)
  "insertTable", //        { after, rows, cols, cells?: string[][] }   (Insert > Table grid; Tab between cells)
  "fixSpelling", //        { word, to? } | { all: true, keep?: string[] }   (Review > Editor; keep = names to Ignore All)
  "findReplace", //        { find, with, all? }   (Ctrl+H)
  "trackChanges", //       true | false   (Review > Track Changes)
  "acceptChange", //       { text } | { all: true }   (Review > Accept)
  "rejectChange", //       { text }   (Review > Reject)
  "replyComment", //       { text, id? }   (the comment's Reply box)
  "resolveComment", //     { id? }
  "newComment", //         { on, text }   (selects `on`, Review > New Comment)
  "fillField", //          { title, value }   (a content control: text, date, drop-down or tick box)
  "wordSave", //           { name?, folder? }   (Ctrl+S; names a new file in the save box)
  "wordSaveAs", //         { folder, name, type?: "docx" | "dotx" }   (F12, the Windows Save As box)
  "wordPdf", //            { folder?, name? }   (File > Export > Create PDF/XPS)
  "wordClose", //          { choice?: "save" | "dontSave" | "cancel" }
]);

type A = Record<string, unknown>;

export async function performWord(action: string, arg: unknown, k: PerformKit) {
  const { ctl, point, settle, sleep, setGhost, st, root, toDesign } = k;
  const wd = ctl.word;
  const a = (arg && typeof arg === "object" ? arg : {}) as A;
  const str = typeof arg === "string" ? arg : "";
  const s = (key: string) => (typeof a[key] === "string" ? (a[key] as string) : typeof a[key] === "number" ? String(a[key]) : "");
  const n = (key: string, d = 0) => (typeof a[key] === "number" ? (a[key] as number) : d);
  const w = (id: string) => st().apps[id] as WordState;

  /* ----- the pointer ----- */

  const ghostTo = async (cx: number, cy: number, label: string, press = true) => {
    const p = toDesign(cx, cy);
    k.setLast(p);
    setGhost({ ...p, label, press: false });
    await sleep(650);
    if (press) {
      setGhost({ ...p, label, press: true });
      await sleep(200);
    }
  };
  const ghostMove = async (cx: number, cy: number, label: string, press: boolean) => {
    const from = k.last();
    const to = toDesign(cx, cy);
    for (let i = 1; i <= 10; i++) {
      setGhost({ x: from.x + ((to.x - from.x) * i) / 10, y: from.y + ((to.y - from.y) * i) / 10, label, press });
      await sleep(45);
    }
    k.setLast(to);
  };
  const pressLabel = async (label: string, ms = 550) => {
    setGhost((g) => ({ x: g?.x ?? k.last().x, y: g?.y ?? k.last().y, label, press: true }));
    await sleep(ms);
  };

  /* ----- the window ----- */

  const front = () => st().wm.wins.filter((x) => x.app === "word").sort((p, q) => q.z - p.z)[0];
  const ensure = async (): Promise<string> => {
    let win = front();
    if (!win) {
      await point("taskbar.word", "Opening Word");
      wd.open();
      await settle();
      win = front();
    } else if (win.minimised || st().wm.focus !== win.id) {
      await point("taskbar.word", "Bringing Word to the front");
      ctl.focusWin(win.id);
      await settle();
    }
    const id = win!.id;
    if (w(id).dialog?.kind === "message") wd.closeDialog(id, "ok");
    return id;
  };
  /** A document window ready for work (not the Start screen or Backstage). */
  const docWin = async (): Promise<string> => {
    const id = await ensure();
    if (w(id).start) {
      await point("word.bs.blank", "Choosing Blank document");
      wd.blank(id);
      await settle();
    } else if (w(id).backstage) {
      await point("word.bs.back", "Going back to the document");
      wd.closeBackstage(id);
      await settle();
    }
    if (w(id).protectedView) {
      await point("word.enableEditing", "Choosing Enable Editing");
      wd.enableEditing(id);
      await settle();
    }
    return id;
  };
  const tab = async (id: string, t: WordState["tab"], name: string) => {
    if (w(id).tab === t) return;
    await point(`word.tab.${t}`, `Opening the ${name} tab`);
    wd.setTab(id, t);
    await settle();
  };

  /* ----- text on the page ----- */

  const flowOf = (id: string) => root.querySelector<HTMLElement>(`[data-win-id="${id}"] .wd-flow`);
  /** Where a position is drawn on the screen, if it is. */
  const screenAt = (id: string, pos: { p: string; o: number }) => {
    const flow = flowOf(id);
    if (!flow) return null;
    const d = posToDom(flow, pos);
    if (!d) return null;
    const r = document.createRange();
    try {
      r.setStart(d.node, d.offset);
      r.setEnd(d.node, d.offset);
    } catch {
      return null;
    }
    let b = r.getBoundingClientRect();
    if (!b.height) {
      const el = (d.node.nodeType === 3 ? d.node.parentElement : (d.node as HTMLElement)) as HTMLElement | null;
      el?.scrollIntoView({ block: "center" });
      b = el?.getBoundingClientRect() ?? b;
    }
    return { x: b.left, y: b.top + b.height / 2 };
  };
  const hit = (id: string, text: string, nth = 0) => {
    const doc = w(id).doc;
    return findAll(doc, text, { matchCase: true })[nth] ?? findAll(doc, text)[nth] ?? null;
  };
  const scrollTo = async (id: string, pos: { p: string; o: number }) => {
    const flow = flowOf(id);
    const el = flow?.querySelector<HTMLElement>(`[data-p="${pos.p}"]`);
    if (el) {
      el.scrollIntoView({ block: "center" });
      await sleep(120);
    }
  };
  const clickPos = async (id: string, pos: { p: string; o: number }, label: string) => {
    await scrollTo(id, pos);
    const at = screenAt(id, pos);
    if (at) await ghostTo(at.x, at.y, label);
    await focusFlow(id);
    wd.setSel(id, { a: pos, f: pos });
    await sleep(150);
  };
  /** Give the page the keyboard first, and let the browser report its old
   *  selection, so it cannot land on top of the one set next. */
  const focusFlow = async (id: string) => {
    const flow = flowOf(id);
    if (flow && document.activeElement !== flow) {
      flow.focus({ preventScroll: true });
      await sleep(60);
    }
  };
  const dragSel = async (id: string, from: { p: string; o: number }, to: { p: string; o: number }, label: string) => {
    await scrollTo(id, from);
    const p0 = screenAt(id, from);
    if (p0) await ghostTo(p0.x, p0.y, label);
    const p1 = screenAt(id, to);
    if (p1) await ghostMove(p1.x, p1.y, label, true);
    await focusFlow(id);
    wd.setSel(id, { a: from, f: to });
    await sleep(250);
  };
  const selectText = async (id: string, text: string, nth = 0, label = `Selecting "${text}"`) => {
    const h = hit(id, text, nth);
    if (!h) return false;
    await dragSel(id, { p: h.p, o: h.o }, { p: h.p, o: h.o + h.len }, label);
    return true;
  };
  /** The paragraph that says this (or starts with it). */
  const paraBy = (id: string, text: string) => {
    const doc = w(id).doc;
    const ix = index(doc);
    const ps = ix.order.map((p) => paraOf(doc, p)!);
    return ps.find((p) => finalText(p) === text) ?? ps.find((p) => finalText(p).startsWith(text)) ?? null;
  };
  const typeSlow = async (id: string, text: string) => {
    for (const ch of text) {
      if (ch === "\n") wd.enter(id);
      else wd.type(id, ch);
      await sleep(45);
    }
    wd.flush(id);
  };

  /* ----- file dialog ----- */

  const browseTo = async (folder: string) => {
    const parts = folder.split("/");
    await point(`saveas.nav.${parts[0]}`, `Opening ${parts[0]}`);
    const top = findByPath(st().fs, parts[0]);
    if (top) ctl.fdNavigate(top.id);
    await settle();
    for (let i = 1; i < parts.length; i++) {
      await point(`saveas.item.${parts[i]}`, `Opening ${parts[i]}`);
      const node = findByPath(st().fs, parts.slice(0, i + 1).join("/"));
      if (node) ctl.fdNavigate(node.id);
      await settle();
    }
  };
  const typeName = async (name: string) => {
    await point("saveas.filename", "Typing the file name");
    let t = "";
    ctl.fdSetName("");
    for (const ch of name) {
      t += ch;
      ctl.fdSetName(t);
      await sleep(50);
    }
  };
  const commit = async () => {
    await point("saveas.save", "Choosing Save");
    ctl.fdCommit(false);
    await settle();
    if (st().fileDialog?.confirm) {
      await point("replace.yes", "Choosing Yes to replace it");
      ctl.fdConfirm(true);
      await settle();
    }
  };

  switch (action) {
    case "openWord":
      await ensure();
      break;
    case "newDocument": {
      const id = await ensure();
      if (!w(id).start && !w(id).backstage) {
        await point("word.tab.file", "Opening the File tab");
        wd.openBackstage(id, "home");
        await settle();
      }
      await point("word.bs.blank", "Choosing Blank document");
      wd.blank(id);
      break;
    }
    case "openDocument": {
      // Only the File > Open way reaches here (Explorer is the shell's openFile).
      const path = str || s("path");
      // already open: just bring it to the front
      const open = wd.document(path);
      if (open?.windowId) {
        if (st().wm.focus !== open.windowId) ctl.focusWin(open.windowId);
        await settle();
        break;
      }
      const id = await ensure();
      await point("word.tab.file", "Opening the File tab");
      wd.openBackstage(id, "open");
      await settle();
      await point("word.bs.browse", "Choosing Browse");
      wd.openDialog(id);
      await settle();
      const parts = path.split("/");
      const name = parts.pop() ?? "";
      await browseTo(parts.join("/"));
      await typeName(name);
      await point("saveas.save", "Choosing Open");
      ctl.fdCommit(false);
      break;
    }
    case "enableEditingWord": {
      const id = await ensure();
      if (w(id).protectedView) {
        await point("word.enableEditing", "Choosing Enable Editing");
        wd.enableEditing(id);
      }
      break;
    }
    case "wordTab": {
      const id = await docWin();
      const t = (str || s("tab") || "home") as WordState["tab"];
      await tab(id, t, t[0].toUpperCase() + t.slice(1));
      break;
    }
    case "clickText": {
      const id = await docWin();
      const text = str || s("text");
      const h = hit(id, text, n("nth"));
      if (!h) break;
      const at = s("at") === "start" ? h.o : h.o + h.len;
      await clickPos(id, { p: h.p, o: at }, `Clicking ${s("at") === "start" ? "before" : "after"} "${text}"`);
      break;
    }
    case "selectText": {
      const id = await docWin();
      await selectText(id, str || s("text"), n("nth"));
      break;
    }
    case "selectParas": {
      const id = await docWin();
      const p0 = paraBy(id, s("from"));
      const p1 = paraBy(id, s("to"));
      if (!p0 || !p1) break;
      await dragSel(id, { p: p0.id, o: 0 }, { p: p1.id, o: paraText(p1).length }, "Selecting the lines");
      break;
    }
    case "deleteBlanks": {
      /* The run of empty lines straight after the paragraph `after`. */
      const id = await docWin();
      const p = paraBy(id, s("after") || str);
      if (!p) throw new Error(`No paragraph ${s("after") || str}`);
      const doc = w(id).doc;
      const order = index(doc).order;
      let i = order.indexOf(p.id) + 1;
      const first = order[i];
      while (i < order.length && !finalText(paraOf(doc, order[i])!).trim()) i++;
      if (!first || i === order.indexOf(p.id) + 1) break;
      const end = i < order.length ? { p: order[i], o: 0 } : { p: order[i - 1], o: 0 };
      await dragSel(id, { p: first, o: 0 }, end, "Selecting the empty lines");
      await pressLabel("Pressing Delete", 400);
      wd.del(id);
      break;
    }
    case "moveParas":
    case "deleteParas": {
      /* Whole paragraphs, marks and all: from the start of `from` to the
       * start of the paragraph after `to`. Then Ctrl+X, a click at the start
       * of `before`, Ctrl+V; or Delete. */
      const id = await docWin();
      const p0 = paraBy(id, s("from"));
      const p1 = paraBy(id, s("to") || s("from"));
      if (!p0 || !p1) throw new Error(`No paragraph ${p0 ? s("to") : s("from")}`);
      const order = index(w(id).doc).order;
      const after = order[order.indexOf(p1.id) + 1];
      const end = after ? { p: after, o: 0 } : { p: p1.id, o: paraText(p1).length };
      await dragSel(id, { p: p0.id, o: 0 }, end, "Selecting the lines");
      if (action === "deleteParas") {
        await pressLabel("Pressing Delete", 400);
        wd.del(id);
        break;
      }
      await pressLabel("Pressing Ctrl + X", 500);
      wd.copy(id, true);
      await sleep(250);
      const target = paraBy(id, s("before"));
      if (!target) throw new Error(`No paragraph ${s("before")}`);
      await clickPos(id, { p: target.id, o: 0 }, `Clicking before "${s("before")}"`);
      await pressLabel("Pressing Ctrl + V", 500);
      wd.paste(id);
      break;
    }
    case "typeText": {
      const id = await docWin();
      const text = str || s("text");
      setGhost((g) => (g ? { ...g, label: "Typing" } : g));
      flowOf(id)?.focus({ preventScroll: true });
      await typeSlow(id, text);
      if (a.enter) {
        await pressLabel("Pressing Enter", 300);
        wd.enter(id);
      }
      break;
    }
    case "wordKey": {
      const id = await docWin();
      const key = str || s("key");
      const times = n("times", 1);
      for (let i = 0; i < times; i++) {
        await pressLabel(`Pressing ${key}`, 320);
        if (key === "Enter") wd.enter(id);
        else if (key === "Backspace") wd.backspace(id);
        else if (key === "Delete") wd.del(id);
        else if (key === "Tab") wd.tab(id);
      }
      break;
    }
    case "replaceText": {
      const id = await docWin();
      if (!(await selectText(id, s("text"), n("nth")))) break;
      setGhost((g) => (g ? { ...g, label: "Typing over it" } : g));
      await typeSlow(id, s("with"));
      break;
    }
    case "applyStyle": {
      const id = await docWin();
      const texts = Array.isArray(a.texts) ? (a.texts as string[]) : [s("text")];
      const style = s("style") as StyleName;
      await tab(id, "home", "Home");
      for (const t of texts) {
        const p = paraBy(id, t);
        if (!p) continue;
        await clickPos(id, { p: p.id, o: 0 }, `Clicking in "${t}"`);
        const sim = `word.style.${style}`;
        if (!root.querySelector(`[data-sim="${sim}"]`)) {
          await point("word.styles.more", "Opening the Styles gallery");
          await settle();
        }
        await point(sim, `Choosing ${style}`);
        wd.style(id, style);
        await settle();
      }
      break;
    }
    case "applyList": {
      const id = await docWin();
      const kind = s("kind") === "number" ? "number" : "bullet";
      await tab(id, "home", "Home");
      if (s("from")) {
        const p0 = paraBy(id, s("from"));
        const p1 = paraBy(id, s("to") || s("from"));
        if (!p0 || !p1) break;
        await dragSel(id, { p: p0.id, o: 0 }, { p: p1.id, o: paraText(p1).length }, "Selecting the lines");
      } else {
        const p = paraBy(id, s("text"));
        if (!p) break;
        await clickPos(id, { p: p.id, o: 0 }, `Clicking in "${s("text")}"`);
      }
      const chosen = w(id).sel;
      await point(kind === "number" ? "word.rb.numbering" : "word.rb.bullets", kind === "number" ? "Choosing Numbering" : "Choosing Bullets");
      wd.setSel(id, chosen);
      wd.list(id, kind);
      break;
    }
    case "insertTable": {
      const id = await docWin();
      const rows = n("rows", 2);
      const cols = n("cols", 2);
      if (s("after")) {
        const p = paraBy(id, s("after"));
        if (p) {
          await clickPos(id, { p: p.id, o: paraText(p).length }, `Clicking at the end of "${s("after")}"`);
          if (paraText(p).length) {
            await pressLabel("Pressing Enter", 300);
            wd.enter(id);
          }
        }
      }
      await tab(id, "insert", "Insert");
      await point("word.rb.table", "Choosing Table");
      await settle();
      const cell = root.querySelector<HTMLElement>(`[data-sim="word.tableGrid.${rows}x${cols}"]`);
      if (cell) {
        const r = cell.getBoundingClientRect();
        await ghostMove(r.left + r.width / 2, r.top + r.height / 2, `Pointing at ${cols} x ${rows}`, false);
        await sleep(300);
      }
      wd.insertTable(id, rows, cols, "grid");
      await settle();
      const cells = Array.isArray(a.cells) ? (a.cells as string[][]) : [];
      const flat = cells.flat();
      for (let i = 0; i < flat.length; i++) {
        if (flat[i]) await typeSlow(id, flat[i]);
        if (i < flat.length - 1) {
          await pressLabel("Pressing Tab", 220);
          wd.tab(id);
        }
      }
      break;
    }
    case "fixSpelling": {
      const id = await docWin();
      await tab(id, "review", "Review");
      await point("word.rb.editor", "Choosing Editor");
      wd.openEditor(id);
      await settle();
      const keep = new Set(Array.isArray(a.keep) ? (a.keep as string[]) : []);
      for (let guard = 0; guard < 30; guard++) {
        const list = docIssues(w(id).doc);
        const target = a.all ? list[0] : list.find((x) => x.word === s("word"));
        if (!target) break;
        wd.showIssue(id, list.indexOf(target));
        await settle();
        if (keep.has(target.word)) {
          await point("word.editor.ignoreAll", `Ignoring "${target.word}": it is right`);
          wd.ignoreIssue(id, target, true);
        } else {
          const to = !a.all && s("to") ? s("to") : target.suggestions[0] ?? target.word;
          const k2 = Math.max(0, target.suggestions.indexOf(to));
          await point(`word.editor.suggestion.${k2}`, `Choosing "${to || "Delete Repeated Word"}"`);
          wd.fixIssue(id, target, to, "editor");
        }
        await settle();
        if (!a.all) break;
      }
      if (w(id).pane === "editor" && (a.all || !docIssues(w(id).doc).length)) {
        await point("word.editor.close", "Closing the Editor pane");
        wd.setPane(id, null);
      }
      break;
    }
    case "findReplace": {
      const id = await docWin();
      await tab(id, "home", "Home");
      await point("word.rb.replace", "Choosing Replace");
      wd.openReplace(id, "replace");
      await settle();
      const d = () => w(id).dialog;
      await point("word.replace.find", "Typing what to find");
      let t = "";
      for (const ch of s("find")) {
        t += ch;
        const cur = d();
        if (cur?.kind === "replace") wd.setDialog(id, { ...cur, query: t, note: null });
        await sleep(45);
      }
      await point("word.replace.with", "Typing what to put instead");
      t = "";
      for (const ch of s("with")) {
        t += ch;
        const cur = d();
        if (cur?.kind === "replace") wd.setDialog(id, { ...cur, repl: t, note: null });
        await sleep(45);
      }
      if (a.all) {
        await point("word.replace.all", "Choosing Replace All");
        wd.replaceAll(id);
      } else {
        await point("word.replace.findNext", "Choosing Find Next");
        wd.findNext(id);
        await settle();
        await point("word.replace.one", "Choosing Replace");
        wd.replaceOne(id);
      }
      await settle();
      await point("word.replace.cancel", "Closing the box");
      wd.setDialog(id, null);
      break;
    }
    case "trackChanges": {
      const id = await docWin();
      const on = typeof arg === "boolean" ? arg : a.on !== false;
      await tab(id, "review", "Review");
      if (w(id).doc.track !== on) {
        await point("word.rb.trackChanges", on ? "Turning Track Changes on" : "Turning Track Changes off");
        wd.toggleTrack(id);
      }
      break;
    }
    case "acceptChange":
    case "rejectChange": {
      const id = await docWin();
      const accept = action === "acceptChange";
      await tab(id, "review", "Review");
      if (a.all) {
        await point("word.rb.accept.more", "Opening the Accept menu");
        await settle();
        await point("word.acceptMenu.all", "Choosing Accept All Changes");
        wd.resolve(id, true, "all");
        break;
      }
      const want = s("text");
      const c = changeList(w(id).doc).find((x) => x.text === want) ?? changeList(w(id).doc).find((x) => x.text.includes(want));
      if (!c) break;
      await clickPos(id, c.pos, `Clicking in the change "${want.trim()}"`);
      wd.setSel(id, { a: c.pos, f: { p: c.pos.p, o: c.pos.o + Math.max(1, Math.min(want.length, c.text.split("\n")[0].length)) } });
      await point(accept ? "word.rb.accept" : "word.rb.reject", accept ? "Choosing Accept" : "Choosing Reject");
      wd.resolve(id, accept, "this");
      break;
    }
    case "replyComment": {
      const id = await docWin();
      const c = (s("id") && w(id).doc.comments.find((x) => x.id === s("id"))) || w(id).doc.comments.find((x) => !x.resolved);
      if (!c) break;
      await point(`word.comment.reply.${c.id}`, "Choosing Reply");
      wd.startReply(id, c.id);
      await settle();
      await point(`word.comment.replyBox.${c.id}`, "Typing the reply");
      let t = "";
      for (const ch of s("text")) {
        t += ch;
        wd.setDraft(id, t);
        await sleep(40);
      }
      await point(`word.comment.post.${c.id}`, "Posting the reply");
      wd.postDraft(id);
      break;
    }
    case "resolveComment": {
      const id = await docWin();
      const c = (s("id") && w(id).doc.comments.find((x) => x.id === s("id"))) || w(id).doc.comments.find((x) => !x.resolved);
      if (!c) break;
      await point(`word.comment.resolve.${c.id}`, "Choosing Resolve");
      wd.resolveComment(id, c.id, true);
      break;
    }
    case "newComment": {
      const id = await docWin();
      if (!(await selectText(id, s("on")))) break;
      await tab(id, "review", "Review");
      await point("word.rb.newComment", "Choosing New Comment");
      wd.newComment(id);
      await settle();
      await point("word.comment.newBox", "Typing the comment");
      let t = "";
      for (const ch of s("text")) {
        t += ch;
        wd.setDraft(id, t);
        await sleep(40);
      }
      await point("word.comment.post", "Posting the comment");
      wd.postDraft(id);
      break;
    }
    case "fillField": {
      const id = await docWin();
      const doc = w(id).doc;
      const c = Object.values(doc.controls).find((x) => x.title === s("title"));
      if (!c) break;
      const el = root.querySelector<HTMLElement>(`[data-win-id="${id}"] [data-cc="${c.id}"]`);
      el?.scrollIntoView({ block: "center" });
      await sleep(120);
      const r = el?.getBoundingClientRect();
      if (r) await ghostTo(r.left + Math.min(r.width / 2, 40), r.top + r.height / 2, `Clicking the ${c.title} box`);
      const value = s("value");
      if (c.type === "check") {
        wd.setControl(id, c.id, value === "0" || value === "false" ? "0" : "1");
      } else if (c.type === "drop" || c.type === "date") {
        await sleep(250);
        if (c.type === "drop") await point(`word.cc.option.${value}`, `Choosing ${value}`);
        else {
          // The calendar opens on this month: step to the month of the date first.
          const [dd, mm, yy] = value.split("/").map(Number);
          const now = new Date(ctl.now());
          let steps = (yy - now.getFullYear()) * 12 + (mm - 1 - now.getMonth());
          while (steps > 0) {
            await point("word.cal.next", "Next month");
            steps--;
          }
          while (steps < 0) {
            await point("word.cal.prev", "Previous month");
            steps++;
          }
          await point(`word.cal.day.${dd}`, `Choosing ${value}`);
        }
        wd.setControl(id, c.id, value);
      } else {
        wd.setControl(id, c.id, value);
      }
      await sleep(200);
      break;
    }
    case "wordSave": {
      const id = await docWin();
      await pressLabel("Pressing Ctrl + S", 600);
      wd.save(id);
      await settle();
      const d = w(id).dialog;
      if (d?.kind === "save") {
        // A new document: the save box asks for a name and a place.
        if (s("name") || s("folder")) {
          await point("word.saveBox.more", "Choosing More save options");
          wd.setDialog(id, null);
          wd.saveAsDialog(id);
          await settle();
          if (s("folder")) await browseTo(s("folder"));
          if (s("name")) await typeName(s("name"));
          await commit();
        } else {
          await point("word.saveBox.save", "Choosing Save");
          wd.saveDialogOk(id, d.name, d.folder ?? "Documents");
        }
      }
      break;
    }
    case "wordSaveAs": {
      const id = await docWin();
      await pressLabel("Pressing F12 (Save As)", 600);
      wd.saveAsDialog(id);
      await settle();
      if (s("type") === "dotx") {
        await point("saveas.type", "Choosing Word Template");
        ctl.fdSetType("dotx");
      } else if (st().fileDialog?.type !== "docx") {
        await point("saveas.type", "Choosing Word Document");
        ctl.fdSetType("docx");
      }
      await browseTo(s("folder") || "Documents");
      await typeName(s("name"));
      await commit();
      break;
    }
    case "wordPdf": {
      const id = await docWin();
      await point("word.tab.file", "Opening the File tab");
      wd.openBackstage(id, "export");
      await settle();
      await point("word.bs.export", "Choosing Export");
      await point("word.bs.createPdf", "Choosing Create PDF/XPS");
      wd.pdfDialog(id);
      await settle();
      if (s("folder")) await browseTo(s("folder"));
      if (s("name")) await typeName(s("name"));
      await point("saveas.save", "Choosing Publish");
      ctl.fdCommit(false);
      await settle();
      if (st().fileDialog?.confirm) {
        await point("replace.yes", "Choosing Yes to replace it");
        ctl.fdConfirm(true);
      }
      break;
    }
    case "wordClose": {
      const win = front();
      if (!win) break;
      const id = win.id;
      await point("window.word.close", "Closing Word");
      ctl.closeWin(id);
      await settle();
      const d = w(id)?.dialog;
      if (d?.kind === "save") {
        const choice = (s("choice") || "save") as "save" | "dontSave" | "cancel";
        await point(`word.savePrompt.${choice}`, choice === "save" ? "Choosing Save" : choice === "dontSave" ? "Choosing Don't Save" : "Choosing Cancel");
        wd.saveDialogOk(id, d.name, d.folder ?? "Documents", choice);
      }
      break;
    }
  }
}
