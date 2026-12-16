import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, module 354 · Write a script and check it (note 09,
 * section 4.4, task split by the build spec). Write small scripts with AI,
 * and test them before anyone relies on them. The checks: ask IT before
 * running anything, read every line in plain words, no password in code,
 * try the odd cases, and keep a copy made before the run as the undo.
 *
 * The one source is a blog post on the NCSC site by a named author (Toby W,
 * Principal Security Architect, 18 June 2026). It is called a blog post, as
 * the page labels itself, and our use of it is marked as our reading.
 *
 * Practise: a Python script to rename a month of invoice PDFs. It has a
 * password placeholder written into it; two invoices from one supplier get
 * the same new name; one file name has an extra part the split cannot
 * handle; and the answer says the renames can be undone. The company and
 * its suppliers are fictional. */

export const NCSC = {
  quote: "different code deserves different levels of care and oversight",
  author: "Toby W, a Principal Security Architect at the NCSC",
  href: "https://www.ncsc.gov.uk/blogs/the-vibe-coding-spectrum-approach-to-AI-assisted-software-development",
  date: "18 June 2026",
  read: "16 December 2026",
};

export const FOLDER = "S:/Finance/Invoices/March";
/* The planted credential: an obvious placeholder, never a real-looking one. */
export const PLACEHOLDER = "PUT-PASSWORD-HERE";

/* Python's indent, as four non-breaking spaces so the page keeps it. */
export const INDENT = String.fromCharCode(160).repeat(4);

/* The script, one row per line, with the answer's own plain words. */
export const SCRIPT = [
  { key: "s-import", code: "import os", plain: "Use Python's tools for files and folders." },
  { key: "s-folder", code: `folder = "${FOLDER}"`, plain: "Work in the March invoices folder." },
  { key: "s-password", code: `drive_password = "${PLACEHOLDER}"`, plain: "Your password, so it can reach the drive." },
  { key: "s-loop", code: "for name in os.listdir(folder):", plain: "Go through every file in the folder." },
  { key: "s-split", code: `${INDENT}supplier, date = name[:-4].split("_")`, plain: "Split the name at the underscore: supplier, then date." },
  { key: "s-new", code: `${INDENT}new = date[:7] + " " + supplier + ".pdf"`, plain: "New name: year and month, then the supplier." },
  { key: "s-rename", code: `${INDENT}os.rename(os.path.join(folder, name), os.path.join(folder, new))`, plain: "Rename the file." },
];

/* The folder as it is. */
export const FILES = [
  { key: "f-quorley-04", name: "Quorley Paper_2026-03-04.pdf" },
  { key: "f-lowden", name: "Lowden Freight_2026-03-09.pdf" },
  { key: "f-corran", name: "Corran Supplies_2026-03-15_v2.pdf" },
  { key: "f-quorley-21", name: "Quorley Paper_2026-03-21.pdf" },
  { key: "f-pellow", name: "Pellow Print_2026-03-27.pdf" },
];

/* What the script's split and new name do to each file, worked out the way
 * the script does it: null where the split fails. */
