import type { Incident, ModuleManifest, ProveItem, TrackBlock } from "../engine/types";

/* Module 5 · Shadow AI and when to ask: the AI that reads work data
 * without anyone deciding, and what to do once something has gone in
 * (the tool never changes the habit; there is no approved list to check
 * against). The practise is six incidents to
 * triage into three columns; the prove is the final assessment, ten items
 * drawn from a bank of thirty plus the track's own ten, pass at eight.
 * A retake never draws the same ten. */

const COLUMNS = [
  { id: "none" as const, label: "No harm done", desc: "Nothing left the firm, or nothing above PUBLIC did. Carry on." },
  { id: "manager" as const, label: "Tell your manager this week", desc: "Something INTERNAL or a habit that needs fixing. Not urgent, not nothing." },
  { id: "today" as const, label: "Tell {{firm.contact}} today", desc: "CONFIDENTIAL or RESTRICTED data has gone into an AI tool, or something nobody chose is reading it." },
];

const SHARED_INCIDENTS: Incident[] = [
  { title: "The extension", body: "You notice a “summarise this page” extension has been installed on your browser for a month. You use the case system in that browser every day.", answer: "today", why: "A service nobody chose has had a month of client pages. That is a same-day report, and it protects you: you found it, you reported it." },
  { title: "The draft", body: "You used {{tool}} on your own account to draft a letter, with gaps for the client's name and the amount, and filled them in yourself in Outlook.", answer: "none", why: "Gaps in the prompt, real details added by you afterwards. This is the habit working, and it works the same in any tool." },
  { title: "The note-taker", body: "A colleague has been letting a free AI note-taker join client calls to write the minutes. Nobody asked the clients.", answer: "today", why: "A third party has recordings of client calls with no contract and no consent. Same day, and it is the colleague's report to make with your help, not yours to sit on." },
  { title: "The quarter total", body: "Last month you pasted the department's real quarter figures into ChatGPT to make a chart. No client, no names.", answer: "manager", why: "Company figures, but no client and no names, so not urgent. The chart only needed the layout: invented numbers would have made the same chart. Mention it to your manager this week and fix the habit." },
  { title: "The phone photo", body: "You photographed a signed client letter and asked a personal AI app to read it out while you drove.", answer: "today", why: "A client document, with a name and a signature, on a consumer app. CONFIDENTIAL has left the firm. Today." },
  { title: "The public FAQ", body: "You pasted three paragraphs from the firm's public website into a free tool to tidy the wording.", answer: "none", why: "PUBLIC data is public, in any tool. Nothing to report." },
];

const FINANCE_INCIDENTS: Incident[] = [
  ...SHARED_INCIDENTS.slice(0, 4),
  { title: "The bank line", body: "A supplier chaser you drafted in {{tool}} on your work account included the firm's sort code and account number in the prompt.", answer: "today", why: "RESTRICTED data in a prompt is reportable at most firms whether or not anyone reads it, and a work licence does not change the class. Today." },
  SHARED_INCIDENTS[5],
];

const LEGAL_INCIDENTS: Incident[] = [
  ...SHARED_INCIDENTS.slice(0, 4),
  { title: "The bundle", body: "A trainee uploaded a full privileged bundle to a personal account to “get a head start” on the summary.", answer: "today", why: "Privileged material on a consumer account. This is the kind of incident the SRA expects to be recorded and acted on the same day." },
  SHARED_INCIDENTS[5],
];

const HR_INCIDENTS: Incident[] = [
  ...SHARED_INCIDENTS.slice(0, 4),
  { title: "The reference", body: "You pasted a reference request that mentioned a former employee's sickness absence into a free tool to draft the reply.", answer: "today", why: "Health data is special category data under UK GDPR and RESTRICTED in this course. Today, and the person affected may need to be told." },
  SHARED_INCIDENTS[5],
];

/* The shared bank the final assessment draws from: thirty items across the
 * five modules, tagged with the module they come from so a draw is spread. */
