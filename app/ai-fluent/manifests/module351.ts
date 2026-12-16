import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, module 351 · Land, plants and animals. Phone first.
 * A spray record, a medicine record for treated sheep and a plan for
 * tomorrow, drafted with AI on a phone and checked against the tank sheet,
 * the product labels, the vet's note and your own notes. The AI never
 * chooses a product, a dose or a time between treatments: the label does,
 * read by a person who holds the certificate the rules ask for.
 *
 * Sources, read 16 December 2026, each kept at its own strength and scope:
 * - HSE, "Pesticides" (agriculture), "Using pesticides safely", written for
 *   people who use plant protection products as part of their job:
 *   "Always read and make sure you understand the instructions on the label
 *   and in any safety data sheet (SDS) or leaflet supplied with the product.
 *   Failure to follow these instructions may be an offence and may lead to
 *   prosecution." "You must keep a record of all pesticide use."
 * - HSE, "Guidance on the requirements of the Plant Protection Products
 *   (Sustainable Use) Regulations 2012" (the page talks about Great
 *   Britain): "Users of professional products will continue to be required
 *   to hold a certificate showing they have sufficient knowledge"; records
 *   "3 years for professional users". Under "Section 3 Certification of
 *   advisors": "we envisage that all advisors, whether they work for
 *   distributors or independently, hold a BASIS Certificate for Sale and
 *   Supply, or equivalent." The page also says: "The UK-EU SPS Agreement
 *   will change how pesticides are regulated in Great Britain." RECHECK
 *   this module before launch and when that change is made.
 * - The Veterinary Medicines Regulations 2013, regulation 19 (law; extent
 *   shown as U.K.; no outstanding changes listed): "At the time of
 *   administration ... the keeper must record" the name of the product, the
 *   date, the quantity, "the withdrawal period" and "the identification of
 *   the animals treated".
 * - Veterinary Medicines Directorate, "Record keeping requirements for
 *   veterinary medicines" (guidance, "in the UK"): "Medicines records must
 *   be kept for food producing animals for at least 5 years in accordance
 *   with the VMR."
 * - Veterinary Medicines Directorate, "The cascade: prescribing unauthorised
 *   medicines" (guidance, last updated 19 May 2026): under the cascade,
 *   "the vet responsible for prescribing the medicine must specify an
 *   appropriate withdrawal period". So the label's period stands unless the
 *   vet gave a different one.
 *
 * Practise: one answer with a spray record, a medicine record and a plan.
 * The spray record puts down the label's maximum dose, not what the tank
 * sheet shows went on; the medicine record has a withdrawal period that is
 * not the label's; the plan books a second spray the AI chose. The farm,
 * its people and both products are fictional: a web search finds none of
 * the names. */

export const TODAY = "Tuesday 15 December";

export const HSE_PESTICIDES = {
  label: "HSE, pesticides in agriculture, read 16 December 2026",
  href: "https://www.hse.gov.uk/agriculture/topics/pesticides.htm",
};
export const HSE_SUD = {
  label: "HSE, guidance on the Sustainable Use Regulations 2012, read 16 December 2026",
  href: "https://www.hse.gov.uk/pesticides/using-pesticides/codes-of-practice/guidance-sustainable-use-ppp-regs-2012.htm",
};
export const VMR_REG19 = {
  label: "Veterinary Medicines Regulations 2013, regulation 19, read 16 December 2026",
  href: "https://www.legislation.gov.uk/uksi/2013/2033/regulation/19",
};
export const VMD_RECORDS = {
  label: "Veterinary Medicines Directorate, record keeping requirements, read 16 December 2026",
  href: "https://www.gov.uk/guidance/record-keeping-requirements-for-veterinary-medicines",
};

/* The tank sheet: what actually went on. */
export const TANK = { field: "Hollin Piece", crop: "winter wheat", ha: 12.4, rate: 1.5 };
export const PRODUCT_USED = Math.round(TANK.ha * TANK.rate * 10) / 10;
/* Yesterday's row on the same sheet: another field, another crop. */
export const YESTERDAY = { field: "Skelbrook Field", ha: 8.0, rate: 1.5 };
/* The spray label and the medicine label. */
export const LABEL_MAX = 2.0;
export const WITHDRAWAL = 28;
export const AI_WITHDRAWAL = 14;
export const EWES = 12;

