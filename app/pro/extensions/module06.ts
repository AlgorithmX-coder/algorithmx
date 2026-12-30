import type { ExtensionManifest } from "./types";

/* Module 6 Extension: "Who would come for us". Nothing new is taught: all
 * five Module 6 topics (threat actors and motives; the cybercrime economy;
 * the kill chain; reconnaissance and OSINT; defenders using the same map)
 * are used at once on one small engineering company. Brindley Precision is
 * made up, and so is everyone in it and its customer. The learner reads the
 * evidence on paper; nothing is tested.
 *
 * Fact table (every task, hint, reflection reason and the debrief draws only
 * on these, all of which are on screen):
 * - Brindley Precision: 25 people machining metal parts, some of them for
 *   Arden Defence's Talon programme.
 * - Last spring: ransomware locked the old reception PC overnight, with a note
 *   demanding payment within 48 hours. It had missed months of updates.
 * - This month: an email to two design engineers named the Talon programme
 *   and Arden's real project manager, with a "revised drawing" attachment. It
 *   asked for nothing.
 * - Last week: the website's front page was replaced with a protest banner
 *   about arms exports.
 * - Lewis, an engineer who left for a competitor last month, signed in to the
 *   drawing server the week after he left.
 * - Remote access: staff work from home through a remote-access login page,
 *   with a password only and no second factor. An internet-scanning search
 *   engine lists the page.
 * - In public: nine staff profiles on a professional networking site say they
 *   make parts for Talon; a press release on Brindley's site names Talon and
 *   Arden's project manager; a job advert names the exact version of the
 *   design software and "Windows 10 PCs"; two staff work emails are in a
 *   public list of breached accounts from an old shopping site.
 * - This week an NCSC advisory described a campaign against defence
 *   suppliers: a "revised drawing" email, and an address infected PCs
 *   contact. The IT contractor checked Nadia's PC: she opened the attachment;
 *   a new program now starts with her PC; her PC contacts the advisory's
 *   address every hour; drawing files have gone to it each night for twelve
 *   days. They are Arden's drawings, so Arden is told, and so is the NCSC.
 * - Windows 10 stopped getting free security updates in October 2025. */

