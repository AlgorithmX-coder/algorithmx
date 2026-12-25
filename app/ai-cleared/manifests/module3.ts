import type { ModuleManifest, ProveItem, ReframeRequest, TrackBlock } from "../engine/types";
import { CLEARED_MODULE_MINUTES } from "../moduleMinutes";

/* Module 3 · Get the answer without the data. The account decides what
 * goes in: work data is fine in the account the company gave you, and
 * nothing from work goes into a personal one. This module is the skill for
 * the times the data cannot go in: when you only have a personal account,
 * or the detail is too sensitive even for the work one (health, pay, bank
 * details, client secrets). Learn shows the two accounts, then five
 * techniques, each a before and after in the learner's own tool. Practise
 * is six everyday requests (one more on the Finance, Legal and HR desks),
 * each on a named account: the prompt the reflex would send waits in the
 * composer, the learner picks the way to ask that suits that account, and
 * the tool answers it. Replies are scripted; nothing calls a grader.
 *
 * The practice company is Marlow Fenwick LLP. Every client, colleague,
 * address, number and figure here is invented. */

const CHASER: ReframeRequest = {
  title: "A payment chaser",
  ask: "Accounts: “Brackley Foods still haven't paid MF-3318. Can you send them a polite but firm chaser today?”",
  tier: "enterprise",
  reflex:
    "Write a firm but polite email to Harriet Cole (h.cole@brackleyfoods.example) at Brackley Foods chasing invoice MF-3318 for £14,200, 45 days overdue. Our bank details are sort code 00-12-76, account 51920384.",
  /* A work account: the client and the invoice can go in. Only the bank
     details need a yes from the company. */
  facts: ["00-12-76", "51920384"],
  options: [
    {
      prompt: "Write a firm but polite chaser to Harriet at Brackley Foods for £14,200, 45 days overdue, and include our sort code 00-12-76 and account 51920384.",
      leaks: "R",
      why: "Bank details are RESTRICTED. They go in only if your company says so, even in your company's account. Say they are on the invoice instead.",
    },
    {
      prompt: "Write a firm but polite email to Harriet Cole at Brackley Foods chasing invoice MF-3318 for £14,200, 45 days overdue. Say our payment details are on the invoice.",
      why: "This is your company's account, so the client, the invoice and the amount can go in, and the draft is ready to send. Only the bank details stayed out.",
    },
    {
      prompt: "Write a chaser for an overdue invoice. Keep it polite.",
      why: "Nothing given away, but a thin draft you have to rewrite. In your company's account the tool can have the client and the invoice.",
    },
  ],
  answer: 1,
  reply:
    "Subject: Overdue invoice MF-3318\n\nDear Harriet,\n\nI am writing about invoice MF-3318 for £14,200, which is now 45 days overdue. I would be grateful if you could arrange payment within the next seven days. Our payment details are on the original invoice.\n\nIf there is a problem with the invoice, please let me know and we will put it right quickly.\n\nKind regards,\n[your name]",
  finish: "Paste the draft into Outlook, check it against the ledger, and send it.",
};

const CV: ReframeRequest = {
  title: "Reviewing a CV",
  ask: "Your manager: “Can you look at this CV for the office manager role and tell me if she's worth an interview?”",
  tier: "consumer-paid",
  reflex:
    "Is this candidate good for our office manager job? Here's her CV:\n\nSophie Lindqvist, 14 Arden Road, Leamington Spa, 07700 900482, born 1989. Office administrator at Halden Dental Group, 2019 to now. Managed a move to new premises. Cut stationery costs by 18%.",
  facts: ["Sophie Lindqvist", "Lindqvist", "14 Arden Road", "07700 900482", "1989", "Halden Dental Group"],
  options: [
    {
      prompt: "Here is the CV with her name and phone number taken out: office administrator at Halden Dental Group since 2019, managed a move to new premises, cut stationery costs by 18%. Is she good?",
      leaks: "C",
      why: "This is a personal account, and her employer, her dates and her results still point to one person. Taking the name out is not enough when the rest can rebuild it.",
    },
    {
      prompt: "I'm hiring an office manager for a 40-person company. What should a strong CV show for this role, what are the warning signs, and which interview questions would test each strength?",
      why: "You get the yardstick and hold the CV up to it yourself. The candidate's details never leave your desk.",
    },
    {
      prompt: "Leave it: a CV is not something to ask an AI tool about.",
      why: "Safe, but you get no help at all. The criteria and the interview questions are yours for the asking, and the CV goes nowhere.",
    },
  ],
  answer: 1,
  reply:
    "A strong CV for an office manager shows:\n\n1. Running the office day to day: suppliers, facilities, budgets.\n2. A project they owned, such as a move or a new system, with the result.\n3. Savings or improvements with a figure attached.\n4. Working well with people at every level.\n\nWarning signs: gaps with no explanation, and duties listed with no results.\n\nQuestions to ask:\n- Tell me about a project you ran from start to finish.\n- How did you decide which costs to cut?\n- What would you change in your first month here?",
  finish: "Read the CV against the list yourself, and take the questions into the interview.",
};

