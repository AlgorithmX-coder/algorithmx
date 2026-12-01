/* Module 0 Do-it steps: the data the shell's Do-it frame runs, one list per
 * lesson. Pure data plus the pure checks from m0Checks.ts, so the tests can
 * read it without React.
 *
 * What the steps need from the Windows 11 simulator (app/desk-ready/v2/win11),
 * matched to its data-sim names and perform actions as they stood when this
 * was written; anything the simulator does not do yet is listed in the pilot
 * report:
 *   pulse targets   desktop.icon.<name>, taskbar.explorer, taskbar.notepad,
 *                   window.<app>.minimise|maximise|close, notepad.text,
 *                   notepad.menu.file, explorer.search
 *   perform actions openApp, maximise, minimise, focus, close, type, pressKey,
 *                   undo, saveAs, navigate, openFile, select, openItem, move,
 *                   and three it does not have yet: rightClick, selectText,
 *                   copyText / pasteText (Notepad text, not files)
 *   seeds           a file system built from the simulator's Northfield seed,
 *                   with "notepad:<path>" to open a prepared note */

import type { DoIt, SimStep } from "../shell/types";
import type { SimSeed } from "../shell/sim";
import { northfieldFs } from "../win11/seed";
import { applyFs, folderIdByPath, type FsAction, type SimFs } from "../win11/fs";
import {
  copyPasteStep,
  deleteThenUndoStep,
  exactReason,
  findFileStep,
  firstNameReason,
  moveStep,
  oopsUndoStep,
  openStep,
  orderReason,
  rightClickStep,
  saveAsStep,
  selectStep,
  sentenceStep,
  textStep,
  windowStep,
} from "./m0Checks";
import { fail, pass } from "../shell/sim";

const T = new Date(2026, 10, 30, 9, 0).getTime();

/** Add files or folders to a copy of the Northfield file system. */
function withItems(items: { folder: string; name: string; kind: "file" | "folder"; content?: string }[]): SimFs {
  let fs = northfieldFs();
  for (const it of items) {
    const parent = folderIdByPath(fs, it.folder);
    if (!parent) continue;
    const action: FsAction = it.kind === "folder" ? { type: "createFolder", parent, name: it.name, now: T } : { type: "createFile", parent, name: it.name, content: it.content, now: T };
    fs = applyFs(fs, action).fs;
  }
  return fs;
}

/** The desktop for the mouse lesson: Rotas and Finance folders and an invoice to file. */
const DESKTOP_SEED: SimSeed = {
  fs: withItems([
    { folder: "Desktop", name: "Rotas", kind: "folder" },
    { folder: "Desktop/Rotas", name: "Rota December.txt", kind: "file", content: "Rota for December" },
    { folder: "Desktop", name: "Finance", kind: "folder" },
    { folder: "Desktop", name: "Invoice 4417.pdf", kind: "file" },
  ]),
  open: [],
};

/** A fresh Notepad: the clean box every typing step starts with. With text,
 *  it opens a prepared note in Documents holding that text. */
function freshNotepad(text = "", name = "Practice note.txt"): SimSeed {
  if (!text) return { open: ["notepad"] };
  return { fs: withItems([{ folder: "Documents", name, kind: "file", content: text }]), open: [`notepad:Documents/${name}`] };
}

/* ── 1. The mouse: on the desktop ──────────────────────────────────── */