const module06Extension: ExtensionManifest = {
  module: 6,
  unit: "module-06-ext",
  title: "Who would come for us",
  rowTitle: "Extension: who would come for us",
  rowSummary: "Read four signals at a small engineering company and name the attacker behind each, follow a ransomware crew's supply chain, lay a live campaign on the kill chain, and write a one-page threat assessment. Harder than the labs, and yours to keep.",
  minutes: 40,
  intro: "Module 6 gave you the attacker's map: who attacks and why, how the crime economy runs, the stages every intrusion passes through, the research that comes first, and how defenders turn that map round. Here you use all of it at one small engineering company that supplies a defence programme.",
  brief: {
    from: "From the managing director",
    initials: "MD",
    quote: "\"The NCSC has put out an advisory about attacks on defence suppliers, and our IT contractor thinks one of them is already on Nadia's PC. We have also had ransomware, a protest on our website and an ex-engineer in our files. Can you give me one page: who is coming for us and why, where we stop them, and what we do first?\"",
    note: "Brindley Precision is a made-up engineering company of 25 people, built for this exercise, and so is its customer. Everything happens on paper and in your browser: you read the evidence, you do not test anything.",
  },
  notes: {
    file: "brindley-notes.txt \u00b7 your visit",
    place: "Brindley Precision",
    items: [
      { lead: "The company", text: "machines metal parts. Some are for Arden Defence's Talon programme." },
      { lead: "Remote access", text: ": staff work from home through a remote-access login page, with a password only and no second factor. An internet-scanning search engine lists the page." },
      { lead: "In public", text: ": nine staff profiles on a professional networking site say they make parts for Talon. A press release on Brindley's site names Talon and Arden's project manager. A job advert names the exact design software version and \"Windows 10 PCs\". Two staff work emails are in a public list of breached accounts from an old shopping site." },
      { lead: "The NCSC advisory", text: "this week describes a campaign against defence suppliers: a \"revised drawing\" email, and an address that infected PCs contact." },
      { lead: "Nadia's PC", text: "was checked by the IT contractor: she opened the attachment; a new program now starts with her PC; it contacts the advisory's address every hour; drawing files have gone to that address each night for twelve days." },
    ],
  },
  tasks: [
    {
      id: "actors",
      kind: "classify",
      title: "Who is behind it?",
      minutes: 8,
      summary: "Four things have happened at Brindley this year. For each, name the attacker most likely behind it, then what to protect first.",
      label: "This year \u00b7 four signals",
      itemHead: "What happened",
      fields: [
        {
          id: "who",
          label: "The likely attacker",
          name: "the likely attacker",
          miss: "Not quite. Ask what this attacker actually wanted: money, secrets, a message, or the use of access they were trusted with?",
          options: [
            { id: "crime", label: "Organised crime", short: "Organised crime" },
            { id: "state", label: "A nation-state team", short: "Nation-state" },
            { id: "hack", label: "Hacktivists", short: "Hacktivists" },
            { id: "insider", label: "An insider", short: "Insider" },
          ],
        },
        {
          id: "protect",
          label: "What to protect first",
          name: "what to protect first",
          miss: "That would not protect what this attacker is after. Look at what they went for.",
          options: [
            { id: "files", label: "The PCs and files: patch them, and keep offline backups", short: "Patching and offline backups" },
            { id: "drawings", label: "The drawings: watch what leaves the network", short: "Watch what leaves" },
            { id: "site", label: "The website and its admin login", short: "The website's admin login" },
            { id: "leavers", label: "Accounts: close each leaver's access on their last day", short: "Close leavers' access" },
            { id: "small", label: "Nothing much: a company this small is not worth it", short: "Nothing much" },
          ],
        },
      ],
      items: [
        {
          id: "ransom",
          label: "Ransomware on the reception PC",
          short: "the ransomware",
          sheet: "Ransomware on the reception PC, last spring",
          detail: "Last spring, ransomware locked the old reception PC overnight, with a note demanding payment within 48 hours. The PC had missed months of updates.",
          accept: { who: ["crime"], protect: ["files"] },
          why: "Loud, fast and demanding payment: profit-driven crime, taking whatever was left unpatched. Patching shuts that door, and offline backups mean nobody has to pay.",
          notes: {
            who: {
              state: "A nation-state team wants to stay hidden and keep stealing. This one announced itself and asked for money within 48 hours.",
              hack: "Hacktivists want publicity for a cause. This note asked for money, not attention.",
              insider: "Nothing points to anyone inside. It got in through a PC that had missed months of updates.",
            },
            protect: {
              drawings: "Nothing was taken quietly here: the files were locked and money demanded.",
              site: "The website was not touched. The ransomware locked a PC that had missed its updates.",
              leavers: "No account was misused. The way in was a PC with months of missing updates.",
              small: "It already happened to a company this size. Criminals take whatever is easiest, whoever owns it.",
            },
          },
        },
        {
          id: "email",
          label: "An email that knew about Talon",
          short: "the Talon email",
          sheet: "The \"revised drawing\" email naming Talon",
          detail: "This month, an email to two design engineers named the Talon programme and Arden's real project manager, with a \"revised drawing\" attachment. It asked for nothing.",
          accept: { who: ["state"], protect: ["drawings"] },
          why: "Researched, tailored, aimed at a defence programme and asking for nothing: patient espionage. What it wants is the drawings, so watch what leaves.",
          notes: {
            who: {
              crime: "Criminals want the fastest route to payment. This email asked for nothing, and was built around a defence programme's drawings.",
              hack: "Hacktivists act loudly to be seen. This email was quiet and aimed at two engineers.",
              insider: "It came from outside, by email, and needed research about Talon to be convincing.",
            },
            protect: {
              files: "Patching and backups matter, but this attacker wants to copy drawings quietly, not lock files.",
              site: "The email went to engineers' inboxes, after drawings. The website is not what it wants.",
              leavers: "No leaver is involved. The email came from outside, after the drawings.",
              small: "Size is not the point: the drawings for a defence programme are. That is what makes Brindley worth it.",
            },
          },
        },
        {
          id: "banner",
          label: "A protest banner on the website",
          short: "the banner",
          sheet: "A protest banner on the website, last week",
          detail: "Last week, the website's front page was replaced with a protest banner about arms exports.",
          accept: { who: ["hack"], protect: ["site"] },
          why: "Public and tied to a cause: hacktivists making a point about Brindley's defence work. The website and its admin login are what they went for.",
          notes: {
            who: {
              crime: "Nobody asked for money. A banner about arms exports is a message, not a payday.",
              state: "A nation-state team would not announce itself on the front page. This was meant to be seen.",
              insider: "Nothing points to anyone inside. It is a public message about arms exports.",
            },
            protect: {
              files: "No files were locked. The front page was changed, so the website's login is what needs protecting.",
              drawings: "Nothing was taken quietly. The attackers wanted to be seen on the website.",
              leavers: "No leaver is involved here. The website's front page was replaced.",
              small: "It already happened, because of the defence work, not the company's size.",
            },
          },
        },
        {
          id: "lewis",
          label: "A leaver in the drawing server",
          short: "Lewis",
          sheet: "Lewis signing in after he left",
          detail: "Lewis, an engineer who left for a competitor last month, signed in to the drawing server the week after he left.",
          accept: { who: ["insider"], protect: ["leavers"] },
          why: "Trusted access, used after the trust ended: an insider. Closing each leaver's access on their last day stops it.",
          notes: {
            who: {
              crime: "Nothing was demanded. Someone used access he was once given, after leaving.",
              state: "No research or lure was needed: he used access he already had.",
              hack: "There was no public message. A former engineer used his old access quietly.",
            },
            protect: {
              files: "Patching would not help: he signed in with an account that still worked.",
              drawings: "Watching what leaves would help, but the cheaper fix is that his account should not have worked at all.",
              site: "He signed in to the drawing server, not the website.",
              small: "It already happened. A leaver with working access needs no outside attacker at all.",
            },
          },
        },
      ],
      stuck: {
        nudge: "For each one, ask what the attacker wanted. Was it money, secrets, a message, or the use of access they were once given?",
        hint: "One was loud and demanded payment. One was quiet and researched, around a defence programme. One was public and about a cause. One used old access from the inside.",
        why: "Motive predicts behaviour, and behaviour points to the motive. Naming the likely attacker tells you what to protect first.",
        answer: [
          "The ransomware: organised crime. Patch the PCs, and keep offline backups",
          "The Talon email: a nation-state team. The drawings: watch what leaves",
          "The banner: hacktivists. The website and its admin login",
          "Lewis: an insider. Close each leaver's access on their last day",
        ],
      },
    },
    {
      id: "economy",
      kind: "chain",
      title: "Follow the crime economy",
      minutes: 6,
      summary: "Put in order how a ransomware crew could reach Brindley through the remote-access login. Then use the order to pick one change.",
      orderLabel: "From one open door to ransomware \u00b7 first step at the top",
      steps: [
        { id: "scan", label: "An automated scan finds the remote-access login, which has no second factor" },
        { id: "try", label: "Passwords from the old breach list are tried on it, and one works" },
        { id: "sell", label: "An access broker sells that foothold on a criminal marketplace" },
        { id: "buy", label: "An affiliate who rents ransomware buys the foothold" },
        { id: "lock", label: "The affiliate scrambles the files and demands payment, sharing it with the developers" },
      ],
      start: ["sell", "lock", "scan", "buy", "try"],
      pick: {
        question: "Using the order above: which one change would most likely send this industry to an easier target, at the first two steps?",
        noun: "change",
        cue: "pick the change that stops it at the first two steps",
        wrongLine: "would not stop it at the first two steps",
        answer: "mfa",
        options: [
          { id: "insure", label: "Buy cyber insurance that covers paying a ransom", reason: "Insurance pays out after the files are locked. It does nothing at the first two steps, and a company that pays is worth coming back to." },
          { id: "negotiate", label: "Hire a negotiator now, to lower any ransom", reason: "A negotiator only helps once the ransomware has gone off. By then the foothold has been found, sold and used." },
          { id: "mfa", label: "Add a second factor to the remote-access login", reason: "Right. With a second factor, a working password alone is not a foothold, so there is nothing for a broker to sell. The crew moves on to a softer target." },
          { id: "hide", label: "Take the company's name off its own website", reason: "The scan does not need the name: it finds any open login. And the login would still have no second factor." },
        ],
      },
      stuck: {
        nudge: "Start with how anyone would find the login at all. Nothing can be sold until someone has a way in.",
        hint: "Found, then tried, then sold, then bought, then used. For the question, ask what would make a working password useless on its own.",
        why: "Cybercrime is an industry of specialists, each passing work to the next. It chases the easiest target, so raising the cost at the start sends the whole line elsewhere.",
        answer: [
          "An automated scan finds the remote-access login",
          "Passwords from the old breach list are tried, and one works",
          "An access broker sells the foothold",
          "An affiliate who rents ransomware buys it",
          "The affiliate scrambles the files and demands payment",
          "The change: add a second factor to the remote-access login",
        ],
      },
    },
    {
      id: "chain",
      kind: "classify",
      title: "Lay the campaign on the kill chain",
      minutes: 8,
      summary: "The IT contractor found five things on Nadia's PC and in her inbox. Put each on its kill-chain stage, then choose the defence that belongs at that stage.",
      label: "The Talon campaign \u00b7 five findings",
      itemHead: "What was found",
      fields: [
        {
          id: "stage",
          label: "Kill-chain stage",
          name: "the stage",
          miss: "Not that stage. Ask: is it getting the attack to her, triggering it, staying, steering the PC, or the goal itself?",
          options: [
            { id: "recon", label: "Reconnaissance" },
            { id: "delivery", label: "Delivery" },
            { id: "exploit", label: "Exploitation" },
            { id: "install", label: "Installation" },
            { id: "c2", label: "Command and control" },
            { id: "goal", label: "Actions on objectives" },
          ],
        },
        {
          id: "defence",
          label: "Defence at this stage",
          name: "the defence",
          miss: "That defence belongs at a different stage. Ask what is happening at this one.",
          options: [
            { id: "startup", label: "Alert when a program sets itself to run at start-up", short: "Alert on new start-up programs" },
            { id: "flag", label: "Hold outside emails with attachments for a check", short: "Hold outside attachments" },
            { id: "leaving", label: "Alert when unusual amounts of data leave at night", short: "Alert on data leaving at night" },
            { id: "nocode", label: "Stop documents from outside running any code", short: "Stop outside documents running code" },
            { id: "block", label: "Block and alert on addresses from shared advisories", short: "Block advisory addresses" },
          ],
        },
      ],
      items: [
        {
          id: "arrive",
          label: "The \"revised drawing\" email reaches two engineers",
          short: "the email arriving",
          sheet: "The email reaches two engineers",
          accept: { stage: ["delivery"], defence: ["flag"] },
          why: "Getting the attack to the target is delivery. Holding outside attachments for a check stops it before anyone can open it, the cheapest break of all.",
          notes: {
            stage: {
              recon: "The research came before this: the email is how the attack reaches her.",
              exploit: "Nothing has run yet. Arriving in an inbox is delivery.",
            },
            defence: {
              startup: "Nothing has been installed yet: the email has only just arrived.",
              leaving: "Nothing is leaving yet. At this moment the attack is still on its way in.",
              nocode: "That helps once someone opens the attachment. Here nobody has opened it yet.",
              block: "The advisory's address is the one infected PCs contact later on. This is an email coming in.",
            },
          },
        },
        {
          id: "open",
          label: "Nadia opens the attachment, and it runs code on her PC",
          short: "the attachment opening",
          sheet: "Nadia opens the attachment",
          accept: { stage: ["exploit"], defence: ["nocode"] },
          why: "Triggering the weakness to gain a foothold is exploitation. If outside documents cannot run code, opening one does nothing.",
          notes: {
            stage: {
              delivery: "Delivery was the email arriving. Opening it and code running is the next stage.",
              install: "Installation is setting up a way to stay. This is the moment the foothold is gained.",
            },
            defence: {
              flag: "Too late for that here: the email is already in her inbox and open.",
              startup: "Nothing has set itself to start with her PC yet. That comes after this moment.",
              leaving: "No drawings are moving yet. The attachment has only just been opened.",
              block: "Her PC is not contacting anyone yet. What matters now is what the attachment is able to do.",
            },
          },
        },
        {
          id: "stay",
          label: "A new program now starts whenever her PC starts",
          short: "the new start-up program",
          sheet: "A new program starts with her PC",
          accept: { stage: ["install"], defence: ["startup"] },
          why: "Setting up a way to stay is installation. An alert on new start-up programs catches it even after a click.",
          notes: {
            stage: {
              exploit: "The foothold was gained when the attachment ran. Starting with the PC every time is how it stays.",
              c2: "Command and control is the PC contacting the attacker. This is the program making sure it survives a restart.",
            },
            defence: {
              flag: "The email got in some time ago. Holding attachments does nothing about a program already on her PC.",
              leaving: "Nothing is being sent out at this step. The program is only making itself at home.",
              nocode: "The attachment's code has already run. This is a separate program making sure it comes back.",
              block: "This happens entirely on her PC, so there is no outside address to block yet.",
            },
          },
        },
        {
          id: "call",
          label: "Her PC contacts the advisory's address every hour",
          short: "the hourly contact",
          sheet: "Her PC contacts the advisory's address hourly",
          accept: { stage: ["c2"], defence: ["block"] },
          why: "A compromised PC phoning home for instructions is command and control. The NCSC advisory named the address, so it can be blocked and alerted on.",
          notes: {
            stage: {
              install: "The program is already installed. Contacting an outside address every hour is it being steered.",
              goal: "The goal is the drawings. The hourly contact is the PC asking for instructions.",
            },
            defence: {
              startup: "The program already starts with her PC. What is happening now is the call it makes each hour.",
              flag: "This is not an email coming in. It is her PC reaching out.",
              leaving: "These are short check-ins, far too small to look like unusual amounts of data.",
              nocode: "The attachment finished its work earlier. A program is doing the talking now.",
            },
          },
        },
        {
          id: "take",
          label: "Drawing files go to that address each night",
          short: "the drawings leaving",
          sheet: "Drawings leave each night for twelve days",
          accept: { stage: ["goal"], defence: ["leaving"] },
          why: "Taking the drawings is what the whole campaign was for: actions on objectives. An alert on unusual data leaving at night catches it, but this is the latest and costliest place to break the chain. They are Arden's drawings, so tell Arden today, and report the attack to the NCSC.",
          notes: {
            stage: {
              c2: "The hourly contact is command and control. Sending the drawings out is the goal itself.",
              recon: "Reconnaissance is the research at the very start. This is the very end: the drawings leaving.",
            },
            defence: {
              startup: "That alert would have gone off days ago. Now it is the files that are moving.",
              flag: "The email came in twelve days ago. Holding attachments cannot stop files going out.",
              nocode: "The attachment did its part long ago. This is files being copied out, night after night.",
              block: "Blocking one address helps with the hourly contact, but the attackers can switch to another. Which defence notices the drawings themselves?",
            },
          },
        },
      ],
      stuck: {
        nudge: "Follow the campaign in time: the email arrives, it is opened, it sets itself up, it calls home, and then it takes what it came for.",
        hint: "The stages run delivery, exploitation, installation, command and control, actions on objectives. Reconnaissance came before any of these. For each stage, pick the defence that acts on what is happening at that moment.",
        why: "Laying a real campaign on the kill chain shows every place it could have been broken. The attacker had to win every stage; the defender needed only one, and the earliest is the cheapest.",
        answer: [
          "The email arriving: delivery. Hold outside emails with attachments for a check",
          "The attachment opening: exploitation. Stop documents from outside running code",
          "The new start-up program: installation. Alert when a program sets itself to run at start-up",
          "The hourly contact: command and control. Block and alert on addresses from shared advisories",
          "The drawings leaving: actions on objectives. Alert when unusual amounts of data leave at night",
        ],
      },
    },
    {
      id: "osint",
      kind: "classify",
      title: "What the internet tells an attacker",
      minutes: 7,
      summary: "Five things about Brindley are public. For each, say what it gives an attacker, then how to shrink it.",
      label: "In public \u00b7 five things",
      itemHead: "What is public",
      fields: [
        {
          id: "gives",
          label: "What it gives an attacker",
          name: "what it gives an attacker",
          miss: "Not quite. Ask: does it say who to aim at, what makes a lure believable, what to break, or what to try?",
          options: [
            { id: "who", label: "Who to aim at", short: "Who to aim at" },
            { id: "lure", label: "Details that make a lure believable", short: "Lure details" },
            { id: "break", label: "A system or software to aim at", short: "Something to aim at" },
            { id: "try", label: "Passwords to try", short: "Passwords to try" },
          ],
        },
        {
          id: "shrink",
          label: "How to shrink it",
          name: "how to shrink it",
          miss: "That does not shrink this one. Ask who controls it, and what would make it tell an attacker less.",
          options: [
            { id: "public", label: "Nothing: it is public, so it cannot be changed", short: "Nothing" },
            { id: "profiles", label: "Ask staff to leave customers and projects off their profiles", short: "Projects off staff profiles" },
            { id: "press", label: "Take project and people's names out of public news", short: "Names out of public news" },
            { id: "factor", label: "Put a second factor on it, or take it off the open internet", short: "Second factor, or off the internet" },
            { id: "reset", label: "Change those passwords, and turn on a second factor", short: "Change passwords, add a second factor" },
            { id: "versions", label: "Leave versions out of adverts, and move the PCs off Windows 10", short: "Leave out the versions, and move the PCs off Windows 10" },
          ],
        },
      ],
      items: [
        {
          id: "profiles",
          label: "Nine staff profiles that mention Talon",
          short: "the staff profiles",
          sheet: "Staff profiles naming Talon",
          detail: "On a professional networking site, nine staff say they make parts for Talon.",
          accept: { gives: ["who"], shrink: ["profiles"] },
          why: "A ready-made list of who works on the defence programme: exactly whom to send a tailored email to. Staff can keep the job and drop the project.",
          notes: {
            gives: {
              lure: "They help, but above all they say which nine people work on Talon: whom to aim at.",
              break: "Profiles name people, not systems or software.",
              try: "Profiles hold no passwords. They say who to aim at.",
            },
            shrink: {
              public: "Staff can edit their own profiles. You cannot hide everything, but you can make the homework harder.",
              press: "These are the staff's own profiles, not Brindley's news.",
            },
          },
        },
        {
          id: "press",
          label: "A press release about Talon",
          short: "the press release",
          sheet: "The press release naming Talon",
          detail: "On Brindley's own site: \"proud to supply Arden Defence's Talon programme\", naming Arden's project manager.",
          accept: { gives: ["lure"], shrink: ["press"] },
          why: "A real project and a real manager's name are what made the \"revised drawing\" email believable. Brindley controls its own news, so it can say less.",
          notes: {
            gives: {
              who: "It names Arden's project manager, not Brindley's engineers. What it gives is the detail that made the email believable.",
              break: "It names a project and a person, not a system to aim at.",
              try: "A press release holds no passwords. It gives the detail for a convincing lure.",
            },
            shrink: {
              public: "It is on Brindley's own site, so Brindley can change it.",
              profiles: "This is Brindley's own press release, not a staff profile.",
            },
          },
        },
        {
          id: "login",
          label: "The remote-access login page",
          short: "the login page",
          sheet: "The remote-access login page",
          detail: "An internet-scanning search engine lists it. It asks for a password only.",
          accept: { gives: ["break"], shrink: ["factor"] },
          why: "An exposed system to aim at, found without even visiting Brindley. A second factor, or taking it off the open internet, makes it far less worth trying.",
          notes: {
            gives: {
              who: "It names no one. It is a system, open to the internet, to aim at.",
              lure: "It gives no story for a lure. It is a system to aim at.",
              try: "It is where passwords would be tried, but it holds none. It is the system to aim at.",
            },
            shrink: {
              public: "Brindley controls its own login. A second factor makes being found far less useful.",
              reset: "Changing passwords helps, but the login page would still accept a password alone.",
            },
          },
        },
        {
          id: "breach",
          label: "Two staff emails in a breach list",
          short: "the breach list",
          sheet: "Two staff emails in a breach list",
          detail: "Both work addresses are in a public list of breached accounts, from an old shopping site.",
          accept: { gives: ["try"], shrink: ["reset"] },
          why: "If either reused that shopping password at work, the list hands it over. Change those passwords, and a second factor makes any leaked one useless alone.",
          notes: {
            gives: {
              who: "It does name two people, but what it really gives is passwords from the old breach to try at work.",
              lure: "It gives no story. It gives passwords to try.",
              break: "It names no system. It gives passwords to try.",
            },
            shrink: {
              public: "The list cannot be taken down, but the passwords it holds can be made useless.",
              factor: "That protects the login page, but the leaked passwords could still work elsewhere. Change them, and add a second factor.",
            },
          },
        },
        {
          id: "advert",
          label: "A job advert for a design engineer",
          short: "the job advert",
          sheet: "The job advert naming software versions",
          detail: "It names the exact version of the design software, and \"Windows 10 PCs\". Windows 10 stopped getting free security updates in October 2025.",
          accept: { gives: ["break"], shrink: ["versions"] },
          why: "Exact versions tell an attacker which known flaws to look up before touching anything. An advert can ask for the skills without naming the versions. But hiding Windows 10 does not fix it: with no free security updates since October 2025, those PCs need upgrading or replacing.",
          notes: {
            gives: {
              who: "It names no staff. It names the software Brindley runs: something to aim at.",
              lure: "It could help a fake applicant, but mostly it says which software and versions to aim at.",
              try: "It holds no passwords. It names software to aim at.",
            },
            shrink: {
              public: "Brindley writes its own adverts. It owns its PCs too, so both can change.",
              factor: "There is no login here. The advert itself says too much.",
            },
          },
        },
      ],
      stuck: {
        nudge: "Read each one as an attacker would. Does it tell you whom to aim at, how to make an email believable, what to aim at, or what to try?",
        hint: "Two name people or projects; one of those is about Brindley's staff, the other about its customer. Two name systems or software. One holds old passwords. Each can be shrunk by whoever controls it.",
        why: "Reconnaissance is quiet and legal, and it is what turned a generic email into a convincing one. You cannot hide everything, but you can make the homework harder.",
        answer: [
          "The staff profiles: who to aim at. Ask staff to leave customers and projects off their profiles",
          "The press release: details that make a lure believable. Take project and people's names out of public news",
          "The login page: a system to aim at. Put a second factor on it, or take it off the open internet",
          "The breach list: passwords to try. Change those passwords, and turn on a second factor",
          "The job advert: software to aim at. Leave versions out of adverts, and move the PCs off Windows 10",
        ],
      },
    },
    {
      id: "write",
      kind: "write",
      title: "Write it for the managing director",
      minutes: 6,
      summary: "Your answers become a one-page threat assessment. You write the two-sentence opening in plain English, then compare it with a model answer.",
      prompt: "Write the two-sentence opening of your threat assessment for the managing director: the most serious threat in plain English, and what to do first.",
      placeholder: "The most serious threat is...",
      minWords: 20,
      mention: {
        anyOf: ["talon", "nadia", "drawing", "arden", "advisory", "ncsc", "nation", "spy", "espionage", "email", "attachment", "ransomware", "remote", "login", "second factor", "lewis", "leaver", "banner", "website", "press release", "profile", "breach", "contractor"],
        hint: "name the threat in Brindley's own terms: such as the Talon drawings, Nadia's PC or the remote-access login",
      },
      model: "The most serious threat is a patient campaign, most likely by a nation-state, that is copying our Talon drawings from Nadia's PC every night after she opened a tailored email. Today we take her PC off the network, block the address in the NCSC advisory, and tell Arden and the NCSC what has been taken; then we add a second factor to remote access and stop naming Talon in public.",
      checks: [
        { id: "top", label: "Names the Talon campaign or the drawings leaving as the most serious threat", match: [/talon|drawings?|\bnadia('s)?\b|nation state|foreign|espionage|\bsp(y|ies|ying)\b|\b(steal|copy|tak)ing\b[^.]{0,40}\b(designs?|files|plans)\b|\b(designs?|files|plans)\b[^.]{0,40}\b(stolen|copied|taken|leaving)\b/] },
        { id: "first", label: "Says what to do first", match: [/\bblock(ed|ing)?\b|\b(off|from) the (office )?(network|internet)\b|disconnect|isolat|unplug|\bcut\b[^.]{0,25}\boff\b|\b(switch|turn)\b[^.]{0,20}\bpc\b[^.]{0,10}\boff\b|\b(switch|turn) off\b[^.]{0,20}\bpc\b/] },
        { id: "tell", label: "Says who is told today: Arden, or the NCSC", match: [/\b(tell|told|telling|warn\w*|inform\w*|notif\w*|let [^.]{0,40} know|report(ing)?|contact(ing)?|ring|phone)\b[^.]{0,50}\b(arden|ncsc|our customer|the customer)\b|\barden\b[^.]{0,30}\b(told|warned|informed|know|hears?)\b/] },
        { id: "next", label: "Mentions the remote-access login, leavers or what is public", match: [/second (factor|step|check|lock)|\bremote\b|\b(mfa|2fa)\b|two (factor|step)|\bleavers?\b|\blewis\b|profiles?|\bpress\b|in public|publicly|adverts?|windows 10/] },
      ],
      stuck: {
        nudge: "Write it for someone who has never heard of a kill chain. What is being lost right now, and what would Brindley do today?",
        hint: "Lead with the campaign that is still taking drawings every night, and who is likely behind it. Then say how to stop it today, who has to be told, and what comes next.",
        why: "A managing director reads the first two sentences and decides. The threat that is live right now, and the first action, belong in them, in plain words.",
        answer: [
          "The most serious threat is a patient campaign, most likely by a nation-state, that is copying our Talon drawings from Nadia's PC every night after she opened a tailored email.",
          "Today we take her PC off the network, block the address in the NCSC advisory, and tell Arden and the NCSC what has been taken; then we add a second factor to remote access and stop naming Talon in public.",
        ],
      },
    },
  ],
  reflectionMinutes: 5,
  reflection: [
    {
      id: "q1",
      topic: { id: "m6t1", title: "Who the attackers are, and why" },
      question: "The ransomware demanded payment within 48 hours; the Talon email asked for nothing. Why does that point to two different attackers?",
      options: [
        { id: "a", label: "Ransomware is only ever used by attackers from inside", reason: "Nothing points inside: the ransomware came in through a PC that had missed its updates." },
        { id: "b", label: "Crime wants paying fast; espionage wants to stay hidden", reason: "Right. Motive predicts behaviour: loud and fast for money, quiet and patient for secrets. The two signals behave in opposite ways." },
        { id: "c", label: "The email came this month, and the ransomware last spring", reason: "Timing alone says little: the same attacker can return. What they want, and how they behave, is what tells them apart." },
        { id: "d", label: "Only nation-state teams ever send emails with attachments", reason: "Criminals send attachments all the time. What marks this one out is that it was researched and asked for nothing." },
      ],
      answer: "b",
    },
    {
      id: "q2",
      topic: { id: "m6t2", title: "The real cybercrime economy" },
      question: "Brindley has only 25 people. Why is \"we are too small to be a target\" wrong about the remote-access login?",
      options: [
        { id: "a", label: "Small companies are always chosen first by every attacker", reason: "Attackers do not pick by size. Profit-driven crime takes whatever is easiest to reach, large or small." },
        { id: "b", label: "Attackers read each company's size before deciding to try it", reason: "The scan checks nothing about size: it finds any open login, and the industry takes whatever is easiest." },
        { id: "c", label: "Every company the size of Brindley is hit within a year", reason: "Nobody can promise that. The point is that automated tools do not check size before they try a door." },
        { id: "d", label: "Automated scans find any open login, and brokers sell it on", reason: "Right. The industry does not pick by size: it finds the easy door, and specialists sell and use what is found. Being a harder target is what sends it elsewhere." },
      ],
      answer: "d",
    },
    {
      id: "q3",
      topic: { id: "m6t3", title: "The attack lifecycle: the kill chain" },
      question: "The drawings have already gone for twelve days. Why is holding outside attachments still the cheapest place to break the chain next time?",
      options: [
        { id: "a", label: "Stopped at delivery, none of the later stages can happen", reason: "Right. The attacker has to win every stage; the defender needs only one. The earliest break leaves nothing to install, steer or take." },
        { id: "b", label: "The NCSC requires every supplier to hold attachments", reason: "Nothing in the advisory says so. The reason is the chain: an early break stops every stage after it." },
        { id: "c", label: "Holding attachments also brings back the drawings already taken", reason: "Nothing brings back what has gone. An early break protects the next time, not the last." },
        { id: "d", label: "Later stages, such as installation, cannot be detected at all", reason: "They can: an alert on new start-up programs catches installation. Early is simply cheaper, because nothing has happened yet." },
      ],
      answer: "a",
    },
    {
      id: "q4",
      topic: { id: "m6t4", title: "Reconnaissance and OSINT" },
      question: "How did the attackers know to name Talon and Arden's project manager in the email?",
      options: [
        { id: "a", label: "Lewis must have passed the names to them after he left", reason: "Nothing links Lewis to the email, and there was no need: the names were already public." },
        { id: "b", label: "They read it in drawings already taken from Nadia's PC", reason: "The email came first: she opened it, and only then did drawings start to leave." },
        { id: "c", label: "Brindley's own press release and staff profiles told them", reason: "Right. Quiet, legal research: the press release names Talon and its manager, and nine profiles name who works on it." },
        { id: "d", label: "The breach list from the old shopping site included them", reason: "That list holds two staff emails and old passwords. It says nothing about Talon." },
      ],
      answer: "c",
    },
    {
      id: "q5",
      topic: { id: "m6t5", title: "How defenders use the same map" },
      question: "The IT contractor found the hourly contact because the NCSC advisory listed the address. What does that show?",
      options: [
        { id: "a", label: "Only national agencies can find attacks like this one", reason: "The IT contractor found it on Nadia's PC. The advisory gave him what to look for." },
        { id: "b", label: "One victim's shared findings let another find the same attack", reason: "Right. Threat intelligence scales by sharing: what was seen elsewhere, written down and published, let Brindley find it on its own PC." },
        { id: "c", label: "Brindley should keep what it found to itself from now on", reason: "That is the opposite lesson. Sharing what it found now can help the next supplier, as the advisory helped Brindley." },
        { id: "d", label: "Blocking one address will stop this campaign for good", reason: "It breaks one link, but attackers can change addresses. The map has many places to break the chain." },
      ],
      answer: "b",
    },
  ],
  deliverable: {
    title: "Brindley Precision: who would come for us",
    subtitle: "For the managing director \u00b7 practice exercise \u00b7 Cyber Pro Module 6 Extension",
    fileName: "brindley-threat-assessment",
    heading: "A one-page threat assessment, written by you",
    sections: [
      {
        heading: "How we make ourselves a harder target",
        lines: [
          { from: "economy", pick: { mfa: "First change: a second factor on the remote-access login, so a stolen password alone is no use." } },
          { from: "osint", field: "shrink" },
        ],
      },
      {
        heading: "Who we tell today",
        lines: [
          "Arden Defence: its Talon drawings have been copied for twelve nights.",
          "The NCSC: report the attack, so other suppliers can look for the same signs.",
        ],
      },
    ],
    tables: [
      { from: "actors", heading: "Who is behind what we saw" },
      { from: "chain", heading: "Where we break the Talon campaign" },
    ],
    opening: "write",
    topCheck: "top",
    topNote: {
      met: "Your opening names the same most serious threat as the model answer: the campaign taking the Talon drawings.",
      missed: "The model answer leads with the campaign still taking the Talon drawings from Nadia's PC every night: compare your opening with it.",
    },
    notes: [
      "Motive predicts behaviour: name the likely attacker, then protect what they are after.",
      "Break the chain as early as possible; the earliest break is the cheapest.",
      "Shrink what is public, and share what we find, as the NCSC advisory shared with us.",
    ],
  },
  doneLine: "It is another piece of evidence for the portfolio you assemble in Module 21.",
};

export default module06Extension;
