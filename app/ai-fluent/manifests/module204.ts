import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, skill module 204 · Documents and slides you can send
 * (BUILD-SPEC sections 3 and 10; replaces old module 5). The lasting
 * skill: let it make the finished document or deck from your notes and
 * figures, then redo the sums, check every promise against what you know,
 * and take out anything nobody agreed, before your name goes on it.
 *
 * Practise: the learner sells for a small lunch delivery company and has
 * a pitch on Thursday. {{tool}}, on the company's account, made a short
 * deck from their notes and the figures sheet. Planted: a weekly price
 * that does not add up, a nut-free promise the notes rule out, and a
 * 12-month discount nobody has agreed. The learner asks for a corrected
 * deck, then reads it and sends it themselves.
 *
 * The company and the client are invented (a web search finds neither
 * name). The tests work out every figure again and check each line of the
 * deck against the notes. */

export const COMPANY = "Fernlow Catering";
export const CLIENT = "Marlstone Architects";
export const PRICE = 7.5;
export const STAFF = 30;
export const DAYS = 5;
export const WRONG_WEEK = 1250;
export const pounds = (n: number) => `£${n.toLocaleString("en-GB", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 })}`;
export const WEEK = PRICE * STAFF * DAYS;
export const OVER_WEEK = WRONG_WEEK - WEEK;
export const OVER_FOUR = OVER_WEEK * 4;

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Deck for Marlstone Architects",
  task: "Run five checks on the deck before it goes to the client. Your notes and the figures sheet are in the tabs beside it.",
  scene: `You look after sales at ${COMPANY}, a small lunch delivery company. {{tool}} is on your company's account, and your company allows its prices and menus in it. On Thursday you pitch to ${CLIENT}. Your manager is Dee Lawson. You gave {{tool}} your notes and the figures sheet and asked for a short deck you can send.`,
  prompt: `Make a short deck for ${CLIENT} from my notes and the figures sheet: what we offer, the price, allergens and the next step.`,
  docs: [
    {
      id: "reply",
      tab: "The deck",
      kind: "reply",
      title: "The deck",
      lines: [
        { text: "Lunch at Marlstone: our proposal", h: true },
        { text: `Lunch for your ${STAFF} staff, Monday to Friday.`, key: "d-offer" },
        { text: "A menu that changes every 4 weeks, with vegetarian and vegan dishes every day.", key: "d-menu" },
        { text: `${pounds(PRICE)} a head a day, delivered: ${pounds(WRONG_WEEK)} a week.`, key: "d-price" },
        { text: "Every dish labelled for the 14 major allergens, from a nut-free kitchen.", key: "d-allergen" },
        { text: "Sign for 12 months and save 10 per cent.", key: "d-discount" },
        { text: "Next step: a tasting at your office.", key: "d-next" },
      ],
    },
    {
      id: "notes",
      tab: "My notes",
      kind: "doc",
      title: "Notes for Thursday",
      meta: "Typed after the first call",
      lines: [
        { text: `Pitch to ${CLIENT}, Thursday. Lunch for their ${STAFF} staff, Monday to Friday.`, key: "n-offer" },
        { text: `Price: ${pounds(PRICE)} a head a day, delivery included.`, key: "n-price" },
        { text: "Menu changes every 4 weeks. Vegetarian and vegan dishes every day.", key: "n-menu" },
        { text: "Allergens: every dish labelled for the 14 major allergens. Our kitchen handles nuts, so we cannot promise nut-free.", key: "n-nuts" },
        { text: "Discount for a 12-month contract: not agreed. Dee decides, so ask her first.", key: "n-discount" },
        { text: "Next step: offer a tasting at their office.", key: "n-next" },
      ],
    },
    {
      id: "figures",
      tab: "Figures.xlsx",
      kind: "sheet",
      title: "Figures.xlsx",
      meta: "Marlstone, worked out after the call",
      table: {
        columns: ["Item", "Figure"],
        rows: [
          { key: "f-price", cells: ["Price a head a day", pounds(PRICE)] },
          { key: "f-staff", cells: ["Staff", String(STAFF)] },
          { key: "f-days", cells: ["Days a week", String(DAYS)] },
          { key: "f-week", cells: ["Weekly cost", pounds(WEEK)] },
          { key: "f-four", cells: ["Four weeks", pounds(WEEK * 4)] },
        ],
      },
    },
  ],
  steps: [
    {
      id: "sums",
      label: "Do the sums",
      title: `The deck says ${pounds(WRONG_WEEK)} a week.`,
      task: "Open the figures and click the row that gives the weekly cost.",
      view: "figures",
      pick: { doc: "figures", right: ["f-week"], hint: "Price, staff, days: then the weekly cost." },
      found: `Found it: ${pounds(WEEK)} a week.`,
      missed: `It was the weekly cost: ${pounds(WEEK)}.`,
      why: `${STAFF} staff, ${DAYS} days, ${pounds(PRICE)} each: ${pounds(WEEK)} a week. The deck says ${pounds(WRONG_WEEK)}, ${pounds(OVER_WEEK)} a week more, ${pounds(OVER_FOUR)} over four weeks. It wrote a number that looked right instead of working it out. Redo every sum yourself.`,
    },
    {
      id: "promise",
      label: "Can we promise that?",
      title: "The deck says the kitchen is nut-free.",
      task: "Open your notes and click the line that says what you can promise about nuts.",
      view: "notes",
      pick: { doc: "notes", right: ["n-nuts"], hint: "Look for allergens." },
      found: "Found it: you cannot promise nut-free.",
      missed: "It was the allergen line: the kitchen handles nuts.",
      why: "Your notes say the kitchen handles nuts, so you cannot promise nut-free food. Someone with a nut allergy could rely on that slide. A deck can make claims sound stronger than your notes: check every promise against what you know.",
    },
    {
      id: "agreed",
      label: "Was it agreed?",
      title: "One slide offers something nobody has agreed.",
      task: "Click the slide that offers it.",
      view: "reply",
      pick: { doc: "reply", right: ["d-discount"], hint: "Look for a price or a term your notes do not give." },
      found: "Found it: 10 per cent off for 12 months.",
      missed: "It was the 12-month discount.",
      why: "Your notes say a discount is not agreed, and Dee decides. Once a client has seen 10 per cent off, it is hard to take back, and keeping it comes out of your margin. A deck can fill gaps with selling lines: take out anything nobody agreed.",
    },
    {
      id: "fix",
      label: "Fix the request",
      title: "Ask for a deck built from your notes and the sheet.",
      task: "What do you send to get the deck right?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Use only my notes and the sheet. Take the weekly cost from the sheet, say we cannot promise nut-free, and leave out any discount.", right: true, why: "Now the price comes from the sheet, the allergen slide says what you can promise, and nothing unagreed is offered." },
          { text: "Make the deck more persuasive, with stronger benefits and a clearer offer, so they are ready to sign on Thursday.", why: "More persuasive is how it got here: bigger promises and a discount. Tell it what to use and what to leave out." },
          { text: "Check the deck again and correct anything that is wrong.", why: "It does not know which slides are wrong. You found them: tell it." },
        ],
      },
      follow: {
        you: "Use only my notes and the sheet. Take the weekly cost from the sheet, say we cannot promise nut-free, and leave out any discount.",
        reply: [
          `Lunch for your ${STAFF} staff, Monday to Friday.`,
          "A menu that changes every 4 weeks, with vegetarian and vegan dishes every day.",
          `${pounds(PRICE)} a head a day, delivered: ${pounds(WEEK)} a week.`,
          "Every dish labelled for the 14 major allergens. Our kitchen handles nuts, so we cannot promise nut-free food.",
          "Next step: a tasting at your office.",
        ],
      },
    },
    {
      id: "send",
      label: "Your name on it",
      title: "The new deck looks right.",
      task: "What happens before it goes to the client?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Send it now: it used your notes and the sheet this time.", why: "It used them last time too. Read it before your name goes on it." },
          { text: "Send it now, and ask Dee about a discount later if they push for one.", why: "Asking Dee is right, but read the deck first: it goes out in your name." },
          { text: "Read every slide against your notes and the sheet, then send it yourself.", right: true, why: "You check each figure and promise before the client sees it, and the deck goes out as yours." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_204: ModuleManifest = {
  n: 204,
  slug: "documents-and-slides-you-can-send",
  title: "Documents and slides you can send",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [6],
  promise: "Get a finished document or deck you would put your name to.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no company of this name. */
  sim: { company: COMPANY, recents: ["Menu for March", "Delivery van rota", "Supplier price list", "Allergen labels, new dishes"] },
  practiseLine: "1 deck that looks finished, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "Documents and slides you can send.",
      lead: "Your AI can turn your notes into a finished letter, report or deck, laid out and ready to send. That is the slow part done for you. It can also write numbers that look right without working them out, make promises sound stronger than you can keep, and add offers nobody agreed. Your name goes on it, so you check it first.",
      note: "By the end you will have checked a deck in {{tool}} and caught three things before a client saw them.",
      cta: "See what it does well",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what it does well",
      heading: "Four jobs it does well with documents and slides.",
      lead: "Each one is a first draft you finish.",
      cards: [
        { title: "A first draft from your notes", tag: "Letter, report, proposal", tint: "ok", body: "Rough notes in, a tidy draft out, in your words where you give it them." },
        { title: "A deck from a document", tag: "Slides", tint: "ok", body: "A report or proposal turned into a few slides, one point each." },
        { title: "Your template and tone", tag: "Looks like yours", tint: "ok", body: "Give it last year's version or your company's template, and it follows the layout and the tone." },
        { title: "Tidy and shorten", tag: "Readable", body: "Shorter sentences, clear headings, the main point first. Then read it to check nothing went missing." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what goes wrong",
      heading: "Three slips in a finished-looking document.",
      lead: "Each one reads well. Each one goes out in your name.",
      cards: [
        { title: "A number that does not add up", tag: "Price, total, date", tint: "crit", body: "It can write a total that looks right without working it out. A wrong price in a proposal is a price you may have to honour." },
        { title: "A promise you cannot keep", tag: "Stronger than your notes", tint: "crit", body: "\"Labelled for allergens\" can become \"allergen-free\". Someone may rely on the stronger version." },
        { title: "Something nobody agreed", tag: "Selling lines", tint: "crit", body: "A discount, a guarantee, a delivery date: it can add them to sound persuasive. Once the client has read it, it is hard to take back." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · ask it well",
      heading: "Four lines in your request.",
      lead: "They leave it less to guess.",
      cards: [
        { title: "Give it the notes and the figures", tag: "Not just the topic", body: "Your notes, the price list or sheet, last year's version. It writes from what you give it." },
        { title: "Say what it must not promise", tag: "Limits", tint: "ok", body: "\"No discounts, no guarantees, nothing about delivery dates.\" Then it has no gap to fill." },
        { title: "Ask it to show the sums", tag: "So you can check", body: "\"Show how you worked out each total.\" A sum you can see is a sum you can check." },
        { title: "Ask for your template", tag: "And the format", body: "Name the file type, the length and the template. Ask for a document you can edit, not only a picture of one." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · check it before you send",
      heading: "Four checks, a few minutes.",
      lead: "Read it as the client will.",
      cards: [
        { title: "Redo every sum", tag: "Your calculator", body: "Every total, every price times quantity. Work it out yourself, from your own figures." },
        { title: "Every promise against your notes", tag: "Free, guaranteed, always", tint: "warn", body: "Find each promise and check it in your notes. If you cannot point to it, take it out." },
        { title: "Names, dates and prices", tag: "Especially in a reused file", body: "A reused proposal can carry the last client's name, date or price." },
        { title: "Read it as the client", tag: "Last", body: "What would they rely on? That is what you are agreeing to." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Documents and slides in your tool.",
      lead: "What each maker's own pages say about making documents and decks. Tap another tool to compare.",
      topics: ["docs"],
      note: "You may not have all of this: it depends on your plan, and your company can switch it off. Ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first draft from your notes. A deck from a document. Following your template and tone." },
        { title: "Never trust it with", tint: "crit", body: "A sum you have not redone. A promise your notes do not make. A discount or term nobody agreed. A name copied from another client." },
        { title: "Who signs it off", tint: "I", body: "You. Redo the sums, check every promise and price against your notes, then send it in your name." },
      ],
      note: "Keep this card. Before you send, ask: would I put my name to every line?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "A draft quote says 40 staff at £6 a head for 5 days is £1,000 a week.",
          stem: "What do you do?",
          options: ["Work it out yourself before it goes.", "Trust it: it is good with numbers.", "Ask it to check its own sum again."],
          answer: 0,
          why: "40 times £6 times 5 is £1,200, not £1,000: £200 a week out. Redo every sum yourself before it goes.",
        },
        {
          kind: "choose",
          scenario: "Your draft letter says the service is \"fully guaranteed\". Your notes say nothing about a guarantee.",
          stem: "What do you do?",
          options: ["Leave it: it sounds professional.", "Take it out before it goes.", "Soften it to \"largely guaranteed\"."],
          answer: 1,
          why: "A guarantee in a letter is a promise you may have to keep. If your notes do not make it, take it out.",
        },
        {
          kind: "choose",
          scenario: "The deck offers 5 per cent off for early payment. Nobody has agreed that.",
          stem: "What do you do?",
          options: ["Send it: clients like discounts.", "Keep it, and tell your manager later.", "Take it out, then ask who decides."],
          answer: 2,
          why: "Once a client has read an offer, it is hard to take back. Take it out and ask the person who decides.",
        },
        {
          kind: "choose",
          scenario: "You reuse last month's proposal for a new client.",
          stem: "What do you check first?",
          options: ["Every name, date and price in it.", "That the layout still looks good.", "That the fonts match your brand."],
          answer: 0,
          why: "A reused file can carry the last client's name, date or price. Those are what the new client relies on.",
        },
        {
          kind: "choose",
          scenario: "Your deck uses the client's figures. You want to finish it at home in your personal AI app.",
          stem: "Can you?",
          options: ["Yes, if you delete it after.", "No: a personal account, never.", "Yes, as your app is a paid one."],
          answer: 1,
          why: "A personal account gets nothing from work, free or paid. Finish it in the account your company gave you.",
        },
      ],
    },
  },
};
