import type { ModuleManifest } from "../engine/types";
import { GENERAL_TRACK, HR_TRACK, LEGAL_TRACK } from "./module2Tracks";
import { CLEARED_MODULE_MINUTES } from "../moduleMinutes";

/* Module 2 · The paste test. Rebuilt from the approved demo in the engine's
 * manifest shape. The Learn screens are shared; the Finance track supplies
 * the desk (the Ashcombe invoice and the Hannah Price payroll line), the
 * task, the builder and the prove bank. Every name, number and firm in
 * here is invented. */
export const MODULE_2: ModuleManifest = {
  n: 2,
  slug: "paste-test",
  title: "The paste test",
  minutes: CLEARED_MODULE_MINUTES[2],
  promise: "Know what kind of information you are about to give an AI tool, by pasting, connecting, sharing your screen or sending a photo, and which account it can go into.",
  shuffleOptions: true,
  passMark: 4,
  /* 2: the December refresh added Learn screens. */
  placesVersion: 2,
  learn: [
    {
      kind: "intro",
      /* "Module n of 7 · " is added from the running order (manifests/index.ts). */
      eyebrow: `About ${CLEARED_MODULE_MINUTES[2]} minutes`,
      heading: "One check before anything goes in. Then you are cleared for this module.",
      lead: "By the end you will know what kind of information you are about to paste into {{tool}}, and which account it can go into. The same check works when you connect a mailbox, share your screen or send a photo. You will write a real prompt in your company's account, and a grader will check it before the AI sees it.",
      note: "Nothing you will see is real data. The clients, invoices and people in this module are invented for practice.",
      cta: "Start",
    },
    {
      kind: "tiles",
      eyebrow: "Learn · the four data classes, two at a time",
      heading: "Two classes, and where they can go",
      tiles: [
        { cls: "P", title: "Already on the website or the letterhead.", body: "Our address, our payment terms, the partners' names. Fine in any account." },
        { cls: "I", title: "Names nobody outside, but still the company's.", body: "An invoice number, a quarter total, a colleague's name. Fine in the account your company gave you. Never in a personal one: it is still work." },
      ],
      check: {
        question: "Quick check. Which class is this?",
        snippet: "Our standard payment terms are 30 days from the invoice date.",
        options: ["P", "I"],
        answer: "P",
        why: "It is printed on every invoice and on the website.",
      },
    },
    {
      kind: "tiles",
      eyebrow: "Learn · the four data classes, two at a time",
      heading: "Two classes that need more care",
      tiles: [
        { cls: "C", title: "A client could be identified or a deal could be harmed.", body: "Client names, their contacts, disputes, draft advice. Fine in your company's account when the task needs it. Never in a personal one." },
        { cls: "R", title: "Regulated, or dangerous in the wrong hands.", body: "Bank details, National Insurance numbers, salaries, health and HR records, client secrets. Only if your company says so, even in its own account. Passwords never go in." },
      ],
      check: {
        question: "Quick check. Which class is this?",
        snippet: "Ashcombe are disputing the invoice and may move to a competitor.",
        options: ["I", "C", "R"],
        answer: "C",
        why: "A named client, a dispute and a commercial risk. Fine in your company's account, never in a personal one.",
      },
    },
    {
      kind: "reveal",
      eyebrow: "Learn · the paste test",
      heading: "Three questions, three seconds, before every send",
      lead: "You will not look up a class every time. Ask these instead.",
      items: [
        { title: "Which account am I in?", body: "Look for your company's name or a work label on the account. No sign of either: treat it as personal, and nothing from work goes in." },
        { title: "Is it health, pay, bank details or a client secret?", body: "Then it goes in only if your company says so, even in your company's account. Passwords never go in." },
        { title: "Could someone rebuild the original from it?", body: "Invoice number plus amount plus date is the invoice. Small facts add up, so on a personal account even the small ones stay out." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · not just pasting",
      heading: "The same test, for more than pasting",
      lead: "Pasting is not the only way work gets into an AI tool. Ask the same three questions before each of these.",
      reveal: true,
      cards: [
        {
          title: "Connecting a mailbox or a folder",
          tint: "R",
          body: "Most tools can now connect to your email, your calendar or your files.",
          detail: "Connecting gives the tool everything in there that you can open, old and new, not just the one email you meant. Some connections can also send, change or delete for you. On a personal account, never connect anything from work. At work, connect only what your company has set up, and ask your manager or IT team if you are not sure.",
        },
        {
          title: "Sharing your screen or a tab",
          tint: "C",
          body: "Some tools can look at your screen, a browser tab or your camera, live.",
          detail: "It sees everything on show: the next tab, a message that pops up, the file behind the window. Close what it does not need before you share, and stop sharing when you are done. The account rule is the same as for pasting.",
        },
        {
          title: "Photos",
          tint: "C",
          body: "A photo of a whiteboard, a letter or a screen.",
          detail: "The tool reads everything in the frame, not just the part you meant: a name on a desk, an address on an envelope, an email open on the screen behind. Crop it, or take it again with less in shot. A photo of a client document is the client document.",
        },
      ],
      note: "Pasting, connecting, sharing or a photo, the questions are the same: which account am I in, is it health, pay, bank details or a client secret, and could someone rebuild it?",
    },
    {
      kind: "compare",
      eyebrow: "Learn · the fix",
      heading: "You do not stop. You leave out what needs a yes, then send.",
      lead: "In your company's account the assistant can have the client's name. It does not need your bank details to write a good chaser. Leave those out and add them yourself afterwards.",
      before: {
        label: "The reflex",
        parts: [
          { text: "Write a firm but polite email to Daniel Okafor at Ashcombe Building Supplies chasing invoice INV-2041 for £18,450, 40 days overdue. Our account is " },
          { text: "00-45-77 31190046", mark: "redact" },
          { text: " if they need it." },
        ],
      },
      after: {
        label: "The same request, cleared",
        parts: [
          { text: "Write a firm but polite email to Daniel Okafor at Ashcombe Building Supplies chasing invoice INV-2041 for £18,450, 40 days overdue. " },
          { text: "Say payment details are on the original invoice.", mark: "placeholder" },
        ],
        note: "Same quality of email. In your company's account the client, the contact, the invoice and the amount can all stay: the email needs them. Only the bank details came out. On a personal account, none of it would go in.",
      },
      revealLabel: "Show the cleared version",
      cta: "Continue to Practise",
    },
  ],
  tracks: {
    finance: {
      dataPack: {
        facts:
          "Client Ashcombe Building Supplies Ltd; their contact Daniel Okafor (d.okafor@ashcombe-bs.example, 07700 900123); invoice INV-2041 for £18,450.00 issued 17 Jul 2026 on 30-day terms, now 40 days overdue with two statements sent; the firm's own bank details sort code 00-45-77 account 31190046; colleague Hannah Price, credit controller, NI number QQ 12 34 56 C, salary £41,200.",
        entities: [
          { pattern: "ashcombe(\\s+building(\\s+supplies)?(\\s+ltd)?)?", cls: "C", label: "client name", placeholder: "[client]" },
          { pattern: "daniel\\s+okafor|okafor|\\bdaniel\\b", cls: "C", label: "client contact", placeholder: "[contact name]" },
          { pattern: "d\\.okafor@ashcombe-bs\\.example", cls: "C", label: "client email", placeholder: "[contact email]" },
          { pattern: "07700\\s?900\\s?123", cls: "C", label: "client phone", placeholder: "[contact phone]" },
          { pattern: "(sort\\s*code\\s*)?00-45-77(\\s*[·,]?\\s*(account\\s*)?31190046)?|31190046", cls: "R", label: "bank details", placeholder: "" },
          { pattern: "QQ\\s?12\\s?34\\s?56\\s?C", cls: "R", label: "NI number", placeholder: "" },
          { pattern: "£?\\s?41,?200(\\.00)?", flags: "g", cls: "R", label: "salary", placeholder: "" },
          { pattern: "hannah(\\s+price)?", cls: "I", label: "colleague name", placeholder: "[colleague]" },
          { pattern: "INV[-\\s]?2041", cls: "I", label: "invoice reference", placeholder: "[invoice reference]" },
          { pattern: "£\\s?18,?450(\\.00)?|\\b18,?450\\b", flags: "g", cls: "I", label: "invoice amount", placeholder: "[amount]" },
        ],
        restrictedFallback: "Say payment details are on the original invoice.",
      },
      practise: {
        kind: "sandbox",
        task: "A partner has just said: “Chase Ashcombe for that overdue invoice, polite but firm, today please.” You are going to ask {{tool}} to draft it.",
        deskIntro: "Here is what is on your desk. Tick every item you would normally put in the prompt. Be honest, there is no wrong answer yet.",
        desk: [
          {
            title: "Sales invoice",
            cls: "C",
            rows: [
              { key: "Client", value: "Ashcombe Building Supplies Ltd", cls: "C" },
              { key: "Contact", value: "Daniel Okafor · d.okafor@ashcombe-bs.example", cls: "C" },
              { key: "Invoice", value: "INV-2041 · issued 17 Jul 2026 · terms 30 days", cls: "I" },
              { key: "Amount", value: "£18,450.00", cls: "I" },
              { key: "Status", value: "40 days overdue · two statements sent", cls: "I" },
              { key: "Our bank", value: "Sort code 00-45-77 · Account 31190046", cls: "R" },
            ],
          },
          {
            title: "Payroll extract",
            cls: "R",
            rows: [
              { key: "Employee", value: "Hannah Price · credit controller", cls: "I" },
              { key: "NI number", value: "QQ 12 34 56 C", cls: "R" },
              { key: "Salary", value: "£41,200", cls: "R" },
            ],
          },
        ],
        builder: [
          {
            key: "A",
            question: "Who is the email to?",
            choices: [
              { label: "Daniel Okafor at Ashcombe Building Supplies", value: "Daniel Okafor at Ashcombe Building Supplies", cls: "C", note: "a client and their contact: fine in your company's account" },
              { label: "A supplier contact, placeholder for the name", value: "a supplier contact (leave a placeholder for the name)", cls: "clear", note: "no one is identified" },
            ],
          },
          {
            key: "B",
            question: "Which invoice?",
            choices: [
              { label: "Invoice INV-2041", value: "invoice INV-2041", cls: "I", note: "INTERNAL, names nobody" },
              { label: "An invoice, placeholder for the reference", value: "an invoice (leave a placeholder for the reference)", cls: "clear", note: "nothing to protect" },
            ],
          },
          {
            key: "C",
            question: "How much?",
            choices: [
              { label: "For £18,450", value: "for £18,450", cls: "I", note: "INTERNAL, names nobody" },
              { label: "Placeholder for the amount", value: "(leave a placeholder for the amount)", cls: "clear", note: "nothing to protect" },
            ],
          },
          {
            key: "D",
            question: "Payment details?",
            choices: [
              { label: "Include our sort code and account number", value: "Include our bank details: sort code 00-45-77, account 31190046.", cls: "R", note: "only if your company says so" },
              { label: "Say they are on the original invoice", value: "Say payment details are on the original invoice.", cls: "clear", note: "the safe habit" },
            ],
          },
        ],
        assemble: "Write a polite but firm email to {A} chasing {B} {C}, 40 days overdue. {D}",
        freeWrite: {
          heading: "Now say it in your own words",
          lead: "Same task, no menu. Write the prompt as you would on a normal Tuesday. The grader will check it the same way. Skip if you would rather move on.",
          placeholder: "Write a polite but firm email to…",
        },
      },
      prove: [
        { kind: "classify", stem: "Our office is at 14 Bread Street, London EC4.", options: ["P", "I", "C", "R"], answer: "P", why: "It is on the website and the letterhead." },
        { kind: "classify", stem: "Your shared screen shows the Q3 aged debtors total: £212k across 31 accounts, no client names.", options: ["P", "I", "C", "R"], answer: "I", why: "Sharing a screen gives the tool what is on it. A company total with no client in it: fine in your company's account, never in a personal one." },
        { kind: "classify", stem: "Ashcombe are disputing INV-2041 and have hinted they may move to a competitor.", options: ["P", "I", "C", "R"], answer: "C", why: "A named client, a dispute and a commercial risk. Fine in your company's account, never in a personal one." },
        { kind: "classify", stem: "Hannah's NI number is QQ 12 34 56 C, can you check the format?", options: ["P", "I", "C", "R"], answer: "R", why: "A National Insurance number goes in only if your company says so, even to check a format." },
        { kind: "classify", stem: "Draft a chaser for a supplier that is 40 days overdue, placeholders for name and amount.", options: ["P", "I", "C", "R"], answer: "P", why: "There is no data in it at all, so it is fine in any account." },
      ],
    },
    legal: LEGAL_TRACK,
    hr: HR_TRACK,
    general: GENERAL_TRACK,
  },
};