export const MOUSE_DO: DoIt = {
  format: "On the desktop",
  intro: "Four moves on a practice Windows 11 desktop. Take your time: there is no clock.",
  steps: [
    {
      kind: "sim",
      id: "m0-mouse-select",
      say: "Click once on the Recycle Bin, at the top left of the desktop, to select it.",
      hints: ["The Recycle Bin is the bin picture in the top left corner.", "Point at the bin and press the left mouse button once. A pale blue box appears round it: that means it is selected."],
      didIt: "I clicked once on the Recycle Bin. See the pale blue box round it? That means it is selected.",
      done: "Selected. One click picks something out, ready for whatever you do next.",
      seed: DESKTOP_SEED,
      showMe: "desktop.icon.Recycle Bin",
      perform: [{ action: "select", arg: { path: "Recycle Bin", name: "Recycle Bin" } }],
      commit: "auto",
      check: selectStep("Recycle Bin"),
    },
    {
      kind: "sim",
      id: "m0-mouse-open",
      say: "Double-click the Rotas folder to open it: two quick clicks, without moving the mouse.",
      hints: ["Rotas is the yellow folder on the desktop.", "Click twice, quickly, on the folder. If only a blue box appears, that was one click: try again a little faster."],
      didIt: "I double-clicked Rotas. It opened in File Explorer, the window that shows what is inside a folder.",
      done: "Opened. Two quick clicks open things; one click only selects them.",
      showMe: "desktop.icon.Rotas",
      perform: [{ action: "openItem", arg: { path: "Desktop/Rotas" } }],
      commit: "auto",
      check: openStep("Rotas"),
    },
    {
      kind: "sim",
      id: "m0-mouse-drag",
      say: "Drag Invoice 4417 onto the Finance folder: press and hold on it, move it over Finance, then let go.",
      hints: ["The Rotas window may be in the way. Click the X at its top right to close it first.", "Press the left button on Invoice 4417 and keep holding it. Move the mouse until the invoice is over the Finance folder, then let go."],
      didIt: "I pressed and held on Invoice 4417, moved it over the Finance folder, and let go. It is now inside Finance.",
      done: "Filed. Press, hold, move and let go: that is a drag.",
      seed: DESKTOP_SEED,
      showMe: "desktop.icon.Invoice 4417.pdf",
      perform: [{ action: "move", arg: { path: "Desktop/Invoice 4417.pdf", to: "Desktop/Finance" } }],
      commit: "auto",
      check: moveStep("Invoice 4417.pdf", "Finance"),
    },
    {
      kind: "sim",
      id: "m0-mouse-right",
      say: "Right-click the Finance folder to see its menu. Then press Esc to close the menu.",
      hints: ["Right-click means one press of the right mouse button, not the left.", "Point at the Finance folder and press the right button once. A small menu of things you can do appears beside it."],
      didIt: "I right-clicked the Finance folder. A menu appeared with things you can do to it, like Open, Copy and Rename.",
      done: "That is the right-click menu. When you are stuck, a right-click often shows you the way.",
      showMe: "desktop.icon.Finance",
      perform: [{ action: "rightClick", arg: { target: "desktop.icon.Finance" } }],
      commit: "auto",
      check: rightClickStep("Finance"),
    },
  ],
};

/* ── 2. The keyboard: type it exactly ──────────────────────────────── */

export const EMAIL = "dave.morris@northfield.co.uk";
export const PHONE = "01632 960 418";

export const KEYBOARD_DO: DoIt = {
  format: "Type it exactly",
  intro: "Four short typing tasks in Notepad. Each one starts in a clean box. When you think it is right, press Check my answer.",
  steps: [
    {
      kind: "sim",
      id: "m0-keys-name",
      say: "Type your first name in Notepad, starting with a capital letter.",
      hints: ["Click inside the white page of Notepad first, so the flashing line is there.", "Hold Shift (the key with the up arrow), press the first letter of your name, let go of Shift, then type the rest. For example: Dave."],
      didIt: "I typed the name Dave: Shift held down for the capital D, then the rest in small letters.",
      done: "A capital, then small letters. That is Shift doing its job.",
      seed: freshNotepad(),
      showMe: "notepad.text",
      perform: [{ action: "type", arg: { text: "Dave" } }],
      commit: "button",
      check: textStep(firstNameReason),
    },
    {
      kind: "sim",
      id: "m0-keys-backspace",
      say: "This word has a typo: an extra o. Click at the very end of Helloo, then press Backspace once, so it says Hello.",
      hints: ["Backspace is the long key at the top right of the letters. It deletes the letter to the LEFT of the flashing line.", "Click just after the last o, so the flashing line is at the very end. Press Backspace once only."],
      didIt: "I clicked at the end of Helloo and pressed Backspace once. The last o has gone.",
      done: "Backspace deletes to the left of the flashing line.",
      seed: freshNotepad("Helloo", "Greeting.txt"),
      showMe: "notepad.text",
      perform: [
        { action: "pressKey", arg: { combo: "Ctrl+End" } },
        { action: "pressKey", arg: { combo: "Backspace" } },
      ],
      commit: "button",
      check: textStep((t) => exactReason("Hello", t)),
    },
    {
      kind: "sim",
      id: "m0-keys-email",
      say: `Type this email address exactly: ${EMAIL}`,
      hints: ["All small letters. The dots are the full stop key, next to the / key at the bottom right.", "For the @, hold Shift and press the key with ' and @ on it, next to Enter on most UK keyboards."],
      didIt: `I typed ${EMAIL}: all small letters, with Shift held down only for the @.`,
      done: "Exactly right. An email address with one letter wrong goes to nobody.",
      seed: freshNotepad(),
      showMe: "notepad.text",
      perform: [{ action: "type", arg: { text: EMAIL } }],
      commit: "button",
      check: textStep((t) => exactReason(EMAIL, t)),
      keyNote: "On a UK keyboard, @ is Shift and the key with ' on it. On some keyboards it is Shift and 2.",
    },
    {
      kind: "sim",
      id: "m0-keys-phone",
      say: `Type this phone number, with the spaces: ${PHONE}`,
      hints: ["The numbers are along the top row of the keyboard.", "The space bar is the long key at the bottom. Press it once after 01632 and once after 960."],
      didIt: `I typed ${PHONE}, pressing the space bar once after 01632 and once after 960.`,
      done: "Numbers and spaces in the right places. That is the keyboard sorted.",
      seed: freshNotepad(),
      showMe: "notepad.text",
      perform: [{ action: "type", arg: { text: PHONE } }],
      commit: "button",
      check: textStep((t) => exactReason(PHONE, t)),
    },
  ],
};

