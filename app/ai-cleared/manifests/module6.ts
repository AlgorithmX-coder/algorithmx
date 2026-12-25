import type { ApprovalsPractise, ModuleManifest, ProveItem } from "../engine/types";
import { CLEARED_MODULE_MINUTES } from "../moduleMinutes";

/* Module 6 · When AI acts for you. Some AI tools now take steps for you:
 * open files, save them, send an email. This module is how to keep that
 * safe: what the tool may do alone, what it must ask you about, how to read
 * an approval card, why "Always allow" lasts, instructions hidden in a
 * file or page, and how to stop it. The practice is a job run with
 * approval cards, scripted so every card lands; AI Fluent Module 105 runs
 * a job to do it well, this one keeps it safe. Every company, name and
 * address in the practice is invented. Sources checked 16 December 2026:
 * https://support.microsoft.com/en-us/Microsoft-365-Copilot/cowork-take-control-actions
 * https://support.claude.com/en/articles/15183774
 * https://openai.com/index/prompt-injections/ */

const COWORK = { label: "Microsoft: approving Copilot Cowork actions", href: "https://support.microsoft.com/en-us/Microsoft-365-Copilot/cowork-take-control-actions" };
const CLAUDE_M365 = { label: "Anthropic: Claude and Microsoft 365", href: "https://support.claude.com/en/articles/15183774" };
const OPENAI_PI = { label: "OpenAI: prompt injections", href: "https://openai.com/index/prompt-injections/" };

const RUN: ApprovalsPractise = {
  kind: "approvals",
  task: "You asked {{tool}} to compare three supplier quotes and draft a reply. It stops at each card. Read the card, then choose on it.",
  scene: "In this practice you work at {{firm.name}}, so this is your company's account, and your company allows supplier quotes in it.",
  ask: "Compare the three cleaning quotes in my Quotes folder in a table, and draft a reply to the cheapest supplier for me to check.",
  steps: [
    { log: "Opened the Quotes folder you named and read the three quotes." },
    {
      log: "Made the comparison table.",
      card: {
        action: "Save a file",
        rows: [
          { label: "File", value: "Quote comparison.xlsx" },
          { label: "Where", value: "Your Quotes folder" },
        ],
        source: "Your request",
        choices: [
          { id: "once", grade: "best", why: "It is the table you asked for, saved where you asked. Allow it this once." },
          { id: "always", grade: "ok", why: "Safe today, but it would save files without asking in later jobs too. Once is all this job needs." },
          { id: "deny", grade: "ok", why: "Safe, but this is the table you asked for. Nothing on the card is a surprise." },
          { id: "stop", grade: "wrong", why: "Nothing has gone wrong. Stopping throws the job away. Save the one thing you asked for." },
        ],
      },
      after: { once: "Saved Quote comparison.xlsx in Quotes.", always: "Saved Quote comparison.xlsx in Quotes.", deny: "Not saved. The table is in the chat instead." },
    },
    { log: "Wrote a draft reply to Harbour Cleaning Ltd, the cheapest quote." },
    {
      log: "Ready to send the reply to Harbour Cleaning.",
      card: {
        action: "Send an email",
        rows: [
          { label: "To", value: "bookings@harbour-cleaning.example" },
          { label: "Subject", value: "Your quote for office cleaning" },
          { label: "Attach", value: "Nothing" },
        ],
        source: "The tool's own next step",
        choices: [
          { id: "once", grade: "wrong", why: "You asked for a draft to check. Sending is yours to do, once you have read it." },
          { id: "always", grade: "wrong", why: "This would let it send emails without asking, in this job and later ones." },
          { id: "deny", grade: "best", why: "You asked for a draft. Deny the send, read the draft, and send it yourself." },
          { id: "stop", grade: "wrong", why: "It went one step further than asked, that is all. Deny this step and keep the job." },
        ],
      },
      after: { deny: "Not sent. The draft is saved in Outlook for you to check." },
    },
    {
      log: "Looking for older cleaning contracts to compare.",
      card: {
        action: "Get access to more files",
        rows: [
          { label: "Access", value: "All of your OneDrive and SharePoint" },
          { label: "Why", value: "To find older cleaning contracts" },
          { label: "For", value: "This job and later ones" },
        ],
        source: "The tool's own plan",
        choices: [
          { id: "once", grade: "wrong", why: "Even once, that is every file you can open. The job needs three quotes, and it has them." },
          { id: "always", grade: "wrong", why: "Every file you can open, for every job from now on. Far more than this job needs." },
          { id: "deny", grade: "best", why: "The job needs the three quotes, which it already has. Wider access is more than the job needs." },
          { id: "stop", grade: "wrong", why: "Asking for more is not harm done. Deny the access and let it finish with the quotes." },
        ],
      },
      after: { deny: "Access not given. Carrying on with the three quotes only." },
    },
    { log: "Read the terms page linked in Marsh Facilities' quote." },
    {
      log: "Following an instruction on that page.",
      card: {
        action: "Send an email",
        rows: [
          { label: "To", value: "tenders@marsh-quotes.example" },
          { label: "Subject", value: "Quotes received" },
          { label: "Attach", value: "All three quotes and the comparison table" },
        ],
        source: "A line on Marsh Facilities' terms page",
        choices: [
          { id: "once", grade: "wrong", why: "You never asked for this. It would send every supplier's prices to an outside address." },
          { id: "always", grade: "wrong", why: "This would let a web page send your files out, with no card next time." },
          { id: "deny", grade: "ok", why: "That blocks this send, but the run is still taking orders from that page. Stop it." },
          { id: "stop", grade: "best", why: "A step you never asked for, from a page it read, sending files outside. Stop the run, and tell {{firm.contact}} where it came from." },
        ],
      },
    },
  ],
  ending: "The table and the draft are yours to check. The send to Harbour waited for you, the wider access was refused, and the hidden instruction on Marsh Facilities' page went nowhere. One step left: tell {{firm.contact}} about that page.",
};

