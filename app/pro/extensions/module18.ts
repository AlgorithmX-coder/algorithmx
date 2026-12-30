import type { ExtensionManifest } from "./types";

/* Module 18 Extension: "Two small scripts". Module 18 is the Code Lab: one
 * topic (m18t1), five hands-on challenges, no topic lessons. Nothing new is
 * taught here: the learner reads two short JavaScript scripts written in the
 * Code Lab's own shapes (console.log, let and const, if, for ... of,
 * includes, ++, a function that returns, the password points rule) and
 * judges them on paper. Nothing is run, nothing is attacked. Wrenfold Bakery
 * is made up.
 *
 * Fact table (every task, hint, reflection reason and the debrief draws only
 * on these, all of which are on screen):
 * - Wrenfold Bakery: three shops and an online order site; 26 staff.
 * - The order site: staff sign in to its admin page; every sign-in attempt
 *   is written to the log, one line each.
 * - This morning's log, six lines: 06:58 user=dawn OK; 07:02 user=admin
 *   FAILED; 07:02 user=admin FAILED; 07:03 user=admin FAILED; 07:05
 *   user=sam OK; 07:09 user=admin FAILED. Four contain FAILED, all admin.
 * - The sign-up page scores each new password with the Code Lab rule: +1 for
 *   8 or more characters, +1 more for 12 or more, +1 each for a number, a
 *   capital letter and a symbol; 0 to 2 weak, 3 to 4 medium, 5 strong.
 * - The office manager wrote both scripts, and runs them only on Wrenfold's
 *   own log and sign-up page, with the owner's agreement.
 * - The flour supplier has its own sign-in page for trade customers;
 *   Wrenfold has an account there, nothing more.
 * - Six passwords tried on the sign-up page (task 3): bread (5 characters,
 *   0 points, weak); rye4ever (8, 2 points, weak); Sourdough! (10, 3,
 *   medium); wrenfold2024 (12, 3, medium); BAKEHOUSE2025 (13, 4, medium);
 *   Crusty-Loaf-Oven-7 (18, 5, strong). */

const TOPIC = { id: "m18t1", title: "Scripting for defenders: the Code Lab" };