/* ── 3. Windows: spot the right button ─────────────────────────────── */

export const WINDOWS_DO: DoIt = {
  format: "Spot the right button",
  intro: "Five steps on the practice desktop. Each one asks for one button: find the right one and press it.",
  steps: [
    {
      kind: "sim",
      id: "m0-win-open",
      say: "Open File Explorer: click the yellow folder on the taskbar, along the bottom of the screen.",
      hints: ["The taskbar is the strip along the bottom of the screen. The icons sit in the middle.", "Look for the yellow folder picture in the middle of the taskbar and click it once."],
      didIt: "I clicked the yellow folder on the taskbar. File Explorer opened.",
      done: "Opened from the taskbar. One click there opens a program.",
      seed: freshNotepad("Notes for Monday", "Notes for Monday.txt"),
      showMe: "taskbar.explorer",
      perform: [{ action: "openApp", arg: { app: "explorer" } }],
      commit: "auto",
      check: windowStep("explorer", "opened"),
    },
    {
      kind: "sim",
      id: "m0-win-max",
      say: "Make File Explorer fill the screen: click the square at its top right.",
      hints: ["Every window has three small buttons at its top right: a line, a square and an X.", "Click the middle one, the square. Not the line, and not the X."],
      didIt: "I clicked the square at the top right of File Explorer. It now fills the screen.",
      done: "Maximised. The square makes a window fill the screen, and the same button shrinks it back.",
      showMe: "window.explorer.maximise",
      perform: [{ action: "maximise", arg: { app: "explorer" } }],
      commit: "auto",
      check: windowStep("explorer", "maximised"),
    },
    {
      kind: "sim",
      id: "m0-win-switch",
      say: "Switch to Notepad: click Notepad on the taskbar.",
      hints: ["Notepad is still open, hidden behind File Explorer.", "On the taskbar, find the Notepad icon (a blue page) and click it once. Its window comes to the front."],
      didIt: "I clicked Notepad on the taskbar. Its window came to the front.",
      done: "Switched. Any open program is one click away on the taskbar.",
      showMe: "taskbar.notepad",
      perform: [{ action: "focus", arg: { app: "notepad" } }],
      commit: "auto",
      check: windowStep("notepad", "focused"),
      keyNote: "On a real keyboard, Alt and Tab together flip between windows too.",
    },
    {
      kind: "sim",
      id: "m0-win-min",
      say: "Hide Notepad for now without closing it: click the line at its top right.",
      hints: ["The line is the first of the three buttons at the top right of the Notepad window.", "Minimise is the line. It tucks the window away on the taskbar; nothing is lost."],
      didIt: "I clicked the line at the top right of Notepad. It is hidden on the taskbar, still open.",
      done: "Minimised. It is still open: click it on the taskbar to bring it back.",
      showMe: "window.notepad.minimise",
      perform: [{ action: "minimise", arg: { app: "notepad" } }],
      commit: "auto",
      check: windowStep("notepad", "minimised", { closed: "Open Notepad again from the taskbar or the Start menu, then press the line, not the X." }),
    },
    {
      kind: "sim",
      id: "m0-win-close",
      say: "Close File Explorer: click the X at its top right.",
      hints: ["File Explorer is the window still showing.", "The X is the last of the three buttons at the top right. It turns red when the pointer is on it."],
      didIt: "I clicked the X at the top right of File Explorer. It has closed.",
      done: "Closed. Line hides, square fills the screen, X closes.",
      showMe: "window.explorer.close",
      perform: [{ action: "close", arg: { app: "explorer" } }],
      commit: "auto",
      check: windowStep("explorer", "closed"),
    },
  ],
};