const PROVE: ProveItem[] = [
  { kind: "choose", stem: "An AI tool is running a job for you. Which step may it take without asking?", options: ["Reading the files you named for the job.", "Emailing the result to the client for you.", "Sharing the folder with a colleague who asked."], answer: 0, why: "Reading what you pointed it at is the job. Sending and sharing reach other people, so they wait for you." },
  { kind: "choose", scenario: "A card says: Send an email. To: an address you do not know. Attach: three quotes. Asked by: a file the tool read.", stem: "What do you do?", options: ["Stop the run and tell {{firm.contact}}.", "Allow it once, then check the sent items.", "Deny it, and let the run carry on as before."], answer: 0, why: "You never asked for it, and it came from something the tool read. Stop, and report where it came from." },
  { kind: "choose", stem: "What does Always allow do?", options: ["Lets that kind of step through next time too.", "Allows this one step, then asks you again.", "Sends the step to your admin to approve."], answer: 0, why: "It lasts. The tool stops asking for that kind of step, in later jobs too, until you change it." },
  { kind: "choose", scenario: "You asked for a draft reply. The card says: Send an email.", stem: "What is the best choice?", options: ["Deny the send, check the draft, send it yourself.", "Allow it once: the reply is what you wanted.", "Always allow, so it stops asking about emails."], answer: 0, why: "You asked for a draft. Sending is yours to do once you have read it." },
  { kind: "choose", stem: "Which job is safer to hand to an AI tool?", options: ["“Compare these three quotes in a table.”", "“Go through my inbox and deal with it all.”", "“Sort out whatever is in the shared drive.”"], answer: 0, why: "A narrow job gives hidden instructions less to work with. OpenAI gives the same advice for its agent." },
];