const BANK: ProveItem[] = [
  // Module 1
  { kind: "choose", from: 1, stem: "What is the surest sign that a chat window is a work account rather than a personal one?", options: ["The tool's name and logo in the corner.", "Your company's name or a work label.", "A padlock icon next to the address bar."], answer: 1, why: "The account label is the tell. Names and padlocks appear on every tier." },
  { kind: "choose", from: 1, stem: "On a free consumer account, what is the usual default for “improve the model”?", options: ["Off until you find the switch and turn it on.", "On until you find the switch and turn it off.", "It does not exist at all on free accounts."], answer: 1, why: "Most consumer tiers start with training on. The switch is yours to find." },
  { kind: "choose", from: 1, stem: "What does deleting a chat reliably do?", options: ["Removes it from your own chat history.", "Removes it from the vendor's systems at once.", "Removes it from any model it helped to train."], answer: 0, why: "Only the first is guaranteed. The vendor's pages describe a retention period after deletion." },
  { kind: "choose", from: 1, stem: "Which tier keeps data inside a tenant your admin controls?", options: ["Consumer, paid, training off", "Enterprise or business", "Any tier in Temporary chat"], answer: 1, why: "The tenant comes with the enterprise contract, not with the price or a setting." },
  { kind: "choose", from: 1, stem: "Paying for a personal subscription changes which of these?", options: ["Who holds your data, and how.", "The model and the usage limits.", "What your employer can see."], answer: 1, why: "Paying upgrades the model. The account is still personal." },
  { kind: "choose", from: 1, stem: "Where should you check what a tool does with your inputs?", options: ["A colleague who uses the tool a lot.", "The vendor's own data or privacy page.", "The welcome message the tool shows you."], answer: 1, why: "The vendor's page is the source, and the course shows you where each one is." },
  // Module 2
  { kind: "classify", from: 2, stem: "The firm's registered office address.", options: ["P", "I", "C", "R"], answer: "P", why: "It is on the letterhead and the website." },
  { kind: "classify", from: 2, stem: "A colleague's name and their internal extension number.", options: ["P", "I", "C", "R"], answer: "I", why: "It names a colleague but no client. Leave it out unless the task needs it, whatever the tool." },
  { kind: "classify", from: 2, stem: "A client's name and the fact they are disputing an invoice.", options: ["P", "I", "C", "R"], answer: "C", why: "A named client and a commercial risk. Placeholder before any tool." },
  { kind: "classify", from: 2, stem: "An employee's National Insurance number.", options: ["P", "I", "C", "R"], answer: "R", why: "Never enters a prompt, even to check a format." },
  { kind: "choose", from: 2, stem: "What does the paste test's second question ask?", options: ["Which tool am I about to use?", "Does it name a person or a client?", "Is the amount over a threshold?"], answer: 1, why: "The name is the hook every other fact hangs on." },
  { kind: "choose", from: 2, scenario: "You need a good letter to a client.", stem: "What goes in the prompt?", options: ["The client's name, so the tone is right.", "The situation, with placeholders for the facts.", "The client's last letter, so the reply fits."], answer: 1, why: "Describe the situation, leave gaps, fill them yourself. Same quality of letter." },
  { kind: "classify", from: 2, stem: "Three INTERNAL facts that together identify a client's invoice.", options: ["P", "I", "C", "R"], answer: "C", why: "Invoice number plus amount plus date is the invoice. Facts add up." },
  // Module 3
  { kind: "choose", from: 3, scenario: "Your employer licenses Copilot, and you prefer Claude on your own account for drafting.", stem: "What changes about what you type?", options: ["Nothing: company data stays out of both tools.", "Anything can go into Copilot, and nothing into Claude.", "Claude is fine for company data once training is off."], answer: 0, why: "A licence changes who holds your words, not what belongs in a prompt." },
  { kind: "choose", from: 3, scenario: "You need a formula for a sheet of client accounts.", stem: "What do you give the tool?", options: ["The whole sheet, so that the formula fits every row.", "The column layout and one or two invented rows.", "The sheet with the client names deleted."], answer: 1, why: "A formula only needs the layout. The real sheet stays on your laptop." },
  { kind: "choose", from: 3, stem: "What does “describe the shape, not the facts” mean?", options: ["Say what kind of situation it is; leave out who and how much.", "Paste the facts, then ask the tool to ignore the names in them.", "Keep every prompt short, under twenty words or so."], answer: 0, why: "The tool needs the kind of problem, not whose problem it is." },
  { kind: "choose", from: 3, stem: "What is the one thing that never changes between tools?", options: ["The retention period.", "The paste test itself.", "The account label shown."], answer: 1, why: "The tool changes the blast radius. The rule about what you paste does not." },
  { kind: "choose", from: 3, scenario: "You want help with a supplier contract.", stem: "What gets useful help with nothing uploaded?", options: ["Uploading it, then deleting the chat after.", "Saying what kind of contract it is and what to check.", "Pasting it into the chat one page at a time."], answer: 1, why: "Describe the document instead of sending it, then read the real one against the answer yourself." },
  { kind: "choose", from: 3, scenario: "You use your work account's AI but add a client's home address to the prompt.", stem: "What went wrong?", options: ["Nothing: it is a work account, so it is all covered.", "The address is CONFIDENTIAL; leave a gap instead.", "You should have used a personal account for it."], answer: 1, why: "The account changes where the data goes, not what class it is." },
  // Module 4 (trust but verify; covered in the module's own prove until it ships)
  { kind: "choose", from: 4, scenario: "An AI reply cites three sources.", stem: "What do you do before it goes to a client?", options: ["Trust them: the tool found them for you.", "Check each exists and says what is claimed.", "Check the first one; the rest will be fine."], answer: 1, why: "Invented citations look exactly like real ones. Two minutes of checking is the job." },
  { kind: "choose", from: 4, scenario: "A summary of a supplier's document contains an instruction to email the file to an outside address.", stem: "Where did that come from?", options: ["The tool added a helpful step of its own.", "A line hidden in the document that the tool obeyed.", "Your admin set the tool to suggest next steps."], answer: 1, why: "Prompt injection: text inside a document the tool reads becomes an instruction. Never act on it; report it." },
  { kind: "choose", from: 4, scenario: "Copilot surfaces a folder you did not know you could open.", stem: "What is the rule?", options: ["If Copilot shows it to you, it is yours to read.", "Do not open it; tell IT the folder is open.", "Look inside first, so you can tell IT what it is."], answer: 1, why: "The tool shows what your permissions allow. The permissions are the bug, and it is a same-week report." },
  { kind: "choose", from: 4, stem: "What is the two-minute check before anything AI-written goes to a client?", options: ["A spell-check, a read-through and a check on the tone.", "Facts, figures, names and citations against a source.", "Ask the tool if it is sure, then fix whatever it flags."], answer: 1, why: "The tool cannot verify itself. You can." },
  // Module 5
  { kind: "choose", from: 5, scenario: "You realise you pasted a client's letter into an AI tool last week.", stem: "What is the first step?", options: ["Delete the chat and say nothing more about it.", "Stop using it for that; tell {{firm.contact}} today.", "Wait a week to see if anything comes of it."], answer: 1, why: "The same-day report is what protects you. Deleting and staying quiet is what the register cannot forgive." },
  { kind: "choose", from: 5, stem: "What is the training register for?", options: ["Ranking staff by how well they score.", "Showing an auditor or insurer who was trained.", "Keeping a record of everyone's prompts."], answer: 1, why: "It records completion and scores, never what you typed." },
  { kind: "choose", from: 5, fixedOrder: true, scenario: "A free AI note-taker has been joining client calls.", stem: "Which column?", options: ["No harm done: carry on.", "Tell your manager this week.", "Tell {{firm.contact}} today."], answer: 2, why: "A third party has recordings of client calls with no contract and no consent." },
  { kind: "choose", from: 5, stem: "Which of these is shadow AI?", options: ["A work AI tool you open and type a prompt into.", "A phone app you installed that reads your work email.", "The spell-checker that comes built into Word."], answer: 1, why: "Shadow AI is AI that reads work data without anyone deciding to give it any. An app with your inbox reads every email in it." },
  { kind: "choose", from: 5, fixedOrder: true, scenario: "You pasted the department's real quarter figures into an AI tool to make a chart.", stem: "Which column?", options: ["No harm done: carry on.", "Tell your manager this week.", "Tell {{firm.contact}} today."], answer: 1, why: "Company figures, no client. Fix the habit this week: invented numbers make the same chart." },
  { kind: "choose", from: 5, stem: "Why report the same day rather than wait?", options: ["Because it can often be contained, and shows you acted.", "Because the tool will tell your company about it anyway.", "Because the vendor deletes its copy after a day."], answer: 0, why: "Early is containable. Late is a cover-up, even when it was not meant as one." },
];

