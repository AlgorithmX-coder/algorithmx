import type { ExtensionManifest } from "./types";

/* Module 13 Extension: "The morning shift". Nothing new is taught: all five
 * Module 13 topics (what a SOC is, visibility and dwell time; tiers, roles
 * and escalation; events, alerts and incidents; the SIEM and EDR; a day in
 * the life and good triage) are used at once on one morning at a small
 * builders' merchant's security desk. Pellbrook Building Supplies is made up,
 * and so is everyone on its desk. The learner triages, judges and writes it
 * up; nothing is tested or attacked.
 *
 * Fact table (every task, hint, reflection reason and the debrief draws only
 * on these, all of which are on screen):
 * - Pellbrook Building Supplies: a builders' merchant, eight branches and a
 *   head office, 140 people.
 * - The security desk: you, the Tier 1 analyst on the morning shift (06:30
 *   to 14:30); Ravi, the Tier 2 analyst; Morgan, Tier 3 (hunting, serious
 *   incidents, building detections); Jo, who runs the desk. The escalation
 *   path: Tier 1 to Ravi; Ravi to Morgan and Jo; Jo tells the managing
 *   director about a confirmed incident.
 * - The tools: a SIEM gathers the logs from staff sign-ins, email, the
 *   firewall, the web shop and the servers. EDR runs on every laptop and
 *   server, and can isolate one.
 * - Last year, before the desk: in March a phishing email took the buyer's
 *   password; the attacker signed in as the buyer from abroad, set up a rule
 *   copying the buyer's email to an outside address, and read supplier
 *   invoices until November, when a supplier phoned about a payment sent to
 *   a new bank account. Nobody was watching.
 * - This morning's queue (task 1): backup finished 02:10; 4,000 blocked
 *   connection attempts from internet scanners overnight, as every night;
 *   37 failed sign-ins to the web shop's admin page from one address abroad
 *   at 05:41, none succeeded; at 06:20 an EDR alert on a Taunton branch
 *   laptop, a spreadsheet opened from email started a command window that
 *   made an outside connection; at 06:45 the HR manager's account set up a
 *   rule forwarding all her email outside, two minutes after a sign-in from
 *   a new country, and at 06:52 she phoned the desk to say she did neither;
 *   at 06:58 an accounts clerk signed in at head office, her usual start.
 * - The Taunton alert, checked (task 3): the EDR shows the command window
 *   downloaded a file from one outside address; the SIEM shows no other
 *   Pellbrook device has contacted that address. You judge it real, isolate
 *   the laptop in the EDR and send it to Ravi.
 * - The web shop sign-ins, checked (task 1): the SIEM shows that address
 *   tried nothing else at Pellbrook, so the alert is closed with a note. */

