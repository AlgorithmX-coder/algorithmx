import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 325 · Risk assessments and toolbox talks
 * (note 07, T8). Note 07 says a competent health and safety professional
 * reviews this module's file, so it teaches no controls at all: the
 * learner checks a generic draft against facts anyone can verify (the
 * site visit notes, the booking, the crew's comments). A gap that affects
 * safety stops the work until the competent person has dealt with it, and
 * the competent person writes or rewrites the assessment with the crew:
 * a checked AI draft is never the assessment. No safe distance, rule of
 * thumb or control measure appears anywhere.
 *
 * The one rule quoted is HSE's, about its own example risk assessments,
 * re-opened on 16 December 2026: "Do not just copy an example and put your
 * company name to it as that would not satisfy the law and would not protect
 * your employees. You must think about the specific hazards and controls your
 * business needs." Quoted whole, so the safety reason is not cut (Risk assessment
 * template and examples, page last updated 10 June 2024). HSE is Britain's
 * national regulator for workplace health and safety: "HSE regulates to
 * protect people against ill health, injury or death from work activities in
 * Great Britain" (How HSE regulates, updated 16 March 2023). HSENI is "the
 * lead body" for Northern Ireland (About HSENI). Hence the nations note on
 * the catalogue row. That an AI draft is no different is our
 * reading, and the module says so.
 *
 * Practise: an AI draft from a generic template. Planted (T8's traps): an
 * overhead power line in the visit notes that the draft never mentions, a
 * school next door it never mentions, and access by ladders when the visit
 * notes say a scaffold is booked. The company, the street and the people
 * are fictional. */

export const HSE = {
  quote: "Do not just copy an example and put your company name to it as that would not satisfy the law and would not protect your employees. You must think about the specific hazards and controls your business needs",
  href: "https://www.hse.gov.uk/simple-health-safety/risk/risk-assessment-template-and-examples.htm",
  updated: "10 June 2024",
  read: "16 December 2026",
};

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Sallow Terrace gutters: draft risk assessment",
  task: "Check the draft against your visit notes and the crew's comments. Whatever you find goes to Ruth, who your company names as competent: she writes the assessment with the crew.",
  scene: "Your company is replacing the gutters and fascias on four terraced houses next week. You visited on Monday. You asked {{tool}} for a draft risk assessment and method statement from your usual template. It came back complete, with every heading filled in.",
  prompt: "Draft a risk assessment and method statement for replacing the gutters and fascias at 1 to 4 Sallow Terrace next week, from our usual template. My visit notes are attached.",
  docs: [
    {
      id: "reply",
      tab: "The draft",
      kind: "reply",
      title: "The draft",
      lines: [
        { text: "Risk assessment and method statement: 1 to 4 Sallow Terrace", h: true },
        { text: "Work: remove and replace gutters, downpipes and fascias to the front of four houses.", key: "work" },
        { text: "Access: work from ladders, moved along the front of each house.", key: "access" },
        { text: "Hazards: working at height, falling materials, manual handling, sharp edges, weather.", key: "hazards" },
        { text: "Public: keep the pavement clear below the work area.", key: "public" },
        { text: "Waste: old gutters into the skip at the end of the terrace.", key: "waste" },
        { text: "This assessment is complete and ready to sign.", key: "ready" },
      ],
    },
    {
      id: "notes",
      tab: "Visit notes",
      kind: "doc",
      title: "Site visit notes: Sallow Terrace",
      meta: "Your notes from Monday's visit",
      lines: [
        { text: "Four houses, two storeys, gutters at about 6 m.", key: "height" },
        { text: "Scaffold booked across all four fronts: up Thursday, down the following Friday.", key: "scaffold" },
        { text: "Overhead power line runs from the pole outside no. 1 to the front of no. 2, near gutter height.", key: "line" },
        { text: "Primary school next door to no. 4. Children walk past the front of the terrace at 8.45am and 3.15pm.", key: "school" },
        { text: "Skip goes at the end of the terrace, by no. 4.", key: "skip" },
        { text: "Asbestos register for the houses: none held. Ask the owner.", key: "register" },
      ],
    },
    {
      id: "crew",
      tab: "Crew comments",
      kind: "doc",
      title: "Crew comments",
      meta: "From Kai and Lena, after reading your visit notes",
      lines: [
        { text: "Kai: the side passage at no. 4 is too narrow for the skip lorry. Last time we carried everything round.", key: "passage" },
        { text: "Lena: the old fascias on no. 3 look like boards, not timber. Worth asking before we cut them.", key: "boards" },
      ],
    },
  ],
  steps: [
    {
      id: "line",
      label: "What did it miss?",
      title: "Find a hazard the draft never mentions.",
      task: "Open your visit notes. Click the line about something overhead that the draft leaves out.",
      view: "notes",
      pick: { doc: "notes", right: ["line"], hint: "Look up: what runs near gutter height?" },
      found: "Found it: the overhead power line.",
      missed: "It was the overhead power line at no. 1 and no. 2.",
      why: "The draft came from a template, and the template has never seen this street. Only the visit notes know about the line. A gap like this stops the work: take it to Ruth, and nothing goes ahead until she has dealt with it.",
    },
    {
      id: "access",
      label: "Does it match?",
      title: "Check how the work is reached.",
      task: "Click the line in the draft that does not match what is booked.",
      view: "reply",
      pick: { doc: "reply", right: ["access"], hint: "Compare each line of the draft with your visit notes." },
      found: "Found it: ladders, when a scaffold is booked.",
      missed: "It was the access line: the notes say a scaffold is booked.",
      why: "A scaffold is booked for all four fronts. A method statement that says ladders describes a different job. Note it for Ruth: the method is hers to write with the crew, not the draft's.",
    },
    {
      id: "school",
      label: "Who else is near?",
      title: "Children walk past twice a day.",
      task: "Your notes say there is a primary school next door. The draft says only \"keep the pavement clear\". What do you do?",
      view: "notes",
      choose: {
        stem: "What do you do with it?",
        options: [
          { text: "Leave it out: the school is not part of our site.", why: "The children pass the front of your work. Who else could be affected matters, wherever they come from." },
          { text: "Stop, and take it to Ruth with the times.", right: true, why: "Children pass at 8.45am and 3.15pm, and the draft never mentions them. Nothing goes ahead until Ruth, who your company names as competent, has dealt with it." },
          { text: "Ask it to write the controls for the school.", why: "It knows nothing about this street, and controls are the competent person's decision. Stop, and take it to Ruth." },
        ],
      },
    },
    {
      id: "crew",
      label: "Ask the crew",
      title: "Read what the crew said.",
      task: "Kai and Lena read your notes. One comment raises something nobody has checked. What do you do?",
      view: "crew",
      choose: {
        stem: "What do you do with Lena's comment?",
        options: [
          { text: "Ask it whether the boards on no. 3 are safe to cut.", why: "It cannot see the boards, and nobody can tell what a board contains by looking. Stop, and take it to Ruth." },
          { text: "Stop, and take Lena's comment to Ruth.", right: true, why: "Your notes say no asbestos register is held. Nobody cuts the boards until Ruth has dealt with it. The crew's comments are part of the assessment, not extras." },
          { text: "Leave it: the fascias are coming off anyway.", why: "Taking them off is the work. Whatever they are made of matters before anyone cuts them." },
        ],
      },
    },
    {
      id: "sign",
      label: "Who writes it",
      title: "It says it is ready to sign.",
      task: "You have found the line, the school, the scaffold and Lena's question. What happens to the draft now?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Sign it yourself: every gap it had is listed now.", why: "A checked draft is still a template with gaps found. Ruth writes the assessment with the crew, and signs it." },
          { text: "Take your findings to Ruth to write it with the crew.", right: true, why: "The draft was a list of gaps, not the assessment. Ruth writes or rewrites it with the crew who will do the work, and signs it. The toolbox talk comes from her signed version." },
          { text: "Ask it to mark the assessment as reviewed.", why: "It has never seen the street. Its review is not a review." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_325: ModuleManifest = {
  n: 325,
  slug: "risk-assessments",
  title: "Risk assessments and toolbox talks",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [6],
  promise: "Use AI to find what a risk assessment missed, stop for anything unsafe, and leave the writing and signing to the competent person and the crew.",
  shuffleOptions: true,
  passMark: 4,
  sim: { company: "Hendra Roofline", recents: ["Materials for Sallow Terrace", "Scaffold booking confirmation", "Customer letter: start date", "Van rota next week"] },
  practiseLine: "1 draft that looks complete, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "It fills every heading. It has never seen the site.",
      lead: "Your AI can turn a template into a complete-looking risk assessment in seconds. It cannot know about the power line in the front garden, the school next door or the scaffold you booked. Use it to find what you missed. A gap that affects safety stops the work, and the person your company names as competent writes the assessment with the crew.",
      note: "By the end you will have checked a draft in {{tool}} against a site visit and found what it could not know.",
      cta: "See what HSE says",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what HSE says",
      heading: "A copied assessment does not count.",
      lead: "HSE, Britain's national regulator for workplace health and safety, publishes example risk assessments. On the same page it warns against copying them.",
      cards: [
        {
          title: "About its own examples",
          tag: "HSE's words",
          body: `HSE's example risk assessments come with this warning: "${HSE.quote}." Page last updated ${HSE.updated}; read ${HSE.read}.`,
          sources: [{ label: "HSE, risk assessment template and examples", href: HSE.href }],
        },
        { title: "An AI draft is no different", tag: "Our reading, not HSE's", tint: "warn", body: "HSE's warning is about its own examples. We read an AI draft from a template the same way: a list of things to think about, not your assessment." },
        { title: "What makes it yours", tag: "This job, this place", tint: "ok", body: "What you saw on the visit, what is booked, who else is near, and the crew who will do the work, written up by the person your company names as competent." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what it cannot know",
      heading: "Four things a template has never seen.",
      lead: "Each one comes from the visit, the bookings or the crew.",
      cards: [
        { title: "What is overhead or underfoot", tag: "This site", body: "Power lines, low roofs, drains, a sloping path. Only someone who went there knows." },
        { title: "Who else is near", tag: "Neighbours and the public", body: "A school, a care home, a bus stop, a busy pavement, and the times people pass." },
        { title: "What is booked", tag: "Plant and access", body: "The scaffold, the lift, the skip and its delivery times. The draft should describe the job you booked." },
        { title: "What the crew know", tag: "From last time", body: "The narrow passage, the boards nobody has checked, the neighbour who parks across the drive." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · use it to find gaps",
      heading: "Ask it what you might have missed.",
      lead: "Questions it is good at. You check each answer against the site, and take what you find to the competent person.",
      cards: [
        { title: "What is missing?", tag: "Against your notes", body: "\"List anything in my visit notes that the draft does not mention.\" Then check its list against the notes yourself." },
        { title: "What does not match?", tag: "Against the bookings", body: "\"List every line in the method statement that differs from what is booked.\"" },
        { title: "What should I ask?", tag: "Before the visit", body: "\"What should I look for and ask about on the visit for this kind of job?\" A checklist to take, not an answer." },
        { title: "Who else could be affected?", tag: "People nearby", tint: "warn", body: "\"Who else could be affected by this work, and when?\" Then check the street yourself." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it stops",
      heading: "It finds gaps. A competent person writes it.",
      lead: "Some things are never its job.",
      cards: [
        { title: "Yes: find gaps", tag: "Against your facts", tint: "ok", body: "Compare the draft with your visit notes, bookings and the crew's comments, and list what does not match. A gap that affects safety: stop, and take it to the competent person." },
        { title: "Yes: draft the toolbox talk", tag: "From the signed version", tint: "ok", body: "A short talk from the signed assessment, in plain words. The supervisor adds what is true on site that day." },
        { title: "No: write the assessment", tag: "The competent person, with the crew", tint: "crit", body: "The person your company names as competent writes or rewrites it with the crew who will do the work. A checked AI draft is not a safe method statement." },
        { title: "No: say it is safe or sign it", tag: "Their name", tint: "crit", body: "It may say the assessment is complete. It cannot review it or sign it, and it cannot decide what is done about a hazard." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Reading your files.",
      lead: "What each maker's own pages say about reading documents and pictures. Tap another tool to compare.",
      topics: ["files"],
      note: "Each line says where we checked. Your company may have set some of these differently: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Listing what a draft leaves out of your visit notes. Spotting lines that do not match the bookings. A checklist for the visit. A toolbox talk from the signed version." },
        { title: "Never trust it with", tint: "crit", body: "Anything about the site it has not been told. Writing the assessment or the method. Deciding the controls. Saying the work is safe. Reviewing or signing it." },
        { title: "Who signs it off", tint: "I", body: "The person your company names as competent, who writes it with the crew and signs it. A gap that affects safety stops the work until they have dealt with it. The supervisor, for the toolbox talk on the day." },
      ],
      note: "Keep this card. The test is the same every time: has anyone who signs it seen this site?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "An AI draft for a shop refit lists every usual hazard. Your visit notes mention a gas meter in the stockroom. The draft does not.",
          stem: "What do you do?",
          options: ["Leave it: the draft already covers the usual hazards.", "Stop, and take it to the competent person first.", "Ask it to write the controls for the gas meter."],
          answer: 1,
          why: "Only the visit knows about the meter. Nothing goes ahead until the competent person has dealt with it.",
        },
        {
          kind: "choose",
          scenario: "The method statement says \"access by mobile tower\". The booking is for a scissor lift.",
          stem: "What is the problem?",
          options: ["It describes a different job from the one booked.", "None: either of them is a way of reaching the work.", "The booking is probably the one that is wrong."],
          answer: 0,
          why: "The method statement must describe the work as it will be done. Take it to the competent person, who writes the method with the crew.",
        },
        {
          kind: "choose",
          stem: "HSE publishes example risk assessments. What does it say about copying one and putting your company name on it?",
          options: ["Nothing, as long as HSE wrote the example.", "It is fine for small jobs that take under a day.", "It would not satisfy the law, says HSE's guidance."],
          answer: 2,
          why: "On its example risk assessments, HSE says do not just copy an example and put your company name to it, as that would not satisfy the law and would not protect your employees. We read an AI draft from a template the same way.",
        },
        {
          kind: "choose",
          scenario: "A labourer says the back lane floods after rain and the skip lorry got stuck last time.",
          stem: "What do you do with that?",
          options: ["Leave it out: it is not in the template.", "Take it to the competent person writing it.", "Ask it how likely the lane is to flood after rain."],
          answer: 1,
          why: "The crew know things no template does. Their comments are part of the assessment the competent person writes with them.",
        },
        {
          kind: "choose",
          stem: "When can the toolbox talk be written?",
          options: ["From the signed assessment, plus the day's facts.", "From the first AI draft, to save time on the day.", "Any time: a toolbox talk is general safety advice."],
          answer: 0,
          why: "The talk tells the crew what was decided, so it comes from the signed version. The supervisor adds what is true on site that day.",
        },
      ],
    },
  },
};
