import type { ExtensionManifest } from "./types";

/* Module 8 Extension: "After Monday's ransomware". Nothing new is taught: all
 * five Module 8 topics (the malware family, by how it spreads and what it
 * wants; ransomware and why backups beat paying; the routes in; reading the
 * payload from behaviour; studying malware safely) are used at once on one
 * small print shop. Inkwell Print & Sign is made up, and so is everyone in
 * it. The learner reads the evidence on paper; nothing is run, opened or
 * analysed, and no malware is described beyond what the module teaches.
 *
 * Fact table (every task, hint, reflection reason and the debrief draws only
 * on these, all of which are on screen):
 * - Inkwell Print & Sign: 14 people; a design studio, a print room and a
 *   front desk. Customers send artwork by email and on USB sticks.
 * - Monday: ransomware scrambled every office PC, the shared drive and the
 *   backup drive, which stays plugged in beside it. The note demands payment
 *   and threatens to publish customers' artwork. It began on the front-desk
 *   PC, where a "proof approval" attachment was opened on Friday and content
 *   enabled; the attachment downloaded the ransomware, which then copied
 *   itself to every office PC through a Windows flaw fixed months ago that
 *   the PCs had not been updated for.
 * - Also found this week by the IT contractor: a "free font pack" Mia
 *   downloaded six weeks ago, which records every key typed on her PC and
 *   sends it out (so every password she typed since then is changed); code in the shared price-list spreadsheet that runs when it
 *   is opened, adds itself to other spreadsheets, and makes each PC take
 *   orders from an outside server; a "printer driver update" from a download
 *   site that hides itself from the security software and the task list.
 * - The print-room PC runs an old Windows that the large-format printer
 *   software needs; it cannot be updated.
 * - The print-management software updates itself from its maker's server.
 * - Staff can install any software from any website.
 * - The IT contractor has a sandbox: an isolated virtual machine, reset to
 *   clean after each test. */

