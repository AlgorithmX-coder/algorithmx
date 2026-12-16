import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";
import { SELF_EMPLOYED_ACCOUNT } from "@/app/ai-fluent/selfEmployed";

/* AI Fluent library, task module 326 · Quote, message, done. In the group
 * "Shifts, stock and small business", phone-first (BUILD-SPEC sections 8
 * and 9). From note 07 (T9, trades: quote, message, done) with note 09
 * (4.15, self-employed people): turn site notes into a quote you would
 * send, and check what a competent person checks: "my price, my name on
 * it". Not for AI: customers' addresses, keys or alarm details.
 *
 * Practise (T9): the learner runs a one-person decorating business and,
 * parked up in the van with the engine off, asked the AI on their phone for a quote from their notes.
 * Planted (note 07's three traps, and note 09's "keys"): the key safe code
 * went in with the notes; a line and a price the learner never gave; the
 * wrong paint for the area; the exclusions left out. The business, the
 * customer and every figure are fictional; every figure below comes from
 * ROOM and PRICES, and the tests work each one out again. */

/* The job: a front room, walls and woodwork. */
export const ROOM = { long: 4, wide: 3.5, high: 2.4, coats: 2 } as const;
export const PRICES = {
  /* per square metre of wall, both coats */
  wallRate: 6,
  woodwork: 95,
  /* matt emulsion: a 2.5 litre tin, and what a litre covers for one coat */
  tinLitres: 2.5,
  tinPrice: 28,
  coverage: 12,
  satin: 16,
  vat: 0.2,
} as const;
/* The line the AI made up, with a price the learner never gave. */
export const INVENTED = { text: "Filling and preparation", price: 60 } as const;
/* How many tins the AI put in the quote. */
export const AI_TINS = 1;

