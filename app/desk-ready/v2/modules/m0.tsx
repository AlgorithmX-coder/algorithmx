"use client";

import type { ModuleDefV2 } from "../shell/types";
import { BRAND } from "../shell/tokens";
import { CaptionSpot, DesktopFigure, EditFigure, ExplorerFigure, KeyboardFigure, KeysSpot, MouseFigure, MouseSpot, SaveAsFigure } from "./m0Figures";
import { COPY_DO, KEYBOARD_DO, MOUSE_DO, SAVE_DO, TYPING_DO, WINDOWS_DO } from "./m0Steps";

/* Module 0, v2: Your computer, your way. For an adult who has mostly used a
 * phone. Six lessons: mouse, keyboard, windows, copy-paste-undo, saving and
 * finding, typing. Wording reuses the good parts of v1 (lessons/m0.tsx) and
 * rewrites the thin parts. House rules: UK English, plain words, no
 * em-dashes, and every fact real and sourced (the two figures on the
 * Welcome were checked against Ipsos's published findings for the Lloyds
 * Banking Group UK Consumer Digital Index 2024, and the Department for
 * Education's Essential Digital Skills framework page on GOV.UK). */

const m0: ModuleDefV2 = {
  id: "m0",
  number: 0,
  part: 0,
  partLabel: "Part 0: Getting comfortable",
  title: "Your computer, your way",

  welcome: {
    tag: "Click, type, save and find. The everyday moves every desk job is built on, learned at your own pace on a practice copy of Windows 11.",
    primer: {
      term: "A computer at work",
      what: "Most office computers run Windows 11. You look at a screen, type on a keyboard and point with a mouse. Everything you do happens in windows on the screen, and everything you make is kept as a file in a folder, so you can find it again.",
      key: "Windows key",
      example: "You press the Windows key. The Start menu opens.",
      returns: "The Start menu lists every program on the computer. In this module you will open programs, type, copy, save and find your work, on a practice copy of Windows 11 where nothing can go wrong.",
    },
    outcomes: [
      "Click, double-click, drag and right-click with confidence",
      "Use the keys that matter, including capitals and the @ sign",
      "Open, switch between, hide and close windows",
      "Copy, paste and undo, then save a file where you can find it again",
    ],
    tools: [
      { name: "Windows 11", color: BRAND.windows, glyph: "windows", blurb: "The system on most office computers: the desktop, the taskbar and the Start menu.", here: true },
      { name: "File Explorer", color: BRAND.explorer, glyph: "folder", blurb: "Where your files and folders live. The yellow folder on the taskbar." },
      { name: "Notepad", color: BRAND.notepad, glyph: "notepad", blurb: "A simple program for typing. Ideal for practice, and it comes with Windows." },
      { name: "The keyboard", color: BRAND.keyboard, glyph: "keyboard", blurb: "A UK keyboard: the dozen keys that matter, and where the @ sign is." },
      { name: "The mouse", color: BRAND.mouse, glyph: "mouse", blurb: "Click, double-click, drag and right-click. A laptop's touchpad works the same way." },
    ],
    why: "Almost every job with a desk now starts at a computer: reading an email, filling in a timesheet, finding last week's invoice. Employers expect the basics on day one, and the basics can be learned. Nobody is born knowing where the @ key is.",
    whyPunch: "Small skills. Every desk job is built on them.",
    clipping: {
      kicker: "From the research",
      fact: "Around 1 in 5 working-age adults in the UK do not yet have the essential digital skills for work.",
      detail: "In 2024, 82% of working-age adults had the essential digital skills for work, the same share as in 2023. That leaves about 18% who are still building them.",
      source: "Lloyds Banking Group, UK Consumer Digital Index 2024, research by Ipsos, published January 2025.",
    },
    now: {
      stat: "52%",
      label: "of working-age adults in the UK cannot yet do all 20 everyday digital tasks for work.",
      body: "The 20 tasks are set out in the government's Essential Digital Skills framework. In 2024, 48% of working-age adults could do every one of them. The tasks start with the basics in this module: using a mouse and keyboard, and saving and finding your work.",
      source: "Lloyds Banking Group, UK Consumer Digital Index 2024 (Ipsos, January 2025); Essential Digital Skills framework, Department for Education, 2018, updated 2019.",
    },
    jobs: ["Office administrator", "Receptionist", "Customer service adviser", "Warehouse office clerk", "Data entry clerk", "Admin assistant", "Stock administrator"],
  },

  brief: {
    company: "Northfield Supplies",
    address: "Unit 2, Abbey Trade Park, Leicester LE4 5AA",
    you: "You are the new office administrator.",
    manager: { name: "Daniel Okafor", role: "Office Manager" },
    today: "Northfield Supplies delivers stock to shops and bakeries across the Midlands. Your first job today is to get comfortable at your desk computer: the mouse, the keyboard, the windows, and where your work gets saved.",
    note: "Welcome to Northfield. Take this morning to find your way round the computer. By lunch I'd like this week's timesheet saved in the right folder. No rush, and nothing you do can break anything.",
    where: "Your desk PC",
    using: "Windows 11",
  },

  glossary: [
    { term: "pointer", definition: "The small arrow on the screen. It moves when you move the mouse.", example: "Slide the mouse to the right and the pointer moves to the right across the screen." },
    { term: "double-click", definition: "Two quick presses of the left mouse button, without moving the mouse. It opens things.", example: "Double-click a folder and it opens to show what is inside." },
    { term: "right-click", definition: "One press of the right mouse button. It opens a short menu of things you can do.", example: "Right-click a file and a menu offers Open, Copy, Rename and Delete." },
    { term: "drag", definition: "Press and hold the left button on something, move the mouse, then let go.", example: "Drag a file onto a folder to move it into that folder." },
    { term: "select", definition: "Pick something out, ready for what you do next. It usually turns blue.", example: "Click a file once to select it, or drag across words to select them." },
    { term: "touchpad", definition: "The flat pad below a laptop's keys. It does the mouse's job.", example: "Slide one finger on the touchpad to move the pointer, and tap to click." },
    { term: "flashing line", definition: "The thin line that blinks where your typing will go. It is also called the cursor.", example: "Click at the end of a word and the flashing line jumps there, ready for you to type." },
    { term: "shortcut", definition: "Two or more keys pressed together to do something quickly, instead of using the mouse.", example: "Ctrl and S is the shortcut for save." },
    { term: "window", definition: "The box a program opens in, with its own title bar and buttons.", example: "Open Notepad and it appears in a window you can move, hide or close." },
    { term: "desktop", definition: "The whole screen behind your windows, with a picture and a few icons.", example: "Hide every window and you see the desktop, with the Recycle Bin at the top left." },
    { term: "taskbar", definition: "The strip along the bottom of the screen with the Start button and your programs.", example: "Click the yellow folder on the taskbar to open File Explorer." },
    { term: "Start menu", definition: "The menu that lists every program on the computer. The Windows key or the four squares open it.", example: "Press the Windows key, type Notepad, and press Enter to open it." },
    { term: "program", definition: "A piece of software that does a job, like Notepad, Outlook or Excel. Also called an app.", example: "Notepad is a program for typing plain text." },
    { term: "menu", definition: "A short list of choices that drops down or pops up when you click something.", example: "Click File at the top of Notepad and a menu opens with Save and Save as." },
    { term: "copy", definition: "Keep a copy of what is selected, ready to put somewhere else. The original stays put.", example: "Copy an order number from an email, then paste it into a form." },
    { term: "paste", definition: "Put what you copied where the flashing line is.", example: "Click in the box and press Ctrl and V to paste the order number." },
    { term: "undo", definition: "Take back your last change, as if it never happened.", example: "Deleted a paragraph by mistake? Ctrl and Z brings it back." },
    { term: "Notepad", definition: "A simple program for typing plain text. It comes with Windows.", example: "You can jot a note in Notepad and save it as a file." },
    { term: "File Explorer", definition: "The program that shows your files and folders. It opens from the yellow folder on the taskbar.", example: "Open File Explorer, double-click Documents, and you see your folders." },
    { term: "folder", definition: "A place that holds files, like a drawer in a filing cabinet. Folders can hold other folders.", example: "The Timesheets folder holds one timesheet for every week." },
    { term: "file", definition: "One saved piece of work: a letter, a timesheet, an invoice.", example: "Timesheet 14-11-2026 is a file, kept in the Timesheets folder." },
    { term: "Save As", definition: "The box that asks where to keep a new file and what to call it.", example: "The first time you save, Save As opens so you can choose the folder and the name." },
    { term: "home keys", definition: "Where your fingers rest when you type: A S D F for the left hand, J K L ; for the right.", example: "Feel for the small bumps on F and J, and your fingers are home." },
  ],

  lessons: [
    {
      id: "m0l1",
      title: "The mouse: click, double-click, drag",
      short: "The mouse",
      minutes: 7,
      learn: [
        {
          h: "Here is the mouse, and what each part does",
          body: ["A mouse has two buttons and a wheel. As you slide it on the desk, the pointer on the screen moves with it.", "Every part is numbered, with an arrow to it. The sections below show how to use each one."],
          figure: <MouseFigure />,
        },
        {
          h: "Holding the mouse",
          body: ["Rest your hand on the mouse with your first finger on the left button. Slide it on the desk and the pointer moves the same way.", "Run out of room? Lift the mouse, put it back in the middle, and carry on. The pointer stays where it was while the mouse is in the air."],
          tip: "On a laptop, the touchpad below the keys does the same job. Slide one finger to move, tap to click.",
        },
        {
          h: "Click: one press to choose",
          body: ["A click is one quick press of the left button. It is how you press buttons and choose things, like a tap on your phone.", "Click a file or folder once and it turns blue. That is called selecting it: it is picked out, ready for whatever you do next."],
          figure: <MouseFigure focus={["left", "pointer"]} />,
          good: [{ text: "Point at the thing first, then one press of the left button." }],
        },
        {
          h: "Double-click: two presses to open",
          body: ["A double-click is two quick clicks, without moving the mouse in between. It opens files and folders.", "One click only selects them, which is why sometimes \"nothing happens\". Nothing is wrong: it just wants the second click."],
          figure: <MouseFigure focus={["left"]} />,
          tip: "If double-clicking is hard at first, click once to select, then press Enter. It does the same thing.",
        },
        {
          h: "Drag, and the right button",
          body: [
            "To drag, press and hold the left button on something, move the mouse, then let go. You use it to move a file into a folder.",
            "The right button opens a short menu of things you can do with whatever is under the pointer, like Copy and Rename. If you are stuck, a right-click often shows you the way.",
          ],
          figure: <MouseFigure focus={["left", "right"]} />,
        },
      ],
      doIt: MOUSE_DO,
      check: [
        {
          kind: "spot",
          q: "Which button opens a menu of things you can do?",
          picture: (p) => <MouseSpot {...p} />,
          spots: [
            { id: "left", label: "the left button", why: "The left button clicks, double-clicks and drags. Try another." },
            { id: "wheel", label: "the wheel", why: "The wheel scrolls a page up and down. Try another." },
            { id: "right", label: "the right button", correct: true, why: "A right-click opens a short menu, with things like Copy and Rename." },
          ],
        },
        {
          kind: "choice",
          q: "You click a folder once and nothing opens. Why?",
          options: [
            { text: "The folder is broken", why: "Nothing is wrong with it. It just needs opening." },
            { text: "One click only selects it", correct: true, why: "Selecting is one click. Opening is a double-click, or a click and then Enter." },
            { text: "The mouse needs charging", why: "If the pointer moves, the mouse is working fine." },
          ],
        },
        {
          kind: "choice",
          q: "The mouse reaches the edge of the desk. What do you do?",
          options: [
            { text: "Lift it and put it back in the middle", correct: true, why: "The pointer stays put while the mouse is in the air, so you can carry on." },
            { text: "Push everything on the desk out of the way", why: "You would run out of desk again soon after." },
            { text: "Shake the mouse to reset the pointer", why: "Shaking it only moves the pointer about." },
          ],
        },
      ],
    },
    {
      id: "m0l2",
      title: "The keyboard and the keys that matter",
      short: "The keyboard",
      minutes: 8,
      learn: [
        {
          h: "Here is the keyboard, and the keys that matter",
          body: ["A keyboard has a lot of keys, but at work you use about a dozen of them all the time. They are numbered here, with an arrow to each one.", "You do not need to remember them all now. The sections below go through them a few at a time."],
          figure: <KeyboardFigure />,
        },
        {
          h: "Capital letters: Shift",
          body: ["Hold Shift (the key with an up arrow) while you press a letter to get a capital. Let go and the next letters are small again.", "Shift also gives you the top symbol on a key that has two, like ! or ?."],
          figure: <KeyboardFigure focus={["shift", "caps"]} />,
          tip: "Caps Lock makes every letter a capital until you press it again. If everything you type comes out in capitals, check it is off.",
        },
        {
          h: "Enter, Backspace and Delete",
          body: ["Enter starts a new line, or says \"go\" to a box or a button.", "Backspace deletes the letter to the LEFT of the flashing line. Delete removes the one to the RIGHT."],
          figure: <KeyboardFigure focus={["enter", "backspace", "delete"]} />,
        },
        {
          h: "The @ sign and the space bar",
          body: ["Every email address has an @. On most UK keyboards, hold Shift and press the key with ' and @ on it, next to Enter.", "The long key at the bottom is the space bar. One press, one space."],
          figure: <KeyboardFigure focus={["at", "shift", "space"]} />,
          good: [{ text: "dave.morris@northfield.co.uk", note: "All small letters, dots between the words, one @." }],
          bad: [{ text: "Dave.Morris\"northfield.co.uk", note: "A capital D and M, and the \" sign instead of the @. This would go to nobody." }],
        },
        {
          h: "Tab, the arrows, Ctrl and the Windows key",
          body: [
            "Tab jumps to the next box on a form, so you do not need the mouse. The arrow keys move the flashing line left, right, up and down.",
            "Ctrl does nothing on its own: hold it with another key for a shortcut. The Windows key, with the four squares on it, opens the Start menu.",
          ],
          figure: <KeyboardFigure focus={["tab", "arrows", "ctrl", "win"]} />,
        },
      ],
      doIt: KEYBOARD_DO,
      check: [
        {
          kind: "choice",
          q: "How do you type one capital letter?",
          options: [
            { text: "Press Caps Lock, then the letter", why: "Caps Lock leaves every letter after it in capitals, until you turn it off." },
            { text: "Hold Shift and press the letter", correct: true, why: "Shift gives one capital, then you are back to small letters." },
            { text: "Press the letter twice", why: "That just types the letter twice." },
          ],
        },
        {
          kind: "spot",
          q: "You typed Thanx and the flashing line is just after the x. Which key removes the x?",
          picture: (p) => <KeysSpot {...p} />,
          spots: [
            { id: "tab", label: "Tab", why: "Tab jumps to the next box. Try another." },
            { id: "shift", label: "Shift", why: "Shift makes capitals. Try another." },
            { id: "enter", label: "Enter", why: "Enter starts a new line. Try another." },
            { id: "backspace", label: "Backspace", correct: true, why: "Backspace deletes the letter to the left of the flashing line." },
            { id: "delete", label: "Delete", why: "Delete removes the letter to the RIGHT of the flashing line, and there is nothing there. Try another." },
          ],
        },
        {
          kind: "choice",
          q: "Where is @ on most UK keyboards?",
          options: [
            { text: "Shift and the ' key, next to Enter", correct: true, why: "That is the UK layout." },
            { text: "Shift and the number 2, at the top", why: "That is where it is on American keyboards, which trips people up." },
            { text: "On its own key, by the space bar", why: "There is no @ key of its own on a UK keyboard." },
          ],
        },
      ],
    },
    {
      id: "m0l3",
      title: "Windows: open, switch, hide and close",
      short: "Windows",
      minutes: 7,
      learn: [
        {
          h: "Here is the desktop, with a window open",
          body: ["This is what the screen looks like with a program open. The window sits on the desktop, and the taskbar runs along the bottom.", "Every part is numbered, with an arrow to it. The three small buttons at the top right of every window (4, 5 and 6) are the ones people mix up most."],
          figure: <DesktopFigure />,
        },
        {
          h: "The taskbar and the Start button",
          body: ["The strip along the bottom of the screen is the taskbar. It shows your programs. Click one to open it, or to bring it to the front.", "The four squares are the Start button. It opens the Start menu, where every program lives. The Windows key on the keyboard does the same."],
          figure: <DesktopFigure focus={["taskbar", "start", "apps"]} />,
        },
        {
          h: "The three buttons at the top right",
          body: ["Every window has the same three small buttons in its top right corner."],
          figure: <DesktopFigure focus={["minimise", "maximise", "close"]} />,
          good: [
            { text: "The line: minimise", note: "Hides the window. It is still open: click it on the taskbar to bring it back." },
            { text: "The square: maximise", note: "Makes the window fill the screen. Press it again to shrink it back." },
            { text: "The X: close", note: "Closes the window. If you had not saved, it asks first." },
          ],
        },
        {
          h: "Switching between windows",
          body: ["Click a program on the taskbar to jump to it. Or click any part of a window you can see to bring it to the front.", "A small line under a program on the taskbar means it is open. A longer line means it is the one in front."],
          figure: <DesktopFigure focus={["apps", "window"]} />,
          tip: "On the keyboard, hold Alt and press Tab to flip between open windows.",
        },
        {
          h: "Minimise is not close",
          body: ["A minimised window is only hidden. A closed one is gone until you open it again. If something disappears, look on the taskbar before you worry."],
          figure: <DesktopFigure focus={["minimise", "close"]} />,
        },
      ],
      doIt: WINDOWS_DO,
      check: [
        {
          kind: "spot",
          q: "Which button makes this window fill the whole screen?",
          picture: (p) => <CaptionSpot {...p} />,
          spots: [
            { id: "min", label: "the line", why: "The line hides the window on the taskbar. Try another." },
            { id: "max", label: "the square", correct: true, why: "The square maximises the window, so it fills the screen." },
            { id: "close", label: "the X", why: "The X closes the window altogether. Try another." },
          ],
        },
        {
          kind: "choice",
          q: "You minimised File Explorer. Where has it gone?",
          options: [
            { text: "It has been closed and lost", why: "Minimise only hides it. Nothing is lost." },
            { text: "It is on the taskbar, still open", correct: true, why: "Click it on the taskbar to bring it back." },
            { text: "It has moved to the desktop", why: "It is not on the desktop, just tucked away on the taskbar." },
          ],
        },
        {
          kind: "choice",
          q: "Notepad is hidden behind File Explorer. How do you get to it?",
          options: [
            { text: "Click Notepad on the taskbar", correct: true, why: "The taskbar brings any open program to the front." },
            { text: "Close File Explorer first, then look for it", why: "There is no need to close anything." },
            { text: "Restart the computer and open it again", why: "Far too much: one click does it." },
          ],
        },
      ],
    },
    {
      id: "m0l4",
      title: "Copy, paste and undo",
      short: "Copy and undo",
      minutes: 7,
      learn: [
        {
          h: "Copy and paste, from start to finish",
          body: ["Copying something saves retyping it, and stops typos. Here, someone is copying an order number out of a note.", "First the words are selected. Then the right-click menu offers Copy and Paste, and Undo. The same things have keyboard shortcuts."],
          figure: <EditFigure />,
        },
        {
          h: "Select first",
          body: ["Before you can copy something, select it. Press and hold the left button just before the first word, drag to the end, and let go. It turns blue."],
          figure: <EditFigure focus={["selection"]} />,
          tip: "Double-click a single word to select just that word.",
        },
        {
          h: "Copy, then paste",
          body: ["Copy: hold Ctrl and press C. Then click where you want it, and paste: hold Ctrl and press V.", "Prefer the mouse? Right-click the selected words and choose Copy, then right-click where you want them and choose Paste."],
          figure: <EditFigure focus={["copy", "paste", "keys"]} />,
          good: [{ text: "Ctrl and C to copy" }, { text: "Ctrl and V to paste" }],
        },
        {
          h: "Undo: your safety net",
          body: ["Made a mistake? Hold Ctrl and press Z. It takes back your last change. Press it again to go back further.", "Undo only takes back something you did. If you have not changed anything yet, there is nothing for it to undo."],
          figure: <EditFigure focus={["undo", "keys"]} />,
          good: [{ text: "Ctrl and Z to undo" }],
          tip: "Undo works in almost every program: email, Word, Excel. When something goes wrong, try Ctrl and Z first.",
        },
        {
          h: "Why it matters at work",
          body: ["Order numbers, email addresses and phone numbers are easy to mistype. Copy them from where they already are, and they come out exactly right, every time."],
        },
      ],
      doIt: COPY_DO,
      check: [
        {
          kind: "order",
          q: "Put these in order to copy an order number into an email.",
          items: ["Select the order number", "Hold Ctrl and press C to copy", "Click where it should go", "Hold Ctrl and press V to paste"],
          why: "Select, copy, click where it goes, paste. The same four moves in every program.",
        },
        {
          kind: "choice",
          q: "Which keys copy what you have selected?",
          options: [
            { text: "Ctrl and V", why: "Ctrl and V pastes." },
            { text: "Ctrl and C", correct: true, why: "C for copy." },
            { text: "Ctrl and Z", why: "Ctrl and Z undoes." },
          ],
        },
        {
          kind: "choice",
          q: "You deleted a whole paragraph by mistake. What do you try first?",
          options: [
            { text: "Type it all again", why: "Undo would bring it back in a second." },
            { text: "Close without saving", why: "You might lose everything else you did too." },
            { text: "Hold Ctrl and press Z", correct: true, why: "Undo takes back the last change." },
          ],
        },
      ],
    },
    {
      id: "m0l5",
      title: "Saving and finding a file",
      short: "Save and find",
      minutes: 9,
      learn: [
        {
          h: "Here is File Explorer",
          body: ["File Explorer is where your files live. It opens from the yellow folder on the taskbar. Every part is numbered, with an arrow to it.", "Folders hold files. The places on the left are where you go most, and Documents is where most of your work is kept."],
          figure: <ExplorerFigure />,
        },
        {
          h: "Files and folders",
          body: ["A file is one piece of work: a timesheet, an invoice, a letter. A folder holds files, like a drawer in a filing cabinet. Folders can hold other folders."],
          figure: <ExplorerFigure focus={["folder", "file"]} />,
        },
        {
          h: "Save As: where, then what, then Save",
          body: ["The first time you save something new, the computer asks where to put it and what to call it. That is the Save As box.", "Choose the folder first, then type the name, then press Save. Check the top of the box says the folder you want."],
          figure: <SaveAsFigure />,
          tip: "Ctrl and S saves your work. Press it often, so a problem never costs you more than a minute.",
        },
        {
          h: "A name you can find again",
          body: ["Say what it is and when. Leave the computer's own name, like Untitled or Document3, and you will never find it again.", "Type the name exactly as you mean it, date included. Timesheet 14-11-2026 and TimeSheEt 12-12-2022 are two different files."],
          figure: <SaveAsFigure focus={["name"]} />,
          good: [{ text: "Timesheet 14-11-2026" }, { text: "Invoice 4417 Brightline" }],
          bad: [{ text: "Untitled" }, { text: "new new FINAL (2)" }],
        },
        {
          h: "Finding it later",
          body: ["Open File Explorer and double-click your way into folders. Or type part of the name in the search box at the top right.", "Search does not mind small or capital letters: invoice 4420 finds Invoice 4420. That is the one place where capitals do not matter."],
          figure: <ExplorerFigure focus={["search", "places", "path"]} />,
        },
      ],
      doIt: SAVE_DO,
      check: [
        {
          kind: "choice",
          q: "Which file name will you find most easily next month?",
          options: [
            { text: "Untitled", why: "Every new Notepad file starts as Untitled, so you will have lots of them." },
            { text: "Timesheet 14-11-2026", correct: true, why: "It says what it is and when." },
            { text: "new new FINAL (2)", why: "It says nothing about what it is or when, and \"final\" rarely is." },
          ],
        },
        {
          kind: "order",
          q: "Daniel asks for Invoice 4420. Put the steps in order to open it.",
          items: ["Click the yellow folder on the taskbar", "Double-click Documents", "Double-click Invoices", "Double-click Invoice 4420"],
          why: "Open File Explorer, then go in one folder at a time until you reach the file.",
        },
        {
          kind: "choice",
          q: "You type invoice 4420 in the search box, all in small letters. What happens?",
          options: [
            { text: "It finds Invoice 4420", correct: true, why: "Search does not mind small or capital letters. A file's name, though, must be typed exactly when you save it." },
            { text: "Nothing, because the I should be a capital", why: "Search is the one place capitals do not matter." },
            { text: "It shows an error message", why: "There is nothing wrong with searching in small letters." },
          ],
        },
      ],
    },
    {
      id: "m0l6",
      title: "Typing practice",
      short: "Typing",
      minutes: 8,
      learn: [
        {
          h: "Where your fingers rest",
          body: ["People who type quickly start with their fingers on the home keys: A S D F for the left hand, J K L ; for the right.", "Feel for the small bumps on F and J. They let you find your place without looking down."],
          figure: <KeyboardFigure focus={["home", "space"]} />,
        },
        {
          h: "Sit comfortably",
          body: ["Sit up with your feet flat and the screen at eye level. Rest your wrists lightly. Look at the screen, not your fingers, as much as you can."],
        },
        {
          h: "Each finger has its keys",
          body: ["Each finger reaches for the keys nearest it, then comes back home. Your thumbs share the space bar.", "It feels slow at first. That is normal: your fingers are learning where the keys are."],
          figure: <KeyboardFigure focus={["home"]} />,
        },
        {
          h: "Accuracy first, then speed",
          body: ["Mistakes cost more time than slow typing, because you have to find and fix them. Get it right, and speed comes with practice."],
          tip: "Ten minutes a day is worth more than an hour once a week.",
        },
        {
          h: "What employers look for",
          body: ["Many admin jobs ask for steady, accurate typing, and some agencies give a short typing test. Speed is counted in words a minute, where every five letters or spaces count as one word."],
        },
      ],
      doIt: TYPING_DO,
      check: [
        {
          kind: "choice",
          q: "What matters most when you are learning to type?",
          options: [
            { text: "Typing as fast as you can", why: "Speed with mistakes means fixing them afterwards, which is slower." },
            { text: "Getting it right", correct: true, why: "Accuracy first. Speed follows with practice." },
            { text: "Looking at your fingers", why: "Try to look at the screen. It feels slow at first but pays off." },
          ],
        },
        {
          kind: "choice",
          q: "Where do your fingers rest?",
          options: [
            { text: "On the home keys: A S D F and J K L ;", correct: true, why: "The bumps on F and J help you find them without looking." },
            { text: "On the space bar, thumbs on the edge", why: "Only your thumbs rest on the space bar." },
            { text: "Anywhere comfortable, it does not matter", why: "The home keys give every finger a short reach." },
          ],
        },
        {
          kind: "choice",
          q: "What is a good way to improve your typing?",
          options: [
            { text: "One long session a month", why: "Long gaps let the habit fade." },
            { text: "Only typing when you have to", why: "Practice is what builds the speed." },
            { text: "A few minutes every day", correct: true, why: "Little and often builds speed fastest." },
          ],
        },
      ],
    },
  ],

  cheatsheet: {
    title: "Your computer: the quick guide",
    blurb: "Everything from this module on one page, in plain words. You do not need to memorise any of it: open this whenever you like, then close it and carry on.",
    sample: {
      title: "The keyboard, with the keys named",
      caption: "The numbers here are the ones the cards below point to. Tap a row under the picture to light that key up.",
      picture: <KeyboardFigure />,
    },
    groups: [
      {
        heading: "Everyday actions",
        entries: [
          { code: "Click", what: "One press of the left mouse button. Chooses or selects.", example: "Click a file once: it turns blue, ready for what you do next." },
          { code: "Double-click", what: "Two quick presses of the left button. Opens things.", example: "Double-click the Timesheets folder to see what is inside." },
          { code: "Right-click", what: "One press of the right button. Opens a menu of things you can do.", example: "Right-click a file to Copy, Rename or Delete it." },
          { code: "Drag", what: "Press and hold the left button, move, let go. Moves things.", example: "Drag an invoice onto the Finance folder to file it." },
          { code: "Ctrl + C", what: "Copy what is selected.", example: "Select Order 5520, then Ctrl (key 5 in the picture) and C." },
          { code: "Ctrl + V", what: "Paste what you copied where the flashing line is.", example: "Click in the email, then Ctrl and V." },
          { code: "Ctrl + S", what: "Save your work. Press it often.", example: "The first time, the Save As box opens to ask where and what name." },
        ],
      },
      {
        heading: "The keys that matter",
        entries: [
          { code: "Shift", what: "Hold it while you press a letter for one capital.", example: "Shift (key 4) and d gives D." },
          { code: "Caps Lock", what: "Turns capitals on for every letter until you press it again.", example: "Everything coming out in CAPITALS? Press Caps Lock (key 3) once." },
          { code: "Backspace", what: "Deletes the letter to the left of the flashing line.", example: "Helloo, flashing line at the end, Backspace (key 9) once: Hello." },
          { code: "Delete", what: "Deletes the letter to the right, or a selected file.", example: "Select a word, press Delete (key 10): the word goes." },
          { code: "Shift + @", what: "Types the @ sign on a UK keyboard.", example: "dave.morris@northfield.co.uk: Shift and the @ key (key 12)." },
          { code: "Enter", what: "Starts a new line, or says yes to a box.", example: "Enter (key 8) at the end of a line starts the next one." },
          { code: "Tab", what: "Jumps to the next box on a form.", example: "Name filled in? Tab (key 2) to get to Email." },
          { code: "Windows key", what: "Opens the Start menu.", example: "Windows key (key 6), type Notepad, press Enter: Notepad opens." },
        ],
      },
      {
        heading: "When something goes wrong",
        entries: [
          { code: "Ctrl + Z", what: "Undo: takes back your last change. Press again to go back further.", example: "Deleted a paragraph by mistake? Ctrl and Z brings it back." },
          { code: "Esc", what: "Closes a menu or box you did not mean to open.", example: "A right-click menu popped up by accident? Esc (key 1) closes it." },
          { code: "Lost a window?", what: "Look on the taskbar. A minimised window is only hidden there.", example: "Click Notepad on the taskbar and it comes back." },
          { code: "Alt + Tab", what: "Flips between open windows.", example: "Hold Alt, tap Tab until the one you want is picked, let go." },
          { code: "Lost a file?", what: "Search for part of its name in File Explorer. Capitals do not matter there.", example: "Type 4420 in the search box to find Invoice 4420." },
        ],
      },
    ],
  },

  takeaway: "Click to choose, double-click to open, and when anything goes wrong, try Ctrl and Z first.",
  outcomes: [
    "Click, double-click, drag and right-click on a Windows 11 desktop",
    "Type exactly what is asked, with capitals, spaces and the @ sign",
    "Open, switch, minimise, maximise and close windows",
    "Copy, paste and undo, and save a file with a clear name in the right folder, then find it again",
  ],
  next: { id: "m1", title: "The work inbox", blurb: "Find your way round a work inbox without missing anything." },
};

export default m0;
