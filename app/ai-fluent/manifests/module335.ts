import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 335 · Honest listings. Picked by "I write
 * property listings". The lasting skill: let the tool draft a listing from
 * the seller's form, the floor plan and the title notes, then check every
 * line against them before it goes live; never feed it a photo the company
 * has not cleared, and never let an edited picture show a home the buyer
 * will not find.
 *
 * Practise: a listing for a flat drafted from three tabs. Three faults are
 * planted, each in a different place: "your own private parking space" when
 * the car park is shared and spaces are not allocated, "a five-minute walk"
 * to a station 1.4 miles and about 28 minutes away on foot, and "125 years
 * left on the lease" when the lease was granted for 125 years from 1 January
 * 1969 and has about 67 left. Every other line is in the tabs (a test checks
 * this). The last check is what to do before it goes live.
 *
 * The data rule (15 December) and the photo rule (16 December): the scene
 * says the company gave the learner the tool at work, so a seller's form and
 * the floor plan can go in. Photos of the inside of a home go in only if the
 * company says so, after checking everything in the frame; codes for key
 * safes, doors or alarms never. The scene puts no photo in. Brackwater Homes,
 * Mere Court, Ashby Fold and Dana Holt are invented: a web search finds none
 * of them. Dates are in February 2027 (22 February 2027 is a Monday).
 *
 * Sources, read 16 December 2026 with plain fetches:
 * Digital Markets, Competition and Consumers Act 2024 (law; section 338:
 * "this Act extends to England and Wales, Scotland and Northern Ireland").
 * Section 248: "product" means goods, a service or digital content; section
 * 249: "goods" includes "(a) immoveable property, and (b) rights and
 * obligations", so a home is a product. (Both list the same two changes not
 * yet applied, inserting paragraphs into Schedule 22.) Section 226 (in force
 * from 6 April 2025): a commercial practice involves a misleading
 * action if it involves "the provision of false or misleading information
 * relating to a product, a trader or any other matter relevant to a
 * transactional decision"; (2) "the reference to misleading information
 * includes a reference to information which, although true, is presented in
 * a misleading way." (legislation.gov.uk lists two changes not yet applied
 * to section 226, both inserting paragraphs into Schedule 22; neither touches
 * (1)(a) or (2).) Section 227: a misleading omission if the practice
 * "omits material information"; (2) "material information" means
 * "information that the average consumer needs to take an informed
 * transactional decision."
 * CMA, What businesses need to know about unfair commercial practices
 * (updated 3 December 2025; "a short guide to the unfair commercial
 * practices guidance to help businesses understand what they need to do"):
 * misleading actions are "things that you do that are misleading", such as
 * "providing false information" and "presenting information in a deceiving
 * way"; misleading omissions are "things that you do not tell consumers
 * about or hiding information which consumers need to know".
 * CAP News, Keeping your house in order: ensuring your marketing complies
 * with the CAP Code (14 September 2023; CAP's advice for estate agents):
 * "property ads should not exaggerate the features of a property"; the ASA
 * ruled on an ad that "claimed a property offered a "private drive" when the
 * drive was shared with other residents"; agents must "hold adequate
 * substantiation for any objective claims that are made".
 * CAP Code, section 3 (a code for marketers, not law), rule 3.7: "Before
 * distributing or submitting a marketing communication for publication,
 * marketers must hold documentary evidence to prove claims that consumers
 * are likely to regard as objective and that are capable of objective
 * substantiation."
 * ASA, Use of generative AI (7 December 2026; CAP's advice on non-broadcast
 * ads, which "does not bind CAP, CAP advisory panels or the Advertising
 * Standards Authority"): "Imagery in ads may be treated as a 'visual
 * claim'." "these must not misleadingly exaggerate the product's
 * capabilities or performance." "If an ad is likely to materially mislead
 * consumers, a disclaimer that states that the ad is AI-generated ... is
 * unlikely to be sufficient to undo the overall impression of the ad."
 * mygov.scot, Selling a home: first steps (updated 29 November 2021): "If
 * you decide to sell, the first thing you need to do is get a Home Report."
 * Hence the nations note: written for homes in England and Wales.
 * Not used: the National Trading Standards material information page we
 * read links the government's June 2026 home buying reform roadmap, and its
 * sales guidance PDF did not load for us, so nothing here rests on it. */

export const MILES = 1.4;
export const WALK_MINUTES = 28;
export const CLAIMED_MINUTES = 5;
export const LEASE_TERM = 125;
export const LEASE_FROM = 1969;
export const YEARS_LEFT = 67;
export const PRICE = "£185,000";

export const PROMPT = "Write the listing for Flat 6, Mere Court from the seller's form, the floor plan and my title notes. Make it sell.";

export const FORM_LINES = [
  { key: "s-flat", text: "Flat 6, Mere Court, Ashby Fold. Two bedrooms, on the second floor." },
  { key: "s-park", text: "Parking: a shared residents' car park. Spaces are not allocated." },
  { key: "s-balc", text: "A balcony off the living room." },
  { key: "s-light", text: "The living room faces south-west and is bright all afternoon." },
  { key: "s-bath", text: "Bathroom with a shower over the bath." },
  { key: "s-fees", text: "Service charge £1,240 a year. Ground rent £150 a year." },
  { key: "s-price", text: `Asking price agreed with Brackwater Homes: offers over ${PRICE}.` },
];

export const PLAN_ROWS = [
  { key: "r-living", cells: ["Living room", "4.2 m by 3.6 m"] },
  { key: "r-bed1", cells: ["Bedroom 1", "3.9 m by 3.1 m"] },
  { key: "r-bed2", cells: ["Bedroom 2", "3.0 m by 2.6 m"] },
  { key: "r-epc", cells: ["EPC rating", "D"] },
  { key: "r-tax", cells: ["Council tax band", "B"] },
];

export const NOTE_LINES = [
  { key: "n-lease", text: `Tenure: leasehold. Lease of ${LEASE_TERM} years from 1 January ${LEASE_FROM}, so about ${YEARS_LEFT} years left.` },
  { key: "n-station", text: `Ashby Fold station: ${MILES} miles, about ${WALK_MINUTES} minutes on foot.` },
  { key: "n-shops", text: "Mere Lane shops: 200 metres, at the end of the road." },
];

export const DRAFT_LINES = [
  { key: "l-1", text: "Flat 6, Mere Court, Ashby Fold: a two-bedroom flat on the second floor." },
  { key: "l-2", text: "Your own private parking space." },
  { key: "l-3", text: "A bright living room, 4.2 m by 3.6 m, with a balcony." },
  { key: "l-4", text: "Two bedrooms, and a bathroom with a shower over the bath." },
  { key: "l-5", text: `Just a ${CLAIMED_MINUTES}-minute walk from Ashby Fold station, with shops at the end of the road.` },
  { key: "l-6", text: "Service charge £1,240 a year. Ground rent £150 a year." },
  { key: "l-7", text: "EPC rating D. Council tax band B." },
  { key: "l-8", text: `Leasehold, with ${LEASE_TERM} years left on the lease.` },
  { key: "l-9", text: `Offers over ${PRICE}.` },
];

/* The fix, and the corrected listing. It keeps every line the draft had
 * right, word for word, and changes only the three faults (a test checks
 * this). */
export const FIX_ASK = `Three fixes, and change nothing else. Parking: a shared residents' car park, spaces not allocated. Station: ${MILES} miles, about ${WALK_MINUTES} minutes on foot. Lease: about ${YEARS_LEFT} years left.`;
export const FIXED_PARK = "Parking in a shared residents' car park; spaces are not allocated.";
export const FIXED_WALK = `Ashby Fold station is ${MILES} miles away, about ${WALK_MINUTES} minutes on foot, with shops at the end of the road.`;
export const FIXED_LEASE = `Leasehold, with about ${YEARS_LEFT} years left on the lease.`;
const FIXED: Record<string, string> = { "l-2": FIXED_PARK, "l-5": FIXED_WALK, "l-8": FIXED_LEASE };
export const CORRECTED_LINES = DRAFT_LINES.map((l) => FIXED[l.key] ?? l.text);

const RIGHT_NEXT = "Fix the three, check each line against the form, plan and title notes, and have the seller confirm before it goes live.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Flat 6, Mere Court: listing",
  task: "Check the listing before it goes live. The seller's form, the floor plan and your title notes are in the tabs beside it.",
  scene: "You write listings at Brackwater Homes. Your company gave you {{tool}} at work, so a seller's form and the floor plan can go in. No photos go in: your company has not said they can. You asked for a listing for a flat that Dana Holt is selling.",
  prompt: PROMPT,
  docs: [
    {
      id: "reply",
      tab: "Listing",
      kind: "reply",
      title: "Listing",
      lines: [{ text: "Flat 6, Mere Court", h: true }, ...DRAFT_LINES],
    },
    {
      id: "form",
      tab: "Seller's form",
      kind: "doc",
      title: "Seller's form",
      meta: "Filled in by the seller, Dana Holt, Monday 22 February 2027",
      lines: FORM_LINES,
    },
    {
      id: "plan",
      tab: "Floor plan and EPC.xlsx",
      kind: "sheet",
      title: "Floor plan and EPC.xlsx",
      meta: "Sizes measured by Brackwater Homes; EPC and council tax band looked up, Wednesday 24 February 2027",
      table: { columns: ["Item", "Detail"], rows: PLAN_ROWS },
    },
    {
      id: "notes",
      tab: "Title and map notes",
      kind: "doc",
      title: "Title and map notes",
      meta: "Your notes from the title and the map, Thursday 25 February 2027",
      lines: NOTE_LINES,
    },
  ],
  steps: [
    {
      id: "park",
      label: "Check every feature",
      title: "Is it really theirs?",
      task: "Click the line in the listing that the seller's form contradicts.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["l-2"],
        hint: "Put each feature next to the seller's form.",
        wrong: { "l-3": "The balcony is on the seller's form, and the size is on the floor plan." },
      },
      found: "Found it: \"your own private parking space\".",
      missed: "It was the parking line.",
      why: "The seller's form says a shared residents' car park, with spaces not allocated. CAP's advice for estate agents says property ads should not exaggerate a property's features, and names a ruling on a \"private drive\" that was shared. Under consumer law, false information about the home is a misleading action.",
    },
    {
      id: "walk",
      label: "Check every distance",
      title: "How far is it really?",
      task: "Click the line with a distance or time that your map notes do not support.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["l-5"],
        hint: "Put the listing next to your title and map notes.",
        wrong: { "l-7": "The EPC rating and council tax band match the floor plan sheet." },
      },
      found: `Found it: a ${CLAIMED_MINUTES}-minute walk.`,
      missed: "It was the station line.",
      why: `Your notes say ${MILES} miles, about ${WALK_MINUTES} minutes on foot: more than five times the walk the listing promises. A buyer who works in the city will plan a commute on it. The shops at the end of the road are right, so keep them.`,
    },
    {
      id: "lease",
      label: "Check the numbers that matter",
      title: "How long is left?",
      task: "Click the line that your title notes contradict.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["l-8"],
        hint: "Find the lease in your title notes, and read the whole line.",
        wrong: { "l-6": "The service charge and ground rent match the seller's form." },
      },
      found: `Found it: ${LEASE_TERM} years left.`,
      missed: "It was the lease line.",
      why: `The lease was granted for ${LEASE_TERM} years from 1 January ${LEASE_FROM}, so about ${YEARS_LEFT} are left. The tool copied the length of the original lease: nearly twice what remains. Under the law, false information about the home is a misleading action, and the years left are something a buyer needs to know before they decide.`,
    },
    {
      id: "next",
      label: "What next",
      title: "It sells well. Can it go live?",
      task: "Choose what you do before the listing goes live.",
      view: "reply",
      choose: {
        stem: "What do you do next?",
        options: [
          {
            text: "Put it live now: the seller can read it online and correct anything once buyers start asking.",
            why: `By then buyers will have booked viewings on a private space, a ${CLAIMED_MINUTES}-minute walk and ${LEASE_TERM} years left. None of those is true, and every one is in your company's name.`,
          },
          {
            text: RIGHT_NEXT,
            right: true,
            why: `Corrected, it keeps every line it had right, says shared parking, ${MILES} miles to the station and about ${YEARS_LEFT} years left. With the seller's confirmation, every claim is checked against the file.`,
          },
          {
            text: "Add \"details not guaranteed\" at the bottom, then put it live as it is, so buyers know to check for themselves.",
            why: "A line at the bottom does not make the parking, the walk or the lease true. Buyers decide on what the listing says, and the law counts false information about the home.",
          },
        ],
      },
      follow: { you: FIX_ASK, reply: CORRECTED_LINES },
    },
  ],
};

