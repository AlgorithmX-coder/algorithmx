import type { ExtensionManifest } from "./types";

/* Module 2 Extension: "What the internet can see". Nothing new is taught: all
 * five Module 2 topics (the journey of a message; IP and DNS; HTTP, HTTPS and
 * the padlock; ports and protocols; the lookup / journey / destination map)
 * are used at once on one small company's internet connection. Hollins Bay
 * Cottages is made up, and so is its address (203.0.113.24 is a range set
 * aside for examples). The learner reads a scan and three incidents on
 * paper; nothing is scanned or tested.
 *
 * Fact table (every task, hint, reflection reason and the debrief draws only
 * on these, all of which are on screen):
 * - Booking website on a server in the back office; guests book, pay and
 *   sign in there, at https:// and plain http:// addresses.
 * - One public address; the router passes five ports through: 23 (CCTV
 *   recorder), 25 (old mail program), 80 and 443 (booking website), 3389
 *   (office server).
 * - The owner works on the server from home over Remote Desktop; the
 *   router's built-in VPN has never been switched on.
 * - Email moved to a cloud service two years ago; the old mail program was
 *   never removed.
 * - The car-park CCTV recorder: remote access nobody remembers turning on,
 *   factory password.
 * - Lookups for the web address are answered only by the domain company's
 *   own name servers.
 * - Three odd things last month: Saturday 8am to noon almost nobody could reach
 *   the site though the server ran (domain company emailed about a fault on its
 *   name servers); a guest on campsite Wi-Fi clicked past a certificate
 *   warning and lost her account (certificate valid, nobody else affected);
 *   the site slows every evening with thousands of failed Remote Desktop
 *   sign-ins from all over the world.
 * - One regular guest booked as normal on the Saturday (stated in task 2);
 *   she had looked at the site at 7.45, before the fault (task 3's question). */

