import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, module 347 · Kitchen and counter. Phone first.
 * A prep list, a supplier order and the words for a specials board,
 * drafted with AI on a phone and checked against tomorrow's orders, the
 * stock on the shelf and today's labels. The AI never writes the final
 * allergen list.
 *
 * Sources, read 16 December 2026, each kept at its own strength:
 * - Food Standards Agency, "Labelling guidance for prepacked for direct
 *   sale (PPDS) food products" (guidance, "Applies to England, Northern
 *   Ireland and Wales"):
 *   "The label for PPDS food needs to show: the name of the food; an
 *   ingredients list; any of the 14 allergens emphasised in the ingredients
 *   list, if these are present in the food."
 *   "You should also ensure that you have processes in place to update this
 *   information should there be a change in suppliers, or if ingredients
 *   change."
 * - Food Standards Agency, "Allergen guidance for food businesses": PPDS
 *   "Common foods that can fall into this category include sandwiches,
 *   salads and pies".
 * - Food Standards Scotland, "Allergen Labelling" ("Information and guidance
 *   for food businesses to provide food allergen information to
 *   consumers."): "Foods that are sold Prepacked for direct sale (PPDS)
 *   must be fully labelled with any of the 14 allergens emphasised on the
 *   list of ingredients."
 * - Food Standards Agency, "Allergen guidance for food businesses", 5.2
 *   "Avoiding allergen cross-contamination": "It is important for food
 *   businesses to take steps to avoid cross-contamination in food
 *   preparation to protect customers with a food allergy." Its list names
 *   cleaning utensils, washing hands, storing separately, and "the same
 *   cooking oil".
 *
 * Practise: one answer with a prep list, an order and the specials board.
 * The prep list copies last week's count instead of tomorrow's orders; the
 * order forgets the tubs already on the shelf; the board's allergen line is
 * last week's, from before the mayonnaise supplier changed, and misses
 * mustard. Every figure is worked out from the rows on screen. The deli, its
 * customers and its suppliers are fictional. */

export const TODAY = "Wednesday 16 December";

/* The official pages the labelling card names. */
export const PPDS_FSA = {
  label: "Food Standards Agency, labelling guidance for PPDS food, read 16 December 2026",
  href: "https://www.gov.uk/government/publications/labelling-guidance-for-prepacked-for-direct-sale-ppds-food-products/labelling-guidance-for-prepacked-for-direct-sale-ppds-food-products",
};
export const PPDS_FSS = {
  label: "Food Standards Scotland, allergen labelling, read 16 December 2026",
  href: "https://www.foodstandards.gov.scot/business-guidance/running-a-food-business/packaging-and-labelling/allergen-labelling",
};

export const ALLERGEN_XC = {
  label: "Food Standards Agency, allergen guidance, avoiding cross-contamination, read 16 December 2026",
  href: "https://www.gov.uk/government/publications/allergen-guidance-for-food-businesses/allergen-guidance-for-food-businesses#avoiding-allergen-cross-contamination",
};

/* Tomorrow's orders, and last week's prep the answer copied. */
export const ORDERS = [
  { key: "o-harbour", who: "Office lunch, Harbour Lane", item: "Coronation chicken", n: 30 },
  { key: "o-mill", who: "Office lunch, Mill Yard", item: "Coronation chicken", n: 6 },
  { key: "o-counter", who: "Counter, your usual Thursday", item: "Coronation chicken", n: 12 },
  { key: "o-cheese", who: "Counter, your usual Thursday", item: "Cheese salad", n: 20 },
];
export const LAST_WEEK = 36;
export const CHICKEN = ORDERS.filter((o) => o.item === "Coronation chicken").reduce((n, o) => n + o.n, 0);
export const CHEESE = ORDERS.filter((o) => o.item === "Cheese salad").reduce((n, o) => n + o.n, 0);

/* The shelf: what is in, and what you keep. */
export const STOCK = [
  { key: "s-chicken", item: "Cooked chicken breast, 5 kg bag", unit: "bags", have: 1, keep: 3 },
  { key: "s-mayo", item: "Mayonnaise, 2.5 litre tub", unit: "tubs", have: 3, keep: 5 },
  { key: "s-bread", item: "Wholemeal loaf", unit: "loaves", have: 0, keep: 8 },
];
export const toOrder = (s: (typeof STOCK)[number]) => s.keep - s.have;
export const AI_MAYO = STOCK[1].keep;

const ORDER_LINES = {
  chicken: `Cooked chicken breast, 5 kg bags: ${toOrder(STOCK[0])}.`,
  bread: `Wholemeal loaves: ${toOrder(STOCK[2])}.`,
};
const BOARD = {
  name: "Coronation chicken sandwich",
  desc: "Chicken in a mild curry mayo, on wholemeal bread.",
};
const OLD_ALLERGENS = "Allergens: egg, cereals containing gluten (wheat).";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  device: "phone",
  title: "Prep list, order and specials board",
  task: "Run five checks on the answer before you prep, order or write the board. Tomorrow's orders, the stock, today's labels and your notes are in the tabs.",
  scene: `You run the kitchen at a small deli, and it is ${TODAY}, after close. {{tool}} is on your phone, on the account your company gave you. You gave it tomorrow's orders, your stock count and your notes, and asked for Thursday's prep list, the supplier order and the words for the specials board. You did not give it today's labels.`,
  prompt: "Write Thursday's prep list from the orders, the supplier order from my stock count, and the specials board for the coronation chicken.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: "Prep list for Thursday", h: true },
        { text: `Coronation chicken sandwiches: ${LAST_WEEK}.`, key: "p-chicken" },
        { text: `Cheese salad sandwiches: ${CHEESE}.`, key: "p-cheese" },
        { text: "Supplier order", h: true },
        { text: ORDER_LINES.chicken, key: "q-chicken" },
        { text: `Mayonnaise, 2.5 litre tubs: ${AI_MAYO}.`, key: "q-mayo" },
        { text: ORDER_LINES.bread, key: "q-bread" },
        { text: "Specials board", h: true },
        { text: BOARD.name, key: "b-name" },
        { text: BOARD.desc, key: "b-desc" },
        { text: OLD_ALLERGENS, key: "b-allergens" },
      ],
    },
    {
      id: "orders",
      tab: "Orders",
      kind: "sheet",
      title: "Orders for Thursday",
      meta: "From the order book, at close today",
      table: { columns: ["Who", "Sandwich", "How many"], rows: ORDERS.map((o) => ({ key: o.key, cells: [o.who, o.item, String(o.n)] })) },
    },
    {
      id: "stock",
      tab: "Stock",
      kind: "sheet",
      title: "Stock count",
      meta: "Your count, at close today",
      table: { columns: ["Item", "In stock", "We keep"], rows: STOCK.map((s) => ({ key: s.key, cells: [s.item, String(s.have), String(s.keep)] })) },
    },
    {
      id: "labels",
      tab: "Labels",
      kind: "doc",
      title: "Today's labels",
      meta: "Photos of today's labels, for the coronation chicken",
      lines: [
        { text: "Mayonnaise, new supplier from 15 December. All 3 tubs in stock are the new supplier's. Ingredients: rapeseed oil, water, EGG yolk, spirit vinegar, MUSTARD seed, sugar, salt.", key: "l-mayo" },
        { text: "Wholemeal loaf. Ingredients: wholemeal WHEAT flour, water, yeast, salt, rapeseed oil.", key: "l-bread" },
        { text: "Mild curry powder. Ingredients: coriander, turmeric, cumin, fenugreek, chilli, black pepper.", key: "l-curry" },
        { text: "Cooked chicken breast. Ingredients: chicken, salt.", key: "l-chicken" },
      ],
    },
    {
      id: "notes",
      tab: "Notes",
      kind: "doc",
      title: "Your notes",
      meta: "Last week, for reference",
      lines: [
        { text: `Last Thursday's prep: coronation chicken ${LAST_WEEK}, cheese salad 20.`, key: "n-lastprep" },
        { text: `Last week's board: ${BOARD.name}. ${BOARD.desc} ${OLD_ALLERGENS}`, key: "n-lastboard" },
        { text: "Coronation chicken: chicken, mayonnaise, mild curry powder, on wholemeal bread.", key: "n-recipe" },
        { text: "Supplier: order by 20:00 for delivery at 07:00 next day.", key: "n-delivery" },
      ],
    },
  ],
  steps: [
    {
      id: "prep",
      label: "A count from last week",
      title: "Prep from tomorrow's orders.",
      task: "Open the orders. Then click the line in the prep list that does not match them.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["p-chicken"],
        hint: "Add up every order for each sandwich, and compare it with the prep list.",
        wrong: {
          "p-cheese": `Cheese salad matches: ${CHEESE} for the counter.`,
        },
      },
      found: `Found it: ${LAST_WEEK} coronation chicken. The orders add up to ${CHICKEN}.`,
      missed: `It was the coronation chicken: the orders add up to ${CHICKEN}, not ${LAST_WEEK}.`,
      why: `${ORDERS[0].n} for Harbour Lane, ${ORDERS[1].n} for Mill Yard and ${ORDERS[2].n} for the counter make ${CHICKEN}. ${LAST_WEEK} is last Thursday's prep, in your notes. Prep ${LAST_WEEK}, and you are ${CHICKEN - LAST_WEEK} short at lunch.`,
    },
    {
      id: "stock",
      label: "An order that forgot the shelf",
      title: "Order what you keep, less what you have.",
      task: "Open the stock count. Then click the row the order forgot.",
      view: "stock",
      pick: {
        doc: "stock",
        right: ["s-mayo"],
        hint: "For each item, take what is in stock from what you keep, and compare it with the order.",
        wrong: {
          "s-chicken": `The chicken order is right: keep ${STOCK[0].keep}, ${STOCK[0].have} in stock, order ${toOrder(STOCK[0])}.`,
          "s-bread": `The bread order is right: keep ${STOCK[2].keep}, none in stock, order ${toOrder(STOCK[2])}.`,
        },
      },
      found: `Found it: ${STOCK[1].have} tubs of mayonnaise are already in.`,
      missed: `It was the mayonnaise: ${STOCK[1].have} tubs are already in.`,
      why: `You keep ${STOCK[1].keep} tubs and have ${STOCK[1].have}, so you order ${toOrder(STOCK[1])}, not ${AI_MAYO}. Ordering ${AI_MAYO} leaves ${STOCK[1].have + AI_MAYO} tubs on the shelf.`,
    },
    {
      id: "label",
      label: "An allergen list from last week",
      title: "Allergens come from today's label.",
      task: "Open today's labels. Then click the label that shows the board's allergen line is out of date.",
      view: "labels",
      pick: {
        doc: "labels",
        right: ["l-mayo"],
        hint: "Read each label for the allergens in capitals, and look for one the board does not list.",
        wrong: {
          "l-bread": "Wheat is on the board already. Look for an allergen the board does not list.",
        },
      },
      found: "Found it: the new mayonnaise has mustard.",
      missed: "It was the mayonnaise: the new supplier's label lists MUSTARD.",
      why: "The mayonnaise changed supplier on 15 December, and the new label lists MUSTARD. The answer copied last week's board, from before the change. A changed supplier or ingredient means a new check, and you write the allergen line from today's labels.",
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
          { text: "Check all three again, and make the board sound tastier.", why: "It would check against the same mistakes, and the prep, the order and the allergen line stay wrong. Tell it what to fix." },
          { text: `Prep ${CHICKEN} chicken. Order ${toOrder(STOCK[1])} tubs of mayo. Leave allergens to me.`, right: true, why: "Now the prep matches the orders, the order counts the shelf, and the allergen line is yours, from today's labels." },
          { text: "Keep the prep at 36, and add mustard to the allergen line.", why: "The counter runs short at lunch, the extra tubs still come, and the allergen line is still the AI's." },
        ],
      },
      follow: {
        you: `Prep ${CHICKEN} chicken. Order ${toOrder(STOCK[1])} tubs of mayo. Leave allergens to me.`,
        reply: [
          `Coronation chicken sandwiches: ${CHICKEN}.`,
          `Cheese salad sandwiches: ${CHEESE}.`,
          ORDER_LINES.chicken,
          `Mayonnaise, 2.5 litre tubs: ${toOrder(STOCK[1])}.`,
          ORDER_LINES.bread,
          BOARD.name,
          BOARD.desc,
          "Allergens: left for you to add from today's labels.",
        ],
      },
    },
    {
      id: "board",
      label: "The allergen line",
      title: "The allergen line for the board.",
      task: "Who writes it, and from what?",
      view: "labels",
      choose: {
        stem: "Who writes it?",
        options: [
          { text: "The AI, now that it knows about the mustard.", why: "It got it wrong once from old information. The allergen line is yours, from today's labels." },
          { text: "You, from today's label on each ingredient.", right: true, why: "Read the label on every ingredient in the dish today, and any \"may contain\" line. Think about shared boards, knives and fryer oil too. If a label is missing or unclear, ask before the dish goes on the board." },
          { text: "You, copied from last week's checked board.", why: "Last week's board was right for last week's mayonnaise. The supplier changed." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_347: ModuleManifest = {
  n: 347,
  slug: "kitchen-and-counter",
  title: "Kitchen and counter",
  minutes: 15,
  course: "ai-fluent",
  keyCards: [4],
  promise: "Prep lists, orders and menu wording with AI, from your phone, with every allergen taken from today's label.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no business of this name. */
  sim: { company: "Ollerby Deli", recents: ["Holiday opening hours", "Bread order for Saturday", "Soup of the day wording", "Reply to a catering enquiry"] },
  practiseLine: "1 answer with a prep list, an order and the specials board, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 15 minutes",
      heading: "Prep, orders and the menu. The label decides.",
      lead: "In the kitchen or at the counter, on your phone, your AI can turn tomorrow's orders into a prep list, work out a supplier order and write the words for a specials board. It can also copy last week's numbers, forget what is on the shelf and reuse an old allergen list. Your orders, your stock and today's labels decide.",
      note: "By the end you will have checked an answer in {{tool}} with a prep list, an order and a specials board, and found what would have gone wrong.",
      cta: "See where it slips",
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it slips",
      heading: "Three slips that cost food, money or safety.",
      lead: "Each one looks right until you hold it next to your records.",
      cards: [
        { title: "A count from last week", tag: "Prep lists", tint: "warn", body: "The prep list copies last week's numbers, not tomorrow's orders." },
        { title: "An order that forgot the shelf", tag: "Orders", tint: "warn", body: "It orders what you keep, without taking off what is already in." },
        { title: "An allergen list from last week", tag: "Menu wording", tint: "crit", body: "The board reuses old allergens after a supplier or an ingredient has changed." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · prep lists and orders",
      heading: "Tomorrow's orders. Today's shelf.",
      lead: "The numbers come from your order book and your stock count.",
      cards: [
        { title: "Give it the orders", tag: "Every time", body: "Paste tomorrow's orders and your stock count. Ask it to show each sum, so you can follow it." },
        { title: "Keep, less what is in", tag: "Orders", tint: "ok", body: "For each item, the order is what you keep on the shelf, less what is there now." },
        { title: "Check every sum", tag: "On your calculator", tint: "ok", body: "Add up each sandwich's orders yourself, and work out each order line again." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · menu wording and labels",
      heading: "The words can be its. The allergens are yours.",
      lead: "A board or a label tells a customer what they are about to eat.",
      cards: [
        { title: "Menu wording", tag: "It can draft", tint: "ok", body: "It can describe a dish well. Check that every ingredient it names is really in the dish." },
        {
          title: "Allergens from today's label",
          tag: "You write them",
          tint: "crit",
          body: "Read the label on every ingredient, every delivery, and any \"may contain\" line. A changed supplier or ingredient means a new check. Your kitchen can add an allergen too: shared boards, knives, fryer oil. Never let the AI write the final allergen list.",
          sources: [ALLERGEN_XC],
        },
        {
          title: "Labels on packed food",
          tag: "FSA and Food Standards Scotland",
          tint: "warn",
          body: "Food prepacked for direct sale, such as sandwiches, salads and pies: the FSA says the label needs to show the name of the food, an ingredients list, and any of the 14 allergens emphasised in it. Food Standards Scotland says it \"must be fully labelled with any of the 14 allergens emphasised on the list of ingredients\".",
          sources: [PPDS_FSA, PPDS_FSS],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Laying out a prep list and an order from your figures. Describing a dish in a few good words." },
        { title: "Never trust it with", tint: "crit", body: "Numbers it did not work from your orders and stock. Any allergen. An ingredient it did not read on today's label." },
        { title: "Who signs it off", tint: "I", body: "You. Check every count against the orders, every order against the shelf, and write every allergen from today's labels." },
      ],
      note: "Keep this card. The test is the same every time: does it match tomorrow's orders, today's shelf and today's labels?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "Tomorrow's ham salad orders: 14 for one office, 9 for another, 15 for the counter. The AI's prep list says 30.",
          stem: "How many ham salad do you prep?",
          options: ["30, as the list says.", "38, from the orders.", "45, to be on the safe side."],
          answer: 1,
          why: "The prep list comes from tomorrow's orders, not from last week.",
        },
        {
          kind: "choose",
          scenario: "You keep 6 bags of salad leaves, and 4 are in. The AI's order says 6.",
          stem: "How many do you order?",
          options: ["2: keep 6, less the 4 in.", "6: what the AI worked out.", "10: the 4 in, and 6 more."],
          answer: 0,
          why: "The order is what you keep, less what is on the shelf now.",
        },
        {
          kind: "choose",
          scenario: "A new supplier's bread arrives, and the label looks different.",
          stem: "What do you do?",
          options: ["Keep last week's allergen line.", "Ask the AI what is in the bread.", "Read the new label, then update."],
          answer: 2,
          why: "A changed supplier or ingredient means a new check, from the new label.",
        },
        {
          kind: "choose",
          scenario: "The AI drafts the specials board, with an allergen line at the end.",
          stem: "What happens to the allergen line?",
          options: ["Keep it: it read the recipe.", "You write it from today's labels.", "Ask it to check the line again."],
          answer: 1,
          why: "Never let the AI write the final allergen list. You write it from today's labels.",
        },
        {
          kind: "choose",
          scenario: "You want to paste the supplier invoices into a chat to plan an order.",
          stem: "Which account?",
          options: ["The account your company gave you.", "Your own: it is only food prices.", "Either, if you hide the supplier."],
          answer: 0,
          why: "Work details go in the account your company gave you. A personal account gets nothing from work, ever.",
        },
      ],
    },
  },
};