const module08Extension: ExtensionManifest = {
  module: 8,
  unit: "module-08-ext",
  title: "After Monday's ransomware",
  rowTitle: "Extension: after Monday's ransomware",
  rowSummary: "Name four pieces of malware at a small print shop by how they spread and what they want, close the doors they came through, follow Monday's ransomware, handle the samples safely, and write a one-page recovery note. Harder than the labs, and yours to keep.",
  minutes: 40,
  intro: "Module 8 turned malware from a fear into a checklist: the family tree, how ransomware holds you hostage, the few ways in, what malware does once inside, and how it is studied safely. Here you use all of it at one print shop, the week after ransomware stopped the presses.",
  brief: {
    from: "From the owner",
    initials: "IP",
    quote: "\"On Monday every PC in the office was scrambled, and so was our backup. The note says pay, or they publish our customers' artwork. Our IT contractor has found three more nasties since. Can you give me one page: what we have got, how it got in, and what we do so this never happens again?\"",
    note: "Inkwell Print & Sign is a made-up print shop of 14 people, built for this exercise. Everything happens on paper and in your browser: you read the evidence, you do not open, run or analyse anything.",
  },
  notes: {
    file: "inkwell-notes.txt \u00b7 your visit",
    place: "Inkwell Print & Sign",
    items: [
      { lead: "The shop", text: "has a design studio, a print room and a front desk. Customers send artwork by email and on USB sticks." },
      { lead: "Monday", text: ": ransomware scrambled every office PC, the shared drive and the backup drive, which stays plugged in beside it. The note demands payment and threatens to publish customers' artwork. It began on the front-desk PC, where a \"proof approval\" attachment was opened on Friday and content enabled. It then copied itself to every office PC through a Windows flaw fixed months ago: the PCs had not been updated." },
      { lead: "The print-room PC", text: "runs an old Windows that the large-format printer software needs. It cannot be updated." },
      { lead: "Software", text: ": staff can install anything from any website. The print-management software updates itself from its maker's server." },
      { lead: "The IT contractor", text: "has a sandbox: an isolated virtual machine, reset to clean after each test." },
    ],
  },
  tasks: [
    {
      id: "family",
      kind: "classify",
      title: "Name what was found",
      minutes: 8,
      summary: "Four pieces of malware turned up at Inkwell. For each, say how it spreads, then what its behaviour says it is for.",
      label: "This week \u00b7 four finds",
      itemHead: "What was found",
      fields: [
        {
          id: "spread",
          label: "How it spreads",
          name: "how it spreads",
          miss: "Not quite. Ask: did it ride inside a file someone opened, spread on its own, or trick someone into installing it?",
          options: [
            { id: "virus", label: "Virus: rides in a file, runs when it is opened", short: "Virus" },
            { id: "worm", label: "Worm: spreads by itself, no click needed", short: "Worm" },
            { id: "trojan", label: "Trojan: poses as something useful to be installed", short: "Trojan" },
          ],
        },
        {
          id: "goal",
          label: "What it is for",
          name: "what it is for",
          miss: "That is not what this one does. Read its behaviour: does it lock, steal, hide or take orders?",
          options: [
            { id: "ransom", label: "Ransomware: locks files for a payment", short: "Ransomware" },
            { id: "spy", label: "Spyware: watches and steals", short: "Spyware" },
            { id: "rootkit", label: "Rootkit: hides itself deep in the PC", short: "Rootkit" },
            { id: "botnet", label: "Botnet: takes orders from outside", short: "Botnet" },
          ],
        },
      ],
      items: [
        {
          id: "monday",
          label: "Monday's ransomware",
          short: "Monday's ransomware",
          sheet: "Monday's ransomware",
          detail: "It copied itself from PC to PC across the office through the Windows flaw, scrambling files as it went, then left a note demanding payment.",
          accept: { spread: ["worm"], goal: ["ransom"] },
          why: "It needed nobody to click once inside: it spread itself through an unpatched flaw, which is what made one PC into every PC by Monday morning. Then it locked the files for payment.",
          notes: {
            spread: {
              virus: "After the first PC, nobody opened anything: it copied itself through the Windows flaw. That is a worm.",
              trojan: "The first attachment tricked someone, but across the office it spread by itself through the flaw: a worm.",
            },
            goal: {
              spy: "It did not watch quietly. It scrambled the files and demanded payment.",
              rootkit: "It did anything but hide: it left a note.",
              botnet: "It locked files for a payment, which is ransomware.",
            },
          },
        },
        {
          id: "fonts",
          label: "The free font pack on Mia's PC",
          short: "the font pack",
          sheet: "The free font pack on Mia's PC",
          detail: "Mia downloaded it from a website six weeks ago. Since then it has recorded every key typed on her PC and sent it out.",
          accept: { spread: ["trojan"], goal: ["spy"] },
          why: "It posed as something useful, so Mia installed it herself: a trojan. Recording keys and sending them out is spyware, stealing quietly for six weeks. Every password she typed in that time has gone, so she changes them all, from a clean PC.",
          notes: {
            spread: {
              virus: "It did not ride inside another file. It posed as a font pack, and Mia installed it: a trojan.",
              worm: "It did not spread on its own. Mia installed it, thinking it was fonts.",
            },
            goal: {
              ransom: "Nothing was locked and nothing was demanded. It quietly recorded keys.",
              rootkit: "Its job is recording what is typed and sending it out: spyware.",
              botnet: "It is not taking orders from outside. It is sending out what Mia types.",
            },
          },
        },
        {
          id: "sheet",
          label: "Code in the shared price-list spreadsheet",
          short: "the price-list code",
          sheet: "Code in the shared price-list spreadsheet",
          detail: "It runs when the spreadsheet is opened, adds itself to other spreadsheets, and makes each PC take orders from an outside server.",
          accept: { spread: ["virus"], goal: ["botnet"] },
          why: "It rides inside a real file and runs when that file is opened: a virus. Turning each PC into one that takes orders from outside is a botnet.",
          notes: {
            spread: {
              worm: "It needs someone to open the spreadsheet. A worm needs nobody at all.",
              trojan: "It does not pose as a program to install. It rides inside a real spreadsheet.",
            },
            goal: {
              ransom: "Nothing was locked. The PCs take orders from an outside server.",
              spy: "Its behaviour is taking orders from outside: a botnet.",
              rootkit: "Its job is remote control, not hiding.",
            },
          },
        },
        {
          id: "driver",
          label: "The \"printer driver update\"",
          short: "the driver update",
          sheet: "The \"printer driver update\"",
          detail: "Someone installed it from a download site. It hides itself from the security software and the task list.",
          accept: { spread: ["trojan"], goal: ["rootkit"] },
          why: "It posed as a driver update, so someone installed it: a trojan. Hiding from the security software and task list is what a rootkit does.",
          notes: {
            spread: {
              virus: "It did not ride inside another file. It posed as an update, and someone installed it.",
              worm: "It did not spread on its own. Someone installed it from a download site.",
            },
            goal: {
              ransom: "Nothing was locked or demanded. It hides.",
              spy: "Nothing says it watches or steals. Its behaviour is hiding from the security software.",
              botnet: "Nothing says it takes orders from outside. It hides.",
            },
          },
        },
      ],
      stuck: {
        nudge: "Split each name into two questions: how did it get on to the PC or spread, and what does it do once there?",
        hint: "One spread by itself through a flaw. One rides inside a spreadsheet. Two posed as something useful. Then read the behaviour: locking for payment, recording keys, taking orders, hiding.",
        why: "Malware names answer two different questions: how it spreads and what it wants. Reading the behaviour tells you the goal, and the goal tells you how urgent it is.",
        answer: [
          "Monday's ransomware: a worm. Ransomware",
          "The font pack: a trojan. Spyware",
          "The price-list code: a virus. Botnet",
          "The driver update: a trojan. Rootkit",
        ],
      },
    },
    {
      id: "doors",
      kind: "classify",
      title: "Close the doors",
      minutes: 8,
      summary: "There are six ways malware could get into Inkwell, including how Monday's ransomware reached every PC. For each, name the route, then the door to close.",
      label: "Six ways in",
      itemHead: "The way in",
      fields: [
        {
          id: "route",
          label: "The route",
          name: "the route",
          miss: "Not that route. Ask: does it need someone to open, download or plug in something, or does it come in quietly?",
          options: [
            { id: "phish", label: "Phishing", short: "Phishing" },
            { id: "download", label: "Malicious download", short: "Malicious download" },
            { id: "media", label: "Removable media", short: "Removable media" },
            { id: "unpatched", label: "Unpatched flaw", short: "Unpatched flaw" },
            { id: "supply", label: "Supply chain", short: "Supply chain" },
          ],
        },
        {
          id: "door",
          label: "The door to close",
          name: "the door to close",
          miss: "That closes a different door. Ask what this route actually needs in order to work.",
          options: [
            { id: "isolate", label: "Cut it off from the office network and the internet", short: "Cut it off the network" },
            { id: "approved", label: "Only approved software, from approved places", short: "Approved software only" },
            { id: "patch", label: "Install updates on every PC as soon as they come out", short: "Install updates as they come out" },
            { id: "limit", label: "Limit what it can reach, and watch it for odd behaviour", short: "Limit and watch it" },
            { id: "spare", label: "Check them on a spare PC cut off from the rest", short: "Check on a cut-off spare PC" },
            { id: "hold", label: "Hold outside attachments, and teach staff to report", short: "Hold attachments, report" },
            { id: "antivirus", label: "Rely on the antivirus to catch it", short: "Rely on antivirus" },
          ],
        },
      ],
      items: [
        {
          id: "proof",
          label: "\"Proof approval\" emails with attachments",
          short: "the proof emails",
          sheet: "\"Proof approval\" emails with attachments",
          detail: "Monday's ransomware began with one, opened at the front desk.",
          accept: { route: ["phish"], door: ["hold"] },
          why: "The commonest route of all, and the one that needs a person to open it. Holding outside attachments and a quick report button make that click far less likely, and far less costly.",
          notes: {
            route: {
              download: "Nobody went to a website for it: it arrived by email.",
              supply: "It came from a stranger by email, not inside software Inkwell already trusts.",
            },
            door: {
              antivirus: "Monday's ransomware got past it. New variants slip by signatures, so the door is the attachment and the person.",
              approved: "Nothing was installed from a website. It arrived as an email attachment.",
              patch: "Updates matter for what happened next, but this one started because somebody opened it.",
            },
          },
        },
        {
          id: "office",
          label: "The office PCs' missed updates",
          short: "the office PCs",
          sheet: "The office PCs: updates missed for months",
          detail: "Monday's ransomware copied itself on to every one of them, with nobody clicking anything, through a Windows flaw fixed months ago.",
          accept: { route: ["unpatched"], door: ["patch"] },
          why: "This is how one infected PC became every PC. The fix had been out for months, so installing updates promptly closes the flaw a worm needs.",
          notes: {
            route: {
              phish: "The email reached one PC at the front desk. These were reached with no email and no click.",
              download: "Nobody downloaded anything on these PCs. The ransomware came across the office network.",
              media: "No stick was plugged in. The ransomware came across the office network.",
              supply: "Nothing arrived from a trusted supplier. What was missing was something Inkwell never installed.",
            },
            door: {
              isolate: "The office works on these PCs, so they cannot all be cut off. And unlike the print-room PC, they can be fixed.",
              approved: "Nobody installed anything here. The way in was a flaw in Windows itself.",
              limit: "Limiting would slow a worm down, but the flaw it uses would still be there.",
              spare: "A spare PC is for checking sticks and files. Nothing was plugged in here.",
              hold: "That guards the front door. Once one PC was infected, the rest needed no attachment at all.",
              antivirus: "Monday's ransomware got past it, and the flaw it used stayed open.",
            },
          },
        },
        {
          id: "usb",
          label: "Customers' USB sticks of artwork",
          short: "the USB sticks",
          sheet: "Customers' USB sticks",
          detail: "Plugged straight into the design PCs.",
          accept: { route: ["media"], door: ["spare"] },
          why: "A stick can carry or run malware when it is plugged in. Checking every customer's stick on a spare PC, cut off from the rest, keeps that away from the design PCs.",
          notes: {
            route: {
              download: "Nothing is downloaded: the stick is plugged in.",
              phish: "No email or message is involved. The stick is plugged straight in.",
            },
            door: {
              isolate: "The design PCs need the network. It is the sticks that get checked, on a spare PC.",
              antivirus: "A new variant can slip past it. Checking on a cut-off spare PC means a bad stick reaches nothing.",
              patch: "An up-to-date PC can still run what is on a bad stick. Ask where the stick should be opened first.",
            },
          },
        },
        {
          id: "printroom",
          label: "The print-room PC",
          short: "the print-room PC",
          sheet: "The print-room PC (old Windows)",
          detail: "It runs an old Windows that the printer software needs, and cannot be updated.",
          accept: { route: ["unpatched"], door: ["isolate"] },
          why: "Known flaws it can never be fixed for are the quiet door a worm pours through. If it cannot be patched, cut it off so nothing can reach it.",
          notes: {
            route: {
              supply: "Nobody is updating it at all. Its open flaws are the way in.",
              media: "The risk is its old, unfixable Windows, not something plugged into it.",
            },
            door: {
              patch: "Its old Windows gets no more updates, so this door cannot be closed that way.",
              approved: "Approved software does not fix an old Windows. It cannot be patched, so it is cut off instead.",
              limit: "Limiting is a start, but it cannot be patched at all: take it off the network and the internet.",
              antivirus: "Worms come through flaws with no file to catch. A PC that can never be patched is cut off instead.",
            },
          },
        },
        {
          id: "updates",
          label: "The print-management software's own updates",
          short: "the software updates",
          sheet: "Print-management software updates",
          detail: "It updates itself from its maker's server.",
          accept: { route: ["supply"], door: ["limit"] },
          why: "If the maker were compromised, malware would arrive inside an update Inkwell trusts. Installing updates is right, so the door is limiting what the software can reach and watching it.",
          notes: {
            route: {
              unpatched: "Updates are the cure for unpatched flaws. The risk here is the update itself being tampered with.",
              download: "Nobody downloads it from a dodgy site. It comes from the maker Inkwell trusts.",
            },
            door: {
              isolate: "The software needs its updates. Cut it off and it can never be patched.",
              approved: "It is already approved software from its maker. The risk is the maker being compromised.",
              patch: "Installing its updates is right, but here the update itself could carry the malware.",
            },
          },
        },
        {
          id: "anything",
          label: "Installing any software from any website",
          short: "installing anything",
          sheet: "Installing any software from any website",
          detail: "The font pack and the driver update both came in this way.",
          accept: { route: ["download"], door: ["approved"] },
          why: "Free and fake software is how both trojans got in. Allowing only approved software, from approved places, closes that door for everyone.",
          notes: {
            route: {
              phish: "Nobody was sent anything: staff went and got it themselves.",
              supply: "These are not trusted suppliers' updates. They are fakes from download sites.",
            },
            door: {
              hold: "Nothing came as an email attachment. Staff downloaded it themselves.",
              antivirus: "Both trojans got past it. Controlling what can be installed closes the door.",
              patch: "An update does not stop someone installing a fake program themselves.",
            },
          },
        },
      ],
      stuck: {
        nudge: "Ask of each route: does it need someone to open, download or plug something in, or can it come in on its own?",
        hint: "Three need a person: an email, a download, a stick. Three are quiet: PCs that missed their updates, a PC that can never be updated, and a trusted update. Relying on antivirus is never the door.",
        why: "The list of ways in is short and known, so defending against malware becomes closing a handful of doors, and watching the few that must stay open.",
        answer: [
          "The proof emails: phishing. Hold outside attachments, and teach staff to report",
          "The office PCs: unpatched flaw. Install updates on every PC as soon as they come out",
          "The USB sticks: removable media. Check them on a spare PC cut off from the rest",
          "The print-room PC: unpatched flaw. Cut it off from the office network and the internet",
          "The software updates: supply chain. Limit what it can reach, and watch it",
          "Installing anything: malicious download. Only approved software, from approved places",
        ],
      },
    },
    {
      id: "monday",
      kind: "chain",
      title: "Follow Monday's ransomware",
      minutes: 7,
      summary: "Put Monday's attack in order, from the attachment to the note. Then use the order to pick what would have let Inkwell recover without paying.",
      orderLabel: "Monday's ransomware \u00b7 first step at the top",
      steps: [
        { id: "open", label: "At the front desk, a \"proof approval\" attachment is opened and content enabled" },
        { id: "fetch", label: "The attachment downloads the ransomware on to the front-desk PC" },
        { id: "spread", label: "It copies itself to every office PC through the unpatched Windows flaw" },
        { id: "lock", label: "It scrambles the shared drive, and the backup drive plugged in beside it" },
        { id: "note", label: "A note demands payment, and threatens to publish customers' artwork" },
      ],
      start: ["spread", "note", "fetch", "open", "lock"],
      pick: {
        question: "Using the order above: what would have let Inkwell get its files back on Monday without paying?",
        noun: "answer",
        cue: "pick what would have let Inkwell recover without paying",
        wrongLine: "would not have got the files back without paying",
        answer: "offline",
        options: [
          { id: "password", label: "A stronger password on the shared drive", reason: "A password does not stop ransomware running inside the office, and it would not have brought a single file back." },
          { id: "offline", label: "A backup kept unplugged, away from the network", reason: "Right. The backup was scrambled because it was plugged in. One kept offline is out of reach, so the files can be restored without the attacker's key. It does not undo the copy they took, so the customers are told their artwork may be published, and the attack is reported." },
          { id: "payfast", label: "Paying at once, before the price goes up", reason: "Paying buys no guarantee of a working key, funds the next attack, and marks Inkwell as a payer." },
          { id: "antivirus", label: "Antivirus that knows this ransomware's file", reason: "It might have caught a known file at the start, but new variants slip past. And it brings nothing back once the files are scrambled." },
        ],
      },
      stuck: {
        nudge: "Start with the moment someone at the front desk acted. Nothing could spread until it was on one PC.",
        hint: "Opened, then downloaded, then spread, then scrambled, then the note. For the question, look at the scrambling step: why was the backup no help?",
        why: "Ransomware spreads and scrambles everything it can reach before it shows itself. A backup it cannot reach is what turns a catastrophe into a bad day, with no payment.",
        answer: [
          "A \"proof approval\" attachment is opened and content enabled",
          "The attachment downloads the ransomware",
          "It copies itself to every office PC through the unpatched flaw",
          "It scrambles the shared drive and the plugged-in backup",
          "A note demands payment",
          "The answer: a backup kept unplugged, away from the network",
        ],
      },
    },
    {
      id: "safe",
      kind: "classify",
      title: "Handle the samples safely",
      minutes: 7,
      summary: "Six ideas for what to do with the \"proof approval\" attachment and the font pack. For each, say whether it is safe, then why.",
      label: "The samples \u00b7 six ideas",
      itemHead: "The idea",
      fields: [
        {
          id: "safe",
          label: "Safe or dangerous?",
          name: "whether it is safe",
          miss: "Not quite. Ask: does it run the file, and if so, could anything real be reached?",
          options: [
            { id: "safe", label: "Safe", short: "Safe" },
            { id: "danger", label: "Dangerous", short: "Dangerous" },
          ],
        },
        {
          id: "why",
          label: "Why",
          name: "why",
          miss: "That is not the reason for this one. Ask whether it runs anything, where, and who else it reaches.",
          options: [
            { id: "norun", label: "It learns about the file without running it", short: "Runs nothing" },
            { id: "contained", label: "It runs it contained, and reset to clean after", short: "Contained, reset after" },
            { id: "real", label: "It runs it on a real, connected PC", short: "Runs on a real PC" },
            { id: "spreads", label: "It passes the file itself on to more people", short: "Spreads the file" },
            { id: "protects", label: "It turns one find into protection for others", short: "Protects others" },
          ],
        },
      ],
      items: [
        {
          id: "openit",
          label: "Open the attachment again at the front desk, to see what it does",
          short: "opening it again",
          sheet: "Opening it again at the front desk",
          accept: { safe: ["danger"], why: ["real"] },
          why: "That is how Monday started. Never run a suspicious file on a real, connected machine.",
          notes: {
            safe: { safe: "The front-desk PC is real and connected: running the file there is exactly how Monday began." },
            why: {
              spreads: "It does not pass the file on, but it runs it on a real, connected PC, which is worse.",
              contained: "Nothing contains it at the front desk. It is a real, connected PC.",
            },
          },
        },
        {
          id: "hash",
          label: "Check the attachment's fingerprint (its hash) with a reputation service",
          short: "the hash check",
          sheet: "Checking its hash with a reputation service",
          accept: { safe: ["safe"], why: ["norun"] },
          why: "A hash is a fingerprint. Looking it up says whether the file is already known to be malicious, with nothing run at all.",
          notes: {
            safe: { danger: "Nothing is opened or run. A fingerprint is looked up, with zero risk." },
            why: {
              contained: "It does not run the file at all, not even contained. It looks up its fingerprint.",
              protects: "It may help others later, but what makes it safe is that nothing is run.",
            },
          },
        },
        {
          id: "sandbox",
          label: "Have the IT contractor run the font pack in the sandbox",
          short: "the sandbox",
          sheet: "Running the font pack in the sandbox",
          accept: { safe: ["safe"], why: ["contained"] },
          why: "An isolated virtual machine, reset to clean after each test: the malware can be watched without reaching anything real.",
          notes: {
            safe: { danger: "The sandbox is isolated and reset after each test. That is where suspicious files belong." },
            why: {
              norun: "It does run the file, but contained, in an isolated machine reset after each test.",
              real: "The sandbox is not a real, connected PC. It is isolated and reset after.",
            },
          },
        },
        {
          id: "emailall",
          label: "Email the attachment to all staff, so they know what to look out for",
          short: "emailing it round",
          sheet: "Emailing the attachment to all staff",
          accept: { safe: ["danger"], why: ["spreads"] },
          why: "That hands the malware itself to every member of staff. Describe what it looked like instead, and never pass the file on.",
          notes: {
            safe: { safe: "It gives every member of staff a copy of the malware. Describe it; never send it." },
            why: {
              real: "It does not run it, but it hands the file itself to more people.",
              protects: "Warning people is right, but sending the file spreads it. Describe what it looked like instead.",
            },
          },
        },
        {
          id: "share",
          label: "Share the outside address the price-list code takes orders from with the IT contractor's other customers",
          short: "sharing the address",
          sheet: "Sharing the outside address with others",
          accept: { safe: ["safe"], why: ["protects"] },
          why: "An address is an indicator, not the malware. Shared, it lets others block and spot the same thing before it hurts them.",
          notes: {
            safe: { danger: "An address is not the malware, and sharing it lets others block it. That is safe, and useful." },
            why: {
              spreads: "The address is not the file. Sharing it spreads protection, not malware.",
              norun: "True, nothing is run, but the point of this idea is that it protects others.",
            },
          },
        },
        {
          id: "printpc",
          label: "Run the font pack on the old print-room PC, as it does not matter",
          short: "the print-room PC",
          sheet: "Running it on the print-room PC",
          accept: { safe: ["danger"], why: ["real"] },
          why: "The print-room PC is real, connected and can never be patched. It runs the printers, so it matters a great deal.",
          notes: {
            safe: { safe: "It is a real, connected PC that can never be patched. Run nothing suspicious on it." },
            why: {
              contained: "Nothing contains it there: it is a real PC on the office network.",
              spreads: "It does not pass the file on, but it runs it on a real, connected PC.",
            },
          },
        },
      ],
      stuck: {
        nudge: "Ask of each idea: does it run the file? If it does, could anything real be reached? If it does not, who does it help?",
        hint: "Two ideas run the file on real, connected PCs, and one hands it to more people. One runs nothing, one runs it contained, and one shares an address, not the file.",
        why: "Observe safely, in isolation, or do not observe at all. Done safely, one find becomes a detection that protects everyone else.",
        answer: [
          "Opening it again at the front desk: dangerous. It runs it on a real, connected PC",
          "The hash check: safe. It learns about the file without running it",
          "The sandbox: safe. It runs it contained, and reset to clean after",
          "Emailing it round: dangerous. It passes the file itself on to more people",
          "Sharing the address: safe. It turns one find into protection for others",
          "The print-room PC: dangerous. It runs it on a real, connected PC",
        ],
      },
    },
    {
      id: "write",
      kind: "write",
      title: "Write it for the owner",
      minutes: 5,
      summary: "Your answers become a one-page recovery note. You write the two-sentence opening in plain English, then compare it with a model answer.",
      prompt: "Write the two-sentence opening of your recovery note for the owner: the most serious problem in plain English, and what to do first.",
      placeholder: "The most serious problem is...",
      minWords: 20,
      mention: {
        anyOf: ["ransomware", "backup", "monday", "windows", "patch", "update", "front desk", "attachment", "proof", "print-room", "print room", "font", "mia", "spreadsheet", "price list", "price-list", "driver", "usb", "stick", "sandbox", "contractor", "pay"],
        hint: "name the problem in Inkwell's own terms: such as Monday's ransomware, the plugged-in backup or the unpatched PCs",
      },
      model: "The most serious problem is that Monday's ransomware spread to every office PC through a Windows flaw we had not patched, and scrambled the backup because it was plugged in. Today we tell the customers whose artwork was taken, report the attack, and change every password Mia typed; this week we patch every PC, keep a backup unplugged and cut the old print-room PC off the network, and we do not pay the ransom.",
      checks: [
        { id: "top", label: "Names the ransomware, the unpatched PCs or the plugged-in backup as the most serious problem", match: [/ransomware|back ?ups?|\bpatch\w*|un ?patched|\b(not|never|missed|months of)\b[^.]{0,20}\bupdat\w*|out of date|\b(scrambled|locked|encrypted)\b/] },
        { id: "first", label: "Says what to do first", match: [/\bpatch(ed|ing)?\b|offline|unplug\w*|\bback ?ups?\b[^.]{0,40}\b(away|separate|somewhere|off)\b|\bupdat(e|es|ing)\b|\bcut\b[^.]{0,40}\boff\b|\b(do not|don't|won't|will not|not|never)\b[^.]{0,12}\bpay\b|disconnect|spare copy/] },
        { id: "tell", label: "Says who is told: the customers whose artwork was taken, or the police", match: [/\b(tell|told|telling|warn\w*|inform\w*|notif\w*|let [^.]{0,40} know|contact(ing)?)\b[^.]{0,50}\b(customers?|clients?)\b|\b(customers?|clients?)\b[^.]{0,40}\b(told|warned|informed|know)\b|\breport(ing)?\b[^.]{0,40}\b(attack|crime|it|this)\b|\bpolice\b|\bico\b/] },
        { id: "next", label: "Mentions another find or door: Mia's passwords, the print-room PC, attachments, sticks or downloads", match: [/print ?room|attachments?|\bsticks?\b|\busb\b|downloads?|approved|\bfonts?\b|\bdriver\b|sandbox|\bmia('s)?\b/] },
      ],
      stuck: {
        nudge: "Write it for someone who has never heard the word worm. What stopped the presses, why was there nothing to restore, and what changes this week?",
        hint: "Lead with how Monday's ransomware reached every PC, and why the backup was no help. Then say who has to be told today, what changes this week, and that Inkwell does not pay.",
        why: "An owner reads the first two sentences and decides. The problem that stopped the business, and the first actions, belong in them, in plain words.",
        answer: [
          "The most serious problem is that Monday's ransomware spread to every office PC through a Windows flaw we had not patched, and scrambled the backup because it was plugged in.",
          "Today we tell the customers whose artwork was taken, report the attack, and change every password Mia typed; this week we patch every PC, keep a backup unplugged and cut the old print-room PC off the network, and we do not pay the ransom.",
        ],
      },
    },
  ],
  reflectionMinutes: 5,
  reflection: [
    {
      id: "q1",
      topic: { id: "m8t1", title: "The malware family tree" },
      question: "Monday's ransomware arrived in one attachment but reached every PC. What made the difference?",
      options: [
        { id: "a", label: "Every member of staff opened the same attachment that day", reason: "Only the front desk opened it. Nobody else needed to: it spread on its own." },
        { id: "b", label: "It hid as a rootkit until every PC in the office was switched on", reason: "It did not hide: it left a note. What carried it across the office was the unpatched flaw." },
        { id: "c", label: "The shared price-list spreadsheet carried it to the others", reason: "The price-list code is a different find, a virus. Monday's ransomware copied itself through the Windows flaw." },
        { id: "d", label: "It was a worm, copying itself through the unpatched flaw", reason: "Right. A worm needs nobody to click. An unpatched flaw on every PC let one infection become every PC." },
      ],
      answer: "d",
    },
    {
      id: "q2",
      topic: { id: "m8t2", title: "Ransomware: held hostage" },
      question: "Even with an offline backup, why might Inkwell still feel pressed to pay?",
      options: [
        { id: "a", label: "The note threatens to publish customers' artwork as well", reason: "Right. Double extortion: a backup gets the files back, but not the copy the attackers took. That is why the customers are told and the attack is reported, and why preparation includes keeping attackers out, not only restoring." },
        { id: "b", label: "Restoring from a backup is against the law after ransomware", reason: "Nothing stops anyone restoring their own files. A backup is the real answer to the scrambling." },
        { id: "c", label: "An offline backup always holds files older than a year", reason: "A backup is as fresh as it is kept. Nothing says Inkwell's would be old." },
        { id: "d", label: "Paying is the only way to be sure the worm has gone", reason: "Paying removes nothing. Patching and rebuilding do." },
      ],
      answer: "a",
    },
    {
      id: "q3",
      topic: { id: "m8t3", title: "How infection really happens" },
      question: "The print-room PC can never be patched. Why is cutting it off the network the door to close?",
      options: [
        { id: "a", label: "A PC off the network no longer needs any antivirus at all", reason: "It still benefits from protection. The point is what can reach it." },
        { id: "b", label: "Its flaws stay open, so nothing should be able to reach it", reason: "Right. An unpatched flaw needs no click: a worm just reaches it. If it can never be fixed, it must be out of reach." },
        { id: "c", label: "Old Windows PCs are the only ones that ransomware attacks", reason: "Monday's ransomware hit every office PC. Old ones are simply the ones that can never be fixed." },
        { id: "d", label: "Cutting it off means the printer software is updated for it", reason: "Nothing gets updated. It is cut off because it cannot be." },
      ],
      answer: "b",
    },
    {
      id: "q4",
      topic: { id: "m8t4", title: "What malware does inside" },
      question: "The font pack recorded Mia's typing for six weeks before anyone noticed. Why does the six weeks matter so much?",
      options: [
        { id: "a", label: "Spyware that runs for six weeks turns into ransomware", reason: "Malware does not change kind over time. The danger is what it stole while nobody looked." },
        { id: "b", label: "After six weeks the font pack can no longer be removed", reason: "It can still be removed. What cannot be undone is what it has already sent out." },
        { id: "c", label: "The longer it runs unseen, the more it steals: dwell time", reason: "Right. Six weeks of every password and message Mia typed, so every one of those passwords has to change. Shrinking dwell time, by watching behaviour, matters as much as keeping it out." },
        { id: "d", label: "Six weeks proves the font pack came from a nation-state", reason: "Nothing points to a nation-state. It is a trojan stealing quietly, as any criminal would." },
      ],
      answer: "c",
    },
    {
      id: "q5",
      topic: { id: "m8t5", title: "A safe look at malware" },
      question: "Inkwell's backup was scrambled too. Why is it worth checking No More Ransom for a free decryptor?",
      options: [
        { id: "a", label: "Researchers may have broken this one, so files come back free", reason: "Right. Safe, careful analysis sometimes finds a flaw in the ransomware's encryption. A free tool gets files back and starves the crime." },
        { id: "b", label: "It is where the ransom is paid, more safely than to the gang", reason: "No More Ransom takes no payments. It collects free decryptors so nobody has to pay." },
        { id: "c", label: "It scans every PC in the office and removes the worm", reason: "It removes nothing. It offers free decryption tools where researchers have built them." },
        { id: "d", label: "It is the law to report ransomware there within a day", reason: "It is not a reporting duty. It is a free project collecting decryption tools." },
      ],
      answer: "a",
    },
  ],
  deliverable: {
    title: "Inkwell Print & Sign: after Monday's ransomware",
    subtitle: "For the owner \u00b7 practice exercise \u00b7 Cyber Pro Module 8 Extension",
    fileName: "inkwell-recovery-note",
    heading: "A one-page recovery note, written by you",
    sections: [
      {
        heading: "Who we tell, and what we change today",
        lines: [
          "Customers: the attackers took their artwork and threaten to publish it, so tell them now.",
          "The police: report the attack. Check whether the ICO must be told too, within 72 hours of finding out, if people's personal details were taken.",
          "Mia: change every password typed on her PC in the last six weeks, from a clean PC.",
        ],
      },
    ],
    tables: [
      { from: "family", heading: "What we found" },
      { from: "doors", heading: "The ways in, and the doors we close" },
    ],
    opening: "write",
    topCheck: "top",
    topNote: {
      met: "Your opening names the same most serious problem as the model answer: Monday's ransomware, the unpatched PCs and the plugged-in backup.",
      missed: "The model answer leads with Monday's ransomware, which reached every PC through an unpatched flaw and scrambled the plugged-in backup: compare your opening with it.",
    },
    notes: [
      "Patch quickly; cut off anything that can never be patched.",
      "Keep one backup unplugged and offline, and test a restore from it.",
      "Never run a suspicious file on a real PC: check its hash, or use the sandbox.",
    ],
  },
  doneLine: "It is another piece of evidence for the portfolio you assemble in Module 21.",
};

export default module08Extension;