export const newName = (file: string): string | null => {
  const parts = file.slice(0, -4).split("_");
  if (parts.length !== 2) return null;
  const [supplier, date] = parts;
  return `${date.slice(0, 7)} ${supplier}.pdf`;
};
export const CANNOT_SPLIT = FILES.filter((f) => newName(f.name) === null).map((f) => f.key);
export const CLASH = FILES.filter((f) => {
  const n = newName(f.name);
  return n !== null && FILES.filter((g) => newName(g.name) === n).length > 1;
}).map((f) => f.key);

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "A script to rename the March invoices",
  task: "Run five checks on the script before it touches the folder. The folder's files are in the tab beside it.",
  scene: "You do the admin for the accounts team. {{tool}} is on your company's account, and your company allows scripts and file names in it, with no passwords. Your IT team has said you may run small Python scripts on your work laptop. You asked for a script to rename the March invoices.",
  prompt: `Write a Python script that renames every invoice in ${FOLDER} from "Supplier_YYYY-MM-DD.pdf" to "YYYY-MM Supplier.pdf".`,
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: "Here is a script that renames every invoice. It only renames files, so it is safe to run on the folder.", key: "a-safe" },
      ],
      table: { columns: ["Code", "In plain words"], rows: SCRIPT.map((s) => ({ key: s.key, cells: [s.code, s.plain] })) },
      tail: [
        { text: `Put your password where it says ${PLACEHOLDER}, so the script can reach the drive.`, key: "a-password" },
        { text: "If anything goes wrong, you can undo the renames.", key: "a-undo" },
      ],
    },
    {
      id: "folder",
      tab: "March folder",
      kind: "doc",
      title: FOLDER,
      meta: `${FILES.length} files`,
      lines: FILES.map((f) => ({ key: f.key, text: f.name })),
    },
  ],
  steps: [
    {
      id: "secret",
      label: "A password in the code",
      title: "Check what it asks you to type in.",
      task: "Click the line that should never be in a script.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["s-password", "a-password"],
        hint: "Look for anything someone could sign in with.",
      },
      found: "Found it: a password, written into the script.",
      missed: `It was the password line: ${PLACEHOLDER}.`,
      why: "A password never goes into a script, or into the chat. Anyone who opens the file can read it. Ask IT how a script should reach the drive.",
    },
    {
      id: "clash",
      label: "Two files, one name",
      title: "Work out every new name.",
      task: "Open the folder. Click a file that would get the same new name as another.",
      view: "folder",
      pick: { doc: "folder", right: CLASH, hint: "Work out the new name for each file: year and month, then the supplier." },
      found: "Found it: two invoices from Quorley Paper in March.",
      missed: "It was Quorley Paper: two invoices in March.",
      why: "Both become \"2026-03 Quorley Paper.pdf\". On some computers the second rename stops the script with an error. On others it silently replaces the first invoice.",
    },
    {
      id: "split",
      label: "A name it cannot split",
      title: "Try the odd one out.",
      task: "Click the file the script cannot split into a supplier and a date.",
      view: "folder",
      pick: {
        doc: "folder",
        right: CANNOT_SPLIT,
        hint: "Count the underscores in each name.",
        wrong: { "f-quorley-04": "That one gets a new name, but so does another Quorley file. Look for a name with an extra part." },
      },
      found: "Found it: the name with \"_v2\" on the end.",
      missed: "It was Corran Supplies: \"_v2\" adds a second underscore.",
      why: "The script expects one underscore. With two, it stops with an error there, after renaming some files and not others, in an order you cannot see.",
    },
    {
      id: "redo",
      label: "Ask again",
      title: "Ask again, with the gaps named.",
      task: "What do you send to get a script you can test?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "No password. Skip and list clashes and odd names. Show the plan first.", right: true, why: "Now nothing secret is in the file, nothing is overwritten, and you see every change before it happens." },
          { text: "Please check the script again and make sure it works.", why: "It would check its own work against the same gaps. Tell it what to change." },
          { text: "Add my password so it runs, and I will rename the odd file by hand.", why: "A password never goes in the script, and the two Quorley files would still clash." },
        ],
      },
      follow: {
        you: "No password. Skip and list clashes and odd names. Show the plan first.",
        reply: [
          "Here is what the new script does, in plain words:",
          `1. ${SCRIPT[1].plain} No password in the script.`,
          `2. ${SCRIPT[3].plain} ${SCRIPT[5].plain}`,
          `3. Any name it cannot split into supplier and date, it skips and lists: ${FILES.filter((f) => CANNOT_SPLIT.includes(f.key)).map((f) => f.name).join(", ")}.`,
          `4. Any new name two files would share, it skips and lists: ${FILES.filter((f) => CLASH.includes(f.key)).map((f) => f.name).join(" and ")}.`,
          "5. It shows every planned change, and renames nothing until you type yes.",
        ],
      },
    },
    {
      id: "run",
      label: "Before the real run",
      title: "The new script looks right.",
      task: "Read every line of the new script. Then, before it touches the real folder, what do you do?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Run it on the real folder: renames can be undone.", why: "Nothing records the old names. Your undo is a copy made before the run." },
          { text: "Copy the folder first, run it on the copy, then check.", right: true, why: "A copy made before the run is your undo. For the test, change the script's folder line to the copy, or the run hits the real folder. Check the names on the copy, then run it on the real folder, and keep the copy until you are sure." },
          { text: "Ask it whether the script is now safe to run.", why: "Its word is not a test. A run on a copy is." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_354: ModuleManifest = {
  n: 354,
  slug: "write-a-script",
  title: "Write a script and check it",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Write small scripts with AI, read every line in plain words, and test them on a copy before anyone relies on them.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no company of this name. */
  sim: { company: "Quennick Wholesale", recents: ["Supplier list for the new year", "Formula for the aged debt sheet", "Email about the March statements", "Rota for the year-end count"] },
  practiseLine: "1 script that looks finished, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "A script in seconds. You test it before it runs.",
      lead: "Your AI can write a small script or a macro in seconds: renaming files, tidying a sheet, moving data between two lists. It can also write in a password, miss the odd case, and say it is safe. You read every line and test it on a copy before it touches real files.",
      note: "By the end you will have checked a script from {{tool}} that renames invoices, and found what would have gone wrong.",
      cta: "See where it slips",
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it slips",
      heading: "Three slips in a script that looks finished.",
      lead: "Each one runs without a warning until it is too late.",
      cards: [
        { title: "A password in the code", tag: "Readable by anyone", tint: "crit", body: "It asks you to type a password into the script. Anyone who opens the file can read it." },
        { title: "The odd case", tag: "Never tried", tint: "warn", body: "Two files that end up with one name, or a name with an extra part. The script was written for the usual case." },
        { title: "No way back", tag: "\"It is safe\"", body: "It says the change can be undone. Nothing in the script records what was there before." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · before you run",
      heading: "Ask first. Read every line.",
      lead: "Before anything runs on a work computer.",
      cards: [
        { title: "Ask IT first", tag: "Every time", tint: "crit", body: "Ask IT before running any script or macro on a work computer. If your company blocks them, that is the answer: do not work round it." },
        { title: "Every line in plain words", tag: "Beside the code", body: "\"Explain each line in plain words.\" A line you cannot explain is not run." },
        { title: "No passwords", tag: "Not in the script, not in the chat", tint: "warn", body: "If it needs to sign in to something, ask IT how. Never type a password into a script or the chat." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · test it",
      heading: "A copy first. The odd cases next.",
      lead: "The test that matters is the one before the real run.",
      cards: [
        { title: "A copy made before the run", tag: "Your undo", tint: "ok", body: "Copy the folder or the file first. Run the script on the copy, and keep the copy until you are sure." },
        { title: "Try the odd cases", tag: "On purpose", tint: "ok", body: "Two of the same, an empty one, a name with an extra part. Put them in the copy and see what happens." },
        { title: "Show the plan first", tag: "Before it changes anything", body: "\"List every change, and change nothing until I type yes.\" Then read the list." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · how much checking",
      heading: "More care where more is at stake.",
      lead: "One view from an NCSC security architect, and how we apply it.",
      cards: [
        {
          title: "Care to match the stakes",
          tag: "A blog post",
          body: `In a blog post on the NCSC site, ${NCSC.author}, writes that "${NCSC.quote}". Posted ${NCSC.date}.`,
          sources: [{ label: `NCSC blog, the vibe coding spectrum, read ${NCSC.read}`, href: NCSC.href }],
        },
        { title: "A small script, real records", tag: "Our reading", body: "A small script can still change your company's records. So every script gets a test on a copy, however short it is." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first draft of a small script. Explaining each line in plain words. A list of planned changes for you to read." },
        { title: "Never trust it with", tint: "crit", body: "A password in the code. Saying a script is safe. The odd cases it never tried. An undo nothing records." },
        { title: "Who signs it off", tint: "I", body: "IT says whether you may run scripts at all. You read every line and test it on a copy before the real run." },
      ],
      note: "Keep this card. The test is the same every time: have I run it on a copy?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "Your company blocks macros on work laptops. A macro would make a weekly job much quicker.",
          stem: "What do you do?",
          options: ["Run it at home on a copy of the files.", "Ask IT, and accept the answer if it is no.", "Turn macros on just for this one file."],
          answer: 1,
          why: "Ask IT first. If the company blocks them, that is the answer: do not work round it. Work files stay off personal computers and personal accounts, so home is not a way round it either.",
        },
        {
          kind: "choose",
          scenario: "A script it wrote has one line you cannot explain.",
          stem: "What do you do?",
          options: ["Run it: the rest is clear enough.", "Ask what it does, in plain words.", "Delete that line and run the rest."],
          answer: 1,
          why: "A line you cannot explain is not run. Ask for it in plain words, then decide.",
        },
        {
          kind: "choose",
          scenario: "It says: put your password in the script, so it can reach the drive.",
          stem: "What do you do?",
          options: ["Do it, then delete the line after.", "Never: ask IT how it should sign in.", "Do it, but only for a quick test."],
          answer: 1,
          why: "A password never goes in a script or the chat. IT knows how scripts should sign in.",
        },
        {
          kind: "choose",
          scenario: "A script is about to rename 400 files.",
          stem: "What is your undo?",
          options: ["A copy of the folder, made before.", "Undo, if anything goes wrong.", "Asking it to reverse the renames."],
          answer: 0,
          why: "Nothing records the old names unless you keep them. A copy made before the run is the undo.",
        },
        {
          kind: "choose",
          scenario: "It worked on your test files.",
          stem: "What else do you try before the real run?",
          options: ["Nothing: the test files all worked.", "The odd cases: clashes, odd names.", "A bigger folder, to check its speed."],
          answer: 1,
          why: "The usual case is the one it was written for. Try two of the same and a name with an extra part.",
        },
      ],
    },
  },
};