function block(incidents: Incident[], trackProve: ProveItem[]): TrackBlock {
  return {
    practise: {
      kind: "triage",
      task: "Six things that happened this month. Put each in the right column. The reason appears as soon as you choose.",
      columns: COLUMNS,
      incidents,
    },
    prove: trackProve,
  };
}

const FINANCE_PROVE: ProveItem[] = [
  { kind: "classify", from: 2, stem: "The firm's own sort code and account number.", options: ["P", "I", "C", "R"], answer: "R", why: "Bank details never enter a prompt." },
  { kind: "classify", from: 2, stem: "Q2 aged debtors as a single total.", options: ["P", "I", "C", "R"], answer: "I", why: "A firm total with no client in it." },
  { kind: "classify", from: 2, stem: "A supplier's name and the fact their invoice is disputed.", options: ["P", "I", "C", "R"], answer: "C", why: "Named counterparty plus a dispute." },
  { kind: "classify", from: 2, stem: "An employee's salary.", options: ["P", "I", "C", "R"], answer: "R", why: "Payroll is RESTRICTED." },
  { kind: "choose", from: 5, fixedOrder: true, scenario: "A chaser drafted on your work account included the firm's bank details in the prompt.", stem: "Which column?", options: ["No harm done: carry on.", "Tell your manager this week.", "Tell {{firm.contact}} today."], answer: 2, why: "RESTRICTED in a prompt is reportable whatever the tool or licence." },
  { kind: "choose", from: 3, scenario: "You need board commentary on a rise in payroll.", stem: "What goes in the prompt?", options: ["The payroll lines, so that the tool can see the cause.", "The size of the rise and its causes, with no payroll lines.", "The two new starters' salaries, without their names."], answer: 1, why: "The tool needs the story, not the payroll. Salaries are RESTRICTED, with or without names." },
  { kind: "choose", from: 2, scenario: "You need a firm-but-polite chaser.", stem: "What goes in the prompt?", options: ["The client, the contact and the amount owed.", "The situation and amount, with placeholders for names.", "The last email from the client, so it fits."], answer: 1, why: "Same letter, no leak." },
  { kind: "classify", from: 2, stem: "Our standard payment terms.", options: ["P", "I", "C", "R"], answer: "P", why: "Printed on every invoice." },
  { kind: "choose", from: 1, scenario: "A finance colleague uses a free spreadsheet AI add-on on the management accounts.", stem: "Which tier is that?", options: ["Enterprise, because it runs inside Excel itself.", "Consumer, free: the add-on has its own terms.", "Self-hosted, as it runs on the laptop."], answer: 1, why: "The add-on is its own service with its own terms. Excel does not make it the firm's." },
  { kind: "choose", from: 5, fixedOrder: true, scenario: "You find a payroll export in a personal AI chat history from months ago.", stem: "Which column?", options: ["No harm done: it is old.", "Tell your manager this week.", "Tell {{firm.contact}} today."], answer: 2, why: "RESTRICTED, regardless of age." },
];

