# Desk Ready v2 - Module Build Spec (pilot: Module 0)

Owner ruling, 2026-12-01: version 1 is "very poor". Rebuild Desk Ready on the
**Cyber Ops system and structure** (activities, interactives, information
formatting; see `docs/operators/cyber-ops-module-spec.md`, reference shell
`app/operators/range/Engagement.tsx`, reference module `module05.tsx`), keep
Desk Ready's own visuals and whole-picture figures, keep it NON-technical, make
the pretend software look and work "really close to the actual software", and
move to a lighter background.

The learner is an adult with little or no computer experience. Every word must
pass: "would someone who has only ever used a phone understand this?"

Rules for everything: no em-dashes in user copy; UK English; plain words; one
idea per screen; `tsc` clean; every changed screen screenshot-checked at
1440x900, 1366x768 and 390x844; nothing scrolls sideways; no real Microsoft
logo artwork (draw generic glyphs in the brand colour; the four-square Start
glyph in a single flat colour is fine, the multi-colour Microsoft logo is not).

---

## 0. Where it lives (pilot)

- New route `app/desk-ready/v2/[module]/` rendering the v2 shell; only `m0`
  exists in the pilot. v1 routes stay untouched and live. Nothing links to v2
  from v1 yet. Progress keys for v2 use the prefix `desk2:` so v1 progress is
  never touched.
- Shell: `app/desk-ready/v2/shell/` (write once, all 14 modules will use it).
- Content: `app/desk-ready/v2/modules/m0.tsx` exporting a `ModuleDefV2`.
- The Windows 11 simulator: `app/desk-ready/v2/win11/` (see section 9).
- Reuse the v1 figures in `app/desk-ready/learn/figures/` (restyled for light,
  with arrows, section 5). Reuse v1 lesson wording where it is good; rewrite
  where it is thin.

## 1. Look: the light theme

- Page background: warm off-white `#F6F4EF`; cards `#FFFFFF` with a 1px
  `#E4E0D6` border, 16px radius and a soft shadow
  (`0 1px 2px rgba(20,20,40,.05), 0 8px 24px -12px rgba(20,20,40,.12)`).
- Ink `#15181E`, body `#3B4252`, muted `#6B7280` (never lighter than this on
  white: contrast 4.5:1 minimum).
- ONE accent per Part, used in two shades (the accent and a tint of it at 12%)
  exactly as the Ops "monochrome standard". The Part colour list (tokens in
  `shell/tokens.ts`, `PART_ACCENTS`; every later module of a Part reuses it):
  - Part 0, Getting comfortable (Module 0): `#2457D6` blue, tint `#E5ECFB`, deep `#1A3F9E`.
  - Part 1, Email (Modules 1 to 3): `#6B46C1` violet, tint `#EFEAFA`, deep `#4C2E91`.
  - Part 2, Spreadsheets (Modules 4 to 7): `#0E7A5F` teal green, tint `#E3F2EC`,
    deep `#0A5845`. Next to Excel's green `#107C41` but never the same, and
    never the "good" green.
  - Part 3, Documents (Module 8 on): `#A8492A` terracotta, tint `#F8EAE3`,
    deep `#7A3219`. 5.8:1 on white, 4.9:1 on its tint (deep on the tint 7.8:1).
    Warm, away from Word's blue `#185ABD`, and clear of the warn amber and
    the bad red.
  Good `#1F8A4C`, warn `#B45309`, bad `#C2362F`.
- Type: the existing Desk Ready sans for body at 17px/1.6 (bigger than v1),
  display face for headings. No mono "terminal" labels for learner copy; small
  caps labels are allowed for section eyebrows only.
- No dark panels anywhere except inside the simulated software where the real
  software is dark (it mostly is not).
- Tokens go in `app/desk-ready/v2/shell/tokens.ts`. Do not edit v1 `tokens.ts`.

## 2. The module flow (the Ops beats, in plain words)

A segmented progress bar across the top shows every beat; finished beats are
clickable to go back. Beats, in order:

| # | Beat | Ops equivalent | What it is |
|---|------|----------------|------------|
| 1 | **Welcome** | Industry intro | An editorial opener, section 3 |
| 2 | **Your job today** | Dossier brief | The in-story framing at Northfield Supplies, section 4 |
| 3 | **Learn** (one per lesson) | Collapsible lessons + glossary | Section 5 |
| 4 | **Do it** (one per lesson) | Capture / Act | Hands-on in the simulator, section 6 |
| 5 | **Quick check** (one per lesson) | Drills | Three questions, section 7 |
| 6 | **Wrap up** | Debrief + outcome | Section 8 |

