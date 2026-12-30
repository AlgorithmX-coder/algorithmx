import type { ExtensionManifest } from "./types";

/* Module 9 Extension: "What the test found". Nothing new is taught: all five
 * Module 9 topics (how websites talk to databases and never trusting user
 * input; SQL injection and parameterised queries; cross-site scripting and
 * escaping output; broken access control, checked on the server; the OWASP
 * Top 10 and its fix mindsets) are used at once on one small online shop.
 * Pebblewick Pet Supplies is made up, and so is everyone in it, and so is the
 * security company. The learner reads an authorised tester's report from
 * the defender's side; nothing is attacked, and no working attack is shown.
 *
 * Fact table (every task, hint, reflection reason and the debrief draws only
 * on these, all of which are on screen):
 * - Pebblewick Pet Supplies: 12 people; sells pet food and supplies online.
 *   Customers sign in to see orders and write reviews. Staff change prices
 *   and give refunds on a staff page. Every page uses HTTPS.
 * - Order pages end in the order number, such as order=58213.
 * - Last week a security company tested the site with the owner's written
 *   go-ahead. Five findings: (1) database wording typed into the search box
 *   changed the question and listed every customer's name and email; (2) a
 *   review with a script was saved and shown as typed, and ran in the
 *   browser of everyone who opened the page (in the test, a harmless
 *   pop-up); (3) signed in as a test customer, changing order=58213 to
 *   order=58212 showed another customer's order, name and home address; (4)
 *   the staff page is not linked for customers, but typing its address
 *   opened it for a test customer, who could change prices; (5) a copy of
 *   the old website's customer database from last spring sits in the public
 *   download folder, downloadable by anyone with its address, no sign-in.
 * - The report says what a real attacker could do with finding 2: post a
 *   review with a script, have it run in a signed-in customer's browser,
 *   send their session cookie, and be signed in as them.
 * - Ravi, the freelance developer, is adding a repeat-delivery page (it
 *   reads six things) and plans a rebuild in the spring (six decisions). */

