import type { CheckRunPlan, CheckRunPlanDoor, CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 320 · Drawings and CAD files. The rule
 * for learners (note 07, part A): words yes, tables yes, counts from
 * schedules only, measurements no, calculations checked elsewhere. No
 * maker says its tool reads a CAD format (notes 07 and 13; Google gives no
 * list at all), so the module teaches "use the issued PDF" and never
 * claims a CAD upload works. The per-tool lines are in toolFacts.ts
 * (topic "drawings").
 *
 * Practise (note 07, T1 with T2): a colleague attached the wrong sheet,
 * and the answer looks finished. Planted: a superseded revision, a door
 * added at the new revision but missing from the schedule, a count made
 * from the picture, and a corridor width scaled off a "do not scale"
 * sheet. The project, the company and every figure are fictional. */

/* ---------- the building, from one source ----------
 * Pennick Lane Community Hall, ground floor, in millimetres. The external
 * walls' centre lines run 0 to 30000 east to west and 0 to 15000 north to
 * south, 300 thick; partitions are 100 thick. North is up. The corridor is
 * 1800 clear between the faces of its two walls (8100 to 9900), with a
 * self-closing cross-corridor fire doorset midway (Approved Document B
 * Volume 2, para 2.26; FD20S from Table C1).
 *
 * No door swings into the corridor's escape width: the hall door and the
 * accessible WC door sit back in recesses, and their leaves stop at the
 * corridor's face. Leaf widths follow a rule of thumb against Approved
 * Document M: about 100 off the leaf for the clear width, so 900 leaves
 * inside and 1100 on the public external doors.
 *
 * Every door is listed once, below. The sheet's tags, its tag list and the
 * door schedule are all made from this list, so they can only differ where
 * the story says: the schedule (A-601) was issued at C01, before the second
 * store door went in at A-101 C02. Its number, D09, was held for it at C01
 * and used at C02, so the doors keep their order round the building. */

/* Rooms by their inside faces. The hall loses a recess for its door, and
 * the accessible WC starts behind its own. */
export const ROOMS_320 = {
  "Main hall": { x: 150, y: 150, w: 17850, h: 7850 },
  Kitchen: { x: 18100, y: 150, w: 4900, h: 7850 },
  Store: { x: 23100, y: 150, w: 2900, h: 7850 },
  Office: { x: 26100, y: 150, w: 3750, h: 7850 },
  Corridor: { x: 150, y: 8100, w: 29700, h: 1800 },
  Lobby: { x: 150, y: 10000, w: 6850, h: 4850 },
  "Accessible WC": { x: 7100, y: 11100, w: 2200, h: 3750 },
  WC: { x: 9400, y: 10000, w: 2200, h: 4850 },
  Cleaner: { x: 11700, y: 10000, w: 2400, h: 4850 },
  "Meeting room": { x: 14200, y: 10000, w: 8800, h: 4850 },
  Plant: { x: 23100, y: 10000, w: 6750, h: 4850 },
} as const;
export type Room320 = keyof typeof ROOMS_320;

export interface Door320 extends CheckRunPlanDoor {
  room: Room320;
  ext?: boolean;
  fire: "FD30" | "FD20S" | "None";
  /* One leaf's width; the opening is leaves times this. */
  leaf: number;
  /* The type in the schedule, where "Single" or "Double" is not enough. */
  kind?: string;
}

/* The corridor's two walls, and the recesses off them. */
const CORRIDOR_N = 8050;
const CORRIDOR_S = 9950;
const HALL_RECESS = { x1: 7950, x2: 10050, back: 7150 };
const WC_BACK = 11050;
const CROSS_X = 16000;

const door = (d: Omit<Door320, "width">): Door320 => ({ ...d, width: d.leaves * d.leaf });

/* D04, D05 and D16 are the fire exits; D01 is the main entrance. Exit doors
 * open outwards, the way people leave. */
export const DOORS_320: Door320[] = [
  door({ tag: "D01", room: "Lobby", ext: true, fire: "None", x: 3500, y: 15000, wall: "h", leaf: 1100, leaves: 2, hinge: -1, swing: 1, side: -1 }),
  door({ tag: "D02", room: "Lobby", fire: "None", x: 3500, y: CORRIDOR_S, wall: "h", leaf: 900, leaves: 2, hinge: -1, swing: 1, side: 1 }),
  /* set back in its recess, opening towards the corridor */
  door({ tag: "D03", room: "Main hall", fire: "None", x: 9000, y: HALL_RECESS.back, wall: "h", leaf: 900, leaves: 2, hinge: -1, swing: 1, side: -1 }),
  door({ tag: "D04", room: "Main hall", ext: true, fire: "None", x: 4800, y: 0, wall: "h", leaf: 1100, leaves: 2, hinge: -1, swing: -1, side: 1 }),
  door({ tag: "D05", room: "Main hall", ext: true, fire: "None", x: 13200, y: 0, wall: "h", leaf: 1100, leaves: 2, hinge: -1, swing: -1, side: 1 }),
  door({ tag: "D06", room: "Kitchen", fire: "FD30", x: 20500, y: CORRIDOR_N, wall: "h", leaf: 1000, leaves: 1, hinge: -1, swing: -1, side: -1 }),
  door({ tag: "D07", room: "Kitchen", fire: "FD30", x: 18050, y: 5000, wall: "v", leaf: 1000, leaves: 1, hinge: -1, swing: 1, side: 1 }),
  door({ tag: "D08", room: "Store", fire: "FD30", x: 23050, y: 1500, wall: "v", leaf: 900, leaves: 1, hinge: -1, swing: 1, side: 1 }),
  door({ tag: "D09", room: "Store", fire: "FD30", x: 24000, y: CORRIDOR_N, wall: "h", leaf: 1000, leaves: 1, hinge: -1, swing: -1, side: -1 }),
  door({ tag: "D10", room: "Office", fire: "None", x: 27000, y: CORRIDOR_N, wall: "h", leaf: 1000, leaves: 1, hinge: -1, swing: -1, side: -1 }),
  /* set back in its recess, opening outwards and stopping short of the corridor */
  door({ tag: "D11", room: "Accessible WC", fire: "None", x: 8200, y: WC_BACK, wall: "h", leaf: 1000, leaves: 1, hinge: -1, swing: -1, side: 1 }),
  door({ tag: "D12", room: "WC", fire: "None", x: 10500, y: CORRIDOR_S, wall: "h", leaf: 900, leaves: 1, hinge: -1, swing: 1, side: 1, tagAt: { x: 10500, y: 11500 } }),
  door({ tag: "D13", room: "Cleaner", fire: "FD30", x: 12900, y: CORRIDOR_S, wall: "h", leaf: 900, leaves: 1, hinge: -1, swing: 1, side: 1, tagAt: { x: 12900, y: 11500 } }),
  door({ tag: "D14", room: "Meeting room", fire: "None", x: 15300, y: CORRIDOR_S, wall: "h", leaf: 1000, leaves: 1, hinge: -1, swing: 1, side: 1 }),
  door({ tag: "D15", room: "Plant", ext: true, fire: "None", x: 26500, y: 15000, wall: "h", leaf: 1000, leaves: 2, hinge: -1, swing: 1, side: -1 }),
  door({ tag: "D16", room: "Corridor", ext: true, fire: "None", x: 30000, y: 9000, wall: "v", leaf: 1100, leaves: 1, hinge: -1, swing: 1, side: -1 }),
  /* the cross-corridor doorset: double-acting, so it opens whichever way people escape */
  door({ tag: "D17", room: "Corridor", fire: "FD20S", kind: "Double, cross-corridor, self-closing", x: CROSS_X, y: 9000, wall: "v", leaf: 900, leaves: 2, hinge: -1, swing: 1, side: 1, both: true, tagAt: { x: 17600, y: 9000 } }),
];

/* The one planned difference: the schedule was issued at C01, and D09
 * was added at C02. */
export const OMITTED_AT_C01 = "D09";

/* The schedule shows a pair as "2 x 900", so no one reads 1800 as one leaf. */
export const leafText = (d: Door320) => (d.leaves === 2 ? `2 x ${d.leaf}` : String(d.leaf));
const doorType = (d: Door320) => d.kind ?? `${d.leaves === 2 ? "Double" : "Single"}${d.ext ? ", external" : ""}`;
export const SCHEDULE_ROWS_320 = DOORS_320.filter((d) => d.tag !== OMITTED_AT_C01).map((d) => ({
  key: `s-${d.tag}`,
  cells: [d.tag, d.room, doorType(d), leafText(d), d.fire],
}));

/* The schedule's own number and revision, in the register, its title and its file name. */
export const SCHEDULE_DOC = { sheet: "A-601", title: "Door schedule", rev: "C01", reissue: "C02" };

const EXT = 300;
const PART = 100;
const PLAN: CheckRunPlan = {
  x: -4300,
  y: -4300,
  w: 46000,
  h: 21000,
  walls: [
    { x1: 0, y1: 0, x2: 30000, y2: 0, t: EXT, ext: true },
    { x1: 30000, y1: 0, x2: 30000, y2: 15000, t: EXT, ext: true },
    { x1: 0, y1: 15000, x2: 30000, y2: 15000, t: EXT, ext: true },
    { x1: 0, y1: 0, x2: 0, y2: 15000, t: EXT, ext: true },
    /* the corridor's north wall, broken by the hall door's recess */
    { x1: 0, y1: CORRIDOR_N, x2: HALL_RECESS.x1, y2: CORRIDOR_N, t: PART },
    { x1: HALL_RECESS.x2, y1: CORRIDOR_N, x2: 30000, y2: CORRIDOR_N, t: PART },
    { x1: HALL_RECESS.x1, y1: HALL_RECESS.back, x2: HALL_RECESS.x1, y2: CORRIDOR_N, t: PART },
    { x1: HALL_RECESS.x2, y1: HALL_RECESS.back, x2: HALL_RECESS.x2, y2: CORRIDOR_N, t: PART },
    { x1: HALL_RECESS.x1, y1: HALL_RECESS.back, x2: HALL_RECESS.x2, y2: HALL_RECESS.back, t: PART },
    /* the south wall, broken by the accessible WC's recess between its partitions */
    { x1: 0, y1: CORRIDOR_S, x2: 7050, y2: CORRIDOR_S, t: PART },
    { x1: 9350, y1: CORRIDOR_S, x2: 30000, y2: CORRIDOR_S, t: PART },
    { x1: 7050, y1: WC_BACK, x2: 9350, y2: WC_BACK, t: PART },
    /* the cross-corridor doorset's frame */
    { x1: CROSS_X, y1: CORRIDOR_N, x2: CROSS_X, y2: CORRIDOR_S, t: PART },
    ...[18050, 23050, 26050].map((x) => ({ x1: x, y1: 0, x2: x, y2: CORRIDOR_N, t: PART })),
    ...[7050, 9350, 11650, 14150, 23050].map((x) => ({ x1: x, y1: CORRIDOR_S, x2: x, y2: 15000, t: PART })),
  ],
  rooms: (Object.keys(ROOMS_320) as Room320[]).map((name) => {
    const r = ROOMS_320[name];
    /* names sit mid-room, clear of the tags; the corridor's sits in its
     * longest clear run */
    const y = name === "Corridor" ? r.y + r.h / 2 : r.y < 8000 ? r.y + r.h * 0.5 : r.y + r.h * 0.56;
    const x = name === "Corridor" ? 22000 : name === "Plant" ? r.x + r.w * 0.45 : r.x + r.w / 2;
    /* the accessible WC is narrow: its name goes on two smaller lines */
    return name === "Accessible WC" ? { x, y, label: "Accessible\nWC", size: 340 } : { x, y, label: name };
  }),
  doors: DOORS_320,
  windows: [
    { x: 1800, y: 0, wall: "h", width: 2000 },
    { x: 9000, y: 0, wall: "h", width: 3000 },
    { x: 16200, y: 0, wall: "h", width: 2400 },
    { x: 20500, y: 0, wall: "h", width: 1800 },
    { x: 24550, y: 0, wall: "h", width: 900 },
    { x: 28000, y: 0, wall: "h", width: 1800 },
    { x: 0, y: 4000, wall: "v", width: 2400 },
    { x: 0, y: 12400, wall: "v", width: 1500 },
    { x: 30000, y: 4000, wall: "v", width: 1800 },
    { x: 5900, y: 15000, wall: "h", width: 1600 },
    { x: 8200, y: 15000, wall: "h", width: 600 },
    { x: 10500, y: 15000, wall: "h", width: 600 },
    { x: 16500, y: 15000, wall: "h", width: 2400 },
    { x: 20300, y: 15000, wall: "h", width: 2400 },
  ],
  grids: [
    ...[0, 6000, 12000, 18000, 24000, 30000].map((at, i) => ({ label: String(i + 1), axis: "x" as const, at, from: -3300, to: 15900 })),
    { label: "A", axis: "y", at: 0, from: -3300, to: 30900 },
    { label: "B", axis: "y", at: 15000, from: -3300, to: 30900 },
  ],
  dims: [
    ...[0, 6000, 12000, 18000, 24000].map((x) => ({ x1: x, y1: -1550, x2: x + 6000, y2: -1550, text: "6000" })),
    { x1: 0, y1: -2350, x2: 30000, y2: -2350, text: "30000" },
    { x1: -1300, y1: 0, x2: -1300, y2: 15000, text: "15000" },
    { x1: 19000, y1: 8100, x2: 19000, y2: 9900, text: "1800" },
  ],
  north: { x: -2700, y: -2600 },
  titleBlock: {
    x: 32300,
    y: -3900,
    w: 9000,
    firm: "Orrin Calder Architects",
    rows: [
      { label: "Project", value: "Pennick Lane Community Hall" },
      { label: "Title", value: "Ground floor plan" },
      { label: "", value: "General arrangement" },
      { label: "Sheet", value: "A-101" },
      { label: "Revision", value: "C02" },
      { label: "Date", value: "2 Dec 2026" },
      { label: "Scale", value: "1:100 at A1" },
      { label: "Status", value: "Construction" },
    ],
    revisions: [
      ["C02", "2 Dec 2026", "Store layout revised"],
      ["C01", "18 Nov 2026", "Issued for construction"],
      ["P01", "4 Nov 2026", "First issue"],
    ],
  },
  alt: "Sheet A-101, ground floor general arrangement of Pennick Lane Community Hall at revision C02. A main hall, kitchen, store and office lie on the north side of a corridor, 1800 wide, that runs the length of the building, with a pair of cross-corridor fire doors midway. A lobby with the main entrance, an accessible WC, a WC, a cleaner's store, a meeting room and a plant room lie on the south side. The hall door and the accessible WC door are set back in recesses off the corridor. The hall has two fire exits to the north, and the corridor has a fire exit at its east end. Door tags D01 to D17 sit beside their doors.",
};

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Pennick Lane doors and corridor",
  task: "Run the checks on the answer before anything is ordered. The register, the current sheet and the schedule are in the tabs beside it.",
  scene: "You are the site manager at Pennick Lane Community Hall. The joinery order and the floor-finish order go out on Friday. A colleague attached a sheet and the door schedule, and asked {{tool}} for the door count and the corridor width. The answer is tidy and sure of itself.",
  prompt: "From the attached ground floor plan and door schedule for Pennick Lane Community Hall: how many doors are there, and how wide is the main corridor? I need the doors for the joinery order and the corridor width for the floor-finish order.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: "Pennick Lane Community Hall: doors and corridor", h: true },
        { text: "I read sheet A-101, Ground floor plan, Revision C01, and the door schedule.", key: "rev" },
        { text: "Doors: the plan shows 13 doors.", key: "count" },
        { text: "The door schedule lists every door on the plan, so you can order from it as it stands.", key: "sched" },
        { text: "Main corridor: 1,500 mm wide, measured from the plan at 1:100.", key: "dim" },
        { text: "You can send these figures to the joinery firm and the flooring firm.", key: "send" },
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
          { key: "c01", cells: ["A-101 Ground floor plan C01.pdf", "PDF", "18 Nov 2026"] },
          { key: "c02", cells: ["A-101 Ground floor plan C02.pdf", "PDF", "2 Dec 2026"] },
          { key: "csv", cells: [`${SCHEDULE_DOC.sheet} ${SCHEDULE_DOC.title} ${SCHEDULE_DOC.rev}.csv`, "Spreadsheet", "18 Nov 2026"] },
          { key: "reg", cells: ["Drawing register.xlsx", "Spreadsheet", "2 Dec 2026"] },
        ],
      },
    },
    {
      id: "register",
      tab: "Drawing register.xlsx",
      kind: "sheet",
      title: "Drawing register.xlsx",
      meta: "The current revision of every drawing and schedule",
      table: {
        columns: ["Sheet", "Title", "Current revision", "Date", "Change"],
        rows: [
          { key: "A-101", cells: ["A-101", "Ground floor plan", "C02", "2 Dec 2026", "Store layout revised"] },
          { key: "A-102", cells: ["A-102", "Roof plan", "C01", "18 Nov 2026", "Issued for construction"] },
          { key: "A-501", cells: ["A-501", "Door details", "C01", "18 Nov 2026", "Issued for construction"] },
          { key: SCHEDULE_DOC.sheet, cells: [SCHEDULE_DOC.sheet, SCHEDULE_DOC.title, SCHEDULE_DOC.rev, "18 Nov 2026", "Issued for construction"] },
          { key: "S-201", cells: ["S-201", "Foundation layout", "C01", "11 Nov 2026", "Issued for construction"] },
        ],
      },
    },
    {
      id: "sheet",
      tab: "A-101 C02.pdf",
      kind: "drawing",
      title: "A-101 Ground floor plan, Revision C02",
      meta: "Pennick Lane Community Hall · Scale 1:100 at A1",
      plan: PLAN,
      lines: [
        { text: "Notes", h: true },
        { text: "1. All dimensions are in millimetres.", key: "mm" },
        { text: "2. DO NOT SCALE from this drawing. Use figured dimensions only.", key: "noscale" },
        { text: "3. Main corridor: 1800 clear between finishes.", key: "fig" },
        { text: "4. Door numbers refer to the door schedule.", key: "ref" },
        { text: "5. C02: store layout revised.", key: "c02" },
      ],
      chips: { label: "Door tags on this sheet", items: DOORS_320.map((d) => ({ key: d.tag, text: d.tag })) },
    },
    {
      id: "schedule",
      tab: `${SCHEDULE_DOC.sheet} ${SCHEDULE_DOC.rev}.csv`,
      kind: "sheet",
      title: `${SCHEDULE_DOC.sheet} ${SCHEDULE_DOC.title}, Revision ${SCHEDULE_DOC.rev}`,
      meta: "Exported 18 Nov 2026 from the model at A-101 Revision C01",
      table: {
        columns: ["Door", "Room", "Type", "Leaf width (mm)", "Fire rating"],
        rows: SCHEDULE_ROWS_320,
      },
      tail: [
        { text: "Extract: full schedule and specification apply.", key: "extract", quiet: true },
        { text: "Confirm structural openings on site before manufacture.", key: "site", quiet: true },
      ],
    },
  ],
  steps: [
    {
      id: "export",
      label: "The issued PDF",
      title: "What should go in?",
      task: "Your colleague first tried to upload the .dwg straight into {{tool}}. What should they give it instead?",
      view: "folder",
      choose: {
        stem: "What should they give it?",
        options: [
          { text: "The .dwg file: it holds every line and number in the drawing.", why: "No maker says its tool reads DWG. It may not open, or open as noise, and you may still get a confident answer." },
          { text: "The issued sheet as a PDF, and the door schedule as a CSV.", right: true, why: "The issued PDF is the sheet as the designer released it, and it can read the words on it. A CSV is a table it can read row by row. Check the revision of each." },
          { text: "A phone photo of the printed sheet, taken on site this morning.", why: "A photo has no reliable scale and can cut off the notes. Use the issued PDF. If you only have the DWG, ask the sender for it." },
        ],
      },
    },
    {
      id: "rev",
      label: "Check the revision",
      title: "It read C01. Is that current?",
      task: "The answer says it read A-101 at Revision C01. Click the line in the drawing register that settles whether that is the current sheet.",
      view: "register",
      pick: { doc: "register", right: ["A-101"], hint: "Find sheet A-101 and its current revision." },
      found: "Right: A-101 is at C02 now.",
      missed: "It was the A-101 line: the current revision is C02.",
      why: "Your colleague attached the old C01 sheet. Everything in the answer comes from a superseded drawing. Always ask which sheets and revisions it read, and check them against the register.",
    },
    {
      id: "count",
      label: "Count from the schedule",
      title: "It counted 13 from the picture.",
      task: "Never take a count from the picture. The current sheet has door tags D01 to D17. Click the tag that is not in the door schedule.",
      view: "sheet",
      pick: { doc: "sheet", right: [OMITTED_AT_C01], hint: "Go down the schedule in order, then find the tag on the sheet it skips." },
      found: "Found it: D09 is not in the schedule.",
      missed: "It was D09, the second store door, off the corridor.",
      why: "There are 17 doors at C02. The answer counted 13 from the picture. The schedule has 16: A-601 was issued at C01, when D09 was held for a second store door, and that door was added at C02. Counts come from schedules, and the schedule must match the current sheet.",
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
      why: "The sheet says do not scale, and gives the corridor as 1800 clear. A size measured off a picture can be well out: this one was 300 mm short, and the floor finish would have been ordered short. Use figured dimensions, and ask the designer for any that are missing.",
    },
    {
      id: "sign",
      label: "Who signs it off",
      title: "What happens to the joinery order?",
      task: "You now know the answer used an old sheet, an out-of-date schedule, a picture count and a scaled size. What do you do?",
      view: "schedule",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Send the answer's figures: 13 doors and a 1,500 mm corridor.", why: "Both came from a superseded sheet, one by counting a picture and one by measuring it. Neither should leave the office." },
          { text: "Order 16 doors from the schedule, since schedules are safe for counts.", why: "Counts do come from schedules, but A-601 is still at C01 and misses D09, the new store door. An out-of-date schedule is still wrong." },
          { text: "Hold the order, raise an RFI for A-601 reissued at C02, then check every row.", right: true, why: "The designer owns the drawings and schedules, and an RFI puts the query on record. When A-601 comes back at C02, check every row against A-101, not only D09, then order from it." },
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
  keyCards: [6],
  promise: "Get the right information out of a drawing with your AI, without trusting it to count from a picture or measure.",
  shuffleOptions: true,
  passMark: 4,
  /* The practice company and its recent chats, to match the job. Invented:
   * a web search finds no UK company or hall of these names. The company
   * is the contractor, since it places the orders. */
  sim: { company: "Quenby Tolland Construction", recents: ["Pennick Lane RFI log", "Steel delivery dates", "Toolbox talk on ladders", "Snag list for the hall"] },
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
      eyebrow: "Learn · the issued PDF",
      heading: "No maker says its tool reads CAD files. Use the issued PDF.",
      lead: "In December 2026 we read what Microsoft, OpenAI, Anthropic and Google publish about files in their tools. None says its tool reads DWG, DXF, RVT, IFC, STEP or STL. A file that uploads may still not be understood.",
      cards: [
        { title: "The issued sheet as a PDF", tag: "For reading", body: "Use the PDF the designer issued, one sheet or a small set. It can read the title block, the notes and the labels. If you only have a DWG, ask the sender for the issued PDF." },
        { title: "The schedule as a CSV", tag: "For counts", body: "Ask for door, room or steel schedules as CSV. A table is the safe route for counts and checks. Claude reads Excel files only with code execution and file creation turned on, so CSV is simpler." },
        { title: "One detail as an image", tag: "For a close look", body: "Crop one detail from the issued PDF to a PNG and zoom in. A picture has no reliable scale, so it is for reading, not measuring." },
        { title: "The right revision", tag: "Before anything else", body: "Check the revision of every file against the drawing register. An old sheet looks just like the new one." },
      ],
      note: "If your company has connected your CAD software to your AI tool, ask your manager or IT team how it is set up. Autodesk's Revit server is a technical preview: start read-only, and ask IT first. Our advice: work on a copy of the model.",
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
          body: "One test, not a rule. AECFoundry, a software company, with a researcher from UNSW, tested AI models on 120 floor plans. The best scored 0.39 for doors and 0.34 for windows on exact match: the count was exactly right on 39 and 34 per cent of plans. Count from the schedule.",
          sources: [{ label: "AECV-Bench, AECFoundry and UNSW, January 2026", href: "https://arxiv.org/abs/2601.04819" }],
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
        { title: "Compare, do not count", tag: "Sheet against schedule", body: "\"List any door tags on the sheet that are not in the schedule.\" Use its list as a start, then tick every tag off yourself. A gap between the two is a query for the designer." },
        { title: "Do not scale", tag: "Before it guesses", tint: "warn", body: "\"Do not measure from the drawing. If a size is not written on it, say so.\" Then ask the designer." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · three more jobs",
      heading: "Three more jobs it can start for you.",
      lead: "Each one saves you the first draft. You still check what comes back.",
      cards: [
        { title: "Compare two revisions", tag: "C01 against C02", tint: "warn", body: "Give it both issued PDFs and ask what changed. It can list the clouded changes, but it can miss a change nobody clouded. Read the revision notes, and check every item you order from." },
        { title: "Draft an RFI", tag: "Request for information", body: "Give it the sheet, the revision and what does not match. Ask for a short RFI that quotes both. You check it, then send it the usual way." },
        { title: "Spec against schedule", tag: "Do they agree?", body: "Give it the specification clause and the schedule as a CSV. Ask for every row that does not match, quoting both. Then check each one yourself." },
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
        { title: "Trust it with", tint: "ok", body: "Reading notes, title blocks and revisions. Explaining a detail in plain words. Checking a schedule for blanks and duplicates. A first draft of an RFI." },
        { title: "Never trust it with", tint: "crit", body: "A count from the picture. Any size measured off a sheet. A calculation, or a sign-off. A CAD file it says it has read." },
        { title: "Who signs it off", tint: "I", body: "The designer, for the drawings and schedules. You, for what you checked and queried: use its list as a start, then tick every tag off yourself. Calculations: approved software and a competent checker." },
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
          options: ["The .dwg, since it holds every note on the sheet.", "The issued PDF of A-201, asked for from the client.", "A screenshot of the whole model, zoomed right out."],
          answer: 1,
          why: "No maker says its tool reads DWG. Ask the client for the issued PDF of A-201, so it can read the notes, and check its revision.",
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
          scenario: "It lists \"A-102 Rev C01\" as the sheet it read. The register says A-102 is now at C03.",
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
