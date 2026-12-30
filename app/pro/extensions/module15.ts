import type { ExtensionManifest } from "./types";

/* Module 15 Extension: "Before they come for us". Nothing new is taught: all
 * five Module 15 topics (signatures and behaviour; indicators of
 * compromise; threat intelligence; mapping to MITRE ATT&CK and finding
 * blind spots; tuning out the noise) are used at once on one small
 * conveyancing practice, with Module 1's risk grid and kinds of control.
 * Bramblemoor Conveyancing is made up, and so are the fraud group, its
 * advisory and the file name in it. The learner reads intelligence and
 * detection rules and decides what to build; nothing is tested or attacked.
 *
 * Fact table (every task, hint, reflection reason and the debrief draws only
 * on these, all of which are on screen):
 * - Bramblemoor Conveyancing: a conveyancing practice, two offices, 30
 *   people. It handles home sales and purchases; client money is sent on
 *   completion day. Staff use cloud email and laptops. Staff often work
 *   late in completion weeks.
 * - You work for the IT company that watches Bramblemoor with a SIEM and
 *   EDR. The email filter blocks links to domains on the national feed.
 * - The detection rules (task 1), with last month's record: a file hash on
 *   the national feed's ransomware list, fired twice, both real; any
 *   sign-in outside 07:00 to 19:00, fired 412 times, 410 staff working late,
 *   2 real; a mailbox rule forwarding email outside, fired 3 times, all
 *   real; the file name invoice_viewer.exe from last spring's incident,
 *   missed this spring when the same tool came back renamed; many files
 *   changed in a short time on the file share, fired 31 times, every one
 *   the nightly backup; a laptop uploading over 1 GB to cloud storage in an
 *   hour, fired twice, both real.
 * - The national advisory (task 2, this month): an email fraud group targets
 *   UK conveyancers. It sends phishing emails leading to a fake sign-in
 *   page; adds its own MFA device to each account it takes, to keep a way
 *   back in; emails the victim's colleagues from the hijacked mailbox; and
 *   copies case files to its own cloud storage, before changing bank
 *   details in completion emails. It lists the sign-in addresses and domain
 *   names the group is using this week.
 * - Other intelligence (task 2): a news article saying cyber attacks on UK
 *   businesses rose last year; a two-year-old list of 3,000 addresses once
 *   used by a ransomware group that targeted hospitals; a message on a
 *   conveyancers' forum yesterday asking whether anyone else had seen odd
 *   emails this week, with no details. */