const module09Extension: ExtensionManifest = {
  module: 9,
  unit: "module-09-ext",
  title: "What the test found",
  rowTitle: "Extension: what the test found",
  rowSummary: "Sort what a small online shop can trust, read a security test report finding by finding, follow a review that runs a script, check the developer's rebuild plan, and write a one-page web security review. Harder than the labs, and yours to keep.",
  minutes: 40,
  intro: "Module 9 toured the web's biggest attack surface: how sites talk to databases, SQL injection, cross-site scripting, broken access control, and the OWASP Top 10 with its fix mindsets. Here you use all of it on one small online shop, the week its first security test came back.",
  brief: {
    from: "From the owner",
    initials: "PP",
    quote: "\"The security company's report has five findings, and I understand none of them. Ravi, who built the site, is about to rebuild it too. Can you give me one page: what is wrong, how we fix it, and whether his new plan is sound?\"",
    note: "Pebblewick Pet Supplies is a made-up online shop of 12 people, built for this exercise, and so is the security company. Everything happens on paper and in your browser: you read the report, you do not test or attack anything.",
  },
  notes: {
    file: "pebblewick-notes.txt \u00b7 your visit",
    place: "Pebblewick Pet Supplies",
    items: [
      { lead: "The shop", text: "sells pet food and supplies online. Customers sign in to see their orders and write reviews. Staff use a staff page to change prices and give refunds." },
      { lead: "Order pages", text: "have web addresses that end in the order number, such as order=58213." },
      { lead: "HTTPS", text: "is on for every page of the shop." },
      { lead: "The test", text: ": last week a security company tested the website, with the owner's written go-ahead. Its report has five findings." },
      { lead: "Ravi", text: "is the freelance developer who built the site. He is adding a repeat-delivery page, and plans a rebuild in the spring." },
    ],
  },
  tasks: [
    {
      id: "inputs",
      kind: "classify",
      title: "Trusted, or not?",
      minutes: 6,
      summary: "Ravi's new repeat-delivery page reads six things. For each, say whether the site can trust it, then why.",
      label: "The repeat-delivery page \u00b7 six things it reads",
      itemHead: "What it reads",
      fields: [
        {
          id: "trust",
          label: "Trust it?",
          name: "whether to trust it",
          miss: "Not quite. Ask: can the customer type, edit or send this, or does only our own code set it?",
          options: [
            { id: "untrusted", label: "Untrusted: check it before use", short: "Untrusted" },
            { id: "trusted", label: "Trusted: our own code sets it", short: "Trusted" },
          ],
        },
        {
          id: "why",
          label: "Why",
          name: "why",
          miss: "That is not the reason here. Ask where the value comes from: a box, the address, the page, a file, or our own code?",
          options: [
            { id: "typed", label: "The customer types it in, so it could be anything", short: "Customer types it" },
            { id: "address", label: "Anyone can edit the web address before pressing enter", short: "Address can be edited" },
            { id: "hidden", label: "It is hidden in the page, but the browser sends it and it can be changed", short: "Hidden, but sent by the browser" },
            { id: "file", label: "The customer picks the file, so it may not be what it says", short: "Customer picks the file" },
            { id: "ours", label: "Our own code sets it, and no visitor can change it", short: "Our own code sets it" },
            { id: "unseen", label: "Customers never see it, so they cannot change it", short: "Customers never see it" },
          ],
        },
      ],
      items: [
        {
          id: "note",
          label: "The delivery note a customer types at checkout",
          short: "the delivery note",
          detail: "A free-text box, for things like \"Leave it in the porch\".",
          accept: { trust: ["untrusted"], why: ["typed"] },
          why: "Anything typed in a box could be anything, including an attack. The site checks and handles it before it goes anywhere.",
          notes: {
            trust: { trusted: "The customer types it, so the site cannot know what it holds. Treat it as untrusted." },
            why: {
              ours: "Our code made the box, but the customer fills it in.",
              unseen: "Customers see the box and type in it. That is exactly why it cannot be trusted.",
              hidden: "Nothing about it is hidden: it is a box anyone can type in.",
            },
          },
        },
        {
          id: "order",
          label: "order=58213 at the end of the order page's web address",
          short: "the order number",
          accept: { trust: ["untrusted"], why: ["address"] },
          why: "The address bar is the customer's to edit. Changing one number takes a second, so the site never trusts it to decide whose order to show.",
          notes: {
            trust: { trusted: "Our code puts it there, but anyone can edit the address before pressing enter. That makes it untrusted." },
            why: {
              ours: "Our code writes it, but the customer can change it in the address bar.",
              typed: "Nobody types it into a box. It sits in the web address, which anyone can edit.",
              unseen: "It is right there in the address bar for anyone to see and change.",
            },
          },
        },
        {
          id: "price",
          label: "A hidden field in the basket form that holds the item's price",
          short: "the hidden price",
          accept: { trust: ["untrusted"], why: ["hidden"] },
          why: "Hidden only means out of sight. The browser sends it back, and anyone can change it first, so the price must come from the shop's own list.",
          notes: {
            trust: { trusted: "It is hidden, not locked. The browser sends it back, and it can be changed on the way." },
            why: {
              unseen: "Out of sight is not out of reach. The browser sends it, and it can be changed first.",
              ours: "Our code wrote it into the page, but once it is in the customer's browser, they can change it.",
            },
          },
        },
        {
          id: "days",
          label: "The list of delivery days, written in the site's own code",
          short: "the delivery days",
          accept: { trust: ["trusted"], why: ["ours"] },
          why: "Our own code sets it and no visitor can touch it, so it is something we control. It is the only thing here the site can trust.",
          notes: {
            trust: { untrusted: "Nobody outside can change it: it lives in the site's own code. This is the one the site controls." },
            why: {
              unseen: "Whether customers see it is not the point. Our own code sets it, and no visitor can change it.",
              typed: "Nobody types it in. It is written in the site's own code.",
            },
          },
        },
        {
          id: "photo",
          label: "A photo of their pet that a customer uploads with a review",
          short: "the pet photo",
          accept: { trust: ["untrusted"], why: ["file"] },
          why: "An upload is input like any other, and the file may not be a photo at all. It is checked before it is kept or shown.",
          notes: {
            trust: { trusted: "The customer chooses the file, so it could be anything. Treat it as untrusted." },
            why: {
              typed: "It is not typed, it is uploaded. The customer picks the file, and it may not be what it says.",
              ours: "Our page asks for it, but the customer chooses the file.",
            },
          },
        },
        {
          id: "role",
          label: "A hidden field in the order form that says role=customer",
          short: "the role field",
          accept: { trust: ["untrusted"], why: ["hidden"] },
          why: "If the site believed it, changing it to staff would open the staff page. Who someone is must be decided on the server, never by a value the browser sends.",
          notes: {
            trust: { trusted: "If the site trusted it, anyone could change it to staff. It comes back from the browser, so it is untrusted." },
            why: {
              unseen: "Out of sight is not out of reach. The browser sends it back, and it can be changed first.",
              ours: "Our code wrote it, but it comes back from the customer's browser, where it can be changed.",
            },
          },
        },
      ],
      stuck: {
        nudge: "Ask of each one: on its way to the site, does it pass through the customer's hands, or does only our own code set it?",
        hint: "A box, an address and an upload are all the customer's. Hidden fields travel back from the browser too. Only one thing here lives in the site's own code.",
        why: "Never trust user input: anything a customer can type, edit or send could be an attack. Hidden is not locked. Only what our own code sets is ours.",
        answer: [
          "The delivery note: untrusted. The customer types it in",
          "The order number: untrusted. Anyone can edit the web address",
          "The hidden price: untrusted. Hidden, but the browser sends it and it can be changed",
          "The delivery days: trusted. Our own code sets it",
          "The pet photo: untrusted. The customer picks the file",
          "The role field: untrusted. Hidden, but the browser sends it and it can be changed",
        ],
      },
    },
    {
      id: "report",
      kind: "classify",
      title: "Read the tester's report",
      minutes: 9,
      summary: "Read the five findings in the security company's report. For each, name the flaw, then the fix.",
      label: "The tester's report \u00b7 five findings",
      itemHead: "Finding",
      fields: [
        {
          id: "kind",
          label: "What it is",
          name: "what it is",
          miss: "Not that flaw. Ask: did the typing change a database question, did a script run in someone's browser, did someone reach what is not theirs, or was data just left open?",
          options: [
            { id: "sqli", label: "SQL injection", short: "SQL injection" },
            { id: "xss", label: "Cross-site scripting (XSS)", short: "Cross-site scripting" },
            { id: "access", label: "Broken access control", short: "Broken access control" },
            { id: "exposed", label: "Data left exposed", short: "Data left exposed" },
          ],
        },
        {
          id: "fix",
          label: "The fix",
          name: "the fix",
          miss: "That fix is for a different flaw. Ask what this flaw actually trusted, or left open.",
          options: [
            { id: "params", label: "Parameterised queries: what is typed goes in apart from the command", short: "Parameterised queries" },
            { id: "escape", label: "Escape review text when it is shown, so any script appears as text", short: "Escape it when shown" },
            { id: "owner", label: "Server checks, every time, that the order belongs to the customer", short: "Server checks the owner" },
            { id: "deny", label: "Server refuses staff pages to every account that is not staff", short: "Server refuses non-staff" },
            { id: "remove", label: "Take it off the website, and keep copies private, behind a login", short: "Remove it; copies kept private" },
            { id: "hide", label: "Hide the link or the address, so nobody can find it", short: "Hide it" },
            { id: "block", label: "Block certain characters from being typed into the box", short: "Block characters" },
          ],
        },
      ],
      items: [
        {
          id: "search",
          label: "Finding 1: the search box",
          short: "finding 1",
          sheet: "1. The search box lists every customer",
          detail: "The tester typed database wording into the search box. It changed the question the site asked its database, and the results listed every customer's name and email address.",
          accept: { kind: ["sqli"], fix: ["params"] },
          why: "What was typed became part of the database's command. Passed in apart from the command, as data only, nothing typed can ever change the question.",
          notes: {
            kind: {
              xss: "Nothing ran in a browser. The typing changed the question the site asked its database.",
              access: "No address was changed. The search itself was rewritten by what was typed.",
              exposed: "Nothing was left lying open: the database had to be asked the wrong question.",
            },
            fix: {
              block: "A filter can be got round with wording nobody thought to block. Keeping data apart from the command removes the problem itself.",
              escape: "Escaping is the fix for scripts shown on a page. This is a database question being rewritten.",
              hide: "The search box has to be there for customers. The fix is in how it builds its question.",
            },
          },
        },
        {
          id: "reviews",
          label: "Finding 2: product reviews",
          short: "finding 2",
          sheet: "2. Reviews run scripts",
          detail: "A review with a short script in it was saved and shown exactly as it was typed. The script ran in the browser of everyone who opened that product page. In the test it only showed a harmless pop-up.",
          accept: { kind: ["xss"], fix: ["escape"] },
          why: "The site showed a customer's words as code. Escaped on the way out, a script in a review appears as plain characters and does nothing.",
          notes: {
            kind: {
              sqli: "The database was not rewritten. The script ran in other customers' browsers.",
              access: "Nobody reached a page they should not. The page itself carried someone else's script.",
              exposed: "Nothing was left open. A script rode inside a review.",
            },
            fix: {
              block: "Blocking characters can be got round, and it mangles honest reviews. Escape on the way out, so scripts show as text.",
              params: "Placeholders fix database questions. This is content shown on a page, so it is escaped.",
              hide: "Hiding reviews hides the honest ones too. Escape them, so scripts show as text.",
            },
          },
        },
        {
          id: "orders",
          label: "Finding 3: the order pages",
          short: "finding 3",
          sheet: "3. Order pages open other customers' orders",
          detail: "Signed in as a test customer, the tester changed order=58213 to order=58212 in the web address. The page showed another customer's order, with their name and home address.",
          accept: { kind: ["access"], fix: ["owner"] },
          why: "The site checked the tester was signed in, but never that this order was theirs. Only the server can make that check, on every request.",
          notes: {
            kind: {
              sqli: "No database command was rewritten. One number in the address was changed, and nothing checked it.",
              xss: "No script ran. A number was changed, and nothing checked whose order it was.",
              exposed: "The orders were behind a sign-in. The flaw is that nothing checked whose order it was.",
            },
            fix: {
              hide: "The number is in the address for every customer to see and change. Hidden or not, the server must check the owner.",
              deny: "That fits the staff page. Here a customer opened another customer's order, so the server checks the order is theirs.",
              block: "Nothing was typed into a box. A number in the address was changed.",
            },
          },
        },
        {
          id: "staff",
          label: "Finding 4: the staff page",
          short: "finding 4",
          sheet: "4. Staff page opens for customers",
          detail: "The staff page for prices and refunds is not linked anywhere customers can see. Signed in as a test customer, the tester typed its address and it opened. The tester could change prices.",
          accept: { kind: ["access"], fix: ["deny"] },
          why: "Leaving a link out is not access control: the page still worked when reached directly. The server refuses it unless the account is staff, which is deny by default.",
          notes: {
            kind: {
              sqli: "No database command was rewritten. The page simply opened for the wrong account.",
              xss: "No script ran. The page opened because nothing checked the account.",
              exposed: "It was not open to everyone with no sign-in. Nothing checked that the signed-in account was staff.",
            },
            fix: {
              hide: "It was already hidden, and the tester still reached it. The server must refuse it.",
              owner: "That fits the order pages. Here it is the staff page, so the server refuses it to every account that is not staff.",
              block: "Nothing was typed into a box. The tester typed the page's address, and nothing checked the account.",
            },
          },
        },
        {
          id: "copy",
          label: "Finding 5: a copy of the customer database",
          short: "finding 5",
          sheet: "5. Old customer database on the website",
          detail: "A copy of the customer database from the old website, made last spring, sits in the site's public download folder. Anyone with its address can download it. No sign-in is asked for.",
          accept: { kind: ["exposed"], fix: ["remove"] },
          why: "No attack was needed: the data was simply left where anyone could take it. Take it off the website, and keep every copy private, behind a login. It has been open since last spring, so check the website's logs for who has downloaded it: that decides who must be told.",
          notes: {
            kind: {
              sqli: "Nobody needs to trick the database. The copy can just be downloaded.",
              access: "There is no sign-in to get past at all. The data was simply left exposed.",
              xss: "No script is involved. The copy sits open for download.",
            },
            fix: {
              hide: "Anyone with the address can already take it, and addresses get found. Take it off the website.",
              block: "Nothing is typed. The copy is simply open to download.",
              deny: "There is no sign-in to check at all. The copy comes off the website, and copies are kept private.",
            },
          },
        },
      ],
      stuck: {
        nudge: "Take each finding on its own. Did the typing change a database question, did a script run in someone's browser, did someone reach what is not theirs, or was data just left open?",
        hint: "One rewrote the search, one ran a script, two reached pages that were not theirs, and one is a copy anyone can download. Hiding a link fixes none of them.",
        why: "Most web flaws trust what came from the user, or leave the door open. Each has a structural fix: keep data apart from commands, escape what is shown, check on the server, and do not expose data at all.",
        answer: [
          "Finding 1: SQL injection. Parameterised queries",
          "Finding 2: cross-site scripting. Escape review text when it is shown",
          "Finding 3: broken access control. The server checks the order belongs to the customer",
          "Finding 4: broken access control. The server refuses staff pages to non-staff accounts",
          "Finding 5: data left exposed. Take it off the website; keep copies private",
        ],
      },
    },
    {
      id: "script",
      kind: "chain",
      title: "Follow the review script",
      minutes: 7,
      summary: "The report goes on to say what a real attacker could do with the review flaw. Put it in order, then pick the change that stops it at the root.",
      orderLabel: "The review script \u00b7 first step at the top",
      steps: [
        { id: "post", label: "An attacker posts a review with a script hidden in it" },
        { id: "save", label: "The site saves the review exactly as it was typed" },
        { id: "open", label: "A signed-in customer opens that product page" },
        { id: "run", label: "The script runs in their browser, as if the shop had written it" },
        { id: "take", label: "It sends their session cookie to the attacker, who is now signed in as them" },
      ],
      start: ["run", "post", "take", "open", "save"],
      pick: {
        question: "Using the order above: which change stops this at the root?",
        noun: "change",
        cue: "pick the change that stops it at the root",
        wrongLine: "does not stop the script running",
        answer: "escape",
        options: [
          { id: "moderate", label: "Have staff read every review before it goes live", reason: "It helps, but a script can sit inside a review that reads normally, and a busy person misses one. If it gets through, it still runs." },
          { id: "signout", label: "Ask customers to sign out after every visit", reason: "The script runs while they are still signed in, so it can take the session before they leave. And most customers will not do it." },
          { id: "escape", label: "Escape review text, so a script shows as text", reason: "Right. Where the page shows the review, the script becomes plain characters. It never runs, so there is no cookie to steal." },
          { id: "https", label: "Add a stronger HTTPS certificate to the shop", reason: "HTTPS protects the journey between the customer and the shop. The script comes from the shop itself, inside the protected page." },
        ],
      },
      stuck: {
        nudge: "Start with the attacker, outside, writing a review. Nothing can run until the site has saved it and someone opens the page.",
        hint: "Posted, saved as typed, opened, run, then the cookie sent. For the change, look at the step where the script runs: what would make it plain text instead?",
        why: "The site showed a customer's words as code. Escaping on the way out treats them as data to display, so no script in a review can ever run.",
        answer: [
          "An attacker posts a review with a script hidden in it",
          "The site saves it exactly as typed",
          "A signed-in customer opens the product page",
          "The script runs in their browser",
          "It sends their session cookie to the attacker",
          "The change: escape review text, so a script shows as text",
        ],
      },
    },
    {
      id: "design",
      kind: "classify",
      title: "Check the rebuild plan",
      minutes: 8,
      summary: "Ravi's plan for the spring rebuild makes six decisions. For each, say whether it is sound or flawed, then the fix mindset it follows or breaks.",
      label: "Ravi's rebuild plan \u00b7 six decisions",
      itemHead: "Decision",
      fields: [
        {
          id: "verdict",
          label: "Sound or flawed?",
          name: "whether it is sound",
          miss: "Not quite. Ask: does this decision close a door, or leave one open?",
          options: [
            { id: "sound", label: "Sound", short: "Sound" },
            { id: "flawed", label: "Flawed", short: "Flawed" },
          ],
        },
        {
          id: "mindset",
          label: "The fix mindset",
          name: "the fix mindset",
          miss: "That mindset is about something else. Ask what this decision is really about: input, access, data, sign-in, updates or settings?",
          options: [
            { id: "input", label: "Never trust input: keep data apart from commands and code", short: "Never trust input" },
            { id: "access", label: "Enforce access on the server, and deny by default", short: "Server-side access" },
            { id: "data", label: "Protect data: nothing exposed that need not be", short: "Protect data" },
            { id: "auth", label: "Strong authentication, with MFA", short: "Strong authentication" },
            { id: "patch", label: "Keep the site's components patched", short: "Keep components patched" },
            { id: "config", label: "Configure securely: no defaults, no spare features", short: "Configure securely" },
          ],
        },
      ],
      items: [
        {
          id: "placeholders",
          label: "Every database question will use placeholders, with what customers type passed in separately",
          short: "the placeholders",
          sheet: "Placeholders for every database question",
          accept: { verdict: ["sound"], mindset: ["input"] },
          why: "That is the parameterised fix, built in from the start: nothing a customer types can change a database question.",
          notes: {
            verdict: { flawed: "This is the fix itself: what customers type is kept apart from the command." },
            mindset: {
              access: "It is not about who may open what. It is about what customers type reaching the database.",
              config: "It is not a setting left on. It is how database questions are built from what customers type.",
            },
          },
        },
        {
          id: "menus",
          label: "The staff page will be left out of every menu customers see",
          short: "leaving it out of the menus",
          sheet: "Staff page left out of the menus",
          accept: { verdict: ["flawed"], mindset: ["access"] },
          why: "A page left out of the menu still opens if someone types its address. The server must refuse it to anyone who is not staff.",
          notes: {
            verdict: { sound: "Out of the menu is not out of reach: anyone who types the address still gets in. It needs a check on the server." },
            mindset: {
              config: "It is about who may open the page, and that is decided on the server.",
              auth: "Signing in is not the gap. The page must refuse every account that is not staff.",
            },
          },
        },
        {
          id: "phonecode",
          label: "Staff will sign in to the staff page with a password and a code from their phone",
          short: "the phone code",
          sheet: "Password plus phone code for staff",
          accept: { verdict: ["sound"], mindset: ["auth"] },
          why: "A stolen staff password alone no longer opens the page that changes prices and gives refunds.",
          notes: {
            verdict: { flawed: "A second factor means a stolen password alone is not enough. That closes a door." },
            mindset: {
              access: "It is about proving who is signing in, which is authentication.",
              data: "It is about the sign-in itself: proving who someone is.",
            },
          },
        },
        {
          id: "addons",
          label: "The shop's add-ons will be updated as soon as their makers release a fix",
          short: "updating the add-ons",
          sheet: "Add-ons updated as fixes come out",
          accept: { verdict: ["sound"], mindset: ["patch"] },
          why: "Components with known flaws are on the Top 10. Updating when a fix comes out closes them before attackers use them.",
          notes: {
            verdict: { flawed: "Updating as fixes come out closes known flaws quickly. That is sound." },
            mindset: {
              config: "It is not about settings. It is about updating the parts the site is built from.",
              input: "It is about the site's parts, not what customers type.",
            },
          },
        },
        {
          id: "testpages",
          label: "Ravi's test pages and the default admin account will stay switched on, in case they are needed",
          short: "the test pages",
          sheet: "Test pages and default admin left on",
          accept: { verdict: ["flawed"], mindset: ["config"] },
          why: "Defaults and spare features are doors nobody watches. Switch off what is not needed, and remove the default account.",
          notes: {
            verdict: { sound: "\"In case\" is how forgotten doors are left open. Spare pages and default accounts come off." },
            mindset: {
              access: "The problem is what is left switched on at all. Configure securely: no defaults, no spare features.",
              auth: "A default account is a setting left as it came. Remove it.",
            },
          },
        },
        {
          id: "nightly",
          label: "Each night, a copy of the customer database will be saved to the website's download folder, so it is easy to find",
          short: "the nightly copy",
          sheet: "Nightly database copy in the download folder",
          accept: { verdict: ["flawed"], mindset: ["data"] },
          why: "That would leave a downloadable copy of every customer on the website, every night. Copies are kept private, behind a login.",
          notes: {
            verdict: { sound: "Easy to find for Pebblewick means easy to find for anyone. Copies never go in a public folder." },
            mindset: {
              config: "It is about where the customers' data is kept, and who can take it: protect data.",
              access: "There is no sign-in on the download folder at all. The data must not be there.",
            },
          },
        },
      ],
      stuck: {
        nudge: "For each decision ask: if an attacker read Ravi's plan, would this one help them or stop them?",
        hint: "Three decisions close doors: placeholders, a phone code and updating add-ons. Three leave doors open: a page that is only out of the menu, defaults left on, and a copy in a public folder.",
        why: "The Top 10 comes down to a few fix mindsets. Building them into the rebuild, by design, is far cheaper than finding the flaws on a live site.",
        answer: [
          "Placeholders: sound. Never trust input",
          "Leaving it out of the menus: flawed. Enforce access on the server",
          "The phone code: sound. Strong authentication",
          "Updating the add-ons: sound. Keep components patched",
          "The test pages: flawed. Configure securely",
          "The nightly copy: flawed. Protect data",
        ],
      },
    },
    {
      id: "write",
      kind: "write",
      title: "Write it for the owner",
      minutes: 5,
      summary: "Your answers become a one-page web security review. You write the two-sentence opening in plain English, then compare it with a model answer.",
      prompt: "Write the two-sentence opening of your review for the owner: the most serious problem in plain English, and what to do first.",
      placeholder: "The most serious problem is...",
      minWords: 20,
      mention: {
        anyOf: ["search", "review", "script", "order", "staff page", "admin", "database", "copy", "download", "customer", "ravi", "rebuild", "address", "injection", "parameter", "placeholder", "escape", "server", "sign-in", "sign in", "login"],
        hint: "name the problem in Pebblewick's own terms: such as the database copy, the search box or the order pages",
      },
      model: "The most serious problem is that anyone can take our whole customer list: last spring's database copy sits in a public download folder, and the search box can be made to list every customer. Today we take that copy off the website, check the logs for anyone who has downloaded it, and decide whether the ICO and our customers must be told; this week Ravi switches the search to parameterised queries and makes the server check that every order belongs to the customer asking.",
      checks: [
        { id: "top", label: "Names the database copy, the search box or the order pages as the most serious problem", anyOf: ["copy", "database", "download", "search", "order"] },
        { id: "first", label: "Says what to do first", anyOf: ["take", "remove", "parameter", "placeholder", "check", "server", "escape", "today", "this week"] },
        { id: "tell", label: "Says to check who downloaded the copy, or whether the ICO and customers must be told", match: [/\bico\b|information commissioner|\blogs?\b|\bwho (has |have |had |might have |may have |else )?(already )?(downloaded|took|taken|copied)\b|\b(whether|if) (anyone|anybody|someone|somebody)\b[^.]{0,20}\b(downloaded|took|taken|copied)\b|\b(tell|told|telling|warn\w*|inform\w*|notif\w*|contact(ing)?)\b[^.]{0,50}\b(customers?|people)\b|\b(customers?|people)\b[^.]{0,30}\b(told|warned|informed)\b|\blet\b[^.]{0,40}\b(customers?|people)\b[^.]{0,20}\bknow\b/] },
        { id: "next", label: "Mentions another finding: the reviews, the staff page or the order pages", anyOf: ["review", "script", "staff", "admin", "order"] },
      ],
      stuck: {
        nudge: "Write it for someone who has never heard of SQL. What could a stranger take today, and what changes this week?",
        hint: "Lead with the customer data anyone can take: the copy in the download folder and the search box. Then say what comes off the website today, who might have to be told, and what Ravi fixes this week.",
        why: "An owner reads the first two sentences and decides. The problem that exposes every customer, and the first actions, belong in them, in plain words.",
        answer: [
          "The most serious problem is that anyone can take our whole customer list: last spring's database copy sits in a public download folder, and the search box can be made to list every customer.",
          "Today we take that copy off the website, check the logs for anyone who has downloaded it, and decide whether the ICO and our customers must be told; this week Ravi switches the search to parameterised queries and makes the server check that every order belongs to the customer asking.",
        ],
      },
    },
  ],
  reflectionMinutes: 5,
  reflection: [
    {
      id: "q1",
      topic: { id: "m9t1", title: "How websites talk to databases" },
      question: "In task 1 you marked the hidden price field untrusted, though customers never see it. Why?",
      options: [
        { id: "a", label: "Prices change too often for a stored one to be relied on", reason: "How often prices change is not the point. The risk is who can change the value the site gets back." },
        { id: "b", label: "Hidden is not locked: the browser sends it, and it can be changed", reason: "Right. Anything that travels from the browser can be edited first. The price must come from the shop's own list." },
        { id: "c", label: "Only the database reads hidden fields, so nothing ever checks them", reason: "The site reads it too. Whoever reads it, the value came from the browser, so it cannot be trusted." },
        { id: "d", label: "Ravi may have typed the wrong price into the page when he built it", reason: "That would be our own mistake, not an attack. The danger is the customer changing it before it is sent." },
      ],
      answer: "b",
    },
    {
      id: "q2",
      topic: { id: "m9t2", title: "SQL injection: empty a database" },
      question: "Why do parameterised queries fix the search box for good, where blocking certain characters would not?",
      options: [
        { id: "a", label: "They make every search run faster, so an attack times out", reason: "Speed has nothing to do with it. Placeholders change how the question is built, not how fast it runs." },
        { id: "b", label: "They hide the database's name from anyone using the search", reason: "Hiding names stops nothing. The fix is that typed words can never become part of the command." },
        { id: "c", label: "They scramble the search words before the database reads them", reason: "Nothing is scrambled. The words arrive as plain data, kept apart from the command." },
        { id: "d", label: "What is typed reaches the database as data, never as command", reason: "Right. It is structural: there is no wording that gets round it, unlike a filter that someone can find a way past." },
      ],
      answer: "d",
    },
    {
      id: "q3",
      topic: { id: "m9t3", title: "Cross-site scripting (XSS)" },
      question: "The review script ran in customers' browsers, not on the shop's server. Why does that make it dangerous?",
      options: [
        { id: "a", label: "Browsers trust the shop, so the script acts as the signed-in customer", reason: "Right. The script carries the shop's trust, so it can take the customer's session and act as them." },
        { id: "b", label: "It can rewrite the shop's database from inside a customer's browser", reason: "Its prize is the customer's session, not the database. The database flaw was the search box." },
        { id: "c", label: "Antivirus cannot see anything a website does in a customer's browser", reason: "Whatever antivirus sees, the problem is the shop showing a script as code. The fix is on the shop's side: escaping." },
        { id: "d", label: "It only works on customers who reuse the same password everywhere", reason: "It needs no password at all. It rides on the session the customer already has." },
      ],
      answer: "a",
    },
    {
      id: "q4",
      topic: { id: "m9t4", title: "Broken access control" },
      question: "The order pages already asked customers to sign in. Why was that not enough?",
      options: [
        { id: "a", label: "The sign-in page itself asked for no code from a phone", reason: "A second factor protects the sign-in. The gap came after it: nothing checked whose order it was." },
        { id: "b", label: "Order numbers that count up should never appear in an address", reason: "The number is not the flaw. Hidden or guessable, nothing checked the order belonged to the customer." },
        { id: "c", label: "Signing in proves who you are, not that the order is yours", reason: "Right. Signed in is not the same as allowed. The server must check this order belongs to this customer, every time." },
        { id: "d", label: "The browser should have hidden other customers' orders", reason: "Anything the browser decides, the customer can change. The check has to happen on the server." },
      ],
      answer: "c",
    },
    {
      id: "q5",
      topic: { id: "m9t5", title: "The OWASP Top 10 & the fix mindset" },
      question: "Why is it better to fix these flaws in Ravi's rebuild plan now, before the new site goes live?",
      options: [
        { id: "a", label: "Testers are not allowed to look at a site once it is live", reason: "Testing a live site is normal, with permission. The point is that flaws designed out never have to be found." },
        { id: "b", label: "Built in from the start, the flaws never reach customers at all", reason: "Right. Secure by design is cheaper and safer than finding and fixing flaws on a live site." },
        { id: "c", label: "The OWASP Top 10 only covers sites that are still being built", reason: "The Top 10 covers every web application, live or not. It is a shared map of the worst risks." },
        { id: "d", label: "A live site has to be rebuilt from scratch to change any of it", reason: "Live sites are changed all the time. Fixing late is slower and costlier, and customers are exposed meanwhile." },
      ],
      answer: "b",
    },
  ],
  deliverable: {
    title: "Pebblewick Pet Supplies: what the test found",
    subtitle: "For the owner \u00b7 practice exercise \u00b7 Cyber Pro Module 9 Extension",
    fileName: "pebblewick-web-review",
    heading: "A one-page web security review, written by you",
    tables: [
      { from: "report", heading: "What the tester found, and the fix" },
      { from: "design", heading: "Ravi's rebuild plan, checked" },
    ],
    sections: [
      {
        heading: "The database copy: who took it, and who we tell",
        lines: [
          "It has been open to anyone since last spring. Keep the website's logs, and check them for who has downloaded it.",
          "The ICO: check today whether it must be told. The limit is 72 hours from finding out; if that has passed, report it anyway and say why. If the logs cannot rule a download out, treat the copy as taken.",
          "The customers in it: if the risk to them is high, tell them without delay.",
        ],
      },
    ],
    opening: "write",
    topCheck: "top",
    topNote: {
      met: "Your opening names the same most serious problem as the model answer: customer data that anyone can take, through the database copy, the search box or the order pages.",
      missed: "The model answer leads with customer data anyone can take: the database copy in the download folder and the search box. Compare your opening with it.",
    },
    notes: [
      "Never trust what came from the user: keep it apart from commands, and escape it on the page.",
      "Check access on the server, on every request, for this exact item; deny by default.",
      "Never leave data where anyone can take it: copies stay private, behind a login.",
    ],
  },
  doneLine: "It is another piece of evidence for the portfolio you assemble in Module 21.",
};

export default module09Extension;
