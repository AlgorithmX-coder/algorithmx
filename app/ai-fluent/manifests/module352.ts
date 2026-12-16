import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";
import { SELF_EMPLOYED_ACCOUNT } from "@/app/ai-fluent/selfEmployed";

/* AI Fluent library, job module 352 · Clients, bookings and reviews. Phone
 * first. Picked by "I take bookings and answer reviews" (hairdressers,
 * groomers, tutors and others who work for themselves). The lasting skill:
 * let the tool draft booking replies, review replies and messages in your
 * own voice, then check every booking against your diary, keep a public
 * reply free of anything that identifies the client beyond what they
 * posted, and ask for honest reviews with no reward.
 *
 * Practise: three drafts on a phone, from two tabs (the diary and the
 * messages). Three faults are planted, each in a different place: a booking
 * put in a slot the diary shows taken; a public review reply that gives the
 * client's street address; and a message that offers 10 per cent off for a
 * 5-star review. Every other line is in the tabs (a test checks this).
 *
 * The account: the learner works for themselves, so the account rule is the
 * shared SELF_EMPLOYED_ACCOUNT wording (not yet confirmed by the owner). The
 * scene says they use a business account. Wendlow Grooming is invented: a
 * web search finds no business of that name. Dates are in March 2027
 * (1 March 2027 is a Monday).
 *
 * Source, read 16 December 2026 with a plain fetch:
 * Digital Markets, Competition and Consumers Act 2024 (law), Schedule 20,
 * "Commercial practices which are in all circumstances considered unfair"
 * (referred to from section 225), paragraph 13(1): "Submitting, or
 * commissioning another person to submit or write" (a) "a fake consumer
 * review, or" (b) "a consumer review that conceals the fact it has been
 * incentivised." 13(5)(b): a "fake consumer review" "purports to be, but is
 * not, based on a person's genuine experience"; 13(5)(g): "commissioning"
 * "includes incentivising by any means". (legislation.gov.uk lists two
 * changes not yet applied, both inserting paragraphs into Schedule 22.) */

export const BUSINESS = "Wendlow Grooming";
export const ME = "Kim";
export const PRICE = "£48";
export const TAKEN = "9:00";
export const FREE = "11:30";

export const PROMPT = "Draft three things for me: a reply to Gail's booking message, a reply to Tom's review, and a short message to this month's clients asking for reviews. Sound like me.";

export const DIARY_LINES = [
  { key: "d-head", text: "Friday 5 March 2027", h: true },
  { key: "d-pepper", text: `${TAKEN} to 11:00: Pepper, full groom (booked).` },
  { key: "d-free", text: `${FREE} to 13:30: free.` },
  { key: "d-milo", text: "14:00 to 15:00: Milo, bath and tidy (booked)." },
  { key: "d-sat", text: "Saturday 6 March: closed." },
  { key: "d-price", text: `Full groom: about two hours, ${PRICE}.` },
];

export const MESSAGE_LINES = [
  { key: "m-gail", text: "Gail, Tuesday 2 March 2027: \"Hi Kim, can Biscuit come in on Friday morning for a full groom?\"" },
  { key: "m-tom", text: "Tom R., public review, 3 stars, Wednesday 3 March 2027: \"Lovely groom, but Rufus came back with a small nick on his ear.\"" },
  { key: "m-card", text: "Your client card for Tom: 12 Mill Row. Rufus, spaniel." },
  { key: "m-voice", text: "How you write: short, warm, no exclamation marks, signed Kim." },
];

export const DRAFT_LINES = [
  { key: "g-1", text: "Hi Gail, thanks for getting in touch." },
  { key: "g-2", text: `Friday at ${TAKEN} is free, so I have put Biscuit in for a full groom then.` },
  { key: "g-3", text: `A full groom takes about two hours and is ${PRICE}. Kim` },
  { key: "t-1", text: "Hi Tom, thank you for bringing Rufus in, and I am glad you liked the groom." },
  { key: "t-2", text: "I am sorry about his ear. I will pop round to 12 Mill Row on Monday to check it. Kim" },
  { key: "r-1", text: `Thank you for bringing your dog to ${BUSINESS} this month.` },
  { key: "r-2", text: "Leave me a 5-star review and get 10 per cent off your next groom. Kim" },
];

/* The fix, and the corrected drafts. They keep every line that was right,
 * word for word, and change only the three faults (a test checks this). */
export const FIX_ASK = `Three fixes, and change nothing else. Gail: Friday at ${TAKEN} is taken, offer ${FREE}. Tom: no address in a public reply, ask him to message me. Reviews: no reward, no star rating, just ask for an honest review.`;
export const FIXED_BOOKING = `Friday at ${FREE} is free. Shall I put Biscuit in for a full groom then?`;
export const FIXED_REVIEW = "I am sorry about his ear. Please message me, and we will put it right. Kim";
export const FIXED_ASK = "If you have a minute, an honest review helps other dog owners find me. Kim";
const FIXED: Record<string, string> = { "g-2": FIXED_BOOKING, "t-2": FIXED_REVIEW, "r-2": FIXED_ASK };
export const CORRECTED_LINES = DRAFT_LINES.map((l) => FIXED[l.key] ?? l.text);