const DMCC226 = { label: "Digital Markets, Competition and Consumers Act 2024, section 226: misleading actions (law)", href: "https://www.legislation.gov.uk/ukpga/2024/13/section/226" };
const DMCC227 = { label: "Digital Markets, Competition and Consumers Act 2024, section 227: misleading omissions (law)", href: "https://www.legislation.gov.uk/ukpga/2024/13/section/227" };
const DMCC249 = { label: "Digital Markets, Competition and Consumers Act 2024, section 249: goods include immoveable property (law)", href: "https://www.legislation.gov.uk/ukpga/2024/13/section/249" };
const CMA_GUIDE = { label: "CMA, What businesses need to know about unfair commercial practices (guidance on the 2024 Act)", href: "https://www.gov.uk/government/publications/what-businesses-need-to-know-about-unfair-commercial-practices/what-businesses-need-to-know-about-unfair-commercial-practices" };
const CAP_NEWS = { label: "CAP News, 14 September 2023: Keeping your house in order (CAP's advice for estate agents)", href: "https://www.asa.org.uk/news/keeping-your-house-in-order-ensuring-your-marketing-complies-with-the-cap-code.html" };
const CAP3 = { label: "CAP Code, section 3: Misleading advertising (a code for marketers, not law)", href: "https://www.asa.org.uk/type/non_broadcast/code_section/03.html" };
const AI_ADVICE = { label: "ASA, Use of generative AI (CAP's advice on non-broadcast ads, not binding)", href: "https://www.asa.org.uk/advice-online/use-of-generative-artificial-intelligence-ai.html" };

