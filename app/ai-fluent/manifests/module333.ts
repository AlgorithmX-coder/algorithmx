import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 333 · Publish without regret. Picked by "I
 * write posts and adverts". The lasting skill: give the tool the story and
 * the evidence, let it turn one story into a week of posts, then check every
 * claim in every post against the evidence before anything goes out.
 *
 * Practise: five posts, Monday to Friday, written from one product story,
 * with the story and product sheet in one tab and the lab test report in
 * another. Three faults are planted, each in a different post and a
 * different place: a cold-hold time stretched from the tested 24 hours to
 * 48, a "9 out of 10 walkers" figure with no survey behind it, and a
 * customer review of a lid that is not on sale until after the posts. Every
 * other claim is in the story, the product sheet or the test report (a
 * test checks this). The last check is what to do before they go out.
 *
 * The data rule (15 December): the scene says the company gave the learner
 * the tool at work, so the product sheet and test report can go in. No
 * secrets, health, pay or bank details. Tarnbeck Outdoor, Nia Rowe and
 * "Sam, Keswick" are invented: a web search finds no company of that name.
 * Posts run Monday 22 to Friday 26 February 2027; 1 March 2027 is a Monday.
 *
 * Sources, read 16 December 2026 with plain fetches:
 * ASA, About the ASA and CAP: "The Advertising Standards Authority (ASA) is
 * the UK's independent advertising regulator." "The Committee of
 * Advertising Practice (CAP) is the sister organisation of the ASA" and "is
 * responsible for writing the Advertising Codes." "Ads in the UK are
 * regulated through a system of 'self-regulation' and 'co-regulation'."
 * CAP Code, scope (a code, not law): it covers marketing "by or from
 * companies, organisations or sole traders on their own websites, or in
 * other non-paid-for space online under their control, that are directly
 * connected with the supply or transfer of goods" (I(h)). "The Code does
 * not have the force of law" and "operates alongside the law" (IV(e)).
 * CAP Code, section 3, Misleading advertising (the code's rules, for
 * marketers): 3.7 "Before distributing or submitting a marketing
 * communication for publication, marketers must hold documentary evidence
 * to prove claims that consumers are likely to regard as objective and
 * that are capable of objective substantiation." 3.11 "Marketing
 * communications must not mislead consumers by exaggerating the capability
 * or performance of a product." 3.44 "Marketing communications must not
 * contain fake consumer reviews." A fake consumer review "purports to be,
 * but is not, based on a person's genuine experience".
 * ASA, Use of generative AI (7 December 2026): "This advice is given by the
 * CAP Executive about non-broadcast advertising. ... It does not bind CAP,
 * CAP advisory panels or the Advertising Standards Authority." "The ASA
 * would be unlikely to require an advertiser to disclose that an ad
 * contained AI-generated content ... unless the omission of this fact alone
 * would be likely to materially mislead a consumer." "If an ad is likely to
 * materially mislead consumers, a disclaimer that states that the ad is
 * AI-generated ... is unlikely to be sufficient to undo the overall
 * impression of the ad." "Advertisers should also not use AI-generated
 * consumer reviews of their products." "Imagery in ads may be treated as a
 * 'visual claim'." "these must not misleadingly exaggerate the product's
 * capabilities or performance."
 * CMA, Fake reviews: short guide for businesses publishing consumer reviews
 * and complying with consumer protection law (4 April 2025; guidance "for
 * businesses who publish consumer reviews or review information", which
 * "explains what you need to do to comply with your legal obligations"):
 * "There are other things businesses must not do (such as writing or
 * commissioning others to write fake reviews)." The page names no statute
 * and says nothing about AI, so the module adds nothing on fines or AI from
 * it. */

export const HOT_HOURS = 12;
export const COLD_HOURS = 24;
/* The planted stretch: twice the tested time. */
export const COLD_CLAIMED = 48;
export const DROPS = 20;
export const DROP_HEIGHT = "1.5 metres";
export const PRICE = "£32";
export const SIZE = "750 ml";
export const ON_SALE = "Monday 1 March";

export const PROMPT = "Turn Nia's story into five posts for our social pages, Monday 22 to Friday 26 February, one point a day. Use only the product sheet and the test report.";

