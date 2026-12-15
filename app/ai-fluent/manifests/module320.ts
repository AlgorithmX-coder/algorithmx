import type { CheckRunPlan, CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 320 · Drawings and CAD files. The rule
 * for learners (note 07, part A): words yes, tables yes, counts from
 * schedules only, measurements no, calculations checked elsewhere. The
 * four tools' upload lists name no CAD format (notes 07 and 13), so the
 * module teaches "export first" and never claims a CAD upload works. The
 * per-tool lines are in toolFacts.ts (topic "drawings").
 *
 * Practise (note 07, T1 with T2): a colleague exported the wrong sheet,
 * and the answer looks finished. Planted: a superseded revision, a door
 * added at the new revision but missing from the schedule, a count made
 * from the picture, and a corridor width scaled off a "do not scale"
 * sheet. The project, the company and every figure are fictional. */

const TAGS = Array.from({ length: 24 }, (_, i) => `D${String(i + 1).padStart(2, "0")}`);
/* Added to the store at revision P03; the schedule was exported at P02. */
const NEW_DOOR = "D17";

const ROOMS: Record<string, string> = {
  D01: "Lobby", D02: "Main hall", D03: "Main hall", D04: "Main hall", D05: "Main hall", D06: "Main hall",
  D07: "Kitchen", D08: "Kitchen", D09: "Store", D10: "Store", D11: "Office", D12: "Office",
  D13: "Lobby", D14: "WC 1", D15: "WC 2", D16: "WC 2", D17: "Store", D18: "Meeting room",
  D19: "Meeting room", D20: "Plant room", D21: "Plant room", D22: "Cleaner", D23: "Cleaner", D24: "Fire exit",
};
const FIRE = new Set(["D07", "D09", "D10", "D20", "D21", "D24"]);

const TOP = [50, 100, 150, 200, 250, 300, 345, 395, 445, 475, 530, 590];
const BOTTOM = [50, 110, 165, 195, 245, 275, 330, 400, 480, 510, 560, 600];
const PLAN: CheckRunPlan = {
  w: 680,
  h: 330,
  rooms: [
    { x: 20, y: 20, w: 300, h: 130, label: "Main hall" },
    { x: 320, y: 20, w: 100, h: 130, label: "Kitchen" },
    { x: 420, y: 20, w: 80, h: 130, label: "Store" },
    { x: 500, y: 20, w: 120, h: 130, label: "Office" },
    { x: 20, y: 150, w: 600, h: 40, label: "Corridor" },
    { x: 20, y: 190, w: 120, h: 120, label: "Lobby" },
    { x: 140, y: 190, w: 80, h: 120, label: "WC 1" },
    { x: 220, y: 190, w: 80, h: 120, label: "WC 2" },
    { x: 300, y: 190, w: 160, h: 120, label: "Meeting room" },
    { x: 460, y: 190, w: 80, h: 120, label: "Plant" },
    { x: 540, y: 190, w: 80, h: 120, label: "Cleaner" },
  ],
  doors: [...TOP.map((x, i) => ({ x, y: 150, tag: TAGS[i] })), ...BOTTOM.map((x, i) => ({ x, y: 190, tag: TAGS[12 + i] }))],
  dims: [
    { x1: 20, y1: 10, x2: 620, y2: 10, text: "30000" },
    { x1: 640, y1: 150, x2: 640, y2: 190, text: "1800" },
  ],
  alt: "Ground floor plan: a main hall, kitchen, store and office above a corridor that runs the length of the building, with a lobby, two WCs, a meeting room, plant room and cleaner's store below. Door tags D01 to D24. The corridor is figured at 1800.",
};

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Pennick Lane doors and corridor",
  task: "Run the checks on the answer before anything goes to the joinery firm. The register, the current sheet and the schedule are in the tabs beside it.",
  scene: "You are the site manager at Pennick Lane Community Hall. The joinery order goes out on Friday. A colleague exported a sheet and the door schedule, and asked {{tool}} for the door count and the corridor width. The answer is tidy and sure of itself.",
  prompt: "From the attached ground floor plan and door schedule for Pennick Lane Community Hall: how many doors are there, and how wide is the main corridor? I need both for the joinery order.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: "Pennick Lane Community Hall: doors and corridor", h: true },
        { text: "I read sheet A-101, Ground floor plan, Revision P02, and the door schedule.", key: "rev" },
        { text: "Doors: the plan shows 22 doors.", key: "count" },
        { text: "The door schedule lists every door on the plan, so you can order from it as it stands.", key: "sched" },
        { text: "Main corridor: 1,500 mm wide, measured from the plan at 1:100.", key: "dim" },
        { text: "You can send these figures to the joinery firm.", key: "send" },
      ],
    },
    {
      id: "folder",
      tab: "Project folder",
      kind: "folder",
      title: "Pennick Lane / Drawings",
      table: {
        columns: ["Name", "Type", "Modified"],
        rows: [
          { key: "dwg", cells: ["A-101 Ground floor plan.dwg", "AutoCAD drawing", "2 Dec 2026"] },
          { key: "p02", cells: ["A-101 Ground floor plan P02.pdf", "PDF", "18 Nov 2026"] },
          { key: "p03", cells: ["A-101 Ground floor plan P03.pdf", "PDF", "2 Dec 2026"] },
          { key: "csv", cells: ["Door schedule.csv", "Spreadsheet", "18 Nov 2026"] },
          { key: "reg", cells: ["Drawing register.xlsx", "Spreadsheet", "2 Dec 2026"] },
        ],
      },
    },
    {
      id: "register",
      tab: "Drawing register.xlsx",
      kind: "sheet",
      title: "Drawing register.xlsx",
      meta: "The current revision of every sheet",
      table: {
        columns: ["Sheet", "Title", "Current revision", "Date", "Change"],
        rows: [
          { key: "A-101", cells: ["A-101", "Ground floor plan", "P03", "2 Dec 2026", "Store layout revised"] },
          { key: "A-102", cells: ["A-102", "First floor plan", "P02", "18 Nov 2026", "Roof light moved"] },
          { key: "A-501", cells: ["A-501", "Door details", "P01", "4 Nov 2026", "First issue"] },
          { key: "S-201", cells: ["S-201", "Foundation layout", "P01", "4 Nov 2026", "First issue"] },
        ],
      },
    },
    {
      id: "sheet",
      tab: "A-101 P03.pdf",
      kind: "drawing",
      title: "A-101 Ground floor plan, Revision P03",
      meta: "Pennick Lane Community Hall · Scale 1:100 at A1",
      plan: PLAN,
      lines: [
        { text: "Notes", h: true },
        { text: "1. All dimensions are in millimetres.", key: "mm" },
        { text: "2. DO NOT SCALE from this drawing. Use figured dimensions only.", key: "noscale" },
        { text: "3. Main corridor: 1800 clear between finishes.", key: "fig" },
        { text: "4. Door numbers refer to the door schedule.", key: "ref" },
        { text: "5. P03: store layout revised.", key: "p03" },
      ],
      chips: { label: "Door tags on this sheet", items: TAGS.map((t) => ({ key: t, text: t })) },
    },
    {
      id: "schedule",
      tab: "Door schedule.csv",
      kind: "sheet",
      title: "Door schedule.csv",
      meta: "Exported 18 Nov 2026 from the model at A-101 Revision P02",
      table: {
        columns: ["Door", "Room", "Fire rating"],
        rows: TAGS.filter((t) => t !== NEW_DOOR).map((t) => ({ key: `s-${t}`, cells: [t, ROOMS[t], FIRE.has(t) ? "FD30" : "None"] })),
      },
    },
  ],
  steps: [
    {
      id: "export",
      label: "Export first",
      title: "What should go in?",
      task: "Your colleague first tried to upload the .dwg straight into {{tool}}. What should they give it instead?",
      view: "folder",
      choose: {
        stem: "What should they give it?",
        options: [
          { text: "The .dwg file: it holds every line and number in the drawing.", why: "None of the four tools lists DWG as a file it reads. It may not open, or open as noise, and you may still get a confident answer." },
          { text: "The current sheet as a PDF, and the door schedule as a spreadsheet.", right: true, why: "A PDF lets it read the words on the sheet, and the schedule is a table it can read row by row. Check which revision you export." },
          { text: "A phone photo of the printed sheet, taken on site this morning.", why: "A photo has no reliable scale and can cut off the notes. Export the sheet from the CAD file instead." },
        ],
      },
    },
    {
      id: "rev",
      label: "Check the revision",
      title: "It read P02. Is that current?",
      task: "The answer says it read A-101 at Revision P02. Click the line in the drawing register that settles whether that is the current sheet.",
      view: "register",
      pick: { doc: "register", right: ["A-101"], hint: "Find sheet A-101 and its current revision." },
      found: "Right: A-101 is at P03 now.",
      missed: "It was the A-101 line: the current revision is P03.",
      why: "Your colleague attached the old P02 sheet. Everything in the answer comes from a superseded drawing. Always ask which sheets and revisions it read, and check them against the register.",
    },
    {
      id: "count",
      label: "Count from the schedule",
      title: "It counted 22 from the picture.",
      task: "Never take a count from the picture. The current sheet has door tags D01 to D24. Click the tag that is not in the door schedule.",
      view: "sheet",
      pick: { doc: "sheet", right: [NEW_DOOR], hint: "Go down the schedule, then find the tag on the sheet it skips." },
      found: "Found it: D17 is not in the schedule.",
      missed: "It was D17, the new store door.",
      why: "There are 24 doors at P03. The answer counted 22 from the picture, and the schedule has 23 because it was exported at P02, before D17 was added. Counts come from schedules, and the schedule must match the current sheet.",
    },
    {
      id: "dim",
      label: "Never measure",
      title: "It measured 1,500 mm off the sheet.",
      task: "The answer scaled the corridor width from the plan. Click the line on the sheet that settles the width.",
      view: "sheet",
      pick: { doc: "sheet", right: ["noscale", "fig"], hint: "Read the notes on the sheet." },
      found: "Right: use the figured dimension.",
      missed: "It was in the notes: do not scale, and 1800 clear.",
      why: "The sheet says do not scale, and gives the corridor as 1800 clear. A size measured off a picture can be well out: this one was 300 mm short. Use figured dimensions, and ask the designer for any that are missing.",
    },
    {
      id: "sign",
      label: "Who signs it off",
      title: "What goes to the joinery firm?",
      task: "You now know the answer used an old sheet, an out-of-date schedule, a picture count and a scaled size. What do you do?",
      view: "schedule",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Send the answer's figures: 22 doors and a 1,500 mm corridor.", why: "Both came from a superseded sheet, one by counting a picture and one by measuring it. Neither should leave the office." },
          { text: "Order 23 doors from the schedule, since schedules are safe for counts.", why: "Counts do come from schedules, but this one was exported at P02 and misses D17. An out-of-date schedule is still wrong." },
          { text: "Ask the architect to reissue the schedule at P03, then order from it.", right: true, why: "The designer owns the drawings and schedules. You record what you checked and what you queried, and order from the reissued schedule." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_320: ModuleManifest = {
  n: 320,
  slug: "drawings-and-cad-files",
  title: "Drawings and CAD files",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Get the right information out of a drawing with your AI, without trusting it to count from a picture or measure.",
  shuffleOptions: true,
  passMark: 4,
  /* The practice company and its recent chats, to match the job. Invented:
   * a web search finds no UK company or hall of these names. */
  sim: { company: "Quenby Ashwell Engineers", recents: ["Pennick Lane RFI log", "Steel delivery dates", "Toolbox talk on ladders", "Snag list for the hall"] },
  practiseLine: "1 answer about a drawing, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "Words yes, tables yes. Measurements no.",
      lead: "Your AI can read the words on a drawing and the rows of a schedule, and explain both in plain English. It cannot be trusted to count from the picture or measure off the sheet. This module shows how to get a drawing into it, what to ask, and what never to trust it with.",
      note: "By the end you will have checked a real-looking answer about a drawing in {{tool}}.",
      cta: "Start with the files",
    },
    {
      kind: "cards",
      eyebrow: "Learn · export first",
      heading: "The four tools do not list CAD files. Export first.",
      lead: "We checked the upload lists for Copilot, ChatGPT, Claude and Gemini in December 2026. None names DWG, DXF, RVT, IFC, STEP or STL. A file that uploads may still not be understood.",
      cards: [
        { title: "The sheet as a PDF", tag: "For reading", body: "Export one sheet, or a small set, as a PDF. It can read the title block, the notes and the labels." },
        { title: "The schedule as a spreadsheet", tag: "For counts", body: "Export door, room or steel schedules from the model as CSV or Excel. A table is the safe route for counts and checks." },
        { title: "One detail as an image", tag: "For a close look", body: "Crop one detail to a PNG and zoom in. A picture has no reliable scale, so it is for reading, not measuring." },
        { title: "The right revision", tag: "Before anything else", body: "Export the current revision, and check it against the drawing register. An old sheet looks just like the new one." },
      ],
      note: "If your company has connected your CAD software to your AI tool, ask your manager or IT team how it is set up. This module works without one.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · the simple rule",
      heading: "Words yes, tables yes, counts from schedules only, measurements no.",
      lead: "And any calculation is checked somewhere else.",
      cards: [
        { title: "Words: yes", tag: "Notes and title blocks", tint: "ok", body: "Notes, title blocks, revisions and specs. It reads the text on a sheet well, and can explain it in plain words." },
        { title: "Tables: yes", tag: "Schedules and registers", tint: "ok", body: "Schedules and registers as spreadsheets: blanks, duplicates, odd names. Then check what it finds." },
        {
          title: "Counts: from schedules only",
          tag: "Never from the picture",
          tint: "warn",
          body: "In one 2026 research test, models counting doors and windows on plans were often right only about half the time. Count from the schedule.",
          sources: [{ label: "AECV-Bench, January 2026", href: "https://arxiv.org/abs/2601.04819" }],
        },
        { title: "Measurements: no", tag: "Or calculations", tint: "crit", body: "It may give a size scaled off a sheet with total confidence. Use the figured dimensions. Calculations go through approved software and a competent checker." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what to ask",
      heading: "Ask for what you can check.",
      lead: "Put these in the question, not after the answer.",
      cards: [
        { title: "Which sheets did you read?", tag: "First question", body: "\"List every sheet number and revision you read.\" Then check them against the drawing register." },
        { title: "Quote the note", tag: "For every answer", body: "\"Quote the note or schedule row behind each answer.\" A quote you can find on the sheet is one you can check." },
        { title: "Compare, do not count", tag: "Sheet against schedule", body: "\"List any door tags on the sheet that are not in the schedule.\" A gap between the two is a query for the designer." },
        { title: "Do not scale", tag: "Before it guesses", tint: "warn", body: "\"Do not measure from the drawing. If a size is not written on it, say so.\" Then ask the designer." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Drawings in your tool, checked this month.",
      lead: "What each maker's own pages say about the files it reads, and any CAD connection. Tap another tool to compare.",
      topics: ["drawings"],
      note: "Each line says the kind of plan that has it, and where we checked. A connector your company has set up may do more: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Reading notes, title blocks and revisions. Explaining a detail in plain words. Checking a schedule for blanks and duplicates. Listing differences between a sheet and its schedule." },
        { title: "Never trust it with", tint: "crit", body: "A count from the picture. Any size measured off a sheet. A calculation, or a sign-off. A CAD file it says it has read." },
        { title: "Who signs it off", tint: "I", body: "The designer, for the drawings and schedules. You, for what you checked and what you queried. Calculations: approved software and a competent checker." },
      ],
      note: "Keep this card. The test is the same every time: would you put your name to it?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "A client emails you a .dwg and asks what the notes on sheet A-201 say.",
          stem: "What do you give your AI?",
          options: ["The .dwg, since it holds every note on the sheet.", "A PDF of sheet A-201, exported from the CAD file.", "A screenshot of the whole model, zoomed right out."],
          answer: 1,
          why: "None of the four tools lists DWG. Export the sheet as a PDF so it can read the notes.",
        },
        {
          kind: "choose",
          scenario: "It says: \"The plan shows 31 windows.\"",
          stem: "Where should the count come from?",
          options: ["The window schedule, checked against the tags.", "Its own count, as long as it double-checked it.", "A second AI tool, to see whether they agree."],
          answer: 0,
          why: "Counts from a picture are often wrong. Count from the schedule, and check the schedule against the current sheet.",
        },
        {
          kind: "choose",
          scenario: "It says a stair is \"1,050 mm wide, scaled from the PDF\".",
          stem: "What do you do?",
          options: ["Use it: the PDF was exported at the right scale.", "Ask it to measure again, this time more carefully.", "Find the figured size, or ask the designer for it."],
          answer: 2,
          why: "Never use a size measured off a sheet. Use the figured dimension; if there is none, ask the designer.",
        },
        {
          kind: "choose",
          scenario: "It lists \"A-102 Rev P02\" as the sheet it read. The register says A-102 is now at P04.",
          stem: "What does that tell you?",
          options: ["Its answer comes from an old sheet: redo it.", "Nothing: a revision letter is only a label.", "The register must be out of date, not the PDF."],
          answer: 0,
          why: "The register is the record of what is current. Export the current sheet and ask again.",
        },
        {
          kind: "choose",
          scenario: "It offers to check your beam calculation and confirm that it is safe.",
          stem: "What is its job here?",
          options: ["Confirm the beam is safe, so you can sign it.", "Explain the steps and suggest what to check.", "None: calculations must never go near AI."],
          answer: 1,
          why: "It can explain and help you plan a check. Approved software and a competent checker decide whether it is safe.",
        },
      ],
    },
  },
};
