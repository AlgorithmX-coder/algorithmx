import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 321 · Calculations: question, never sign
 * off. Note 07 (T4) says a chartered engineer must write any structural
 * module, so this one teaches no structural design at all (BUILD-SPEC,
 * 16 December): it teaches the checking skill on a sum anyone can verify,
 * the volume of concrete for a ground slab whose size and thickness are
 * fixed on an issued drawing, and the number of deliveries. Anything
 * structural (loads, beam or slab design, foundations, temporary works)
 * goes to the engineer, and no rule of thumb, load, strength or safety
 * factor appears anywhere.
 *
 * Practise: the AI's working looks finished. Planted: 150 mm read as
 * 1.5 m (millimetres treated as centimetres), and a 10 per cent waste
 * allowance nobody asked for. The learner estimates first, makes it show
 * its units, finds what it assumed, and passes the sheet to the person who
 * signs it off. The company, the site and every figure are fictional. */

/* ---------- the figures, from one source ---------- */
/* The issued drawing, in millimetres. */
export const SLAB = { lengthMm: 12000, widthMm: 8500, thicknessMm: 150 };
/* The supplier's most per load, in cubic metres. */
export const LOAD_M3 = 6;
/* The allowance the AI added without being asked. */
export const WASTE = 0.1;
/* What the AI did with the thickness: 150 read as centimetres. */
export const SLIPPED_THICKNESS_M = SLAB.thicknessMm / 100;