const module02Extension: ExtensionManifest = {
  module: 2,
  unit: "module-02-ext",
  title: "What the internet can see",
  rowTitle: "Extension: what the internet can see",
  rowSummary: "Read a scan and three odd incidents for a small holiday-lets company, and write a one-page review of what the internet can see. Harder than the labs, and yours to keep.",
  minutes: 40,
  intro: "Module 2 gave you the map: the journey of a message, how names become addresses, what the padlock protects, the doors that ports open, and the three stages every attack lands on. Here you use all of it on one small company's internet connection, and on three odd things nobody could explain.",
  brief: {
    from: "From the operations manager",
    initials: "OM",
    quote: "\"Our card-payment provider wants a review of what our office connection shows to the internet. Our IT contractor ran a scan before he left, and last month three odd things happened that nobody could explain. Can you give me one page: what is open that should not be, and what those three things were?\"",
    note: "Hollins Bay Cottages is a made-up holiday-lets company of nine staff, built for this exercise. Everything happens on paper and in your browser: you read the evidence, you do not scan or test anything.",
  },
  notes: {
    file: "office-notes.txt \u00b7 your visit",
    place: "Hollins Bay Cottages",
    items: [
      { lead: "Booking website", text: "runs on a server in the back office. Guests book, pay and sign in to their own accounts on it, at https:// and plain http:// addresses." },
      { lead: "Office connection", text: ": one public address, 203.0.113.24. The router passes five ports through to devices inside." },
      { lead: "Remote working", text: ": the owner sometimes works on the office server from home over Remote Desktop. The router has a built-in VPN that has never been switched on." },
      { lead: "Email", text: "moved to a cloud service two years ago. The old mail program on the server was never removed." },
      { lead: "CCTV recorder", text: "for the car park. Nobody remembers turning on remote access, and it still has its factory password." },
      { lead: "Web address", text: ": its lookups are answered only by the domain company's own name servers, which came free with the domain." },
    ],
  },
  tasks: [
    {
      id: "scan",
      kind: "classify",
      title: "Read the scan",
      minutes: 10,
      summary: "The contractor's scan found five open ports on the office's public address. For each, say which service listens behind it, then what to do about it.",
      label: "The scan of 203.0.113.24 \u00b7 five open ports",
      itemHead: "Open port",
      fields: [
        {
          id: "service",
          label: "Service behind it",
          name: "the service",
          miss: "That is not the service that listens on this port. Match the number to its usual job, then check what the router passes it to.",
          options: [
            { id: "https", label: "HTTPS: encrypted web pages", short: "HTTPS (encrypted web)" },
            { id: "rdp", label: "Remote Desktop (RDP)", short: "Remote Desktop" },
            { id: "http", label: "HTTP: plain web pages", short: "HTTP (plain web)" },
            { id: "ssh", label: "SSH: encrypted remote command line", short: "SSH" },
            { id: "smtp", label: "SMTP: email between servers", short: "SMTP (email)" },
            { id: "telnet", label: "Telnet: plain-text remote login", short: "Telnet (plain text)" },
            { id: "dns", label: "DNS: name lookups", short: "DNS" },
          ],
        },
        {
          id: "action",
          label: "What to do",
          name: "what to do",
          miss: "That does not fit this door. Ask who needs it, and whether it speaks in plain text.",
          options: [
            { id: "keep", label: "Keep it open", short: "Keep open" },
            { id: "vpn", label: "Only through the VPN", short: "Only through the VPN" },
            { id: "close", label: "Close it", short: "Close" },
            { id: "swap", label: "Swap for the encrypted version", short: "Swap for the encrypted version" },
          ],
        },
      ],
      items: [
        {
          id: "p23",
          label: "Port 23",
          short: "port 23",
          sheet: "Port 23, the car-park CCTV recorder",
          detail: "Passed through to the car-park CCTV recorder.",
          accept: { service: ["telnet"], action: ["close"] },
          why: "Telnet is a plain-text remote login, and the recorder still has its factory password: the way the Mirai botnet built its army of cameras. Nobody uses it, so close it.",
          miss: { service: "That is not what listens on port 23. The recorder takes remote logins the oldest way there is, in plain text." },
          notes: {
            action: {
              keep: "A door nobody uses, with a factory password behind it, is the easiest way in on the whole list.",
              vpn: "Nobody uses remote access to the recorder, so there is nothing to keep behind the VPN. A door nobody needs is closed.",
              swap: "Nobody needs remote access to the recorder at all, so there is nothing to swap in. Close it.",
            },
          },
        },
        {
          id: "p25",
          label: "Port 25",
          short: "port 25",
          sheet: "Port 25, the old mail program",
          detail: "Passed through to the old mail program on the server.",
          accept: { service: ["smtp"], action: ["close"] },
          why: "Email moved to the cloud two years ago, so this door has no job left. Every open port is attack surface: close the ones nothing needs.",
          miss: { service: "That is not what listens on port 25. It goes to the old mail program: which protocol carries email between servers?" },
          notes: {
            action: {
              keep: "Email runs in the cloud now. Nothing needs this door, so it is attack surface with nothing gained.",
              vpn: "Staff never use this door; other mail servers would. And nothing needs it any more, so close it.",
              swap: "There is nothing to make safer: email has moved to the cloud. Close it.",
            },
          },
        },
        {
          id: "p80",
          label: "Port 80",
          short: "port 80",
          sheet: "Port 80, the booking pages in plain text",
          detail: "Passed through to the booking website: the same pages, at plain http:// addresses.",
          accept: { service: ["http"], action: ["swap"] },
          why: "Plain HTTP sends everything in the clear, including the session cookie that keeps a guest signed in. Send every visitor to the encrypted pages on 443 instead.",
          miss: { service: "That is not what listens on port 80. It serves the booking pages: the plain version or the encrypted one?" },
          notes: {
            action: {
              keep: "Guests sign in on these pages, and here their session cookie would cross the network in plain text.",
              vpn: "Guests are members of the public: they cannot use the office VPN.",
              close: "Guests who type the address without https:// arrive here. Rather than shut them out, send them to the encrypted pages on 443.",
            },
          },
        },
        {
          id: "p443",
          label: "Port 443",
          short: "port 443",
          sheet: "Port 443, the booking website",
          detail: "Passed through to the booking website, where guests book, pay and sign in.",
          accept: { service: ["https"], action: ["keep"] },
          why: "This is the business: guests book, pay and sign in here, and HTTPS keeps it private. It stays open, and kept up to date.",
          miss: { service: "That is not what listens on port 443. Browsers knock here for the booking pages: the plain version or the encrypted one?" },
          notes: {
            action: {
              close: "Close it and no guest can book. This is the one door the company needs open to everyone.",
              vpn: "Guests are members of the public: they cannot use the office VPN.",
              swap: "It already is the encrypted version: HTTPS.",
            },
          },
        },
        {
          id: "p3389",
          label: "Port 3389",
          short: "port 3389",
          sheet: "Port 3389, the office server",
          detail: "Passed through to the office server.",
          accept: { service: ["rdp"], action: ["vpn", "close"] },
          why: "Remote Desktop open to the internet is a login box the whole world can try. The owner still needs it, so switch on the router's VPN and reach the server only through that, which closes it to everyone else.",
          miss: { service: "That is not what listens on port 3389. This door gives full remote control of the server's screen." },
          notes: {
            action: {
              keep: "Remote Desktop open to the internet is a login box the whole world can try: one of ransomware's favourite front doors.",
              swap: "The danger here is not plain text: it is that anyone on the internet can reach the login. The fix is taking it off the open internet.",
            },
          },
        },
      ],
      stuck: {
        nudge: "Take one port at a time. Which service usually listens on that number? Then ask: who needs this door, and does it speak in plain text?",
        hint: "One door is needed by the whole public as it is. Two lead to things nobody uses any more. One is needed by the owner, but not by the whole internet. One carries guests' pages in plain text.",
        why: "Every open port is attack surface. Keep what the business needs, close what nothing uses, put what one person needs behind the VPN, and swap plain text for the encrypted version.",
        answer: [
          "Port 23: Telnet. Close it",
          "Port 25: SMTP. Close it",
          "Port 80: HTTP. Swap for the encrypted version",
          "Port 443: HTTPS. Keep it open",
          "Port 3389: Remote Desktop. Only through the VPN, or close it",
        ],
      },
    },
    {
      id: "odd",
      kind: "classify",
      title: "Place the three odd things",
      minutes: 9,
      summary: "The office team wrote down three odd things from last month. Place each on the map (the lookup, the journey or the destination), then choose the next step that deals with it.",
      label: "Last month \u00b7 three odd things",
      itemHead: "What happened",
      fields: [
        {
          id: "stage",
          label: "Stage it hit",
          name: "the stage",
          miss: "Not that stage. Ask what went wrong: turning the name into an address, the trip there, or the server itself.",
          options: [
            { id: "lookup", label: "The lookup (DNS)", short: "The lookup" },
            { id: "journey", label: "The journey (the route there)", short: "The journey" },
            { id: "destination", label: "The destination (the server and its ports)", short: "The destination" },
          ],
        },
        {
          id: "next",
          label: "Next step",
          name: "the next step",
          miss: "That step would not deal with this one. Look at what the evidence says failed.",
          options: [
            { id: "restart", label: "Restart the server every night", short: "Restart the server nightly" },
            { id: "dns2", label: "Add a second provider to answer lookups for the web address", short: "A second provider for lookups" },
            { id: "broadband", label: "Buy faster broadband for the office", short: "Faster office broadband" },
            { id: "rdp", label: "Take Remote Desktop off the open internet", short: "Remote Desktop off the open internet" },
            { id: "warn", label: "Reset the stolen login, put the booking right, warn guests", short: "Reset her password, put her booking right, and warn guests about certificate warnings" },
          ],
        },
      ],
      items: [
        {
          id: "sat",
          label: "Saturday morning: the site vanished",
          short: "Saturday morning",
          sheet: "Saturday morning: almost nobody could reach the site",
          detail: "From 8am to noon guests everywhere rang to say they could not open the booking site; only one regular guest booked as normal. In the back office the server was running, and the site opened on the server itself. That morning the domain company emailed its customers about a fault on its name servers.",
          accept: { stage: ["lookup"], next: ["dns2"] },
          why: "The server was healthy; the name simply stopped turning into an address, as at Dyn in 2016. With only the domain company answering lookups, its fault took the booking site down too. A second provider keeps the name working when one fails.",
          notes: {
            stage: {
              journey: "Nothing points to the route: the evidence points to the name servers, which turn the name into an address.",
              destination: "The server was running and the site opened on it, so the destination was fine. Almost no guest could find it.",
            },
            next: {
              restart: "The server was never the problem: it was running all morning.",
              broadband: "The office line was fine: the site opened in the office, and guests never got as far as the line.",
              rdp: "Remote Desktop played no part: guests could not even look the site up.",
              warn: "Nobody's account was touched and no warning appeared: guests could not reach the site at all.",
            },
          },
        },
        {
          id: "camp",
          label: "A guest on campsite Wi-Fi",
          short: "the campsite guest",
          sheet: "A guest's login taken on campsite Wi-Fi",
          detail: "A guest booking on a campsite's free Wi-Fi saw a certificate warning on the booking page, clicked past it and signed in. The next day someone changed her booking and her email address. Nobody else reported a problem, and the site's certificate is valid.",
          accept: { stage: ["journey"], next: ["warn"] },
          why: "The site and its name were fine for everyone else, so the stranger sat on her path: a fake hotspot between her and the site. The certificate warning was HTTPS doing its job; clicking past it handed over her login. So reset her password, put her booking and email address back, and tell every guest never to click past a warning.",
          notes: {
            stage: {
              lookup: "Everyone else reached the real site by name. The warning says something on her path was pretending to be the site: an evil-twin hotspot sits on the journey.",
              destination: "The server was not touched: her login was taken on the way, after she clicked past the warning.",
            },
            next: {
              restart: "Nothing went wrong on the server.",
              dns2: "Lookups worked for everyone. A second provider would not change what happened on her Wi-Fi.",
              broadband: "Her problem was the campsite Wi-Fi, not the office line.",
              rdp: "Remote Desktop has nothing to do with a guest's sign-in.",
            },
          },
        },
        {
          id: "eve",
          label: "Slow every evening",
          short: "the evening slowdowns",
          sheet: "The booking site, slow every evening",
          detail: "Every evening the booking site slows to a crawl for about an hour. The server's log for those hours shows thousands of failed Remote Desktop sign-ins, from addresses all over the world.",
          accept: { stage: ["destination"], next: ["rdp"] },
          why: "Someone is guessing passwords on the server's Remote Desktop, from all over the world: a destination attack, and how many ransomware stories begin. Take it off the open internet and the guessing has nothing to reach.",
          notes: {
            stage: {
              lookup: "Guests can find the site; it is the server itself that slows, under a flood of sign-in attempts.",
              journey: "The traffic arrives fine. It is the server, behind its open door, that is being hit.",
            },
            next: {
              restart: "A restart clears nothing: the guessing starts again the next evening.",
              dns2: "Lookups are fine; the server is being hit directly.",
              broadband: "More bandwidth just lets the guessing go faster. Remove the door being guessed at.",
              warn: "No guest's account was touched here: someone is guessing at the server's Remote Desktop.",
            },
          },
        },
      ],
      stuck: {
        nudge: "For each one ask: was the server itself working? Could people find it by name? Did the problem follow one person's connection?",
        hint: "On Saturday the server ran and the site opened in the office: the name stopped working. Only the campsite guest saw a warning: something sat on her path. In the evenings the server's own log is full of sign-in attempts.",
        why: "Naming the stage tells you what kind of problem it is and where to look next: the name for the lookup, the path for the journey, the server and its open doors for the destination.",
        answer: [
          "Saturday morning: the lookup. A second provider for lookups",
          "The campsite guest: the journey. Reset her password, put her booking right, and warn guests about certificate warnings",
          "Slow every evening: the destination. Remote Desktop off the open internet",
        ],
      },
    },
    {
      id: "journey",
      kind: "chain",
      title: "Follow one booking",
      minutes: 8,
      summary: "Put a guest's first visit in order, from typing the web address to signing in. Then use the order to explain one guest's Saturday morning.",
      orderLabel: "A guest's first visit \u00b7 first step at the top",
      steps: [
        { id: "cache", label: "Her device checks its own cache, and does not have the site's address yet" },
        { id: "resolver", label: "Her resolver asks the root, then the registry for the address's ending, then the site's own name servers, and gets back 203.0.113.24" },
        { id: "hops", label: "Her packets cross the internet, router by router" },
        { id: "door", label: "They reach port 443, and the server proves who it is with its certificate" },
        { id: "cookie", label: "She signs in, and the site sets a session cookie that goes back with every later page" },
      ],
      start: ["hops", "cookie", "cache", "door", "resolver"],
      pick: {
        question: "On the Saturday, one regular guest booked as normal while nobody else could reach the site. She had looked at the site at 7.45 that morning, just before the fault began. Using the order above, what is the most likely reason?",
        noun: "answer",
        cue: "pick the most likely reason",
        wrongLine: "is not the most likely reason",
        answer: "cache",
        options: [
          { id: "route", label: "Her packets took a different route across the internet from everyone else's", reason: "Routes were never the problem. Without an address nobody gets as far as a route, so a different route would not help." },
          { id: "server", label: "The server let returning guests in first while it was busy that morning", reason: "The server treats every visitor the same, and it never heard from the others: they could not find it." },
          { id: "cache", label: "Her device still had the site's address cached from her visit at 7.45", reason: "Right. Answers are kept for a while, with an expiry time, so her device skipped the name servers that had failed and went straight to the address." },
          { id: "padlock", label: "Her browser had kept the padlock from last time, so it skipped the checks", reason: "The certificate is checked afresh on every visit. It was finding the address that failed for everyone else." },
        ],
      },
      stuck: {
        nudge: "Start with her typing the address. Before anything can travel, the name has to become a number.",
        hint: "The name becomes an address first (her own cache, then her resolver), then the packets travel router by router, then they reach the server's door, and only then does she sign in. For the Saturday guest, ask which step she could skip.",
        why: "Every visit is the lookup, the journey and the destination, in that order. A cached answer lets a device skip the lookup, which is why one guest could still reach the site when the name servers failed.",
        answer: [
          "Her device checks its own cache, and does not have the address yet",
          "Her resolver asks the root, the registry for the ending, then the site's own name servers",
          "Her packets cross the internet, router by router",
          "They reach port 443, and the server proves who it is with its certificate",
          "She signs in, and the site sets a session cookie",
          "The reason: her device still had the address cached from 7.45",
        ],
      },
    },
    {
      id: "write",
      kind: "write",
      title: "Write it for the manager",
      minutes: 8,
      summary: "Your answers become a one-page review. You write the two-sentence opening in plain English, then compare it with a model answer.",
      prompt: "Write the two-sentence opening of your review for the operations manager: the most dangerous open door in plain English, and what to do first.",
      placeholder: "The most dangerous door is...",
      minWords: 20,
      mention: {
        anyOf: ["remote desktop", "rdp", "3389", "port", "door", "vpn", "telnet", "cctv", "recorder", "mail", "smtp", "booking", "server", "router", "wi-fi", "wifi", "campsite", "certificate", "name server", "dns", "lookup", "saturday", "password", "http", "https"],
        hint: "name the door or problem you mean, in the company's own terms: such as Remote Desktop, the CCTV recorder or the booking site",
      },
      model: "The most dangerous door is Remote Desktop on the office server, open to the whole internet: someone is already guessing its password every evening. Switch on the router's VPN this week and reach the server only through it, then close the CCTV and old mail doors that nothing uses.",
      checks: [
        { id: "top", label: "Names Remote Desktop as the most dangerous door", match: [/remote desktop|\brdp\b|\b3389\b|remote (access|control|log ?in|working)|\bserver\b[^.]{0,60}(from home|anyone|whole (internet|world)|guess)|guess\w*[^.]{0,60}(password|server)/] },
        { id: "first", label: "Says what to do first", match: [/\b(vpn|clos(e|es|ed|ing)|shut(ting)?|switch(ed|ing)? off|turn(ed|ing)? off|block(ing)?|off the (open )?internet|private (connection|link|tunnel))\b|\bstop (anyone|strangers|people|the (public|world))/] },
        { id: "next", label: "Mentions the doors nothing uses, or the second provider for lookups", match: [/\bcctv\b|cameras?|recorder|telnet|smtp|\b(old|e) ?mail\b|old e ?mail|mail (program|door|server)|second (provider|company)|name servers?|look ?ups?|(nothing|nobody|no one) (uses|needs)|no longer (use|need)/] },
      ],
      stuck: {
        nudge: "Write it for someone who has never heard the word port. What would worry them, and what would they do this week?",
        hint: "Lead with the door someone is already trying every evening, and why that is dangerous. Then say what to switch on, and what to close.",
        why: "A manager reads the first two sentences and decides. The worst door and the first action must be in them, in plain words.",
        answer: [
          "The most dangerous door is Remote Desktop on the office server, open to the whole internet: someone is already guessing its password every evening.",
          "Switch on the router's VPN this week and reach the server only through it, then close the CCTV and old mail doors that nothing uses.",
        ],
      },
    },
  ],
  reflectionMinutes: 5,
  reflection: [
    {
      id: "q1",
      topic: { id: "m2t1", title: "The journey of a message" },
      question: "Only the campsite guest lost her login; the server, its name and every other booking were fine. Why does that point to the journey?",
      options: [
        { id: "a", label: "Her packets went through a hotspot a stranger could run before they reached the site", reason: "Right. A message is handed on hop by hop, and her first hop was a network nobody checks. A problem that follows one connection lives on the journey." },
        { id: "b", label: "The server picked out her account at random and let someone else sign in to it", reason: "The server was not touched, and it treats every account the same. Her login was taken on the way, after she clicked past the warning." },
        { id: "c", label: "Her device looked up the wrong name, so it sent her somewhere else by mistake", reason: "Everyone else found the real site by name. What was different about her was the network she was on, and the warning that came with it." },
        { id: "d", label: "The booking site's certificate had run out on the morning that she tried to book", reason: "The certificate is valid, and nobody else saw a warning. The warning appeared because something on her path was not the real site." },
      ],
      answer: "a",
    },
    {
      id: "q2",
      topic: { id: "m2t2", title: "IP and DNS: how you reach a website" },
      question: "Why did a second provider for lookups fit the Saturday morning better than anything done to the server?",
      options: [
        { id: "a", label: "Name servers answer faster than web servers, so a second one makes every page load quicker", reason: "Speed was not the problem. The name servers stopped answering altogether, and there was no other one to ask." },
        { id: "b", label: "A second provider stops strangers on public Wi-Fi from reading the guests' bookings", reason: "A second provider does nothing for privacy. It keeps the name turning into an address when one provider fails." },
        { id: "c", label: "The server was fine: the name stopped turning into an address, and only one provider answered", reason: "Right. DNS concentrates trust in a few places, as Dyn's customers learnt in 2016. With a second provider, one bad morning does not take the site offline." },
        { id: "d", label: "A second provider moves the booking site on to a bigger server for the busy weekends", reason: "Nothing moves: the site stays on its server. The change is who answers when a guest's device asks for its address." },
      ],
      answer: "c",
    },
    {
      id: "q3",
      topic: { id: "m2t3", title: "HTTP, HTTPS and the padlock" },
      question: "The booking site has a valid certificate and a padlock. How could the campsite guest still lose her account?",
      options: [
        { id: "a", label: "HTTPS only covers the home page, so the sign-in page was sent in plain text", reason: "The whole site is on HTTPS. The sign-in page was protected, as long as she was talking to the real site." },
        { id: "b", label: "She clicked past the warning that she was not on the genuine site, then signed in", reason: "Right. The certificate check worked and warned her. HTTPS protects a connection with the genuine site; clicking past the warning gave that up, as in the 2018 crypto theft." },
        { id: "c", label: "Anyone on public Wi-Fi can read HTTPS traffic if they have the right free tools", reason: "On a genuine HTTPS connection a snooper sees which site she is talking to, but not what she types." },
        { id: "d", label: "The padlock vouches that the company behind the site is honest, not that the connection is private", reason: "The padlock never vouches for honesty. It means a private connection with the genuine site, and here the site was not genuine." },
      ],
      answer: "b",
    },
    {
      id: "q4",
      topic: { id: "m2t4", title: "Ports and protocols in plain English" },
      question: "Why was swapping for the encrypted version right for port 80, but not the fix for Remote Desktop on 3389?",
      options: [
        { id: "a", label: "Plain web pages matter less than Remote Desktop, so port 80 only needed a small fix", reason: "Both matter: guests sign in on those pages. The fix follows the flaw, and plain text needs encryption." },
        { id: "b", label: "Port numbers above 1000 cannot be encrypted, so 3389 had to be handled another way", reason: "Port numbers do not decide encryption: the protocol behind the door does." },
        { id: "c", label: "Remote Desktop cannot be used through a VPN, so the owner has to keep it open to the internet", reason: "It can, and that is the fix: the owner connects to the VPN first, then to the server." },
        { id: "d", label: "Port 80's flaw is plain text; Remote Desktop's is that the whole internet can reach its login", reason: "Right. Match the fix to the flaw: plain text needs the encrypted door, and a powerful door open to everyone needs taking off the open internet." },
      ],
      answer: "d",
    },
    {
      id: "q5",
      topic: { id: "m2t5", title: "Where each attack fits into the flow" },
      question: "Why did naming the stage of each odd thing help you choose its next step?",
      options: [
        { id: "a", label: "Every stage has the same fix, so naming the stage first just saves time on the others", reason: "The opposite: each stage had its own next step, a second provider, an account put right, a door taken off the internet." },
        { id: "b", label: "The stage says what failed, the name, the path or the server, so you know where to look", reason: "Right. It is the analyst's first question of any network alert, and here it pointed each odd thing at a different fix." },
        { id: "c", label: "The stage comes from the time of day each problem happened, and that points to the cause", reason: "Timing is evidence, but the stage comes from what failed: the name, the path, or the server." },
        { id: "d", label: "Naming the stage decides which company has to pay for putting each problem right", reason: "Who pays was never the question. The stage tells you where to look and what kind of fix fits." },
      ],
      answer: "b",
    },
  ],
  deliverable: {
    title: "Hollins Bay Cottages: what the internet can see",
    subtitle: "For the operations manager \u00b7 practice exercise \u00b7 Cyber Pro Module 2 Extension",
    fileName: "hollins-bay-exposure-review",
    heading: "A one-page exposure review, written by you",
    tables: [
      { from: "scan", heading: "Open ports on the office connection" },
      { from: "odd", heading: "Last month's three odd things" },
    ],
    opening: "write",
    topCheck: "top",
    topNote: {
      met: "Your opening names the same top risk as the model answer: Remote Desktop.",
      missed: "The model answer leads with Remote Desktop, which someone is already guessing at every evening: compare your opening with it.",
    },
    notes: [
      "Every open port is a door anyone on the internet can try. Keep only the ones the company needs, and keep those up to date.",
      "The padlock means a private connection with the genuine site. A certificate warning means stop.",
      "A healthy server can still be unreachable: its name has to work, and so does the way there.",
    ],
  },
  doneLine: "It is another piece of evidence for the portfolio you assemble in Module 21.",
};

export default module02Extension;