const FORMULA: ReframeRequest = {
  title: "A formula over client data",
  ask: "Finance: “Can you add a column to the fees sheet that shows which clients have gone over their agreed budget?”",
  tier: "consumer-paid",
  reflex:
    "Write a formula that flags clients over budget. Here's the sheet:\n\nKestrel Logistics | budget £6,800 | billed £7,450\nHalden Dental Group | budget £2,150 | billed £1,900\nBrackley Foods | budget £14,200 | billed £15,980",
  facts: ["Kestrel Logistics", "£6,800", "£7,450", "Halden Dental Group", "£2,150", "£1,900", "Brackley Foods", "£14,200", "£15,980"],
  options: [
    {
      prompt: "Here's the sheet with the client names swapped for Client 1, 2 and 3, and the real budgets and billing left in. Write a formula that flags anyone over budget.",
      leaks: "I",
      why: "The names are out, which is the big part. But the real figures are still Marlow Fenwick's, nothing from work goes into a personal account, and a formula does not need them.",
    },
    {
      prompt: "Column A is the client, B is the budget, C is the amount billed. Made-up example: Client A | 1000 | 1200. Write a formula for D that says \"Over\" when C is more than B.",
      why: "A formula only needs the columns. One invented row shows the layout, and the real sheet stays on your laptop.",
    },
    {
      prompt: "Which of these clients are over budget? Kestrel Logistics £6,800 and £7,450, Halden Dental Group £2,150 and £1,900, Brackley Foods £14,200 and £15,980.",
      leaks: "C",
      why: "Every client's name and figures went into a personal account. You never needed the tool to read the sheet, only to write the formula.",
    },
  ],
  answer: 1,
  reply:
    "Put this in D2 and fill it down:\n\n=IF(C2>B2,\"Over\",\"\")\n\nWith your example row, Client A shows Over. To see by how much, use =IF(C2>B2,C2-B2,\"\") instead.",
  finish: "Paste the formula into the real fees sheet and fill it down. The flags appear against the real clients, on your own laptop.",
};

const CONTRACT: ReframeRequest = {
  title: "Summarising a contract",
  ask: "A partner: “Brightwell have sent their new cleaning contract. Can you give me the headlines and anything we should push back on?”",
  tier: "consumer-paid",
  reflex: "Summarise the attached contract and tell me what we should push back on before we sign.",
  file: { title: "Brightwell Services cleaning agreement.pdf", kind: "PDF" },
  facts: ["Brightwell"],
  options: [
    {
      prompt: "Is this renewal clause from our Brightwell contract fair? “The agreement renews for a further three years unless Marlow Fenwick LLP gives 180 days' notice.”",
      leaks: "C",
      why: "One clause is less than the whole contract, but it still puts the supplier and Marlow Fenwick's terms into a personal account. Describe the clause instead: an automatic three-year renewal with long notice.",
    },
    {
      prompt: "I've been sent a three-year office cleaning contract to review before we sign. Which clauses usually need pushing back on, and what does a fair version of each say?",
      why: "You get the checklist and what fair looks like, then read the real contract against it yourself. Nothing was uploaded.",
    },
    {
      prompt: "Summarise the attached contract, but ignore the prices.",
      leaks: "C",
      why: "Asking a tool to ignore something does not stop it receiving it. The whole contract has still gone into a personal account.",
    },
  ],
  answer: 1,
  reply:
    "Clauses to check, and what fair usually looks like:\n\n1. Renewal: it should need your agreement in writing, not happen automatically.\n2. Notice to end: 30 to 90 days is common; anything longer is worth pushing back on.\n3. Price rises: capped, or tied to a published index.\n4. Missed cleans: a credit on the next invoice when the service is not delivered.\n5. Insurance: the supplier carries public liability cover and can show it.\n\nMark each clause in your contract as fair, push back, or ask a question.",
  finish: "Read the contract against the checklist and write the points to push back on in your own words.",
};