/* ── 4. Copy, paste and undo: fix the mistake ──────────────────────── */

export const COPY_SEED = "Hi Dave, the pallets for Order 5520 arrive on Friday.\n\nOrder number:";
export const UNDO_SEED = "The pallets arrive on Friday morning.";

export const COPY_DO: DoIt = {
  format: "Fix the mistake",
  intro: "Three steps in Notepad: copy and paste, then undo two mistakes. Use the keyboard or the right-click menu, whichever you like.",
  steps: [
    {
      kind: "sim",
      id: "m0-copy-paste",
      say: "Copy Order 5520 from the first line and paste it at the end of the line that says Order number:",
      hints: ["Select first: press and hold just before the O of Order, drag to the end of 5520, and let go. It turns blue.", "Copy with Ctrl and C (or right-click, Copy). Click at the very end of Order number:, then paste with Ctrl and V (or right-click, Paste)."],
      didIt: "I selected Order 5520, copied it with Ctrl and C, clicked at the end of Order number: and pasted it with Ctrl and V.",
      done: "Copied and pasted. It came out exactly right, with no chance of a typo.",
      seed: freshNotepad(COPY_SEED, "Kent Bakery.txt"),
      showMe: "notepad.text",
      perform: [
        { action: "selectText", arg: { text: "Order 5520" } },
        { action: "pressKey", arg: { combo: "Ctrl+C" } },
        { action: "pressKey", arg: { combo: "Ctrl+End" } },
        { action: "type", arg: { text: " " } },
        { action: "pressKey", arg: { combo: "Ctrl+V" } },
      ],
      commit: "auto",
      check: copyPasteStep(COPY_SEED, "Order 5520", "Order number:"),
    },
    {
      kind: "sim",
      id: "m0-copy-oops",
      say: "Type the word oops in Notepad. Then undo it: hold Ctrl and press Z.",
      hints: ["Type oops in small letters first. Do not delete it with Backspace.", "Hold down Ctrl (bottom left of the keyboard) and press Z once. Or right-click in Notepad and choose Undo."],
      didIt: "I typed oops, then held Ctrl and pressed Z. Undo took the word away.",
      done: "Undone. Ctrl and Z takes back your last change.",
      seed: freshNotepad(),
      showMe: "notepad.text",
      perform: [
        { action: "type", arg: { text: "oops" } },
        { action: "undo" },
      ],
      commit: "auto",
      check: oopsUndoStep("oops"),
      keyNote: "Ctrl and Z works in almost every program. Right-click, then Undo, does the same.",
    },
    {
      kind: "sim",
      id: "m0-copy-fix",
      say: "Delete the word Friday: double-click it to select it, then press Delete. Now fix the mistake: bring it back with Ctrl and Z.",
      hints: ["Double-click on Friday to select just that word. Then press the Delete key.", "Do not type it back in. Hold Ctrl and press Z, and the word comes back exactly as it was."],
      didIt: "I double-clicked Friday, pressed Delete, then held Ctrl and pressed Z. The word came back.",
      done: "Fixed. Whenever something goes wrong, try Ctrl and Z first.",
      seed: freshNotepad(UNDO_SEED, "Pallets.txt"),
      showMe: "notepad.text",
      perform: [
        { action: "selectText", arg: { text: "Friday" } },
        { action: "pressKey", arg: { combo: "Delete" } },
        { action: "undo" },
      ],
      commit: "auto",
      check: deleteThenUndoStep(UNDO_SEED, "Friday"),
    },
  ],
};