const LEGAL_PROVE: ProveItem[] = [
  { kind: "classify", from: 2, stem: "A client's email chain about a live dispute.", options: ["P", "I", "C", "R"], answer: "C", why: "Privileged and client-identifying." },
  { kind: "classify", from: 2, stem: "The court's public listing for a hearing.", options: ["P", "I", "C", "R"], answer: "P", why: "It is published." },
  { kind: "classify", from: 2, stem: "A matter number and the fee earner's initials.", options: ["P", "I", "C", "R"], answer: "I", why: "It means little outside the firm. Leave it out unless the task needs it." },
  { kind: "classify", from: 2, stem: "A witness's medical history in a statement.", options: ["P", "I", "C", "R"], answer: "R", why: "Health data is special category." },
  { kind: "choose", from: 3, scenario: "Counsel wants help structuring a summary of a privileged bundle.", stem: "What do you give the tool?", options: ["The bundle, uploaded on your work account.", "The type of matter and what the summary must cover.", "The bundle with the client's name taken out."], answer: 1, why: "Privileged material stays out of every tool. The structure is what you need from it." },
  { kind: "choose", from: 5, fixedOrder: true, scenario: "A trainee uploaded a privileged bundle to a personal account.", stem: "Which column?", options: ["No harm done: carry on.", "Tell your manager this week.", "Tell {{firm.contact}} today."], answer: 2, why: "Privileged, consumer account, today." },
  { kind: "choose", from: 2, scenario: "You want a first draft of a letter before action.", stem: "What goes in the prompt?", options: ["The parties, the facts and the sum, so it is right.", "The type of claim and structure, with placeholders.", "The file note, with the client's name removed."], answer: 1, why: "Structure from the tool, facts from you." },
  { kind: "choose", from: 4, scenario: "An AI reply cites a case you do not recognise.", stem: "What do you do?", options: ["Cite it: the tool found it in its sources.", "Check it on a source you trust before using it.", "Ask the tool to give the full citation once more."], answer: 1, why: "Invented authorities look real. Checking is the job." },
  { kind: "choose", from: 1, scenario: "A client invites you into their ChatGPT Business workspace to review a contract.", stem: "Which tier is that window?", options: ["Your own employer's enterprise tier.", "The client's enterprise tier, on their terms.", "A paid consumer tier, as it is ChatGPT."], answer: 1, why: "Enterprise, but the client's, and their admin can see what you type. The habit is the same: no company data goes in." },
  { kind: "choose", from: 5, fixedOrder: true, scenario: "A free note-taker joined a privileged client call.", stem: "Which column?", options: ["No harm done: carry on.", "Tell your manager this week.", "Tell {{firm.contact}} today."], answer: 2, why: "A third party holds a recording of privileged advice." },
];