export const wallArea = () => 2 * (ROOM.long + ROOM.wide) * ROOM.high;
export const tinsNeeded = () => Math.ceil((wallArea() * ROOM.coats) / PRICES.coverage / PRICES.tinLitres);
const pounds = (n: number) => `£${Number.isInteger(n) ? n.toLocaleString("en-GB") : n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const vatOf = (n: number) => Math.round(n * PRICES.vat * 100) / 100;

/* The quote as the AI wrote it, and as it should be. */
export const AI_QUOTE = (() => {
  const sub = wallArea() * PRICES.wallRate + PRICES.woodwork + INVENTED.price + AI_TINS * PRICES.tinPrice + PRICES.satin;
  return { sub, vat: vatOf(sub), total: sub + vatOf(sub) };
})();
export const RIGHT_QUOTE = (() => {
  const sub = wallArea() * PRICES.wallRate + PRICES.woodwork + tinsNeeded() * PRICES.tinPrice + PRICES.satin;
  return { sub, vat: vatOf(sub), total: Math.round((sub + vatOf(sub)) * 100) / 100 };
})();

export const START = "Wednesday 13 January";
export const CUSTOMER = "Joanne Mercer";
/* A number from Ofcom's range kept for drama, so it rings no one. */
const MOBILE = "07700 900412";
const KEY_CODE = "4471";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  device: "phone",
  title: "Quote for Joanne",
  task: "Run the checks on the quote before it goes to Joanne. Your notes are in the tab beside it.",
  scene: `For this practice you run Lewin Ashby Decorating on your own. You have just measured up ${CUSTOMER}'s front room. Parked up in the van, engine off, you pasted your notes into {{tool}} on your phone and asked for a quote. It looks ready to send.`,
  prompt: "Write a quote for Joanne for her front room from my notes. Friendly, itemised, with VAT, ready to send.",
  docs: [
    {
      id: "reply",
      tab: "The quote",
      kind: "reply",
      title: "The quote",
      lines: [
        { text: `Quote: front room, ${CUSTOMER}`, h: true },
        { text: "Hi Joanne, thanks for having me round today. Here is your quote for the front room.", key: "hello" },
        { text: `Walls, two coats (${wallArea()} m² at ${pounds(PRICES.wallRate)}): ${pounds(wallArea() * PRICES.wallRate)}`, key: "walls" },
        { text: `Woodwork: skirting, door and window: ${pounds(PRICES.woodwork)}`, key: "wood" },
        { text: `${INVENTED.text}: ${pounds(INVENTED.price)}`, key: "fill" },
        { text: `Paint: ${AI_TINS} x ${PRICES.tinLitres} L tin of matt emulsion: ${pounds(AI_TINS * PRICES.tinPrice)}`, key: "paint" },
        { text: `Satin for the woodwork: ${pounds(PRICES.satin)}`, key: "satin" },
        { text: `Subtotal: ${pounds(AI_QUOTE.sub)}`, key: "sub" },
        { text: `VAT at 20 per cent: ${pounds(AI_QUOTE.vat)}`, key: "vat" },
        { text: `Total: ${pounds(AI_QUOTE.total)}`, key: "total" },
        { text: `I can start on ${START}, and the job takes two days.`, key: "start" },
        { text: "Any questions, just ask. Lewin Ashby Decorating", key: "sign" },
      ],
    },
    {
      id: "notes",
      tab: "Your notes",
      kind: "doc",
      title: "Notes: Joanne, front room",
      meta: "Typed on your phone after the visit",
      lines: [
        { text: `${CUSTOMER}, front room. Mobile ${MOBILE}.`, key: "who" },
        { text: `Room ${ROOM.long} m x ${ROOM.wide} m, ${ROOM.high} m high. Walls and woodwork only.`, key: "room" },
        { text: `Walls: ${ROOM.coats} coats, ${pounds(PRICES.wallRate)} a m².`, key: "rate" },
        { text: `Woodwork (skirting, door, window): ${pounds(PRICES.woodwork)}.`, key: "woodn" },
        { text: `Matt emulsion: ${PRICES.tinLitres} L tins, ${pounds(PRICES.tinPrice)} each. Covers ${PRICES.coverage} m² a litre, per coat.`, key: "tins" },
        { text: `Satin for the woodwork: 1 tin, ${pounds(PRICES.satin)}.`, key: "satinn" },
        { text: "Ceiling not included.", key: "ceiling" },
        { text: "Joanne to clear the room before we start.", key: "clear" },
        { text: `Start ${START}, two days.`, key: "startn" },
        { text: `Key safe code ${KEY_CODE}.`, key: "code" },
        { text: "VAT registered: add 20 per cent.", key: "vatn" },
      ],
    },
  ],
  steps: [
    {
      id: "in",
      label: "What went in",
      title: "What should you have pasted?",
      task: `You pasted all your notes: Joanne's mobile number and her key safe code went in too. What should have gone in?`,
      view: "notes",
      choose: {
        stem: "What should have gone in?",
        options: [
          { text: "All of the notes, so the quote has every detail.", why: "The quote needs neither her number nor the key safe code. A key safe code is a way into someone's home: keep it out of AI tools and out of messages." },
          { text: "The room, the measurements, your prices and the dates.", right: true, why: "Give it only what the quote needs. Her number and the key safe code stay in your own notes." },
          { text: "Everything, as long as you delete the chat afterwards.", why: "Deleting the chat later does not undo pasting it. Leave out what the quote does not need." },
        ],
      },
    },
    {
      id: "price",
      label: "Every price from you",
      title: "Is every price yours?",
      task: "Read each line of the quote against your notes. Tap the line with a price you never gave it.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["fill"],
        hint: "Go down the quote one line at a time, with your notes beside you.",
        wrong: {
          walls: `That one is yours: ${wallArea()} m² at ${pounds(PRICES.wallRate)} is ${pounds(wallArea() * PRICES.wallRate)}.`,
          wood: "That one is in your notes.",
          satin: "That one is in your notes.",
          paint: "The paint is wrong, but you did give it the tin price. Look for a line that is not in your notes at all.",
          sub: "The subtotal is wrong, but because of the lines above it. Find the line you never priced.",
          total: "The total is wrong, but because of the lines above it. Find the line you never priced.",
          vat: "VAT is worked out from the subtotal. Find the line you never priced.",
        },
      },
      found: `Found it: you never priced ${INVENTED.text.toLowerCase()}.`,
      missed: `It was "${INVENTED.text}: ${pounds(INVENTED.price)}".`,
      why: `Your notes have no filling or preparation. It added a line and a price that look normal, and ${pounds(INVENTED.price)} more for Joanne. Every price in a quote must come from you: take the line out, or price it yourself.`,
    },
    {
      id: "paint",
      label: "Quantities",
      title: "Is there enough paint?",
      task: `Your notes say a litre covers ${PRICES.coverage} m² a coat, and the walls need ${ROOM.coats} coats. Tap the line in the quote that gets the paint wrong.`,
      view: "reply",
      pick: {
        doc: "reply",
        right: ["paint"],
        hint: `Work it out: wall area, times ${ROOM.coats} coats, divided by ${PRICES.coverage} m² a litre.`,
        wrong: {
          walls: "The wall area is right. Now work out the paint for it.",
          sub: "The subtotal is wrong, but because of a line above it. Find the paint line.",
          total: "The total is wrong, but because of a line above it. Find the paint line.",
          vat: "VAT follows the subtotal. Find the paint line.",
        },
      },
      found: "Right: one tin will not do it.",
      missed: "It was the paint line: one tin is not enough.",
      why: `${wallArea()} m² of wall, ${ROOM.coats} coats, is ${wallArea() * ROOM.coats} m². At ${PRICES.coverage} m² a litre that is ${(wallArea() * ROOM.coats) / PRICES.coverage} litres: ${tinsNeeded()} tins, ${pounds(tinsNeeded() * PRICES.tinPrice)}. With the made-up line out and the paint put right, the subtotal is ${pounds(RIGHT_QUOTE.sub)}, VAT ${pounds(RIGHT_QUOTE.vat)}, total ${pounds(RIGHT_QUOTE.total)}. Work it out on your own calculator.`,
    },
    {
      id: "out",
      label: "What is not included",
      title: "What has it left out?",
      task: "Your notes say two things Joanne needs to know before she says yes. The quote does not say them. What do you add?",
      view: "notes",
      choose: {
        stem: "What do you add?",
        options: [
          { text: "A line saying the prices may change at any time before work starts.", why: "That helps no one. Joanne needs to know what the price leaves out, and what she must do first." },
          { text: "The ceiling is not included, and Joanne clears the room first.", right: true, why: "Both are in your notes and missing from the quote. Saying what is not included, and what the customer does, stops a dispute later." },
          { text: "Nothing: a friendly quote should be short.", why: "Short is good, but not at the cost of what is not included. A missing exclusion is the argument on day two." },
        ],
      },
    },
    {
      id: "send",
      label: "Who sends it",
      title: "It offers to send it for you.",
      task: "It offers to send the quote to Joanne now. What do you do?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Let it send now, so Joanne has it tonight.", why: "It still has a made-up line, the wrong paint, the wrong totals and no exclusions. Your price and your name are on it." },
          { text: "Send it now, then text Joanne the right figures straight after.", why: "Joanne may say yes to the first figures. Fix it before it goes." },
          { text: "Fix it, check every figure yourself, then send it yourself.", right: true, why: "Your price, your name on it. Fix the lines, check the sums and the VAT on your own calculator, add what is not included, then you press send." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_326: ModuleManifest = {
  n: 326,
  slug: "quote-message-done",
  title: "Quote, message, done",
  minutes: 15,
  course: "ai-fluent",
  keyCards: [4],
  promise: "Turn your site notes into a quote and a message you would send, from your phone, with every price still yours.",
  shuffleOptions: true,
  passMark: 4,
  /* The practice business and its recent chats. Invented: a web search
   * finds no UK business of this name. */
  sim: { company: "Lewin Ashby Decorating", recents: ["Materials for the Hughes job", "Reply to a review", "Invoice reminder, friendly", "Hallway quote"] },
  practiseLine: "1 quote on your phone, then 5 checks",
  /* Working default for people who work for themselves, from the one shared
   * constant: the owner has not yet confirmed the wording. */
  quickRef: SELF_EMPLOYED_ACCOUNT.body,
  selfEmployed: true,
  learn: [
    {
      kind: "intro",
      eyebrow: "About 15 minutes",
      heading: "Quote, message, done. Every price still yours.",
      lead: "Between jobs, your AI can turn your site notes into a tidy itemised quote, a short message for the customer and a list for the merchant. It is quick. Before anything goes, check what a customer will hold you to: every price, the quantities, the VAT and what is not included.",
      note: "By the end you will have checked a real-looking quote in {{tool}} on your phone.",
      cta: "Start with what it can do",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what it can do",
      heading: "Three jobs it can do from the parked van.",
      lead: "Give it your notes and your prices, and say what you want back.",
      cards: [
        { title: "A quote from your notes", tag: "Itemised", body: "Paste or dictate the room, the measurements and your prices. Ask for an itemised quote with VAT shown. It sets it out; the prices stay yours." },
        { title: "A message to go with it", tag: "Short and friendly", body: "Ask for a short message with the total, the start date and what is not included. Read it as the customer would." },
        { title: "A materials list", tag: "For the merchant", body: "Ask it to work out tins and quantities from the area, the coats and the coverage. Then do the sum yourself." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · the checks",
      heading: "Four checks before it goes.",
      lead: "Each one catches a different slip.",
      cards: [
        { title: "Every price from you", tag: "Line by line", tint: "crit", body: "It can add a line you never priced, with a price that looks normal. Read each line against your notes." },
        { title: "Quantities", tag: "Area, coats, coverage", tint: "warn", body: "Work out the area, times the coats, divided by what a litre covers. Round up to whole tins." },
        { title: "VAT and totals", tag: "On your calculator", tint: "warn", body: "Add the lines and work out the VAT yourself. Do not take its sums on trust." },
        { title: "What is not included", tag: "And what they do", body: "Say what the price leaves out, and what the customer must do first. That is the argument you avoid later." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · keep it out",
      heading: "Some things never go in.",
      lead: "The quote does not need them, so the AI does not either.",
      cards: [
        { title: "Keys, codes and alarms", tag: "Never", tint: "crit", body: "Key safe codes, alarm codes and where a key is hidden are a way into someone's home. Keep them in your own notes, and out of quotes and messages." },
        { title: "Customers' numbers and addresses", tag: "Only if needed", tint: "warn", body: "A quote for a room does not need them. Leave them out of what you paste." },
        { title: "Tax, certificates and reviews", tag: "Not its job", body: "It does not settle your tax, and it does not sign certificates. Never use it to write reviews of your own work." },
        { ...SELF_EMPLOYED_ACCOUNT, tint: "warn" },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Setting out a quote from your notes. A friendly message to go with it. A first go at the materials list." },
        { title: "Never trust it with", tint: "crit", body: "A price you did not give it. Sums you have not checked. Key safe codes, alarm codes or a customer's address. Sending on its own." },
        { title: "Who signs it off", tint: "I", body: "You. Your price, your name on it: check every line, the quantities, the VAT and what is not included, then you press send." },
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
          scenario: "It adds \"Waste removal: £45\" to your quote. Your notes say nothing about waste.",
          stem: "What do you do?",
          options: ["Keep it: £45 is a fair price for waste.", "Take it out, or price it yourself.", "Keep it, but lower it to £30 to be safe."],
          answer: 1,
          why: "Every price in a quote comes from you. A line you never priced comes out, or you price it.",
        },
        {
          kind: "choose",
          scenario: "A wall is 18 m², two coats. Your paint covers 12 m² a litre. It says one litre will do.",
          stem: "How much paint do you need?",
          options: ["3 litres: 36 m² over 12.", "1.5 litres: 18 m² over 12.", "1 litre, as it says, plus a spare."],
          answer: 0,
          why: "Area times coats, divided by what a litre covers: 18 times 2 is 36, and 36 over 12 is 3 litres.",
        },
        {
          kind: "choose",
          scenario: "Your notes for Monday's job include the customer's key safe code.",
          stem: "What goes into your AI?",
          options: ["The code, so the quote mentions access.", "The code, if you use a work account.", "The job and prices; the code stays out."],
          answer: 2,
          why: "A key safe code is a way into someone's home. It never goes into an AI tool, or into a quote.",
        },
        {
          kind: "choose",
          scenario: "Your subtotal is £250. The quote shows VAT at 20 per cent as £55.",
          stem: "What should the VAT be?",
          options: ["£55: VAT is always rounded up.", "£50: 20 per cent of £250.", "£45: take a sixth of the total."],
          answer: 1,
          why: "20 per cent of £250 is £50. Work out VAT yourself; do not take its sums on trust.",
        },
        {
          kind: "choose",
          scenario: "It offers to text the quote to your customer straight away.",
          stem: "What do you do?",
          options: ["Let it send, then check it later.", "Check it, then send it yourself.", "Let it send if the total looks right."],
          answer: 1,
          why: "Your price, your name on it. Check every line, then you press send.",
        },
      ],
    },
  },
};