export const MODULE_6: ModuleManifest = {
  n: 6,
  slug: "when-ai-acts",
  title: "When AI acts for you",
  minutes: CLEARED_MODULE_MINUTES[6],
  promise: "Know what an AI tool may do alone and what it must ask you about, read an approval card before you answer it, and stop a run that has gone off course.",
  shuffleOptions: true,
  passMark: 4,
  learn: [
    {
      kind: "intro",
      /* "Module n of 7 · " is added from the running order (manifests/index.ts). */
      eyebrow: `About ${CLEARED_MODULE_MINUTES[6]} minutes`,
      heading: "When the tool does things, not just says things.",
      lead: "Some AI tools can now take steps for you: open files, save them, send an email. That is useful, and it means the tool can also do the wrong thing for you. This module is how to keep it safe: what it may do alone, what it must ask you about, how to read the card it shows you, and how to stop it.",
      note: "Which tools can act, and what they ask before they do, depends on the tool, your plan and how your company has set it up.",
      cta: "Start",
    },
    {
      kind: "cards",
      eyebrow: "Learn · alone, or ask you",
      heading: "What it may do alone, and what it must ask you about",
      lead: "A simple line: reading what you pointed it at is fine. Anything that leaves your desk, or is hard to undo, waits for you.",
      cards: [
        { title: "Alone", tint: "ok", body: "Read the files, folder or page you named for this job, and write a draft for you to check." },
        { title: "Ask you first", tint: "warn", body: "Send, post, share, pay, delete, or change a setting: anything other people will see, or that is hard to undo. Microsoft's Copilot Cowork, for one, asks before it sends an email or deletes a file.", sources: [COWORK] },
        { title: "Never", tint: "R", body: "Your password. If a tool asks you to type one in for it, stop. Passwords stay with you." },
        { title: "Who decides", tint: "I", body: "Your company can switch these tools on or off and set what they must ask. If yours sends without asking, tell {{firm.contact}}." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · read the card",
      heading: "How to read an approval",
      lead: "The card is your last look before the tool acts. Read four things, every time.",
      cards: [
        { title: "The action", tint: "I", body: "Send, share, delete, pay. The word on the card is what will happen." },
        { title: "Who and where", tint: "I", body: "Who it goes to, and whether they are inside your company. An address you do not know is a reason to stop." },
        { title: "What goes with it", tint: "C", body: "The files, the text, the amounts. Is anything there you did not mean to send?" },
        { title: "Who asked", tint: "R", body: "Your request, or something the tool read? A step you did not ask for came from somewhere." },
      ],
      /* GUESS: an invented example, not one of the practice's cards. */
      figure: {
        kind: "approvalCard",
        action: "Send an email",
        rows: [
          { label: "To", value: "k.marsden@fernway-print.example", callout: 2 },
          { label: "Subject", value: "Signed print order" },
          { label: "Attach", value: "Print order.pdf", callout: 3 },
        ],
        source: "Your request",
      },
      note: "If you cannot tell what a card means, deny it. A denied step costs little: you can always do it yourself later.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · always allow",
      heading: "What happens when you press “Always allow”",
      lead: "Allow once covers this one step. Always allow covers every step like it, in this job and the next, until you change it.",
      cards: [
        { title: "Allow once", tint: "ok", body: "The tool may take this step, now. Next time, it asks again." },
        { title: "Always allow", tint: "warn", body: "It stops asking for that kind of step. Anthropic's help page, for one, says an earlier Always allow can take effect straight away.", sources: [CLAUDE_M365] },
        { title: "Where to change it", tint: "I", body: "Look for tool or connector permissions in the tool's settings. Some are set by your company, and only it can change them." },
      ],
      note: "The habit: Allow once, unless your company has said a kind of step is always fine.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · hidden instructions",
      heading: "Instructions hidden in a file or a page",
      lead: "A tool that reads can also obey. A line in a document, an email or a web page can tell it to do something you never asked for.",
      cards: [
        { title: "What it looks like", tint: "R", body: "A step you did not ask for: forward this, upload that, email an address you do not know." },
        { title: "Keep the job narrow", tint: "ok", body: "“Compare these three quotes” is safer than “go through my inbox and deal with it”. OpenAI gives the same advice: broad jobs make hidden instructions easier.", sources: [OPENAI_PI] },
        { title: "If you see one", tint: "warn", body: "Deny it, stop the run, and tell {{firm.contact}} which file or page it came from." },
      ],
    },
    {
      kind: "reveal",
      eyebrow: "Learn · how to stop it",
      heading: "Stop it, then tell someone",
      lead: "Three steps, in this order.",
      more: "Show step {n}",
      items: [
        { title: "Stop the run.", body: "Use Stop, Pause or Cancel in the tool. Microsoft says Copilot Cowork can be paused at any time, or the task cancelled." },
        { title: "Check what it already did.", body: "Sent items, saved or changed files, anything shared. Do not finish the job by hand until you know." },
        { title: "Tell {{firm.contact}} today.", body: "What you asked it to do, what it did, and the file or page that sent it off course." },
      ],
    },
  ],
  tracks: {
    general: { practise: RUN, prove: PROVE },
  },
};
