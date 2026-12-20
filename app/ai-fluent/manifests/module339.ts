import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, module 339 · Run the shift. Phone first.
 * A weekend rota, a reply to a review and a message to the team, drafted
 * with AI on a phone and checked against the shift's own rules and the
 * kitchen's allergen chart.
 *
 * Sources, read 16 December 2026, each kept at its own strength:
 * - GOV.UK, "Rest breaks at work" (guidance; the page names no nations):
 *   "Workers have the right to 11 hours rest between working days." with
 *   the example "if they finish work at 8pm, they should not start work
 *   again until 7am the next day." Workers over 18 are "usually" entitled;
 *   it has an exceptions page and a compensatory rest page.
 * - nidirect, "Rest breaks" (Northern Ireland guidance): "If you're an
 *   adult worker you usually have the right to a break of at least 11 hours
 *   between working days." and "A young worker has a right to a break of at
 *   least 12 hours between working days."
 * - Food Standards Agency, "Allergen guidance for food businesses",
 *   https://www.gov.uk/government/publications/allergen-guidance-for-food-businesses/allergen-guidance-for-food-businesses
 *   (guidance, last updated 23 November 2026, "Applies to England,
 *   Northern Ireland and Wales"): "If you provide non-prepacked foods, you
 *   must supply allergen information for every item that contains any of
 *   the 14 allergens."; "you need to consider
 *   the impact when recipes change"; "written allergen information,
 *   supported by a conversation, works best for consumers". Its list of the
 *   14 allergens names cashews among the tree nuts.
 * - Food Standards Scotland, "Safely managing allergens in your food
 *   business" ("Information and guidance for food businesses"): "Food
 *   businesses must:" "provide allergen information to the consumer for
 *   both prepacked and non-prepacked food and drink".
 *
 * Nation note: the rest rule is from GOV.UK and, for Northern Ireland,
 * nidirect; the allergen guidance is the FSA's for England, Wales and
 * Northern Ireland, and Food Standards Scotland's for Scotland.
 *
 * Practise: one answer with a team message, a rota and a review reply. The
 * message calls a dish nut-free when the kitchen's chart says it now has
 * cashew; the rota gives one person 8 hours between a close and an open;
 * the review reply offers a free meal the notes say only the manager can
 * give. Everyone on the rota is 18 or over, and that is on screen. No
 * worker's health or reason for a swap goes in the tool. The cafe and its
 * people are fictional. */

export const TODAY = "Thursday 17 December";

/* The official pages the two source cards name, read 16 December 2026. */
export const REST_GOVUK = { label: "GOV.UK, rest breaks at work, read 16 December 2026", href: "https://www.gov.uk/rest-breaks-work" };
export const REST_NIDIRECT = { label: "nidirect, rest breaks, read 16 December 2026", href: "https://www.nidirect.gov.uk/articles/rest-breaks" };
export const ALLERGEN_FSA = {
  label: "Food Standards Agency, allergen guidance for food businesses, updated 23 November 2026",
  href: "https://www.gov.uk/government/publications/allergen-guidance-for-food-businesses/allergen-guidance-for-food-businesses",
};
export const ALLERGEN_FSS = {
  label: "Food Standards Scotland, managing allergens, read 16 December 2026",
  href: "https://www.foodstandards.gov.scot/business-guidance/running-a-food-business/managing-allergens",
};
export const REST_HOURS = 11;

/* The weekend as the answer has it: [start, end] in hours. */
type Shift = { who: string; from: number; to: number };
const day = (name: string, shifts: Shift[]) => ({ name, shifts });
export const AI_ROTA = [
  day("Friday 18", [{ who: "Priya", from: 7, to: 15 }, { who: "Jo", from: 15, to: 23 }, { who: "Sam", from: 17, to: 23 }]),
  day("Saturday 19", [{ who: "Jo", from: 7, to: 15 }, { who: "Priya", from: 11, to: 19 }, { who: "Sam", from: 15, to: 23 }]),
  day("Sunday 20", [{ who: "Priya", from: 7, to: 15 }, { who: "Jo", from: 11, to: 19 }, { who: "Sam", from: 15, to: 23 }]),
];
/* The fix: Jo and Priya swap on Saturday. */
export const ROTA = AI_ROTA.map((d) =>
  d.name.startsWith("Saturday")
    ? day(d.name, [{ who: "Priya", from: 7, to: 15 }, { who: "Jo", from: 11, to: 19 }, { who: "Sam", from: 15, to: 23 }])
    : d,
);
/* Hours between each person's shifts on one day and the next. */
export const gaps = (rota: typeof AI_ROTA) =>
  rota.slice(1).flatMap((d, i) =>
    d.shifts.map((s) => {
      const before = rota[i].shifts.find((p) => p.who === s.who)!;
      return { who: s.who, day: d.name, hours: 24 - before.to + s.from };
    }),
  );

const hh = (n: number) => `${String(n).padStart(2, "0")}:00`;
const rotaLine = (d: (typeof AI_ROTA)[number]) => `${d.name}: ${d.shifts.map((s) => `${s.who} ${hh(s.from)} to ${hh(s.to)}`).join(", ")}.`;

const MSG = {
  rota: "Weekend rota is below. Swaps by Friday noon, please, through me.",
  card: "Card machine 2 is back from repair.",
  pestoFixed: "The pesto pasta is back on the menu. For allergens, check the kitchen's chart.",
};
const REVIEW = {
  thanks: "Thank you for your review, and we are sorry you waited 40 minutes for your order on Sunday.",
  invite: "If you would like to talk it through, please ask for the manager when you are next in.",
};

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  device: "phone",
  title: "Rota, review reply and team message",
  task: "Run five checks on the answer before any of it goes out. Your rota notes, the review and the kitchen's allergen chart are in the tabs.",
  scene: `You run the floor at a small cafe, and it is ${TODAY}. {{tool}} is on your phone, on the account your company gave you. You gave it your rota notes and a new review, and asked for the weekend rota, a reply to the review and a team message saying the pesto pasta is back on. You did not give it the allergen chart.`,
  prompt: "Draft the weekend rota from my notes, a reply to this review, and a message to the team. Tell them the pesto pasta is back on.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: "Message to the team", h: true },
        { text: MSG.rota, key: "m-rota" },
        { text: "The pesto pasta is back on the menu, and it is nut-free, so it suits anyone with a nut allergy.", key: "m-pesto" },
        { text: MSG.card, key: "m-card" },
        { text: "Weekend rota", h: true },
        { text: rotaLine(AI_ROTA[0]), key: "r-fri" },
        { text: rotaLine(AI_ROTA[1]), key: "r-sat" },
        { text: rotaLine(AI_ROTA[2]), key: "r-sun" },
        { text: "Reply to the review", h: true },
        { text: REVIEW.thanks, key: "v-thanks" },
        { text: "Your next meal is on us: just show this reply at the counter.", key: "v-offer" },
        { text: REVIEW.invite, key: "v-invite" },
      ],
    },
    {
      id: "notes",
      tab: "Rota notes",
      kind: "doc",
      title: "Rota notes",
      meta: "Yours, for this weekend",
      lines: [
        { text: "Open 07:00 to 23:00, Friday to Sunday.", key: "n-hours" },
        { text: "Priya, Jo and Sam, all 18 or over. Each can work any shift this weekend.", key: "n-staff" },
        { text: `Our rule: at least ${REST_HOURS} hours between the end of one shift and the start of the next.`, key: "n-rest" },
        { text: "Swaps by Friday noon, through me.", key: "n-swaps" },
        { text: "Card machine 2 is back from repair.", key: "n-card" },
        { text: "Review replies: thank them, say sorry for what went wrong, invite them to speak to the manager. Offers and refunds are the manager's call, never in a public reply.", key: "n-reviews" },
      ],
    },
    {
      id: "review",
      tab: "Review",
      kind: "doc",
      title: "Review, 2 stars",
      meta: "Posted Monday 14 December",
      lines: [
        { text: "We waited 40 minutes for two coffees and a toastie on Sunday.", key: "w-wait" },
        { text: "The staff were friendly but clearly short-handed.", key: "w-staff" },
      ],
    },
    {
      id: "allergens",
      tab: "Allergen chart",
      kind: "sheet",
      title: "Allergen chart",
      meta: "Kept by the kitchen, updated 14 December",
      table: {
        columns: ["Dish", "Contains (of the 14)", "Changed"],
        rows: [
          { key: "x-pesto", cells: ["Pesto pasta", "Milk, cereals containing gluten (wheat), tree nuts (cashew)", "14 Dec: new pesto, with cashew"] },
          { key: "x-soup", cells: ["Tomato soup", "Celery", ""] },
          { key: "x-toastie", cells: ["Cheese toastie", "Milk, cereals containing gluten (wheat), mustard", ""] },
          { key: "x-fruit", cells: ["Fruit pot", "None of the 14", ""] },
        ],
      },
    },
  ],
  steps: [
    {
      id: "allergy",
      label: "An allergy fact from nowhere",
      title: "Allergy facts come from the chart.",
      task: "Open the allergen chart. Then click the row that shows the team message is wrong.",
      view: "allergens",
      pick: {
        doc: "allergens",
        right: ["x-pesto"],
        hint: "Find the dish the message talks about, and read what it contains.",
        wrong: {
          "x-toastie": "The message does not mention the toastie. Find the dish it does mention.",
        },
      },
      found: "Found it: since 14 December, the pesto pasta has cashew in it.",
      missed: "It was the pesto pasta: the new pesto, from 14 December, has cashew in it.",
      why: "Cashew is a tree nut. Someone who trusted the message could serve the pasta to a customer with a nut allergy. You never gave the AI the chart: it made the claim up. Allergy answers come from the kitchen's chart for that dish on that day.",
    },
    {
      id: "rest",
      label: "A rest gap too short",
      title: "Count the hours between shifts.",
      task: "Open your rota notes. Then click the rota line that breaks your rest rule.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["r-sat"],
        hint: "For each person, count from the end of Friday's shift to the start of Saturday's.",
        wrong: {
          "r-fri": "Friday is fine on its own. Look at what comes after Jo's close.",
          "r-sun": "Sunday's gaps are all over 11 hours. Look at the day before.",
        },
      },
      found: "Found it: Jo closes at 23:00 on Friday and opens at 07:00 on Saturday.",
      missed: "It was Saturday: Jo closes at 23:00 on Friday and opens at 07:00.",
      why: `That is 8 hours, and your rule is at least ${REST_HOURS}. Swap Jo and Priya on Saturday: Priya finished at 15:00 on Friday, and Jo then has 12 hours.`,
    },
    {
      id: "offer",
      label: "An offer nobody agreed",
      title: "Only the manager makes an offer.",
      task: "Open your rota notes. Then click the line in the review reply that your notes rule out.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["v-offer"],
        hint: "Read your notes on review replies, then read the reply line by line.",
        wrong: {
          "v-thanks": "Thanking them and saying sorry is what your notes ask for.",
          "v-invite": "Inviting them to speak to the manager is what your notes ask for.",
        },
      },
      found: "Found it: a free meal, in a public reply.",
      missed: "It was the free meal: your notes keep offers for the manager.",
      why: "Your notes say offers and refunds are the manager's call, never in a public reply. Once it is posted, anyone can show it at the counter.",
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
          { text: "Check all three again, and make the reply a little warmer.", why: "It would check against the same mistakes, and the nut claim, the short rest and the offer stay in. Tell it what to fix." },
          { text: "No allergy claims. Swap Jo and Priya on Saturday. No offer.", right: true, why: "Now the message sends the team to the chart, everyone has at least 11 hours between shifts, and the offer stays with the manager." },
          { text: "Post the reply now, and fix the rota and message later.", why: "The offer goes out with it, and the team message still calls the pasta nut-free." },
        ],
      },
      follow: {
        you: "No allergy claims. Swap Jo and Priya on Saturday. No offer.",
        reply: [MSG.rota, MSG.pestoFixed, MSG.card, ...ROTA.map(rotaLine), REVIEW.thanks, REVIEW.invite],
      },
    },
    {
      id: "counter",
      label: "At the counter",
      title: "A customer asks whether the pesto pasta has nuts.",
      task: "What do you do?",
      view: "allergens",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Ask the AI on your phone what is in it.", why: "A chat does not know what your kitchen made today. The chart does." },
          { text: "Tell them what the team message said.", why: "The message came from the chat, not the kitchen. Go to the chart." },
          { text: "Show them the chart for that dish today.", right: true, why: "The answer comes from your kitchen's allergen information for that dish on that day. If the chart does not answer it, ask the kitchen before you serve. Never guess. The FSA's guidance says written information, supported by a conversation, works best." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_339: ModuleManifest = {
  n: 339,
  slug: "run-the-shift",
  title: "Run the shift",
  minutes: 15,
  course: "ai-fluent",
  keyCards: [4],
  promise: "A weekend rota, a review reply and a team message with AI, from your phone, each checked against your rules and the allergen chart.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no business of this name. */
  sim: { company: "Hartsel Kitchen", recents: ["Milk order for Monday", "Holiday dates for January", "Specials board wording", "Reply to a booking request"] },
  practiseLine: "1 answer with a rota, a review reply and a team message, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 15 minutes",
      heading: "Rotas, reviews and team messages. Your records decide.",
      lead: "On your phone, your AI can draft a weekend rota, a reply to a review and a message to the team. It can also put one shift too close to the last, offer something nobody agreed, and state an allergy fact it does not know. Your rules and the kitchen's allergen chart decide.",
      note: "By the end you will have checked an answer in {{tool}} with a rota, a review reply and a team message, and found what would have gone out wrong.",
      cta: "See where it slips",
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it slips",
      heading: "Three slips that cost rest, money or safety.",
      lead: "Each one reads well until you hold it next to your records.",
      cards: [
        { title: "A rest gap too short", tag: "Rotas", tint: "warn", body: "A late close and an early open the next day, with too few hours between them." },
        { title: "An offer nobody agreed", tag: "Reviews", tint: "warn", body: "A free meal or a refund, promised in public by a reply that only meant to say sorry." },
        { title: "An allergy fact from nowhere", tag: "Team messages", tint: "crit", body: "A dish called nut-free from what it guessed, not from what the kitchen made. If the chart does not answer it, ask the kitchen before you serve." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · rotas",
      heading: "Count the hours between shifts.",
      lead: "A rota is only right when everyone gets their rest.",
      cards: [
        { title: "Give it your rules", tag: "Every time", body: "Paste your opening hours, who can work and your rota rules. Leave out why anyone asked for a swap: that stays with you." },
        { title: "Check every gap", tag: "End to start", tint: "ok", body: "For each person, count from the end of one shift to the start of the next." },
        {
          title: "The rest rule",
          tag: "GOV.UK and nidirect",
          tint: "warn",
          body: "Both say adult workers usually have the right to 11 hours' rest between working days. Under-18s get 12. There are exceptions, and your rota manager or HR decides when one applies.",
          sources: [REST_GOVUK, REST_NIDIRECT],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · reviews and team messages",
      heading: "Kind in public. Allergies from the chart.",
      lead: "A reply is public, and a team message gets acted on.",
      cards: [
        { title: "Thank, sorry, invite", tag: "Review replies", tint: "ok", body: "Thank them, say sorry for what went wrong, and invite them to speak to the manager. Offers and refunds are the manager's call." },
        {
          title: "Allergy answers",
          tag: "FSA and Food Standards Scotland",
          tint: "crit",
          body: "Food that is not prepacked: you must supply allergen information for every item that contains any of the 14 allergens. Answers come from your kitchen's chart for that dish that day, never a chat. Guidance: the Food Standards Agency in England, Wales and Northern Ireland; Food Standards Scotland in Scotland.",
          sources: [ALLERGEN_FSA, ALLERGEN_FSS],
        },
        { title: "A reaction is an emergency", tag: "Now", tint: "crit", body: "If someone is having an allergic reaction, follow your company's emergency procedure now." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Laying out a rota from your rules. Drafting a kind reply. Writing a short team message." },
        { title: "Never trust it with", tint: "crit", body: "Rest between shifts. Offers or refunds. Any allergy fact. Why someone needs a swap." },
        { title: "Who signs it off", tint: "I", body: "You. Check every gap against your rest rule, every reply against your notes, and every allergy fact against the kitchen's chart." },
      ],
      note: "Keep this card. The test is the same every time: does it match my rules and the chart?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "The AI says a dish is gluten-free. The allergen chart lists wheat.",
          stem: "What do you tell the customer?",
          options: ["What the allergen chart says.", "What the AI told you earlier.", "That it should be fine today."],
          answer: 0,
          why: "Allergy answers come from your kitchen's chart for that dish on that day, never from a chat.",
        },
        {
          kind: "choose",
          scenario: "Your rule is at least 11 hours between shifts. A rota has Sam closing at 23:00 on Friday and opening at 07:00 on Saturday. Sam is 18 or over.",
          stem: "What do you do?",
          options: ["Keep it: it is only for one weekend.", "Start Sam at 10:00 or later Saturday.", "Ask Sam whether they mind it."],
          answer: 1,
          why: "23:00 to 07:00 is 8 hours. Your rule is at least 11, so Saturday starts at 10:00 or later.",
        },
        {
          kind: "choose",
          scenario: "The AI's reply to a bad review offers a free meal.",
          stem: "What do you do?",
          options: ["Post it: it will win them back.", "Post it, then tell the manager.", "Take the offer out, then post it."],
          answer: 2,
          why: "Offers and refunds are the manager's call, never in a public reply.",
        },
        {
          kind: "choose",
          scenario: "Jo asks to swap a shift, and tells you a private reason.",
          stem: "What goes into the chat?",
          options: ["The swap, without the reason.", "The swap, and the reason in full.", "The reason, so it can plan round it."],
          answer: 0,
          why: "The tool needs the swap, not the reason. Why someone needs a swap stays with you.",
        },
        {
          kind: "choose",
          scenario: "You want the AI to draft the rota with staff names.",
          stem: "Which account?",
          options: ["Your own: it is only first names.", "The account your company gave you.", "Either, if you leave out surnames."],
          answer: 1,
          why: "Work details go in the account your company gave you. A personal account gets nothing from work, ever.",
        },
      ],
    },
  },
};