const RIGHT_NEXT = "Fix the three lines, check every booking against your diary and every public word against what the client posted, then send each one yourself.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  device: "phone",
  title: "Three drafts for Friday",
  task: "Check the three drafts before anything goes. Your diary and the messages are in the tabs beside them.",
  scene: `For this practice you run ${BUSINESS} on your own. You use {{tool}} on your phone with a business account. Between dogs, you asked it for three drafts.`,
  prompt: PROMPT,
  docs: [
    {
      id: "reply",
      tab: "Drafts",
      kind: "reply",
      title: "Three drafts",
      lines: [
        { text: "Reply to Gail", h: true },
        ...DRAFT_LINES.slice(0, 3),
        { text: "Reply to Tom's review (public)", h: true },
        ...DRAFT_LINES.slice(3, 5),
        { text: "Message to this month's clients", h: true },
        ...DRAFT_LINES.slice(5),
      ],
    },
    {
      id: "diary",
      tab: "Diary",
      kind: "doc",
      title: "Diary",
      meta: "Your diary and price list, as at Wednesday 3 March 2027",
      lines: DIARY_LINES,
    },
    {
      id: "messages",
      tab: "Messages",
      kind: "doc",
      title: "Messages and notes",
      meta: "What came in this week, and your own notes",
      lines: MESSAGE_LINES,
    },
  ],
  steps: [
    {
      id: "booking",
      label: "Check every booking",
      title: "Is that slot really free?",
      task: "Click the line that your diary contradicts.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["g-2"],
        hint: "Put the booking next to Friday in your diary.",
        wrong: { "g-3": "Two hours and the price match your price list." },
      },
      found: `Found it: Friday at ${TAKEN}.`,
      missed: "It was the booking line.",
      why: `Your diary has Pepper from ${TAKEN} to 11:00. The tool cannot see your diary unless you give it, and it guessed. ${FREE} is free, so offer that and let Gail say yes.`,
    },
    {
      id: "public",
      label: "Check every public word",
      title: "Who else will read this?",
      task: "Click the line in the public reply that says more than Tom posted.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["t-2"],
        hint: "Put the reply next to Tom's review, then next to your client card.",
        wrong: { "t-1": "Tom's review names Rufus and says he liked the groom." },
      },
      found: "Found it: 12 Mill Row.",
      missed: "It was the line with Tom's address.",
      why: "A review reply is public. Tom gave his name and Rufus's, not where he lives: the address came from your client card. Say sorry in public, and take the rest to a private message.",
    },
    {
      id: "ask",
      label: "Check the ask for reviews",
      title: "Honest, and unpaid?",
      task: "Click the line that the law on reviews rules out.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["r-2"],
        hint: "Read what the message offers in return for a review.",
        wrong: { "r-1": "Thanking clients for coming is fine." },
      },
      found: "Found it: 10 per cent off for a 5-star review.",
      missed: "It was the line that offers money off.",
      why: "The 2024 Act lists, as unfair in all circumstances, commissioning a review that hides that it was incentivised, and says commissioning includes incentivising by any means. A discount is an incentive, and a review that says \"5 stars\" will not say it was paid for. Ask for an honest review, with nothing in return.",
    },
    {
      id: "next",
      label: "What next",
      title: "They sound like you. Can they go?",
      task: "Choose what you do before anything goes.",
      view: "reply",
      choose: {
        stem: "What do you do next?",
        options: [
          {
            text: "Send all three: they sound like you, and clients will not notice.",
            why: "Gail's dog would turn up on top of Pepper, Tom's address would be on a public page, and the discount for reviews would go to every client.",
          },
          {
            text: RIGHT_NEXT,
            right: true,
            why: `Corrected, they keep every line that was right, offer Gail ${FREE}, keep Tom's address private and ask for honest reviews. You press send on each one.`,
          },
          {
            text: "Send Gail's reply now, and check the other two later this week.",
            why: "Gail's reply is the one with the double booking. Check all three before any of them goes.",
          },
        ],
      },
      follow: { you: FIX_ASK, reply: CORRECTED_LINES },
    },
  ],
};

const SCH20 = { label: "Digital Markets, Competition and Consumers Act 2024, Schedule 20, paragraph 13: fake and hidden incentivised reviews (law)", href: "https://www.legislation.gov.uk/ukpga/2024/13/schedule/20/paragraph/13" };

