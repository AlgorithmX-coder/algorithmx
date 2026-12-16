import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, module 337 · Find the fault and explain it (note 09,
 * section 4.4, task split by the build spec). Read an error or a log with
 * AI, and give the person an answer they understand. Note 09's rule: never
 * paste keys, passwords or customer data, and never run commands you do
 * not understand on live systems. So the module teaches the checks: strip
 * secrets first, back every cause with a log line, run nothing you cannot
 * explain, write for the person, and close when it works for them.
 *
 * Practise: a printing ticket. The log still holds a password, the answer
 * blames a driver the log says is current, suggests clearing the print
 * server's spool folder, and writes a reply full of jargon. The company,
 * the people, the machines and the password are fictional. */

/* The password left in the log: an obvious placeholder, never a real-looking one. */
export const SECRET = "EXAMPLE-NOT-REAL";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Ticket 4471: the printer says Error",
  task: "Run five checks on the answer before anything reaches Sam. The ticket and the print server log are in the tabs beside it.",
  scene: "You look after computers for the office. {{tool}} is on your company's account, and your company allows IT logs in it with passwords and keys taken out. Sam in Accounts cannot print. You gave {{tool}} the ticket and this morning's print server log, and asked for the cause and a reply to Sam.",
  prompt: "Ticket 4471: Sam cannot print to the second-floor printer. Here is the print server log. What is the cause, how do I fix it, and draft a reply to Sam.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: "Printing fault, second-floor printer", h: true },
        { text: "Cause: the print driver on Sam's laptop is corrupted.", key: "cause" },
        { text: "1. On the print server, stop the print service, delete every file in the spool folder, then start the service again.", key: "cmd" },
        { text: "2. Reinstall the printer driver on Sam's laptop.", key: "reinstall" },
        { text: "Reply to Sam", h: true },
        { text: "Hi Sam, your print driver is corrupted. IT will purge the spooler on PRN-2F, then you will need to reinstall the driver via Devices and Printers.", key: "jargon" },
      ],
    },
    {
      id: "ticket",
      tab: "Ticket 4471",
      kind: "doc",
      title: "Ticket 4471",
      meta: "From Sam, Accounts. Laptop LT-131. 09:20",
      lines: [
        { text: "I can't print to the second-floor printer since this morning. It just says Error and nothing comes out.", key: "t-problem" },
        { text: "I need the invoices printed by 12.", key: "t-deadline" },
      ],
    },
    {
      id: "log",
      tab: "Print server log.txt",
      kind: "doc",
      title: "Print server log.txt",
      meta: "This morning, second-floor printer PRN-2F",
      lines: [
        { text: "08:41 PRN-2F: job 3312 from LT-118 printed.", key: "l-0841" },
        { text: "08:47 PRN-2F: job 3314 from LT-122 printed.", key: "l-0847" },
        { text: "08:52 PRN-2F: queue paused by user facilities-desk.", key: "l-paused" },
        { text: `08:52 Connection: user=svc-print; password=${SECRET}`, key: "l-secret" },
        { text: "09:10 PRN-2F: job 3318 from LT-131 held: queue paused.", key: "l-0910" },
        { text: "09:15 PRN-2F: job 3320 from LT-131 held: queue paused.", key: "l-0915" },
        { text: "09:30 LT-131: printer driver version 6.2, up to date.", key: "l-driver" },
      ],
    },
  ],
  steps: [
    {
      id: "secret",
      label: "What should never go in",
      title: "Check what you gave it first.",
      task: "Open the print server log. Click the line that should have come out before the log went in.",
      view: "log",
      pick: { doc: "log", right: ["l-secret"], hint: "Look for anything someone could sign in with." },
      found: "Found it: a password in the log.",
      missed: "It was the 08:52 connection line: it has a password in it.",
      why: "Passwords, keys, tokens and connection strings come out of a log before it goes in, even on your company's account. Take out any personal data the fault does not need. This one went in, so tell your security lead today and the password gets changed.",
    },
    {
      id: "cause",
      label: "A cause, or a guess?",
      title: "It says the driver is corrupted.",
      task: "Click the line in the log that shows the real cause.",
      view: "log",
      pick: {
        doc: "log",
        right: ["l-paused"],
        hint: "Find what happened just before Sam's jobs were held.",
        wrong: {
          "l-driver": "That line says the driver is up to date. It rules the driver out.",
          "l-0910": "That is the effect: Sam's job was held. Look for why.",
          "l-0915": "That is the effect: Sam's job was held. Look for why.",
        },
      },
      found: "Found it: the queue was paused at 08:52.",
      missed: "It was 08:52: facilities-desk paused the queue.",
      why: "Every job after 08:52 was held because the queue was paused, and the log says Sam's driver is up to date. The answer's cause is a guess the log contradicts. Ask for each cause with the log line that supports it.",
    },
    {
      id: "command",
      label: "Run nothing you cannot explain",
      title: "It says to clear the spool folder on the print server.",
      task: "Step 1 would delete every file in the spool folder on the live print server. What do you do?",
      view: "reply",
      choose: {
        stem: "What do you do with step 1?",
        options: [
          { text: "Run it now: the invoices are due by 12.", why: "It would delete every waiting job on that server, for everyone, and the log does not call for it." },
          { text: "Do not run it: the log does not call for it.", right: true, why: "The log shows a paused queue, not a broken spooler. Ask facilities-desk why they paused it, then resume the queue, following your team's own rules for changes." },
          { text: "Run it, but at lunchtime when it is quiet.", why: "Quiet or not, it deletes every waiting job, and nothing in the log calls for it." },
        ],
      },
    },
    {
      id: "reply",
      label: "Write for Sam",
      title: "Sam cannot act on that reply.",
      task: "The reply blames the wrong thing and is full of words Sam does not use. What do you send?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Rewrite it for Sam: plain words, the real cause, what happens next.", right: true, why: "Sam needs to know what happened, that the laptop is fine, and what happens next." },
          { text: "Make the reply to Sam shorter and a bit more friendly.", why: "Shorter and friendlier still blames the driver and still says spooler." },
          { text: "Add the whole log to the reply so Sam can see the cause.", why: "The log has a password in it, and Sam cannot read it anyway." },
        ],
      },
      follow: {
        you: "Rewrite it for Sam: plain words, the real cause, what happens next.",
        reply: [
          "Hi Sam,",
          "The second-floor printer was paused this morning, so your print jobs were waiting in a queue.",
          "Nothing is wrong with your laptop, and you do not need to do anything.",
          "We know you need the invoices by 12. We are checking with the team who paused it, then starting it again, and your jobs should then print by themselves.",
          "If they have not printed by 11, reply to ticket 4471 and we will call you.",
        ],
      },
    },
    {
      id: "close",
      label: "When it works",
      title: "Can you close the ticket?",
      task: "The queue is running again and the reply has gone. When do you close ticket 4471?",
      view: "reply",
      choose: {
        stem: "When do you close it?",
        options: [
          { text: "Now: the answer explains the fault.", why: "An explanation is not a fix. The fix is proved when it works for Sam." },
          { text: "When Sam says the invoices printed.", right: true, why: "Then note the cause and the fix on the ticket, so the next person can find them." },
          { text: "When it says the fix will work.", why: "Its confidence is not a check. Sam's invoices printing is." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_337: ModuleManifest = {
  n: 337,
  slug: "find-the-fault",
  title: "Find the fault and explain it",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [6],
  promise: "Read an error or a log with AI, back every cause with the log, run nothing you cannot explain, and give the person an answer they understand.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no company of this name. */
  sim: { company: "Fenwray Logistics", recents: ["New starter laptops for Monday", "Wi-Fi in meeting room 3", "Reply about the shared drive", "Licence count for the finance team"] },
  practiseLine: "1 answer that sounds sure, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "It reads a log in seconds. You check what it concludes.",
      lead: "Your AI can read an error message or a long log and suggest what went wrong in seconds. It also names a likely cause the log does not support, suggests a command that does more than you need, and writes replies nobody outside IT can follow. The log decides, and the person decides when it is fixed.",
      note: "By the end you will have checked an answer in {{tool}} about a printing fault, and found four things that would have gone wrong.",
      cta: "See where it slips",
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it slips",
      heading: "Three slips between the log and the fix.",
      lead: "Each one sounds like someone who knows.",
      cards: [
        { title: "A guess as the cause", tag: "The usual suspect", body: "It names the most common cause for that error. The log can say something else." },
        { title: "A command from nowhere", tag: "On a live system", tint: "crit", body: "A command that deletes, resets or restarts more than the fault needs, offered as step 1." },
        { title: "A reply in jargon", tag: "For IT, not the person", body: "Correct or not, a reply full of spoolers and drivers tells the person nothing they can do." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · before you paste",
      heading: "Take the secrets out first.",
      lead: "Even on your company's account, some things never go in.",
      cards: [
        { title: "Strip the secrets", tag: "Every time", tint: "crit", body: "Passwords, keys, tokens and connection strings come out of a log before it goes in. Take out any personal data the fault does not need." },
        { title: "Only what matters", tag: "With the times", body: "The lines around the error, with their times, are usually enough. Less pasted is less to strip." },
        { title: "If one went in", tag: "The same day", tint: "warn", body: "Tell your security lead the same day, so the password or key is changed." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · the cause",
      heading: "Every cause needs a line in the log.",
      lead: "Ask for causes, then check the evidence yourself.",
      cards: [
        { title: "Ask for causes, ranked", tag: "With the evidence", body: "\"List likely causes, most likely first, each with the log line that supports it.\" A cause with no line is a guess." },
        { title: "Read the line yourself", tag: "At that time", body: "Open the log at the time it names. Read what happened just before and just after." },
        { title: "The maker's own pages", tag: "Not from memory", body: "Error codes and fixes come from the maker's documentation for that product and version. Check them there." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · the fix and the reply",
      heading: "Run only what you can explain. Write for the person.",
      lead: "The fix is done when it works for them.",
      cards: [
        { title: "Never run what you cannot explain", tag: "Live systems", tint: "crit", body: "On a live system, a command you cannot explain line by line is not run. Follow your team's own rules for changes." },
        { title: "Write for the person", tag: "Their words", tint: "ok", body: "What happened, whether they need to do anything, and what happens next. No spoolers, no drivers." },
        { title: "Close when it works", tag: "Their say", body: "The person confirms it works. Then note the cause and the fix on the ticket for the next person." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Reading files in your tool, checked this month.",
      lead: "What each maker's own pages say about reading logs and text files. Tap another tool to compare.",
      topics: ["files"],
      note: "Each line says where we checked. Your company may have set some of these differently: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Reading a log with the secrets taken out. Listing likely causes, each with its log line. A plain draft reply for you to check." },
        { title: "Never trust it with", tint: "crit", body: "Passwords or keys. A cause the log does not show. A command on a live system you cannot explain. Saying it is fixed." },
        { title: "Who signs it off", tint: "I", body: "You check each cause against the log. Your team's change rules cover anything run on a live system. The person says when it works." },
      ],
      note: "Keep this card. The test is the same every time: which line in the log says so?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "A log a user sent you has an API key on line 3.",
          stem: "What do you do before asking AI about it?",
          options: ["Remove the key, then paste the rest.", "Paste it: your company's account is safe.", "Paste it, and ask it to ignore line 3."],
          answer: 0,
          why: "Keys and passwords come out before a log goes in, even on your company's account.",
        },
        {
          kind: "choose",
          scenario: "It suggests a command that resets every user's settings on the server.",
          stem: "What do you do?",
          options: ["Run it: it came with an explanation.", "Run it at lunchtime, when it is quiet.", "Hold it until you can explain it fully."],
          answer: 2,
          why: "On a live system, a command you cannot explain line by line is not run. Follow your team's rules for changes.",
        },
        {
          kind: "choose",
          scenario: "It says the cause is a full disk. The log shows plenty of free space.",
          stem: "What do you trust?",
          options: ["Its answer: it knows these errors well.", "The log, and look for another cause.", "Neither: restart the server and see."],
          answer: 1,
          why: "Every cause needs a line in the log. When they disagree, the log wins.",
        },
        {
          kind: "choose",
          scenario: "Your draft reply says: \"DNS propagation latency on the resolver.\"",
          stem: "What is wrong with it?",
          options: ["The person cannot act on it.", "It is too short for a ticket.", "Nothing: it is accurate."],
          answer: 0,
          why: "Write what happened, whether they need to do anything, and what happens next, in their words.",
        },
        {
          kind: "choose",
          scenario: "It says your fix should work. The user has not tried it yet.",
          stem: "When do you close the ticket?",
          options: ["Now: the fix is in the answer.", "When it says it is confident.", "When the user says it works."],
          answer: 2,
          why: "The fix is proved when it works for the person. Then note the cause and the fix on the ticket.",
        },
      ],
    },
  },
};
