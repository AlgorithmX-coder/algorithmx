import type { ExtensionManifest } from "./types";

/* Module 17 Extension: "Before the supplier review". Nothing new is taught:
 * all five Module 17 topics (risk management and governance; the
 * frameworks, and where law fits; policies, standards, procedures and
 * controls; third-party risk; audits and evidence) are used at once on one
 * commercial laundry getting ready for its biggest customer's supplier
 * review. Calderwick Laundry is made up. The learner sorts the paperwork,
 * weighs and treats the risks, and judges what counts as proof; nothing is
 * tested or attacked.
 *
 * Fact table (every task, hint, reflection reason and the debrief draws only
 * on these, all of which are on screen):
 * - Calderwick Laundry: washes bed linen and towels for 14 hotels; 38
 *   staff, one site with an office.
 * - The hotel group owns 9 of those hotels. Before it renews the contract in
 *   the spring, its supplier review asks for three things: a Cyber
 *   Essentials certificate, how Calderwick meets UK GDPR for guests' names on
 *   laundry tickets, and evidence that Calderwick's controls really work.
 * - The office: 6 PCs and the cloud order system the hotels book
 *   collections on. The order system has a customer portal that can send
 *   each hotel its invoices.
 * - The IT company: a well-known name in the town; looks after the PCs with
 *   admin remote access to every PC that is always switched on.
 * - The payroll bureau: runs pay, so holds staff bank details. Its contract
 *   says nothing about security or about telling Calderwick of a breach.
 * - Invoices: each month the office sends each hotel a link from a free
 *   file-sharing site, with laundry tickets attached that list guests'
 *   names and room numbers. Nobody has checked the site; no contract covers
 *   it.
 * - The label-printing PC, in dispatch: Windows so old it gets no updates;
 *   not on the network; holds only the day's van labels.
 * - Backups: the order data every night. No restore test has ever been
 *   recorded.
 * - The paperwork folder (task 1) and what could be sent as proof (task 4)
 *   are listed in the tasks themselves. */

