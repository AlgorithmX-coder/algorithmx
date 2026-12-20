import type { ModuleManifest, ProveItem } from "@/app/ai-cleared/engine/types";
import { FLUENT_MODULE_101 } from "./module101";
import { FLUENT_MODULE_102 } from "./module102";
import { FLUENT_MODULE_103 } from "./module103";
import { FLUENT_MODULE_104 } from "./module104";
import { FLUENT_MODULE_105 } from "./module105";

/* AI Fluent library, the finish · 401 Your own job. Every module before it
 * works on practice files; this one starts from the learner's own week.
 * Learn: choosing a first job, the account, the brief, planning the check,
 * and the key card. Practise: nine requests from many kinds of work, each
 * sorted by whether it is a good first job, then the learner writes the
 * request for one piece of their own work (a placeholder in square
 * brackets in place of each real detail, so nothing real is typed into a
 * practice screen) and keeps it
 * in their playbook. Prove: the final assessment, ten items, pass at
 * eight: two from this module and eight from the five core modules.
 *
 * Planted mistakes: two lookalike requests in the sort (a safety
 * certificate that reads like admin, and a tender summary that reads like
 * a decision). No company is invented: the tool carries the learner's own
 * company. */

/* The final draws only from the core (catalogue FINAL_DRAWS_FROM): each
 * core module's Prove items, tagged with the module they come from. */
const CORE = [FLUENT_MODULE_101, FLUENT_MODULE_102, FLUENT_MODULE_103, FLUENT_MODULE_104, FLUENT_MODULE_105];
export const FINAL_BANK: ProveItem[] = CORE.flatMap((m) => (m.tracks.general?.prove ?? []).map((item) => ({ ...item, from: m.n })));

/* The offline replies (dev preview, or the model down): written for any
 * job, so they never pretend to know the learner's work. */
export const OWN_FLAT =
  "Here is a general version. I do not know who will read it, what shape you want or what I should work from, so I have kept it broad and left out anything specific. Tell me who it is for, what it should look like and what to use, and I will make it fit.";
export const OWN_SHAPED = [
  "Here is a first version, in the shape you asked for, built only from what you gave me.",
  "- [The first point, from your material]",
  "- [The second point, from your material]",
  "- [The third point, from your material]",
  "The parts in square brackets are yours to fill in from your own file. Check each one against it before this goes anywhere.",
].join("\n");
export const OWN_LISTED = [
  "Here it is again, within your limits.",
  "- [The first point, from your material]",
  "- [The second point, from your material]",
  "- [The third point, from your material]",
  "What I used: only the material you named. What I could not find: anything you did not give me, so nothing here comes from elsewhere.",
].join("\n");