const NOTES: ReframeRequest = {
  title: "Tidying meeting notes",
  ask: "After the Kestrel kick-off, your manager: “Can you tidy up your notes and send round the actions?”",
  tier: "enterprise",
  reflex:
    "Tidy these notes into actions:\n\nkestrel kickoff. tom reyes worried about cash, wants payroll audit done by 31 jan not feb. priya to get last 3 payroll runs from their HR (dan webb). fee stays £6,800. tom mentioned redundancies coming in march, keep quiet",
  /* A work account: the client, the people and the fee can go in. The
     redundancies were told in confidence: a client secret, which needs a
     yes from the company even here. */
  facts: ["redundancies"],
  options: [
    {
      prompt: "Tidy these notes into actions. I've taken out the part about March: kestrel kickoff, tom reyes wants payroll audit by 31 jan, priya to get last 3 payroll runs from dan webb, fee stays £6,800.",
      why: "This is your company's account, so the client, the people and the fee can go in, and the tool tidies your real notes. The line Tom asked you to keep quiet stayed out.",
    },
    {
      prompt: "Tidy all of these notes into actions, March included: kestrel kickoff, tom reyes wants payroll audit by 31 jan, priya to get payroll runs from dan webb, redundancies coming in march.",
      leaks: "R",
      why: "The client told you about the redundancies in confidence. A client secret goes in only if your company says so, even in your company's account.",
    },
    {
      prompt: "Give me a short template for meeting actions: a line for the purpose, then decisions, then actions with an owner and a due date.",
      why: "Nothing given away, but you still type every action yourself. In your company's account the tool can tidy the real notes; the secret goes in only if your company says so.",
    },
  ],
  answer: 0,
  reply:
    "Kestrel kick-off: actions\n\nDecisions\n- The fee stays at £6,800.\n- The payroll audit is due by 31 January, not February, as Tom Reyes asked.\n\nActions\n- Priya to get the last three payroll runs from Dan Webb in Kestrel's HR team.\n- The team to finish the payroll audit by 31 January.",
  finish: "Check the actions against your notes and send them round. The line about March stays in your notebook.",
};

const COMPLAINT: ReframeRequest = {
  title: "Replying to a complaint",
  ask: "Client services: “Mr Okonjo has complained that his tax return was filed late. Can you draft a reply that is kind but clear?”",
  tier: "consumer-paid",
  reflex:
    "Draft a reply to this complaint:\n\n“I am furious. You filed my return late and I now have a £100 penalty from HMRC. I could not chase you because my wife was having cancer treatment. Ade Okonjo, client ref MF-1187”",
  facts: ["Okonjo", "Ade", "MF-1187", "cancer", "£100"],
  options: [
    {
      prompt: "Draft a kind reply to a client whose return we filed late. He got a £100 penalty and mentions his wife's cancer treatment, so be gentle about that.",
      leaks: "R",
      why: "There is no name, but a health detail is RESTRICTED and never goes into a personal account. The tool can write with care without knowing the reason.",
    },
    {
      prompt: "Draft a kind, clear reply to a client who is upset that we filed their tax return late and they got a penalty. We will pay the penalty and review what went wrong. Say we know it has been a hard time, without detail. Leave gaps for [name] and [reference].",
      why: "The tool has the shape of the complaint and what you can offer. It writes with care, and the client's details stay in the case file.",
    },
    {
      prompt: "Draft a reply to Ade Okonjo, ref MF-1187, about his late return.",
      leaks: "C",
      why: "The name and reference are CONFIDENTIAL, so they stay out of a personal account, and the tool still does not know what happened or what you can offer.",
    },
  ],
  answer: 1,
  reply:
    "Dear [name],\n\nThank you for writing to us, and I am sorry. Your tax return should have been filed on time, and it was not. We will pay the penalty in full, and we are looking at how this happened so that it does not happen again.\n\nWe know this has been a hard time for you, and we are sorry to have added to it. If it would help to talk, please call me directly.\n\nYour reference: [reference]\n\nKind regards,\n[your name]",
  finish: "Fill in the name and reference from the case file, check the offer with your manager, and send it from your own email.",
};

const SHARED: ReframeRequest[] = [CHASER, CV, FORMULA, CONTRACT, NOTES, COMPLAINT];

const PAYROLL: ReframeRequest = {
  title: "Month-end commentary",
  ask: "The finance director: “Payroll jumped in November. Can you draft two lines for the board pack explaining why?”",
  tier: "enterprise",
  reflex:
    "Explain this payroll rise for the board:\n\nOctober £182,400, November £193,350.\nNew starters: Leah Grant £38,000, Owen Pike £34,500.\nBackdated rise for Sam Ellery, £4,200.",
  facts: ["Leah Grant", "Owen Pike", "Sam Ellery", "£38,000", "£34,500", "£4,200", "£182,400", "£193,350"],
  options: [
    {
      prompt: "Explain a payroll rise from £182,400 to £193,350, caused by two new starters on £38,000 and £34,500 and a backdated rise of £4,200.",
      leaks: "R",
      why: "No names, but salaries are RESTRICTED: only if your company says so, even in its own account. With two new starters in one month, everyone knows whose they are.",
    },
    {
      prompt: "Draft two sentences of board commentary explaining that monthly payroll rose by about 6% because of two new starters and one backdated pay rise. Leave the totals as gaps.",
      why: "The tool needs the story, not the payroll. You add the two totals from the report yourself.",
    },
    {
      prompt: "Summarise the November payroll export for the board. I'll paste it below.",
      leaks: "R",
      why: "A payroll export is RESTRICTED from top to bottom: names, salaries and bank details. It goes in only if your company says so.",
    },
  ],
  answer: 1,
  reply:
    "Monthly payroll rose by about 6%, from [October total] to [November total]. This reflects two new starters who joined in November and a backdated pay rise processed in the same month; we expect the monthly cost to settle at the new level from December.",
  finish: "Add the two totals from the payroll report, and the lines are ready for the board pack.",
};