Learn, Do it and Quick check repeat for each of the module's lessons (Module 0
has six), grouped in the progress bar under the lesson's name.

Always available, on every beat:
- **Cheat sheet** side tab on the right edge (section 10).
- **Back to all modules** button in the header (owner item 6), and on the
  module's finished state a large "Back to all modules" button beside "Go
  through it again".

## 3. Welcome (editorial opener)

Not a card stack. Asymmetric, visual, light. Data: `ModuleDefV2.welcome`.

- **Hero**: Part label, module title, one hook line (`tag`), and the module's
  hero picture: the live Windows 11 desktop simulator at small scale, idling.
- **"New to this? Start here"** primer: `{ term, what, example, returns }`.
  For M0: term "A computer at work", 2-3 plain sentences, one real example
  ("You press the Windows key. The Start menu opens."), and what it does.
- **"In this module you will"**: 3-4 numbered outcomes in a grid.
- **"What you'll be using"**: the tools showcase. 4-6 cards for the real
  software this module touches (Windows 11, File Explorer, Notepad, the
  keyboard and mouse), brand-accurate colour, generic glyph, a one-line plain
  blurb, and the one in use flagged "You're here".
- **"Why it matters"** split: left, a plain paragraph; right, a real, sourced
  fact shown as a paper clipping (e.g. the Lloyds Bank UK Essential Digital
  Skills report figure for adults lacking essential digital skills for work,
  or the DfE Essential Digital Skills framework). VERIFY the figure and year
  from the source before writing it; cite the source in the clipping; if it
  cannot be verified, use the DfE framework reference with no number.
- **One big number** band (`now.stat` + one paragraph), also real and sourced.
- **"Jobs this leads to"**: chips (administrator, receptionist, customer
  service adviser, warehouse office clerk...).
- Primary button: "Start".

## 4. Your job today (brief)

A designed "first day" card: Northfield Supplies letterhead strip in the Part
accent, who you are (new office administrator), who your manager is (Daniel
Okafor), what today is about, and three meta chips: `Where` (your desk PC),
`You'll use` (Windows 11), `Time` (about N minutes). CTA "Sit down at the desk".
Keep the v1 Northfield world (names, addresses) exactly.

## 5. Learn (collapsible lessons, figures, glossary)