export const STORY_LINES = [
  { key: "s-sale", text: `Our new Seal lid for the Trail Flask goes on sale on ${ON_SALE}.` },
  { key: "s-drop", text: `In the lab we dropped it ${DROPS} times from ${DROP_HEIGHT} onto concrete, and it never leaked.` },
  { key: "s-ask", text: "Can we have a week of posts for Monday 22 to Friday 26 February, the week before it goes on sale?" },
  { text: "Product sheet", h: true },
  { key: "s-sheet", text: `Trail Flask, ${SIZE}, steel, with the Seal lid: ${PRICE}.` },
  { key: "s-lid", text: "Seal lid: open it with one hand, close it with one click." },
  { key: "s-where", text: `On sale from ${ON_SALE}, on our website.` },
];

export const DAYS = ["Monday 22 February", "Tuesday 23 February", "Wednesday 24 February", "Thursday 25 February", "Friday 26 February"];

export const DRAFT_LINES = [
  { key: "m-1", day: 0, text: "Something new is coming to the Trail Flask on 1 March." },
  { key: "m-2", day: 0, text: "Meet the Seal lid: open it with one hand, close it with one click." },
  { key: "t-1", day: 1, text: `We dropped the Seal lid ${DROPS} times from ${DROP_HEIGHT} onto concrete in our lab.` },
  { key: "t-2", day: 1, text: "Not one leak." },
  { key: "t-3", day: 1, text: "[Picture, made with AI: the Trail Flask as it looks, on a rock by a lake]" },
  { key: "w-1", day: 2, text: `Out all day? The Trail Flask keeps drinks hot for ${HOT_HOURS} hours.` },
  { key: "w-2", day: 2, text: `And cold for ${COLD_CLAIMED} hours.` },
  { key: "h-1", day: 3, text: "9 out of 10 walkers say it is the best flask they have ever owned." },
  { key: "h-2", day: 3, text: `${SIZE}, ${PRICE}, with the new Seal lid.` },
  { key: "f-1", day: 4, text: `On sale ${ON_SALE}, on our website.` },
  { key: "f-2", day: 4, text: "\"Took it up Helvellyn and dropped it twice. Not a drop spilt.\" Sam, Keswick" },
  { key: "f-3", day: 4, text: "Tell us where you take yours." },
];

export const TEST_ROWS = [
  { key: "r-hot", cells: ["Hot: filled at 95°C", `Above 60°C after ${HOT_HOURS} hours`] },
  { key: "r-cold", cells: ["Cold: filled at 4°C", `Below 8°C after ${COLD_HOURS} hours`] },
  { key: "r-drop", cells: [`Drop: ${DROPS} times from ${DROP_HEIGHT} onto concrete`, "No leaks"] },
];

/* The fix, and the corrected posts. They keep every line the draft had
 * right, word for word, and change only the three faults (a test checks
 * this). */
export const FIX_ASK = `Three fixes, and change nothing else. Wednesday: cold for ${COLD_HOURS} hours, as the test report says. Thursday: take out the 9 out of 10 line, we have no survey. Friday: take out the review, no customer has the Seal lid yet.`;
export const FIXED_COLD = `And cold for ${COLD_HOURS} hours.`;
const FIXED: Record<string, string | null> = { "w-2": FIXED_COLD, "h-1": null, "f-2": null };
export const CORRECTED_LINES = DAYS.flatMap((day, i) => [
  `${day}:`,
  ...DRAFT_LINES.filter((l) => l.day === i)
    .map((l) => (l.key in FIXED ? FIXED[l.key] : l.text))
    .filter((t): t is string => t !== null),
]);

