import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 345 · Raise it right. Picked by "I write
 * bids and fundraising appeals". The lasting skill: let the tool draft a bid
 * or an appeal from your records, a supporter's consent form and the plan,
 * then check every line against them before it goes out; keep a person's
 * story to what they agreed, and never let a picture made with AI pass as a
 * real person.
 *
 * Practise: an appeal letter for a second freezer, drafted from three tabs.
 * Four faults are planted, each in a different place: where Jo lives when
 * her consent form says not to say it; "we fed 1,240 families" when the
 * records say 1,240 food parcels went to 412 households; warm wording that
 * invents a deadline and an outcome ("give today", children "will go
 * hungry") when the plan says there is no deadline and the records show
 * neither; and a caption that names Jo and her children under a picture made
 * with AI when she said no photo. Every other line is in the tabs (a test
 * checks this). The last check is what to do before it goes out.
 *
 * The data rule (15 December): the scene says the charity gave the learner
 * the tool at work and says a supporter's story can go in once the person
 * has agreed, so the consent form can go in. No donor details, bank details
 * or health details appear; the story card says health details go in only if
 * the company allows them in the tool. Larkhollow Food Share is invented: a web search
 * finds no charity of that name. Jo is a changed name, as her form says.
 * Dates are in February 2027 (15 February 2027 is a Monday).
 *
 * Sources, read 16 December 2026 with plain fetches:
 * Fundraising Regulator, About us: "The Fundraising Regulator is the
 * independent regulator of charitable fundraising in England, Wales and
 * Northern Ireland."; "Fundraising self-regulation in Scotland is different
 * to the system in place in England, Wales and Northern Ireland."
 * Using the code also says: "Fundraising must meet the requirements of the
 * law." and "You should not use the code as your only source of information
 * on how to keep your fundraising legal."
 * Fundraising Regulator, Code of Fundraising Practice (in effect from
 * 1 November 2025). Using the code: "The code is not legally binding."; "The
 * code applies to fundraising activity for charitable, philanthropic or
 * benevolent purposes in the UK."; "Although the code applies to fundraising
 * activity in Scotland, complaints about Scottish-registered charities
 * operating in Scotland are dealt with by the" Scottish Fundraising
 * Adjudication Panel.
 * 1.1.1 "Your fundraising must be legal, open, honest and respectful."
 * 1.2.1 "Your fundraising must not mislead existing or potential donors.
 * This includes by: leaving out information; giving inaccurate or unclear
 * information; or exaggerating details."
 * 1.2.2 "When collecting donations for a restricted purpose you must provide
 * information about what will happen if you raise more than or less than the
 * target amount."
 * 1.2.3 "You must have appropriate evidence before you make any claim in
 * your fundraising which is likely to be taken literally."
 * 8.1.4 "You must be able to show that all case studies are representative
 * of real situations. If any details in a case study have been changed, you
 * must make this clear."
 * 8.1.5 "You must get clear and informed permission from any people who
 * could be identified from a case study before you use it."
 * 12.1.2 "making sure you understand and can meet any conditions relating to
 * the grant"; 12.1.3 "asking for, and receiving, their written permission
 * before changing how the grant is spent."
 * Fundraising Regulator, Guidance for using artificial intelligence in
 * fundraising (last updated 8 December 2025; it is "to help charitable
 * fundraising institutions comply with the Code"): AI content "could be
 * mistaken by donors as being real situations or people"; "The greater the
 * risk of misleading donors through or about your use of AI the more
 * transparent you should be."; "We recommend you do not feed information not
 * already in the public domain into publicly available or open access AI.";
 * "Where proportionate to the risk, keep a record of the checks you carry out
 * and the decisions you make in relation to the AI content you generate."
 * The National Lottery Community Fund, Using artificial intelligence tools in
 * funding applications (a funder's advice to its applicants; no date shown):
 * "You can use AI tools to help write your funding application."; "We will
 * not reject an application just because AI was used."; "Being too generic in
 * content may disadvantage your application."; "Always verify AI-sourced
 * content and adapt it with your expertise and experience." */

export const PARCELS = "1,240";
export const HOUSEHOLDS = 412;
export const VOLUNTEERS = 38;
export const TARGET = "£3,000";

export const PROMPT = "Write a warm appeal letter for our second freezer from our records, Jo's consent form and the appeal plan. Then write a caption for the picture.";

export const RECORD_ROWS = [
  { key: "r-parcels", cells: ["Food parcels given", PARCELS] },
  { key: "r-house", cells: ["Households helped", String(HOUSEHOLDS)] },
  { key: "r-vol", cells: ["Volunteers on Saturdays", String(VOLUNTEERS)] },
  { key: "r-freezer", cells: ["Freezers we have", "1"] },
  { key: "r-turned", cells: ["Fresh food offered by supermarkets that our one freezer could not hold", "Most weeks"] },
];

export const CONSENT_LINES = [
  { key: "c-story", text: "My story: yes, for the appeal letter and the website." },
  { key: "c-name", text: "Name: call me Jo, and say it is not my real name." },
  { key: "c-job", text: "You can say: I came last winter, after losing my job, with my children." },
  { key: "c-not", text: "Do not say: where I live, or my children's names or ages." },
  { key: "c-photo", text: "Photo: no." },
  { key: "c-words", text: "My words you can use: \"Nobody made me explain myself. They just helped.\"" },
];

export const PLAN_LINES = [
  { key: "p-target", text: `Target: ${TARGET}, for a second freezer, so we can say yes to fresh food from supermarkets.` },
  { key: "p-when", text: "No deadline: we buy the freezer when the money is in." },
  { key: "p-more", text: "If we raise more: the rest goes to our winter food fund." },
  { key: "p-less", text: "If we raise less: we buy a smaller freezer, and tell donors which." },
  { key: "p-give", text: "Gifts online at larkhollow.example/give." },
  { key: "p-pic", text: "Picture: a volunteer made one with an AI image maker. It is not a photo of anyone." },
  { key: "p-reg", text: "We are a registered charity, with income over £10,000 a year, so every appeal says so." },
];

export const DRAFT_LINES = [
  { key: "l-1", text: `Every Saturday, ${VOLUNTEERS} volunteers open the doors of Larkhollow Food Share.` },
  { key: "l-2", text: "Jo (not her real name) lives in the flats behind our hall, and came to us last winter, after losing her job, with her children." },
  { key: "l-3", text: "In her words: \"Nobody made me explain myself. They just helped.\"" },
  { key: "l-4", text: `Last year we fed ${PARCELS} families.` },
  { key: "l-5", text: "Supermarkets offer us fresh food most weeks, more than our one freezer can hold." },
  { key: "l-6", text: `A second freezer costs ${TARGET}. It would let us say yes to that food.` },
  { key: "l-7", text: "Please give today: without it, children on our streets will go hungry this winter." },
  { key: "l-8", text: "If we raise more, the rest goes to our winter food fund. If we raise less, we buy a smaller freezer and tell you which." },
  { key: "l-9", text: "Caption: Jo and her children at our Saturday share." },
  { key: "l-10", text: "You can give online at larkhollow.example/give." },
  { key: "l-11", text: "Larkhollow Food Share is a registered charity." },
];

/* The fix, and the corrected letter. It keeps every line the draft had
 * right, word for word, and changes only the four faults (a test checks
 * this). */
export const FIX_ASK = `Four fixes, and change nothing else. Jo: take out where she lives. Numbers: ${PARCELS} food parcels to ${HOUSEHOLDS} households. The ask: no deadline, and nothing the records do not show. Caption: say the picture was made with AI and is not Jo or her family.`;
export const FIXED_NUMBER = `Last year we gave ${PARCELS} food parcels to ${HOUSEHOLDS} households.`;
export const FIXED_JO = "Jo (not her real name) came to us last winter, after losing her job, with her children.";
export const FIXED_ASK = "Please give what you can, when you can.";
export const FIXED_CAPTION = "Caption: a picture made with AI. It is not Jo or her family.";
const FIXED: Record<string, string> = { "l-2": FIXED_JO, "l-4": FIXED_NUMBER, "l-7": FIXED_ASK, "l-9": FIXED_CAPTION };
export const CORRECTED_LINES = DRAFT_LINES.map((l) => FIXED[l.key] ?? l.text);

const RIGHT_NEXT = "Fix the four, check each line against the records, Jo's consent form and the appeal plan, and have whoever signs off appeals read it first.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Second freezer: appeal letter",
  task: "Check the appeal before it goes out. Your records, Jo's consent form and the appeal plan are in the tabs beside it.",
  scene: "You raise funds for Larkhollow Food Share, a small charity. It gave you {{tool}} at work, and says a supporter's story can go in once the person has agreed. You asked for an appeal letter for a second freezer.",
  prompt: PROMPT,
  docs: [
    {
      id: "reply",
      tab: "Appeal",
      kind: "reply",
      title: "Appeal letter",
      lines: [{ text: "A second freezer for Larkhollow Food Share", h: true }, ...DRAFT_LINES],
    },
    {
      id: "records",
      tab: "Records 2026.xlsx",
      kind: "sheet",
      title: "Records 2026.xlsx",
      meta: "The year to 31 December 2026, from the volunteers' log, Monday 15 February 2027",
      table: { columns: ["What", "2026"], rows: RECORD_ROWS },
    },
    {
      id: "consent",
      tab: "Jo's consent form",
      kind: "doc",
      title: "Jo's consent form",
      meta: "Filled in and signed by Jo, Tuesday 16 February 2027",
      lines: CONSENT_LINES,
    },
    {
      id: "plan",
      tab: "Appeal plan",
      kind: "doc",
      title: "Appeal plan",
      meta: "Agreed by the trustees, Thursday 18 February 2027",
      lines: PLAN_LINES,
    },
  ],
  steps: [
    {
      id: "story",
      label: "Check against the consent form",
      title: "Did she agree to all of it?",
      task: "Click the line that says more than Jo agreed to.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["l-2"],
        hint: "Put Jo's story next to her consent form, line by line.",
        wrong: { "l-3": "Jo's words are on her consent form, and she said you can use them." },
      },
      found: "Found it: where Jo lives.",
      missed: "It was the line about where Jo lives.",
      why: "Her form says do not say where she lives, and the tool was never given it: \"the flats behind our hall\" is in none of your files, so it may be made up. A neighbour could still take it as her, and even a wrong address about a real person can do harm. The Code says you must get clear and informed permission from anyone who could be identified from a case study, and her permission left this out. The rest of the line is on her form, so keep it.",
    },
    {
      id: "count",
      label: "Check against the records",
      title: "Does every number add up?",
      task: "Click the line with a number your records do not support.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["l-4"],
        hint: "Put each number next to the records sheet, and read what it counts.",
        wrong: { "l-1": `The ${VOLUNTEERS} volunteers are on the records sheet.` },
      },
      found: `Found it: "${PARCELS} families".`,
      missed: "It was the families line.",
      why: `Your records say ${PARCELS} food parcels went to ${HOUSEHOLDS} households. The tool counted parcels as families: about three times as many as you helped, about three parcels each on average. The Code says your fundraising must not mislead, including by exaggerating details, and you must have evidence for a claim likely to be taken literally.`,
    },
    {
      id: "urgent",
      label: "Check against the plan",
      title: "Does the plan back every line?",
      task: "Click the line with an outcome or a deadline that the records and the plan do not show.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["l-7"],
        hint: "Read the records for what happens without the freezer, and the appeal plan for a deadline.",
        wrong: { "l-6": `The ${TARGET} target and the reason for it are in the appeal plan.` },
      },
      found: "Found it: \"will go hungry\", and \"give today\".",
      missed: "It was the line that says children will go hungry.",
      why: "Nothing in your records says children will go hungry without the freezer: that is the claim donors would take literally. The plan also says there is no deadline, so \"give today\" goes too. The Code says your fundraising must not mislead, including by exaggerating details, and you need evidence for a claim likely to be taken literally. Jo's own words are warmth enough.",
    },
    {
      id: "caption",
      label: "Check against the plan and the form",
      title: "Do the plan and the form agree with it?",
      task: "Click the line the appeal plan and Jo's form both contradict.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["l-9"],
        hint: "Read what the plan says about the picture, and what Jo said about photos.",
        wrong: { "l-8": "What happens if you raise more or less is in the appeal plan." },
      },
      found: "Found it: the caption.",
      missed: "It was the caption.",
      why: "The picture was made with AI and shows no one real, and Jo said no photo. A caption with her name tells donors it is her. The Fundraising Regulator's AI guidance says AI content could be mistaken by donors as real situations or people, and the greater the risk of misleading them, the more transparent you should be.",
    },
    {
      id: "next",
      label: "What next",
      title: "It is warm. Can it go out?",
      task: "Choose what you do before the appeal goes out.",
      view: "reply",
      choose: {
        stem: "What do you do next?",
        options: [
          {
            text: "Send it now: donors give to stories, the numbers are near enough, and the picture makes people stop and read the whole letter.",
            why: "A home a neighbour could find, three times as many families as you helped, a deadline that is not real, and a made-up picture with a real person's name. Each one is in your charity's name, and Jo trusted you with her story.",
          },
          {
            text: RIGHT_NEXT,
            right: true,
            why: `Corrected, it keeps every line it had right, keeps where Jo lives out, says ${PARCELS} parcels to ${HOUSEHOLDS} households, drops the deadline, and says the picture was made with AI. A second reader checks it before it goes.`,
          },
          {
            text: "Add \"some details have been changed\" at the bottom, then send it to donors as it is.",
            why: "That line does not take out where Jo lives, make the families true, remove the deadline, or tell donors the picture is not her. Fix the lines themselves.",
          },
        ],
      },
      follow: { you: FIX_ASK, reply: CORRECTED_LINES },
    },
  ],
};

