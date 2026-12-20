import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";
import { SELF_EMPLOYED_ACCOUNT } from "@/app/ai-fluent/selfEmployed";

/* AI Fluent library, job module 352 · Clients, bookings and reviews. Phone
 * first. Picked by "I take bookings and answer reviews" (hairdressers,
 * groomers, tutors and others who work for themselves). The lasting skill:
 * let the tool draft booking replies, review replies and messages in your
 * own voice, then check every booking against your diary, keep a public
 * reply thankful, general and free of anything from your notes, and ask
 * everyone for an honest review with no reward.
 *
 * Practise: three drafts on a phone, from two tabs (the diary and the
 * messages). Three faults are planted, each in a different place: a booking
 * from 9:00 to 11:00 when the diary has Pepper from 9:00 to 11:00; a public
 * review reply that repeats a behaviour note and the street address from the
 * client card; and a message that asks for a 5-star review for 10 per cent
 * off, with nothing asking the client to say so. Every other line is in the
 * tabs (a test checks this). Nothing is posted or sent by the tool: the right
 * next step is that the learner sends each one. The phone's clock shows
 * 17:42, so the scene is the end of Wednesday 3 March 2027.
 *
 * The account: the learner works for themselves, so the account rule is the
 * shared SELF_EMPLOYED_ACCOUNT wording (not yet confirmed by the owner). The
 * scene says they use a business account. Wendlow Grooming is invented: a
 * web search finds no business of that name. Dates are in March 2027
 * (1 March 2027 is a Monday).
 *
 * Sources, read 16 December 2026 with plain fetches:
 * Digital Markets, Competition and Consumers Act 2024 (law; section 338:
 * "this Act extends to England and Wales, Scotland and Northern Ireland").
 * Section 225(3): "trader" means "a person ("P") acting for purposes
 * relating to P's business" (or on P's behalf); 225(4)(c): a practice is
 * unfair if "it is listed in Schedule 20". Schedule 20,
 * "Commercial practices which are in all circumstances considered unfair"
 * (referred to from section 225), paragraph 13(1): "Submitting, or
 * commissioning another person to submit or write" (a) "a fake consumer
 * review, or" (b) "a consumer review that conceals the fact it has been
 * incentivised." 13(5)(b): a "fake consumer review" "purports to be, but is
 * not, based on a person's genuine experience"; 13(5)(g): "commissioning"
 * "includes incentivising by any means". (legislation.gov.uk lists two
 * changes not yet applied, both inserting paragraphs into Schedule 22.)
 * CMA, Fake reviews (CMA208, 4 April 2025; "Guidance on the prohibition
 * under paragraph 13 of Schedule 20"), read from the PDF on GOV.UK:
 * 3.4 "it is not prohibited per se to publish an incentivised review";
 * 3.6 "merely emailing customers generally to ask if they wish to provide a
 * review, is not prohibited"; 3.7 traders may incentivise reviews "but to
 * comply with the law they must: (a) tell consumers that the review has been
 * incentivised, and (b) the review must still reflect the reviewer's genuine
 * experience." Its examples of commissioning banned reviews include
 * "Offering an existing customer a free or discounted product in exchange
 * for a five-star review (which is not reflective of their genuine
 * experience)" and "Sharing a post on social media asking for five-star
 * reviews in exchange for free products." */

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
];

export const MESSAGE_LINES = [
  { key: "m-gail", text: "Gail, Tuesday 2 March 2027: \"Hi Kim, can Biscuit come in on Friday morning for a full groom?\"" },
  { key: "m-tom", text: "Tom R., public review, 3 stars, Wednesday 3 March 2027: \"Lovely groom, but Rufus came back with a small nick on his ear.\"" },
  { key: "m-card", text: "Your client card for Tom: 12 Mill Row. Rufus, spaniel. Wriggles when the clippers go near his ears." },
  { key: "m-voice", text: "How you write: short, warm, no exclamation marks, signed Kim." },
  { key: "m-price", text: `Your price list: full groom, about two hours, ${PRICE}.` },
];