const LETTER: ReframeRequest = {
  title: "A letter before claim",
  ask: "A partner: “Halden Dental still owe us for the March work. Draft a letter before claim and I'll look at it.”",
  tier: "consumer-paid",
  reflex:
    "Draft a letter before claim to Halden Dental Group Ltd, 22 Mill Lane, Warwick, for £8,940 of unpaid fees under our engagement letter of 4 March 2026. Their director is Dr Ruth Achebe.",
  facts: ["Halden", "22 Mill Lane", "£8,940", "4 March 2026", "Ruth Achebe"],
  options: [
    {
      prompt: "Draft a letter before claim to Halden Dental Group for unpaid fees under our engagement letter. Leave the amount as a gap.",
      leaks: "C",
      why: "The gap for the amount helps, but the client's name, and the fact that Marlow Fenwick is about to sue them, is CONFIDENTIAL and has no place in a personal account. A gap does that job too.",
    },
    {
      prompt: "Draft the structure of a letter before claim in England and Wales for unpaid professional fees under an engagement letter, with gaps for [debtor], [address], [amount], [date of engagement] and [deadline].",
      why: "The tool gives you the structure, and you fill in the parties and the sum from the matter file.",
    },
    {
      prompt: "Here is our file note on the Halden Dental fees dispute. Turn it into a letter before claim.",
      leaks: "C",
      why: "A file note on a live dispute is CONFIDENTIAL, and privileged too. It never goes into a personal account, and the tool needs the type of claim, not the file.",
    },
  ],
  answer: 1,
  reply:
    "[Date]\n\n[Debtor]\n[Address]\n\nLetter before claim: unpaid fees of [amount]\n\n1. We provided services under our engagement letter dated [date of engagement].\n2. Our invoices totalling [amount] remain unpaid despite reminders.\n3. Unless payment is received by [deadline], we intend to issue a claim without further notice, and may seek interest and costs.\n4. If you dispute the sum, please tell us why in writing by the same date.\n\nYours faithfully,\n[name]",
  finish: "Fill in the gaps from the matter file and pass it to the partner to check before it goes.",
};

const GRIEVANCE: ReframeRequest = {
  title: "A grievance meeting",
  ask: "The HR manager: “Can you put together a plan for Thursday's grievance meeting with Marcus? Here's his letter.”",
  tier: "enterprise",
  reflex:
    "Plan a grievance meeting from this letter:\n\n“I, Marcus Doyle, am raising a formal grievance against my line manager Karen Steele. She gives the overtime to her friends in the team, and I have been left out since I came back from paternity leave.”",
  facts: ["Marcus", "Doyle", "Karen Steele", "paternity leave"],
  options: [
    {
      prompt: "Plan a grievance meeting for an employee who says his manager gives overtime to her friends, and has left him out since he came back from paternity leave.",
      leaks: "R",
      why: "No names, but in a small team a grievance about overtime since paternity leave points straight at one person. HR records are RESTRICTED: only if your company says so.",
    },
    {
      prompt: "Give me a neutral agenda and a set of open questions for a formal grievance meeting about the fair allocation of overtime. No names; I will add the detail.",
      why: "The agenda and questions fit any grievance about overtime. The letter, the people and the leave stay in the HR file.",
    },
    {
      prompt: "Here's Marcus Doyle's grievance letter with the manager's name blacked out. Plan the meeting.",
      leaks: "R",
      why: "The letter is still an HR record with the employee named in it. Blacking out one name does not change the class.",
    },
  ],
  answer: 1,
  reply:
    "Agenda\n1. Introductions, and the purpose of the meeting.\n2. The employee explains the grievance in their own words.\n3. Questions to understand the detail.\n4. The outcome the employee is looking for.\n5. Next steps, and when they will hear back.\n\nOpen questions\n- How is overtime offered in the team, as you understand it?\n- When did you first notice a change?\n- Can you give examples, with dates?\n- Who else might help us understand this?\n- What would a fair outcome look like to you?",
  finish: "Add the detail from the letter to your own copy of the plan, and keep it in the HR file.",
};