const module17Extension: ExtensionManifest = {
  module: 17,
  unit: "module-17-ext",
  title: "Before the supplier review",
  rowTitle: "Extension: before the supplier review",
  rowSummary: "Get a small laundry ready for its biggest customer's supplier review: sort its paperwork, write and place four risks, treat each one, judge what counts as proof, and write a one-page review summary. Harder than the labs, and yours to keep.",
  minutes: 40,
  intro: "Module 17 opened Act 4 with governance, risk and compliance: risk management and who owns it, the frameworks and where law fits, policies, standards and controls, third-party risk, and audits and evidence. Here you use all of it for one small laundry, before its biggest customer decides whether to renew.",
  brief: {
    from: "From the owner",
    initials: "OW",
    quote: "\"The hotel group is our biggest customer, and they want to see our security before they renew in the spring. I have a folder of policies, but I do not know if that is what they mean. Can you give me one page: where we stand, what we fix first, and what we send them?\"",
    note: "Calderwick Laundry is a made-up laundry of 38 people, built for this exercise, and so is the hotel group. Everything happens on paper and in your browser: you read the notes and make the calls, you do not test or attack anything.",
  },
  notes: {
    file: "calderwick-review.txt \u00b7 your notes",
    place: "Calderwick Laundry",
    items: [
      { lead: "The company", text: "washes bed linen and towels for 14 hotels: 38 staff, one site with an office." },
      { lead: "The hotel group", text: "owns 9 of those hotels. Before it renews in the spring, its supplier review asks for a Cyber Essentials certificate, how Calderwick meets UK GDPR for guests' names on laundry tickets, and evidence that the controls really work." },
      { lead: "The office", text: "has 6 PCs and the cloud order system the hotels book collections on. The order system has a customer portal that can send each hotel its invoices." },
      { lead: "The IT company", text: "is a well-known name in the town. It looks after the PCs, with admin remote access to every PC that is always switched on." },
      { lead: "The payroll bureau", text: "runs pay, so it holds staff bank details. Its contract says nothing about security, or about telling Calderwick of a breach." },
      { lead: "Invoices", text: "go out each month as a link from a free file-sharing site, with laundry tickets attached that list guests' names and room numbers. Nobody has checked the site, and no contract covers it." },
      { lead: "The label-printing PC", text: "in dispatch runs Windows so old it gets no updates. It is not on the network, and holds only the day's van labels." },
      { lead: "Backups", text: "of the order data run every night. No restore test has ever been recorded." },
    ],
  },
  tasks: [
    {
      id: "paper",
      kind: "classify",
      title: "Sort the paperwork",
      minutes: 7,
      summary: "Six things from the office folder and the IT company's settings. For each, say whether it is a policy, a standard, a procedure or a control.",
      label: "The office folder \u00b7 six items",
      itemHead: "Item",
      fields: [
        {
          id: "level",
          label: "What it is",
          name: "what it is",
          miss: "Not quite. Ask: does it state an intention, set a rule you could measure, list the steps, or actually do the protecting?",
          options: [
            { id: "policy", label: "Policy: the intention", short: "Policy" },
            { id: "standard", label: "Standard: a specific, measurable rule", short: "Standard" },
            { id: "procedure", label: "Procedure: the steps to follow", short: "Procedure" },
            { id: "control", label: "Control: the safeguard itself", short: "Control" },
          ],
        },
      ],
      items: [
        {
          id: "intent",
          label: "Information security policy, signed by the owner: \"We protect our customers' and our staff's information.\"",
          short: "the signed policy",
          sheet: "Signed information security policy",
          accept: { level: ["policy"] },
          why: "It says what Calderwick intends, at a high level, and nothing you could measure. That is a policy.",
          notes: {
            level: {
              standard: "There is nothing in it you could measure, such as a length or a time. It states an intention.",
              procedure: "It lists no steps. It says what Calderwick means to do, not how.",
              control: "Signing it protects nothing by itself. It states an intention that controls must deliver.",
            },
          },
        },
        {
          id: "pwrule",
          label: "Password rule: at least 12 characters, and MFA on every email account",
          short: "the password rule",
          sheet: "Password rule: 12 characters and MFA",
          accept: { level: ["standard"] },
          why: "A specific rule you can check against: 12 characters, MFA on every email account. That is a standard.",
          notes: {
            level: {
              policy: "It is more than an intention: it sets numbers you could check. That makes it a standard.",
              procedure: "It sets the rule but gives no steps for meeting it.",
              control: "The rule requires MFA; it does not switch MFA on. The setting that enforces it is the control.",
            },
          },
        },
        {
          id: "starter",
          label: "New starter checklist: create the account, add MFA, then sign the policy, in that order",
          short: "the new starter checklist",
          sheet: "New starter checklist",
          accept: { level: ["procedure"] },
          why: "Steps, in order, for doing something securely. That is a procedure.",
          notes: {
            level: {
              policy: "It is not a statement of intent: it is a list of steps to follow.",
              standard: "It sets no measurable rule of its own; it lists the steps, in order.",
              control: "The checklist is followed by people; it is the steps, not the safeguard.",
            },
          },
        },
        {
          id: "mfaset",
          label: "MFA switched on in the email system, and enforced for every account",
          short: "the MFA setting",
          sheet: "MFA enforced in the email system",
          accept: { level: ["control"] },
          why: "This is the thing actually doing the protecting: nobody can sign in without the second factor. That is a control.",
          notes: {
            level: {
              policy: "It states no intention. It is the working setting that enforces MFA.",
              standard: "The rule asking for MFA is the standard. This is the setting that delivers it.",
              procedure: "It is not steps for a person to follow. It works by itself, for every account.",
            },
          },
        },
        {
          id: "lock",
          label: "Every PC locks itself after five minutes, set centrally by the IT company",
          short: "the screen lock",
          sheet: "Screen lock after five minutes",
          accept: { level: ["control"] },
          why: "A setting that actually locks every PC, whether or not anyone remembers to. That is a control.",
          notes: {
            level: {
              policy: "It states no intention. It is a setting that locks the PCs.",
              standard: "A rule saying \"lock after five minutes\" would be the standard. This is the setting that does it.",
              procedure: "Nobody has to follow any steps: the PCs lock themselves.",
            },
          },
        },
        {
          id: "bkrule",
          label: "Backup rule: back up the order data every night, and test a restore every quarter",
          short: "the backup rule",
          sheet: "Backup rule: nightly, restore tested quarterly",
          accept: { level: ["standard"] },
          why: "A specific rule with times you can check: every night, every quarter. That is a standard. Whether it is followed is another matter.",
          notes: {
            level: {
              policy: "It is more specific than an intention: it sets times you could check. That makes it a standard.",
              procedure: "It sets how often, not the steps for doing a backup or a restore.",
              control: "A rule on paper backs nothing up. The backup itself is the control, and the notes say no restore test has been recorded.",
            },
          },
        },
      ],
      stuck: {
        nudge: "For each item ask: is it an intention, a rule you could measure, a list of steps, or the thing that actually protects?",
        hint: "Two items are controls: settings that work by themselves. Two are standards with numbers in them. There is one policy and one procedure.",
        why: "Policy states the intention, a standard sets a measurable rule, a procedure gives the steps, and the control is the safeguard actually doing the protecting.",
        answer: [
          "Signed information security policy: policy",
          "Password rule, 12 characters and MFA: standard",
          "New starter checklist: procedure",
          "MFA enforced in the email system: control",
          "Screen lock after five minutes: control",
          "Backup rule, nightly with a quarterly restore test: standard",
        ],
      },
    },
    {
      id: "risks",
      kind: "register",
      title: "Write and place the risks",
      minutes: 9,
      summary: "Four things could go wrong. For each, pick the weakness it uses and what it would reach, then place it on the grid. Your top-right risk is the one Calderwick deals with first.",
      words: {
        compose: "Write each risk \u00b7 threat + weakness + what it reaches",
        misfit: "That does not fit this threat. Check the notes: what does it use, and what would it reach?",
        needs: "a weakness, what it reaches and a square on the grid",
      },
      slots: [
        {
          id: "weak",
          label: "The weakness",
          options: [
            { id: "always", label: "Always-on admin access to every PC", phrase: "always-on admin access" },
            { id: "freesite", label: "Invoices on an unchecked free site", phrase: "an unchecked free site" },
            { id: "noterms", label: "A contract with no security terms", phrase: "no security terms" },
            { id: "oldwin", label: "Windows too old for updates", phrase: "no updates" },
          ],
        },
        {
          id: "reach",
          label: "What it reaches",
          options: [
            { id: "everything", label: "Every office PC and the order system", phrase: "every PC and the order system" },
            { id: "guests", label: "Guests' names and room numbers", phrase: "guests' names and room numbers" },
            { id: "pay", label: "Staff bank details and pay", phrase: "staff bank details" },
            { id: "labels", label: "The day's van labels", phrase: "the day's van labels" },
          ],
        },
      ],
      sentence: "{lead}: {weak}, reaching {reach}.",
      items: [
        {
          id: "r1",
          code: "R1",
          lead: "The IT company broken into",
          accept: { weak: ["always"], reach: ["everything"] },
          place: { x: 1, y: 2 },
          top: true,
          misfit: "Check the notes on the IT company: what access does it have, and to what?",
          why: "Possible: IT companies are targeted because one break-in reaches all their customers. High: always-on admin access to every PC reaches the whole office and the order system. This is the top risk.",
        },
        {
          id: "r2",
          code: "R2",
          lead: "A forwarded invoice link",
          accept: { weak: ["freesite"], reach: ["guests"] },
          place: { x: 2, y: 1 },
          misfit: "Check the notes on invoices: where do they go out from, and what is attached?",
          why: "Likely: links get forwarded, and anyone holding one can open the files. Medium: guests' names and room numbers are personal data, though not bank details or passwords.",
        },
        {
          id: "r3",
          code: "R3",
          lead: "The payroll bureau breached",
          accept: { weak: ["noterms"], reach: ["pay"] },
          place: { x: 1, y: 1 },
          misfit: "Check the notes on the payroll bureau: what does its contract say, and what does it hold?",
          why: "Possible: the contract says nothing about how the bureau protects the data, so nobody knows. Medium: staff bank details would be exposed, but the bureau has no way into Calderwick's own PCs or orders.",
        },
        {
          id: "r4",
          code: "R4",
          lead: "Malware on the label PC",
          accept: { weak: ["oldwin"], reach: ["labels"] },
          place: { x: 0, y: 0 },
          misfit: "Check the notes on the label-printing PC: what is weak about it, and what does it hold?",
          why: "Unlikely: it is not on the network, so malware has no easy way to reach it. Low: it holds only the day's van labels.",
        },
      ],
      grid: { x: ["Unlikely", "Possible", "Likely"], y: ["Low", "Medium", "High"], xAxis: "how likely it is", yAxis: "how much it would hurt" },
      stuck: {
        nudge: "Each threat matches one weakness and one thing it reaches, all in the notes. For the grid, ask how easily it could happen, then how much of Calderwick it would touch.",
        hint: "The IT company's access reaches the most: every PC and the order system. Invoice links are the likeliest, because links get forwarded. The label PC is offline and holds only labels.",
        why: "Your suppliers' risk is your risk: a supplier with wide access is a route in. Weighing likelihood and impact shows which risk to treat first.",
        answer: [
          "R1: the IT company, always-on admin access, every PC and the order system: possible, high (the top risk)",
          "R2: a forwarded link, invoices on an unchecked free site, guests' names and room numbers: likely, medium",
          "R3: the payroll bureau, no security terms, staff bank details: possible, medium",
          "R4: malware, Windows too old for updates, the day's van labels: unlikely, low",
        ],
      },
    },
    {
      id: "treat",
      kind: "treat",
      title: "Treat each risk",
      minutes: 8,
      summary: "Pick reduce, transfer, avoid or accept for each risk, then choose controls and tag them preventive, detective or corrective. A risk you accept still needs the control that keeps it small. The check: your top two risks each need more than one layer.",
      from: "risks",
      /* The two highest risks on the learner's own grid in task 2 need two layers each. */
      top: { count: 2, layers: 2 },
      treatments: [
        { id: "reduce", label: "Reduce", note: "Reduce means making the risk smaller with controls." },
        { id: "transfer", label: "Transfer", note: "Transfer moves the cost to someone else, such as an insurer. It pays out afterwards; it does not stop anything happening." },
        { id: "avoid", label: "Avoid", note: "Avoid means stopping the activity that causes the risk altogether." },
        { id: "accept", label: "Accept", note: "Accept means knowingly living with the risk as it is: nothing new is added, but what keeps it small today stays in place and is checked." },
      ],
      items: [
        {
          id: "r1",
          accept: ["reduce"],
          notes: {
            transfer: "Insurance would pay out afterwards. The always-on access would still be there to be used.",
            avoid: "Calderwick needs the IT company to look after its PCs. The access can be cut down instead.",
            accept: "Always-on admin access to every PC is the biggest risk here, and it can be cut down cheaply.",
          },
          minLayers: 1,
          controls: [
            { id: "booked", label: "Switch the IT company's access on only for a booked job, and off afterwards", kind: "preventive", fits: true, action: "Access only for a booked job" },
            { id: "mfa", label: "Require MFA on the IT company's remote-access account", kind: "preventive", fits: true, action: "MFA on the IT company's account" },
            { id: "alert", label: "Alert the owner whenever that account signs in outside a booked job", kind: "detective", fits: true, action: "Alert on sign-ins outside a booked job" },
            { id: "name", label: "Rely on the IT company's good name in the town", kind: "preventive", fits: false, note: "A good name is not evidence of good security, and the access stays always on to every PC." },
          ],
        },
        {
          id: "r2",
          accept: ["avoid"],
          notes: {
            reduce: "Nobody has checked the site and no contract covers it, and the order system's portal can already send invoices. Stop using the site.",
            transfer: "Insurance would pay afterwards, but guests' names would still be out, and the UK GDPR duty stays with Calderwick.",
            accept: "Guests' names and room numbers are personal data, on a site nobody has checked. This cannot simply be lived with.",
          },
          minLayers: 1,
          controls: [
            { id: "portal", label: "Send invoices only through the order system's customer portal", kind: "preventive", fits: true, action: "Invoices through the order system only" },
            { id: "delete", label: "Delete the invoices and tickets already on the free site", kind: "corrective", fits: true, action: "Delete what is already shared" },
            { id: "monthly", label: "Check each month that nobody has gone back to the free site", kind: "detective", fits: true, action: "Check monthly the site is not used" },
            { id: "pwlink", label: "Put a password on each shared link and carry on using the site", kind: "preventive", fits: false, note: "That keeps guests' details on a site nobody has checked and no contract covers. The treatment is to stop using it." },
          ],
        },
        {
          id: "r3",
          accept: ["reduce"],
          notes: {
            transfer: "A contract can move some of the cost, but staff bank details would still be exposed. Make the risk smaller first.",
            avoid: "Calderwick needs a payroll bureau to pay its staff. Check it and contract it properly instead.",
            accept: "Staff bank details under a contract with no security terms at all is too much to live with, and checks cost little.",
          },
          minLayers: 1,
          controls: [
            { id: "check", label: "Ask the bureau for its security answers and certificate before the contract renews", kind: "preventive", fits: true, action: "Check the bureau before renewing" },
            { id: "terms", label: "Add security requirements to the bureau's contract", kind: "preventive", fits: true, action: "Security terms in the contract" },
            { id: "notify", label: "Add a duty to tell Calderwick of any breach within 24 hours", kind: "detective", fits: true, action: "A duty to report any breach in 24 hours" },
            { id: "admin", label: "Give the bureau the office admin password so it can fix payroll problems itself", kind: "preventive", fits: false, note: "That is the opposite of least privilege: the bureau needs staff pay details, not the run of the office." },
          ],
        },
        {
          id: "r4",
          accept: ["accept"],
          notes: {
            reduce: "It is already off the network and holds only the day's van labels. Living with it knowingly is the proportionate call.",
            transfer: "Insurance would pay out for very little here: the most it holds is the day's van labels.",
            avoid: "Stopping means no van labels. Keeping it offline, as it is, is enough.",
          },
          minLayers: 1,
          controls: [
            { id: "offline", label: "Keep it off the network and use it only for van labels, as today", kind: "preventive", fits: true, action: "Keep it offline, labels only" },
            { id: "yearly", label: "Check at each yearly review that it is still offline and only prints labels", kind: "detective", fits: true, action: "Check it at each yearly review" },
            { id: "join", label: "Connect it to the office network so the IT company can look after it", kind: "preventive", fits: false, note: "It can get no updates, so joining the network only gives malware a way to reach it." },
          ],
        },
      ],
      stuck: {
        nudge: "For each risk ask: can Calderwick stop doing the thing, does it need to keep doing it, and is the risk small enough to live with?",
        hint: "Calderwick needs the IT company and the bureau, so cut their risk down. The free site can simply stop being used. The label PC is offline and holds only labels. A good name, a link password, an admin password and joining the network fit nothing.",
        why: "Each treatment is legitimate if it is chosen knowingly: reduce what you need to keep, avoid what you can stop, and accept only what has been weighed and is small.",
        answer: [
          "R1, the IT company: reduce. Access only for a booked job, MFA on its account, alert on other sign-ins",
          "R2, invoice links: avoid. Send through the order system, delete what is shared, check monthly",
          "R3, the payroll bureau: reduce. Check it before renewing, security terms, a duty to report a breach",
          "R4, the label PC: accept. Keep it offline, check it each year",
        ],
      },
    },
    {
      id: "proof",
      kind: "classify",
      title: "Choose what counts as proof",
      minutes: 6,
      summary: "The hotel group asks for evidence that the controls really work. Six things Calderwick could send: for each, say whether it is evidence, and why.",
      label: "What Calderwick could send \u00b7 six things",
      itemHead: "What could be sent",
      fields: [
        {
          id: "verdict",
          label: "Evidence, and why?",
          name: "whether it is evidence",
          miss: "Not quite. Ask: could someone independent examine it and see the control working, or the work being done?",
          options: [
            { id: "shows", label: "Evidence: it shows the control working", short: "Evidence: shows it working" },
            { id: "record", label: "Evidence: a dated record of it being done", short: "Evidence: a dated record" },
            { id: "paper", label: "Not evidence: it is only on paper", short: "Not evidence: only on paper" },
            { id: "promise", label: "Not evidence: a promise for later", short: "Not evidence: a promise" },
            { id: "sayso", label: "Not evidence: only someone's say-so", short: "Not evidence: say-so" },
          ],
        },
      ],
      items: [
        {
          id: "mfashot",
          label: "A screenshot of the email system's settings, taken last week, showing MFA enforced on all 22 accounts",
          short: "the MFA screenshot",
          sheet: "Screenshot: MFA enforced on all 22 accounts",
          accept: { verdict: ["shows"] },
          why: "A dated view of the setting itself, which anyone can examine: it shows the control enforced on every account.",
          notes: {
            verdict: {
              record: "It is dated, but it does more than record a task: it shows the setting itself, enforced.",
              paper: "It is not a policy or a rule. It shows the real setting.",
              promise: "It shows what is switched on now, not a plan for later.",
              sayso: "Nobody has to be believed: the setting is there to see.",
            },
          },
        },
        {
          id: "updates",
          label: "The IT company's monthly report listing every office PC and the date its updates went on",
          short: "the updates report",
          sheet: "Monthly report: updates on every PC",
          accept: { verdict: ["shows"] },
          why: "A tool's report, PC by PC, shows updates actually going on. That is the control working.",
          notes: {
            verdict: {
              record: "It has dates, but it is a tool's report of the control running on every PC, not a record of a one-off task.",
              paper: "It is not a rule saying updates should go on: it shows that they did.",
              promise: "It reports what happened last month, not what will.",
              sayso: "It comes from the tool, PC by PC, not from someone's word.",
            },
          },
        },
        {
          id: "starters",
          label: "The new starter checklists for May's two starters, each signed and dated, with MFA ticked",
          short: "May's checklists",
          sheet: "May's new starter checklists, signed and dated",
          accept: { verdict: ["record"] },
          why: "Signed, dated records that the procedure was followed for each starter. An auditor can examine them.",
          notes: {
            verdict: {
              shows: "They show the steps being followed, not the setting itself working. That makes them a dated record.",
              paper: "Blank, the checklist would be paper only. Filled in, signed and dated, it records the work being done.",
              promise: "They record what was done in May, not a plan.",
              sayso: "They are signed and dated records, not someone's word.",
            },
          },
        },
        {
          id: "bkrule",
          label: "The backup rule itself, which says a restore is tested every quarter",
          short: "the backup rule",
          sheet: "The backup rule on its own",
          accept: { verdict: ["paper"] },
          why: "A rule says what should happen. The notes say no restore test has ever been recorded, so this is the policy on paper trap.",
          notes: {
            verdict: {
              shows: "It shows what should happen, not that it does. No restore test has ever been recorded.",
              record: "There is no record here: no restore test has ever been recorded.",
              promise: "It is not a promise about next month. It is a rule, and nothing shows it being followed.",
              sayso: "It is written down, not just said, but it is still only on paper.",
            },
          },
        },
        {
          id: "encrypt",
          label: "An email from the IT company promising to switch on disk encryption next month",
          short: "the encryption email",
          sheet: "Email: encryption next month",
          accept: { verdict: ["promise"] },
          why: "A plan to switch it on later is not evidence that anything works now.",
          notes: {
            verdict: {
              shows: "Nothing is switched on yet: it is about next month.",
              record: "It records a plan, not anything done.",
              paper: "Closer, but it is not a rule or a policy: it is a promise for later.",
              sayso: "It is in writing from the IT company, but what it says is a promise for later.",
            },
          },
        },
        {
          id: "owner",
          label: "The owner's word that no member of staff ever shares a password",
          short: "the owner's word",
          sheet: "The owner's word on passwords",
          accept: { verdict: ["sayso"] },
          why: "A verbal assurance is exactly what \"prove it\" refuses to accept. There is nothing to examine.",
          notes: {
            verdict: {
              shows: "Nothing here shows anything: there is only the owner's word.",
              record: "There is no record: just an assurance.",
              paper: "Nothing is written down: it is only said.",
              promise: "It is not about later: it is an assurance about now, with nothing behind it.",
            },
          },
        },
      ],
      stuck: {
        nudge: "Imagine handing each one to an auditor you have never met. Could they examine it and see something working, or done?",
        hint: "Two show the control working, one is a dated record, and three are not evidence: one rule on paper, one promise and one assurance.",
        why: "Good evidence is concrete and examinable: settings, tool reports, dated records. Verbal assurance, promises and unfollowed rules do not count: prove it, do not say it.",
        answer: [
          "MFA screenshot: evidence, it shows the control working",
          "Monthly updates report: evidence, it shows the control working",
          "May's new starter checklists: evidence, a dated record",
          "The backup rule on its own: not evidence, only on paper",
          "The encryption email: not evidence, a promise",
          "The owner's word: not evidence, say-so",
        ],
      },
    },
    {
      id: "write",
      kind: "write",
      title: "Write it for the owner",
      minutes: 5,
      summary: "Your answers become a one-page review summary. You write the two-sentence opening in plain English, then compare it with a model answer.",
      prompt: "Write the two-sentence opening of your one-pager for the owner: the biggest risk and its first fix, and what Calderwick sends the hotel group as proof.",
      placeholder: "Our biggest risk is...",
      minWords: 20,
      mention: {
        anyOf: ["it company", "admin", "remote", "access", "invoice", "file-sharing", "file sharing", "payroll", "bureau", "label", "mfa", "hotel", "calderwick", "evidence", "backup"],
        hint: "name something from Calderwick's own situation: such as the IT company's access, the invoices or the hotel group",
      },
      model: "Our biggest risk is the IT company's always-on admin access to every PC, so from now on its access is switched on only for a booked job, with MFA. We will stop sending invoices through the free file-sharing site, and send the hotel group evidence that our controls work, such as the dated MFA settings, not just our policies.",
      checks: [
        { id: "top", label: "Names the top risk: the IT company's always-on access", anyOf: ["it company", "admin access", "remote access", "always-on", "always on"] },
        { id: "avoid", label: "Says the invoices stop going through the free site", anyOf: ["file-sharing", "file sharing", "free site", "shared link", "invoice"] },
        { id: "proof", label: "Says the hotel group gets evidence, not just policies", anyOf: ["evidence", "proof", "screenshot", "report", "dated"] },
      ],
      stuck: {
        nudge: "Write it for someone who runs a laundry, not a security team. What is the biggest risk, and what goes to the hotel group?",
        hint: "Lead with the IT company's always-on access and how it is cut down. Then the invoices, and evidence rather than policies for the hotel group.",
        why: "Risk management speaks the business's language: the risk that matters most, what is done about it, and proof that it is done.",
        answer: [
          "Our biggest risk is the IT company's always-on admin access to every PC, so from now on its access is switched on only for a booked job, with MFA.",
          "We will stop sending invoices through the free file-sharing site, and send the hotel group evidence that our controls work, such as the dated MFA settings, not just our policies.",
        ],
      },
    },
  ],
  reflectionMinutes: 5,
  reflection: [
    {
      id: "q1",
      topic: { id: "m17t1", title: "What risk management really is" },
      question: "Calderwick accepted the risk of the old label-printing PC. Why is that a sound call?",
      options: [
        { id: "a", label: "Old computers carry no real risk at all", reason: "It does carry risk: it gets no updates. The risk is small because it is offline and holds only labels." },
        { id: "b", label: "Accepting is the cheapest choice for any risk", reason: "Cheap is not the test. Accepting is sound only when the risk has been weighed and found small, as here." },
        { id: "c", label: "It was weighed: offline, and it holds only labels", reason: "Right. Accepting is a legitimate treatment when it is chosen knowingly, after weighing likelihood and impact." },
        { id: "d", label: "The hotel group will never ask about that PC", reason: "Whether anyone asks does not change the risk. It was accepted because it was weighed and found small." },
      ],
      answer: "c",
    },
    {
      id: "q2",
      topic: { id: "m17t2", title: "The frameworks" },
      question: "The hotel group asks about UK GDPR as well as Cyber Essentials. Why can the certificate not answer both?",
      options: [
        { id: "a", label: "UK GDPR is the law; Cyber Essentials is a scheme", reason: "Right. Cyber Essentials is a baseline you choose to certify against; UK GDPR is a legal duty for personal data, such as guests' names." },
        { id: "b", label: "Cyber Essentials only applies to large companies", reason: "It is built for organisations of every size, small ones included. The point is that UK GDPR is law, which no scheme replaces." },
        { id: "c", label: "UK GDPR is a certificate the hotel group awards", reason: "Nobody awards UK GDPR: it is law that Calderwick must follow." },
        { id: "d", label: "The two say the same thing in different words", reason: "They are different things: a baseline of five controls, and a law about personal data." },
      ],
      answer: "a",
    },
    {
      id: "q3",
      topic: { id: "m17t3", title: "Policies, standards & controls" },
      question: "Why was the MFA setting a control, and the password rule a standard?",
      options: [
        { id: "a", label: "The setting is newer than the password rule", reason: "Age has nothing to do with it. The difference is what each one does." },
        { id: "b", label: "Standards are written by the owner alone", reason: "Who writes it is not the test. A standard sets the rule; a control delivers it." },
        { id: "c", label: "Controls are only ever made by IT companies", reason: "Controls can be technical, process or people. What makes one a control is that it does the protecting." },
        { id: "d", label: "It enforces MFA; the rule only asks for it", reason: "Right. Documents describe and require security; controls deliver it." },
      ],
      answer: "d",
    },
    {
      id: "q4",
      topic: { id: "m17t4", title: "Third-party & supply-chain risk" },
      question: "The IT company has a good name in the town. Why was its access still the top risk?",
      options: [
        { id: "a", label: "Most IT companies are careless with security", reason: "Nothing says this one is careless. The risk comes from what its access reaches if it is ever broken into." },
        { id: "b", label: "If it is breached, its access reaches everything", reason: "Right. A trusted supplier with wide access is a route in, whatever its name: verify and limit it, do not trust it blindly." },
        { id: "c", label: "The law makes Calderwick liable for all its work", reason: "Liability is not the reason. Its always-on access to every PC is." },
        { id: "d", label: "It holds more staff data than the payroll bureau", reason: "The bureau holds the staff bank details. The IT company's risk is its access to every PC." },
      ],
      answer: "b",
    },
    {
      id: "q5",
      topic: { id: "m17t5", title: "Audits & evidence" },
      question: "Why is the backup rule on its own no proof that restores are tested?",
      options: [
        { id: "a", label: "Rules must be signed by an auditor to count", reason: "A signature would not help. Evidence shows the work being done, and no test has been recorded." },
        { id: "b", label: "Backups cannot be audited by anyone outside", reason: "They can: a dated record of a restore test is exactly what an auditor would examine." },
        { id: "c", label: "A rule says what should happen, not what did", reason: "Right. This is the policy on paper gap: no restore test has ever been recorded, so there is nothing to prove it." },
        { id: "d", label: "Hotels only ask about email, not about backups", reason: "The hotel group asks for evidence that the controls work, backups included." },
      ],
      answer: "c",
    },
  ],
  deliverable: {
    title: "Calderwick Laundry: before the supplier review",
    subtitle: "For the owner \u00b7 practice exercise \u00b7 Cyber Pro Module 17 Extension",
    fileName: "calderwick-supplier-review",
    heading: "A one-page review summary, written by you",
    register: "risks",
    treat: "treat",
    tables: [{ from: "proof", heading: "What counts as proof for the hotel group" }],
    opening: "write",
    topCheck: "top",
    topNote: {
      met: "Your opening names the same top risk as the model answer: the IT company's always-on admin access to every PC.",
      missed: "The model answer leads with the IT company's always-on admin access to every PC, the risk that reaches the most: compare your opening with it.",
    },
    notes: [
      "UK GDPR is the law on guests' names, separate from Cyber Essentials: we answer the hotel group on both.",
      "A rule is not proof: we record a restore test before we say restores are tested.",
      "The label-printing PC's risk is accepted knowingly: it stays offline, and is checked each year.",
    ],
  },
  doneLine: "It is another piece of evidence for the portfolio you assemble in Module 21.",
};

export default module17Extension;
