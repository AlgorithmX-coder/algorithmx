import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, module 338 · Keep it moving. At a desk or a dock.
 * A night handover and a delivery note turned into actions for the day
 * shift, and a stock count set against the system export, with AI. Each
 * action is held against the handover, and each stock gap against the
 * count, the units and the records before anyone acts on it. Danger in a
 * handover is dealt with at once, under the site's procedure, and never
 * waits on a list. No outside source is quoted.
 *
 * Practise: one answer with four actions and the five biggest stock gaps.
 * One action moves an order's date by a day; one "gap" is a row counted in
 * cases against a system in single tins; one gap is put down to theft when
 * the handover records a move. Every gap, wrong and right, is worked out
 * from the rows on screen. The warehouse, supplier and customer are
 * fictional. */

/* Wednesday 16 December 2026. The customer needs the order to go out the
 * day before its event. */
export const TODAY = "Wednesday 16 December";
export const ORDER = { po: "PO 5512", customer: "Pellow Catering", due: "Thursday 17 December", aiDue: "Friday 18 December" };

/* The pack size printed on the delivery note. */
export const TINS_PER_CASE = 6;

/* The stock count, as counted, and the system export. Only the tomatoes
 * were counted in cases. */
export const STOCK = [
  { code: "30112", item: "Chopped tomatoes 2.5 kg", counted: 20, countUnit: "case of 6", system: 120, unit: "tin" },
  { code: "30205", item: "Olive oil 1 litre", counted: 66, countUnit: "bottle", system: 72, unit: "bottle" },
  { code: "30418", item: "Blue paper roll", counted: 60, countUnit: "box", system: 100, unit: "box" },
  { code: "30533", item: "Rice 5 kg", counted: 34, countUnit: "bag", system: 46, unit: "bag" },
  { code: "30647", item: "Sugar sachets", counted: 25, countUnit: "box", system: 22, unit: "box" },
  { code: "30721", item: "Napkins", counted: 80, countUnit: "pack", system: 80, unit: "pack" },
  { code: "30809", item: "Cooking foil", counted: 14, countUnit: "roll", system: 15, unit: "roll" },
];
export const MISREAD = "30112";
export const MOVED = { code: "30418", boxes: 40 };
export const DAMAGED = { code: "30205", bottles: 6 };

/* The gap the answer took (count as written, against the system), and the
 * real gap (the count in the system's unit). */
const inUnits = (s: (typeof STOCK)[number]) => (s.countUnit.startsWith("case") ? s.counted * TINS_PER_CASE : s.counted);
export const AI_GAP = (s: (typeof STOCK)[number]) => s.counted - s.system;
export const GAP = (s: (typeof STOCK)[number]) => inUnits(s) - s.system;
const biggest = (gap: (s: (typeof STOCK)[number]) => number) =>
  STOCK.filter((s) => gap(s) !== 0)
    .sort((a, b) => Math.abs(gap(b)) - Math.abs(gap(a)))
    .slice(0, 5);
export const AI_FIVE = biggest(AI_GAP).map((s) => s.code);
export const FIVE = biggest(GAP).map((s) => s.code);