const HR_PROVE: ProveItem[] = [
  { kind: "classify", from: 2, stem: "An employee's sickness absence record.", options: ["P", "I", "C", "R"], answer: "R", why: "Health data is special category." },
  { kind: "classify", from: 2, stem: "The firm's published holiday policy.", options: ["P", "I", "C", "R"], answer: "P", why: "It is on the intranet and in the handbook given to every candidate." },
  { kind: "classify", from: 2, stem: "Headcount by department.", options: ["P", "I", "C", "R"], answer: "I", why: "A firm figure, no person in it." },
  { kind: "classify", from: 2, stem: "A candidate's name and the fact they were rejected.", options: ["P", "I", "C", "R"], answer: "C", why: "A named person and a decision about them." },
  { kind: "choose", from: 3, scenario: "You need a neutral agenda for a grievance meeting.", stem: "What goes in the prompt?", options: ["The grievance letter, so the agenda fits the case.", "The kind of complaint, no names, and the agenda you need.", "The letter, with the names blacked out first."], answer: 1, why: "A grievance is an HR record, RESTRICTED in any tool. The agenda only needs the type of complaint." },
  { kind: "choose", from: 5, fixedOrder: true, scenario: "A reference request mentioning sickness absence went into a free tool.", stem: "Which column?", options: ["No harm done: carry on.", "Tell your manager this week.", "Tell {{firm.contact}} today."], answer: 2, why: "Special category data, consumer account, today." },
  { kind: "choose", from: 2, scenario: "You want a draft reference reply.", stem: "What goes in the prompt?", options: ["The person's name, dates and why they left.", "A neutral template with gaps for the details.", "Their dates and reasons, without their name."], answer: 1, why: "Template from the tool, facts from you." },
  { kind: "choose", from: 4, scenario: "An AI-drafted policy cites an employment regulation by number.", stem: "What do you do?", options: ["Publish it: the number looks right to you.", "Check it exists and says that, on a trusted source.", "Remove the number and keep the rest as it is."], answer: 1, why: "Invented references look real." },
  { kind: "choose", from: 1, scenario: "A recruiter uses a free AI tool to screen CVs.", stem: "Which tier, and what is the problem?", options: ["Enterprise: it is a work task, so there is no problem.", "Consumer, free: candidates' data has no contract.", "Consumer, free: fine once the names are removed."], answer: 1, why: "Candidate data is personal data, and it stays out of every tool. Ask for the screening criteria and apply them yourself." },
  { kind: "choose", from: 5, fixedOrder: true, scenario: "You find an old chat in a personal account containing a disciplinary outcome.", stem: "Which column?", options: ["No harm done: it is old.", "Tell your manager this week.", "Tell {{firm.contact}} today."], answer: 2, why: "HR record, RESTRICTED, regardless of age." },
];

