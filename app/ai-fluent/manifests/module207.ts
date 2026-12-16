import type { InstructPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, task module 207 · Save your way of working. Get more
 * from your AI (BUILD-SPEC section 10; notes 02, 04, 05 and 06 as corrected
 * by 12 and 13): turn a correction you keep making into a saved
 * instruction, test it on a new case, and spot when an old saved line
 * gives a wrong result.
 *
 * Practise: the learner writes customer emails at a small joinery
 * workshop. Three past chats show the same corrections again and again.
 * They choose which lines to save (planted: one job's price, and a
 * customer's name and number), test the saved lines on a new enquiry
 * (planted: the reply ignores the length rule), and months later find the
 * reply an old saved lead time got wrong, trace it and fix the line.
 *
 * The workshop and the customers are invented (a web search finds neither
 * name). The phone number is from Ofcom's drama range. */

export const WORKSHOP = "Brackwell Joinery";
/* The year the practice is set in: the past chats are in May of it. */
export const YEAR = 2026;
export const LIMIT = 120;
export const OLD_WEEKS = 4;
export const NEW_WEEKS = 7;
export const BOOKCASE = 640;
export const WITH_VAT = Math.round(BOOKCASE * 1.2);
const gbp = (n: number) => `£${n.toLocaleString("en-GB")}`;
export const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

export const TEST_REPLY = [
  "Hello,",
  "Thank you for getting in touch about a bookcase for your alcove. We would be glad to make it for you.",
  `For a painted bookcase for your alcove, 2.1 metres tall, the price is ${gbp(BOOKCASE)} before VAT, or ${gbp(WITH_VAT)} with VAT at 20%. That includes a visit to measure, adjustable shelves, a primer and two coats in a colour of your choice, and fitting on the day it is finished.`,
  `If you would like a cupboard below the shelves, or a scribed edge for an uneven wall, we can add either and send you a new price. Our lead time is ${OLD_WEEKS} weeks from the deposit.`,
  "If you would like to go ahead, or have any questions, just reply to this email.",
  `The team at ${WORKSHOP}`,
].join("\n\n");
export const TEST_WORDS = words(TEST_REPLY);

const INSTRUCT_RUN: InstructPractise = {
  kind: "instruct",
  title: "Saved instructions",
  task: "Read your last three chats, then choose which lines to save.",
  scene: `It is May. You write customer emails at ${WORKSHOP}, a small workshop that makes kitchens, staircases and fitted furniture. You use {{tool}} on the account your company gave you, which your company allows for customer emails. You keep making the same corrections.`,
  chats: [
    {
      id: "c1",
      title: "Quote: oak staircase, Harbury Road",
      when: "Wed 6 May",
      draft: "Hi Dana, thanks for getting in touch! The oak will darken to a warm honey color over the first year. Your staircase comes to £4,860. Best regards, [Your Name]",
      correction: "British spelling, please: colour. Give the price before VAT and with VAT. And sign it from the workshop, not from me.",
    },
    {
      id: "c2",
      title: "Reply: delay on a kitchen fitting",
      when: "Tue 12 May",
      draft: "I wanted to reach out personally to apologize for the delay to your kitchen, and to explain in detail everything that has happened at the workshop this month, starting with the timber delivery... (212 words)",
      correction: `Far too long. Customer emails under ${LIMIT} words, please. And it is apologise.`,
    },
    {
      id: "c3",
      title: "Quote: painted pine wardrobe",
      when: "Fri 22 May",
      draft: "Hi, your wardrobe in painted pine comes to £1,290. Let me know if you want to go ahead! Best, [Your Name]",
      correction: "Again: the price before VAT and with VAT, and sign off as the workshop.",
    },
  ],
  saved: { id: "lead", text: `Our lead time is ${OLD_WEEKS} weeks from the deposit.`, when: "Saved in March" },
  candidates: [
    { id: "spell", text: "Write in British English: colour, apologise, metre.", keep: true, why: "You corrected it twice. True for every email you write." },
    { id: "oneoff", text: "The Harbury Road staircase is oak, £4,860.", why: "That is one job, not a way of working. Saved, it goes into every chat and can turn up in a reply to someone else. Keep it in that job's chat or project." },
    { id: "vat", text: "Give every price before VAT and with VAT at 20%.", keep: true, why: "You asked for it twice. A rule for every quote." },
    { id: "short", text: `Keep customer emails under ${LIMIT} words.`, keep: true, why: "A rule about how you work, not about one job." },
    { id: "customer", text: "Dana Whitlock prefers a call: 07700 900417.", why: "A customer's name and number do not belong in lines that go into every chat. Keep customer details in your company's own systems." },
    { id: "sign", text: `Sign off: The team at ${WORKSHOP}.`, keep: true, why: "You corrected it twice. The same for every customer." },
  ],
  test: {
    ask: `Reply to a new enquiry: a painted bookcase for an alcove, 2.1 metres tall, ${gbp(BOOKCASE)} before VAT. The price includes a visit to measure, adjustable shelves, a primer and two coats in a colour they choose, and fitting on the day it is finished. For a new price we can add a cupboard below the shelves, or a scribed edge for an uneven wall.`,
    reply: TEST_REPLY,
    checks: [
      { line: "spell", followed: true, why: "Colour and metres: British spelling." },
      { line: "vat", followed: true, why: `${gbp(BOOKCASE)} before VAT and ${gbp(WITH_VAT)} with VAT at 20%.` },
      { line: "short", followed: false, why: `It runs to ${TEST_WORDS} words, over the ${LIMIT} you saved.` },
      { line: "sign", followed: true, why: `Signed from the team at ${WORKSHOP}.` },
    ],
    fix: [
      { text: "Shorten this one yourself, and keep checking each reply before it goes.", right: true, why: "It followed three of the four lines. A saved line makes a result likely, not certain: you still read each reply." },
      { text: "Delete the length line: it did not work this time, so it is no use.", why: "It followed the other three and will often keep to the length. Deleting the line loses that. Shorten this reply, and keep checking." },
      { text: "Send it as it is: three lines out of four is close enough.", why: "The customer reads every word. You check each reply against your lines before it goes." },
    ],
  },
  later: {
    when: "October",
    news: `The workshop is booked up. New orders now take ${NEW_WEEKS} weeks from the deposit. Nobody has changed the saved line from March.`,
    ask: "Reply to a customer asking when a kitchen dresser would be ready if they pay the deposit this week.",
    reply: [
      { id: "r1", text: "Hello, and thank you for choosing us to make your dresser." },
      { id: "r2", text: `If your deposit reaches us this week, it will be ready within ${OLD_WEEKS} weeks.`, wrong: true, fixed: "Once your deposit is paid, we will confirm the date it will be ready." },
      { id: "r3", text: "We will call you to agree a fitting date once the deposit is paid." },
      { id: "r4", text: `The team at ${WORKSHOP}` },
    ],
    fixed: "Never promise a lead time. Say we will confirm the date when the deposit is paid.",
    fix: [
      { text: "Change the saved line, so no lead time is in it, then check the reply.", right: true, why: `The saved line is where ${OLD_WEEKS} weeks comes from. Fix it there and the next reply is right too. Figures that change are safer kept out of saved lines.` },
      { text: "Correct this reply by hand, and leave the saved line as it is.", why: `The next reply will say ${OLD_WEEKS} weeks again. The cause is the saved line: fix it there.` },
      { text: "Turn saved instructions off for good, so it cannot happen again.", why: "You lose the four lines that work. Change or remove the one that is out of date." },
    ],
  },
};

export const FLUENT_MODULE_207: ModuleManifest = {
  n: 207,
  slug: "save-your-way-of-working",
  title: "Save your way of working",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [6],
  /* Invented: a web search finds no business of this name. */
  sim: { company: WORKSHOP, recents: ["Quote: painted pine wardrobe", "Reply: delay on a kitchen fitting", "Quote: oak staircase, Harbury Road", "Timber order for June"] },
  practiseLine: "3 past chats, 1 new case and 1 old line: save it, test it, keep it up to date",
  promise: "Teach your AI how you like things once, test it, and keep what it remembers up to date.",
  shuffleOptions: true,
  passMark: 4,
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "Save your way of working.",
      lead: "If you keep making the same corrections, such as spelling, prices, length or how you sign off, you can save them once. Your AI then starts every chat knowing how you like things. You still check each reply, and you keep the saved lines up to date.",
      note: "By the end you will have chosen what to save in {{tool}}, tested it on a new case and fixed a line that went out of date.",
      cta: "Start with what to save",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what to save",
      heading: "Correct it once, not every time.",
      lead: "Look for the corrections you keep typing.",
      cards: [
        { title: "The same fix, again and again", tag: "Spot it", body: "British spelling, prices with VAT, shorter emails, the right sign-off. If you have typed it three times, it is worth saving." },
        { title: "How you like things", tag: "Save this", tint: "ok", body: "Spelling, tone, length, layout, how you sign off and what your work is. Rules that are true in every chat." },
        { title: "One job's facts", tag: "Not here", tint: "warn", body: "A price for one customer or the details of one order. Saved for every chat, they turn up where they do not belong. Keep them in that job's chat or project." },
        { title: "People's details and passwords", tag: "Never", tint: "crit", body: "Names, phone numbers, addresses and passwords. Saved lines go into every chat: keep those in your company's own systems." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it lives",
      heading: "Four places your way of working can live.",
      lead: "The names differ in each tool. The idea is the same.",
      cards: [
        { title: "For every chat", tag: "Instructions", body: "Custom instructions, or Instructions for Claude. Short rules about how you work, used in every chat." },
        { title: "For one job", tag: "Projects", body: "A project keeps one job's files and instructions together, used only in that project's chats." },
        { title: "For one task", tag: "Skills", body: "A saved way of doing one task, such as a quote email. Some tools use it when it fits; or you pick it." },
        { title: "What it picks up", tag: "Memory", tint: "warn", body: "Some tools also remember details from your chats on their own. Look at what it has saved now and then, and delete what is wrong." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · test it",
      heading: "Test it on a new case.",
      lead: "Saved lines make a result likely, not certain.",
      cards: [
        { title: "Start a new chat", tag: "Fresh", body: "Some tools apply a change only to new chats. Test in a new one, not the chat you were in." },
        { title: "Give it something new", tag: "A real case", body: "Not the example you wrote the rule from: a new customer, a new job." },
        { title: "Check each line", tag: "One by one", tint: "warn", body: "Go down your saved lines and check the reply against each one. One can be missed even when the others work." },
        { title: "Keep checking", tag: "A habit", tint: "ok", body: "If a line is often missed, make it shorter and plainer. Read each reply before it goes, every time." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · keep it up to date",
      heading: "Old saved lines go out of date.",
      lead: "A saved line does not know that things have changed.",
      cards: [
        { title: "Figures change", tag: "Prices, times, names", tint: "warn", body: "Lead times, charges, opening hours, who to contact. Saved in spring, a line can still be quoted in autumn." },
        { title: "It sounds just as sure", tag: "No warning", tint: "crit", body: "An out-of-date line gives a confident, wrong answer. Nothing on the screen tells you it is old." },
        { title: "Fix the line, not the reply", tag: "At the source", tint: "ok", body: "Correct one reply and the next one repeats the mistake. Change or remove the saved line." },
        { title: "Read them when things change", tag: "Review", body: "New prices, a new process, a new manager: read your saved lines and memories again. In ChatGPT and Copilot, deleting a chat does not delete a saved memory." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Saved instructions and memory, in your tool, checked this month.",
      lead: "Where to save them, where to see what it remembers, and how to change it. Tap another tool to compare.",
      topics: ["instruct"],
      note: "You may not have all of this yet: your IT team can turn personalisation or memory off. Ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Your standing preferences: spelling, length, layout, tone and sign-off, saved once and used in every chat." },
        { title: "Never trust it with", tint: "crit", body: "Customer details, passwords, or figures that change, such as prices and lead times. Or your own check of each reply." },
        { title: "Who signs it off", tint: "I", body: "You. Test new lines on a new case, read each reply before it goes, and update your saved lines when things change." },
      ],
      note: "Keep this card. When something at work changes, ask: does a saved line still say the old thing?",
    },
  ],
  tracks: {
    general: {
      practises: [INSTRUCT_RUN],
      prove: [
        { kind: "choose", scenario: "You keep telling your AI to use British spelling and to sign off with your company's name.", stem: "What saves you repeating it?", options: ["Save both as standing instructions.", "Paste them into each new chat.", "Hope it learns them on its own."], answer: 0, why: "Saved once, they are used in every chat. You still check each reply." },
        { kind: "choose", scenario: "You are saving instructions for your customer emails.", stem: "Which line should stay out?", options: ["Keep emails under 120 words.", "A customer's phone number.", "Use British spelling."], answer: 1, why: "Saved lines go into every chat. Customer details stay in your company's own systems." },
        { kind: "choose", scenario: "You have just saved three new instructions.", stem: "What is the best test?", options: ["Read the instructions again slowly.", "Wait until a customer complains.", "Ask it something new; check each line."], answer: 2, why: "A new case in a new chat, checked line by line, shows what it follows and what it misses." },
        { kind: "choose", scenario: "A reply quotes last year's delivery charge. Your saved instructions still hold the old figure.", stem: "What do you change?", options: ["Only this reply, before it is sent.", "The saved line, then check the reply.", "Nothing: customers will understand."], answer: 1, why: "Fix it at the source, or the next reply repeats it. Figures that change are safer kept out of saved lines." },
        { kind: "choose", scenario: "You delete an old chat where you told your AI something that is no longer true.", stem: "Is the saved memory gone too?", options: ["Yes: deleting a chat deletes it all.", "Not always: check the saved memories.", "Only if you delete it within a day."], answer: 1, why: "ChatGPT and Copilot both say deleting a chat does not delete a saved memory. Look in the memory settings and delete it there." },
      ],
    },
  },
};