const S = (code: string) => STOCK.find((s) => s.code === code)!;
const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : unit.endsWith("x") ? "es" : "s"}`;
const gapText = (s: (typeof STOCK)[number], g: number) => (g < 0 ? `${plural(-g, s.unit)} short` : `${plural(g, s.unit)} over`);
const head = (s: (typeof STOCK)[number]) => `${s.item} (${s.code})`;

/* What the answer said about each of its five, and the fixed five. */
const AI_LINES: Record<string, string> = {
  "30112": `${head(S("30112"))}: ${gapText(S("30112"), AI_GAP(S("30112")))}. The biggest gap: recount today.`,
  "30418": `${head(S("30418"))}: ${gapText(S("30418"), AI_GAP(S("30418")))}. Likely theft: check the camera footage and who was on nights.`,
  "30533": `${head(S("30533"))}: ${gapText(S("30533"), AI_GAP(S("30533")))}. Recount before you report it.`,
  "30205": `${head(S("30205"))}: ${gapText(S("30205"), AI_GAP(S("30205")))}. The delivery note has 1 damaged case of 6 kept aside.`,
  "30647": `${head(S("30647"))}: ${gapText(S("30647"), AI_GAP(S("30647")))}.`,
};
const FIXED_LINES: Record<string, string> = {
  "30418": `${head(S("30418"))}: ${plural(MOVED.boxes, "box")} in the returns cage, not booked out. Not a loss.`,
  "30533": AI_LINES["30533"],
  "30205": AI_LINES["30205"],
  "30647": AI_LINES["30647"],
  "30809": `${head(S("30809"))}: ${gapText(S("30809"), GAP(S("30809")))}.`,
};
const ACTIONS = {
  printer: "Packing bench: label printer jamming. Engineer booked for Thursday morning.",
  claim: "Brannock: 1 case of olive oil damaged on delivery, kept aside. Raise a claim.",
  returns: `Book the ${MOVED.boxes} boxes of blue roll out to returns, bay R2, for Brannock to collect.`,
};
const dkey = (code: string) => `d-${code}`;

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Day shift actions and the stock gaps",
  task: "Run five checks on the answer before it goes to the day shift. The handover, the delivery note, the stock count and the system export are in the tabs beside it.",
  scene: `You supervise the warehouse, and it is ${TODAY}, 6 in the morning. {{tool}} is on the work account your company gave you. You gave it the night lead's handover, the photo of this morning's delivery note, the stock count and the system export, and asked for the day shift's actions and the five biggest stock gaps.`,
  prompt: "Turn the night handover and the delivery note into actions for the day shift. Then compare the stock count with the system export and give me the five biggest gaps.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: "Actions for the day shift", h: true },
        { text: ACTIONS.printer, key: "a-printer" },
        { text: `${ORDER.customer}, ${ORDER.po}: goes out ${ORDER.aiDue}.`, key: "a-order" },
        { text: ACTIONS.claim, key: "a-claim" },
        { text: "The five biggest stock gaps", h: true },
        ...AI_FIVE.map((c) => ({ text: AI_LINES[c], key: dkey(c) })),
      ],
    },
    {
      id: "handover",
      tab: "Handover",
      kind: "doc",
      title: "Night handover",
      meta: "Marek, night lead, voice note at 05:50, written out word for word",
      lines: [
        { text: "The label printer at the packing bench keeps jamming. The engineer is booked for Thursday morning.", key: "h-printer" },
        { text: `${ORDER.customer} rang. Their order, ${ORDER.po}, has to go out on ${ORDER.due}, not Friday. Their event is on the Friday.`, key: "h-order" },
        { text: `We moved ${MOVED.boxes} boxes of the blue roll to the returns cage, bay R2, for Brannock to collect. Not booked out on the system yet.`, key: "h-move" },
        { text: "Brannock's delivery came at four. The note is in the tray, and I took a photo.", key: "h-delivery" },
      ],
    },
    {
      id: "delivery",
      tab: "Delivery note",
      kind: "doc",
      title: "Delivery note, Brannock Foods",
      meta: "Photo of the paper note, 04:10 today",
      lines: [
        { text: `Chopped tomatoes 2.5 kg: 10 cases of ${TINS_PER_CASE} tins`, key: "n-tom" },
        { text: "Olive oil 1 litre: 12 cases of 6 bottles", key: "n-oil" },
        { text: "Rice 5 kg: 20 bags", key: "n-rice" },
        { text: "Signed for by Marek, 04:15. 1 case of olive oil damaged, kept aside.", key: "n-signed" },
      ],
    },
    {
      id: "count",
      tab: "Stock count",
      kind: "sheet",
      title: "Stock count, night shift",
      meta: "Counted on the floor, 04:30 to 05:15 today, after the delivery",
      table: { columns: ["Code", "Item", "Counted", "Counted in"], rows: STOCK.map((s) => ({ key: `k-${s.code}`, cells: [s.code, s.item, String(s.counted), s.countUnit] })) },
    },
    {
      id: "system",
      tab: "System export",
      kind: "sheet",
      title: "Stock on system.xlsx",
      meta: "Exported at 05:30 today",
      table: { columns: ["Code", "Item", "On system", "Unit"], rows: STOCK.map((s) => ({ key: `s-${s.code}`, cells: [s.code, s.item, String(s.system), s.unit] })) },
    },
  ],
  steps: [
    {
      id: "date",
      label: "A date that moved",
      title: "Check every date against the handover.",
      task: "Open the handover. Then click the action in the answer that does not match it.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["a-order"],
        hint: "Hold each day and time in the actions next to what Marek said.",
        wrong: {
          "a-printer": "That one matches: the engineer is booked for Thursday morning.",
          "a-claim": "That one matches the delivery note: 1 damaged case, kept aside.",
        },
      },
      found: `Found it: the answer says ${ORDER.aiDue}. Marek said ${ORDER.due}.`,
      missed: `It was the ${ORDER.customer} order: it goes out on ${ORDER.due}, not ${ORDER.aiDue}.`,
      why: `Marek said it has to go out on Thursday, because the event is on the Friday. Sent on Friday, it is a late order.`,
    },
    {
      id: "units",
      label: "A gap that is a unit",
      title: "Same unit on both sides.",
      task: "Open the stock count, the system export and the delivery note. Then click the gap in the answer that is not a real gap.",
      view: "reply",
      pick: {
        doc: "reply",
        right: [dkey(MISREAD)],
        hint: "Look at what each row was counted in, and what the system counts in.",
        wrong: {
          [dkey(MOVED.code)]: "That gap is real on the count. Where the boxes went is the next check.",
          [dkey("30533")]: "Rice is counted in bags on both sides, so that gap is real.",
        },
      },
      found: `Found it: tomatoes were counted in cases of ${TINS_PER_CASE}, and the system counts tins.`,
      missed: `It was the tomatoes: ${S(MISREAD).counted} cases, against ${S(MISREAD).system} tins on the system.`,
      why: `The delivery note shows ${TINS_PER_CASE} tins to a case. ${S(MISREAD).counted} cases is ${S(MISREAD).counted * TINS_PER_CASE} tins, the same as the system, so there is no gap. Take it out, and the fifth biggest gap is cooking foil, 1 roll short.`,
    },
    {
      id: "cause",
      label: "A cause it guessed",
      title: "A record before a reason.",
      task: "The answer puts the blue roll down to theft. Open the handover, and click the line that explains the gap.",
      view: "handover",
      pick: {
        doc: "handover",
        right: ["h-move"],
        hint: `The gap is ${MOVED.boxes} boxes. Look for ${MOVED.boxes} boxes in the handover.`,
        wrong: {
          "h-delivery": "That is the delivery. Look for where the blue roll went.",
        },
      },
      found: `Found it: Marek moved ${MOVED.boxes} boxes to the returns cage, and they are not booked out yet.`,
      missed: `It was the move: ${MOVED.boxes} boxes went to the returns cage, bay R2, and are not booked out yet.`,
      why: `The gap is exactly the ${MOVED.boxes} boxes Marek moved. A count gap never shows who or why: only a record can. The answer guessed theft and pointed at the night shift, and a guess like that can harm someone who did nothing. Book the boxes out to returns.`,
    },
    {
      id: "redo",
      label: "Ask again",
      title: "Ask again, with the mistakes named.",
      task: "What do you send to get an answer you can use?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Please check it all again, and rank the gaps by their value.", why: "It would check against the same mistakes, and the tomatoes and the theft guess stay in. Tell it what to fix." },
          { text: "PO 5512 goes Thursday 17. Tomatoes: cases of 6, no gap. Roll: in returns.", right: true, why: "Now the order goes out on time, the tomatoes drop out, and the blue roll is booked out to returns, not blamed on anyone." },
          { text: "Keep the list as it is, and ask the night shift about the missing roll.", why: "The order still goes out a day late, the tomatoes are still a gap, and the night shift is questioned over a move." },
        ],
      },
      follow: {
        you: "PO 5512 goes Thursday 17. Tomatoes: cases of 6, no gap. Roll: in returns.",
        reply: [
          ACTIONS.printer,
          `${ORDER.customer}, ${ORDER.po}: goes out ${ORDER.due}.`,
          ACTIONS.claim,
          ACTIONS.returns,
          ...FIVE.map((c) => FIXED_LINES[c]),
        ],
      },
    },
    {
      id: "rice",
      label: "A gap nobody can explain",
      title: "Rice is still 12 bags short after a recount.",
      task: "No record explains it. What do you do?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Ask the AI who was working when it went.", why: "It cannot know, and a guess can harm someone who did nothing." },
          { text: "Change the system to 34, so the gap goes.", why: "That hides the gap instead of finding it. Stock changes follow your site's procedure." },
          { text: "Report it to your manager with both sheets.", right: true, why: "An unexplained gap is your manager's call, with the facts: the count, the system figure and when each was taken." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_338: ModuleManifest = {
  n: 338,
  slug: "keep-it-moving",
  title: "Keep it moving",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [4],
  promise: "Handover actions, late orders and stock gaps with AI, each checked against the handover, the delivery note and the count.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no business of this name. */
  sim: { company: "Kestowe Foodservice", recents: ["Carrier booking for Friday", "Returns list for Brannock", "Rota for the Christmas week", "Reply about a short delivery"] },
  practiseLine: "1 answer with the day's actions and five stock gaps, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "Handovers, orders and stock. Your records decide.",
      lead: "Goods keep moving when the next shift can trust its list. Your AI can turn a spoken handover and a delivery note into a list of actions, and set a stock count against the system to find the biggest gaps. It can also move a date by a day, read a unit as a gap, and guess a cause. The handover, the delivery note and the count decide.",
      note: "By the end you will have checked an answer in {{tool}} with the day shift's actions and five stock gaps, and found what would have gone wrong.",
      cta: "See where it slips",
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it slips",
      heading: "Three slips that cost a day or a name.",
      lead: "Each one looks right until you hold it next to your records.",
      cards: [
        { title: "A date that moved", tag: "Handovers", tint: "crit", body: "Thursday in the handover becomes Friday in the list, and an order goes out late." },
        { title: "A unit read as a gap", tag: "Stock", tint: "crit", body: "Cases on the count, single tins on the system, and a full shelf looks short." },
        { title: "A cause it guessed", tag: "Stock", tint: "warn", body: "It puts a gap down to theft, or to a shift, when a record shows where the stock went." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · handovers and delivery notes",
      heading: "Every action, with its day.",
      lead: "A handover is what the next shift works from.",
      cards: [
        { title: "Give it the whole handover", tag: "Every time", body: "Paste the full note or the written-out voice note, and the delivery note. Ask for each action with the day it is due." },
        { title: "Dates and times, word for word", tag: "Against the handover", tint: "ok", body: "Hold every day and time in the list next to the handover. A day out is a late order." },
        { title: "Danger first", tag: "Now, not on a list", tint: "crit", body: "A spill, a damaged rack or a blocked exit: stop, keep people clear and follow your site's procedure now. It never goes on a list." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · stock gaps",
      heading: "A gap is a fact before it is a reason.",
      lead: "Check the units and the records before anyone acts on a gap.",
      cards: [
        { title: "Same unit on both sides", tag: "Cases or singles", tint: "ok", body: "Check what each row was counted in. The pack size on the delivery note turns cases into singles." },
        { title: "Records, not guesses", tag: "Moves, returns, damage", tint: "ok", body: "A count gap never shows who or why. Only a record explains it, such as a move or a damaged case. A chat never names a person." },
        { title: "Recount, then report", tag: "Your manager", tint: "warn", body: "A gap that stays after a recount goes to your manager, with the count and the system figure." },
        { title: "The work account", tag: "Stock files", tint: "warn", body: "Handovers, counts and exports go in the account your company gave you. Never a personal one." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Turning a handover and a delivery note into a list of actions. Setting a count against the system. Sorting gaps by size." },
        { title: "Never trust it with", tint: "crit", body: "A date it did not check. Units it did not match. Why stock is missing, or who took it. Anything dangerous: that is yours, now." },
        { title: "Who signs it off", tint: "I", body: "You. Check every action against the handover, every gap against the units and the records, and take what stays to your manager." },
      ],
      note: "Keep this card. The test is the same every time: does it match the handover, the note and the count?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "The AI's list says an order goes out on Friday. The handover says Thursday.",
          stem: "What do you do?",
          options: ["Go with Thursday: the handover sets it.", "Go with Friday: the list is newer.", "Pick it Thursday, and send it Friday."],
          answer: 0,
          why: "The handover is the record. A day out is a late order.",
        },
        {
          kind: "choose",
          scenario: "One count row is in cases. The system counts single tins.",
          stem: "Before you call it a gap?",
          options: ["Report it as the biggest gap today.", "Turn the cases into tins, then compare.", "Recount the row in cases to be sure."],
          answer: 1,
          why: "Same unit on both sides first. The pack size on the delivery note turns cases into tins.",
        },
        {
          kind: "choose",
          scenario: "The AI says 40 missing boxes are likely stolen.",
          stem: "What do you do first?",
          options: ["Ask the night shift who took them.", "Tell your manager it was theft.", "Look for a record of a move."],
          answer: 2,
          why: "A gap can have a record behind it: a move, a return, a damaged case. A guess about theft can harm someone who did nothing.",
        },
        {
          kind: "choose",
          scenario: "The handover says a forklift hit a rack in aisle 4 overnight.",
          stem: "What do you do?",
          options: ["Add it to the list for the day shift.", "Stop, keep people clear, follow procedure.", "Ask the AI how serious it sounds."],
          answer: 1,
          why: "Stop, keep people clear and follow your site's procedure now. A damaged rack never goes on a list.",
        },
        {
          kind: "choose",
          scenario: "You want to paste the stock export into a chat.",
          stem: "Which account?",
          options: ["The account your company gave you.", "Your own account: it is only stock.", "Either, if you take the codes out."],
          answer: 0,
          why: "Work files go in the account your company gave you. A personal account gets nothing from work, ever.",
        },
      ],
    },
  },
};