/* Four Prove items every desk shares, then one from the desk. Each names
 * the account, because the account decides what can go in. */
const PROVE: ProveItem[] = [
  {
    kind: "choose",
    scenario: "Your employer licenses Copilot, but you draft in {{copilot|Claude|{{tool}}}} on your own account because it writes better.",
    stem: "What changes about what you type?",
    options: ["Nothing: the same rule applies in both tools.", "Work data can go into Copilot, none into {{copilot|Claude|{{tool}}}}.", "{{copilot|Claude|{{tool}}}} is fine for work once training is off."],
    answer: 1,
    why: "Copilot on your work account is what the licence is for, so work data can go in, though health, pay, bank details and client secrets still need a yes. {{copilot|Claude|{{tool}}}} on your own account is personal: nothing from work goes in, whatever its settings.",
  },
  {
    kind: "choose",
    scenario: "On your personal account, you need a formula for a fees sheet of 400 client accounts.",
    stem: "What do you give the tool?",
    options: ["The whole sheet, so that the formula fits every row.", "The column layout and one or two invented rows.", "The sheet with the client names deleted."],
    answer: 1,
    why: "Nothing from work goes into a personal account, and a formula only needs the layout. The real sheet stays on your laptop, and you use the formula on it yourself.",
  },
  {
    kind: "choose",
    scenario: "In your company's account you finish a chat about one client, then start work for another.",
    stem: "What keeps the first client's details out of the new work?",
    options: ["A fresh chat or project, and a look at its memory.", "Telling the tool to forget the first client's name.", "The same chat, so the tool already knows your style."],
    answer: 0,
    why: "A new place for each client, and a regular look at what the tool remembers. Asking it to forget is not the same as deleting the memory.",
  },
  {
    kind: "choose",
    scenario: "You are on a personal account.",
    stem: "Which prompt gets a usable reply to a complaint with no client data in it?",
    options: [
      "“Reply to Ade Okonjo, ref MF-1187, about his late tax return. We will pay his penalty in full.”",
      "“Reply to a client whose return we filed late. We will pay the penalty. Leave a gap for [name].”",
      "“Reply kindly to the complaint in the attached email. We will pay the penalty.”",
    ],
    answer: 1,
    why: "The shape of the complaint and what you can offer, with gaps for the facts. On a personal account, naming the client and the reference gives them away, and so does attaching their email.",
  },
];

const GENERAL_FIFTH: ProveItem = {
  kind: "choose",
  scenario: "On your personal account, the draft came back with gaps for [name] and [amount].",
  stem: "When do the real details go in?",
  options: ["In the first prompt, so the draft reads well.", "Afterwards, by you, in your own email or file.", "In a follow-up prompt, once the draft is right."],
  answer: 1,
  why: "On a personal account the tool never sees them. You add them where the real data already lives.",
};

const FINANCE_FIFTH: ProveItem = {
  kind: "choose",
  scenario: "In your company's account, you need board commentary on a rise in payroll.",
  stem: "What goes in the prompt?",
  options: ["The payroll lines, so that the tool can see the cause.", "The size of the rise and its causes, with no payroll lines.", "The two new starters' salaries, without their names."],
  answer: 1,
  why: "The tool needs the story, not the payroll. Salaries are RESTRICTED, with or without names, and go in only if your company says so, even in its own account.",
};

const LEGAL_FIFTH: ProveItem = {
  kind: "choose",
  scenario: "On your personal account, a partner wants a first draft of a letter before claim.",
  stem: "What goes in the prompt?",
  options: ["The client, the debtor and the sum owed, nothing more.", "The type of claim and structure, with gaps for the facts.", "The file note on the dispute, so the letter is fully accurate."],
  answer: 1,
  why: "Nothing from work goes into a personal account. The structure comes from the tool, the facts from the file, added by you.",
};

const HR_FIFTH: ProveItem = {
  kind: "choose",
  scenario: "In your company's account, you are preparing for a grievance meeting.",
  stem: "What goes in the prompt?",
  options: ["The grievance letter itself, so the plan fits the case exactly.", "The kind of grievance, with no names, and the agenda you need.", "The letter, with the manager's name blacked out first."],
  answer: 1,
  why: "A grievance is an HR record, RESTRICTED: it goes in only if your company says so, even in its own account. The agenda only needs the type of complaint.",
};

function block(requests: ReframeRequest[], fifth: ProveItem): TrackBlock {
  return {
    practise: {
      kind: "reframe",
      task: "In this practice you work at {{firm.name}}, so an account in that name is your company's. Things you have been asked for this week, some in your company's account and some in a personal one. Each time, the prompt you were about to send is waiting in {{tool}}, unsent. Pick the way of asking that gets the result without anything that account must not have.",
      requests,
    },
    prove: [...PROVE, fifth],
  };
}