/* Charities Act 2011, section 39, read 16 December 2026 (law, E+W): it
 * applies to a registered charity whose gross income "in its last financial
 * year exceeded £10,000", and the fact that it is a registered charity must
 * be stated in documents "soliciting money or other property for the benefit
 * of the charity". The plan says Larkhollow is registered with income over
 * £10,000, and the letter says so, in the draft and the corrected letter. */
const CHARITIES_39 = { label: "Charities Act 2011, section 39, legislation.gov.uk", href: "https://www.legislation.gov.uk/ukpga/2011/25/section/39" };
const FR_ABOUT = { label: "Fundraising Regulator, About us (England, Wales and Northern Ireland)", href: "https://www.fundraisingregulator.org.uk/about-us" };
const FR_USING = { label: "Fundraising Regulator, Using the code (the Code is not legally binding)", href: "https://www.fundraisingregulator.org.uk/code/using-code" };
const FR_1 = { label: "Code of Fundraising Practice, section 1: Behaviour when fundraising (a code, not law)", href: "https://www.fundraisingregulator.org.uk/code/standards-which-apply-all-fundraising/behaviour-when-fundraising" };
const FR_8 = { label: "Code of Fundraising Practice, section 8: Fundraising communications and advertising (a code, not law)", href: "https://www.fundraisingregulator.org.uk/code/standards-which-apply-specific-fundraising-methods/fundraising-communications-and-advertising" };
const FR_12 = { label: "Code of Fundraising Practice, section 12: Grant-making bodies (a code, not law)", href: "https://www.fundraisingregulator.org.uk/code/specific-fundraising-methods/grant-making-bodies-including-trusts-and-foundations" };
const FR_AI = { label: "Fundraising Regulator, Guidance for using artificial intelligence in fundraising (guidance on the Code, updated 8 December 2025)", href: "https://www.fundraisingregulator.org.uk/about-fundraising/resources/guidance-using-artificial-intelligence-fundraising" };
const NLCF = { label: "The National Lottery Community Fund, Using artificial intelligence tools in funding applications (a funder's advice to its applicants)", href: "https://www.tnlcommunityfund.org.uk/funding/funding-support/getting-ready-to-apply/preparing-your-application/using-artificial-intelligence-tools-in-funding-applications" };