- Each lesson's Learn beat is a stack of **collapsible blocks** `{ h, body,
  figure?, good?, bad?, tip? }`. First block open, the rest closed, each shows
  a tick once opened. "Next" is enabled when every block has been opened.
- Blocks vary by SHAPE (rail / framed / topline) in two shades of the one
  accent, never by colour.
- **Whole picture first** (standing owner rule): the first block of every
  lesson is the numbered picture of the real thing. Later blocks light the
  part they teach.
- **Figures say what they are** (owner item 3): every figure carries a caption
  line such as "This is a copy of a Windows 11 desktop. Yours may have a
  different picture behind it." Name the real product and version.
- **Arrows, not floating badges** (owner item 3): each numbered part has a
  thin leader line with an arrowhead from the number to the exact part, and
  the numbers sit in a tidy column or row OUTSIDE the picture where possible,
  with the part's name beside the number ("4  Minimise"). On a phone the
  legend goes under the picture and tapping a legend row lights its part.
- **Glossary**: every term a beginner would not know (window, taskbar, folder,
  file, cursor, double-click, shortcut, menu...) is a dotted-underline word
  with a tap/hover popover: plain definition + a real example. Popovers must
  never be clipped. Data: `glossary[] { term, definition, example }`.

## 6. Do it (hands-on in the simulator)

- The activity happens INSIDE the Windows 11 simulator (section 9), not in
  abstract boxes. The mouse lesson is done on the pretend desktop; saving is
  done in a real-looking Save As dialog; typing is done in Notepad.
- Above the simulator: one "What to do" line in plain words for the current
  step, and a step counter. Below it: the hint ladder.
- **Hint ladder** (Ops section 7): "Give me a hint" -> "Another hint" ->
  "Show me where" (the target pulses in the simulator) -> "Do it for me" (the
  simulator performs the step, slowly, and says what it did). Buttons look
  like buttons.
- **"Stuck? See it a different way"** (Ops section 8): a warm strip that opens
  a numbered roadmap of the lesson's steps with the current one marked.
- **Clean box per step**: nothing typed carries into the next step.
- **Varied formats** across the six lessons, one signature real move each:
  do-it-on-the-desktop, type-exactly, order-the-steps, spot-the-right-button,
  find-the-file, fix-the-mistake. Not six of the same drill.
- **Strict checking** (owner items 2, 4, 5) - the rule for the whole course:
  - "Type this exactly" means exactly: case, spaces, punctuation. On a
    near-miss, say precisely what differs ("The D should be a small d").
    Trim only leading/trailing spaces.
  - A step passes only when the asked-for SEQUENCE happened, tracked as
    events: for "type oops, then undo it" the box must have held exactly
    `oops`, then Ctrl+Z (or right-click > Undo) must have removed it. Undo on
    an empty box, or typing something else, does not pass and says why.
  - A file name must match exactly, including the date, and the file must be
    in the right folder. `TimeSheEt 12-12-2022` fails with a specific reason.
  - Where case genuinely does not matter in real life (a file search), accept
    any case and SAY so, because that is the real behaviour.
  - Every check is a pure function with unit tests, including the tester's
    exact failing inputs above.
- The simulator frame must FIT (owner item 7): at 1366x768 and 1440x900 the
  whole simulated screen, including its taskbar, is visible with no scroll
  bars inside or outside the frame. Scale the simulated screen with CSS
  `transform: scale()` from a fixed 1280x720 design size to the space
  available; never let it overflow. On a phone it scales to the width and the
  page scrolls vertically only.

## 7. Quick check

Three questions per lesson, options shuffled once per mount, a wrong pick shows
its reason and allows another try. Rotate the format across lessons: multiple
choice, "which button?" on a picture, put-in-order. No answer tells.

## 8. Wrap up

- "Take this away": one sentence at the top.
- "You can now": 3-4 concrete capabilities.
- A "what's next" card pointing to the next module, and the big
  "Back to all modules" button.

## 9. The Windows 11 simulator (the realism standard)

Built in code (React + CSS + inline SVG), matched against real screenshots of
Windows 11 (24H2/25H2, light mode). BEFORE building, collect reference
screenshots (Microsoft Learn / support.microsoft.com pages for the Windows 11
desktop, taskbar, Start menu, File Explorer, Notepad, Save As dialog) into
the scratch folder and build against them side by side. Target: someone who
uses Windows 11 daily glances at it and takes it for the real thing.

Must be true:
- **Desktop**: a bloom-style abstract wallpaper drawn in CSS/SVG (do not copy
  the Microsoft image file), desktop icons top-left (Recycle Bin, a folder, a
  file) with Segoe-style labels with text shadow; single click selects (blue
  translucent box), double click opens; icons drag and snap to a grid.
- **Taskbar**: 48px, translucent, CENTRED icons: Start (four squares), Search
  pill, Task view, File Explorer, a browser glyph, Notepad when open; running
  apps show the small underline pill, the active one a wider accent pill.
  Right side: chevron, network, volume, battery, then TIME over DATE, then the
  notification bell. Hover states on everything.
- **Start menu**: opens centred above the taskbar, rounded 8px, search box,
  "Pinned" grid of apps, "Recommended", user row with power button whose menu
  has Lock, Sleep, Shut down, Restart. Windows key toggles it. Esc and click
  outside close it. Typing in it filters apps.
- **Windows**: 8px rounded corners, 1px border, soft large shadow, title bar
  with app icon + title and the three caption buttons (minimise, maximise /
  restore, close) with the real hover colours (close goes red `#C42B1C` with a
  white X). Drag by the title bar; double-click the title bar maximises;
  resize from edges and corners; minimise animates to the taskbar; clicking
  the taskbar icon restores; focus brings to front (z-order); Alt+Tab shows a
  switcher overlay. Dragging to the top edge maximises.