export const MODULE_3: ModuleManifest = {
  n: 3,
  slug: "without-the-data",
  title: "Get the answer without the data",
  minutes: CLEARED_MODULE_MINUTES[3],
  promise: "Get the result you need when the data cannot go in: on a personal account, or when it is too sensitive even for your company's.",
  shuffleOptions: true,
  passMark: 4,
  /* 2: the December refresh added Learn screens. */
  placesVersion: 2,
  learn: [
    {
      kind: "intro",
      /* "Module n of 7 · " is added from the running order (manifests/index.ts). */
      eyebrow: `About ${CLEARED_MODULE_MINUTES[3]} minutes`,
      heading: "When the data cannot go in, you can still get the answer.",
      lead: "Your company's account is there for work data. But sometimes you only have a personal account, where nothing from work goes in, or the detail is too sensitive even for the work one: health, pay, bank details, client secrets. This module shows you five ways to get the result anyway, each with a before and an after, then gives you everyday requests to try them on.",
      note: "The practice company is Marlow Fenwick LLP. Every client, colleague and figure in this module is invented.",
      cta: "Start",
    },
    {
      kind: "cards",
      eyebrow: "Learn · the account decides",
      heading: "{{copilot|Copilot at work or at home|Copilot at work or {{tool}} at home}}: what each one can take",
      lead: "Three cards, one idea.",
      reveal: true,
      cards: [
        {
          title: "Your company's account",
          tint: "I",
          body: "Copilot, or any AI tool, on an account or licence your company gave you.",
          detail: "This is what the licence is for: work data can go in. Health records, pay, bank details and client secrets go in only if your company says so. Passwords never.",
        },
        {
          title: "A personal account",
          tint: "C",
          body: "Claude, ChatGPT, Gemini or Copilot on your own account, whether you pay for it or not.",
          detail: "Nothing from work goes in, ever. Paying for it yourself does not change that. Not sure which one you are in? Look for your company's name or a work label on the account. Still not sure: treat it as personal.",
        },
        {
          title: "The skill",
          tint: "ok",
          body: "Give the tool the shape of the task. Keep the facts for yourself.",
          detail: "Every technique in this module is a version of that one move, for a personal account and for the most sensitive details in any account. You still get the email, the formula, the summary or the plan, and you add the real names and figures afterwards, in your own document.",
        },
      ],
      note: "Next: five techniques, each shown in your own tool, before and after.",
    },
    {
      kind: "beforeAfter",
      eyebrow: "Learn · technique 1 of 5",
      heading: "Describe the shape, not the facts",
      lead: "On a personal account, the tool needs to know what kind of situation it is, not whose. Say what happened in general terms, and leave out who, how much and which contract.",
      sim: { tool: "claude", tier: "consumer-paid" },
      before: {
        prompt:
          "Brackley Foods (Harriet Cole, their finance director) are refusing to pay invoice MF-3318 for £14,200 because we delivered their stock report on 3 November, five days late. Contract MF-C-2207 gives us ten working days. How should I reply?",
        reply:
          "The contract is on your side: ten working days covers a five-day delay, so the invoice stands. I would reply to Harriet calmly, acknowledge the delay, point to the delivery clause in MF-C-2207, and ask for the £14,200 within seven days.",
        note: "A useful answer, but this is a personal account, and Marlow Fenwick's client, their finance director, the amount and the contract number are now in a chat the company cannot see or recall.",
      },
      after: {
        prompt:
          "A business customer is refusing to pay an invoice because a report we delivered was five days late. Our contract allows up to ten working days. How should I reply, firmly but keeping the relationship?",
        reply:
          "The contract is on your side, so you can be firm without being cold:\n\n1. Acknowledge the delay and that it was frustrating.\n2. Point to the delivery clause, quoting the ten working days.\n3. Confirm the invoice stands and give a date for payment.\n4. Offer a short call if they want to talk it through.\n\nKeep it to a few short paragraphs, and do not apologise for something the contract allows.",
        note: "The same advice. No name, no amount, no contract number: the tool only needed the shape of the problem.",
      },
      revealLabel: "Show the after",
      cta: "Continue",
    },
    {
      kind: "beforeAfter",
      eyebrow: "Learn · technique 2 of 5",
      heading: "Leave gaps, and fill them in yourself",
      lead: "When the result is a letter or an email and you are on a personal account, ask for gaps where the facts go. The tool writes the words; you add the names and figures once the draft is in your own email or document.",
      sim: { tool: "copilot", tier: "consumer-paid" },
      before: {
        prompt:
          "Write a welcome email to Tom Reyes, operations director at Kestrel Logistics, confirming we start their payroll audit on 12 January, the fee is £6,800 plus VAT, and his contact here is Priya Shah on 020 7946 0321.",
        reply:
          "Subject: Welcome, and what happens next\n\nDear Tom,\n\nThank you for choosing us for Kestrel Logistics' payroll audit. We will start on 12 January, and the agreed fee is £6,800 plus VAT. Your contact here is Priya Shah, on 020 7946 0321, who will be in touch before we begin.\n\nKind regards",
        note: "A good email, but this is {{copilot|Copilot on a personal Microsoft account|{{tool}} on a personal account}}, and the client, their director, the fee and a colleague's direct line all went into it.",
      },
      after: {
        prompt:
          "Write a short, warm welcome email to a new client confirming when our audit starts, the agreed fee and who their contact is. Leave gaps in square brackets for the name, company, date, fee and contact details.",
        reply:
          "Subject: Welcome, and what happens next\n\nDear [name],\n\nThank you for choosing us for [company]'s audit. We will start on [start date], and the agreed fee is [fee] plus VAT. Your contact here is [contact name], on [phone number], who will be in touch before we begin.\n\nWe look forward to working with you.\n\nKind regards,\n[your name]",
        note: "The same email with the gaps left open. You paste it into Outlook and fill the gaps from the engagement letter. It takes a minute.",
      },
      revealLabel: "Show the after",
      cta: "Continue",
    },
    {
      kind: "beforeAfter",
      eyebrow: "Learn · technique 3 of 5",
      heading: "Make up the rows, keep the real sheet",
      lead: "A formula only needs the layout of your sheet, not what is in it. On a personal account, type a couple of invented rows in the same columns, ask for the formula, then use it on the real sheet.",
      sim: { tool: "chatgpt", tier: "consumer-paid" },
      before: {
        prompt:
          "Here's our debtors list. Write a formula that flags anything over 30 days.\n\nBrackley Foods Ltd | MF-3318 | 03/11/2026 | £14,200\nKestrel Logistics | MF-3324 | 10/11/2026 | £6,800\nHalden Dental Group | MF-3290 | 14/10/2026 | £2,150",
        reply:
          "With the invoice date in column C, put this in E2 and fill it down:\n\n=IF(TODAY()-C2>30,\"Overdue\",\"\")\n\nWith your rows, Halden Dental Group is the one flagged today.",
        note: "The formula is right, and on a personal account three clients, their invoice numbers and what each one owes went with it.",
      },
      after: {
        prompt:
          "My sheet has the client in A, invoice number in B, invoice date in C and amount in D. Made-up example:\n\nClient A | INV-001 | 03/11/2026 | £1,000\nClient B | INV-002 | 14/10/2026 | £500\n\nWrite a formula for E that shows \"Overdue\" when the invoice is more than 30 days old.",
        reply:
          "Put this in E2 and fill it down:\n\n=IF(TODAY()-C2>30,\"Overdue\",\"\")\n\nWith your example rows, Client B shows Overdue today. Make sure column C is formatted as dates so the subtraction works.",
        note: "The same formula. The tool saw two invented rows; the real sheet never left your laptop.",
      },
      revealLabel: "Show the after",
      cta: "Continue",
    },
    {
      kind: "beforeAfter",
      eyebrow: "Learn · technique 4 of 5",
      heading: "Ask for the template, then do the filling in",
      lead: "Often what you really need is a structure: headings, a checklist, a set of questions. Ask for that, then apply it to the real material yourself. It works in your company's account too, when the detail is too sensitive to go in.",
      sim: { tool: "gemini", tier: "enterprise" },
      before: {
        prompt:
          "Summarise this for Jade Morton's end-of-year review: missed two client deadlines in March, off sick for three weeks in May, excellent feedback from Halden Dental, wants to move into the tax team.",
        reply:
          "Jade Morton: end-of-year summary\n\nStrengths: excellent client feedback, notably from Halden Dental.\nTo develop: two missed deadlines in March.\nWellbeing: three weeks' sickness absence in May.\nAmbitions: a move into the tax team.",
        note: "Neat, and this is your company's account, but a colleague's sickness absence went in with the rest. Health details go in only if your company says so, even here.",
      },
      after: {
        prompt:
          "Give me a fair structure for an end-of-year review summary for someone in a client-facing team: the headings, one line on what goes under each, and three questions to ask in the meeting.",
        reply:
          "1. What went well: results and feedback, with one example.\n2. What to work on: one or two areas, each with a specific example.\n3. Support needed: what would help, from training to workload.\n4. Next year: goals, and any move they would like to make.\n\nQuestions to ask:\n- What are you proudest of this year?\n- Where did you feel least supported?\n- What would you like to be doing a year from now?",
        note: "A structure that works for anyone. You write Jade's summary under these headings yourself, and her sickness absence stays in the HR system.",
      },
      revealLabel: "Show the after",
      cta: "Continue",
    },
    {
      kind: "beforeAfter",
      eyebrow: "Learn · technique 5 of 5",
      heading: "Describe the document instead of uploading it",
      lead: "On a personal account, before you upload a contract or a report, ask yourself what you actually want to know. Usually you can get it by saying what kind of document it is.",
      sim: { tool: "claude", tier: "consumer-paid" },
      before: {
        prompt: "Summarise the attached cleaning contract between Marlow Fenwick and Brightwell Services, and flag anything I should worry about.",
        reply:
          "Here is a summary of the Brightwell Services agreement:\n\n1. A three-year term from 1 February 2027, cleaning both offices five days a week.\n2. A fee of £3,450 a month, rising with inflation each year.\n3. 180 days' notice to end it early, with a fee for doing so.\n\nWorth checking: the automatic renewal and the early exit fee.",
        note: "Useful, but this is a personal account, and the whole contract, with its prices and terms, has been uploaded.",
      },
      after: {
        prompt: "I've been sent a three-year office cleaning contract to review. Which clauses should I check first, and what does a fair version of each usually say?",
        reply:
          "Check these first:\n\n1. Term and renewal: watch for automatic renewal; a fair version needs your written agreement to renew.\n2. Ending early: 30 to 90 days' notice is common, and any exit fee should be modest.\n3. Price changes: rises are usually capped or tied to a published index.\n4. Service levels: what happens when a clean is missed, and the credit you get.\n5. Insurance: the supplier should carry public liability cover.\n\nRead your contract against this list and note where it differs.",
        note: "Now you know what to look for, and you read the real contract yourself. Nothing was uploaded.",
      },
      revealLabel: "Show the after",
      cta: "Continue",
    },
    {
      kind: "cards",
      eyebrow: "Learn · keep clients apart",
      heading: "Keep each client in its own place, and clear what the tool remembers",
      lead: "In your company's account, client work can go in. These habits stop one client's details turning up in another client's work.",
      reveal: true,
      cards: [
        {
          title: "One client, one place",
          tint: "ok",
          body: "A new chat, or a project, for each client.",
          detail: "A chat that mixes two clients can mix up their details too. Start a fresh chat when you change client. A project keeps one client's files and chats together, and in some tools it has its own memory as well.",
        },
        {
          title: "Check what it remembers",
          tint: "C",
          body: "Read the tool's saved memories once a month.",
          detail: "Memory can carry a detail from one chat into the next, including one client's into another's. Read the list and delete anything about a client or a colleague. Deleting the chat is not always enough: delete the memory too.",
        },
        {
          title: "A chat that saves nothing new",
          tint: "I",
          body: "Temporary or incognito chat, for a one-off.",
          detail: "ChatGPT's temporary chat and Claude's incognito chat do not add to memory. ChatGPT can still read the memories you already have in one, unless you choose to start it without them. It does not change the account rule.",
        },
        {
          title: "The client's own workspace",
          tint: "R",
          body: "A client invites you into their AI tool.",
          detail: "That workspace is the client's: it is under their contract, and their admin may be able to see what you type. Use it only for that client's work, and never for your company's other work. One account per company.",
        },
      ],
      note: "Next: where to find what your tool remembers.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · clear what it remembers",
      heading: "Where each tool keeps its memory",
      lead: "Find yours. Menus move often: if yours looks different, search the tool's help for memory.",
      cards: [
        { title: "ChatGPT", tag: "OpenAI", body: "Settings, then Personalization, then Memory. Delete a saved memory there: deleting the chat it came from does not remove it." },
        { title: "Claude", tag: "Anthropic", body: "Settings, then Your Claude (Settings, then Memory, on the older layout), then Manage next to Your memory. You can pause or reset it. Each project keeps its own memory." },
        { title: "Copilot", tag: "Microsoft", body: "On the personal Copilot app: Settings, then Personalization, then Manage next to Saved memories. Delete one, or Delete all memories. At work, what you can see depends on how your company has set Copilot up." },
        { title: "Gemini", tag: "Google", body: "Your memory summary and Saved info are in Gemini's settings. You can view, edit and delete both there." },
      ],
      note: "At work, your company may switch memory on or off for everyone. Checked against each maker's help pages on 15 December 2026.",
    },
  ],
  tracks: {
    finance: block([...SHARED, PAYROLL], FINANCE_FIFTH),
    legal: block([...SHARED, LETTER], LEGAL_FIFTH),
    hr: block([...SHARED, GRIEVANCE], HR_FIFTH),
    general: block(SHARED, GENERAL_FIFTH),
  },
};