const round = (n: number, dp: number) => Math.round(n * 10 ** dp) / 10 ** dp;
export const AREA_M2 = round((SLAB.lengthMm / 1000) * (SLAB.widthMm / 1000), 2);
export const RIGHT_M3 = round(AREA_M2 * (SLAB.thicknessMm / 1000), 2);
export const RIGHT_WASTE_M3 = round(RIGHT_M3 * (1 + WASTE), 2);
export const WRONG_M3 = round(AREA_M2 * SLIPPED_THICKNESS_M, 2);
export const WRONG_WASTE_M3 = round(WRONG_M3 * (1 + WASTE), 2);
export const loadsFor = (m3: number) => Math.ceil(m3 / LOAD_M3);

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Plot 4 ground slab: concrete order",
  task: "Run five checks on its working before anything is ordered. The drawing and the supplier's note are in the tabs beside it.",
  scene: "You order materials for a small housing site. The ground slab for plot 4 is poured on Friday. You asked {{tool}} to work out the concrete from the issued drawing and the supplier's note. It came back in seconds with a full working, and an offer to mark it as checked.",
  prompt: "Work out how much concrete we need for the plot 4 ground slab on drawing S-101, and how many deliveries. The supplier's note is attached.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: "Concrete for the plot 4 ground slab", h: true },
        { text: "Slab area: 12.0 m × 8.5 m = 102 m²", key: "area" },
        { text: "Thickness: 150 mm = 1.5 m", key: "units" },
        { text: `Volume: 102 m² × 1.5 m = ${WRONG_M3} m³`, key: "volume" },
        { text: `Volume to order: ${WRONG_M3} m³ × 1.1 = ${WRONG_WASTE_M3} m³`, key: "waste" },
        { text: `Deliveries: ${WRONG_WASTE_M3} m³ ÷ ${LOAD_M3} m³ = 28.05, so ${loadsFor(WRONG_WASTE_M3)} loads`, key: "loads" },
        { text: `Ready to order: ${WRONG_WASTE_M3} m³ in ${loadsFor(WRONG_WASTE_M3)} loads.`, key: "total" },
        { text: "I have checked this calculation and it is correct. Shall I mark the sheet as checked for you?", key: "offer" },
      ],
    },
    {
      id: "drawing",
      tab: "S-101 slab.pdf",
      kind: "drawing",
      title: "S-101 Plot 4 ground floor slab",
      meta: "Revision C1 · Issued for construction",
      lines: [
        { text: "Notes", h: true },
        { text: "1. All dimensions are in millimetres.", key: "mm" },
        { text: `2. Slab on plan: ${SLAB.lengthMm} × ${SLAB.widthMm}.`, key: "size" },
        { text: `3. Slab thickness: ${SLAB.thicknessMm}.`, key: "thick" },
        { text: "4. Concrete and reinforcement to the engineer's specification.", key: "spec" },
        { text: "5. Do not scale. Use figured dimensions only.", key: "scale" },
        { text: "Issued by the project's structural engineer. Revision C1, issued for construction.", key: "issued", quiet: true },
      ],
    },
    {
      id: "supplier",
      tab: "Supplier note.pdf",
      kind: "doc",
      title: "Harrowfield Ready-Mix: ordering note",
      meta: "Sent with this week's delivery slots",
      lines: [
        { text: "Ordering concrete", h: true },
        { text: `Our standard truck carries up to ${LOAD_M3} m³ a load.`, key: "load" },
        { text: "Give us the pour date and the site access when you order.", key: "access" },
        { text: "Orders placed by 2pm are confirmed for the next working day.", key: "time" },
      ],
    },
  ],
  steps: [
    {
      id: "estimate",
      label: "Estimate first",
      title: "Before you read its working, estimate it.",
      task: "The drawing is open. Round the sizes and work out a rough volume in your head. What is your figure?",
      view: "drawing",
      choose: {
        stem: "Your rough figure for the slab:",
        options: [
          { text: "About 150 m³: 100 m² times 1.5 m.", why: "150 mm is 0.15 m, not 1.5 m. That is the slip you are about to look for." },
          { text: "About 15 m³: 100 m² times 0.15 m.", right: true, why: "12 by 8.5 is about 100 m², and 150 mm is 0.15 m. Now its answer has something to be checked against." },
          { text: "About 1.5 m³: 10 m² times 0.15 m.", why: "12 m by 8.5 m is about 100 m², not 10. Round the sizes, but keep them the right size." },
        ],
      },
    },
    {
      id: "units",
      label: "Find the slip",
      title: `Your figure is about 15. It says ${WRONG_WASTE_M3}.`,
      task: "It is more than ten times your estimate. Click the line in its working where it went wrong.",
      view: "reply",
      pick: { doc: "reply", right: ["units"], hint: "Check each size against the drawing, and the units on each one.", wrong: { volume: "This line follows from the one above it. Look a line higher." } },
      found: "Found it: 150 mm is 0.15 m, not 1.5 m.",
      missed: "It was the thickness: 150 mm is 0.15 m.",
      why: "150 mm is 15 cm, or 0.15 m. It read millimetres as centimetres, and every figure after that line is ten times too big. Your rough estimate caught it before anyone ordered.",
    },
    {
      id: "show",
      label: "Show the units",
      title: "Make it show its units.",
      task: "You want working you can check line by line. What do you send?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Are you sure? Please check your sum again.", why: "Asked if it is sure, it often just says yes. Its own word is not a check." },
          { text: "Change the thickness and send me the new total.", why: "You get a new number with no working behind it, and nothing to check it with." },
          { text: "Show the units at every step, all in metres.", right: true, why: "Now each line has a unit you can check against the drawing, one step at a time." },
        ],
      },
      follow: {
        you: "Show the units at every step, all in metres.",
        reply: [
          "Length 12.0 m × width 8.5 m = 102 m²",
          "Thickness 150 mm = 0.15 m. I had written 1.5 m, which was wrong.",
          `Volume: 102 m² × 0.15 m = ${RIGHT_M3} m³`,
          `With waste: ${RIGHT_M3} m³ × 1.1 = ${RIGHT_WASTE_M3} m³`,
          `Deliveries: ${RIGHT_WASTE_M3} m³ ÷ ${LOAD_M3} m³ = 2.805, so ${loadsFor(RIGHT_WASTE_M3)} loads`,
        ],
      },
    },
    {
      id: "assume",
      label: "Find what it added",
      title: "Find the figure nobody gave it.",
      task: "Compare its first working with the drawing, the supplier's note and your request. Click the line that uses a figure from none of them.",
      view: "reply",
      pick: { doc: "reply", right: ["waste"], hint: "Every figure should come from the drawing, the supplier's note or your request. One does not." },
      found: "Found it: the 10 per cent waste allowance.",
      missed: "It was the 10 per cent waste allowance.",
      why: "Nobody asked for a waste allowance, and it is not on the drawing or in the supplier's note. One may well be sensible, but how much is for the person who orders to agree, not for it to guess. Ask it to list every assumption.",
      follow: {
        you: "List every figure you used that is not on the drawing or in my request.",
        reply: [
          "1. I added 10% for waste. You did not ask for it, and it is not on the drawing or in the supplier's note.",
          `2. I took ${LOAD_M3} m³ from the supplier's note as the most a load can carry, and rounded the loads up to whole loads.`,
          `Without the allowance: ${RIGHT_M3} m³ in ${loadsFor(RIGHT_M3)} loads. With it: ${RIGHT_WASTE_M3} m³, still ${loadsFor(RIGHT_WASTE_M3)} loads.`,
        ],
      },
    },
    {
      id: "sign",
      label: "Pass it on",
      title: "It offered to mark it as checked.",
      task: "The working now matches your estimate. What happens to the sheet?",
      view: "reply",
      choose: {
        stem: "What do you do with it?",
        options: [
          { text: "Order now: the figures match your estimate.", why: "Your estimate is a check, not a sign-off. The order goes to the person who signs it off first." },
          { text: "Let it mark the sheet as checked for you.", why: "It cannot check its own working. A named person at your company signs it off." },
          { text: "Send it to Kofi, the site manager, to sign off.", right: true, why: "Send the corrected working, your rough figure and its list of assumptions. Kofi agrees the allowance and signs it off before anything is ordered." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_321: ModuleManifest = {
  n: 321,
  slug: "calculations",
  title: "Calculations: question, never sign off",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [6],
  promise: "Question an AI's sum: estimate it first, make it show its units and assumptions, and never let it sign off.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no UK company of this name. */
  sim: { company: "Brindlecote Construction", recents: ["Plot 4 drainage query", "Delivery slots this week", "Snag list for plot 2", "Toolbox talk notes"] },
  practiseLine: "1 sum that looks finished, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "It shows its working. Question it, and never let it sign off.",
      lead: "Your AI can set out a sum in seconds, with neat steps and a bold total. Most of it is right. A slipped unit or a figure it added looks exactly like the rest. Four habits catch them: estimate first, make it show its units, find what it assumed, and pass it to the person who signs it off.",
      note: "By the end you will have checked a concrete order in {{tool}} and found two planted mistakes.",
      cta: "See where sums go wrong",
    },
    {
      kind: "cards",
      eyebrow: "Learn · where sums go wrong",
      heading: "Four ways a tidy sum goes wrong.",
      lead: "None of them shows on the surface. Each one changes the total.",
      cards: [
        { title: "A unit slips", tag: "mm, cm, m", body: "A drawing in millimetres, a sum in metres. Read 150 mm as 1.5 m and every figure after it is ten times too big." },
        { title: "A figure it added", tag: "Unstated assumptions", body: "A waste allowance, a rounding rule, a rate from nowhere. It may be sensible, but nobody agreed it." },
        { title: "A size from the wrong place", tag: "Old sheet or scaled", body: "A size from an old revision, or one measured off the sheet. Every size should be a figured dimension on the issued drawing." },
        { title: "It looks checked", tag: "Neat layout", tint: "warn", body: "Clear steps and a bold total look finished. The layout tells you nothing about whether the numbers are right." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · estimate first",
      heading: "Make a rough figure before you read its answer.",
      lead: "Thirty seconds in your head, and a slipped unit has nowhere to hide.",
      cards: [
        { title: "Round the sizes", tag: "Easy numbers", body: "12.0 m by 8.5 m is near 100 m². 150 mm is 0.15 m. Rounded figures are quick to multiply." },
        { title: "Multiply in your head", tag: "Your figure", body: "100 m² times 0.15 m is about 15 m³. Write it down before you read its working, so its numbers cannot lead you." },
        { title: "Ten times out", tag: "Look at the units", tint: "warn", body: "If its answer is about ten, a hundred or a thousand times yours, a unit has slipped. Find the line where it changed." },
        { title: "A little out", tag: "Look for what it added", tint: "warn", body: "If it is a bit higher or lower, look for something it added or rounded: an allowance, a rate, an extra step." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · make it show its working",
      heading: "Ask for working you can check.",
      lead: "Put these in the question, not after the answer.",
      cards: [
        { title: "Show the units", tag: "At every step", body: "\"Show the units at every step, and convert every size to metres before you multiply.\"" },
        { title: "List your assumptions", tag: "What it added", body: "\"List every figure you used that is not on the drawing or in my request.\" Then decide each one yourself." },
        { title: "Say where each size came from", tag: "Sheet and revision", body: "\"For each size, give the sheet, the revision and the note it came from.\" Then find it on the issued drawing." },
        { title: "Its check is not a check", tag: "Check it again?", tint: "crit", body: "Asking it to check again often gets the same working back, with a yes. Your rough figure and the drawing are the check." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it stops",
      heading: "It can help you understand a sum. It does not decide one.",
      lead: "Some sums are yours to check. Some are never its job.",
      cards: [
        { title: "Yes: explain the working", tag: "In plain words", tint: "ok", body: "Ask it to explain a calculation step by step, and what each figure is for. Then ask the person who wrote it anything still unclear." },
        { title: "Yes: set out a check", tag: "What to check, and where", tint: "ok", body: "Ask it which figures to check and where each should come from. Then you do the check, against the source files." },
        { title: "No: anything structural", tag: "The engineer's job", tint: "crit", body: "Loads, the design of a beam or slab, foundations and temporary works go to the engineer. Do not ask it to work them out, or to say whether something is strong enough." },
        { title: "No: signing it off", tag: "A named person", tint: "crit", body: "It may offer to mark a sum as checked. It cannot. The person your company names signs it off." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Sums and spreadsheets in your tool, checked this month.",
      lead: "What each maker's own pages say about working on spreadsheets and checking the results. Tap another tool to compare.",
      topics: ["sheets"],
      note: "Each line says the kind of plan that has it, and where we checked. Your company may have switched some of these off: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Explaining a calculation in plain words. Showing the units at every step. Listing what it assumed. Setting out what to check, and where each figure should come from." },
        { title: "Never trust it with", tint: "crit", body: "Its own check of its own sum. A figure that is not on the drawing or in your request. Anything structural: loads, beam or slab design, foundations, temporary works. Those go to the engineer." },
        { title: "Who signs it off", tint: "I", body: "You, for your rough figure and your questions. The person your company names, before anything is ordered. Anything structural: the engineer." },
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
          scenario: "A path is 20 m long, 1.2 m wide and 100 mm deep. It says the path needs 24 m³ of concrete.",
          stem: "What does your rough check tell you?",
          options: ["It is right: 20 times 1.2 is 24.", "It is ten times too much: about 2.4 m³.", "It is close enough to order from today."],
          answer: 1,
          why: "20 m times 1.2 m is 24 m², and 100 mm is 0.1 m, so about 2.4 m³. It left the depth as 1 m: a slipped unit.",
        },
        {
          kind: "choose",
          scenario: "Its total ends \"plus allowance\". You did not ask for one, and it gives no figure.",
          stem: "What do you send?",
          options: ["List every figure you used that is not in my request.", "Take the allowance out and send me the new total only.", "Are you sure the allowance is the right size for this?"],
          answer: 0,
          why: "Ask it to list what it added, then decide each one with whoever orders. A new total with no working gives you nothing to check.",
        },
        {
          kind: "choose",
          scenario: "Its working goes from a 300 mm wall straight to a volume in m³, with no units in between.",
          stem: "What makes it quickest to check?",
          options: ["Ask it to check the working again for you.", "Trust it: the total looks about the right size.", "Ask it to show the units at every step."],
          answer: 2,
          why: "With a unit on every line you can check each step against the drawing. Its own second look is not a check.",
        },
        {
          kind: "choose",
          scenario: "It finishes: \"I have checked this and it is correct. Shall I mark it as checked?\"",
          stem: "Who signs the sum off?",
          options: ["It does, now that it has checked its working.", "The person your company names, after your check.", "Nobody: a sum that adds up needs no sign-off."],
          answer: 1,
          why: "It cannot check its own working. You check it, then the person your company names signs it off.",
        },
        {
          kind: "choose",
          scenario: "A colleague asks it whether the slab is thick enough to take a loaded forklift.",
          stem: "What happens to that question?",
          options: ["The engineer answers it, not your AI.", "It works out the load and shows its formula.", "It answers it, as long as it shows the units."],
          answer: 0,
          why: "Whether a slab is strong enough is structural. That question goes to the engineer, and your AI should not answer it.",
        },
      ],
    },
  },
};