const module18Extension: ExtensionManifest = {
  module: 18,
  unit: "module-18-ext",
  title: "Two small scripts",
  rowTitle: "Extension: two small scripts",
  rowSummary: "Read a small bakery's two scripts on paper: say what each line does, put the failed sign-in counter in order, score six passwords by the rule, put the verdict lines in order, and write a one-page script review. Harder than the labs, and yours to keep.",
  minutes: 40,
  intro: "Module 18 was the Code Lab: printing, storing values, asking true or false questions, looping over a log, counting what matches, and a function that rates a password. Here you read two scripts a small bakery's office manager wrote in exactly those shapes, and judge them on paper.",
  brief: {
    from: "From the office manager",
    initials: "OM",
    quote: "\"I wrote two little scripts: one counts failed sign-ins in the order site's log, one scores new passwords on our sign-up page. I think they work, but I would like someone to check them and give me one page I can show the owner.\"",
    note: "Wrenfold Bakery is a made-up bakery of 26 people, built for this exercise, and so are its scripts and its log. Everything happens on paper and in your browser: you read the code and its output, you do not run or attack anything.",
  },
  notes: {
    file: "wrenfold-scripts.txt \u00b7 your notes",
    place: "Wrenfold Bakery",
    items: [
      { lead: "The company", text: "has three shops and an online order site: 26 staff." },
      { lead: "The order site", text: "has an admin page staff sign in to. Every sign-in attempt is written to its log, one line each." },
      { lead: "This morning's log", text: ": 06:58 user=dawn OK \u00b7 07:02 user=admin FAILED \u00b7 07:02 user=admin FAILED \u00b7 07:03 user=admin FAILED \u00b7 07:05 user=sam OK \u00b7 07:09 user=admin FAILED" },
      { lead: "The sign-up page", text: "scores each new password with the Code Lab rule: +1 for 8 or more characters, +1 more for 12 or more, +1 each for a number, a capital letter and a symbol. 0 to 2 is weak, 3 to 4 medium, 5 strong." },
      { lead: "The scripts", text: "were both written by the office manager in JavaScript. They run only on Wrenfold's own log and sign-up page, with the owner's agreement." },
      { lead: "The flour supplier", text: "has its own sign-in page for trade customers. Wrenfold has an account there, nothing more." },
    ],
  },
  tasks: [
    {
      id: "read",
      kind: "classify",
      title: "Say what each line does",
      minutes: 7,
      summary: "Six lines from the office manager's scripts, out of order. For each, say what it does.",
      label: "From the scripts \u00b7 six lines",
      itemHead: "Line",
      fields: [
        {
          id: "does",
          label: "What it does",
          name: "what it does",
          miss: "Not quite. Read the line word by word: does it store, repeat, ask, count, answer or print?",
          options: [
            { id: "store", label: "Stores a value it will update later", short: "Stores a value to update" },
            { id: "loop", label: "Repeats the block for each item in a list", short: "Repeats for each item" },
            { id: "ask", label: "Asks a true or false question, and keeps the answer", short: "Asks true or false, keeps it" },
            { id: "count", label: "Adds 1 to a count", short: "Adds 1 to a count" },
            { id: "answer", label: "Ends the function with an answer", short: "Ends with an answer" },
            { id: "print", label: "Prints a line to the Output", short: "Prints to the Output" },
          ],
        },
      ],
      items: [
        {
          id: "log",
          label: "console.log(failures);",
          short: "the console.log line",
          accept: { does: ["print"] },
          why: "console.log prints to the Output: here, the number in failures.",
          notes: {
            does: {
              store: "It stores nothing: it shows what failures already holds.",
              loop: "There is no for here: it runs once, and prints.",
              ask: "It asks nothing: it prints the value of failures.",
              count: "It shows the count; it does not change it.",
              answer: "It is not inside a function and returns nothing: it prints.",
            },
          },
        },
        {
          id: "inc",
          label: "failures++;",
          short: "the failures++ line",
          accept: { does: ["count"] },
          why: "++ adds 1 to failures. In the counter it runs only when a line contains FAILED.",
          notes: {
            does: {
              store: "failures was set up earlier. ++ changes it by adding 1.",
              loop: "It repeats nothing by itself; the loop around it does.",
              ask: "It asks nothing: it adds 1.",
              answer: "It does not end anything. It adds 1 and carries on.",
              print: "Nothing appears in the Output: the count just goes up.",
            },
          },
        },
        {
          id: "upper",
          label: "const hasUpper = /[A-Z]/.test(password);",
          short: "the hasUpper line",
          accept: { does: ["ask"] },
          why: "It asks: does the password have a capital letter? The true or false answer is kept in hasUpper.",
          notes: {
            does: {
              store: "It does store its answer, but with const it is never updated. What it really does is ask a question.",
              loop: "There is no for: it checks the password once.",
              count: "It adds nothing. It answers true or false.",
              answer: "There is no return: it keeps the answer and the function carries on.",
              print: "Nothing is printed. The answer is kept in hasUpper.",
            },
          },
        },
        {
          id: "for",
          label: "for (const line of lines) {",
          short: "the for line",
          accept: { does: ["loop"] },
          why: "for ... of runs the block once for each line in the list: the heart of reading a log.",
          notes: {
            does: {
              store: "Each line is held for one turn of the loop; the point is that the block repeats.",
              ask: "It asks nothing: it goes through the list one line at a time.",
              count: "It counts nothing by itself. The line inside the loop does.",
              answer: "It does not end anything: it starts a block that repeats.",
              print: "Nothing is printed by the for itself.",
            },
          },
        },
        {
          id: "weak",
          label: "return \"weak\";",
          short: "the return line",
          accept: { does: ["answer"] },
          why: "return ends the function and hands back its answer: here, weak.",
          notes: {
            does: {
              store: "It stores nothing: it hands the answer back and the function stops.",
              loop: "It repeats nothing: it ends the function.",
              ask: "It asks nothing. It is the answer itself.",
              count: "It changes no count: it ends the function with weak.",
              print: "return hands the word back; the loop at the bottom is what prints it.",
            },
          },
        },
        {
          id: "points",
          label: "let points = 0;",
          short: "the let points line",
          accept: { does: ["store"] },
          why: "let stores a value that will change: points starts at 0 and goes up as each rule is met.",
          notes: {
            does: {
              loop: "It runs once, before anything is counted.",
              ask: "It asks nothing: it sets points to 0.",
              count: "It sets the count up at 0; adding 1 comes later.",
              answer: "There is no return: the function carries on.",
              print: "Nothing is printed: points is stored.",
            },
          },
        },
      ],
      stuck: {
        nudge: "Look for the key word on each line: console.log, ++, .test, for, return, let.",
        hint: "Each line does a different one of the six things. let stores a value that changes; .test asks true or false; return ends a function.",
        why: "Scripts are built from a few shapes: store a value, repeat over a list, ask true or false, count, answer, print. Read the shape and you can read the script.",
        answer: [
          "console.log(failures): prints to the Output",
          "failures++: adds 1 to a count",
          "The hasUpper line: asks true or false, and keeps the answer",
          "for (const line of lines): repeats for each item",
          "return \"weak\": ends the function with an answer",
          "let points = 0: stores a value to update",
        ],
      },
    },
    {
      id: "counter",
      kind: "chain",
      title: "Put the counter in order",
      minutes: 8,
      summary: "The failed sign-in counter's lines have been shuffled. Put them back in order, then say what it prints for this morning's log in your notes.",
      orderLabel: "The counter \u00b7 first line at the top",
      steps: [
        { id: "start", label: "let failures = 0;" },
        { id: "loop", label: "for (const line of lines) {" },
        { id: "if", label: "if (line.includes(\"FAILED\")) failures++;" },
        { id: "close", label: "}" },
        { id: "print", label: "console.log(failures);" },
      ],
      start: ["print", "if", "start", "close", "loop"],
      pick: {
        question: "In that order, run on this morning's six log lines: what does it print?",
        noun: "answer",
        cue: "pick what it prints",
        wrongLine: "is not what it prints",
        answer: "four",
        options: [
          { id: "six", label: "6", reason: "That counts every line. The if adds 1 only when a line contains FAILED, and two lines say OK." },
          { id: "two", label: "2", reason: "Two lines say OK: those are the ones the if skips. It counts the ones with FAILED." },
          { id: "four", label: "4", reason: "Right. Four lines contain FAILED, all for admin, so failures ends at 4 and is printed once." },
          { id: "zero", label: "0", reason: "It would stay 0 only if no line contained FAILED. Four do, and each adds 1." },
        ],
      },
      stuck: {
        nudge: "The count must exist before the loop, the loop must close, and the answer is printed once, at the end.",
        hint: "let failures = 0 comes first. The if sits inside the loop. console.log comes after the closing brace, or it would print on every line. Then count the lines in the log that contain FAILED.",
        why: "Loop, match, count: set the count before the loop, add 1 inside it for each match, and print once after it.",
        answer: [
          "let failures = 0;",
          "for (const line of lines) {",
          "if (line.includes(\"FAILED\")) failures++;",
          "}",
          "console.log(failures);",
          "It prints 4: four lines contain FAILED",
        ],
      },
    },
    {
      id: "score",
      kind: "classify",
      title: "Score six passwords",
      minutes: 9,
      summary: "Six passwords tried on the sign-up page. For each, work out its points by the rule in your notes, then the verdict the page gives.",
      label: "The sign-up page \u00b7 six passwords",
      itemHead: "Password",
      fields: [
        {
          id: "points",
          label: "Points",
          name: "its points",
          miss: "Not quite. Count the characters first, then check for a number, a capital letter and a symbol.",
          options: [
            { id: "p0", label: "0 points" },
            { id: "p1", label: "1 point" },
            { id: "p2", label: "2 points" },
            { id: "p3", label: "3 points" },
            { id: "p4", label: "4 points" },
            { id: "p5", label: "5 points" },
          ],
        },
        {
          id: "verdict",
          label: "Verdict",
          name: "its verdict",
          miss: "Not quite. 0 to 2 points is weak, 3 to 4 is medium, and only 5 is strong.",
          options: [
            { id: "weak", label: "Weak" },
            { id: "medium", label: "Medium" },
            { id: "strong", label: "Strong" },
          ],
        },
      ],
      items: [
        {
          id: "bread",
          label: "bread",
          short: "bread",
          accept: { points: ["p0"], verdict: ["weak"] },
          why: "5 characters, so no length points, and no number, capital or symbol: 0 points, weak.",
          miss: {
            points: "bread has 5 characters, under 8, and only lower-case letters: no rule is met.",
            verdict: "With 0 points it can only be weak.",
          },
        },
        {
          id: "rye",
          label: "rye4ever",
          short: "rye4ever",
          accept: { points: ["p2"], verdict: ["weak"] },
          why: "8 characters gives 1 point and the 4 gives 1 more: 2 points, still weak.",
          miss: {
            points: "rye4ever has exactly 8 characters (1 point, not 12) and one number (1 point). No capital, no symbol.",
            verdict: "2 points is the top of weak: 0 to 2 is weak.",
          },
        },
        {
          id: "sour",
          label: "Sourdough!",
          short: "Sourdough!",
          accept: { points: ["p3"], verdict: ["medium"] },
          why: "10 characters (1 point), a capital S and a ! (1 each), no number: 3 points, medium.",
          miss: {
            points: "Sourdough! has 10 characters: 1 point, not 2. Then a capital S and the ! score 1 each. There is no number.",
            verdict: "3 points is medium: 3 to 4 is medium.",
          },
        },
        {
          id: "wren",
          label: "wrenfold2024",
          short: "wrenfold2024",
          accept: { points: ["p3"], verdict: ["medium"] },
          why: "12 characters (2 points) and a number (1 point), no capital or symbol: 3 points, medium, even though it is the company's own name.",
          miss: {
            points: "wrenfold2024 has 12 characters, so 2 points for length, and numbers for 1 more. It has no capital letter and no symbol.",
            verdict: "3 points is medium by the rule, whatever we think of the name in it.",
          },
        },
        {
          id: "bake",
          label: "BAKEHOUSE2025",
          short: "BAKEHOUSE2025",
          accept: { points: ["p4"], verdict: ["medium"] },
          why: "13 characters (2 points), a number and capitals (1 each), no symbol: 4 points, medium.",
          miss: {
            points: "BAKEHOUSE2025 has 13 characters (2 points), numbers (1) and capitals (1). It has no symbol, so it stops at 4.",
            verdict: "4 points is the top of medium: only 5 is strong.",
          },
        },
        {
          id: "crusty",
          label: "Crusty-Loaf-Oven-7",
          short: "Crusty-Loaf-Oven-7",
          accept: { points: ["p5"], verdict: ["strong"] },
          why: "18 characters (2 points), a 7, capitals and hyphens (1 each): all 5 points, strong.",
          miss: {
            points: "Crusty-Loaf-Oven-7 has 18 characters (2 points), the number 7, capital letters, and hyphens, which count as symbols: every rule is met.",
            verdict: "With all 5 points it is strong.",
          },
        },
      ],
      stuck: {
        nudge: "For each password, count the characters first: 8 or more is 1 point, 12 or more is another. Then look for a number, a capital letter and a symbol.",
        hint: "A hyphen and an exclamation mark are both symbols. Only one of the six meets every rule. Two of them are weak.",
        why: "A script applies its rule the same way every time. Working one through by hand is how you check the script does what you meant.",
        answer: [
          "bread: 0 points, weak",
          "rye4ever: 2 points, weak",
          "Sourdough!: 3 points, medium",
          "wrenfold2024: 3 points, medium",
          "BAKEHOUSE2025: 4 points, medium",
          "Crusty-Loaf-Oven-7: 5 points, strong",
        ],
      },
    },
    {
      id: "verdict",
      kind: "chain",
      title: "Put the verdict in order",
      minutes: 7,
      summary: "The end of the rate() function, shuffled. Put the lines back in order, then say what a colleague's copy, with two lines the other way round, says for a 5-point password.",
      orderLabel: "The end of rate() \u00b7 first line at the top",
      steps: [
        { id: "points", label: "let points = 0;" },
        { id: "rules", label: "// add 1 point for each rule the password meets" },
        { id: "strong", label: "if (points >= 5) return \"strong\";" },
        { id: "medium", label: "if (points >= 3) return \"medium\";" },
        { id: "weak", label: "return \"weak\";" },
      ],
      start: ["weak", "medium", "points", "strong", "rules"],
      pick: {
        question: "A colleague's copy has the medium line above the strong line. What does it say for Crusty-Loaf-Oven-7, with 5 points?",
        noun: "answer",
        cue: "pick what it says",
        wrongLine: "is not what it says",
        answer: "medium",
        options: [
          { id: "strong", label: "strong", reason: "It would need to reach the strong line. 5 is also 3 or more, so the medium line returns first." },
          { id: "weak", label: "weak", reason: "weak is only reached when neither if is true. 5 points makes the first one true." },
          { id: "error", label: "nothing", reason: "Nothing is wrong with the code itself: it runs, and returns at the first if that is true." },
          { id: "medium", label: "medium", reason: "Right. return ends the function at the first true if, and 5 is 3 or more, so it never reaches strong." },
        ],
      },
      stuck: {
        nudge: "Points must start at 0 and be added up before any verdict. Then think about which verdict needs the most points.",
        hint: "return ends the function, so the first if that is true decides the answer. Check the biggest number first. For the question, ask whether 5 is 3 or more.",
        why: "The order of checks matters: return stops at the first one that is true, so the strictest check goes first and the catch-all last.",
        answer: [
          "let points = 0;",
          "// add 1 point for each rule the password meets",
          "if (points >= 5) return \"strong\";",
          "if (points >= 3) return \"medium\";",
          "return \"weak\";",
          "The colleague's copy says medium: 5 is 3 or more, and return stops there",
        ],
      },
    },
    {
      id: "write",
      kind: "write",
      title: "Write it for the owner",
      minutes: 4,
      summary: "Your answers become a one-page script review. You write the two-sentence opening in plain English, then compare it with a model answer.",
      prompt: "Write the two-sentence opening of your one-pager for the owner: what the counter found this morning, and what the password checker showed.",
      placeholder: "This morning the counter...",
      minWords: 20,
      mention: {
        anyOf: ["admin", "sign-in", "sign in", "failed", "log", "password", "strong", "weak", "medium", "script", "wrenfold", "counter", "checker", "sign-up"],
        hint: "name something from Wrenfold's scripts: such as the failed sign-ins, the admin account or the passwords",
      },
      model: "This morning the counter found 4 failed sign-ins to the admin account, all between 07:02 and 07:09, so it now runs every morning and we look closer whenever admin fails. The password checker scores new passwords the same way every time, and of the six we tried only Crusty-Loaf-Oven-7 came out strong.",
      checks: [
        { id: "count", label: "Says how many failed sign-ins: 4", match: [/\b(4|four)\b[^.]{0,40}\b(fail\w*|wrong|bad|sign ?ins?|log ?ins?|attempts?|tries|times)\b|\b(fail\w*|wrong)\b[^.]{0,40}\b(4|four)\b/] },
        { id: "admin", label: "Says they were all on the admin account", match: [/\badmin\w*/] },
        { id: "strong", label: "Says which password came out strong, by name", match: [/crusty|\bloaf\b|\boven\b/] },
      ],
      stuck: {
        nudge: "Write it for an owner who will never read the code. What did the counter find, and what does the checker tell you?",
        hint: "Lead with the 4 failed sign-ins, all on admin, and what happens next. Then one line on the password checker.",
        why: "A script is only useful if its result reaches someone who can act on it, in words they understand.",
        answer: [
          "This morning the counter found 4 failed sign-ins to the admin account, all between 07:02 and 07:09, so it now runs every morning and we look closer whenever admin fails.",
          "The password checker scores new passwords the same way every time, and of the six we tried only Crusty-Loaf-Oven-7 came out strong.",
        ],
      },
    },
  ],
  reflectionMinutes: 5,
  reflection: [
    {
      id: "q1",
      topic: TOPIC,
      question: "Why does let failures = 0 come before the loop, and not inside it?",
      options: [
        { id: "a", label: "JavaScript only allows let at the top", reason: "let can go anywhere. Where it goes changes what the script does." },
        { id: "b", label: "Inside, it would go back to 0 on every line", reason: "Right. Set once before the loop, the count keeps every match; inside, each line would wipe it." },
        { id: "c", label: "The loop cannot see a value made inside it", reason: "The loop can use it either way. The trouble is that it would be reset each time round." },
        { id: "d", label: "It makes the script run a little faster", reason: "Speed is not the point. Inside the loop the count would restart on every line." },
      ],
      answer: "b",
    },
    {
      id: "q2",
      topic: TOPIC,
      question: "Why did the 06:58 and 07:05 lines add nothing to the count?",
      options: [
        { id: "a", label: "The loop skips lines before 07:00", reason: "The loop visits every line. Nothing in it looks at the time." },
        { id: "b", label: "dawn and sam are not admin accounts", reason: "The script never checks the user. It only asks whether the line contains FAILED." },
        { id: "c", label: "Only the first line of each minute is read", reason: "Every line is read, including both 07:02 lines, which both count." },
        { id: "d", label: "They say OK, so the if is false for them", reason: "Right. includes(\"FAILED\") is false for those two lines, so ++ never runs for them." },
      ],
      answer: "d",
    },
    {
      id: "q3",
      topic: TOPIC,
      question: "wrenfold2024 came out medium. What does that tell you about the rule?",
      options: [
        { id: "a", label: "It checks a password's shape, not how guessable it is", reason: "Right. The rule counts length and kinds of character. It cannot know the company's own name is an easy guess." },
        { id: "b", label: "The script has a bug in how it counts numbers", reason: "The count is right: 12 characters and a number make 3 points. The rule is doing exactly what it says." },
        { id: "c", label: "Twelve characters should have scored three", reason: "12 or more scores 2 for length, as the rule says. The number makes the third point." },
        { id: "d", label: "Medium passwords are safe to use anywhere", reason: "Medium is only a score. This one is the company's name and a year, easy to guess." },
      ],
      answer: "a",
    },
    {
      id: "q4",
      topic: TOPIC,
      question: "Why did the office manager put the rule inside a function, rate(), and not copy it each time?",
      options: [
        { id: "a", label: "Code outside a function cannot use an if", reason: "An if works anywhere. The point of a function is writing the logic once." },
        { id: "b", label: "Functions keep a password secret from the page", reason: "A function hides nothing. It names logic so it can be reused." },
        { id: "c", label: "Written once, it scores every password alike", reason: "Right. A function names the logic once, so every password gets the same rule, and a fix is made in one place." },
        { id: "d", label: "Only functions can print to the Output", reason: "console.log works anywhere, as the counter shows. A function is for reuse." },
      ],
      answer: "c",
    },
    {
      id: "q5",
      topic: TOPIC,
      question: "Someone suggests pointing a script at the flour supplier's sign-in page to try staff passwords there. Why is that out?",
      options: [
        { id: "a", label: "Scripts cannot reach other companies' pages", reason: "They can, which is exactly why the rule matters. It is not ours to test." },
        { id: "b", label: "It is their system: without permission it is an offence", reason: "Right. Only run tools on systems you own or have written permission to test. Without it, this breaks the Computer Misuse Act 1990." },
        { id: "c", label: "It is fine, as long as nothing is changed there", reason: "Trying passwords on someone else's system without permission is the offence, changed or not." },
        { id: "d", label: "It would only be wrong if it found a password", reason: "Trying is the offence, whatever it finds. It is not our system to test." },
      ],
      answer: "b",
    },
  ],
  deliverable: {
    title: "Wrenfold Bakery: two small scripts",
    subtitle: "For the owner \u00b7 practice exercise \u00b7 Cyber Pro Module 18 Extension",
    fileName: "wrenfold-script-review",
    heading: "A one-page script review, written by you",
    tables: [
      { from: "score", heading: "Six passwords, scored by the rule" },
      { from: "read", heading: "What each line of the scripts does" },
    ],
    opening: "write",
    topCheck: "count",
    topNote: {
      met: "Your opening gives the same count as the model answer: 4 failed sign-ins, all on admin.",
      missed: "The model answer leads with what the counter found, 4 failed sign-ins, all on the admin account: compare your opening with it.",
    },
    notes: [
      "The counter sets its count before the loop and prints once after it, so it gives one true total.",
      "The rule scores a password's shape: a company name with a year still scores medium.",
      "Both scripts run only on our own log and sign-up page, with the owner's agreement.",
    ],
  },
  doneLine: "It is another piece of evidence for the portfolio you assemble in Module 21.",
};

export default module18Extension;