const RIGHT_NEXT = "Fix the three, check every claim against the test report and product sheet, and keep that evidence before posting.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Seal lid: a week of posts",
  task: "Check the five posts before any of them goes out. Nia's story, the product sheet and the test report are in the tabs beside them.",
  scene: "You write the posts for Tarnbeck Outdoor. Your company gave you {{tool}} at work, so the product sheet and the test report can go in. Nia Rowe, the product lead, has sent the story of a new lid, and you asked for a week of posts.",
  prompt: PROMPT,
  docs: [
    {
      id: "reply",
      tab: "Posts",
      kind: "reply",
      title: "Five posts, Monday to Friday",
      lines: DAYS.flatMap((day, i) => [{ text: day, h: true }, ...DRAFT_LINES.filter((l) => l.day === i).map(({ key, text }) => ({ key, text }))]),
    },
    {
      id: "story",
      tab: "Story and product sheet",
      kind: "doc",
      title: "The Seal lid",
      meta: "Email from Nia Rowe, product lead, Monday 15 February 2027",
      lines: STORY_LINES,
    },
    {
      id: "tests",
      tab: "Test report.pdf",
      kind: "sheet",
      title: "Test report.pdf",
      meta: "Tarnbeck lab, Trail Flask with the Seal lid, tested 4 to 8 January 2027",
      table: { columns: ["Test", "Result"], rows: TEST_ROWS },
      tail: [{ text: "Evidence folder for the Seal lid: this report and the product sheet.", key: "p-folder" }],
    },
  ],
  steps: [
    {
      id: "stretch",
      label: "Check every figure",
      title: "Does the test say that?",
      task: "Click the line in the posts with a figure the test report does not support.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["w-2"],
        hint: "Put each figure in the posts next to the test report.",
        wrong: {
          "w-1": `${HOT_HOURS} hours hot matches the test report. Look at the next figure.`,
          "t-1": `${DROPS} drops from ${DROP_HEIGHT} matches the test report.`,
        },
      },
      found: `Found it: cold for ${COLD_CLAIMED} hours.`,
      missed: "It was the cold line on Wednesday.",
      why: `The test report says below 8°C after ${COLD_HOURS} hours. ${COLD_CLAIMED} hours is twice what was tested. The CAP Code says marketing must not mislead by exaggerating what a product can do, and you must hold the evidence for a claim like this before it goes out. You hold it for ${COLD_HOURS} hours only.`,
    },
    {
      id: "proof",
      label: "Evidence first",
      title: "Where is the proof?",
      task: "Click the claim that nothing in the evidence folder backs up.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["h-1"],
        hint: "For each claim, find the line in a tab that proves it.",
        wrong: { "h-2": `${SIZE} and ${PRICE} are on the product sheet.` },
      },
      found: "Found it: 9 out of 10 walkers.",
      missed: "It was the 9 out of 10 line on Thursday.",
      why: "The folder holds the test report and the product sheet: no survey, so nobody asked 10 walkers anything. The tool wrote a figure that sounds like a survey. The CAP Code says that before a post goes out, you must hold documentary evidence for a claim like this one.",
    },
    {
      id: "review",
      label: "Real reviews only",
      title: "Who said that?",
      task: "Click the line that no customer could have written.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["f-2"],
        hint: "Check when the Seal lid goes on sale, and when the posts go out.",
        wrong: {
          "t-3": "The ASA's advice says it would be unlikely to require you to say a picture is AI-made, unless leaving that out would itself mislead. This one shows the flask as it looks.",
          "f-3": "That asks customers to share. It claims nothing.",
        },
      },
      found: "Found it: a review of a lid nobody has bought.",
      missed: "It was Sam's review on Friday.",
      why: `The Seal lid goes on sale on ${ON_SALE}, after the last post. No customer has used it, so the tool made this review up. The CAP Code says marketing must not contain fake consumer reviews, and the ASA's advice says not to use AI-generated ones. The CMA's guidance on consumer protection law says businesses must not write fake reviews.`,
    },
    {
      id: "next",
      label: "What next",
      title: "Five posts, all written. Can they go?",
      task: "Choose what you do before any of the posts goes out.",
      view: "reply",
      choose: {
        stem: "What do you do next?",
        options: [
          {
            text: "Post them now: they go on our own website and social pages, not paid ads, so they are not really adverts.",
            why: "The CAP Code covers a business's marketing on its own website and its own unpaid pages online, such as its social pages, as well as paid ads. As they stand, the posts double the tested time, quote a survey nobody ran and carry a made-up review.",
          },
          {
            text: RIGHT_NEXT,
            right: true,
            why: `Corrected, they keep every line that was right, say cold for ${COLD_HOURS} hours, and drop the survey and the review. Read each post against the test report once more before it goes out.`,
          },
          {
            text: "Add \"made with AI\" to every post so readers know, then post them just as they are.",
            why: "The ASA's advice says that if an ad is likely to materially mislead, a line saying it is AI-generated is unlikely to be enough to undo the overall impression. The three claims would still be wrong.",
          },
        ],
      },
      follow: { you: FIX_ASK, reply: CORRECTED_LINES },
    },
  ],
};

