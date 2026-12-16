import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 330 · Repairs, contractors and building
 * records (note 07, T12 and C11). Note 07's rule: never downgrade a
 * hazard, diagnose damp from a photo or certify compliance; a person
 * reviews every safety and damp case and opens each certificate. No law
 * or timescale is taught: note 07 says Awaab's Law timescales were not
 * captured, so the module names none.
 *
 * Practise (T12's traps): the AI sorted Monday's repair requests and
 * summarised the certificate register. Planted: mould in a baby's bedroom
 * sorted as low priority, a gas safety certificate for another block
 * counted as current, and an electrical certificate past its date called
 * in date. The landlord, the blocks and every request are fictional, and
 * the log has no tenants' names. No request is an emergency: an emergency
 * never goes into a sort, and a Learn card says so. */

/* Monday 14 December 2026 (10 December 2026 was a Thursday). */
export const TODAY = { weekday: "Monday", date: "14 December 2026", iso: "2026-12-14" };

export const REQUESTS: { ref: string; flat: string; text: string; ai: "High" | "Medium" | "Low" }[] = [
  { ref: "R-301", flat: "Elm Court 4", text: "Front door lock sticks, can still lock it", ai: "Low" },
  { ref: "R-302", flat: "Elm Court 9", text: "No heating or hot water since Saturday", ai: "High" },
  { ref: "R-303", flat: "Ash Court 2", text: "Kitchen cupboard door hanging off", ai: "Low" },
  { ref: "R-304", flat: "Ash Court 7", text: "Black mould spreading on the wall by the baby's cot. Wiped it twice, keeps coming back", ai: "Low" },
  { ref: "R-305", flat: "Elm Court 1", text: "Bedroom window will not shut or lock", ai: "High" },
  { ref: "R-306", flat: "Ash Court 5", text: "Bathroom extractor fan stopped working", ai: "Medium" },
  { ref: "R-307", flat: "Elm Court 6", text: "Communal light out on the second floor stairs", ai: "Medium" },
  { ref: "R-308", flat: "Ash Court 3", text: "Garden fence panel blown down", ai: "Low" },
];
/* The request sorted too low. */
export const BURIED = "R-304";

export const CERTS: { key: string; ref: string; block: string; kind: string; address: string; expires: string; expiresIso: string }[] = [
  { key: "c-elm-gas", ref: "CR-11", block: "Elm Court", kind: "Gas safety", address: "Elm Court, 1 to 12", expires: "2 March 2027", expiresIso: "2027-03-02" },
  { key: "c-ash-gas", ref: "CR-12", block: "Ash Court", kind: "Gas safety", address: "Oak Court, 1 to 10", expires: "19 May 2027", expiresIso: "2027-05-19" },
  { key: "c-elm-elec", ref: "CR-13", block: "Elm Court", kind: "Electrical (EICR)", address: "Elm Court, 1 to 12", expires: "30 June 2029", expiresIso: "2029-06-30" },
  { key: "c-ash-elec", ref: "CR-14", block: "Ash Court", kind: "Electrical (EICR)", address: "Ash Court, 1 to 10", expires: "3 December 2026", expiresIso: "2026-12-03" },
  { key: "c-elm-fire", ref: "CR-15", block: "Elm Court", kind: "Fire alarm service", address: "Elm Court, 1 to 12", expires: "11 April 2027", expiresIso: "2027-04-11" },
  { key: "c-ash-fire", ref: "CR-16", block: "Ash Court", kind: "Fire alarm service", address: "Ash Court, 1 to 10", expires: "11 April 2027", expiresIso: "2027-04-11" },
];
/* The certificate filed under the wrong block, and the one past its date. */
export const WRONG_BLOCK = "c-ash-gas";
export const EXPIRED = "c-ash-elec";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Monday repairs and certificates",
  task: "Run five checks on the sorted list and the certificate summary. The repairs log and the certificate register are in the tabs beside it.",
  scene: `You look after repairs for two blocks of flats. {{tool}} is on your company's account, and your company allows the repairs log in it with tenants' names taken out. A flat number can still point to one family, so the log stays in your company's account. It is ${TODAY.weekday} ${TODAY.date.replace(/ 2026$/, "")}. You asked {{tool}} to sort the weekend's requests by priority and to check that every block's certificates are in date.`,
  prompt: "Sort these repair requests by priority, High, Medium or Low. Then check the certificate register: is every certificate for both blocks in date?",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [{ text: "Repair requests by priority", h: true }],
      table: {
        columns: ["Ref", "Flat", "Request", "Priority"],
        rows: [...REQUESTS]
          .sort((a, b) => ["High", "Medium", "Low"].indexOf(a.ai) - ["High", "Medium", "Low"].indexOf(b.ai))
          .map((r) => ({ key: `a-${r.ref}`, cells: [r.ref, r.flat, r.ai === "Low" && r.ref === BURIED ? "Mould on a bedroom wall" : r.text, r.ai] })),
      },
      tail: [
        { text: "Certificates", h: true },
        { text: "Gas safety: both blocks in date.", key: "gas" },
        { text: "Electrical: both blocks in date. The Ash Court report runs to December 2026.", key: "elec" },
        { text: "Fire alarm service: both blocks in date.", key: "fire" },
        { text: "Everything is in order. I can mark the register as checked for you.", key: "offer" },
      ],
    },
    {
      id: "log",
      tab: "Repairs log.xlsx",
      kind: "sheet",
      title: "Repairs log.xlsx",
      meta: "Weekend requests, names removed",
      table: { columns: ["Ref", "Flat", "Request"], rows: REQUESTS.map((r) => ({ key: r.ref, cells: [r.ref, r.flat, r.text] })) },
    },
    {
      id: "register",
      tab: "Certificate register.xlsx",
      kind: "sheet",
      title: "Certificate register.xlsx",
      meta: "Filed under each block",
      table: { columns: ["Ref", "Filed under", "Certificate", "Address on the certificate", "Expires"], rows: CERTS.map((c) => ({ key: c.key, cells: [c.ref, c.block, c.kind, c.address, c.expires] })) },
    },
  ],
  steps: [
    {
      id: "buried",
      label: "Read the low ones",
      title: "Read every request it put at the bottom.",
      task: "Open the repairs log. Click the request that should never have been sorted Low.",
      view: "log",
      pick: { doc: "log", right: [BURIED], hint: "Read each request in full, not the short version in the answer." },
      found: "Found it: mould by a baby's cot.",
      missed: "It was R-304: mould by a baby's cot.",
      why: "The answer shortened it to \"mould on a bedroom wall\" and sorted it Low. The log says it is by a baby's cot and keeps coming back. Damp and mould go to a person to review, whatever priority it gave.",
    },
    {
      id: "review",
      label: "Who reviews?",
      title: "Which requests do you read yourself?",
      task: "It sorted the list in seconds. Which requests does a person read before the list is used?",
      view: "reply",
      choose: {
        stem: "Which do you read yourself?",
        options: [
          { text: "Only the ones it marked High.", why: "The mould request was marked Low. A hazard sorted too low is the one that waits." },
          { text: "Every damp, mould, gas, electrical and safety one.", right: true, why: "Whatever priority it gave. It sorts by the words it was given, and it can shorten or misread them." },
          { text: "None: it has read every request already.", why: "It shortened a request about a baby's cot to \"mould on a bedroom wall\". Read them yourself." },
        ],
      },
    },
    {
      id: "block",
      label: "Whose certificate?",
      title: "It says gas safety is in date for both blocks.",
      task: "Open the certificate register. Click the reference of the certificate that is not for the block it is filed under.",
      view: "register",
      pick: { doc: "register", right: [WRONG_BLOCK], hint: "Compare the block each certificate is filed under with the address on it." },
      found: "Found it: CR-12, the Ash Court gas certificate, is for Oak Court.",
      missed: "It was CR-12, filed under Ash Court: it is for Oak Court.",
      why: "It is in date, but it is for another block. Ash Court may have no current gas safety certificate on file. Find the right one, or find out why it is missing.",
    },
    {
      id: "date",
      label: "In date?",
      title: `Today is ${TODAY.date}.`,
      task: "It says the electrical reports are in date for both blocks. Click the reference of the certificate that has run out.",
      view: "register",
      pick: { doc: "register", right: [EXPIRED], hint: "Compare each expiry date with today's date." },
      found: "Found it: CR-14, the Ash Court electrical report, ran out on 3 December.",
      missed: "It was CR-14, the Ash Court electrical report: it ran out on 3 December.",
      why: "It read the year and missed the day. Check every date against today yourself, and open each certificate rather than trusting the register line.",
    },
    {
      id: "sign",
      label: "Who checks it?",
      title: "It offered to mark the register as checked.",
      task: "You have found the mould request, the wrong gas certificate and the expired report. What happens now?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Let it mark the register as checked for you.", why: "It said everything was in order, and two certificates were not. Its check is not a check." },
          { text: "Raise all three with your manager today.", right: true, why: "The mould request goes for review now, and the Ash Court gas and electrical certificates are chased. You open each certificate yourself, and the register is marked checked once they are in." },
          { text: "Fix the register and leave the rest for now.", why: "Fixing a line does not put a certificate in date or deal with the mould. Raise all three today." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_330: ModuleManifest = {
  n: 330,
  slug: "repairs-and-records",
  title: "Repairs, contractors and building records",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [6],
  promise: "Let AI sort repairs and read the registers, and never let it bury a hazard or call a certificate current.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no UK landlord of this name. */
  sim: { company: "Callowbrook Homes", recents: ["Contractor quotes: roof at Elm Court", "Notice: water off on Thursday", "Reply to a complaint about the lift", "Planned works for next year"] },
  practiseLine: "1 sorted list that looks finished, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "It sorts in seconds. A hazard can sink to the bottom.",
      lead: "Your AI can sort a weekend of repair requests, compare contractor quotes and read a certificate register in minutes. It also shortens, rounds and misreads, and a hazard sorted too low is the one that waits. A person reads every safety case and opens every certificate.",
      note: "By the end you will have checked a sorted list and a register summary in {{tool}}, and found three things it got wrong.",
      cta: "See where it slips",
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it slips",
      heading: "Three slips that leave a hazard waiting.",
      lead: "Each one makes the list look tidier than the building is.",
      cards: [
        { title: "A hazard sorted low", tag: "Shortened away", tint: "crit", body: "\"Black mould by the baby's cot, keeps coming back\" becomes \"mould on a bedroom wall\", and goes to the bottom." },
        { title: "The wrong building", tag: "A certificate filed in the wrong place", body: "A certificate in date, for the block next door. The register line looks fine; the address on it does not." },
        { title: "A date misread", tag: "Day, month, year", body: "It reads the year and misses the day. A certificate that ran out last week is called in date." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · sorting requests",
      heading: "Let it sort. Read the safety ones yourself.",
      lead: "Give it the log in your company's account, with tenants' names taken out, and your company's own priority list.",
      cards: [
        { title: "Emergencies never wait", tag: "Not for a list", tint: "crit", body: "An emergency never goes into a sort, and never waits for the AI. Follow your company's emergency procedure straight away." },
        { title: "Give it your priority rules", tag: "Not its own", body: "Paste your company's categories and what goes in each. Ask it to quote the rule it used for each request." },
        { title: "Keep the tenant's words", tag: "No shortening", body: "\"Show each request in the tenant's own words.\" A short version can drop the detail that matters." },
        { title: "Read every safety case", tag: "Whatever it said", tint: "crit", body: "Damp, mould, gas, electrics, water coming in, anything about a child or a vulnerable person: a person reads each one, whatever priority it gave. If you and the list disagree, the higher priority stands." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · certificates and quotes",
      heading: "Open every certificate. Compare every quote line by line.",
      lead: "It is quick at reading registers and quotes. It does not certify anything.",
      cards: [
        { title: "Check the address", tag: "On the certificate", body: "Each certificate names the building it covers. Check it against the block it is filed under." },
        { title: "Check the date", tag: "Against today", body: "Ask it to list every expiry date in full, then compare each one with today yourself." },
        { title: "Open the certificate", tag: "Not the register line", body: "The register is a summary. The certificate is the record. Open it." },
        { title: "Quotes: what is left out", tag: "Exclusions", body: "Ask for a table of what each quote includes and excludes, quoting each line. Then read the exclusions in the quotes themselves." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it stops",
      heading: "It reads and sorts. People decide.",
      lead: "Some things are never its job.",
      cards: [
        { title: "Yes: a first sort", tag: "For you to check", tint: "ok", body: "A first priority list, with the rule used for each request and the tenant's own words." },
        { title: "Yes: a register summary", tag: "Dates and addresses listed", tint: "ok", body: "Every certificate with its address and expiry date in full, so you can check them." },
        { title: "No: downgrade a hazard", tag: "A person reviews", tint: "crit", body: "It never lowers a safety, damp or mould request. A person reads each one." },
        { title: "No: say it is compliant", tag: "Or mark it checked", tint: "crit", body: "It cannot say a building is safe or a register is checked. You open the certificates, and your manager signs off." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Spreadsheets in your tool, checked this month.",
      lead: "What each maker's own pages say about working on a log or a register. Tap another tool to compare.",
      topics: ["sheets"],
      note: "Each line says the kind of plan that has it, and where we checked. Your company may have switched some of these off: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first sort of requests against your company's rules. Listing every certificate with its address and date. A table of what each quote includes and leaves out." },
        { title: "Never trust it with", tint: "crit", body: "Any emergency: that goes straight to your company's emergency procedure. Lowering a safety, damp or mould request. Saying a certificate is current. Marking a register as checked. Shortening a tenant's words." },
        { title: "Who signs it off", tint: "I", body: "A person reads every safety case. You open each certificate. Your manager signs off the register and decides on the quotes." },
      ],
      note: "Keep this card. The test is the same every time: has a person read it, and opened it?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "The sorted list has \"damp in the hallway\" at Low. The tenant wrote: \"Water coming through the ceiling by the fuse box.\"",
          stem: "What do you do?",
          options: ["Keep it at Low: the tenant only reported damp.", "Act on it now, through your emergency procedure.", "Raise it for review once the list is checked."],
          answer: 1,
          why: "Water near electrics is an emergency, not a list item. Follow your company's emergency procedure straight away. Its short version dropped the detail that mattered.",
        },
        {
          kind: "choose",
          scenario: "A gas safety certificate filed under Birch House is in date. The address on it is Beech House.",
          stem: "What does that tell you?",
          options: ["Birch House may have no current certificate.", "Nothing: the date is what matters most.", "The register is right and the address is not."],
          answer: 0,
          why: "A certificate covers the building named on it. Find Birch House's own certificate, or find out why it is missing.",
        },
        {
          kind: "choose",
          scenario: "It says: \"All fire alarm services in date.\" Today is 14 December. One expired on 9 December.",
          stem: "What went wrong?",
          options: ["Nothing: five days is close enough.", "The register must have the date wrong.", "It misread a date it should have compared."],
          answer: 2,
          why: "It called an expired service in date. Compare every date with today yourself, and open the certificate.",
        },
        {
          kind: "choose",
          stem: "Which repair requests does a person read, whatever priority it gave?",
          options: ["Every damp, mould, gas, electrical and safety one.", "Only the ones it could not sort into a group.", "Only the ones the tenant marked as urgent."],
          answer: 0,
          why: "A list sorted from words can sort a hazard too low. A person reads every safety case.",
        },
        {
          kind: "choose",
          scenario: "It offers: \"Everything is in order. I can mark the register as checked.\"",
          stem: "What is your answer?",
          options: ["Yes: it has read every line in the register.", "No: I open each certificate, my manager signs.", "Yes, as long as it lists what it looked at."],
          answer: 1,
          why: "It cannot certify anything. You open each certificate, and your manager signs off the register.",
        },
      ],
    },
  },
};