- **File Explorer**: tab strip with one tab + "+", command bar (New, Cut,
  Copy, Paste, Rename, Share, Delete, Sort, View, "..."), back / forward / up /
  refresh, breadcrumb address bar, search box; navigation pane (Home, Gallery,
  then Desktop, Downloads, Documents, Pictures, Music, Videos, then This PC);
  details view with Name / Date modified / Type / Size columns that sort when
  clicked; file-type icons; status bar "N items". Working: open folders,
  breadcrumb clicks, back/forward history, select (click, Ctrl+click,
  Shift+click), right-click context menu (the Windows 11 one with the icon row
  for Cut, Copy, Rename, Share, Delete), New folder, Rename (F2, in place),
  Delete to the Recycle Bin (and restore from it), copy / cut / paste with
  Ctrl+C / X / V, drag a file onto a folder to move it, search filters the
  current folder.
- **Notepad**: tab + title, File / Edit / View menu bar with real items and
  shortcuts, a text area with a real undo/redo stack (Ctrl+Z, Ctrl+Y), select
  all, cut/copy/paste through a simulated clipboard shared with File Explorer
  and the right-click menu, status bar "Ln 1, Col 1 | 100% | Windows (CRLF) |
  UTF-8". File > Save / Save as opens the Save As dialog; an unsaved file
  shows the dot in its tab; closing with unsaved text asks "Do you want to
  save changes?" with Save / Don't save / Cancel.
- **Save As dialog**: the real layout: navigation pane, folder contents, "File
  name" and "Save as type" rows, Save and Cancel. Saving creates the file in
  the simulated file system, where File Explorer then shows it. Saving over
  an existing name asks to replace.
- **One simulated file system** (a typed reducer, pure, unit-tested) shared by
  every app, seeded with Northfield's folders (Documents > Deliveries,
  Invoices, Timesheets...) and realistic files. State persists per lesson in
  localStorage under `desk2:`.
- **Keyboard**: every shortcut the course teaches works inside the simulator
  (Ctrl+C/X/V/Z/Y/A/S, Alt+Tab, Windows key, F2, Delete, Enter, Esc, Tab).
  Where the browser or the real Windows would steal the key (Windows key,
  Alt+Tab, Win+L), ALSO offer an on-screen "Press Windows key" key-cap button
  so the step can always be completed, and say why.
- **Events**: the simulator emits a typed event log (`opened`, `closed`,
  `minimised`, `typed`, `undone`, `saved {path,name}`, `moved`...). Do-it
  checks read the event log and the file system, never the DOM.
- **Honest label**: a small fixed chip on the frame: "Practice copy of Windows
  11. Nothing here touches your real computer."
- Fonts: `"Segoe UI Variable", "Segoe UI", system-ui, sans-serif` inside the
  simulator (it resolves to the real font on Windows).
- Every visible control does something sensible. If a control is out of scope
  (e.g. Share), it opens a small real-looking panel saying what it does at
  work, never a dead click.

## 10. Cheat sheet

Side tab "Cheat sheet" on the right edge on every beat; opens a full-height
panel; closes with the button, the backdrop or Esc. Data
`cheatsheet { title, blurb, sample?, groups[] }`:
- plain welcoming blurb ("You do not need to memorise any of this");
- a sample picture or table the entries point at (for M0: a keyboard picture
  with the keys named);
- three bands: everyday actions; the keys that matter; "when something goes
  wrong" (undo, find a lost window, find a lost file);
- each entry: the key or action as a key-cap, a plain one-line "what it
  does", and an example;
- pin-to-top (☆/★), pins persisted per module under `desk2:cheat-pins-<id>`
  in try/catch, with a standout tip callout.

## 11. Pre-ship checks (run on every module)

- [ ] A person who has only used a phone can start cold.
- [ ] Every instruction says what to click, where, and what to press.
- [ ] No step needs a value memorised from an earlier step.
- [ ] Strict checks: the tester's lenient cases all fail with a helpful reason
      (unit tests prove it); the right answer passes.
- [ ] Hint ladder present; "Do it for me" visibly acts.
- [ ] Boxes clear between steps. Formats vary across lessons.
- [ ] Simulator fits with no scroll bars at 1366x768 and 1440x900; usable at
      390 wide.
- [ ] Figures are labelled as copies of the named real product, with arrows.
- [ ] Glossary popovers never clipped. Contrast 4.5:1 or better everywhere.
- [ ] Facts real, sourced and current. No em-dashes. UK English.
- [ ] Side-by-side with the real screenshots: layout, spacing, colours, icons
      and hover states match.
- [ ] `tsc` clean, unit tests pass, `next build` passes.