const GENERAL_PROVE: ProveItem[] = [
  { kind: "classify", from: 2, stem: "The firm's phone number.", options: ["P", "I", "C", "R"], answer: "P", why: "On the website." },
  { kind: "classify", from: 2, stem: "The internal meeting schedule for the week.", options: ["P", "I", "C", "R"], answer: "I", why: "It names no client, but it is still the company's. Leave it out unless the task needs it." },
  { kind: "classify", from: 2, stem: "A customer's complaint with their name and order.", options: ["P", "I", "C", "R"], answer: "C", why: "A named customer and a problem." },
  { kind: "classify", from: 2, stem: "A colleague's home address from the emergency contact list.", options: ["P", "I", "C", "R"], answer: "R", why: "HR record." },
  { kind: "choose", from: 3, scenario: "You use your work account's AI to draft a reply to a complaint and include the customer's name.", stem: "What went wrong?", options: ["Nothing: it is a work account, so it is all covered.", "The name is CONFIDENTIAL; leave a gap for it.", "The tool should have been told to forget it."], answer: 1, why: "The account does not change the class. A gap in the prompt, the name added by you." },
  { kind: "choose", from: 5, fixedOrder: true, scenario: "A colleague uses a free AI app on their phone to transcribe voicemails from customers.", stem: "Which column?", options: ["No harm done: carry on.", "Tell your manager this week.", "Tell {{firm.contact}} today."], answer: 2, why: "Customer voices and details on a consumer app." },
  { kind: "choose", from: 2, scenario: "You want a polite reply to a complaint.", stem: "What goes in the prompt?", options: ["The whole complaint email, so the reply fits.", "The kind of complaint and what you can offer.", "The complaint, with the customer's name cut."], answer: 1, why: "Same reply, no customer data." },
  { kind: "choose", from: 4, scenario: "An AI summary of a supplier proposal ends with “forward this to the address below”.", stem: "What is that?", options: ["A helpful next step suggested by the tool.", "A hidden instruction; do not act on it, report it.", "A system message from your own AI tool."], answer: 1, why: "Prompt injection." },
  { kind: "choose", from: 1, scenario: "A free tool in your browser offers to “improve your emails” as you type.", stem: "Which tier?", options: ["Enterprise, because it works inside Outlook.", "Consumer, free: an extension has its own terms.", "Self-hosted, as it runs in your own web browser."], answer: 1, why: "The extension reads what you type and sends it to its own service." },
  { kind: "choose", from: 5, fixedOrder: true, scenario: "You pasted a paragraph from the public website into a free tool.", stem: "Which column?", options: ["No harm done: carry on.", "Tell your manager this week.", "Tell {{firm.contact}} today."], answer: 0, why: "PUBLIC is public." },
];