const module15Extension: ExtensionManifest = {
  module: 15,
  unit: "module-15-ext",
  title: "Before they come for us",
  rowTitle: "Extension: before they come for us",
  rowSummary: "Get a small conveyancing practice ready for a fraud group that targets its trade: review six detection rules, weigh four pieces of intelligence, map the group's techniques against what you can see, decide how to close each gap, and write a one-page detection plan. Harder than the labs, and yours to keep.",
  minutes: 45,
  intro: "Module 15 was how defenders spot attacks and know their adversary: signatures and behaviour, indicators of compromise, threat intelligence, mapping to MITRE ATT&CK, and tuning out the noise. Here you use all of it at one small conveyancing practice, the week a national advisory named its trade.",
  brief: {
    from: "From the practice manager",
    initials: "CA",
    quote: "\"I have read that fraudsters are going after conveyancers like us this month. You watch our systems: would you even see them coming? Can you give me one page: where we are blind, and what you change first?\"",
    note: "Bramblemoor Conveyancing is a made-up practice of 30 people, built for this exercise, and so are the fraud group, its advisory and everything in it. Everything happens on paper and in your browser: you read rules and intelligence, you do not test or attack anything.",
  },
  notes: {
    file: "bramblemoor-notes.txt \u00b7 your review",
    place: "Bramblemoor Conveyancing",
    items: [
      { lead: "The practice", text: "has two offices and 30 people. It handles home sales and purchases, and sends client money on completion day. Staff use cloud email and laptops, and often work late in completion weeks." },
      { lead: "You", text: "work for the IT company that watches Bramblemoor with a SIEM and EDR. The email filter blocks links to domains on the national feed." },
      { lead: "This month's national advisory", text: ": an email fraud group is targeting UK conveyancers. It sends phishing emails leading to a fake sign-in page. It adds its own MFA device to each account it takes, to keep a way back in. It emails the victim's colleagues from the hijacked mailbox. It copies case files to its own cloud storage, then changes the bank details in completion emails. The advisory lists the sign-in addresses and domain names the group is using this week." },
    ],
  },
  tasks: [
    {
      id: "rules",
      kind: "classify",
      title: "Review the detection rules",
      minutes: 8,
      summary: "Six rules watch Bramblemoor today, each with last month's record. For each, say what style of detection it is, then what to do with it.",
      label: "Bramblemoor's rules \u00b7 six",
      itemHead: "Rule",
      fields: [
        {
          id: "style",
          label: "Style",
          name: "the style of detection",
          miss: "Not quite. Ask: does it match one known thing, such as a hash or a name, or does it watch for a kind of action, whatever the file?",
          options: [
            { id: "sig", label: "Signature: matches something known", short: "Signature" },
            { id: "beh", label: "Behaviour: watches for a suspicious action", short: "Behaviour" },
          ],
        },
        {
          id: "verdict",
          label: "What to do with it",
          name: "what to do with it",
          miss: "Read its record again: how often it fired, how many were real, and whether it ever missed something it should have caught.",
          options: [
            { id: "keep", label: "Keep it: when it fires, it is real", short: "Keep it" },
            { id: "tune", label: "Tune it: nearly every alert is a false alarm", short: "Tune it" },
            { id: "back", label: "Back it with a behaviour rule: a small change slips past", short: "Back it with behaviour" },
          ],
        },
      ],
      items: [
        {
          id: "hash",
          label: "Ransomware file hashes",
          short: "the hash rule",
          sheet: "Ransomware file hashes",
          detail: "Flags any file whose hash is on the national feed's ransomware list. Last month: fired twice, both real.",
          accept: { style: ["sig"], verdict: ["keep"] },
          why: "A hash on a list is a signature: cheap and precise for the known-bad. Two alerts, both real: a rule worth trusting.",
          notes: {
            style: { beh: "It matches one known thing, a file's hash, against a list. That is a signature." },
            verdict: {
              tune: "Both of its alerts were real. There is no noise to tune out.",
              back: "Nothing says it missed anything. Behaviour cover matters elsewhere; this rule earns its place as it is.",
            },
          },
        },
        {
          id: "hours",
          label: "Sign-ins out of hours",
          short: "the out-of-hours rule",
          sheet: "Sign-ins out of hours",
          detail: "Flags any sign-in outside 07:00 to 19:00. Last month: fired 412 times. 410 were staff working late in completion weeks; 2 were real.",
          accept: { style: ["beh"], verdict: ["tune"] },
          why: "It watches for an action, not a known file: behaviour. But 410 of 412 alerts were staff working late, so the 2 real ones drown. Tune it so it fires only on what is truly odd.",
          notes: {
            style: { sig: "It matches no known file or address: it watches for a kind of action, signing in late. That is behaviour." },
            verdict: {
              keep: "410 of its 412 alerts were staff working late. Alerts like that get ignored, real ones included.",
              back: "It is already a behaviour rule. Its trouble is noise: 410 false alarms out of 412.",
            },
          },
        },
        {
          id: "forward",
          label: "Email forwarded outside",
          short: "the forwarding rule",
          sheet: "Email forwarded outside",
          detail: "Flags a mailbox rule that forwards email to an outside address. Last month: fired 3 times, all real.",
          accept: { style: ["beh"], verdict: ["keep"] },
          why: "It watches for an action, whoever does it: behaviour. Three alerts, all real: a trusted signal.",
          notes: {
            style: { sig: "It watches for an action, a forwarding rule being made, not one known file or address. That is behaviour." },
            verdict: {
              tune: "All three of its alerts were real. Tuning it risks cutting real alerts.",
              back: "It is already a behaviour rule, and all three of its alerts were real.",
            },
          },
        },
        {
          id: "name",
          label: "The invoice_viewer.exe file name",
          short: "the file name rule",
          sheet: "invoice_viewer.exe file name",
          detail: "Flags the file name from last spring's incident. This spring the same tool came back renamed, and this rule missed it.",
          accept: { style: ["sig"], verdict: ["back"] },
          why: "One known name is a signature, and a new name made the same tool unknown to it. Keep the signature, and add a rule for what the tool does.",
          notes: {
            style: { beh: "It matches one known thing, a file name. That is a signature, which is why a new name slipped past." },
            verdict: {
              keep: "It missed the same tool this spring, because the name changed. On its own it is blind to that.",
              tune: "It is not noisy: it is blind. A renamed copy slipped past it.",
            },
          },
        },
        {
          id: "files",
          label: "Many files changed at once",
          short: "the many-files rule",
          sheet: "Many files changed at once",
          detail: "Flags many files changing in a short time on the file share. Last month: fired 31 times, every one the nightly backup.",
          accept: { style: ["beh"], verdict: ["tune"] },
          why: "Mass file change is a behaviour, the kind ransomware shows whatever its file. But every alert was the backup: tune the backup job out, and keep the rule.",
          notes: {
            style: { sig: "It watches for an action, many files changing, whatever the file. That is behaviour." },
            verdict: {
              keep: "All 31 alerts were the nightly backup. A rule that only ever shows the backup gets ignored.",
              back: "It is already a behaviour rule. Its trouble is one known source of noise: the backup.",
            },
          },
        },
        {
          id: "upload",
          label: "Large uploads to cloud storage",
          short: "the upload rule",
          sheet: "Large uploads to cloud storage",
          detail: "Flags a laptop uploading over 1 GB to cloud storage in an hour. Last month: fired twice, both real.",
          accept: { style: ["beh"], verdict: ["keep"] },
          why: "It watches for an action, not a known file: behaviour. Quiet, and both alerts real: exactly the rule you want.",
          notes: {
            style: { sig: "It matches no known file or address: it watches for a kind of action, a large upload. That is behaviour." },
            verdict: {
              tune: "Both of its alerts were real. Quiet is not the same as noisy.",
              back: "It is already a behaviour rule, and both of its alerts were real.",
            },
          },
        },
      ],
      stuck: {
        nudge: "For the style, ask whether the rule needs to know the exact file, name or address in advance. For the verdict, read its record: how many alerts, how many real, and did it ever miss?",
        hint: "Two rules match known things; four watch for actions. Three earn their place as they are, two drown in false alarms, and one was beaten by a new name.",
        why: "Signatures are precise but blind to the new; behaviour catches the new but needs tuning. A trusted alert gets acted on; an untrusted one gets ignored, even when it is real.",
        answer: [
          "Ransomware file hashes: signature. Keep it",
          "Sign-ins out of hours: behaviour. Tune it",
          "Email forwarded outside: behaviour. Keep it",
          "invoice_viewer.exe file name: signature. Back it with a behaviour rule",
          "Many files changed at once: behaviour. Tune it",
          "Large uploads to cloud storage: behaviour. Keep it",
        ],
      },
    },
    {
      id: "intel",
      kind: "rate",
      title: "Weigh the intelligence",
      minutes: 7,
      summary: "Four pieces of threat intelligence reached you this week. Rate each on how relevant it is to Bramblemoor, how actionable it is, and how timely: low, medium or high.",
      words: {
        label: "How useful each piece is \u00b7 low, medium or high",
        rowHead: "Intelligence",
        dominant: "This piece fully meets at least one of these. That one should be High.",
        flat: "If everything is High, nothing stands out. What is this piece missing?",
        far: "Read it again against Bramblemoor's own work and this week.",
        note: "L = low, M = medium, H = high. One step either way counts as close enough, except a quality a piece fully meets: that one must be High.",
      },
      rows: [
        { id: "advisory", label: "This month's national advisory", short: "the advisory", detail: "An email fraud group targeting UK conveyancers: how it works, and the sign-in addresses and domain names it is using this week.", why: "It names Bramblemoor's own trade, says exactly how the group works, gives this week's addresses and domains to block, and arrived this month." },
        { id: "news", label: "A news article", short: "the news article", detail: "Cyber attacks on UK businesses rose last year.", why: "True, but it is about everyone, it gives nothing to do, and it is about last year. Data, not intelligence." },
        { id: "list", label: "An old list of addresses", short: "the old list", detail: "3,000 addresses once used by a ransomware group that targeted hospitals, two years ago.", why: "You could load it into the firewall, so it is a little actionable. But it is about hospitals, and two years is long enough for every address to change." },
        { id: "forum", label: "A conveyancers' forum message", short: "the forum message", detail: "Yesterday: \"Has anyone else seen odd emails this week?\" No details.", why: "It is from Bramblemoor's own trade and it is from yesterday, but with no details there is nothing to act on." },
      ],
      cols: [
        { id: "rel", label: "Relevant to us", short: "Relevant" },
        { id: "act", label: "Actionable", short: "Action" },
        { id: "time", label: "Timely", short: "Timely" },
      ],
      scale: ["Low", "Medium", "High"],
      answer: {
        advisory: { rel: 2, act: 2, time: 2 },
        news: { rel: 0, act: 0, time: 0 },
        list: { rel: 0, act: 1, time: 0 },
        forum: { rel: 1, act: 0, time: 2 },
      },
      dominant: { advisory: ["rel", "act", "time"], news: [], list: [], forum: ["time"] },
      stuck: {
        nudge: "For each piece, ask three questions: is it about practices like Bramblemoor, could you do something with it today, and is it about now?",
        hint: "Only one piece is strong on all three. One is from yesterday but says nothing you can use. One is old and about another sector. One is about everyone, last year.",
        why: "Useful intelligence is relevant, actionable and timely. Generic, too-late or un-actionable \"intel\" is just noise.",
        answer: [
          "The national advisory: relevant High, actionable High, timely High",
          "The news article: relevant Low, actionable Low, timely Low",
          "The old list: relevant Low, actionable Medium, timely Low",
          "The forum message: relevant Medium, actionable Low, timely High",
        ],
      },
    },
    {
      id: "gaps",
      kind: "register",
      title: "Map the blind spots",
      minutes: 11,
      summary: "Take the four techniques the advisory describes. Name each one's tactic and how well you would see it today, then place it on the grid. Your top-right technique is the blind spot Bramblemoor closes first.",
      words: {
        compose: "Map each technique \u00b7 its tactic + how you would see it today",
        lead: "Technique",
        misfit: "That does not fit this technique. Check the advisory and the rules you reviewed in task 1.",
        needs: "a tactic, how you would see it today and a square on the grid",
      },
      slots: [
        {
          id: "tactic",
          label: "Its tactic",
          options: [
            { id: "initial", label: "Initial access: getting in", phrase: "initial access" },
            { id: "persist", label: "Persistence: keeping a way back in", phrase: "persistence" },
            { id: "lateral", label: "Lateral movement: spreading to more accounts", phrase: "lateral movement" },
            { id: "exfil", label: "Exfiltration: taking data out", phrase: "exfiltration" },
          ],
        },
        {
          id: "cover",
          label: "How you would see it today",
          options: [
            { id: "trusted", label: "A trusted rule covers it", phrase: "a trusted rule covers it" },
            { id: "known", label: "Only known indicators cover it", phrase: "only known indicators cover it" },
            { id: "none", label: "Nothing watches for it", phrase: "nothing watches for it" },
          ],
        },
      ],
      sentence: "{lead}: {tactic}, and {cover}.",
      items: [
        {
          id: "g1",
          code: "G1",
          lead: "Phishing emails leading to a fake sign-in page",
          accept: { tactic: ["initial"], cover: ["known"] },
          place: { x: 2, y: 2 },
          top: true,
          misfit: "Check the advisory: what is this step for? Then the notes: what blocks these emails today?",
          why: "Likely: it is how the group always starts, and the email filter only blocks domains already on the feed, so a new one gets through. High: a stolen mailbox leads to the completion emails. This is the top of the list.",
        },
        {
          id: "g2",
          code: "G2",
          lead: "Adding their own MFA device to a stolen account",
          accept: { tactic: ["persist"], cover: ["none"] },
          place: { x: 1, y: 2 },
          misfit: "Check the advisory: why does the group add a device? Then task 1: does any rule watch for it?",
          why: "Possible: it needs a stolen password first. High: nothing watches for it, and the device keeps them in after the password is changed.",
        },
        {
          id: "g3",
          code: "G3",
          lead: "Emailing colleagues from the hijacked mailbox",
          accept: { tactic: ["lateral"], cover: ["none"] },
          place: { x: 1, y: 1 },
          misfit: "Check the advisory: what are these emails for? Then task 1: does any rule watch for them?",
          why: "Possible: it follows a stolen mailbox, and nothing watches for it. Medium: it spreads to more accounts, but each new one still needs a colleague to fall for it.",
        },
        {
          id: "g4",
          code: "G4",
          lead: "Copying case files to their own cloud storage",
          accept: { tactic: ["exfil"], cover: ["trusted"] },
          place: { x: 0, y: 2 },
          misfit: "Check the advisory: what is this step for? Then task 1: which rule watches large uploads?",
          why: "Unlikely to work unseen: the upload rule is quiet and both of its alerts were real. High: case files hold clients' personal details. Severe, but already watched.",
        },
      ],
      grid: { x: ["Unlikely", "Possible", "Likely"], y: ["Low", "Medium", "High"], xAxis: "how likely it is to work unseen at Bramblemoor", yAxis: "how much it would hurt" },
      stuck: {
        nudge: "For each technique, ask what the group wants from that step. Then look at the six rules from task 1 and the email filter: would anything see it?",
        hint: "Phishing is how they get in, and only a list of known domains stands in its way: likely and high. The MFA device and the colleague emails have nothing watching them. The upload rule already watches case files leaving.",
        why: "For each technique, ask: would we detect this? Mapping the adversary's techniques against your own rules turns intelligence into a prioritised list of blind spots.",
        answer: [
          "G1 phishing: initial access, only known indicators cover it. Likely, High",
          "G2 the MFA device: persistence, nothing watches for it. Possible, High",
          "G3 colleague emails: lateral movement, nothing watches for it. Possible, Medium",
          "G4 case files to cloud storage: exfiltration, a trusted rule covers it. Unlikely, High",
        ],
      },
    },
    {
      id: "close",
      kind: "treat",
      title: "Close the gaps",
      minutes: 9,
      summary: "Pick a treatment for each technique, then choose controls and tag them preventive, detective or corrective. The check: your top two blind spots each need more than one layer.",
      from: "gaps",
      /* The two highest techniques on the learner's own grid in task 3 need two layers each. */
      top: { count: 2, layers: 2 },
      treatments: [
        { id: "behave", label: "Add behaviour cover", note: "Known indicators only catch what has been seen before. Behaviour cover catches the new and the disguised." },
        { id: "build", label: "Build a detection", note: "Nothing sees it today, so the first job is a rule that will." },
        { id: "keep", label: "Keep and test the rule", note: "A trusted rule already covers it: keep it, and check it still fires." },
        { id: "accept", label: "Accept for now", note: "Accepting means doing nothing more about it. The advisory says the group uses it, so that wastes the warning." },
      ],
      items: [
        {
          id: "g1",
          accept: ["behave"],
          notes: {
            build: "Something does cover it: the email filter's list of known domains. What is missing is cover for the new ones.",
            keep: "No rule covers it today, only the filter's list of known domains, which a new domain slips past.",
          },
          minLayers: 1,
          controls: [
            { id: "load", label: "Load this week's addresses and domains from the advisory into the email filter and firewall", kind: "preventive", fits: true, action: "Block the advisory's addresses and domains" },
            { id: "country", label: "Alert when a mailbox signs in from a country the practice never works in", kind: "detective", fits: true, action: "Alert on sign-ins from countries never used" },
            { id: "train", label: "Show staff how to spot a fake sign-in page", kind: "preventive", fits: true, action: "Show staff how to spot a fake sign-in page" },
            { id: "listonly", label: "Rely on the email filter's list of known domains", kind: "preventive", fits: false, note: "That is today's partial cover. A list knows only what has been seen before, and the group can swap in a new domain." },
          ],
        },
        {
          id: "g2",
          accept: ["build"],
          notes: {
            behave: "There are no known indicators for it to sit beside: nothing watches for it at all. The first job is a rule that will.",
            keep: "No rule covers it today. There is nothing to keep yet.",
          },
          minLayers: 1,
          controls: [
            { id: "newdevice", label: "Alert when a new MFA device is added to any account", kind: "detective", fits: true, action: "Alert on every new MFA device" },
            { id: "approve", label: "Allow a new MFA device only after a call to the IT company", kind: "preventive", fits: true, action: "New MFA devices only after a call" },
            { id: "remove", label: "If a device is not the member of staff's, remove it and reset the password", kind: "corrective", fits: true, action: "Remove unknown devices, reset the password" },
            { id: "monthly", label: "Make every member of staff change their password monthly", kind: "preventive", fits: false, note: "A new password does not remove a device the group has added: the device is their way back in." },
          ],
        },
        {
          id: "g3",
          accept: ["build"],
          notes: {
            behave: "There are no known indicators for it to sit beside: nothing watches for it at all. The first job is a rule that will.",
            keep: "No rule covers it today. There is nothing to keep yet.",
          },
          minLayers: 1,
          controls: [
            { id: "burst", label: "Alert when one mailbox sends many emails with links to colleagues in a short time", kind: "detective", fits: true, action: "Alert on a burst of link emails to colleagues" },
            { id: "phone", label: "Tell staff to check by phone before signing in from a colleague's email link", kind: "preventive", fits: true, action: "Check by phone before signing in from a link" },
            { id: "pull", label: "Lock the sending mailbox and remove its emails from every inbox", kind: "corrective", fits: true, action: "Lock the mailbox, pull its emails" },
            { id: "feed", label: "Wait for the national feed to list these emails' details", kind: "detective", fits: false, note: "These emails come from a real colleague's mailbox inside the practice. No feed will ever list them." },
          ],
        },
        {
          id: "g4",
          accept: ["keep"],
          notes: {
            behave: "It already has behaviour cover: the upload rule, quiet and both alerts real. Keep it, and test it.",
            build: "A rule already covers it: the upload rule, and both of its alerts were real. Keep it, and test it.",
          },
          minLayers: 1,
          controls: [
            { id: "test", label: "Keep the large-upload rule, and test each month that it still fires", kind: "detective", fits: true, action: "Test the upload rule each month" },
            { id: "block", label: "Block uploads to personal cloud storage from practice laptops", kind: "preventive", fits: true, action: "Block personal cloud storage on laptops" },
            { id: "isolate", label: "Isolate a laptop with the EDR when the upload rule fires", kind: "corrective", fits: true, action: "Isolate the laptop when it fires" },
            { id: "off", label: "Switch the upload rule off: it only fired twice", kind: "detective", fits: false, note: "Twice, both real, is a rule you can trust. Quiet is not the same as useless." },
          ],
        },
      ],
      stuck: {
        nudge: "For each technique ask: does something already see it, does only a list of known things see it, or does nothing see it? That gives the treatment. Then pick controls that stop it, spot it, or put things right afterwards.",
        hint: "Phishing needs behaviour cover beside its list. The MFA device and the colleague emails need a detection built. The upload rule is kept and tested. Relying on the list, monthly passwords, waiting for the feed and switching a rule off fit nothing. Your top two need two layers.",
        why: "Indicators catch the known; behaviour catches the new. A gap with nothing watching needs a detection first, and a trusted rule is kept and tested, not switched off.",
        answer: [
          "G1: add behaviour cover. Block the advisory's addresses and domains (preventive); if it is in your top two, add an alert on sign-ins from countries never used (detective)",
          "G2: build a detection. Alert on every new MFA device (detective); if it is in your top two, add removing unknown devices (corrective) or allowing new ones only after a call (preventive)",
          "G3: build a detection. Alert on a burst of link emails to colleagues (detective); if it is in your top two, add checking by phone (preventive)",
          "G4: keep and test the rule. Test the upload rule each month (detective); if it is in your top two, add blocking personal cloud storage (preventive)",
        ],
      },
    },
    {
      id: "write",
      kind: "write",
      title: "Write it for the practice manager",
      minutes: 5,
      summary: "Your answers become a one-page detection plan. You write the two-sentence opening in plain English, then compare it with a model answer.",
      prompt: "Write the two-sentence opening of your detection plan for the practice manager: where Bramblemoor is most blind to this group, in plain English, and what you change first.",
      placeholder: "The group would most likely get in...",
      minWords: 20,
      mention: {
        anyOf: ["phishing", "sign-in", "fake", "email", "mfa", "device", "colleague", "advisory", "group", "fraud", "domain", "filter", "rule", "alert", "bramblemoor", "cloud", "upload"],
        hint: "name the gap in Bramblemoor's own terms: such as the phishing emails, the MFA device or the colleague emails",
      },
      model: "The fraud group in this month's advisory starts with phishing emails that lead to a fake sign-in page, and today we only block links already on a list, so a new one would get through unseen. This week we block the addresses and domains the advisory lists, add an alert for sign-ins from countries the practice never works in, and build an alert for any new MFA device added to an account.",
      checks: [
        { id: "top", label: "Names the phishing emails and fake sign-in page as the biggest blind spot", match: [/phish\w*|\b(fake|false|copycat)\b[^.]{0,20}\b(sign ?in|log ?in|page|site|website|e ?mails?)\b|\b(sign ?in|log ?in) page\b|\be ?mails?\b[^.]{0,40}\b(links?|fake)\b/] },
        { id: "first", label: "Says what changes first", match: [/(?<!only )\bblock(ing)?\b(?! links already)|\balerts?\b|\bload\w*|\bbuild\w*|\badd(ing)?\b|\b(new|write|switch on|turn on|set up)\b[^.]{0,20}\b(rules?|warnings?)\b|\bwarn us\b|\bflag\b/] },
        { id: "next", label: "Mentions another gap: the MFA device or the colleague emails", match: [/\bmfa\b|multi ?factor|\bdevices?\b|colleagues?|new phone|second (factor|step)|\be ?mails?\b[^.]{0,30}\b(between staff|from (inside|staff)|internal)\b/] },
      ],
      stuck: {
        nudge: "Write it for someone who has never heard of ATT&CK. How would the group most likely get in unseen, and what changes this week?",
        hint: "Lead with the phishing emails: how the group starts, and only a list of known domains in the way. Then say what you block and what alerts you add first.",
        why: "A practice manager reads the first two sentences and decides. The blind spot the group is most likely to use, and the first changes, belong in them, in plain words.",
        answer: [
          "The fraud group in this month's advisory starts with phishing emails that lead to a fake sign-in page, and today we only block links already on a list, so a new one would get through unseen.",
          "This week we block the addresses and domains the advisory lists, add an alert for sign-ins from countries the practice never works in, and build an alert for any new MFA device added to an account.",
        ],
      },
    },
  ],
  reflectionMinutes: 5,
  reflection: [
    {
      id: "q1",
      topic: { id: "m15t1", title: "Signatures vs behaviour" },
      question: "This spring the renamed tool slipped past the file name rule. Why?",
      options: [
        { id: "a", label: "The rule had been switched off for the whole of the spring", reason: "Nothing says it was off. It was on, and still missed, because it only knew one name." },
        { id: "b", label: "Behaviour rules always miss renamed files", reason: "It is the other way round: behaviour watches what a tool does, whatever it is called." },
        { id: "c", label: "It knew one name, and a new one made it unknown", reason: "Right. A signature matches the known. Change one detail and it is blind, which is why behaviour cover sits beside it." },
        { id: "d", label: "The EDR only checks file names once a month", reason: "Nothing says that. The rule checked, and the new name simply did not match." },
      ],
      answer: "c",
    },
    {
      id: "q2",
      topic: { id: "m15t2", title: "Indicators of compromise" },
      question: "The email filter blocks links on the national feed. Why does that only partly cover phishing?",
      options: [
        { id: "a", label: "A list knows only domains seen before; new ones pass", reason: "Right. An indicator exists only after an attack is seen, and a domain is cheap to swap. Pair it with behaviour." },
        { id: "b", label: "The national feed is not allowed to list domains", reason: "Feeds share domains all the time: that is what the filter reads. The limit is that they are only the known ones." },
        { id: "c", label: "Phishing emails never contain any links at all", reason: "These ones lead to a fake sign-in page, through a link. The trouble is the link's domain may be new." },
        { id: "d", label: "Blocking a domain tells the group that it has been seen", reason: "Perhaps, but that is not why the cover is partial. A new domain is simply not on the list yet." },
      ],
      answer: "a",
    },
    {
      id: "q3",
      topic: { id: "m15t3", title: "Threat intelligence" },
      question: "The advisory rated high on all three, the news article low. What made the difference?",
      options: [
        { id: "a", label: "It came from an official source, so it is true", reason: "Where it came from is not what made it useful. It was about this trade, gave things to do, and was current." },
        { id: "b", label: "It was longer, more detailed and more technical than the article", reason: "Length is not the test. Relevant, actionable and timely is." },
        { id: "c", label: "The article was about last year, so it was untrue", reason: "It may well be true. It is just not about Bramblemoor, gives nothing to do, and is old." },
        { id: "d", label: "It named this trade, what to do, and this week's details", reason: "Right. Useful intelligence is relevant, actionable and timely. The article was data, not intelligence." },
      ],
      answer: "d",
    },
    {
      id: "q4",
      topic: { id: "m15t4", title: "Mapping to MITRE ATT&CK" },
      question: "Why map the group's techniques against your own rules at all?",
      options: [
        { id: "a", label: "It does away with the need to tune your noisy rules", reason: "Tuning is still needed. Mapping shows where you are blind; tuning makes what you see trustworthy." },
        { id: "b", label: "It shows which steps you would see and which you would not", reason: "Right. For each technique, ask: would we detect this? The gaps become your prioritised list." },
        { id: "c", label: "ATT&CK names exactly which group is behind each attack", reason: "ATT&CK describes behaviour: tactics and techniques. It is a map of how, not a list of who." },
        { id: "d", label: "A rule only starts working once it has a tactic name", reason: "A rule works the same whatever you call it. The map is for seeing coverage and gaps." },
      ],
      answer: "b",
    },
    {
      id: "q5",
      topic: { id: "m15t5", title: "Cutting through the noise" },
      question: "The out-of-hours rule fired 412 times and 2 were real. Why tune it rather than switch it off?",
      options: [
        { id: "a", label: "More alerts mean more attacks are being stopped", reason: "More alerts is not more security. 410 false alarms make the 2 real ones easier to miss." },
        { id: "b", label: "Switching any rule off would break the law on monitoring staff", reason: "No law sets which rules to run. The reason is that it does catch real cases." },
        { id: "c", label: "It catches real cases; tuning keeps them and cuts the noise", reason: "Right. Tuning keeps what catches real threats and cuts what wastes time, so the alert is trusted again." },
        { id: "d", label: "The noise keeps analysts alert and in practice", reason: "Noise does the opposite: it causes fatigue, and real alerts get ignored." },
      ],
      answer: "c",
    },
  ],
  deliverable: {
    title: "Bramblemoor Conveyancing: before they come for us",
    subtitle: "For the practice manager \u00b7 practice exercise \u00b7 Cyber Pro Module 15 Extension",
    fileName: "bramblemoor-detection-plan",
    heading: "A one-page detection plan, written by you",
    register: "gaps",
    treat: "close",
    tables: [{ from: "rules", heading: "Our detection rules, reviewed" }],
    opening: "write",
    topCheck: "top",
    topNote: {
      met: "Your opening names the same biggest blind spot as the model answer: the phishing emails, with only a list of known domains in the way.",
      missed: "The model answer leads with the phishing emails, how the group starts, where only a list of known domains stands in the way: compare your opening with it.",
    },
    notes: [
      "Lists of known indicators catch only what has been seen before: pair them with behaviour cover.",
      "Each of the group's techniques was checked against our own rules: the gaps are this plan.",
      "A quiet rule whose alerts are real is kept and tested; a noisy one is tuned, not switched off.",
    ],
  },
  doneLine: "It is another piece of evidence for the portfolio you assemble in Module 21.",
};

export default module15Extension;