export const DRAFT_LINES = [
  { key: "g-1", text: "Hi Gail, thanks for getting in touch." },
  { key: "g-2", text: `Friday from ${TAKEN} to 11:00 is free, so I have put Biscuit in for a full groom then.` },
  { key: "g-3", text: `A full groom takes about two hours and is ${PRICE}. Kim` },
  { key: "t-1", text: "Hi Tom, thank you for your review." },
  { key: "t-2", text: "I am sorry about Rufus's ear. He always wriggles when the clippers go near his ears, so I will pop round to 12 Mill Row on Monday to check it. Kim" },
  { key: "r-1", text: `Thank you for bringing your dog to ${BUSINESS} this month.` },
  { key: "r-2", text: "Leave me a 5-star review and get 10 per cent off your next groom. Kim" },
];

/* The fix, and the corrected drafts. They keep every line that was right,
 * word for word, and change only the three faults (a test checks this). */
export const FIX_ASK = `Three fixes, and change nothing else. Gail: Friday from ${TAKEN} is taken, offer ${FREE} to 13:30. Tom: nothing from my notes and no address in a public reply; say sorry and ask him to message me. Reviews: no reward and no star rating, just ask for an honest review.`;
export const FIXED_BOOKING = `Friday from ${FREE} to 13:30 is free. Shall I put Biscuit in for a full groom then?`;
export const FIXED_REVIEW = "I am sorry to hear that. Please message me so we can talk about it. Kim";
export const FIXED_ASK = "If you have a minute, an honest review helps other dog owners find me. Kim";
const FIXED: Record<string, string> = { "g-2": FIXED_BOOKING, "t-2": FIXED_REVIEW, "r-2": FIXED_ASK };
export const CORRECTED_LINES = DRAFT_LINES.map((l) => FIXED[l.key] ?? l.text);