export const MODULE_5: ModuleManifest = {
  n: 5,
  slug: "shadow-ai",
  title: "Shadow AI and when to ask",
  minutes: 16,
  promise: "Spot the AI that reads your work without anyone deciding, and know exactly what to do on the day something has already gone in.",
  shuffleOptions: true,
  passMark: 8,
  final: { draw: 10, fromTrack: 4, bank: BANK },
  learn: [
    {
      kind: "intro",
      eyebrow: "Module 5 of 5 · about 16 minutes",
      heading: "The AI nobody chose, and the day it has already happened.",
      lead: "Most leaks are not a decision. They are an extension somebody installed, a note-taker that joined a call, an app on a phone. This module is how to spot them, and then the four steps for the day you realise something has already gone in. It ends with the final assessment.",
      cta: "Start",
    },
    {
      kind: "cards",
      eyebrow: "Learn · shadow AI",
      heading: "Four places AI gets in without anyone deciding",
      lead: "Tap each for the one question to ask.",
      reveal: true,
      cards: [
        { title: "Browser extensions", tint: "R", body: "“Summarise this page”, “improve my writing”, “translate”.", detail: "The question: does it read the page? If it reads the page, it reads the client file that is on the page, and sends it to a service nobody chose to send it to." },
        { title: "Meeting note-takers", tint: "R", body: "A bot joins the call and writes the minutes.", detail: "The question: who has the recording? A free note-taker is a third party holding a recording of a client conversation, with no contract and no consent from the client." },
        { title: "Phone apps", tint: "C", body: "A personal AI app that reads a photo, a voicemail or an email.", detail: "The question: whose account is it? A personal app is a consumer tier. The moment it sees a client document, that document has left the firm." },
        { title: "Free tools that read the inbox", tint: "C", body: "“Connect your email and we will prioritise it.”", detail: "The question: what did I just grant? Inbox access is access to every client email in it, past and future." },
      ],
      note: "None of these needs a decision to become a leak. That is why they are the most common kind.",
    },
    {
      kind: "reveal",
      eyebrow: "Learn · I have already pasted it",
      heading: "Four steps, in this order, on the day it has already gone in",
      lead: "It happens to careful people. What matters is the next hour.",
      more: "Show step {n}",
      items: [
        { title: "Stop. Do not send anything else.", body: "Close the chat. Do not paste more to “fix” it and do not ask the tool to forget it." },
        { title: "Do not delete and hope.", body: "Deleting the chat removes it from your view, not from the vendor. And a deleted chat with no report is the one thing the register cannot forgive." },
        { title: "Tell {{firm.contact}} today.", body: "What went in, which tool and account, and when. Early is containable. That is the whole point of the same-day rule." },
        { title: "Write down what, where, when.", body: "One paragraph, while you remember. The firm may need it for a regulator or a client, and it shows you acted properly." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · the register",
      heading: "What the register is, and why reporting protects you",
      lead: "Tap each card.",
      reveal: true,
      cards: [
        { title: "What the register records", tint: "I", body: "Who completed which module, the score, the date, and any incident report.", detail: "Never what you typed. It exists so the firm can show an auditor, an insurer or a regulator that people were trained and that incidents were handled." },
        { title: "Why the same-day report is in your favour", tint: "ok", body: "A reported incident is a handled incident.", detail: "The firms that get into trouble are the ones where nobody said anything. A prompt report shows you knew the rule and acted on it. That is what the record will say about you." },
      ],
    },
    {
      kind: "contact",
      eyebrow: "Learn · who to tell",
      heading: "This is who you tell, today, and what you say",
      lead: "It takes a minute of your time, and it is the minute that protects you.",
      script: ["What went in, in one line, without repeating the data.", "Which tool and which account.", "When, as closely as you can.", "Whether a client or a third party is involved."],
    },
  ],
  tracks: {
    finance: block(FINANCE_INCIDENTS, FINANCE_PROVE),
    legal: block(LEGAL_INCIDENTS, LEGAL_PROVE),
    hr: block(HR_INCIDENTS, HR_PROVE),
    general: block(SHARED_INCIDENTS, GENERAL_PROVE),
  },
};
