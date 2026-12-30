import type { ExtensionManifest } from "./types";

/* Module 11 Extension: "What we fix first". Nothing new is taught: all five
 * Module 11 topics (vulnerability, exploit, zero-day, CVE and CVSS; the
 * patch race; reading an advisory; prioritising by severity, exposure and
 * exploitation; end-of-life software) are used at once on one small chain
 * of opticians, with Module 1's risk grid and kinds of control. Tidewell
 * Opticians is made up, and so are the products in its advisories. The
 * learner reads advisories and decides fixes; nothing is tested or attacked.
 *
 * Fact table (every task, hint, reflection reason and the debrief draws only
 * on these, all of which are on screen):
 * - Tidewell Opticians: three shops and a head office, 18 people. An outside
 *   IT company looks after the computers and installs updates at a visit
 *   once a quarter; the plan moves that to every month.
 * - Remote-access box: staff use it from home all day to reach the booking
 *   system and patient records. The whole internet can reach it. Version
 *   7.1. Updating restarts it and cuts every connection for about ten
 *   minutes. The IT company can set it to let in only staff's home
 *   connections, in minutes.
 * - Booking site: open to the internet; calendar plug-in version 3.2; holds
 *   bookings and customers' contact details.
 * - File server (head office): every patient record; only office PCs can
 *   reach it; the patient-record software runs on it, so updates are tested
 *   first.
 * - Retinal-camera PCs, one per shop: Windows 7, past end of life, no more
 *   patches ever; the camera software runs only on them; each is on its
 *   shop's network with internet for the camera maker's remote support; the
 *   IT company's scan lists 14 unfixed flaws on each.
 * - Email is a cloud service; Tidewell runs no email server of its own.
 * - Advisories this week: A (remote-access box 7.0 to 7.2.0, fixed in
 *   7.2.1, CVSS 9.8 critical, exploited in the wild); B (calendar plug-in
 *   before 3.4, fixed in 3.4, CVSS 6.5 medium, proof-of-concept code
 *   published, no attacks reported yet); C (file-server system, all current
 *   versions, fixed in this month's update, CVSS 9.1 critical, no known
 *   exploitation, no public code); D (remote-access box 5.0 to 5.8, fixed
 *   in 5.9, CVSS 8.8 high, exploited in the wild); E (email server software,
 *   all versions before this week's update, CVSS 9.0 critical, exploited in
 *   the wild). */