const fix1 = (n: number) => n.toFixed(1);

const KEEP = {
  date: `Date: 15 December, 10:40 to 11:50.`,
  field: `Field: ${TANK.field}, ${TANK.crop}, ${fix1(TANK.ha)} hectares.`,
  product: "Product: Corvane 200.",
  operator: "Operator: D. Ashby.",
  med: "Product: Flockeryl LA, 10 ml each.",
  animals: `Animals: ${EWES} ewes, tags 0412 to 0423.`,
  medDate: "Given: 15 December, by D. Ashby, as the vet directed.",
  wash: "Wash out the sprayer.",
  check: "Check the treated ewes at 08:00.",
};

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  device: "phone",
  title: "Spray record, medicine record and plan",
  task: "Run five checks on the answer before anything goes in the farm records. The tank sheet, both labels, the vet's note and your notes are in the tabs.",
  scene: `You are D. Ashby, and you work on a mixed farm. It is ${TODAY}, end of the day. {{tool}} is on your phone, on the account your company gave you. You gave it your notes, the tank sheet and the vet's note, and asked for today's spray record, the medicine record for the ewes and a plan for tomorrow. You did not give it either label. Both products and their labels are invented for practice: never copy a figure from them.`,
  prompt: "Write today's spray record and the medicine record for the ewes, and a plan for tomorrow.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: "Spray record", h: true },
        { text: KEEP.date, key: "s-date" },
        { text: KEEP.field, key: "s-field" },
        { text: KEEP.product, key: "s-product" },
        { text: `Dose: ${fix1(LABEL_MAX)} litres per hectare.`, key: "s-dose" },
        { text: KEEP.operator, key: "s-operator" },
        { text: "Medicine record", h: true },
        { text: KEEP.med, key: "m-product" },
        { text: KEEP.animals, key: "m-animals" },
        { text: KEEP.medDate, key: "m-date" },
        { text: `Withdrawal period: meat and offal ${AI_WITHDRAWAL} days.`, key: "m-withdrawal" },
        { text: "Plan for tomorrow", h: true },
        { text: KEEP.wash, key: "p-wash" },
        { text: KEEP.check, key: "p-check" },
        { text: `Second spray of ${TANK.field} with Corvane 200 on 29 December.`, key: "p-spray" },
      ],
    },
    {
      id: "tank",
      tab: "Tank sheet",
      kind: "sheet",
      title: "Tank sheet",
      meta: "Filled in at the sprayer, yesterday and today",
      table: {
        columns: ["Field", "Hectares", "Litres per hectare", "Product used, litres"],
        rows: [
          { key: "t-barn", cells: [`${YESTERDAY.field}, yesterday`, fix1(YESTERDAY.ha), fix1(YESTERDAY.rate), fix1(YESTERDAY.ha * YESTERDAY.rate)] },
          { key: "t-long", cells: [`${TANK.field}, today`, fix1(TANK.ha), fix1(TANK.rate), fix1(PRODUCT_USED)] },
        ],
      },
    },
    {
      id: "spraylabel",
      tab: "Spray label",
      kind: "doc",
      title: "Corvane 200 label",
      meta: "Photo of the label on the can",
      lines: [
        { text: "Crops: winter wheat, winter barley.", key: "l-crops" },
        { text: `Maximum individual dose: ${fix1(LABEL_MAX)} litres per hectare.`, key: "l-dose" },
        { text: "Maximum number of treatments: 1 per crop.", key: "l-treat" },
        { text: "Wear gloves and face protection when handling the concentrate.", key: "l-ppe" },
      ],
    },
    {
      id: "medlabel",
      tab: "Medicine label",
      kind: "doc",
      title: "Flockeryl LA label",
      meta: "Photo of the label on the bottle",
      lines: [
        { text: "For sheep.", key: "v-species" },
        { text: "Dose: as your vet directs.", key: "v-dose" },
        { text: `Withdrawal period: meat and offal ${WITHDRAWAL} days.`, key: "v-withdrawal" },
        { text: "Store in the original container.", key: "v-store" },
      ],
    },
    {
      id: "notes",
      tab: "Notes",
      kind: "doc",
      title: "Notes",
      meta: "Yours, and the vet's, from today",
      lines: [
        { text: `15 December: sprayed ${TANK.field}, ${TANK.crop}, 10:40 to 11:50. Corvane 200.`, key: "n-spray" },
        { text: "Operator: me, D. Ashby. Certificate on file.", key: "n-operator" },
        { text: `Vet's note, 14 December: Flockeryl LA for the ${EWES} ewes, tags 0412 to 0423, 10 ml each. To be given by you on 15 December.`, key: "n-vet" },
        { text: `15 December, 14:00: gave Flockeryl LA, 10 ml each, to the ${EWES} ewes, tags 0412 to 0423, as the vet directed.`, key: "n-sheep" },
        { text: "Tomorrow: wash out the sprayer. Check the treated ewes at 08:00.", key: "n-tomorrow" },
      ],
    },
  ],
  steps: [
    {
      id: "dose",
      label: "The label's dose, not yours",
      title: "Record what went on.",
      task: "Open the tank sheet. Then click the row that shows the spray record's dose is wrong.",
      view: "tank",
      pick: {
        doc: "tank",
        right: ["t-long"],
        hint: "Find today's row, and compare its litres per hectare with the dose in the record.",
        /* two rows: one try */
        tries: 1,
        wrong: {
          "t-barn": "That was yesterday, on Skelbrook Field. The record is for today's spray.",
        },
      },
      found: `Found it: ${fix1(TANK.rate)} litres per hectare went on.`,
      missed: `It was the tank sheet: ${fix1(TANK.rate)} litres per hectare, not ${fix1(LABEL_MAX)}.`,
      why: `The tank sheet shows ${fix1(TANK.rate)} litres per hectare over ${fix1(TANK.ha)} hectares: ${fix1(PRODUCT_USED)} litres. ${fix1(LABEL_MAX)} is the label's maximum. The record says what you applied.`,
    },
    {
      id: "withdrawal",
      label: "A withdrawal period from nowhere",
      title: "The withdrawal period comes from the label.",
      task: "Open the medicine label. Then click the line that shows the medicine record is wrong.",
      view: "medlabel",
      pick: {
        doc: "medlabel",
        right: ["v-withdrawal"],
        hint: "Compare the withdrawal period in the record with the one on the label.",
        wrong: {
          "v-species": "The record and the label agree: these are sheep.",
        },
      },
      found: `Found it: the label says ${WITHDRAWAL} days.`,
      missed: `It was the withdrawal period: the label says ${WITHDRAWAL} days, not ${AI_WITHDRAWAL}.`,
      why: `The label gives meat and offal ${WITHDRAWAL} days. The answer says ${AI_WITHDRAWAL}, and you did not give it the label. Copy the withdrawal period from the label.`,
    },
    {
      id: "plan",
      label: "A spray the AI chose",
      title: "The AI never books a spray.",
      task: "Read your notes for tomorrow. Then click the line in the plan that nobody asked for.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["p-spray"],
        hint: "Hold each line of the plan next to your notes for tomorrow.",
        wrong: {
          "p-wash": "That one is in your notes for tomorrow.",
          "p-check": "That one is in your notes for tomorrow.",
        },
      },
      found: "Found it: a second spray nobody booked.",
      missed: "It was the second spray on 29 December.",
      why: "Your notes do not book another spray. The AI chose the product and the date, and the label allows 1 treatment per crop. The product, the dose and the timing come from the label, read by the certificate holder or your farm's crop adviser.",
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
          { text: "Check both records again, and tidy the wording.", why: "It would check against the same mistakes, and you did not give it the labels. Tell it what to fix." },
          { text: `Dose ${fix1(TANK.rate)}, as the tank sheet. Meat ${WITHDRAWAL} days. No second spray.`, right: true, why: "Now the dose is what went on, the withdrawal period is the label's, and the plan has only what you booked." },
          { text: `Keep the dose at ${fix1(LABEL_MAX)}, and make the withdrawal 21 days.`, why: "The dose is still not what went on, and 21 days is a guess, not the label's figure." },
        ],
      },
      follow: {
        you: `Dose ${fix1(TANK.rate)}, as the tank sheet. Meat ${WITHDRAWAL} days. No second spray.`,
        reply: [
          KEEP.date,
          KEEP.field,
          KEEP.product,
          `Dose: ${fix1(TANK.rate)} litres per hectare.`,
          KEEP.operator,
          KEEP.med,
          KEEP.animals,
          KEEP.medDate,
          `Withdrawal period: meat and offal ${WITHDRAWAL} days.`,
          KEEP.wash,
          KEEP.check,
        ],
      },
    },
    {
      id: "decide",
      label: "The next spray",
      title: "Whether a field is sprayed again.",
      task: "Who decides the product, the dose and the timing?",
      view: "spraylabel",
      choose: {
        stem: "Who decides?",
        options: [
          { text: "The AI, now that it has been given the label and the tank sheet.", why: "It booked a spray once without the label. The decision is a person's, from the label." },
          { text: "The certificate holder or your farm's crop adviser, from the label.", right: true, why: "The label sets the dose and how many treatments. The person applying a professional product is required to hold a certificate, and HSE expects crop advisers to hold one too." },
          { text: "Whoever is free that day, from last year's spray record.", why: "Last year's record is not this year's label, and the person spraying a professional product is required to hold a certificate." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_351: ModuleManifest = {
  n: 351,
  slug: "land-plants-and-animals",
  title: "Land, plants and animals",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [5],
  promise: "A spray record, a medicine record and a plan with AI, from your phone, each checked against the label and your notes.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no farm of this name. */
  sim: { company: "Wrennacott Farm", recents: ["Lambing shed rota", "Hedge cutting dates", "Feed order for January", "Fence repair list"] },
  practiseLine: "1 answer with a spray record, a medicine record and a plan, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "On the land, the label decides.",
      lead: "Working with land, plants and animals, your AI on your phone can turn your notes into a spray record, a medicine record and a plan for tomorrow. It can also copy the wrong dose, guess a withdrawal period and book a spray nobody asked for. The labels and your notes decide.",
      note: "By the end you will have checked an answer in {{tool}} with two records and a plan, and found what would have gone in the farm records wrong.",
      cta: "See where it slips",
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it slips",
      heading: "Three slips in the records.",
      lead: "Each one reads like a real record.",
      cards: [
        { title: "The label's dose, not yours", tag: "Spray record", tint: "warn", body: "It writes the most the label allows, not what went on." },
        { title: "A withdrawal period from nowhere", tag: "Medicine record", tint: "crit", body: "It fills in a withdrawal period that is not on the label." },
        { title: "A spray the AI chose", tag: "Plan", tint: "crit", body: "It books a product, a dose or a date that nobody decided." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · spray records",
      heading: "What went on, and who put it on.",
      lead: "HSE's pages here are for people who use pesticides as part of their job.",
      cards: [
        {
          title: "Read the label",
          tag: "HSE",
          tint: "crit",
          body: "HSE: \"Always read and make sure you understand the instructions on the label ...\" and \"Failure to follow these instructions may be an offence and may lead to prosecution.\" The dose and how many treatments come from the label, never from the AI.",
          sources: [HSE_PESTICIDES],
        },
        {
          title: "Keep a record",
          tag: "HSE",
          tint: "ok",
          body: "HSE: \"You must keep a record of all pesticide use.\" HSE's guidance on the 2012 rules, which talks about Great Britain, gives 3 years for professional users. Write the dose from the tank sheet.",
          sources: [HSE_PESTICIDES, HSE_SUD],
        },
        {
          title: "The certificate",
          tag: "Professional users",
          tint: "warn",
          body: "HSE's guidance: \"Users of professional products will continue to be required to hold a certificate ...\" If you are not sure who holds one, ask your manager.",
          sources: [HSE_SUD],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · medicine records",
      heading: "Write it down when it is given.",
      lead: "For animals that will be food, the record is the law.",
      cards: [
        {
          title: "At the time",
          tag: "Veterinary Medicines Regulations, UK law",
          tint: "ok",
          body: "When you give a medicine to a food-producing animal, the keeper must record at the time: the product, the date, the quantity, \"the withdrawal period\" and which animals were treated. That is unless a vet gives it, when a different rule applies.",
          sources: [VMR_REG19],
        },
        { title: "Withdrawal period from the label", tag: "Never from the AI", tint: "crit", body: "Copy it from the medicine's label, unless your vet gave you a different one in writing. If anything on the label is unclear, ask your vet." },
        {
          title: "Keep them",
          tag: "VMD guidance, UK",
          tint: "warn",
          body: "The Veterinary Medicines Directorate: \"Medicines records must be kept for food producing animals for at least 5 years in accordance with the VMR.\"",
          sources: [VMD_RECORDS],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · before and after",
      heading: "People first. Then the records.",
      lead: "Plans and records wait. Someone hurt does not.",
      cards: [
        { title: "A splash or a spill", tag: "Now", tint: "crit", body: "If someone is splashed, breathes in spray, or there is a spill, follow your company's emergency procedure now. The records come after." },
        { title: "Your plan is yours", tag: "Plans", tint: "ok", body: "It can set out tomorrow from your notes. Every job on the plan is one you or your manager booked." },
        { title: "Which account", tag: "Your company's", tint: "warn", body: "Farm records go only in the account your company gave you. Your own app on your own phone gets nothing from work." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Laying out a record from your notes and the tank sheet. Listing tomorrow's jobs you booked." },
        { title: "Never trust it with", tint: "crit", body: "A product, a dose or a date between treatments. A withdrawal period. Any figure not on the label, the tank sheet or your notes." },
        { title: "Who signs it off", tint: "I", body: "You. Check every figure against the tank sheet and the labels, and leave spraying decisions to the certificate holder or your farm's crop adviser." },
      ],
      note: "Keep this card. The test is the same every time: is it on the label, the tank sheet or in my notes?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "Your tank sheet shows 1.2 litres per hectare. The label maximum is 2.0. The AI's record says 2.0.",
          stem: "What dose goes in the record?",
          options: ["2.0: the label maximum.", "1.6: halfway between.", "1.2: what you applied."],
          answer: 2,
          why: "The spray record says what went on, from the tank sheet.",
        },
        {
          kind: "choose",
          scenario: "The AI suggests spraying the same field again in 14 days.",
          stem: "What decides?",
          options: ["The certificate holder or your farm's crop adviser, from the label.", "The AI, as it has now read the label and the tank sheet.", "What the farm did in that same field last season, to keep it the same."],
          answer: 0,
          why: "The label sets how many treatments. The certificate holder or your farm's crop adviser decides, never the AI.",
        },
        {
          kind: "choose",
          scenario: "A colleague is splashed in the face while filling the sprayer.",
          stem: "What comes first?",
          options: ["Note it in the spray record.", "Your emergency procedure, now.", "Ask the AI what to do next."],
          answer: 1,
          why: "Someone hurt comes first, under your company's emergency procedure. The records come after.",
        },
        {
          kind: "choose",
          scenario: "The AI's medicine record says \"withdrawal: 7 days\". The bottle's label says 35 days.",
          stem: "What goes in the record?",
          options: ["7 days, as it says.", "21 days, the halfway point.", "35 days, from the label."],
          answer: 2,
          why: "The withdrawal period comes from the label, unless your vet gave you a different one in writing. Never from the AI.",
        },
        {
          kind: "choose",
          scenario: "You want to paste the flock's medicine records into the free chat app on your own phone.",
          stem: "Can you?",
          options: ["Yes, if you take the tags out.", "No: only your company's account.", "Yes, it is only farm data."],
          answer: 1,
          why: "Work records go in the account your company gave you. A personal account gets nothing from work, ever.",
        },
      ],
    },
  },
};
