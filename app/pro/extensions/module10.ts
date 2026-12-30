import type { ExtensionManifest } from "./types";

/* Module 10 Extension: "Trouble on the network". Nothing new is taught: all
 * five Module 10 topics (eavesdropping and the man in the middle, with the
 * trust HTTPS rests on; evil-twin Wi-Fi; spoofing; denial of service; moving
 * sideways, and segmentation) are used at once on one small events company.
 * Quillfield Events is made up, and so is everyone in it, and so are its
 * venues. The learner reads the evidence from the defender's side; nothing
 * is attacked, and no attack is described beyond what the module teaches.
 *
 * Fact table (every task, hint, reflection reason and the debrief draws only
 * on these, all of which are on screen):
 * - Quillfield Events: 16 people; runs conferences and awards dinners in
 *   hotels and venues. Staff work from venues and trains, on whatever Wi-Fi
 *   is there, and have a company VPN on their laptops.
 * - The office: a reception PC, staff laptops and a file server holding
 *   every client's guest lists and event files. The network is flat: every
 *   machine can reach every other.
 * - The ticket site sells tickets for the annual conference; a hosting
 *   company runs it.
 * - This season: (1) at Kingsmere Hall, Leah's laptop showed two networks
 *   called Kingsmere-Guest; she joined the stronger one, a page asked for her
 *   work email password before it would connect, she typed it in, and the
 *   next day someone signed in to her email from another country; (2) on a
 *   train's open Wi-Fi, Owen signed in to an old supplier booking site with
 *   no padlock (plain HTTP), so anyone nearby could read what he sent,
 *   password included; (3) Grace in finance had a call showing the bank's
 *   real number; the caller claimed fraud and asked for the code the bank had
 *   just texted her; she nearly read it out, then hung up; (4) an hour after
 *   conference tickets went on sale, the ticket site stopped loading for
 *   everyone, and the hosting company saw floods of junk requests from
 *   thousands of addresses at once; (5) a laptop bought second-hand for a new
 *   starter came with a "shopping helper" program that had added its own
 *   trusted certificate authority, so it could read and change the laptop's
 *   secure web traffic with no warning.
 * - Last spring: a malicious attachment opened on the reception PC gave an
 *   attacker control of it; on it they found the IT company's admin password
 *   saved in the browser; across the flat network they signed in to the file
 *   server with it and copied every client's guest lists and event files;
 *   weeks later a client found its guest list for sale online.
 * - The office manager has six proposals (task 3). */