const module13Extension: ExtensionManifest = {
  module: 13,
  unit: "module-13-ext",
  title: "The morning shift",
  rowTitle: "Extension: the morning shift",
  rowSummary: "Work the first hours of a shift on a small security desk: sort the morning queue, say whose job each piece of work is, triage a laptop alert step by step, see how last year's break-in went unseen for eight months, and write a one-page shift report. Harder than the labs, and yours to keep.",
  minutes: 40,
  intro: "Module 13 took you inside the most common first job in cyber security: what a SOC is and why seeing matters, its tiers and the escalation path, the words event, alert and incident, the SIEM and EDR, and what good triage looks like. Here you use all of it on one morning shift at a small builders' merchant.",
  brief: {
    from: "From Jo, who runs the security desk",
    initials: "JO",
    quote: "\"Welcome to your first morning on the desk. The queue has filled up overnight, and the HR manager has just phoned us. Work through it the way we do here, and before you go, give me one page: what came in, what you did, and what matters most.\"",
    note: "Pellbrook Building Supplies is a made-up builders' merchant of 140 people, built for this exercise, and so is everyone on its security desk. Everything happens on paper and in your browser: you read the alerts and decide, you do not test or attack anything.",
  },
  notes: {
    file: "pellbrook-desk.txt \u00b7 your shift",
    place: "Pellbrook Building Supplies",
    items: [
      { lead: "The company", text: "is a builders' merchant with eight branches and a head office, 140 people." },
      { lead: "The desk", text: ": you, the Tier 1 analyst on the morning shift, 06:30 to 14:30. Ravi is the Tier 2 analyst. Morgan does the Tier 3 work: hunting, serious incidents and building detections. Jo runs the desk." },
      { lead: "The escalation path", text: ": Tier 1 to Ravi; Ravi to Morgan and Jo; Jo tells the managing director about a confirmed incident." },
      { lead: "The tools", text: ": a SIEM gathers the logs from staff sign-ins, email, the firewall, the web shop and the servers. EDR runs on every laptop and server, and can isolate one: you may do that yourself once you judge an alert real." },
      { lead: "Last year,", text: "before the desk existed, an attacker was inside the buyer's email from March to November. Nobody was watching, and a supplier's phone call found it." },
    ],
  },
  tasks: [
    {
      id: "queue",
      kind: "classify",
      title: "Sort the morning queue",
      minutes: 8,
      summary: "By 07:00, half an hour into your shift, six entries are in the queue. For each, say whether it is an event, an alert or an incident, then your next step.",
      label: "The queue at 07:00 \u00b7 six entries",
      itemHead: "Entry",
      fields: [
        {
          id: "what",
          label: "What it is",
          name: "what it is",
          miss: "Not quite. Ask: is this routine, has a rule flagged it as worth a look, or is harm already confirmed?",
          options: [
            { id: "event", label: "Event: routine activity, logged", short: "Event" },
            { id: "alert", label: "Alert: a rule flagged it, worth a look", short: "Alert" },
            { id: "incident", label: "Incident: harm is confirmed", short: "Incident" },
          ],
        },
        {
          id: "next",
          label: "Your next step",
          name: "your next step",
          miss: "That is not the next step for this entry. Match the step to what it is: routine needs nothing, an alert needs context, confirmed harm goes up the path.",
          options: [
            { id: "none", label: "Nothing more: it is routine", short: "Nothing more" },
            { id: "siem", label: "Look in the SIEM: what else it touched across Pellbrook", short: "Look in the SIEM" },
            { id: "edr", label: "Look in the EDR: what happened on that device", short: "Look in the EDR" },
            { id: "escalate", label: "Escalate to Ravi now, with what you have", short: "Escalate to Ravi now" },
          ],
        },
      ],
      items: [
        {
          id: "backup",
          label: "02:10 \u00b7 Backup server",
          short: "the backup entry",
          sheet: "02:10 backup finished",
          detail: "The nightly backup finished.",
          accept: { what: ["event"], next: ["none"] },
          why: "A finished backup is the routine hum of a working night. It is logged so it can be found later, and needs nothing now.",
          notes: {
            what: {
              alert: "No rule flagged anything here: a backup finishing is exactly what should happen each night.",
              incident: "Nothing harmful happened: the backup simply finished.",
            },
            next: {
              siem: "There is nothing to look into: a finished backup is routine.",
              edr: "No device did anything odd. A finished backup needs no look in the EDR.",
              escalate: "Escalating a routine entry sends Ravi noise. Save the path for what matters.",
            },
          },
        },
        {
          id: "scans",
          label: "Overnight \u00b7 Firewall",
          short: "the firewall entry",
          sheet: "Overnight scanning, blocked",
          detail: "4,000 connection attempts from scanners across the internet, all blocked, as every night.",
          accept: { what: ["event"], next: ["none"] },
          why: "There is no quiet internet: scanners sweep everything, every night. Blocked as usual, it is routine.",
          notes: {
            what: {
              alert: "This is the same as every night, and all of it was blocked. Constant scanning is routine, not a flag.",
              incident: "Nothing got through: every attempt was blocked. No harm is confirmed.",
            },
            next: {
              siem: "It is the same as every night, and all blocked: there is nothing more to find.",
              edr: "None of these attempts reached a device, so there is nothing on a device to look at.",
              escalate: "Every attempt was blocked, as every night. Escalating it would bury Ravi in noise.",
            },
          },
        },
        {
          id: "shop",
          label: "05:41 \u00b7 Web shop admin page",
          short: "the web shop entry",
          sheet: "05:41 failed shop sign-ins",
          detail: "A rule fired: 37 failed sign-ins to the admin page from one address abroad, then they stopped. None succeeded.",
          accept: { what: ["alert"], next: ["siem"] },
          why: "A rule flagged it, and none succeeded, so nothing is confirmed. The question is what else that address tried across Pellbrook, and the SIEM's whole-company view answers it: nothing else at all. You close the alert, with a note.",
          notes: {
            what: {
              event: "A rule fired on it, and 37 failures from one address is not routine. It is worth a look.",
              incident: "None of the sign-ins succeeded, so no harm is confirmed yet. It is a question to triage.",
            },
            next: {
              none: "A rule flagged it for a reason: look before you close it.",
              edr: "The question is what else that address tried across sign-ins, the firewall and the shop. That is the SIEM's view of the whole company.",
              escalate: "Nothing is confirmed, and none succeeded. Gather context first; escalate if it turns out real.",
            },
          },
        },
        {
          id: "laptop",
          label: "06:20 \u00b7 EDR, a Taunton branch laptop",
          short: "the Taunton laptop entry",
          sheet: "06:20 Taunton laptop",
          detail: "A spreadsheet opened from email started a command window that made an outside connection.",
          accept: { what: ["alert"], next: ["edr"] },
          why: "It is flagged and worth a look, but not yet confirmed. What the command window did happened on one laptop: the EDR's close-up view shows it.",
          notes: {
            what: {
              event: "A spreadsheet starting a command window is not routine. The EDR flagged it as worth a look.",
              incident: "Nobody yet knows what the connection was. It is flagged, not confirmed.",
            },
            next: {
              none: "A spreadsheet starting a command window is worth a look before you close anything.",
              siem: "What happened, happened on one laptop. The EDR watches that device closely: start there.",
              escalate: "It is not yet confirmed. Gather context on the laptop first, then decide.",
            },
          },
        },
        {
          id: "hr",
          label: "06:45 \u00b7 The HR manager's email",
          short: "the HR manager's entry",
          sheet: "06:45 HR manager's email",
          detail: "Her account set up a rule forwarding all her email to an outside address, two minutes after a sign-in from a new country. At 06:52 she phoned the desk: she did neither.",
          accept: { what: ["incident"], next: ["escalate"] },
          why: "She confirms she did neither, so someone else is in her account and her email is leaving Pellbrook. Harm is confirmed, and it goes up the path at once.",
          notes: {
            what: {
              event: "Forwarding all of a manager's email outside, after a sign-in she did not make, is far from routine.",
              alert: "It began as an alert, but her call confirms it: she did neither, so someone else is in her account.",
            },
            next: {
              none: "Her email is leaving Pellbrook right now. This cannot wait.",
              siem: "The harm is already confirmed by her call. It goes to Ravi now, with what you have.",
              edr: "The harm is already confirmed by her call. It goes to Ravi now, with what you have.",
            },
          },
        },
        {
          id: "clerk",
          label: "06:58 \u00b7 Staff sign-in",
          short: "the staff sign-in entry",
          sheet: "06:58 clerk's sign-in",
          detail: "An accounts clerk signed in at head office, her usual start.",
          accept: { what: ["event"], next: ["none"] },
          why: "A member of staff signing in where and when she always does is routine. Millions of entries like it are logged, and almost all are benign.",
          notes: {
            what: {
              alert: "Nothing about it stands out: her usual place, her usual time. No rule flagged it.",
              incident: "Nothing harmful happened: a member of staff started work.",
            },
            next: {
              siem: "There is nothing to look into: her usual sign-in, at her usual time.",
              edr: "Nothing happened on a device to look at. It is a normal start to the day.",
              escalate: "A normal sign-in sent up the path is exactly the noise that makes real alerts get missed.",
            },
          },
        },
      ],
      stuck: {
        nudge: "Take each entry in turn. Is it routine? Has a rule flagged it? Or has someone confirmed real harm? Then match your next step to that.",
        hint: "Three entries are routine. Two are flagged but unconfirmed: one happened on one laptop, one came from an address that may have tried other things. One is confirmed by a phone call.",
        why: "An alert is a question, not a verdict; an incident is confirmed harm. Routine needs nothing, an alert needs context from the right tool, and an incident goes up the escalation path at once.",
        answer: [
          "02:10 backup: event. Nothing more",
          "Overnight firewall: event. Nothing more",
          "05:41 web shop sign-ins: alert. Look in the SIEM",
          "06:20 Taunton laptop: alert. Look in the EDR",
          "06:45 HR manager's email: incident. Escalate to Ravi now",
          "06:58 clerk's sign-in: event. Nothing more",
        ],
      },
    },
    {
      id: "roles",
      kind: "classify",
      title: "Whose job is it?",
      minutes: 6,
      summary: "Five pieces of work come up this morning. For each, say who on the desk handles it, or whether it is not the security desk's job at all.",
      label: "This morning's work \u00b7 five pieces",
      itemHead: "Work",
      fields: [
        {
          id: "who",
          label: "Who handles it",
          name: "who handles it",
          miss: "Not quite. Check the desk in the site notes: who triages, who investigates, who hunts and builds, who runs the desk?",
          options: [
            { id: "t1", label: "You, Tier 1: triage and escalate", short: "You, Tier 1" },
            { id: "t2", label: "Ravi, Tier 2: investigate in depth", short: "Ravi, Tier 2" },
            { id: "t3", label: "Morgan, Tier 3: hunt, lead, build detections", short: "Morgan, Tier 3" },
            { id: "lead", label: "Jo, who runs the desk", short: "Jo" },
            { id: "notsoc", label: "Not the security desk's job", short: "Not the desk's job" },
          ],
        },
      ],
      items: [
        {
          id: "how",
          label: "Work out how someone got into the HR manager's account, and what they read",
          short: "the HR account investigation",
          sheet: "How the HR account was entered",
          accept: { who: ["t2"] },
          why: "You escalated it; investigating an escalated concern in depth is Tier 2's work.",
          notes: {
            who: {
              t1: "You triaged it and escalated it. The deep investigation is the next tier's work.",
              t3: "Morgan takes the most serious incidents, but the first deep look at an escalation is Tier 2's.",
              lead: "Jo runs the desk and tells the business; the investigation itself is an analyst's.",
              notsoc: "Someone else in a member of staff's account is exactly the security desk's job.",
            },
          },
        },
        {
          id: "next",
          label: "Decide whether the next alert in the queue is real",
          short: "the next alert",
          sheet: "Is the next alert real?",
          accept: { who: ["t1"] },
          why: "Front-line triage of each alert as it arrives is the Tier 1 job: your job this morning.",
          notes: {
            who: {
              t2: "Ravi takes what you escalate. Sorting each alert as it arrives comes first, on the front line.",
              t3: "Morgan hunts and handles serious incidents. Sorting the queue is front-line work.",
              lead: "Jo runs the desk, not the queue. Each alert is triaged on the front line.",
              notsoc: "Triaging alerts is the core of the security desk's work.",
            },
          },
        },
        {
          id: "hunt",
          label: "Search every laptop for signs of the same attacker, before any alert fires",
          short: "the search of every laptop",
          sheet: "Hunt across every laptop",
          accept: { who: ["t3"] },
          why: "Looking for an attacker before any alert fires is threat hunting, Tier 3's proactive work.",
          notes: {
            who: {
              t1: "Tier 1 works the alerts that arrive. Hunting for what has not raised an alert is senior work.",
              t2: "Ravi investigates what is escalated to him. Hunting before any alert is Tier 3's.",
              lead: "Jo runs the desk; hunting is hands-on analyst work.",
              notsoc: "Looking for an attacker inside Pellbrook is security work, and senior security work at that.",
            },
          },
        },
        {
          id: "tell",
          label: "Decide when the managing director hears about the HR account",
          short: "telling the managing director",
          sheet: "Tell the managing director",
          accept: { who: ["lead"] },
          why: "The escalation path ends with Jo telling the managing director about a confirmed incident.",
          notes: {
            who: {
              t1: "Your path runs to Ravi. Telling the managing director is at the far end of it.",
              t2: "Ravi passes it to Morgan and Jo. Jo tells the managing director.",
              t3: "Morgan leads the response, but the site notes say Jo tells the managing director.",
              notsoc: "A confirmed incident must reach the business. The desk's path says who tells them.",
            },
          },
        },
        {
          id: "printer",
          label: "Fix the jammed printer at the Taunton branch",
          short: "the printer",
          sheet: "Jammed printer at Taunton",
          accept: { who: ["notsoc"] },
          why: "A jammed printer has nothing to do with detecting or responding to threats. It belongs with IT support.",
          notes: {
            who: {
              t1: "A jammed printer is not a security alert. The desk watches for threats and responds to them.",
              t2: "There is nothing to investigate: a jammed printer is not a threat.",
              t3: "Hunting is for attackers, not paper jams.",
              lead: "Jo runs the security desk. A jammed printer is not security work.",
            },
          },
        },
      ],
      stuck: {
        nudge: "For each piece of work, ask: is it sorting what arrives, looking deeper at what was escalated, looking for what has not arrived, running the desk, or not about threats at all?",
        hint: "Each person on the desk gets exactly one piece of work this morning, and the printer is the one left over.",
        why: "A SOC runs in tiers: Tier 1 triages and escalates, Tier 2 investigates, Tier 3 hunts and leads, and someone runs the desk. If it is not about detecting or responding to threats, it is not the SOC's job.",
        answer: [
          "How the HR account was entered: Ravi, Tier 2",
          "Is the next alert real: you, Tier 1",
          "Search every laptop: Morgan, Tier 3",
          "Telling the managing director: Jo",
          "The jammed printer: not the security desk's job",
        ],
      },
    },
    {
      id: "triage",
      kind: "chain",
      title: "Triage the Taunton alert",
      minutes: 8,
      summary: "Back to the 06:20 alert: on a Taunton branch laptop, a spreadsheet opened from email started a command window that made an outside connection. Put your triage steps in order, then decide what to do with what you find.",
      orderLabel: "Triaging the alert \u00b7 first step at the top",
      steps: [
        { id: "read", label: "Read the whole alert: what fired, on which laptop, and when" },
        { id: "edr", label: "Open the laptop in the EDR: what the command window did, and which address it reached" },
        { id: "siem", label: "Search the SIEM for that address: has anything else at Pellbrook contacted it?" },
        { id: "judge", label: "Decide on the evidence, not a hunch: is it real?" },
        { id: "note", label: "Isolate the laptop in the EDR, then write a short, factual note that someone else can act on" },
      ],
      start: ["siem", "note", "read", "judge", "edr"],
      pick: {
        question: "Using the order above: the EDR shows the command window downloaded a file from one outside address, and the SIEM shows no other Pellbrook device has contacted it. You judge it real and isolate the laptop. What do you do with the alert?",
        noun: "next step",
        cue: "pick what you do with it",
        wrongLine: "is not what a real alert needs",
        answer: "escalate",
        options: [
          { id: "close", label: "Close it: only one laptop is involved, so it is minor", reason: "One laptop that downloaded a file from an outside address is real, whatever the count. The laptop is cut off, not cleaned: closing the alert leaves the file in place." },
          { id: "warn", label: "Email all 140 staff now, warning them about spreadsheets", reason: "That is a reaction, not triage, and it skips the people whose job is to decide. It goes up the path first." },
          { id: "escalate", label: "Send it to Ravi now, with your note of what you found", reason: "Right. The laptop is cut off, so the file can reach nothing else. A real alert then goes up the escalation path, with a note that lets Ravi act at once." },
          { id: "wait", label: "Keep watching it alone until the end of your shift", reason: "Sitting on a real alert is how incidents fester. A missed alert does the same harm as no alert." },
        ],
      },
      stuck: {
        nudge: "Each step needs something the step before it found. Where does the address you search for come from?",
        hint: "Read, then look at the laptop, then search for what the laptop reached, then judge, then cut the laptop off and write it down. For the question: it is real, and it is not yours to investigate in depth.",
        why: "Good triage is calm and evidence-led: gather context before judging, judge on what you can confirm, cut a real threat off, escalate through the path, and document it so others can act.",
        answer: [
          "Read the whole alert",
          "Open the laptop in the EDR: what it did, which address it reached",
          "Search the SIEM for that address",
          "Decide on the evidence: is it real?",
          "Isolate the laptop in the EDR, then write a short, factual note",
          "Then: send it to Ravi now, with your note",
        ],
      },
    },
    {
      id: "dwell",
      kind: "chain",
      title: "Last year, unseen",
      minutes: 7,
      summary: "Before the desk existed, an attacker was inside the buyer's email from March to November, and a supplier's phone call found it. Put what happened in order, then pick the change that would have cut that time the most.",
      orderLabel: "Last year's break-in \u00b7 first step at the top",
      steps: [
        { id: "phish", label: "A phishing email takes the buyer's password" },
        { id: "signin", label: "The attacker signs in as the buyer, from abroad" },
        { id: "rule", label: "They set up a rule copying the buyer's email to an outside address" },
        { id: "read", label: "For months they read every supplier invoice the buyer receives" },
        { id: "call", label: "A supplier phones about a payment sent to a new bank account" },
      ],
      start: ["read", "signin", "call", "phish", "rule"],
      pick: {
        question: "Using the order above: nobody was watching then. Which one change would have cut the attacker's time inside the most?",
        noun: "change",
        cue: "pick the change that cuts that time the most",
        wrongLine: "would not have cut that time the most",
        answer: "signin",
        options: [
          { id: "review", label: "A security review of every system, each September", reason: "A yearly review might have found it in September: six months in, and still the attacker's time to read." },
          { id: "signin", label: "An alert on a sign-in from abroad, triaged that day", reason: "Right. It sees the attacker at the first step anyone watching could see: the sign-in, months before the call." },
          { id: "longer", label: "A longer password rule for every member of staff", reason: "A phished password works however long it is. It changes nothing about how soon anyone notices." },
          { id: "rules", label: "A list of email forwarding rules, read each December", reason: "Read in December, it comes after the supplier's call in November. It sees nothing sooner." },
        ],
      },
      stuck: {
        nudge: "Start with how the attacker got the password, and end with how Pellbrook found out. Then ask: at which step could someone watching have seen them first?",
        hint: "Password taken, signed in, rule set up, months of reading, the phone call. A yearly review, a password rule and a December list all come too late or see nothing.",
        why: "Dwell time is where the damage lives. You cannot respond to what you cannot see, so the earliest visible step, watched and triaged, cuts it most.",
        answer: [
          "A phishing email takes the buyer's password",
          "The attacker signs in as the buyer, from abroad",
          "They set up a rule copying the buyer's email outside",
          "For months they read every supplier invoice",
          "A supplier phones about a payment to a new bank account",
          "The change: an alert on a sign-in from abroad, triaged that day",
        ],
      },
    },
    {
      id: "write",
      kind: "write",
      title: "Write it for Jo",
      minutes: 6,
      summary: "Your answers become a one-page shift report. You write the two-sentence opening in plain English, then compare it with a model answer.",
      prompt: "Write the two-sentence opening of your shift report for Jo: the most serious thing this morning, in plain English, and what you did about it.",
      placeholder: "The most serious thing this morning was...",
      minWords: 20,
      mention: {
        anyOf: ["hr manager", "manager", "email", "forward", "account", "taunton", "laptop", "spreadsheet", "alert", "incident", "ravi", "escalat", "queue", "sign-in", "signin", "pellbrook", "shop"],
        hint: "name what happened in Pellbrook's own terms: such as the HR manager's email, the Taunton laptop or the web shop",
      },
      model: "The most serious thing this morning was the HR manager's email: someone signed in to her account from a new country and set up a rule forwarding her email outside, which she confirms she did not do. I escalated it to Ravi straight away, then isolated a Taunton laptop that had downloaded a file from an unknown address and sent him that too; the failed web shop sign-ins came to nothing when I checked them, and the rest of the queue was routine.",
      checks: [
        { id: "top", label: "Names the HR manager's email as the most serious thing", anyOf: ["hr manager", "her email", "her account", "forwarding", "mailbox"] },
        { id: "did", label: "Says what you did: escalated it to Ravi", anyOf: ["escalat", "ravi", "tier 2", "passed it", "sent it"] },
        { id: "more", label: "Mentions the rest of the queue: the Taunton laptop, the web shop alert or the routine entries", anyOf: ["taunton", "laptop", "routine", "the rest", "web shop"] },
      ],
      stuck: {
        nudge: "Write it for someone who reads only the first two sentences. What is confirmed, and what did you do?",
        hint: "Lead with the HR manager's email: confirmed by her call. Then say you escalated it, and what happened to the rest of the queue.",
        why: "A shift report must stand on its own for someone who was not there. Lead with the confirmed harm and the action taken, in plain words.",
        answer: [
          "The most serious thing this morning was the HR manager's email: someone signed in to her account from a new country and set up a rule forwarding her email outside, which she confirms she did not do.",
          "I escalated it to Ravi straight away, then isolated a Taunton laptop that had downloaded a file from an unknown address and sent him that too; the failed web shop sign-ins came to nothing when I checked them, and the rest of the queue was routine.",
        ],
      },
    },
  ],
  reflectionMinutes: 5,
  reflection: [
    {
      id: "q1",
      topic: { id: "m13t1", title: "What a SOC actually is" },
      question: "Last year's attacker read the buyer's email for eight months. Why did it go on so long?",
      options: [
        { id: "a", label: "The attacker used a flaw that no tool could ever detect", reason: "Nothing needed a special flaw: a stolen password and a forwarding rule. Both leave footprints that someone watching could see." },
        { id: "b", label: "The buyer's password was too short and simple to be safe", reason: "A phished password works however long it is. Length was not why it went unseen." },
        { id: "c", label: "Nobody was watching, so there was nothing to see it with", reason: "Right. You cannot respond to what you cannot see. Without monitoring, the dwell time ran to eight months." },
        { id: "d", label: "Suppliers are expected to report fraud within the year", reason: "Nothing says that. Relying on someone outside to notice is what happens when nobody inside is watching." },
      ],
      answer: "c",
    },
    {
      id: "q2",
      topic: { id: "m13t2", title: "Tiers, roles & escalation" },
      question: "You judged the Taunton alert real and isolated the laptop. Why send it to Ravi, rather than dig into it yourself?",
      options: [
        { id: "a", label: "The path moves it to the person whose job is to look deeper", reason: "Right. Tier 1 triages and escalates; Tier 2 investigates. The path gets the right person on it fast." },
        { id: "b", label: "Tier 1 analysts are not allowed to open the EDR at all", reason: "You did open the EDR: it is part of triage. The path is about who investigates in depth." },
        { id: "c", label: "It covers you if the alert turns out to be a false alarm", reason: "Escalating is not about blame. It gets a real concern to the person who should act on it." },
        { id: "d", label: "Every alert should go to Tier 2, so nothing is ever missed", reason: "Sending everything up buries Tier 2 in noise. You escalated this one because you judged it real." },
      ],
      answer: "a",
    },
    {
      id: "q3",
      topic: { id: "m13t3", title: "Alerts, events & incidents" },
      question: "The HR manager's entry began as an alert. What made it an incident?",
      options: [
        { id: "a", label: "The sign-in came from another country, not from the UK", reason: "That is why a rule flagged it: worth a look. On its own, it was still a question." },
        { id: "b", label: "It was the most recent entry in the morning's queue", reason: "Its place in the queue has nothing to do with it. Confirmation of harm is the line." },
        { id: "c", label: "A forwarding rule is always an incident, whoever sets it up", reason: "People set up forwarding rules for good reasons. It was her call that confirmed this one was not hers." },
        { id: "d", label: "Her call confirmed she did neither: someone else was in", reason: "Right. An alert becomes an incident when it is confirmed real. Her call confirmed it." },
      ],
      answer: "d",
    },
    {
      id: "q4",
      topic: { id: "m13t4", title: "The tools: SIEM & EDR" },
      question: "For the web shop sign-ins you looked in the SIEM, and for the laptop in the EDR. Why the difference?",
      options: [
        { id: "a", label: "The SIEM is only for the night, and the EDR for the day", reason: "Both run all the time. The difference is breadth against depth, not the time of day." },
        { id: "b", label: "One address across Pellbrook needs breadth; one laptop, depth", reason: "Right. The SIEM gathers logs from everywhere; the EDR watches each device closely. Together they cover both." },
        { id: "c", label: "The EDR only watches laptops, and never watches servers", reason: "The site notes say EDR runs on every laptop and server. The question each entry asked decided the tool." },
        { id: "d", label: "The SIEM blocks the attacks, so it only needs a quick look", reason: "A SIEM gathers and correlates logs; it does not block anything. Tools surface signals, people decide." },
      ],
      answer: "b",
    },
    {
      id: "q5",
      topic: { id: "m13t5", title: "A day in the life & good triage" },
      question: "The firewall blocked 4,000 attempts overnight. Why was that entry left with no action?",
      options: [
        { id: "a", label: "Scanning goes on every night, and all of it was blocked", reason: "Right. There is no quiet internet. Routine, blocked scanning is logged and left, so attention goes where it matters." },
        { id: "b", label: "Firewalls stop every attack, so their logs can be ignored", reason: "Firewall logs are evidence worth keeping. This entry was left because it was routine and blocked." },
        { id: "c", label: "Entries from the night are the night shift's job, not yours", reason: "The site notes name no night shift, and the queue is yours. It was left because it was routine, not because of the time." },
        { id: "d", label: "There were too many attempts to look at in one shift", reason: "Volume was not the reason: it was routine, the same as every night, and nothing got through." },
      ],
      answer: "a",
    },
  ],
  deliverable: {
    title: "Pellbrook Building Supplies: the morning shift",
    subtitle: "For Jo \u00b7 practice exercise \u00b7 Cyber Pro Module 13 Extension",
    fileName: "pellbrook-shift-report",
    heading: "A one-page shift report, written by you",
    tables: [{ from: "queue", heading: "The queue at 07:00, triaged" }],
    sections: [
      {
        heading: "The two alerts, and what I did",
        lines: [
          "The Taunton laptop had downloaded a file from an outside address nothing else here had contacted. I judged it real, isolated the laptop in the EDR and sent it to Ravi with my notes.",
          "The web shop sign-ins: none of the 37 got in, and the SIEM shows that address tried nothing else here. I closed the alert, with a note.",
        ],
      },
    ],
    opening: "write",
    topCheck: "top",
    topNote: {
      met: "Your opening names the same most serious thing as the model answer: the HR manager's email, confirmed by her call.",
      missed: "The model answer leads with the HR manager's email, the one entry her call confirmed as real harm: compare your opening with it.",
    },
    notes: [
      "An alert is a question; an incident is confirmed harm. Only confirmed harm went up the path at once.",
      "Routine entries were logged and left, so attention stayed on what mattered.",
      "Last year's attacker was inside for eight months because nobody was watching. The desk exists to shrink that time.",
    ],
  },
  doneLine: "It is another piece of evidence for the portfolio you assemble in Module 21.",
};

export default module13Extension;