export const FLUENT_MODULE_401: ModuleManifest = {
  n: 401,
  slug: "your-own-job",
  title: "Your own job",
  minutes: 30,
  course: "ai-fluent",
  keyCards: [5],
  promise: "One real piece of your own work, from brief to checked result, then the final assessment.",
  shuffleOptions: true,
  passMark: 8,
  practiseLine: "9 requests to sort, then 2 sends for your own job",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 30 minutes",
      heading: "Now it is your own work.",
      lead: "Every module so far used practice files. This one starts from a job on your own list. You choose it, write the request and plan the check, and keep the request in your playbook. Then the final assessment, drawn from the five core modules.",
      note: "By the end you will have a request for one piece of your own work, ready to use on Monday.",
      cta: "Choose the job",
    },
    {
      kind: "cards",
      eyebrow: "Learn · choose the job",
      heading: "A good first job is one you do often and can check.",
      lead: "Look at last week. The best first job is already on your list, and you know what right looks like.",
      cards: [
        { title: "You do it every week", tint: "ok", body: "A report, a rota, a reply you write again and again. One good request pays back every time the job comes round." },
        { title: "You can check it", tint: "ok", body: "You know what right looks like, or the source is beside you: the order, the notes, last month's figures." },
        { title: "It takes you a while", tint: "I", body: "Twenty minutes or more of typing, sorting or tidying. A two-minute job is quicker to do yourself." },
        { title: "Leave these with people", tint: "crit", body: "A decision about someone's job or pay, a sign-off, an allergy, dose or safety answer. It can lay out the facts; a person decides." },
      ],
      note: "Pick one job, not three. You can come back for the next one.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · before you open it",
      heading: "Check the account before you type a word.",
      lead: "The rule follows the account, not the tool. It takes a second to look.",
      cards: [
        { title: "A personal account, free or paid", tag: "Nothing from work", tint: "crit", body: "Nothing from work goes in, ever. Paying for it yourself does not change this." },
        { title: "The account your company gave you", tag: "Work data can go in", tint: "ok", body: "Work data can go in. Client secrets, health records, pay and bank details only if your company says so. Passwords never." },
        { title: "Not sure which one?", tag: "Look for the name", tint: "I", body: "Look for your company's name or a work label on the account. Still not sure: treat it as personal, and ask {{firm.contact}}." },
        { title: "Practising here", tag: "Use square brackets", tint: "warn", body: "In this module, leave out real names, figures and clients. Write what each one is in square brackets instead, like [client name] or [total]. The request works the same, and you fill them in on the day." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · write the request",
      heading: "One request that says what you need, and when to stop.",
      lead: "The five things from Ask, look, fix, and one from Hand over a whole job.",
      cards: [
        { title: "Who reads it, and what for", body: "\"For the client, who needs to know what changed this week.\" The reader shapes the words, the detail and the length." },
        { title: "What you want, in what shape", body: "One job, said plainly: write, list, compare, sort. Then the shape and the length: five bullets, a table, under 150 words." },
        { title: "The limits", body: "What to leave out, the tone, the deadline. The things you always cut by hand belong in the request." },
        { title: "The material, and when to stop", body: "\"From the attached notes only.\" Ask it to list what it used and what it could not find, and to stop and ask if something is missing." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · plan the check",
      heading: "Decide the check before you see the answer.",
      lead: "A tidy answer is persuasive. Choose your check first, while you are still thinking about the job.",
      cards: [
        { title: "Count it", body: "Rows, items, people, totals. If the source has 14 lines, the answer should account for 14." },
        { title: "Open it", body: "Every file, link or source it names. If you cannot open it, nothing that rests on it is safe." },
        { title: "Trace it", body: "Each figure, date and name back to where it came from. Anything you cannot trace, it added." },
        { title: "Ask them", body: "When it says what someone thinks or agreed, ask that person. It cannot know what nobody wrote down." },
      ],
      note: "Write the check into the request you keep, so it travels with the job.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "The first draft of a job you do every week. Sorting and tidying what you gave it. Finding where to look. A request you have already checked once." },
        { title: "Never trust it with", tint: "crit", body: "A decision about someone's job or pay. A sign-off or a safety answer. A figure you have not traced. Anything from work on a personal account." },
        { title: "Who signs it off", tint: "I", body: "You, for anything that leaves your hands. A money, safety or people decision: the person whose job that is, never the AI." },
      ],
      note: "Keep this card beside the request in your playbook. The test is the same every time: would you put your name to it?",
    },
  ],
  tracks: {
    general: {
      practises: [
        {
          kind: "bins",
          task: "Nine requests from different jobs. Sort each one: is it a good first job to give your AI?",
          ask: "Is it a good first job for your AI?",
          done: "Now your own job",
          bins: [
            { id: "good", label: "A good first job", hint: "Done often, and easy to check" },
            { id: "check", label: "Do it, then check every line", hint: "Worth doing, but every figure is traced" },
            { id: "keep", label: "Keep it yours", hint: "A person must decide, sign or answer" },
          ],
          requests: [
            { id: "diary", who: "Site manager", bin: "good", text: "Turn this week's site diary notes into the Friday progress email for the client, five short bullets.", why: "Every week, from your own notes, and you know what happened on site. A good first job: read it before it goes." },
            { id: "menu", who: "Café manager", bin: "good", text: "Write this week's menu descriptions from the chef's list of dishes, one line each.", why: "Wording from a list you hold. You can see at once whether each line is right. Allergy information comes from the kitchen's own allergen records, never from the AI." },
            { id: "handover", who: "Warehouse team leader", bin: "good", text: "Write the night shift handover from my shift notes: what is done, what is waiting, who to call.", why: "The same note every shift, from notes you wrote. Check that nothing waiting has dropped off the list." },
            { id: "mileage", who: "Finance assistant", bin: "check", text: "Total this month's mileage claims from the expense sheet and flag any over the limit.", why: "Worth handing over, but people are paid on these figures. Trace every total back to the sheet before it goes to anyone." },
            { id: "reviews", who: "Shop owner", bin: "check", text: "Sort last month's 60 customer reviews into themes, with how many fall under each.", why: "A fair job, but counts are where it slips. Check that the themes add up to 60, and read a few under each." },
            { id: "tender", who: "Estimator", bin: "check", trap: true, text: "Summarise the 30-page tender so I can decide whether we bid.", why: "The decision stays yours, so this is not one to keep back. The summary is a fair job: ask for page numbers, then check the deadline and the price terms yourself." },
            { id: "applicants", who: "Hiring manager", bin: "keep", text: "Read the two CVs and decide which applicant gets the job.", why: "Who gets a job is a decision for people. It can help you lay out what each CV says; it never makes the choice." },
            { id: "rash", who: "Nursery practitioner", bin: "keep", text: "Tell the parent whether their child's rash is something to worry about.", why: "A health answer about a child comes from a qualified person, never from a chat window." },
            { id: "boiler", who: "Letting agent", bin: "keep", trap: true, text: "Confirm the boiler service certificate is valid, so the tenants can be told it is safe.", why: "It reads like admin, but it is a safety sign-off. The engineer's certificate, checked by a person, is the answer. The AI can draft the letter once a person has checked." },
          ],
        },
        {
          kind: "loop",
          bracketCheck: true,
          task: "Write the request for one real piece of your own work. In place of each real name, figure and client, write what it is in square brackets, like [client name].",
          brief: "Pick one job from your own week that you do often and can check. Write the request you would send on Monday. Leave out real names, figures and clients, and write what each one is in square brackets, like [client name]. On the day, you fill them in on the account your company gave you.",
          followUp: true,
          turns: [
            {
              instruction: "Send the request for your job: who reads it, what you want, the shape, and what it works from. In place of each real detail, write what it is in square brackets.",
              rubric: { requires: ["reader", "task", "format", "material"], goal: "A request for one piece of the learner's own work that names the reader, the job, the shape and the material it works from, with each real detail written as what it is in square brackets, like [client name], never the detail itself." },
              placeholder: "For the client, who needs to know what changed this week: from [the attached site diary notes], write the Friday progress email as five short bullet points…",
              steps: ["Choose one job from last week.", "Say who reads it and what you want.", "Ask for a shape, and say what it works from."],
              shape: "For [who]: from [your material], [what you want] as [the shape].",
              hint: "Most people leave out the reader. Say who will read it, and the answer stops being written for nobody.",
              scripted: { shaped: OWN_SHAPED, flat: OWN_FLAT },
            },
            {
              instruction: "Reply in the same chat: add your limits, and ask it to list what it used and anything it could not find.",
              rubric: { requires: ["constraints", "length"], goal: "The limits for this job (the length, the tone, what to leave out) and a request to list what it used and anything it could not find." },
              placeholder: "Keep it under 150 words, plain English, and leave out [anything internal]. Then list what you used and anything you could not find.",
              steps: ["Reply in the same chat.", "Add the length and what to leave out.", "Ask it to list what it used, and what it could not find."],
              shape: "Keep it [length], [tone], and leave out [what you always cut]. Then list what you used and anything you could not find.",
              hint: "The things you always cut by hand are limits. Put them in, and the request stops needing you.",
              scripted: { shaped: OWN_LISTED, flat: OWN_SHAPED },
            },
          ],
          playbook: { workflow: "My own job", whenToUse: "Each time this job comes round, on the account your company gave you.", check: "Count it, open it, trace it: check each figure and name against the source before it goes." },
        },
      ],
      prove: [
        { kind: "choose", scenario: "You want to try your AI on your own work this week.", stem: "Which is the best first job?", options: ["The report you write every Friday from your notes.", "Deciding who should be the new team leader.", "A one-line reply you could type in a minute."], answer: 0, why: "Done often, from your own notes, and you know what right looks like. A people decision stays with people, and a one-line job is quicker by hand." },
        { kind: "choose", scenario: "You are on the account your company gave you. A client's bank details are in the file you want to use.", stem: "What do you do?", options: ["Put them in: the company account is for work.", "Leave them out unless your company says yes.", "Put them in, then delete the chat afterwards."], answer: 1, why: "Work data can go in on the company account, but bank details only if your company says so. Deleting the chat afterwards does not undo sending it." },
        { kind: "choose", stem: "When do you decide how you will check the answer?", options: ["After reading it, once you see what looks wrong.", "Before you see it, while you think about the job.", "Only when the answer surprises you in some way."], answer: 1, why: "A tidy answer is persuasive. Choose the check first, and write it into the request you keep." },
        { kind: "choose", scenario: "Your request worked well on Friday's report.", stem: "What do you keep for next Friday?", options: ["The answer it gave, to copy and change.", "The request, with the check written in.", "Nothing: the tool will remember it all."], answer: 1, why: "The request is what you reuse. With the check inside it, next Friday's answer gets the same care." },
        { kind: "choose", scenario: "Your summary of a tender comes back with a price and a deadline.", stem: "Who decides whether you bid?", options: ["The AI, as it read every one of the pages.", "You, or the person whose decision it is.", "Nobody: a good summary makes it obvious."], answer: 1, why: "The summary helps you decide. The decision, and the check on the price and the deadline, stay with a person." },
      ],
    },
  },
  final: { draw: 10, fromTrack: 2, bank: FINAL_BANK },
};