const module10Extension: ExtensionManifest = {
  module: 10,
  unit: "module-10-ext",
  title: "Trouble on the network",
  rowTitle: "Extension: trouble on the network",
  rowSummary: "Name five network attacks at a small events company, follow a fake hotspot to a stolen email account, check six proposed defences, trace how one PC reached every client's files, and write a one-page network briefing. Harder than the labs, and yours to keep.",
  minutes: 40,
  intro: "Module 10 put the journey from Module 2 under attack: eavesdropping and the middleman, evil twins, spoofing, floods, and attackers moving sideways once inside. Here you use all of it at one small events company, after a season of trouble on the road and in the office.",
  brief: {
    from: "From the managing director",
    initials: "QE",
    quote: "\"We have had a bad season: a stolen email account at a venue, a fake call from the bank, the ticket site down on launch day, and last spring someone got to every client's guest list. Can you give me one page: what happened, and what we change?\"",
    note: "Quillfield Events is a made-up events company of 16 people, built for this exercise, and so are its venues. Everything happens on paper and in your browser: you read the evidence, you do not test or attack anything.",
  },
  notes: {
    file: "quillfield-notes.txt \u00b7 your visit",
    place: "Quillfield Events",
    items: [
      { lead: "The company", text: "runs conferences and awards dinners in hotels and venues. Staff work from venues and trains, on whatever Wi-Fi is there, and have a company VPN on their laptops." },
      { lead: "The office", text: "has a reception PC, staff laptops and a file server with every client's guest lists and event files. The network is flat: every machine can reach every other." },
      { lead: "The ticket site", text: "sells tickets for the annual conference. A hosting company runs it." },
      { lead: "Last spring", text: ": an attacker got from the reception PC to the file server and copied every client's guest lists. Weeks later, a client found its guest list for sale online." },
    ],
  },
  tasks: [
    {
      id: "name",
      kind: "classify",
      title: "Name the attack",
      minutes: 8,
      summary: "Five things went wrong at Quillfield this season. For each, name the attack, then the pillar of the CIA triad it hit hardest.",
      label: "This season \u00b7 five incidents",
      itemHead: "What happened",
      fields: [
        {
          id: "attack",
          label: "The attack",
          name: "the attack",
          miss: "Not that attack. Ask: was someone listening, sitting in the middle, faking a network, faking an identity, or flooding a service?",
          options: [
            { id: "eaves", label: "Eavesdropping", short: "Eavesdropping" },
            { id: "mitm", label: "Man in the middle", short: "Man in the middle" },
            { id: "twin", label: "Evil twin", short: "Evil twin" },
            { id: "spoof", label: "Spoofing", short: "Spoofing" },
            { id: "dos", label: "Denial of service", short: "Denial of service" },
          ],
        },
        {
          id: "pillar",
          label: "Pillar hit hardest",
          name: "the pillar it hit hardest",
          miss: "Not that pillar. Ask: was a secret exposed, was something changed, or did something stop working?",
          options: [
            { id: "c", label: "Confidentiality", short: "Confidentiality" },
            { id: "i", label: "Integrity", short: "Integrity" },
            { id: "a", label: "Availability", short: "Availability" },
          ],
        },
      ],
      items: [
        {
          id: "venue",
          label: "Kingsmere Hall: two networks of one name",
          short: "the Kingsmere Hall network",
          sheet: "Two Kingsmere-Guest networks at a venue",
          detail: "Leah's laptop showed two networks called Kingsmere-Guest. She joined the stronger one, and a page asked for her work email password before it would connect. She typed it in. The next day, someone signed in to her email from another country.",
          accept: { attack: ["twin"], pillar: ["c"] },
          why: "A fake hotspot wore the venue's own name, and its page took her password. What was lost was a secret: her email account. That password has to change, everywhere she used it.",
          notes: {
            attack: {
              eaves: "More than listening happened: a fake network wearing the venue's name took her password. That is an evil twin.",
              mitm: "Her traffic did pass through the attacker, but what made it possible was a fake network wearing the venue's own name: an evil twin.",
              spoof: "The network's name was faked, but this attack has its own name: a fake hotspot posing as the venue's, an evil twin.",
            },
            pillar: {
              i: "The worst of it is a secret taken: her password, and then her email. That is confidentiality.",
              a: "Nothing went offline. Her password, and then her email, were taken.",
            },
          },
        },
        {
          id: "train",
          label: "Owen on the train",
          short: "Owen's train Wi-Fi",
          sheet: "Plain web traffic on a train's open Wi-Fi",
          detail: "On the train's open Wi-Fi, Owen signed in to an old supplier booking site that has no padlock: its pages are plain HTTP, not HTTPS. Anyone nearby on the same Wi-Fi could read what he sent, his password included.",
          accept: { attack: ["eaves"], pillar: ["c"] },
          why: "On an open network, plain traffic is a postcard anyone nearby can read. Nothing had to be faked or changed. His password for that site has to change, everywhere he used it.",
          notes: {
            attack: {
              twin: "There was only the train's own Wi-Fi. The danger is that it is open, and the site has no padlock.",
              mitm: "Nothing needs to be relayed or changed: on open Wi-Fi, plain traffic can simply be read.",
            },
            pillar: {
              i: "Nothing was changed. Plain traffic can be read: confidentiality.",
              a: "Nothing went offline. Plain traffic can be read: confidentiality.",
            },
          },
        },
        {
          id: "call",
          label: "The call from the bank",
          short: "the bank call",
          sheet: "A call showing the bank's real number",
          detail: "Grace in finance had a call that showed the bank's real number. The caller said there was fraud on the account and asked for the code the bank had just texted her. She nearly read it out, then hung up.",
          accept: { attack: ["spoof"], pillar: ["c"] },
          why: "Caller ID shows whatever the caller claims. The forged number made the call believable; the prize was a secret code.",
          notes: {
            attack: {
              mitm: "Nobody got in between anyone's traffic. A forged number on the screen did the work: spoofing.",
              twin: "No Wi-Fi was involved. The phone showed a number the caller faked.",
              eaves: "Nobody was listening in. The caller faked the number on the screen.",
            },
            pillar: {
              i: "Nothing was changed. The caller wanted a secret code: confidentiality.",
              a: "Nothing went offline. The caller wanted a secret code: confidentiality.",
            },
          },
        },
        {
          id: "launch",
          label: "Ticket launch day",
          short: "the ticket site",
          sheet: "Ticket site down on launch day",
          detail: "An hour after conference tickets went on sale, the ticket site stopped loading for everyone. The hosting company saw floods of junk requests from thousands of addresses at once.",
          accept: { attack: ["dos"], pillar: ["a"] },
          why: "Thousands of sources at once is a distributed flood. Nothing was stolen or changed; real buyers simply could not get in.",
          notes: {
            attack: {
              eaves: "Nothing was read. The site was swamped with junk requests.",
              spoof: "Nobody pretended to be anyone. Thousands of addresses sent junk at once: a flood.",
              mitm: "Nobody sat in between. The site was swamped from thousands of addresses.",
            },
            pillar: {
              c: "No data was taken. The site simply could not be reached: availability.",
              i: "No data was changed. Real buyers could not get through: availability.",
            },
          },
        },
        {
          id: "laptop",
          label: "The second-hand laptop",
          short: "the second-hand laptop",
          sheet: "A second-hand laptop with a rogue certificate",
          detail: "A laptop bought second-hand for a new starter came with a \"shopping helper\" program. It had added its own trusted certificate authority, so it could read and change the laptop's secure web traffic with no warning.",
          accept: { attack: ["mitm"], pillar: ["c", "i"] },
          why: "Trusted by the laptop, it could pose as any site and sit between the laptop and every site, reading and changing what passed. HTTPS raised no warning. The laptop is wiped and set up again before anyone uses it.",
          notes: {
            attack: {
              eaves: "It did more than listen: trusted by the laptop, it could pose as any site and change what passed.",
              twin: "No Wi-Fi was involved. It sits on the laptop itself, between the laptop and every site.",
              spoof: "It does fake identities, but its whole job is sitting between the laptop and every site: a man in the middle.",
            },
            pillar: {
              a: "Nothing went offline. It could read and change secure traffic.",
            },
          },
        },
      ],
      stuck: {
        nudge: "Take each incident on its own. Was someone listening, sitting in between, faking a network, faking an identity, or flooding a service?",
        hint: "One is a fake hotspot, one is open Wi-Fi with no padlock, one is a faked number, one is thousands of sources at once, and one sits on the laptop itself. Only the flood is about availability.",
        why: "Naming the attack points to its defence, and naming the pillar says what kind of incident you have. A flood needs very different help from a stolen secret.",
        answer: [
          "Kingsmere Hall: evil twin. Confidentiality",
          "Owen's train Wi-Fi: eavesdropping. Confidentiality",
          "The bank call: spoofing. Confidentiality",
          "The ticket site: denial of service. Availability",
          "The second-hand laptop: man in the middle. Confidentiality or integrity",
        ],
      },
    },
    {
      id: "hotspot",
      kind: "chain",
      title: "Follow the fake hotspot",
      minutes: 7,
      summary: "Put what happened to Leah at Kingsmere Hall in order, from the attacker's laptop to her stolen email. Then pick the habit that would have stopped it.",
      orderLabel: "Kingsmere Hall \u00b7 first step at the top",
      steps: [
        { id: "broadcast", label: "A laptop near the venue broadcasts Kingsmere-Guest, the venue's own network name" },
        { id: "join", label: "Leah's laptop shows two Kingsmere-Guest networks, and she joins the stronger one" },
        { id: "page", label: "A page asks for her work email password before it will connect, and she types it in" },
        { id: "through", label: "All her traffic now flows through the attacker's laptop" },
        { id: "email", label: "The next day, someone signs in to her work email from another country" },
      ],
      also: [["broadcast", "join", "through", "page", "email"]],
      start: ["through", "email", "broadcast", "page", "join"],
      pick: {
        question: "Using the order above: which single habit would have stopped it?",
        noun: "habit",
        cue: "pick the habit that would have stopped it",
        wrongLine: "would not have stopped it",
        answer: "nopass",
        options: [
          { id: "name", label: "Check the network's name matches the venue's sign", reason: "Both networks had the venue's own name. Anyone can name a network anything, so a match proves nothing." },
          { id: "signal", label: "Join whichever network has the strongest signal", reason: "That is what Leah did. The attacker's laptop was nearer, so its signal was the stronger one." },
          { id: "vpn", label: "Switch on the VPN once the Wi-Fi has connected", reason: "The page asked for her password before the Wi-Fi would connect, so before any VPN was running. She had already typed it." },
          { id: "nopass", label: "Never type a password into a page the Wi-Fi shows", reason: "Right. A venue's network never needs a work email password. Refusing that page breaks the chain at the step that cost her the account." },
        ],
      },
      stuck: {
        nudge: "Start with the attacker, before Leah arrives: what had to exist first for her laptop to show two networks?",
        hint: "Broadcast, joined, the password page, traffic through the attacker, then the sign-in from abroad. The middle two can go either way round. For the habit, look at the step where she handed something over.",
        why: "An evil twin preys on trust in a name. The habits that defeat it do not rely on the name: never hand a password to a Wi-Fi page, and treat names as claims.",
        answer: [
          "A laptop near the venue broadcasts the venue's own network name",
          "Leah joins the stronger of the two",
          "A page asks for her work email password, and she types it in",
          "All her traffic flows through the attacker's laptop (this step and the one before it can go either way round)",
          "Someone signs in to her email from another country",
          "The habit: never type a password into a page the Wi-Fi shows",
        ],
      },
    },
    {
      id: "defences",
      kind: "classify",
      title: "Check the proposals",
      minutes: 8,
      summary: "The office manager has six proposals. For each, say which attack it is aimed at, then whether it will work.",
      label: "The office manager's list \u00b7 six proposals",
      itemHead: "Proposal",
      fields: [
        {
          id: "against",
          label: "Aimed at",
          name: "what it is aimed at",
          miss: "Not that attack. Read the proposal again: which incident is it trying to stop?",
          options: [
            { id: "eaves", label: "Eavesdropping on open Wi-Fi", short: "Eavesdropping" },
            { id: "twin", label: "Evil twin hotspots", short: "Evil twins" },
            { id: "spoof", label: "Spoofed calls", short: "Spoofed calls" },
            { id: "dos", label: "Floods on the ticket site", short: "Floods" },
            { id: "lateral", label: "Moving sideways in the office", short: "Moving sideways" },
          ],
        },
        {
          id: "works",
          label: "Will it work?",
          name: "whether it will work",
          miss: "Not quite. Ask: does it fit the attack it is aimed at, answer some other problem, or only feel safe?",
          options: [
            { id: "yes", label: "Yes: it fits the attack", short: "Yes, it fits" },
            { id: "other", label: "No: it answers a different problem", short: "No, wrong problem" },
            { id: "false", label: "No: it is false comfort", short: "No, false comfort" },
          ],
        },
      ],
      items: [
        {
          id: "scrub",
          label: "Put the ticket site behind a DDoS protection service before tickets next go on sale",
          short: "the protection service",
          sheet: "DDoS protection for the ticket site",
          accept: { against: ["dos"], works: ["yes"] },
          why: "A scrubbing service absorbs and filters the flood before it reaches the site, so real buyers still get through.",
          notes: {
            against: {
              eaves: "It is about the ticket site being swamped, not anyone listening on Wi-Fi.",
              spoof: "Nobody faked an identity on launch day. The site was flooded.",
            },
            works: {
              other: "It fits exactly: a flood is volume, and this absorbs it.",
              false: "It does work: a scrubbing service filters the flood before it arrives.",
            },
          },
        },
        {
          id: "training",
          label: "Give the ticket team phishing training, so the next flood is stopped",
          short: "the phishing training",
          sheet: "Phishing training against floods",
          accept: { against: ["dos"], works: ["other"] },
          why: "Training helps against phishing, but a flood tricks nobody. It is volume aimed at availability, so it needs capacity and filtering.",
          notes: {
            against: {
              spoof: "The proposal says what it is for: the next flood on the ticket site.",
              lateral: "The proposal says what it is for: the next flood on the ticket site.",
            },
            works: {
              yes: "Nobody is tricked in a flood, so training cannot stop one. It answers a different problem.",
              false: "Training is a real defence, just for a different attack. A flood needs capacity and filtering.",
            },
          },
        },
        {
          id: "callback",
          label: "Finance hangs up on any \"bank\" call and rings back on the number on the bank card",
          short: "ringing back",
          sheet: "Ring the bank back on the card's number",
          accept: { against: ["spoof"], works: ["yes"] },
          why: "Calling back on a number you already trust goes round the forged one entirely.",
          notes: {
            against: {
              eaves: "It is about calls that fake the bank's number, not anyone listening.",
              twin: "No Wi-Fi is involved. It is about calls that fake the bank's number.",
            },
            works: {
              other: "It is aimed at exactly this problem, and calling back on a trusted number beats it.",
              false: "It is real protection: it goes round the forged number entirely.",
            },
          },
        },
        {
          id: "callerid",
          label: "Finance trusts a call if the bank's real number shows on the screen",
          short: "trusting caller ID",
          sheet: "Trust a call that shows the bank's number",
          accept: { against: ["spoof"], works: ["false"] },
          why: "Caller ID shows whatever number the caller claims, as Grace's call proved. A real number on screen proves nothing.",
          notes: {
            against: {
              eaves: "It is about which calls to believe, so it is aimed at spoofed calls.",
              twin: "No Wi-Fi is involved. It is about which calls to believe.",
            },
            works: {
              yes: "Grace's call showed the bank's real number and was a fake. Caller ID is a claim, not proof.",
              other: "It is aimed at the right problem, spoofed calls, but it trusts the very thing being faked.",
            },
          },
        },
        {
          id: "split",
          label: "Split the office network so the reception PC cannot reach the file server",
          short: "splitting the network",
          sheet: "Reception cut off from the file server",
          accept: { against: ["lateral"], works: ["yes"] },
          why: "That is segmentation: a foothold on reception can no longer reach the client files, whatever it finds.",
          notes: {
            against: {
              eaves: "It is about what one office PC can reach, not Wi-Fi.",
              dos: "It is about what one office PC can reach, not the ticket site.",
            },
            works: {
              other: "It is exactly last spring's problem: reception reaching the file server.",
              false: "It is real containment: no route from reception to the file server.",
            },
          },
        },
        {
          id: "vpn",
          label: "Owen uses the company VPN whenever he works on a train's Wi-Fi",
          short: "Owen's VPN",
          sheet: "VPN on train Wi-Fi",
          accept: { against: ["eaves"], works: ["yes"] },
          why: "It encrypts everything across a network nobody at Quillfield controls, so anyone listening captures only noise.",
          notes: {
            against: {
              twin: "A VPN protects traffic on a twin too, but this proposal is about the train's open Wi-Fi, where anyone nearby can listen.",
              lateral: "It is about Owen's traffic on the train, not the office network.",
            },
            works: {
              other: "It fits: on open Wi-Fi, a VPN turns readable traffic into noise.",
              false: "It is real protection: everything is encrypted across a network Quillfield does not control.",
            },
          },
        },
      ],
      stuck: {
        nudge: "For each proposal, find the incident it is trying to stop. Then ask: does it fit how that attack works?",
        hint: "Two proposals are about the flood, two about bank calls, one about the office and one about the train. One trusts what can be faked, and one brings the wrong tool to a flood.",
        why: "The defence must fit the attack. Encryption and training do nothing against a flood, and a number on a screen is only a claim.",
        answer: [
          "The protection service: floods. Yes, it fits",
          "The phishing training: floods. No, it answers a different problem",
          "Ringing back: spoofed calls. Yes, it fits",
          "Trusting caller ID: spoofed calls. No, it is false comfort",
          "Splitting the network: moving sideways. Yes, it fits",
          "Owen's VPN: eavesdropping. Yes, it fits",
        ],
      },
    },
    {
      id: "foothold",
      kind: "chain",
      title: "Follow the foothold",
      minutes: 7,
      summary: "Last spring an attacker got from the reception PC to every client's files. Put it in order, then pick the change that would have kept them on that first PC.",
      orderLabel: "Last spring \u00b7 first step at the top",
      steps: [
        { id: "open", label: "Someone opens a malicious attachment on the reception PC, and an attacker takes control of it" },
        { id: "find", label: "On that PC, the attacker finds the IT company's admin password saved in the browser" },
        { id: "sign", label: "Across the flat office network, they sign in to the file server with it" },
        { id: "copy", label: "They copy every client's guest lists and event files" },
        { id: "sold", label: "Weeks later, a client finds its guest list for sale online" },
      ],
      start: ["copy", "open", "sold", "sign", "find"],
      pick: {
        question: "Using the order above: which change would have kept the attacker on the reception PC, whatever they found there?",
        noun: "change",
        cue: "pick the change that would have kept them on that PC",
        wrongLine: "would not have kept them on the reception PC",
        answer: "segment",
        options: [
          { id: "edge", label: "A stronger firewall where the office meets the internet", reason: "The attacker was already inside, on reception. A firewall at the edge does nothing about movement inside the walls." },
          { id: "segment", label: "Reception in its own zone, cut off from the file server", reason: "Right. With segmentation there is no route from reception to the file server, so even the saved password reaches nothing. That password is changed as well: the attacker has it." },
          { id: "backup", label: "A nightly backup of the file server, kept offline", reason: "A backup brings files back after they are lost. These were copied, not lost, so it changes nothing." },
          { id: "antivirus", label: "Antivirus on the file server, to catch the attacker", reason: "Signing in with a real admin password looks like normal work, so there is nothing for it to catch." },
        ],
      },
      stuck: {
        nudge: "Start where the attacker started: one PC, at reception. What did they need before they could touch the file server?",
        hint: "Attachment, saved password, sign-in across the flat network, copying, then the guest list for sale. For the change, look at the step that crossed from reception to the file server.",
        why: "Attackers land small and move towards the prize. Segmentation limits how far a foothold reaches, so one PC is a small incident, not every client's files.",
        answer: [
          "A malicious attachment gives an attacker the reception PC",
          "They find the IT company's admin password saved in the browser",
          "Across the flat network, they sign in to the file server",
          "They copy every client's files",
          "A client finds its guest list for sale",
          "The change: reception in its own zone, cut off from the file server",
        ],
      },
    },
    {
      id: "write",
      kind: "write",
      title: "Write it for the managing director",
      minutes: 5,
      summary: "Your answers become a one-page network briefing. You write the two-sentence opening in plain English, then compare it with a model answer.",
      prompt: "Write the two-sentence opening of your briefing for the managing director: the most serious problem in plain English, and what to do first.",
      placeholder: "The most serious problem is...",
      minWords: 20,
      mention: {
        anyOf: ["network", "reception", "file server", "guest list", "client", "wi-fi", "wifi", "venue", "kingsmere", "hotspot", "train", "vpn", "call", "bank", "ticket", "flood", "laptop", "certificate", "leah", "owen", "grace", "spring", "email", "password"],
        hint: "name the problem in Quillfield's own terms: such as the flat office network, the venue Wi-Fi or the ticket site",
      },
      model: "The most serious problem is that our office network is flat: last spring one infected reception PC reached the file server, and every client's guest lists were copied. This week we tell every client, check whether the ICO must be told, and change every exposed password; this month we split the network so reception cannot reach the file server, watch for odd movement inside it, and use the VPN on venue and train Wi-Fi.",
      checks: [
        { id: "top", label: "Names the flat office network, or last spring's break-in, as the most serious problem", anyOf: ["flat", "reception", "file server", "guest list", "spring", "sideways"] },
        { id: "first", label: "Says what to do first", anyOf: ["split", "segment", "zone", "cut off", "separate", "this month", "this week"] },
        { id: "tell", label: "Says who is told: the clients whose guest lists were copied, or the ICO", match: [/\bico\b|information commissioner|\b(tell|told|telling|warn\w*|inform\w*|notif\w*|contact(ing)?)\b[^.]{0,50}\b(clients?|customers?|guests?)\b|\b(clients?|customers?|guests?)\b[^.]{0,40}\b(told|warned|informed)\b|\blet\b[^.]{0,40}\b(clients?|customers?|guests?)\b[^.]{0,20}\bknow\b/] },
        { id: "next", label: "Mentions another door: venue Wi-Fi, the VPN, spoofed calls or the ticket site", anyOf: ["vpn", "wi-fi", "wifi", "venue", "train", "call", "bank", "ticket", "flood", "ddos"] },
      ],
      stuck: {
        nudge: "Write it for someone who has never heard the words lateral movement. What did last spring cost, why could it happen, and what changes this month?",
        hint: "Lead with the flat office network and what one infected PC reached. Then say who has to be told this week, what changes this month, and one habit for staff on the road.",
        why: "A managing director reads the first two sentences and decides. The problem that cost every client's files, and the first actions, belong in them, in plain words.",
        answer: [
          "The most serious problem is that our office network is flat: last spring one infected reception PC reached the file server, and every client's guest lists were copied.",
          "This week we tell every client, check whether the ICO must be told, and change every exposed password; this month we split the network so reception cannot reach the file server, watch for odd movement inside it, and use the VPN on venue and train Wi-Fi.",
        ],
      },
    },
  ],
  reflectionMinutes: 5,
  reflection: [
    {
      id: "q1",
      topic: { id: "m10t1", title: "Eavesdropping and the middleman" },
      question: "The shopping helper read the laptop's secure traffic with no warning at all. Why did HTTPS not protect it?",
      options: [
        { id: "a", label: "HTTPS only protects traffic on home and office networks", reason: "HTTPS works on any network. Here the laptop itself had been told to trust the wrong authority." },
        { id: "b", label: "The program switched HTTPS off for every site the laptop opened", reason: "HTTPS stayed on. The program posed as each site inside it, which is worse, because nothing looked wrong." },
        { id: "c", label: "The laptop trusted its certificate, so its fakes passed the check", reason: "Right. HTTPS checks a site's identity against the authorities a device trusts. Add a rogue one, and every forged identity passes." },
        { id: "d", label: "Second-hand laptops cannot use HTTPS until they are updated", reason: "Nothing stops a second-hand laptop using HTTPS. The problem was what had been added to what it trusts." },
      ],
      answer: "c",
    },
    {
      id: "q2",
      topic: { id: "m10t2", title: "Wi-Fi attacks: the evil twin" },
      question: "Leah's network had the venue's exact name. Why did that not make it safe?",
      options: [
        { id: "a", label: "The venue had printed the wrong network name on its sign", reason: "Nothing says the sign was wrong. Both networks had the right name; one of them was the attacker's." },
        { id: "b", label: "Names only matter when a laptop has auto-connect turned on", reason: "Auto-connect makes it worse, but Leah chose the network herself. The name was the trap either way." },
        { id: "c", label: "Hotel networks are never given a name in the first place", reason: "Every Wi-Fi network has a name. The trouble is that anyone can choose any name." },
        { id: "d", label: "Anyone can give a network any name, so a match proves nothing", reason: "Right. A network's name is a label, not proof. That is the whole evil-twin trick." },
      ],
      answer: "d",
    },
    {
      id: "q3",
      topic: { id: "m10t3", title: "Spoofing and impersonation" },
      question: "Why is ringing back on the number on the bank card the right answer to Grace's call?",
      options: [
        { id: "a", label: "It goes round the forged number, to a line the bank really owns", reason: "Right. Checking on a channel you already trust bypasses whatever the caller made the screen show." },
        { id: "b", label: "Banks block every number they did not dial themselves first", reason: "Banks cannot control what shows on Grace's screen. Caller ID shows whatever the caller claims." },
        { id: "c", label: "Ringing back lets finance listen to the caller's voice again", reason: "Voices can be faked, or simply confident. The point is reaching the bank on a number you trust." },
        { id: "d", label: "Calls to the number on a card can never be listened in to", reason: "That is not what makes it safe. It is safe because Grace chose the number, not the caller." },
      ],
      answer: "a",
    },
    {
      id: "q4",
      topic: { id: "m10t4", title: "Denial of service" },
      question: "Why was phishing training no answer to the flood on the ticket site?",
      options: [
        { id: "a", label: "Training only works when the whole company takes it at once", reason: "Training works person by person. A flood needs nobody to be fooled at all." },
        { id: "b", label: "A flood is pure volume against availability: nobody is tricked", reason: "Right. The defence must fit the attack. Floods are met with capacity, distribution and filtering, like a scrubbing service." },
        { id: "c", label: "The flood came from abroad, where training does not apply", reason: "Where it came from is not the point: it came from thousands of addresses at once, and nobody was tricked into anything." },
        { id: "d", label: "Floods only ever hit sites that keep card details on them", reason: "Floods hit any site someone wants offline. The ticket site went down because of volume, not its data." },
      ],
      answer: "b",
    },
    {
      id: "q5",
      topic: { id: "m10t5", title: "Moving sideways, and stopping it" },
      question: "Last spring the attacker was already inside the office. Why watch activity inside, as well as keeping the firewall?",
      options: [
        { id: "a", label: "Reception suddenly reaching the file server is the early warning", reason: "Right. Assume breach: a PC touching a machine it never talks to is how sideways movement is caught before the files go." },
        { id: "b", label: "Firewalls stop working once an attacker is inside the office", reason: "A firewall keeps working, at the edge. It simply cannot see movement between machines inside." },
        { id: "c", label: "Watching inside lets the firewall block the attachment next time", reason: "Watching inside does not change the firewall. It spots a foothold moving, so it can be stopped early." },
        { id: "d", label: "Watching inside replaces the need to split the network at all", reason: "It does not replace segmentation. Limiting reach and watching for movement are two layers that work together." },
      ],
      answer: "a",
    },
  ],
  deliverable: {
    title: "Quillfield Events: trouble on the network",
    subtitle: "For the managing director \u00b7 practice exercise \u00b7 Cyber Pro Module 10 Extension",
    fileName: "quillfield-network-briefing",
    heading: "A one-page network briefing, written by you",
    tables: [
      { from: "name", heading: "What happened this season" },
      { from: "defences", heading: "The office manager's proposals, checked" },
    ],
    sections: [
      {
        heading: "Put right this week",
        lines: [
          "Change every password that was exposed: Leah's email, Owen's supplier booking site and the IT company's admin password. Change it anywhere else it was used too.",
          "The second-hand laptop: wipe it and set it up again before the new starter uses it.",
        ],
      },
      {
        heading: "Who we tell about last spring",
        lines: [
          "Every client: their guest lists were copied, and one was found for sale. Tell them now, so their guests can be warned.",
          "The ICO: check whether it must be told, and whether anyone has. The limit is 72 hours from finding out, so a late report goes in now, with the reason.",
        ],
      },
    ],
    opening: "write",
    topCheck: "top",
    topNote: {
      met: "Your opening names the same most serious problem as the model answer: the flat office network that let one reception PC reach every client's files.",
      missed: "The model answer leads with the flat office network, which let one infected reception PC reach every client's files: compare your opening with it.",
    },
    notes: [
      "Encrypt the journey on any network you do not control: HTTPS and the VPN.",
      "A network name or a number on a screen is a claim, not proof: check another way.",
      "Match the defence to the attack, and split the office so one PC cannot reach everything.",
    ],
  },
  doneLine: "It is another piece of evidence for the portfolio you assemble in Module 21.",
};

export default module10Extension;