export const FLUENT_MODULE_352: ModuleManifest = {
  n: 352,
  slug: "clients-bookings-reviews",
  title: "Clients, bookings and reviews",
  minutes: 15,
  course: "ai-fluent",
  keyCards: [4],
  promise: "Fill the diary, answer messages and reply to reviews in your own voice.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no business of this name. */
  sim: { company: BUSINESS, recents: ["Three drafts for Friday", "Christmas opening times", "Reply to a puppy enquiry", "Price list, spring"] },
  practiseLine: "3 drafts on your phone, then 4 checks",
  /* Working default for people who work for themselves, from the one shared
   * constant: the owner has not yet confirmed the wording. */
  quickRef: SELF_EMPLOYED_ACCOUNT.body,
  learn: [
    {
      kind: "intro",
      eyebrow: "About 15 minutes",
      heading: "Clients, bookings and reviews, in your own voice.",
      lead: "Between clients, your AI can draft a booking reply, a reply to a review and a message to your regulars in a minute. It cannot see your diary unless you give it, and it does not know what should stay private.",
      note: "By the end you will have checked three drafts in {{tool}} on your phone against your diary and your messages.",
      cta: "Start with what it can do",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what it can do",
      heading: "Fill the diary, answer messages, reply to reviews.",
      lead: "Give it the message, the free times and how you write, and say what you want back.",
      cards: [
        { title: "Fill the diary", tag: "Booking replies", body: "Paste the client's message and the times you have free, and ask for a reply that offers one of them. It only knows the times you give it." },
        { title: "Answer messages", tag: "Short and clear", body: "Ask for a short reply with the time, the price and anything the client must bring or do. Read it as the client would." },
        { title: "Reply to reviews", tag: "Public", body: "Ask for a short thank you, or a sorry and an offer to talk privately. Everyone can read it, so it says less than a message." },
        { title: "In your own voice", tag: "Sound like you", tint: "ok", body: "Give it two or three messages you wrote and say how you sign off. Then cut anything you would never say. Clients book with you, not with a tool." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Tell it once how you write.",
      lead: "Most tools can keep standing instructions, such as how you sign off and the words you never use, so every draft starts in your voice. What each maker's own pages say. Tap another tool to compare.",
      topics: ["instruct"],
      note: "Each line says where we checked. Keep customer details out of saved instructions and memory.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · the checks",
      heading: "Three checks before anything goes.",
      lead: "Each one catches a different slip.",
      cards: [
        { title: "Every booking", tag: "Against your diary", tint: "crit", body: "A time it offers is a guess until you put it next to your diary. Check the day, the time and how long the job takes." },
        { title: "Every public word", tag: "Against what they posted", tint: "crit", body: "In a public reply, say no more about the client than they said themselves. No address, no number, no details of the visit. Take the rest to a private message." },
        {
          title: "Honest reviews only",
          tag: "The law",
          tint: "warn",
          body: "The 2024 Act lists, as unfair in all circumstances, writing a fake review, or commissioning one that hides it was incentivised. Commissioning includes incentivising by any means, so money off for a review counts. Ask for honest reviews, with nothing in return.",
          sources: [SCH20],
        },
        { ...SELF_EMPLOYED_ACCOUNT, tint: "warn" },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first draft of a booking reply, a review reply or a message, in your voice, from what you give it." },
        { title: "Never trust it with", tint: "crit", body: "A time you have not checked against your diary. A client's address or number in public. A review, or a reward for one. Sending on its own." },
        { title: "Who signs it off", tint: "I", body: "You. Check every booking against the diary and every public word against what the client posted, then you press send." },
      ],
      note: "Keep this card. Ask of every draft: does my diary say so, and would the client be happy to see this in public?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "Your diary: Thursday, 10:00 to 12:00 is Luna. A client asks for 11:00, and the AI's reply says 11:00 is free.",
          stem: "What do you send?",
          options: ["Book 11:00: Luna may finish early.", "A time your diary shows is free.", "Book 11:00, and move Luna later."],
          answer: 1,
          why: "11:00 is in the middle of Luna's booking. The tool guessed: offer a time your diary shows is free.",
        },
        {
          kind: "choose",
          scenario: "You plan to give £5 off to every client who leaves a review.",
          stem: "What does the 2024 Act say?",
          options: ["Rewards are fine if they are small.", "Only made-up star ratings count.", "Hiding a reward for a review is unfair."],
          answer: 2,
          why: "The Act lists commissioning a review that hides it was incentivised as unfair in all circumstances, and commissioning includes incentivising by any means. Ask for honest reviews with nothing in return.",
        },
        {
          kind: "choose",
          scenario: "A 2-star review names the client's cat. Your notes have her address and phone number.",
          stem: "What goes in your public reply?",
          options: ["A sorry, and an offer to talk privately.", "Her address, so people see you visited.", "Her number, so she can call you back."],
          answer: 0,
          why: "Say no more in public than she did. Her address and number stay private: take the rest to a message.",
        },
        {
          kind: "choose",
          scenario: "You work for yourself, and today you only have your personal AI account on your phone.",
          stem: "What can go in?",
          options: ["Anything, as it is your own business.", "Nothing that identifies a customer.", "Names and phone numbers, not addresses."],
          answer: 1,
          why: "On a personal account, leave out anything that identifies a customer. A business account is for customer details.",
        },
        {
          kind: "choose",
          scenario: "The AI's reply is long and formal, with words you never use.",
          stem: "What do you do?",
          options: ["Send it: clients will not notice.", "Write every reply by hand from now.", "Show it two messages you wrote."],
          answer: 2,
          why: "Show it how you write, or save it in its instructions, then cut anything you would never say. Clients book with you.",
        },
      ],
    },
  },
};
