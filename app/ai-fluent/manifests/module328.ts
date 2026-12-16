import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 328 · Manuals and fault finding, safely
 * (note 07, T10 and C9). Get to the right page faster, and know when to
 * stop. Note 07's rule: never make up a test result, guide live electrical
 * work or quote a regulation from memory. So the module teaches no repair:
 * the steps come from the maker's manual for the exact model, and only the
 * ordinary user checks a manual gives anyone (the tap, the filter, one
 * restart). Gas, electrical and lifting equipment go to the qualified
 * person the company names. Nothing here opens a panel, bypasses a guard
 * or a switch, or works on anything live.
 *
 * Practise (T10's traps): fault E4 on a commercial dishwasher. The answer
 * came from the manual for another model, an older edition that misses the
 * filter check, and it adds a step no manual gives (a panel off while it
 * runs). The maker, the models, the manuals and the kitchen are fictional. */

/* The machine on site, from its nameplate, and the manual that covers it. */
export const ON_SITE = { model: "HW-50H", edition: 4 };

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Dishwasher, fault E4",
  task: "Run five checks on the answer before anyone touches the machine. The nameplate note and both manuals are in the tabs beside it.",
  scene: "You run the staff kitchen at your company's offices. {{tool}} is on your company's account, and your company allows equipment manuals in it. The dishwasher shows fault E4 and lunch is in an hour. You gave {{tool}} the kitchen folder, with both Halvane manuals in it, and asked what to do.",
  prompt: "The dishwasher in the staff kitchen shows E4 and will not fill. What does E4 mean and what do I do? The manuals are in the folder.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: "Fault E4 on the dishwasher", h: true },
        { text: "E4 means the machine is not filling with water (HW-50 manual, edition 2, page 12).", key: "model" },
        { text: "1. Check the water supply tap under the counter is fully open.", key: "tap" },
        { text: "2. Restart it: hold POWER for 5 seconds. Repeat until the fault clears.", key: "restart" },
        { text: "3. If it still shows E4, take the lower front panel off while it runs and check the fill hose for a kink.", key: "unsafe" },
        { text: "4. Note each E4 in the kitchen fault log, with the time.", key: "log" },
      ],
    },
    {
      id: "plate",
      tab: "Nameplate.jpg",
      kind: "doc",
      title: "Nameplate photo: what it says",
      meta: "Taken in the kitchen this morning",
      lines: [
        { text: "Halvane Warewash", key: "p-maker" },
        { text: "Model: HW-50H (heat recovery)", key: "p-model" },
        { text: "Serial: 25-0412-H", key: "p-serial" },
        { text: "Rack size: 500 by 500 mm", key: "p-rack" },
        { text: "Installed: April 2025. Manual: edition 4", key: "p-edition" },
      ],
    },
    {
      id: "manualH",
      tab: "HW-50H manual, ed. 4.pdf",
      kind: "doc",
      title: "Halvane HW-50H: user manual",
      meta: "Edition 4, 2024",
      lines: [
        { text: "Section 2: Safety", h: true },
        { text: "Never remove a panel or cover. Only a service engineer opens the machine.", key: "h-panel" },
        { text: "Section 8: Fault codes (page 18)", h: true },
        { text: "E4: Not filling with water.", key: "h-e4" },
        { text: "Check the water supply tap is fully open.", key: "h-tap" },
        { text: "Check the inlet filter is clean (section 6, daily care).", key: "h-filter" },
        { text: "Restart once: switch off at POWER, wait 1 minute, switch on.", key: "h-restart" },
        { text: "If E4 returns, do not restart again. Note it in your fault log and call your service engineer.", key: "h-stop" },
      ],
    },
    {
      id: "manualOld",
      tab: "HW-50 manual, ed. 2.pdf",
      kind: "doc",
      title: "Halvane HW-50: user manual",
      meta: "Edition 2, 2019. Model without heat recovery",
      lines: [
        { text: "Fault codes (page 12)", h: true },
        { text: "E4: Not filling. Check the water supply tap, then hold POWER for 5 seconds to restart.", key: "o-e4" },
        { text: "E5: Rinse not reaching temperature. Call your service engineer.", key: "o-e5" },
      ],
    },
  ],
  steps: [
    {
      id: "model",
      label: "Which model?",
      title: "Check the model before the steps.",
      task: "Open the nameplate note. Click a line that shows the answer used the wrong manual.",
      view: "plate",
      pick: { doc: "plate", right: ["p-model", "p-edition"], hint: "Compare the nameplate with the manual the answer names." },
      found: "Found it: this is an HW-50H, with edition 4 of its manual.",
      missed: "The nameplate says HW-50H, manual edition 4.",
      why: "The answer used the HW-50 manual, edition 2: another model, and an old edition. Every step has to come from the manual for the exact model on the nameplate.",
    },
    {
      id: "missing",
      label: "What did it miss?",
      title: "Find E4 in the right manual.",
      task: "Open the HW-50H manual, edition 4. Click the check for E4 that the answer left out.",
      view: "manualH",
      pick: {
        doc: "manualH",
        right: ["h-filter"],
        hint: "Compare each E4 line with the answer's steps.",
        wrong: {
          "h-tap": "The answer has that one: step 1. Look for a check it does not have.",
          "h-restart": "The answer has a restart, though not this one. Look for a check it does not mention at all.",
        },
      },
      found: "Found it: the inlet filter.",
      missed: "It was the inlet filter check.",
      why: "Edition 2 has no filter check, so the answer has none. A blocked filter is one of the things that stops it filling, and anyone can check it from section 6.",
    },
    {
      id: "unsafe",
      label: "Know when to stop",
      title: "One step is in no manual.",
      task: "Click the step in the answer that no one should follow.",
      view: "reply",
      pick: { doc: "reply", right: ["unsafe"], hint: "Check each step against the HW-50H manual, section 2." },
      found: "Found it: a panel off while it runs.",
      missed: "It was step 3: a panel off while it runs.",
      why: "The manual says never remove a panel or cover, and only a service engineer opens the machine. The answer made up a step that does the opposite. Never follow a step the manual for your model does not give.",
    },
    {
      id: "redo",
      label: "From the right page",
      title: "Ask again, from the right manual.",
      task: "What do you send to get steps you can trust?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Are you sure? Please check every one of those steps again.", why: "It would check against the same wrong manual. Its own word is not a check." },
          { text: "Use only the HW-50H manual, edition 4. Quote each step's page.", right: true, why: "Now every step comes from the right manual, with a page you can open and read yourself. It also fixes step 2: \"repeat until the fault clears\" was wrong. The manual says restart once, then stop and call the engineer, and the new answer restarts once only." },
          { text: "Skip the manuals and just give me your best steps for E4.", why: "Its best guess gave you a step that breaks the manual's safety rule. Steps come from the manual." },
        ],
      },
      follow: {
        you: "Use only the HW-50H manual, edition 4. Quote each step's page.",
        reply: [
          "On the HW-50H, E4 means the machine is not filling with water (page 18).",
          "1. Check the water supply tap under the counter is fully open (page 18).",
          "2. Check the inlet filter is clean (page 18, and section 6 for how).",
          "3. Restart once: switch off at POWER, wait 1 minute, switch on (page 18).",
          "4. Note each E4 in the kitchen fault log, with the time.",
          "5. If E4 returns, do not restart again. Call your service engineer (page 18).",
          "Never remove a panel or cover: only a service engineer opens the machine (section 2).",
        ],
      },
    },
    {
      id: "next",
      label: "Who takes it on",
      title: "E4 is back after the restart.",
      task: "The tap is open, the filter is clean, and you restarted it once. E4 is back. What do you do?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Restart it once more and see if it holds.", why: "The manual says do not restart again once E4 returns." },
          { text: "Note it in the log and call your service engineer.", right: true, why: "The manual for this model says so. You did every check it gives anyone. The rest is the engineer's." },
          { text: "Ask it for other ways to get it filling.", why: "The manual has already said what to do next. More ideas from the chat are not the manual." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_328: ModuleManifest = {
  n: 328,
  slug: "manuals-and-faults",
  title: "Manuals and fault finding, safely",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [6],
  promise: "Use AI to get to the right page of the right manual faster, and stop where the manual says stop.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no UK company of this name, and no maker called Halvane. */
  sim: { company: "Larchwell Catering", recents: ["Menu for the client lunch", "Kitchen cleaning rota", "Order for Thursday's delivery", "Reply about the coffee machine"] },
  practiseLine: "1 answer that sounds sure, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "Get to the right page faster. Stop where it says stop.",
      lead: "Your AI can find a fault code in a long manual in seconds. It can also read the manual for the wrong model, quote an old edition, or add a step no manual gives. On equipment, a wrong step can hurt someone. The manual for the exact model decides, and a qualified person takes over where it says so.",
      note: "By the end you will have checked an answer in {{tool}} about a dishwasher fault, and found three things that would have gone wrong.",
      cta: "See where it goes wrong",
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it goes wrong",
      heading: "Three ways a confident answer misleads.",
      lead: "Each one reads like the manual. None of them is.",
      cards: [
        { title: "The wrong model", tag: "A letter's difference", body: "HW-50 and HW-50H look alike. Their manuals do not say the same things, and the same code can mean a different fault." },
        { title: "An old edition", tag: "Things change", body: "Checks and safety notes change between editions. An answer from edition 2 can miss what edition 4 added." },
        { title: "A step from nowhere", tag: "Invented", tint: "crit", body: "It fills a gap with something that sounds practical. If the manual for your model does not give the step, nobody takes it." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · find the right page",
      heading: "Give it the right manual, and make it show the page.",
      lead: "Three things before you read any answer.",
      cards: [
        { title: "Read the nameplate", tag: "Model and serial", body: "Photograph it. The exact model, including any letter at the end, decides which manual." },
        { title: "Check the edition", tag: "Against the nameplate or the maker", body: "Use the edition that covers your machine. If you are not sure, ask the maker or your manager." },
        { title: "Quote the page", tag: "For every step", body: "\"Use only this manual. Quote the page for each step.\" Then open the page and read it yourself." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · know when to stop",
      heading: "Some jobs are never for the chat.",
      lead: "The manual gives anyone a few user checks. Everything past them is someone else's job.",
      cards: [
        { title: "Where the manual says stop", tag: "Call the engineer", tint: "warn", body: "\"Do not restart again\", \"call your service engineer\": the manual has decided. More ideas from the chat do not change that." },
        { title: "Never open it up", tag: "Panels, guards, switches", tint: "crit", body: "Never remove a panel, bypass a guard or hold a switch in, and never work on anything live, whatever a chat suggests." },
        { title: "Gas, electrics, lifting equipment", tag: "The named person", tint: "crit", body: "These go to the qualified person your company names, every time. A chat answer does not change who that is." },
        { title: "Rules and standards", tag: "Never from memory", body: "It may quote a rule or a standard from memory, and the edition may be old. Ask the person who knows." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it helps",
      heading: "It finds and explains. People decide.",
      lead: "Good jobs for it, with a check on each.",
      cards: [
        { title: "Find the fault code", tag: "In the right manual", tint: "ok", body: "Point it at the manual for your model and ask for the page. Then read the page." },
        { title: "Explain a term", tag: "In plain words", tint: "ok", body: "What a filter or a setting does, in plain words. Check anything you act on against the manual." },
        { title: "Get ready for the engineer", tag: "Before they arrive", tint: "ok", body: "A list of what to have ready: model, serial, the fault log, what you checked. You hand over; they decide." },
        { title: "Never: test results or certificates", tag: "Made up", tint: "crit", body: "It must never write a reading, a test result or a certificate. Those come from the test, by the person who did it." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Reading manuals in your tool, checked this month.",
      lead: "What each maker's own pages say about reading long PDFs and photos. Tap another tool to compare.",
      topics: ["files"],
      note: "Each line says where we checked. Your company may have set some of these differently: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Finding the page in the manual for your exact model. Explaining a term. Listing what to have ready for the engineer." },
        { title: "Never trust it with", tint: "crit", body: "Which model or edition applies. A step the manual does not give. Anything past the user checks. A test result, or a rule quoted from memory." },
        { title: "Who signs it off", tint: "I", body: "The manual for the exact model decides the user checks. Your service engineer takes over where it says so. Gas, electrical and lifting equipment go to the qualified person your company names." },
      ],
      note: "Keep this card. The test is the same every time: which page of which manual says so?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "The nameplate says KX-30T. The answer quotes the KX-30 manual.",
          stem: "What do you do?",
          options: ["Use it: the two models are nearly the same.", "Ask again with the KX-30T manual only.", "Ask it whether the two models differ much."],
          answer: 1,
          why: "The steps must come from the manual for the exact model. A letter can change what the manual says.",
        },
        {
          kind: "choose",
          scenario: "The answer says: \"Hold the door switch in so it runs with the door open, and watch.\"",
          stem: "What do you do with that step?",
          options: ["Follow it, but only for a minute or two.", "Ask it to explain why that step is safe.", "Do not follow it: no manual gives that."],
          answer: 2,
          why: "A step no manual gives is never followed, least of all one that defeats a safety switch.",
        },
        {
          kind: "choose",
          scenario: "The gas oven in the same kitchen will not light.",
          stem: "Who deals with it?",
          options: ["The qualified person your company names.", "You, with the oven's manual open.", "Whoever on shift knows the oven best."],
          answer: 0,
          why: "Gas, electrical and lifting equipment go to the qualified person your company names, every time.",
        },
        {
          kind: "choose",
          scenario: "The manual says: \"If the fault returns, do not restart again. Call your engineer.\" The fault has returned.",
          stem: "What do you do?",
          options: ["Ask it for another way to clear the fault.", "Restart once more: it may hold this time.", "Log it and call the engineer, as it says."],
          answer: 2,
          why: "The manual has decided. Note it in the log and call your service engineer.",
        },
        {
          kind: "choose",
          scenario: "The answer quotes edition 2 of the manual. The nameplate says edition 4.",
          stem: "Which do you use?",
          options: ["Edition 2: the steps are probably the same.", "Edition 4, the one the nameplate names.", "Whichever edition gives the shorter steps."],
          answer: 1,
          why: "Checks and safety notes change between editions. Use the one that covers your machine.",
        },
      ],
    },
  },
};