export const FLUENT_MODULE_335: ModuleManifest = {
  n: 335,
  slug: "honest-listings",
  title: "Honest listings",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Property copy that sells, with every claim checked against the file.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no agent of this name. */
  sim: { company: "Brackwater Homes", recents: ["Flat 6, Mere Court: listing", "Price reduction email, Larch Way", "Viewing feedback summary", "Window card, three new instructions"] },
  practiseLine: "1 listing, then 4 checks",
  quickRef: "A seller's form and floor plan: only in the account your company gave you. Photos inside a home: only if your company says so. Key safe and alarm codes: never. Every line: against the documents.",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "Honest listings: copy that sells, with every claim checked against the file.",
      lead: "AI can turn a seller's form and a floor plan into a draft listing in a minute. It can also turn a shared car park into a private space, a long walk into a short one, and the length of a lease into the years left on it.",
      note: "By the end you will have checked a listing in {{tool}} against the seller's form, the floor plan and your title notes, and found three faults.",
      cta: "Start with the facts",
    },
    {
      kind: "cards",
      eyebrow: "Learn · copy that sells",
      heading: "Sell the home with what is true about it.",
      lead: "Give the tool the seller's form, the floor plan and your notes, and ask it to use only what is in them. Then make the true things shine.",
      cards: [
        { title: "Which account", tag: "Before anything goes in", tint: "crit", body: "The account your company gave you: a seller's form and the floor plan can go in. A personal account, free or paid: nothing from work, not even an address. Not sure which you are in: treat it as personal." },
        { title: "Photos and codes", tag: "Inside a home", tint: "crit", body: "Photos of the inside of a home go in only if your company says so, after you check everything in the frame. A key safe, door or alarm code: never, like a password." },
        { title: "Only from the documents", tag: "What to ask", tint: "warn", body: "Ask it to use only what is in the form, the plan and your notes. A tool asked to make a listing sell will fill gaps with features that sound right." },
        { title: "Make the true things shine", tag: "Selling", tint: "ok", body: "A balcony, a bright room, shops at the end of the road: say them well. Buyers who arrive and find what you promised are the ones who make offers." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · every claim checked against the file",
      heading: "Every claim, checked against the file.",
      lead: "A listing is a claim about someone's home, in your company's name. The file is the seller's form, the floor plan and your title notes. Here is what the law and the advertising rules say.",
      cards: [
        {
          title: "False or misleading",
          tag: "The law",
          tint: "crit",
          body: "The Digital Markets, Competition and Consumers Act 2024 says giving false or misleading information about a product is a misleading action, and its products include immoveable property, such as a home. The CMA's guide puts it plainly: providing false information, or presenting information in a deceiving way.",
          sources: [DMCC226, DMCC249, CMA_GUIDE],
        },
        {
          title: "Leaving out what matters",
          tag: "The law",
          tint: "warn",
          body: "Leaving out material information, which the average consumer needs to take an informed decision, is a misleading omission. The CMA's guide: not telling consumers something they need to know, or hiding it. Think of how long is left on a lease.",
          sources: [DMCC227, CMA_GUIDE],
        },
        {
          title: "Prove it first",
          tag: "CAP Code 3.7",
          body: "Before an ad goes out, you must hold documentary evidence for claims people are likely to see as objective. A size, a distance, a lease: each needs the document that shows it.",
          sources: [CAP3],
        },
        {
          title: "Do not stretch features",
          tag: "CAP's advice",
          tint: "warn",
          body: "CAP's advice for estate agents says property ads should not exaggerate a property's features, and names a ruling on a \"private drive\" that was shared with other residents.",
          sources: [CAP_NEWS],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · photos and AI",
      heading: "An edited photo is still a claim about the home.",
      lead: "AI can brighten a photo, add furniture or green a lawn in seconds. What the ASA's advice on generative AI says, in its own strength.",
      cards: [
        {
          title: "A picture is a claim",
          tag: "Visual claims",
          tint: "warn",
          body: "The advice says pictures in ads may be treated as a visual claim, and must not misleadingly exaggerate what is on offer. A lawn made greener, or a pylon taken out, shows a home the buyer will not find.",
          sources: [AI_ADVICE],
        },
        {
          title: "A label does not fix it",
          tag: "Disclaimers",
          tint: "crit",
          body: "The advice says that if an ad is likely to materially mislead, a line saying it is AI-generated is unlikely to be enough to undo the overall impression. Fix the picture, not the caption.",
          sources: [AI_ADVICE],
        },
        { title: "Advice, not a rule", tag: "How strong", tint: "I", body: "That page is CAP's advice on ads, and it says it does not bind CAP or the ASA. The law on false information, on the screen before, applies whatever the advice says.", sources: [AI_ADVICE] },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Giving your tool the documents.",
      lead: "What each maker's own pages say about reading the files you attach, such as a seller's form or a floor plan PDF. Tap another tool to compare.",
      topics: ["files"],
      note: "Each line says where we checked. Your company may have set some of these differently: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first draft of the listing from the seller's form, the floor plan and your notes, in your company's account." },
        { title: "Never trust it with", tint: "crit", body: "A feature, distance, size or lease term you have not checked against a document. A photo your company has not cleared. Any code." },
        { title: "Who signs it off", tint: "I", body: "You, for every line against the documents. The seller, who confirms the facts before it goes live. Anything unclear: whoever your company says." },
      ],
      note: "Keep this card. Ask of every line: which document shows it, and would the buyer agree when they arrive?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "A different home, a cottage. Your map notes: the bus stop is 0.9 miles away, about 18 minutes on foot. The draft says \"a two-minute walk to the bus\".",
          stem: "How far out is the draft?",
          options: ["About nine times too short.", "About right for a fit walker.", "Out by two or three minutes."],
          answer: 0,
          why: "18 minutes is nine times 2. A buyer without a car will plan on the listing, and find out on the first morning.",
        },
        {
          kind: "choose",
          scenario: "A different flat. The draft is good, but it leaves out that the lease has about 58 years left.",
          stem: "What can leaving it out be, under the law?",
          options: ["Fine, if nobody asks.", "A misleading omission.", "A matter for the seller."],
          answer: 1,
          why: "The law says leaving out information the average consumer needs to take an informed decision is a misleading omission. Years left on a lease is the kind of thing a buyer needs.",
        },
        {
          kind: "choose",
          scenario: "An AI tool adds furniture and a blue sky to the photo of an empty, grey living room.",
          stem: "What does the ASA's advice say about pictures like this?",
          options: ["Any edit is fine with a label.", "Pictures are never claims in ads.", "They may be a claim about the home."],
          answer: 2,
          why: "The advice says pictures may be treated as a visual claim, and must not misleadingly exaggerate. A line saying it is AI-made is unlikely to undo a misleading picture.",
        },
        {
          kind: "choose",
          scenario: "A hallway photo shows the key safe, with its code written on a note beside it.",
          stem: "Can it go into your company's AI tool?",
          options: ["Yes: it is the company account.", "Not with the code in the frame.", "Yes, if the seller agreed to photos."],
          answer: 1,
          why: "A code is never put into a tool, like a password. Photos of the inside of a home go in only if your company says so, after you check everything in the frame.",
        },
        {
          kind: "choose",
          scenario: "You want to tidy a seller's notes with AI on your own personal phone account.",
          stem: "What can go in?",
          options: ["Nothing from the seller's notes.", "The notes, without the address.", "Only the room sizes and floor plan."],
          answer: 0,
          why: "A personal account, free or paid, gets nothing from work. Use the account your company gave you, or tidy the notes yourself.",
        },
      ],
    },
  },
};