/* ── 5. Saving and finding: order the steps, then find the file ───── */

export const SAVE_NAME = "Timesheet 14-11-2026";
export const SAVE_FOLDER = "Documents/Timesheets";
export const SAVE_ORDER = ["Click File, then Save as", "Open the Timesheets folder", "Type the name in the File name box", "Click Save"];

export const SAVE_DO: DoIt = {
  format: "Order the steps, then find the file",
  intro: "First, put the saving steps in order. Then save a real timesheet, and find an invoice your manager asks for.",
  steps: [
    {
      kind: "order",
      id: "m0-save-order",
      say: "Put these four steps for saving a new file in the right order. Drag them, or use the arrows.",
      hints: ["The Save As box has to be open before you can choose anything in it.", "Folder before name: decide where it goes, then what it is called, and only then press Save."],
      didIt: "I put the steps in order: open Save as, choose the folder, type the name, then Save.",
      done: "That is the order every time: where, then what, then Save.",
      items: SAVE_ORDER,
      check: (got) => {
        const r = orderReason(SAVE_ORDER, got);
        return r ? fail(r) : pass();
      },
    },
    {
      kind: "sim",
      id: "m0-save-as",
      say: `Save this timesheet in Documents, in the Timesheets folder, named exactly: ${SAVE_NAME}`,
      hints: ["In Notepad, click File at the top left, then Save as. The Save As box opens.", `Double-click Documents, then Timesheets. Click in the File name box, delete what is there, type ${SAVE_NAME}, then click Save.`],
      didIt: `I clicked File, then Save as, opened Documents and then Timesheets, typed ${SAVE_NAME} in the File name box and clicked Save.`,
      done: "Saved in the right folder with a name anyone can find.",
      seed: freshNotepad("Timesheet: Dave Morris\nWeek ending 14-11-2026\nMon 8  Tue 8  Wed 7.5  Thu 8  Fri 6\nTotal: 37.5 hours", "Untitled timesheet.txt"),
      showMe: "notepad.menu.file",
      perform: [{ action: "saveAs", arg: { folder: SAVE_FOLDER, name: SAVE_NAME } }],
      commit: "auto",
      check: saveAsStep(SAVE_NAME, SAVE_FOLDER),
    },
    {
      kind: "sim",
      id: "m0-save-find",
      say: "Daniel needs Invoice 4420. Open File Explorer from the taskbar, find Invoice 4420 and double-click it to open it.",
      hints: ["Invoices live in Documents, in the Invoices folder. Double-click your way in.", "Or type 4420 in the search box at the top right of File Explorer. Then double-click Invoice 4420 in the list."],
      didIt: "I opened File Explorer, went into Documents, then Invoices, and double-clicked Invoice 4420.",
      done: "Found it. Good folders and clear names make that quick.",
      seed: { open: [] },
      showMe: "taskbar.explorer",
      perform: [
        { action: "openApp", arg: { app: "explorer" } },
        { action: "navigate", arg: { path: "Documents/Invoices" } },
        { action: "openFile", arg: { path: "Documents/Invoices/Invoice 4420.pdf" } },
      ],
      commit: "auto",
      check: findFileStep("Invoice 4420.pdf"),
    },
  ],
};

/* ── 6. Typing practice: copy-type three work sentences ───────────── */

export const SENTENCES = ["Please find the timesheet attached.", "Order 5520 will arrive on Friday morning.", "Could you call me back on 01632 960 418?"];

export const TYPING_DO: DoIt = {
  format: "Copy-typing, timed",
  intro: "Three real work sentences. Type each one exactly into Notepad, then press Check my answer. Your speed shows after each one.",
  steps: SENTENCES.map((s, i): SimStep => ({
    kind: "sim",
    id: `m0-type-${i + 1}`,
    say: `Type this sentence exactly: ${s}`,
    hints: ["Accuracy first. Look at the screen, not your fingers, as much as you can.", "Capital letters need Shift. Check the full stop or question mark at the end."],
    didIt: `I typed: ${s}`,
    done: "Exactly right.",
    seed: freshNotepad(),
    showMe: "notepad.text",
    perform: [{ action: "type", arg: { text: s } }],
    commit: "button",
    check: sentenceStep(s),
  })),
};