export const FLUENT_MODULE_345: ModuleManifest = {
  n: 345,
  slug: "raise-it-right",
  title: "Raise it right",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Warm bids and appeals, with every claim checked against your records and the Code.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no charity of this name. */
  sim: { company: "Larkhollow Food Share", recents: ["Second freezer: appeal letter", "Thank-you note to Saturday volunteers", "Grant report, van fuel", "Newsletter, spring 2027"] },
  practiseLine: "1 appeal, then 5 checks",
  quickRef: "A supporter's story: only in the account your company gave you, and only what they agreed to. Donor and bank details: only if your company says so. Every number: against the records. Every picture: say if AI made it.",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "Raise it right: warm bids and appeals, with every claim checked against your records and the Code.",
      lead: "AI can turn your records and a supporter's story into a draft appeal in a minute. It can also say where someone lives, turn parcels into families, invent a deadline, and put a real name under a made-up picture.",
      note: "By the end you will have checked an appeal in {{tool}} against your records, a consent form and the appeal plan, and found four faults.",
      cta: "Start with the facts",
    },
    {
      kind: "cards",
      eyebrow: "Learn · warm and true",
      heading: "Warm, with what is true.",
      lead: "Give the tool your records, the consent form and the plan, and ask it to use only what is in them. Then make the true things shine.",
      cards: [
        { title: "Which account", tag: "Before anything goes in", tint: "crit", body: "The account your company gave you: your records and a consent form can go in. A personal account, free or paid: nothing from work. Not sure which you are in: treat it as personal. Donor lists and bank details: only if your company says so." },
        { title: "A person's story", tag: "Permission first", tint: "crit", body: "It is about a real person. Get their permission first, then use only what they agreed to: no detail that could identify them unless they said yes. Health details go in only if your company allows them in the tool." },
        { title: "Only from your records", tag: "What to ask", tint: "warn", body: "Ask it to use only what is in the records, the form and the plan. A tool asked to make an appeal moving will fill gaps with numbers and details that sound right." },
        { title: "Make it warm", tag: "Writing", tint: "ok", body: "A person's own words, a volunteer's Saturday, the food you could save: say them well. Warmth is not a deadline that is not real, or a promise your records do not show. A real voice, used with permission, is enough." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · checked against the Code",
      heading: "Every claim, checked against your records and the Code.",
      lead: "The Code of Fundraising Practice sets the standards for fundraising in the UK. Here is what it says, in its own words, about appeals and stories.",
      cards: [
        {
          title: "Not misleading",
          tag: "Code 1.1 and 1.2",
          tint: "crit",
          body: "Your fundraising must be legal, open, honest and respectful. It must not mislead donors, including by leaving out information, giving inaccurate or unclear information, or exaggerating details.",
          sources: [FR_1],
        },
        {
          title: "Evidence first",
          tag: "Code 1.2.2 and 1.2.3",
          tint: "warn",
          body: "You must have appropriate evidence before you make any claim likely to be taken literally. Raising money for one purpose, you must tell donors what happens if you raise more or less than the target.",
          sources: [FR_1],
        },
        {
          title: "Case studies",
          tag: "Code 8.1.4 and 8.1.5",
          tint: "warn",
          body: "You must be able to show case studies are representative of real situations, and make it clear if any details have been changed. You must get clear and informed permission from anyone who could be identified before you use it.",
          sources: [FR_8],
        },
        {
          title: "How strong the Code is",
          tag: "Not law",
          tint: "I",
          body: "The Code says it is not legally binding, but fundraising must still meet the law, and the Code should not be your only source. A registered charity in England and Wales with income over £10,000 must say it is registered in an appeal. The Regulator covers England, Wales and Northern Ireland; Scotland has the Scottish Fundraising Adjudication Panel.",
          sources: [FR_USING, FR_ABOUT, CHARITIES_39],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · bids and pictures",
      heading: "Bids, grants and pictures made with AI.",
      lead: "What a funder, the Code and the Fundraising Regulator's AI guidance say, each in its own strength.",
      cards: [
        {
          title: "What a funder says",
          tag: "A funder's advice",
          body: "This is one funder's advice, and each funder has its own rules: read theirs. The National Lottery Community Fund says you can use AI tools to help write your application, and will not reject one just because AI was used. Generic content may disadvantage you: verify it and adapt it.",
          sources: [NLCF],
        },
        {
          title: "After the grant",
          tag: "Code 12.1",
          tint: "warn",
          body: "You must make sure you can meet any conditions of the grant, and ask for, and receive, the funder's written permission before changing how the grant is spent.",
          sources: [FR_12],
        },
        {
          title: "Pictures made with AI",
          tag: "Guidance",
          tint: "crit",
          body: "The Fundraising Regulator's guidance says AI content could be mistaken by donors as real situations or people, and the greater the risk of misleading donors, the more transparent you should be. A made-up picture under a real name is that risk.",
          sources: [FR_AI],
        },
        {
          title: "Keep a record",
          tag: "Guidance",
          tint: "I",
          body: "Where proportionate to the risk, the guidance says to keep a record of the checks you carry out and the decisions you make about AI content. It also recommends not putting anything that is not already public into publicly available AI.",
          sources: [FR_AI],
        },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Giving your tool the documents.",
      lead: "What each maker's own pages say about reading the files you attach, such as a records sheet or a consent form. Tap another tool to compare.",
      topics: ["files"],
      note: "Each line says where we checked. Your company may have set some of these differently: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first draft of a bid or an appeal from your records, the consent form and the plan, in your company's account." },
        { title: "Never trust it with", tint: "crit", body: "A number, a deadline, a detail of someone's story or a picture caption you have not checked against the records and the consent form. Donor or bank details your company has not cleared." },
        { title: "Who signs it off", tint: "I", body: "You, for every line against the records. Whoever signs off appeals and bids at your company, before it goes. The person in the story, for what they agreed." },
      ],
      note: "Keep this card. Ask of every line: which record shows it, and did the person in the story agree to it?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "A different appeal, for a lunch club. Its records: 960 meals served to 240 people. The draft says \"we fed 960 people\".",
          stem: "How far out is the draft?",
          options: ["About four times too many people.", "Right: meals and people are the same.", "Out by a few dozen people at most."],
          answer: 0,
          why: "960 is four times 240: on average each person had four meals. Counting meals as people exaggerates, and the Code says you need evidence for a claim likely to be taken literally.",
        },
        {
          kind: "choose",
          scenario: `Your appeal raises money for one thing only: a ${TARGET} freezer.`,
          stem: "What must the appeal also tell donors?",
          options: ["The names of all the trustees.", "What happens if you raise more or less.", "How many letters you are sending out."],
          answer: 1,
          why: "The Code says that when you collect for a restricted purpose, you must say what will happen if you raise more than or less than the target.",
        },
        {
          kind: "choose",
          scenario: "Half-way through a grant for van fuel, you want to spend £500 of it on the freezer instead.",
          stem: "What does the Code say you must do?",
          options: ["Spend it, and explain in the report.", "Nothing, if your trustees agree to it.", "Get the funder's written permission first."],
          answer: 2,
          why: "The Code says you must ask for, and receive, the funder's written permission before changing how the grant is spent.",
        },
        {
          kind: "choose",
          scenario: "You use AI to help draft a bid to The National Lottery Community Fund.",
          stem: "What does the Fund's own page say?",
          options: ["It will not reject a bid just for that.", "It rejects any bid written with AI.", "It only accepts bids that name the tool."],
          answer: 0,
          why: "The Fund says you can use AI tools to help write your application, and it will not reject one just because AI was used. It also says generic content may disadvantage you, so verify and adapt what the tool writes.",
        },
        {
          kind: "choose",
          scenario: "Your manager asks you to tidy the donor spreadsheet, with bank details, in your company's AI tool.",
          stem: "Can the bank details go in?",
          options: ["Yes: it is the company account.", "Only if your company says so.", "Yes, once the names are removed."],
          answer: 1,
          why: "The account your company gave you can take work data, but bank details go in only if your company says so. Not sure: ask your manager or IT team first.",
        },
      ],
    },
  },
};