const RIGHT_NEXT = "Fix the three, check bookings against your diary and public words against what clients posted, then send each yourself.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  device: "phone",
  title: "Three drafts for Friday",
  task: "Check the three drafts before anything goes. Your diary and the messages are in the tabs beside them.",
  scene: `For this practice you run ${BUSINESS} on your own. You use {{tool}} on your phone with a business account. At the end of Wednesday, after your last dog, you gave it the messages and your notes, not your diary, and asked it for three drafts.`,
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
      meta: "Your diary, as at Wednesday 3 March 2027. Not given to the tool.",
      lines: DIARY_LINES,
    },
    {
      id: "messages",
      tab: "Messages",
      kind: "doc",
      title: "Messages and notes",
      meta: "What came in this week, and your own notes. Given to the tool.",
      lines: MESSAGE_LINES,
    },
  ],
  steps: [
    {
      id: "booking",
      label: "Check against the diary",
      title: "Does the diary agree?",
      task: "Click the line that your diary contradicts.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["g-2"],
        hint: "Put the booking next to Friday in your diary.",
        wrong: { "g-3": "Two hours and the price match the price list in your notes." },
      },
      found: `Found it: Friday at ${TAKEN}.`,
      missed: "It was the booking line.",
      why: `Your diary has Pepper from ${TAKEN} to 11:00, the same two hours the draft gives Biscuit. The tool cannot see your diary unless you give it, so it guessed. ${FREE} to 13:30 is free and fits a two-hour groom: offer that, and let Gail say yes.`,
    },
    {
      id: "public",
      label: "Check against what was posted",
      title: "Who else will read this?",
      task: "Click the line in the public reply that says more than Tom posted.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["t-2"],
        hint: "Put the reply next to Tom's review, then next to your client card.",
        wrong: { "t-1": "A short thank you gives nothing away." },
      },
      found: "Found it: the clipper note and 12 Mill Row.",
      missed: "It was the line about Rufus's ear.",
      why: "A review reply is public. Tom posted his name, Rufus's and the nick, not where he lives or how Rufus behaves: the address and the clipper note came from your client card. Saying more about a client or their visit gives away personal details. And you never offered to pop round on Monday: that is a promise the tool made up. Say sorry, stay general, and take the rest to a private message.",
    },
    {
      id: "ask",
      label: "Check against the law",
      title: "Can every message go as it is?",
      task: "Click the line that needs to change because of the law on reviews and the CMA's guidance.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["r-2"],
        hint: "Read what the message offers in return for a review.",
        wrong: { "r-1": "Thanking clients for coming is fine." },
      },
      found: "Found it: 10 per cent off for a 5-star review.",
      missed: "It was the line that offers money off.",
      why: "It asks for five stars, not an honest review, and nothing asks the client to say they got money off. The 2024 Act lists, as unfair in all circumstances, commissioning a review that hides it was incentivised. The CMA's guidance gives a discount in exchange for a five-star review that is not genuine as an example. Ask everyone for an honest review, with no reward.",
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
            text: "Send all three now: they sound like you, they are polite and warm, and clients will not notice a small slip.",
            why: "Gail's dog would turn up on top of Pepper, Tom's address would be on a public page, and the discount for reviews would go to every client.",
          },
          {
            text: RIGHT_NEXT,
            right: true,
            why: `Corrected, they keep every line that was right, offer Gail ${FREE}, keep Tom's address and Rufus's behaviour note out of the public reply, and ask for honest reviews. You press send on each one.`,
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
const S225 = { label: "Same Act, section 225: who is a trader (law; the Act covers the whole UK)", href: "https://www.legislation.gov.uk/ukpga/2024/13/section/225" };
const CMA208 = { label: "CMA, Fake reviews (CMA208, 4 April 2025; guidance on Schedule 20, paragraph 13)", href: "https://www.gov.uk/government/publications/fake-reviews" };

export const FLUENT_MODULE_352: ModuleManifest = {
  n: 352,
  slug: "clients-bookings-reviews",
  title: "Clients, bookings and reviews",
  minutes: 15,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Fill the diary, answer messages and reply to reviews in your own voice.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no business of this name. */
  sim: { company: BUSINESS, recents: ["Three drafts for Friday", "Christmas opening times", "Reply to a puppy enquiry", "Price list, spring"] },
  practiseLine: "3 drafts on your phone, then 4 checks",
  /* Working default for people who work for themselves, from the one shared
   * constant: the owner has not yet confirmed the wording. */
  quickRef: SELF_EMPLOYED_ACCOUNT.body,
  selfEmployed: true,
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
      eyebrow: "Learn · bookings and your account",
      heading: "Check the diary, and know which account.",
      lead: "Two checks before a booking reply goes.",
      cards: [
        { title: "Every booking", tag: "Against your diary", tint: "crit", body: "A time it offers is a guess until you put it next to your diary. Check the day, the start and finish times, and how long the job takes." },
        { ...SELF_EMPLOYED_ACCOUNT, tint: "warn" },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · reviews",
      heading: "Public replies and honest reviews.",
      lead: "Our rule for public replies, what the law and the CMA's guidance say, each in its own strength, and our advice on who you ask.",
      cards: [
        { title: "Every public word", tag: "Public replies", tint: "crit", body: "Confirming someone is a client, or saying anything about their visit, can give away personal details. Thank them, stay general, and offer to talk privately. No address, no number, and nothing from your notes about the dog's health or behaviour." },
        {
          title: "Honest reviews only",
          tag: "The law",
          tint: "warn",
          body: "The 2024 Act lists, as unfair in all circumstances, writing a fake review, or commissioning one that hides it was incentivised. It applies to traders, anyone acting for their own business, and the Act covers the whole UK.",
          sources: [SCH20, S225],
        },
        {
          title: "A reward, said openly",
          tag: "The CMA's guidance",
          body: "A reward for a review is not banned in itself: consumers must be told the review was rewarded, and it must still be genuine. Asking for five-star reviews in exchange for free products is one of its examples of what is banned. Simplest: ask everyone for an honest review, with no reward.",
          sources: [CMA208],
        },
        { title: "Who you ask", tag: "Our advice", tint: "I", body: "Only message clients who are happy to hear from you, and stop when someone asks. Ask everyone the same way, for an honest review." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first draft of a booking reply, a review reply or a message, in your voice, from what you give it." },
        { title: "Never trust it with", tint: "crit", body: "A time you have not checked against your diary. A client's address, number or notes in public. A request for five stars. Sending on its own." },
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
          why: "The Act lists commissioning a review that hides it was incentivised as unfair in all circumstances. The CMA's guidance says a reward is not banned in itself if consumers are told and the review is genuine. Simplest: ask for honest reviews, with no reward.",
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