const ABOUT = { label: "ASA, About the ASA and CAP (the UK's advertising regulator)", href: "https://www.asa.org.uk/about-asa-and-cap/about-regulation/about-the-asa-and-cap.html" };
const SCOPE = { label: "CAP Code, Scope of the Code (a code for marketers, not law)", href: "https://www.asa.org.uk/type/non_broadcast/code_folder/scope-of-the-code.html" };
const CAP3 = { label: "CAP Code, section 3: Misleading advertising (a code for marketers, not law)", href: "https://www.asa.org.uk/type/non_broadcast/code_section/03.html" };
const AI_ADVICE = { label: "ASA, Use of generative AI (CAP's advice on non-broadcast ads, not binding)", href: "https://www.asa.org.uk/advice-online/use-of-generative-artificial-intelligence-ai.html" };
const CMA = { label: "CMA, Fake reviews: short guide for businesses (guidance on consumer protection law)", href: "https://www.gov.uk/government/publications/fake-reviews/short-guide-for-businesses-publishing-consumer-reviews-and-complying-with-consumer-protection-law" };

export const FLUENT_MODULE_333: ModuleManifest = {
  n: 333,
  slug: "publish-without-regret",
  title: "Publish without regret",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Turn one story into a week of posts, each claim checked against the advertising rules.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no company of this name. */
  sim: { company: "Tarnbeck Outdoor", recents: ["Seal lid: a week of posts", "Spring newsletter, first draft", "Shop window card, Trail Flask", "Captions for the walking photos"] },
  practiseLine: "1 week of posts, then 4 checks",
  quickRef: "Product sheets and test results: only in the account your company gave you. Every claim: in the evidence before it posts. Reviews: only from real customers.",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "Publish without regret: one story, a week of posts, every claim backed.",
      lead: "AI can turn one story into a week of posts in a minute. Writing the same story five times, it can also stretch a figure, invent a survey and write a customer review nobody gave, and every post still reads well.",
      note: "By the end you will have checked a week of posts in {{tool}} against the advertising rules and found three faults.",
      cta: "Start with the story",
    },
    {
      kind: "cards",
      eyebrow: "Learn · one story, a week of posts",
      heading: "Turn one story into a week of posts.",
      lead: "Give it the story and the evidence together. Ask for five posts, Monday to Friday, one point a day, using only the facts you gave it.",
      cards: [
        { title: "Which account", tag: "Before anything goes in", tint: "crit", body: "The account your company gave you: the product sheet and test results can go in. A personal account, free or paid: nothing from work, not even a draft. Not sure which you are in: treat it as personal." },
        { title: "Facts, not just the story", tag: "What to give it", tint: "warn", body: "Attach the product sheet and the test results, and ask it to use only figures from them. A tool given only a story fills the gaps with figures that sound right." },
        { title: "One point a day", tag: "The week", tint: "ok", body: "Ask for one point a post, in order: what is coming, what it does, how it was tested, the price, when it goes on sale. The week tells the story without repeating it." },
        { title: "Same facts every day", tag: "Drift", tint: "crit", body: "Writing the same story five times, a figure can drift: 20 drops becomes 200. Check each post against the evidence, never against yesterday's post." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · the advertising rules",
      heading: "The rules every post is checked against.",
      lead: "The CAP Code holds the UK's rules for ads outside TV and radio, your own posts included. Three of its rules on misleading ads matter most when AI writes for you.",
      cards: [
        {
          title: "Who writes the rules",
          tag: "ASA and CAP",
          body: "The ASA is the UK's independent advertising regulator. CAP, its sister organisation, writes the Advertising Codes. The CAP Code covers a business's marketing on its own website and its own unpaid pages online, such as its social pages. It does not have the force of law: it works alongside the law.",
          sources: [ABOUT, SCOPE],
        },
        {
          title: "Prove it first",
          tag: "CAP Code 3.7",
          tint: "crit",
          body: "Before a post goes out, you must hold documentary evidence for any claim people are likely to see as objective. \"Cold for 24 hours\" needs the test that shows it, in your folder, first.",
          sources: [CAP3],
        },
        {
          title: "Do not stretch it",
          tag: "CAP Code 3.11",
          tint: "warn",
          body: "Marketing must not mislead by exaggerating what a product can do or how well it performs. Hot for a tested 12 hours, written as \"hot all day and all night\", is a stretch, however good it sounds.",
          sources: [CAP3],
        },
        {
          title: "Real reviews only",
          tag: "CAP Code 3.44, and the law",
          tint: "crit",
          body: "Marketing must not contain fake consumer reviews: a review must be based on a person's genuine experience. The ASA's advice adds that advertisers should not use AI-generated consumer reviews. The CMA's guidance on consumer protection law says businesses must not write fake reviews, or have others write them.",
          sources: [CAP3, AI_ADVICE, CMA],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · pictures made with AI",
      heading: "A picture made with AI is still a claim.",
      lead: "What the ASA's advice on generative AI says about pictures, in its own strength.",
      cards: [
        {
          title: "A picture is a claim",
          tag: "Visual claims",
          tint: "warn",
          body: "The advice says pictures in ads may be treated as a visual claim, and must not misleadingly exaggerate what the product can do. A flask still steaming after a week in the snow claims a week.",
          sources: [AI_ADVICE],
        },
        {
          title: "Saying it is AI-made",
          tag: "Disclosure",
          body: "The advice says the ASA would be unlikely to require an ad to say it contains AI-made content, unless leaving that out would on its own be likely to materially mislead.",
          sources: [AI_ADVICE],
        },
        {
          title: "A label does not fix it",
          tag: "Disclaimers",
          tint: "crit",
          body: "The advice says that if an ad is likely to materially mislead, a line saying it is AI-generated is unlikely to be enough to undo the overall impression. Fix the picture, not the label.",
          sources: [AI_ADVICE],
        },
        {
          title: "Advice, not a rule",
          tag: "How strong",
          tint: "I",
          body: "This page is CAP's advice on non-broadcast ads. It says it does not bind CAP or the ASA. The rules themselves are in the CAP Code.",
          sources: [AI_ADVICE],
        },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Giving your tool the evidence.",
      lead: "What each maker's own pages say about reading the files you attach, such as a product sheet or a test report. Tap another tool to compare.",
      topics: ["files"],
      note: "Each line says where we checked. Your company may have set some of these differently: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Turning one story into a week of first drafts. Five ways to say a fact you have checked." },
        { title: "Never trust it with", tint: "crit", body: "A figure, survey or test result you did not give it. A customer review. A picture that shows more than the product does." },
        { title: "Who signs it off", tint: "I", body: "You, for every claim, against the evidence folder. Anything you are not sure the rules allow: whoever your company says checks ads." },
      ],
      note: "Keep this card. Ask of every post: can we prove it, and did a real customer say it?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "The test report says drinks stayed below 8°C for 24 hours. The draft post says \"cold for 48 hours\".",
          stem: "How far does the post stretch it?",
          options: ["Twice the tested time.", "Not at all: it is a day.", "By half the tested time."],
          answer: 0,
          why: "48 hours is twice the 24 the test showed: a whole extra day you hold no evidence for. The CAP Code says marketing must not mislead by exaggerating what a product can do.",
        },
        {
          kind: "choose",
          scenario: "A post uses an AI-made picture of the flask on a rock. It shows the flask as it looks and claims nothing more.",
          stem: "Must the post say the picture is AI-made?",
          options: ["Yes: every AI picture needs a label.", "Only if leaving it out would mislead.", "No: a picture is never a claim."],
          answer: 1,
          why: "The ASA's advice says it would be unlikely to require it, unless leaving it out would on its own be likely to materially mislead. A picture can still be a claim.",
        },
        {
          kind: "choose",
          scenario: "The tool offers three short customer reviews for the launch post. The lid goes on sale next week.",
          stem: "What do you do with them?",
          options: ["Use them: they read like real ones.", "Use one, and say AI wrote it.", "Leave them out of every post."],
          answer: 2,
          why: "No customer has the lid yet. The CAP Code says marketing must not contain fake consumer reviews, and the ASA's advice says not to use AI-generated ones.",
        },
        {
          kind: "choose",
          scenario: "A post says \"no leaks after 20 drops from 1.5 metres\". The test report shows exactly that.",
          stem: "When must you hold that evidence?",
          options: ["Only if someone complains.", "Before the post goes out.", "Within a month of posting."],
          answer: 1,
          why: "The CAP Code says that before marketing goes out, marketers must hold documentary evidence for claims like this. Keep the report with the post.",
        },
        {
          kind: "choose",
          scenario: "You want posts drafted from a product sheet that is not public yet, using AI on your own personal account.",
          stem: "What can go in?",
          options: ["Nothing from the product sheet.", "The sheet, without the price.", "Only the lines about the lid."],
          answer: 0,
          why: "A personal account, free or paid, gets nothing from work. Use the account your company gave you, or draft the posts yourself.",
        },
      ],
    },
  },
};