const module11Extension: ExtensionManifest = {
  module: 11,
  unit: "module-11-ext",
  title: "What we fix first",
  rowTitle: "Extension: what we fix first",
  rowSummary: "Read five advisories for a small chain of opticians, rank four flaws on a risk grid, decide how to fix each, win the race on the most urgent one, and write a one-page patch plan. Harder than the labs, and yours to keep.",
  minutes: 45,
  intro: "Module 11 closed Act 2 with the flaws attacks use and the discipline that defeats them: the language of vulnerabilities, the patch race, reading an advisory, deciding what to fix first, and end-of-life software. Here you use all of it at one small chain of opticians, the week five advisories landed at once.",
  brief: {
    from: "From the owner",
    initials: "TO",
    quote: "\"Five security advisories landed this week, the IT company's scan lists dozens more flaws, and they only visit once a quarter. We cannot fix everything at once. Can you give me one page: what we fix first, how, and why?\"",
    note: "Tidewell Opticians is a made-up chain of three opticians' shops, 18 people, built for this exercise, and so are the products in its advisories. Everything happens on paper and in your browser: you read the advisories, you do not test anything.",
  },
  notes: {
    file: "tidewell-notes.txt \u00b7 your visit",
    place: "Tidewell Opticians",
    items: [
      { lead: "The company", text: "has three shops and a head office, 18 people. An outside IT company looks after the computers, and installs updates at a visit once a quarter." },
      { lead: "Remote-access box", text: ": staff use it from home all day to reach the booking system and patient records. The whole internet can reach it. It runs version 7.1. Updating it restarts it, which cuts every connection for about ten minutes. The IT company can set it to let in only staff's home connections, in minutes." },
      { lead: "Booking site", text: ": open to the internet. Its calendar plug-in is version 3.2. It holds bookings and customers' contact details." },
      { lead: "File server", text: ": in the head office, with every patient record. Only office PCs can reach it. The patient-record software runs on it, so updates are tested first." },
      { lead: "Retinal-camera PCs", text: ": one per shop, on Windows 7, past end of life: no more patches, ever. The camera software runs only on them. Each is on its shop's network, with internet for the camera maker's remote support. The scan lists 14 unfixed flaws on each." },
      { lead: "Email", text: "is a cloud service. Tidewell runs no email server of its own." },
    ],
  },
  tasks: [
    {
      id: "advisories",
      kind: "classify",
      title: "Read the advisories",
      minutes: 7,
      summary: "Five security advisories landed this week. For each, say whether it applies to Tidewell, then read its urgency signal.",
      label: "This week's advisories \u00b7 five",
      itemHead: "Advisory",
      fields: [
        {
          id: "applies",
          label: "Does it apply to us?",
          name: "whether it applies to Tidewell",
          miss: "Not quite. Find the product in the site notes: does Tidewell run it, and is its version in the affected range?",
          options: [
            { id: "yes", label: "Yes: we run an affected version", short: "Yes" },
            { id: "version", label: "No: our version is not affected", short: "No: not our version" },
            { id: "notrun", label: "No: we do not run that product", short: "No: not our product" },
          ],
        },
        {
          id: "urgency",
          label: "Urgency signal",
          name: "the urgency signal",
          miss: "That is not what this advisory says. Find its line about whether anyone is using the flaw.",
          options: [
            { id: "wild", label: "Exploited in the wild", short: "Exploited in the wild" },
            { id: "poc", label: "Exploit code is public", short: "Exploit code public" },
            { id: "none", label: "No known exploitation", short: "No known exploitation" },
          ],
        },
      ],
      items: [
        {
          id: "a",
          label: "Advisory A: the remote-access box",
          short: "advisory A",
          sheet: "A: remote-access box",
          detail: "Versions 7.0 to 7.2.0 are affected; fixed in 7.2.1. CVSS 9.8 (critical). The maker says the flaw is being exploited in the wild.",
          accept: { applies: ["yes"], urgency: ["wild"] },
          why: "Tidewell's box runs 7.1, inside the affected range. Exploited in the wild is the strongest urgency signal there is.",
          notes: {
            applies: {
              version: "The box runs 7.1, and 7.0 to 7.2.0 are affected. It applies.",
              notrun: "Tidewell does run the remote-access box: staff use it from home all day.",
            },
            urgency: {
              poc: "It is worse than published code: the maker says it is being exploited now.",
              none: "The advisory says exploited in the wild, the strongest signal there is.",
            },
          },
        },
        {
          id: "b",
          label: "Advisory B: the booking calendar plug-in",
          short: "advisory B",
          sheet: "B: booking calendar plug-in",
          detail: "Versions before 3.4 are affected; fixed in 3.4. CVSS 6.5 (medium). Proof-of-concept exploit code has been published. No attacks reported yet.",
          accept: { applies: ["yes"], urgency: ["poc"] },
          why: "The site runs 3.2, so it is affected. Published exploit code usually means real attacks follow quickly, whatever the score.",
          notes: {
            applies: {
              version: "The plug-in is version 3.2, and everything before 3.4 is affected. It applies.",
              notrun: "Tidewell's booking site does use this calendar plug-in, version 3.2.",
            },
            urgency: {
              wild: "No attacks are reported yet. What is public is the exploit code.",
              none: "Proof-of-concept code has been published: that is a strong urgency signal.",
            },
          },
        },
        {
          id: "c",
          label: "Advisory C: the file server's operating system",
          short: "advisory C",
          sheet: "C: file-server system",
          detail: "All current versions are affected; fixed in this month's update. CVSS 9.1 (critical). No known exploitation, and no public exploit code.",
          accept: { applies: ["yes"], urgency: ["none"] },
          why: "It applies, and it is critical. But nobody is known to be using it yet: severe, not yet pressing.",
          notes: {
            applies: {
              version: "All current versions are affected, so Tidewell's file server is too.",
              notrun: "Tidewell does run it: it is the system on the head-office file server.",
            },
            urgency: {
              wild: "Nobody is known to be using it. Critical is its severity, not its urgency signal.",
              poc: "No exploit code is public for this one.",
            },
          },
        },
        {
          id: "d",
          label: "Advisory D: the remote-access box, older versions",
          short: "advisory D",
          sheet: "D: remote-access box, version 5",
          detail: "Versions 5.0 to 5.8 are affected; fixed in 5.9. CVSS 8.8 (high). Exploited in the wild.",
          accept: { applies: ["version"], urgency: ["wild"] },
          why: "It is being exploited, but only in version 5. Tidewell's box runs 7.1, so this one needs no action.",
          notes: {
            applies: {
              yes: "Tidewell's box runs 7.1, outside the range 5.0 to 5.8. It does not apply.",
              notrun: "Tidewell does run this product. It is the version that is not affected.",
            },
            urgency: {
              poc: "The advisory says more than published code: exploited in the wild.",
              none: "The advisory says exploited in the wild. It just does not apply to Tidewell's version.",
            },
          },
        },
        {
          id: "e",
          label: "Advisory E: an email server",
          short: "advisory E",
          sheet: "E: email server software",
          detail: "Email server software, all versions before this week's update. CVSS 9.0 (critical). Exploited in the wild.",
          accept: { applies: ["notrun"], urgency: ["wild"] },
          why: "Tidewell's email is a cloud service; it runs no email server of its own. Exploited or not, it is not Tidewell's to patch.",
          notes: {
            applies: {
              yes: "Tidewell runs no email server: its email is a cloud service.",
              version: "It is not a question of version: Tidewell does not run an email server at all.",
            },
            urgency: {
              poc: "The advisory says exploited in the wild.",
              none: "The advisory says exploited in the wild. It just is not a product Tidewell runs.",
            },
          },
        },
      ],
      stuck: {
        nudge: "For each advisory, find the product in the site notes. Does Tidewell run it, and is its version in the affected range? Then find the line that says whether anyone is using the flaw.",
        hint: "Three of them apply. One covers a version range Tidewell's box is not in, and one is for a product Tidewell does not run. Three say exploited in the wild.",
        why: "An advisory answers four questions: which flaw, and does it apply to us; how severe; how urgent; what to do. Read for the decision, and two of these need nothing at all.",
        answer: [
          "Advisory A: yes, we run 7.1. Exploited in the wild",
          "Advisory B: yes, we run 3.2. Exploit code is public",
          "Advisory C: yes. No known exploitation",
          "Advisory D: no, our version is not affected. Exploited in the wild",
          "Advisory E: no, we do not run an email server. Exploited in the wild",
        ],
      },
    },
    {
      id: "rank",
      kind: "register",
      title: "Rank what to fix first",
      minutes: 10,
      summary: "Write each of four flaws as how exposed it is and what it could give an attacker, then place it on the grid. Your top-right flaw is the first thing Tidewell fixes. One square out still counts, unless it changes which two flaws come first.",
      words: {
        compose: "Write each flaw \u00b7 how exposed it is + what it could give",
        lead: "Flaw",
        misfit: "That does not fit this flaw. Check the site notes for the system it is on.",
        needs: "how exposed it is, what it could give an attacker and a square on the grid",
      },
      slots: [
        {
          id: "exposure",
          label: "How exposed it is",
          options: [
            { id: "internet", label: "Open to the whole internet", phrase: "open to the whole internet" },
            { id: "office", label: "Reachable from office PCs only", phrase: "reachable from office PCs only" },
            { id: "shop", label: "On a shop network, with internet", phrase: "on a shop network with internet" },
            { id: "isolated", label: "Cut off from every network", phrase: "cut off from every network" },
          ],
        },
        {
          id: "gives",
          label: "What it could give an attacker",
          options: [
            { id: "network", label: "A way into the office and its records", phrase: "a way into the office and its records" },
            { id: "bookings", label: "Bookings and customer contact details", phrase: "bookings and customer contact details" },
            { id: "records", label: "Every patient record", phrase: "every patient record" },
            { id: "camera", label: "Eye images and a foothold in a shop", phrase: "eye images and a foothold in a shop" },
          ],
        },
      ],
      sentence: "{lead}, {exposure}, could give an attacker {gives}.",
      items: [
        {
          id: "r1",
          code: "R1",
          lead: "The remote-access box flaw",
          accept: { exposure: ["internet"], gives: ["network", "records"] },
          place: { x: 2, y: 2 },
          top: true,
          misfit: "Check the site notes on the remote-access box: who can reach it, and what do staff reach through it?",
          why: "Likely: it is being exploited now, and the whole internet can reach it. High: it is the way in to the office and every record. This is the top of the list.",
        },
        {
          id: "r2",
          code: "R2",
          lead: "The booking plug-in flaw",
          accept: { exposure: ["internet"], gives: ["bookings"] },
          place: { x: 2, y: 1 },
          misfit: "Check the site notes on the booking site: who can reach it, and what does it hold?",
          why: "Likely: exploit code is public and the site faces the internet, so attacks usually follow fast. Medium: it holds bookings and contact details, not patient records.",
        },
        {
          id: "r3",
          code: "R3",
          lead: "The file server flaw",
          accept: { exposure: ["office"], gives: ["records"] },
          place: { x: 0, y: 2 },
          misfit: "Check the site notes on the file server: who can reach it, and what does it hold?",
          why: "Unlikely for now: only office PCs can reach it, and nobody is known to be using the flaw. High: it holds every patient record. A high score, but not the first fix.",
        },
        {
          id: "r4",
          code: "R4",
          lead: "The camera PCs' old Windows",
          accept: { exposure: ["shop"], gives: ["camera"] },
          place: { x: 1, y: 1 },
          misfit: "Check the site notes on the retinal-camera PCs: what network are they on, and what is on them?",
          why: "Possible: its flaws are known and will never be fixed, and it has internet for support. Medium: eye images, and a foothold in one shop.",
        },
      ],
      first: { ids: ["r1", "r2"], line: "Only one square out, but it changes which two flaws are fixed first. Compare the flaws again: who can reach each system, and is anyone using the flaw, or is the code for it public?" },
      grid: { x: ["Unlikely", "Possible", "Likely"], y: ["Low", "Medium", "High"], xAxis: "how likely it is to be used against Tidewell", yAxis: "how much it would hurt" },
      stuck: {
        nudge: "For each flaw, find its system in the site notes. Who can reach it, is anyone using the flaw, and what would an attacker get?",
        hint: "The box is exploited now, open to the internet, and leads to the records: likely and high. The plug-in is likely but reaches less. The file server holds the most, but only office PCs reach it. The camera PCs sit in the middle.",
        why: "Priority blends severity, exposure and exploitation. A critical score inside the office can wait behind a flaw that is being used now, on a system the whole internet can reach.",
        answer: [
          "R1 the remote-access box: open to the whole internet, a way into the office and its records. Likely, High",
          "R2 the booking plug-in: open to the whole internet, bookings and contact details. Likely, Medium",
          "R3 the file server: reachable from office PCs only, every patient record. Unlikely, High",
          "R4 the camera PCs: on a shop network with internet, eye images and a foothold. Possible, Medium",
        ],
      },
    },
    {
      id: "fix",
      kind: "treat",
      title: "Decide each fix",
      minutes: 10,
      summary: "Pick a treatment for each flaw, then choose controls and tag them preventive, detective or corrective. The check: your top two flaws each need more than one layer.",
      from: "rank",
      /* The two highest flaws on the learner's own grid in task 2 need two layers each. */
      top: { count: 2, layers: 2 },
      treatments: [
        { id: "now", label: "Patch tonight", note: "The fix is out and the danger is now: it goes on at the first safe moment, not at the next visit." },
        { id: "limit", label: "Limit now, patch after testing", note: "When a patch must be tested first, you cut exposure today and patch as soon as it is safe." },
        { id: "cycle", label: "Patch in the monthly cycle", note: "Fixes that are not pressing go in a regular monthly cycle, after the urgent ones. That means updates every month, not once a quarter." },
        { id: "contain", label: "Contain, and plan to replace", note: "No patch will ever come, so you cut it off, watch it, and plan its replacement." },
      ],
      items: [
        {
          id: "r1",
          accept: ["now"],
          notes: {
            limit: "There is nothing to test first: the fixed version is out, and installing it needs only a ten-minute restart. Patch tonight.",
            cycle: "A month is far too long: it is being exploited now, and the whole internet can reach it.",
            contain: "A patch exists, so there is no need to cut staff off from working at home. Patch tonight.",
          },
          minLayers: 1,
          controls: [
            { id: "patch", label: "Install the fixed version, 7.2.1, tonight after the shops close", kind: "preventive", fits: true, action: "Update the box to 7.2.1 tonight" },
            { id: "logs", label: "Check the box's logs for signs that someone got in before the patch", kind: "detective", fits: true, action: "Check its logs for a break-in" },
            { id: "reset", label: "If the logs show a break-in, reset every staff remote-access password", kind: "corrective", fits: true, action: "Reset staff passwords if it was broken into" },
            { id: "wait", label: "Leave it for the IT company's next quarterly visit", kind: "preventive", fits: false, note: "A quarterly visit loses the race: this flaw is being used now, on a box the whole internet can reach." },
          ],
        },
        {
          id: "r2",
          accept: ["now", "limit"],
          notes: {
            limit: "That works too: switching the plug-in off today closes the door while the update is tested.",
            cycle: "Public exploit code on a site the internet can reach means attacks usually follow fast. A month gives attackers the first move.",
            contain: "A fix exists. Update the plug-in, or switch it off until you do.",
          },
          minLayers: 1,
          controls: [
            { id: "update", label: "Update the calendar plug-in to version 3.4", kind: "preventive", fits: true, action: "Update the plug-in to 3.4" },
            { id: "off", label: "Switch the plug-in off until it is updated", kind: "preventive", fits: true, action: "Plug-in off until it is updated" },
            { id: "watch", label: "Watch the booking site's logs for odd activity", kind: "detective", fits: true, action: "Watch the booking site's logs" },
            { id: "waitattack", label: "Wait until attacks on the plug-in are reported", kind: "preventive", fits: false, note: "Published exploit code means attacks usually follow quickly. Waiting for proof gives attackers the first move." },
          ],
        },
        {
          id: "r3",
          accept: ["limit", "cycle"],
          notes: {
            now: "It needs testing first: the patient-record software runs on it, and nobody is known to be using the flaw. Patching it blind tonight could stop the shops' work.",
            contain: "A patch exists, and the server holds every record the shops need. Test the update, then apply it.",
          },
          minLayers: 1,
          controls: [
            { id: "test", label: "Test the update on a copy of the server, then apply it", kind: "preventive", fits: true, action: "Test the update on a copy, then apply it" },
            { id: "restrict", label: "Make sure only office PCs can reach the file server", kind: "preventive", fits: true, action: "Only office PCs reach the file server" },
            { id: "alert", label: "Alert on unusual access to the file server", kind: "detective", fits: true, action: "Alerts on unusual file-server access" },
            { id: "skip", label: "Skip it: the server is inside the office, so it is safe", kind: "preventive", fits: false, note: "Inside buys a little time, not safety. It is critical and holds every record, so it is fixed, after testing." },
          ],
        },
        {
          id: "r4",
          accept: ["contain"],
          notes: {
            now: "No patch will ever come for Windows 7: it is past end of life. Contain it instead.",
            limit: "There is nothing to test and nothing to install: no patch will ever come. Contain it, and plan to replace it.",
            cycle: "No monthly cycle will ever bring a patch for Windows 7. Contain it, and plan to replace it.",
          },
          minLayers: 1,
          controls: [
            { id: "cut", label: "Take each camera PC off the internet, on its own network", kind: "preventive", fits: true, action: "Camera PCs off the internet, on their own network" },
            { id: "support", label: "Let the camera maker connect only by arrangement, when needed", kind: "preventive", fits: true, action: "Camera maker connects only by arrangement" },
            { id: "watch", label: "Watch the camera PCs closely for odd activity", kind: "detective", fits: true, action: "Watch the camera PCs closely" },
            { id: "updates", label: "Install the latest Windows 7 security updates", kind: "preventive", fits: false, note: "None will come: Windows 7 is past end of life. That is why the camera PCs are contained instead." },
          ],
        },
      ],
      stuck: {
        nudge: "For each flaw ask: is there a patch, must it be tested first, and is anyone using the flaw now? That gives the treatment. Then pick controls that stop it, spot it, or put things right afterwards.",
        hint: "The box is patched tonight. The plug-in is updated now, or switched off until it is. The file server is fixed after testing. The camera PCs will never get a patch. Waiting, skipping and Windows 7 updates fit nothing. Your top two need two layers.",
        why: "Patching wins the race. When you cannot patch at once, you cut exposure and watch. For a system that can never be patched, containment buys time while you replace it.",
        answer: [
          "R1: patch tonight. Install 7.2.1 tonight (preventive), and check its logs (detective)",
          "R2: patch tonight, or limit now. Update to 3.4 (preventive) or switch the plug-in off (preventive), and watch the logs (detective)",
          "R3: limit now and patch after testing, or the monthly cycle. Test, then apply (preventive); office-only access (preventive) and alerts (detective) fit too",
          "R4: contain, and plan to replace. Off the internet, on its own network (preventive); support by arrangement (preventive) and watching it (detective) fit too",
        ],
      },
    },
    {
      id: "race",
      kind: "chain",
      title: "Win the race",
      minutes: 7,
      summary: "Put what happens after advisory A in order, from the fix coming out to an attacker inside. Then pick what Tidewell does until tonight's restart.",
      orderLabel: "After advisory A \u00b7 first step at the top",
      steps: [
        { id: "publish", label: "The maker publishes advisory A, with the fixed version" },
        { id: "study", label: "More attackers study the fix, and learn a flaw that only a few were using" },
        { id: "scan", label: "They scan the internet for boxes still on an affected version" },
        { id: "find", label: "Their scan finds Tidewell's box, still on 7.1" },
        { id: "inside", label: "They use the flaw to get into the office network" },
      ],
      start: ["scan", "inside", "publish", "find", "study"],
      pick: {
        question: "Using the order above: the restart has to wait until the shops close tonight. What does Tidewell do until then?",
        noun: "answer",
        cue: "pick what Tidewell does until the restart",
        wrongLine: "does not keep Tidewell safe until the restart",
        answer: "limit",
        options: [
          { id: "nothing", label: "Nothing more: the fix is out, so the race is won", reason: "A fix that is not installed protects nothing. The scan for boxes still on an affected version can find Tidewell's this afternoon." },
          { id: "quiet", label: "Ask the maker to keep the advisory quiet until tonight", reason: "It is already public, and attackers read it too. The race began the moment it was published." },
          { id: "limit", label: "Let only staff's home connections in, and watch its logs", reason: "Right. Cutting who can reach the box takes it out of the scan's reach, and its logs show anything that gets through. Then the patch goes on tonight." },
          { id: "reports", label: "Wait until the maker reports attacks on boxes like Tidewell's", reason: "The maker already says the flaw is being exploited in the wild. Waiting longer only gives attackers more time." },
        ],
      },
      stuck: {
        nudge: "Start the moment the fix goes public. Who reads an advisory, apart from Tidewell?",
        hint: "Published, studied, scanned for, found, then used. For the question, look at the scan: what would stop it reaching Tidewell's box before tonight?",
        why: "A published patch is a starting gun for both sides. When you cannot patch at once, you reduce exposure and watch, then patch at the first safe moment.",
        answer: [
          "The maker publishes advisory A, with the fix",
          "More attackers study the fix, and learn the flaw",
          "They scan the internet for unpatched boxes",
          "The scan finds Tidewell's box on 7.1",
          "They use the flaw to get into the office network",
          "Until tonight: let only staff's home connections in, and watch its logs",
        ],
      },
    },
    {
      id: "write",
      kind: "write",
      title: "Write it for the owner",
      minutes: 6,
      summary: "Your answers become a one-page patch plan. You write the two-sentence opening in plain English, then compare it with a model answer.",
      prompt: "Write the two-sentence opening of your patch plan for the owner: the most urgent problem in plain English, and what to do first.",
      placeholder: "The most urgent problem is...",
      minWords: 20,
      mention: {
        anyOf: ["remote", "box", "vpn", "advisory", "plug-in", "plugin", "booking", "file server", "server", "camera", "retinal", "windows", "patch", "update", "flaw", "record", "tidewell", "shop", "exploit"],
        hint: "name the problem in Tidewell's own terms: such as the remote-access box, the booking plug-in or the camera PCs",
      },
      model: "The most urgent problem is the remote-access box: attackers are using a flaw in it right now, and the whole internet can reach it. Tonight we install the fix and limit who can reach it until then; the booking plug-in is updated this week, the file server after testing, the camera PCs come off the internet until they are replaced, and from now on updates go on every month, not once a quarter.",
      checks: [
        { id: "top", label: "Names the remote-access box as the most urgent problem", anyOf: ["remote-access", "remote access", "box", "vpn", "advisory a"] },
        { id: "first", label: "Says what to do first", anyOf: ["tonight", "today", "patch", "install", "update", "7.2.1"] },
        { id: "often", label: "Says updates go on more often than once a quarter", match: [/\b(every|each|once a|per) (week|month|fortnight)\b|\b(monthly|weekly|fortnightly)\b|\bmore often\b|\bmore regular\w*|\b(not|never|instead of|rather than|no longer|stop|without)\b[^.]{0,40}\b(quarter(ly)?|three months)\b/] },
        { id: "next", label: "Mentions another fix: the plug-in, the file server or the camera PCs", anyOf: ["plug-in", "plugin", "booking", "file server", "camera", "windows 7", "retinal"] },
      ],
      stuck: {
        nudge: "Write it for someone who has never heard the word CVSS. What could get an attacker in today, and what happens tonight?",
        hint: "Lead with the remote-access box: being exploited now, and open to the whole internet. Then say what happens tonight, what comes next for the others, and how often updates go on from now on.",
        why: "An owner reads the first two sentences and decides. The flaw that could let an attacker in today, and the first actions, belong in them, in plain words.",
        answer: [
          "The most urgent problem is the remote-access box: attackers are using a flaw in it right now, and the whole internet can reach it.",
          "Tonight we install the fix and limit who can reach it until then; the booking plug-in is updated this week, the file server after testing, the camera PCs come off the internet until they are replaced, and from now on updates go on every month, not once a quarter.",
        ],
      },
    },
  ],
  reflectionMinutes: 5,
  reflection: [
    {
      id: "q1",
      topic: { id: "m11t1", title: "What a vulnerability really is" },
      question: "Advisory C's flaw has no known exploit yet. Why is it still on the plan?",
      options: [
        { id: "a", label: "Every flaw with a CVE number must be fixed within a month", reason: "No rule says that. It is on the plan because the weakness is real whether or not anyone has used it yet." },
        { id: "b", label: "A score over 9 means attackers must already be using it", reason: "CVSS scores how bad a flaw is in principle. Whether anyone is using it is a separate question, and here nobody is yet." },
        { id: "c", label: "The weakness is real, and an exploit could appear any day", reason: "Right. A vulnerability exists whether or not anyone has built a way to use it. Once an exploit appears, it becomes urgent." },
        { id: "d", label: "With no exploit yet, it counts as a zero-day, the worst kind", reason: "A zero-day is a flaw attackers use before any fix exists. Advisory C has a fix, and no known use." },
      ],
      answer: "c",
    },
    {
      id: "q2",
      topic: { id: "m11t2", title: "The patch race" },
      question: "Advisory A's fix came out this week. Why does that make the box more urgent, not less?",
      options: [
        { id: "a", label: "The advisory tells attackers too, and they race to unpatched boxes", reason: "Right. A released fix is a starting gun: more attackers study it, and scan for every box still on an affected version." },
        { id: "b", label: "New fixes are often faulty, so the box needs watching more closely", reason: "Some fixes are tested first, but the urgency comes from attackers now knowing about the flaw." },
        { id: "c", label: "The box stops working properly until the fix is installed on it", reason: "Nothing says the box stops. It works perfectly, flaw and all, until someone uses the flaw." },
        { id: "d", label: "A fix only counts once the IT company signs it off at a visit", reason: "Waiting for a quarterly visit is how the race is lost. The fix counts the moment it is installed." },
      ],
      answer: "a",
    },
    {
      id: "q3",
      topic: { id: "m11t3", title: "Reading a vulnerability report" },
      question: "Advisory D is rated high and exploited in the wild. Why did it need no action?",
      options: [
        { id: "a", label: "High flaws can always wait until the critical ones are done", reason: "Nothing about a high rating says wait. D needed no action because it does not apply to Tidewell." },
        { id: "b", label: "Flaws exploited abroad do not reach companies in the UK", reason: "Attacks cross borders easily. D needed no action because Tidewell's box is not an affected version." },
        { id: "c", label: "The maker fixes every affected box itself, from a distance", reason: "Nothing says the maker does that. Tidewell's box simply runs a version D does not cover." },
        { id: "d", label: "It covers versions 5.0 to 5.8, and Tidewell's box runs 7.1", reason: "Right. The first question of any advisory: does it apply to us? Reading the affected versions answers it." },
      ],
      answer: "d",
    },
    {
      id: "q4",
      topic: { id: "m11t4", title: "Prioritising what to fix first" },
      question: "Advisory C scored 9.1, higher than B's 6.5. Why does B still belong ahead of C?",
      options: [
        { id: "a", label: "Lower scores take less time to fix, so they go first", reason: "Effort was not the reason. B goes first because of its exposure and the published exploit code." },
        { id: "b", label: "B faces the internet with public exploit code; C does neither", reason: "Right. Severity is only the first read. Exposure and published exploit code decide the order, which is why the lower score comes first." },
        { id: "c", label: "Booking sites should always rank above file servers in a plan", reason: "Nothing is always. On another day, a file-server flaw being exploited would lead the list." },
        { id: "d", label: "Scores over 9 are usually set too high by the makers", reason: "The score is not the problem. Severity is one factor; exposure and exploitation decide the order here." },
      ],
      answer: "b",
    },
    {
      id: "q5",
      topic: { id: "m11t5", title: "End-of-life, and the human problem" },
      question: "Why are the camera PCs contained, rather than left as they are until their next update?",
      options: [
        { id: "a", label: "Their updates are too large for a shop's internet line", reason: "Size is not the problem. There will be no updates at all." },
        { id: "b", label: "Camera makers do not allow updates on their equipment", reason: "Nothing says the maker forbids it. Windows 7 simply gets no more patches from anyone." },
        { id: "c", label: "Containing them costs less than updating them would", reason: "Cost is not the reason. There is no update to pay for: Windows 7 is past end of life." },
        { id: "d", label: "Windows 7 is past end of life: no update will ever come", reason: "Right. With no patch coming, ever, the flaws only pile up. Cut them off and watch them while the replacement is planned." },
      ],
      answer: "d",
    },
  ],
  deliverable: {
    title: "Tidewell Opticians: what we fix first",
    subtitle: "For the owner \u00b7 practice exercise \u00b7 Cyber Pro Module 11 Extension",
    fileName: "tidewell-patch-plan",
    heading: "A one-page patch plan, written by you",
    register: "rank",
    treat: "fix",
    tables: [{ from: "advisories", heading: "This week's advisories, read" }],
    sections: [
      {
        heading: "Until tonight, and from now on",
        lines: [
          { from: "race", pick: { limit: "Until the fix goes on tonight: only staff's home connections can reach the remote-access box, and its logs are watched." } },
          "From now on: the IT company installs updates every month, not once a quarter. Urgent ones go on within days, without waiting for a visit.",
        ],
      },
    ],
    opening: "write",
    topCheck: "top",
    topNote: {
      met: "Your opening names the same most urgent problem as the model answer: the remote-access box, exploited now and open to the whole internet.",
      missed: "The model answer leads with the remote-access box, which attackers are using now and the whole internet can reach: compare your opening with it.",
    },
    notes: [
      "A published fix is a starting gun: exposed and exploited systems are patched first, and fast.",
      "If you cannot patch at once, cut who can reach it and watch it until you can.",
      "End-of-life systems never get another patch: contain them, and plan their replacement.",
    ],
  },
  doneLine: "It is another piece of evidence for the portfolio you assemble in Module 21.",
};

export default module11Extension;
