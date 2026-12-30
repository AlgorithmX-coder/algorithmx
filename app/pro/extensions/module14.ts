import type { ExtensionManifest } from "./types";

/* Module 14 Extension: "What the logs say". Nothing new is taught: all five
 * Module 14 topics (logs as evidence and which log answers which question;
 * triaging a real capture; searching at scale; correlating entries into a
 * story; writing up a finding) are used at once on one overnight break-in
 * at a small joinery company. Thornacre Joinery is made up, and so are its
 * addresses (all from the ranges kept for examples) and the domain name.
 * The learner reads logs and writes the finding; nothing is tested or
 * attacked.
 *
 * Fact table (every task, hint, reflection reason and the debrief draws only
 * on these, all of which are on screen):
 * - Thornacre Joinery: makes timber windows, doors and staircases; a
 *   workshop and an office, 22 people. Sam is the owner.
 * - The file server, in the office, is open to the internet so architects
 *   and builders can upload drawings. It holds the drawings for every job.
 *   An outside IT company set it up three years ago and runs a SIEM for
 *   Thornacre.
 * - The SIEM gathers five logs: the sign-in log (file server and email
 *   sign-ins), the web server log (the website and its quote form), the
 *   firewall log, the DNS log, and the file server's system log.
 * - Sam often answers email late at night from home; his home connection
 *   is 192.0.2.77. Customers send quote requests through the website at
 *   any hour.
 * - Friday 07:40: the SIEM raised an alert: overnight, the file server sent
 *   2.1 GB to 198.51.100.23.
 * - Friday 09:00: the IT company confirmed the file server's admin account
 *   still had the password the server came with.
 * - The evidence (task 3), Thursday night into Friday: 23:14 firewall,
 *   203.0.113.45 tried 41 ports on the file server in 9 seconds, 40 blocked,
 *   port 22 allowed; 23:20 to 23:51 sign-in log, 212 failed passwords for
 *   admin, root and user from 203.0.113.45; 23:30 web server log, 192.0.2.10
 *   sent the quote form, answered 200; 23:52 sign-in log, accepted password
 *   for admin from 203.0.113.45; 23:55 system log, admin created a new
 *   account, backup2; 00:05 sign-in log, Sam signed in to email from
 *   192.0.2.77; 00:30 DNS log, the file server looked up cdn-sync.example,
 *   answer 198.51.100.23; 00:31 firewall, the file server connected out to
 *   198.51.100.23 on port 443, allowed, 2.1 GB sent.
 * - Nobody yet knows which drawings were in the 2.1 GB. */

const module14Extension: ExtensionManifest = {
  module: 14,
  unit: "module-14-ext",
  title: "What the logs say",
  rowTitle: "Extension: what the logs say",
  rowSummary: "Investigate an overnight break-in at a small joinery company: say which log answers each question, judge five proposed searches, read the evidence line by line, put the attack in order, and write a one-page finding. Harder than the labs, and yours to keep.",
  minutes: 40,
  intro: "Module 14 made reading logs your hands-on skill: logs as evidence, triaging a real capture, searching at scale, correlating entries into a story, and writing up a finding. Here you use all of it on one night at a small joinery company, the morning after its file server sent a lot of data somewhere it should not.",
  brief: {
    from: "From the owner",
    initials: "SA",
    quote: "\"The IT company says our file server sent a lot of data out overnight, and they have sent me their log export. I cannot read it. Can you give me one page: what happened, how sure we are, and what we do now?\"",
    note: "Thornacre Joinery is a made-up joinery company of 22 people, built for this exercise, and so are its logs, its addresses and the domain name in them. Everything happens on paper and in your browser: you read the logs, you do not test or attack anything.",
  },
  notes: {
    file: "thornacre-siem.txt \u00b7 the IT company's export",
    place: "Thornacre Joinery",
    items: [
      { lead: "The company", text: "makes timber windows, doors and staircases: a workshop and an office, 22 people. Sam is the owner." },
      { lead: "The file server", text: ": in the office, open to the internet so architects and builders can upload drawings. It holds the drawings for every job. An outside IT company set it up three years ago, and runs a SIEM for Thornacre." },
      { lead: "The SIEM", text: "gathers five logs: the sign-in log (file server and email sign-ins), the web server log (the website and its quote form), the firewall log, the DNS log, and the file server's system log." },
      { lead: "Normal at night", text: ": Sam often answers email late from home, on his home connection, 192.0.2.77. Customers send quote requests through the website at any hour." },
      { lead: "Friday 07:40", text: ": the SIEM raised an alert. Overnight, the file server sent 2.1 GB to 198.51.100.23." },
      { lead: "Friday 09:00", text: ": the IT company confirmed the file server's admin account still had the password the server came with." },
    ],
  },
  tasks: [
    {
      id: "logs",
      kind: "rate",
      title: "Which log answers it?",
      minutes: 7,
      summary: "Four questions the investigation must answer. For each, rate how much each of four logs helps: low, medium or high.",
      words: {
        label: "How much each log helps answer it \u00b7 low, medium or high",
        rowHead: "Question",
        dominant: "The log that records this directly should be High.",
        flat: "If every log is High, nothing stands out. Which log records this directly?",
        far: "Ask what that log actually records.",
        note: "L = low, M = medium, H = high. One step either way counts as close enough, except for the log that records each question's answer directly: that one must be High.",
      },
      rows: [
        { id: "who", label: "Who signed in to the file server on Thursday night, and from where?", short: "the sign-in question", why: "Sign-ins are exactly what the sign-in log records. The firewall shows a connection arriving, but not who signed in." },
        { id: "pages", label: "Which website pages did an address ask for, and what came back?", short: "the website question", why: "Requests and their results are what the web server log records. The firewall sees the connection, not the pages." },
        { id: "names", label: "Which domain names did the file server look up overnight?", short: "the domain name question", why: "Lookups are what the DNS log records. The firewall shows addresses connected to, not the names behind them." },
        { id: "out", label: "Which connections did the file server make out, and were they allowed?", short: "the connections question", why: "Connections, allowed or blocked, are what the firewall log records. A DNS lookup hints at a connection but does not show it." },
      ],
      cols: [
        { id: "auth", label: "Sign-in log", short: "Sign-in" },
        { id: "web", label: "Web server log", short: "Web" },
        { id: "fw", label: "Firewall log", short: "Firewall" },
        { id: "dns", label: "DNS log", short: "DNS" },
      ],
      scale: ["Low", "Medium", "High"],
      answer: {
        who: { auth: 2, web: 0, fw: 1, dns: 0 },
        pages: { auth: 0, web: 2, fw: 1, dns: 0 },
        names: { auth: 0, web: 0, fw: 1, dns: 2 },
        out: { auth: 0, web: 0, fw: 2, dns: 1 },
      },
      dominant: { who: ["auth"], pages: ["web"], names: ["dns"], out: ["fw"] },
      stuck: {
        nudge: "For each question, ask what kind of footprint it is about: a sign-in, a page request, a name looked up, or a connection. Then find the log that records that footprint.",
        hint: "Sign-ins are in the sign-in log, page requests in the web server log, lookups in the DNS log, connections in the firewall log. The firewall sees a little of most things, so it is rarely Low.",
        why: "Different logs record different things. Reaching for the right log turns \"check the logs\" into a targeted investigation.",
        answer: [
          "Who signed in: sign-in log High, web Low, firewall Medium, DNS Low",
          "Which pages: web server log High, sign-in Low, firewall Medium, DNS Low",
          "Which names: DNS log High, sign-in Low, web Low, firewall Medium",
          "Which connections: firewall log High, sign-in Low, web Low, DNS Medium",
        ],
      },
    },
    {
      id: "search",
      kind: "classify",
      title: "Search, do not scroll",
      minutes: 7,
      summary: "Five searches are suggested for finding out what happened overnight. For each, say whether it is a good search and, if not, why not.",
      label: "Suggested searches \u00b7 five",
      itemHead: "Search",
      fields: [
        {
          id: "verdict",
          label: "Is it a good search?",
          name: "whether it is a good search",
          miss: "Not quite. Ask: does it start from a sharp question, and does its time window hold Thursday night?",
          options: [
            { id: "good", label: "Good: a sharp question, with tight filters", short: "Good search" },
            { id: "scroll", label: "Poor: it reads everything instead of searching", short: "Poor: reads everything" },
            { id: "window", label: "Poor: its time window misses the night", short: "Poor: wrong time window" },
            { id: "vague", label: "Poor: too vague to filter on", short: "Poor: too vague" },
          ],
        },
      ],
      items: [
        {
          id: "monday",
          label: "Read every file-server log line from Monday morning, in order",
          short: "reading from Monday",
          sheet: "Every line since Monday",
          accept: { verdict: ["scroll"] },
          why: "Days of lines, read one by one, would take longer than the investigation has. Logs are for querying, not reading like a book.",
          notes: {
            verdict: {
              good: "It holds Thursday night, but it reads days of lines in order. That is scrolling, not searching.",
              window: "Its window does include Thursday night. The trouble is that it reads every line instead of filtering.",
              vague: "It is clear what it wants. The trouble is that it reads everything instead of filtering.",
            },
          },
        },
        {
          id: "admin",
          label: "Sign-ins to the file server's admin account, Thursday 22:00 to Friday 02:00",
          short: "the admin sign-in search",
          sheet: "Admin sign-ins, Thu 22:00 to Fri 02:00",
          accept: { verdict: ["good"] },
          why: "One account, one event type, one tight window around the night: three filters combined cut the logs to a handful.",
          notes: {
            verdict: {
              scroll: "It does not read everything: it filters by account, by event type and by time.",
              window: "Thursday 22:00 to Friday 02:00 holds the night, which is when the alert says the data left.",
              vague: "It names an account, an event type and a window. That is as sharp as a search gets.",
            },
          },
        },
        {
          id: "friday",
          label: "Every file-server sign-in on Friday afternoon",
          short: "the Friday afternoon search",
          sheet: "Sign-ins, Friday afternoon",
          accept: { verdict: ["window"] },
          why: "The alert says the data left overnight. Friday afternoon is hours after it, so the right filters in the wrong window find nothing.",
          notes: {
            verdict: {
              good: "It filters well, but in the wrong window: the alert says the data left overnight, not on Friday afternoon.",
              scroll: "It does filter. The trouble is when: the alert says the data left overnight.",
              vague: "It is clear what it wants. The trouble is when: Friday afternoon misses the night.",
            },
          },
        },
        {
          id: "unusual",
          label: "Search every log for anything unusual",
          short: "the anything unusual search",
          sheet: "Anything unusual, everywhere",
          accept: { verdict: ["vague"] },
          why: "\"Anything unusual\" gives you nothing to filter on: no account, no address, no window. A sharp question comes first.",
          notes: {
            verdict: {
              good: "It names no account, no address and no window. There is nothing in it to filter on.",
              scroll: "It means to search, not read. But with nothing named, it has nothing to search for.",
              window: "It has no time window at all, which is part of the trouble: it names nothing to filter on.",
            },
          },
        },
        {
          id: "address",
          label: "Everything involving 198.51.100.23, in any log, Thursday 22:00 to Friday 02:00",
          short: "the 198.51.100.23 search",
          sheet: "198.51.100.23, Thu 22:00 to Fri 02:00",
          accept: { verdict: ["good"] },
          why: "The alert names the address the data went to. Pivoting on it, across every log, inside the night's window, is a sharp search.",
          notes: {
            verdict: {
              scroll: "It does not read everything: it pivots on one address, inside one window.",
              window: "Thursday 22:00 to Friday 02:00 holds the night, which is when the alert says the data left.",
              vague: "It names the exact address from the alert, and a window. That is a sharp question.",
            },
          },
        },
      ],
      stuck: {
        nudge: "Before judging a search, write down the question it is trying to answer. Then check its time window against the alert.",
        hint: "Two of the five are good. Of the others, one reads instead of searching, one looks at the wrong time, and one names nothing to look for.",
        why: "You can never read all the logs. Start with a precise question, then turn it into filters: a time window, an entity, an event type.",
        answer: [
          "Every line since Monday: poor, it reads everything",
          "Admin sign-ins, Thursday night: good",
          "Sign-ins on Friday afternoon: poor, wrong time window",
          "Anything unusual: poor, too vague",
          "198.51.100.23, Thursday night: good",
        ],
      },
    },
    {
      id: "evidence",
      kind: "classify",
      title: "Read the evidence",
      minutes: 9,
      summary: "Filtered to Thursday 23:00 to Friday 01:00, the logs give eight entries. For each, say which log it comes from, and whether it belongs to the attack.",
      label: "The night's entries \u00b7 eight",
      itemHead: "Entry",
      fields: [
        {
          id: "log",
          label: "Which log",
          name: "which log it comes from",
          miss: "Not quite. Read what the entry records: a connection, a sign-in, a page request, a name looked up, or something done on the server?",
          options: [
            { id: "auth", label: "Sign-in log", short: "Sign-in log" },
            { id: "web", label: "Web server log", short: "Web server log" },
            { id: "fw", label: "Firewall log", short: "Firewall log" },
            { id: "dns", label: "DNS log", short: "DNS log" },
            { id: "sys", label: "File server's system log", short: "System log" },
          ],
        },
        {
          id: "part",
          label: "Part of the attack?",
          name: "whether it is part of the attack",
          miss: "Not quite. Look for what links it: the attacker's address, the admin account, or the file server soon after the break-in. Then check the site notes for what is normal at night.",
          options: [
            { id: "linked", label: "Yes: it shares the attacker's address or account", short: "Yes: attacker's address or account" },
            { id: "server", label: "Yes: the broken-into server, soon after", short: "Yes: the server, soon after" },
            { id: "routine", label: "No: routine, nothing links it", short: "No: routine" },
          ],
        },
      ],
      items: [
        {
          id: "e1",
          label: "Thu 23:14",
          short: "the 23:14 entry",
          sheet: "Thu 23:14, ports tried",
          detail: "203.0.113.45 to the file server: 41 ports tried in 9 seconds. 40 blocked, port 22 allowed.",
          accept: { log: ["fw"], part: ["linked"] },
          why: "Connections allowed and blocked are firewall entries. 41 ports in 9 seconds is a scan, and it is the attacker's address: the first footprint.",
          notes: {
            log: { auth: "Nothing signed in here: it is connections, allowed and blocked.", sys: "It records connections arriving, before anything happened on the server." },
            part: { server: "It comes from the attacker's own address, 203.0.113.45, before the break-in.", routine: "41 ports in 9 seconds from 203.0.113.45 is a scan, from the address that later breaks in." },
          },
        },
        {
          id: "e2",
          label: "Thu 23:20 to 23:51",
          short: "the 23:20 entries",
          sheet: "Thu 23:20 to 23:51, failed passwords",
          detail: "212 failed passwords for admin, root and user, from 203.0.113.45.",
          accept: { log: ["auth"], part: ["linked"] },
          why: "Failed passwords are sign-in entries, and they come from the attacker's address: common account names, tried in bulk.",
          notes: {
            log: { fw: "The firewall saw the connection, but failed passwords are recorded where sign-ins are.", sys: "These are sign-in attempts, recorded in the sign-in log." },
            part: { server: "These come from the attacker's own address, 203.0.113.45, before the break-in.", routine: "212 failures from one address in half an hour is not routine. It is the attacker's address." },
          },
        },
        {
          id: "e3",
          label: "Thu 23:30",
          short: "the 23:30 entry",
          sheet: "Thu 23:30, quote form",
          detail: "192.0.2.10 sent the quote form. Answered 200 (fine).",
          accept: { log: ["web"], part: ["routine"] },
          why: "A page request and its result are web server entries. A different address, the quote form, at an hour customers use it: nothing links it to the attack.",
          notes: {
            log: { fw: "It records a page and its result, which is what the web server log keeps.", auth: "Nobody signed in: someone sent the quote form." },
            part: { linked: "192.0.2.10 is not the attacker's address, and no account was used. Customers send quote requests at any hour.", server: "It is the website, not the file server, and the site notes say customers send quotes at any hour." },
          },
        },
        {
          id: "e4",
          label: "Thu 23:52",
          short: "the 23:52 entry",
          sheet: "Thu 23:52, admin signed in",
          detail: "Accepted password for admin, from 203.0.113.45.",
          accept: { log: ["auth"], part: ["linked"] },
          why: "A successful sign-in is a sign-in entry. The attacker's address got in as admin: the way in.",
          notes: {
            log: { fw: "The firewall sees connections; accepted passwords are kept in the sign-in log.", sys: "It records a sign-in, which the sign-in log keeps." },
            part: { server: "It is the attacker's own address signing in: the break-in itself, not something after it.", routine: "This is the attacker's address, 203.0.113.45, getting in as admin after 212 failures." },
          },
        },
        {
          id: "e5",
          label: "Thu 23:55",
          short: "the 23:55 entry",
          sheet: "Thu 23:55, account created",
          detail: "admin created a new account: backup2.",
          accept: { log: ["sys"], part: ["linked", "server"] },
          why: "Something done on the server itself is a system log entry. Three minutes after the break-in, by the admin account the attacker is using: they are making themselves a second way back in.",
          notes: {
            log: { auth: "Nobody signed in here: an account was created on the server, which its system log records.", dns: "No name was looked up: something was done on the server." },
            part: { routine: "The admin account was the attacker's three minutes earlier. A new account straight after the break-in is not routine." },
          },
        },
        {
          id: "e6",
          label: "Fri 00:05",
          short: "the 00:05 entry",
          sheet: "Fri 00:05, Sam's email",
          detail: "Accepted sign-in to email for Sam, from 192.0.2.77.",
          accept: { log: ["auth"], part: ["routine"] },
          why: "A sign-in, so the sign-in log. But it is Sam, on his home connection, answering email late as he often does: nothing links it to the attack.",
          notes: {
            log: { fw: "It records who signed in, which is the sign-in log's job.", web: "It is a sign-in to email, not a page on the website." },
            part: { linked: "192.0.2.77 is Sam's home connection, not the attacker's address, and Sam is not the admin account.", server: "It is an email sign-in, not the file server, and the site notes say Sam often works late from home." },
          },
        },
        {
          id: "e7",
          label: "Fri 00:30",
          short: "the 00:30 entry",
          sheet: "Fri 00:30, name looked up",
          detail: "The file server looked up cdn-sync.example. Answer: 198.51.100.23.",
          accept: { log: ["dns"], part: ["server"] },
          why: "A name looked up is a DNS entry. It is the broken-into server, soon after, and the answer is the address the data went to a minute later.",
          notes: {
            log: { fw: "No connection was made yet: a name was looked up, which the DNS log keeps.", web: "Nothing asked the website for a page: the server looked up a name." },
            part: { linked: "It has neither the attacker's address nor the admin account. What links it is the server itself, soon after the break-in.", routine: "The server that was broken into, 38 minutes later, looking up the address the data then went to, is not routine." },
          },
        },
        {
          id: "e8",
          label: "Fri 00:31",
          short: "the 00:31 entry",
          sheet: "Fri 00:31, data out",
          detail: "The file server to 198.51.100.23, port 443: allowed. 2.1 GB sent.",
          accept: { log: ["fw"], part: ["server"] },
          why: "A connection out, allowed, is a firewall entry. It is the broken-into server sending 2.1 GB to the address it had just looked up: the data leaving.",
          notes: {
            log: { dns: "The lookup was a minute earlier. This entry is the connection itself, which the firewall records.", sys: "It records a connection leaving, which the firewall log keeps." },
            part: { linked: "198.51.100.23 is not the attacker's address 203.0.113.45. What links it is the server itself, and the lookup a minute before.", routine: "2.1 GB to an address looked up a minute earlier, from the broken-into server, is the alert itself." },
          },
        },
      ],
      stuck: {
        nudge: "For the log, ask what the entry records. For the attack, look for what it shares with the break-in: an address, an account, or the server soon after.",
        hint: "Two entries are firewall, three are sign-ins, and the web, DNS and system logs have one each. Two entries are routine: check the site notes for what is normal at night.",
        why: "One entry is just a fact. The attack appears when you connect entries by a shared address, account or time, across different logs.",
        answer: [
          "Thu 23:14: firewall log. Yes, the attacker's address",
          "Thu 23:20 to 23:51: sign-in log. Yes, the attacker's address",
          "Thu 23:30: web server log. No, routine",
          "Thu 23:52: sign-in log. Yes, the attacker's address",
          "Thu 23:55: system log. Yes, the admin account (or the server, soon after)",
          "Fri 00:05: sign-in log. No, routine",
          "Fri 00:30: DNS log. Yes, the server, soon after",
          "Fri 00:31: firewall log. Yes, the server, soon after",
        ],
      },
    },
    {
      id: "story",
      kind: "chain",
      title: "Put the attack in order",
      minutes: 7,
      summary: "The six entries that belong to the attack, without their times. Put them in the order the attack happened, then say what change would have stopped it at the way in.",
      orderLabel: "The attack \u00b7 first step at the top",
      steps: [
        { id: "scan", label: "203.0.113.45 tries 41 ports on the file server" },
        { id: "guess", label: "It tries 212 passwords against admin, root and user" },
        { id: "in", label: "It signs in as admin" },
        { id: "account", label: "As admin, it creates a new account, backup2" },
        { id: "lookup", label: "The file server looks up cdn-sync.example" },
        { id: "out", label: "The file server sends 2.1 GB to 198.51.100.23" },
      ],
      start: ["account", "scan", "out", "in", "lookup", "guess"],
      pick: {
        question: "Using the order above: which change, made before Thursday, would have stopped the attack at the way in?",
        noun: "change",
        cue: "pick the change that stops it at the way in",
        wrongLine: "would not have stopped it at the way in",
        answer: "password",
        options: [
          { id: "block", label: "Block 203.0.113.45 at the firewall", reason: "Nobody knew that address before Thursday, and any other address could have tried the same password." },
          { id: "delete", label: "Delete the backup2 account", reason: "backup2 did not exist before Thursday: it was made after the way in, by the attacker." },
          { id: "password", label: "Change the admin password it came with", reason: "Right. The 212 guesses found the password the server came with. Changed, the guessing fails at the way in. Now the server comes off the open internet as well, so nobody outside can keep trying." },
          { id: "fewer", label: "Keep fewer days of logs on the server", reason: "Fewer logs stop nothing, and leave less evidence. You cannot investigate what was never kept." },
        ],
      },
      stuck: {
        nudge: "Think of the life of a break-in: looking around, trying the door, getting in, settling in, then reaching out. Which entry is each?",
        hint: "Scan, guessing, the sign-in, the new account, the lookup, the data leaving. For the question, read the IT company's note at Friday 09:00 in the site notes.",
        why: "Correlated entries form a timeline, and the timeline shows the way in. The evidence names the fix: here, the password the server came with.",
        answer: [
          "203.0.113.45 tries 41 ports on the file server",
          "It tries 212 passwords against admin, root and user",
          "It signs in as admin",
          "As admin, it creates a new account, backup2",
          "The file server looks up cdn-sync.example",
          "The file server sends 2.1 GB to 198.51.100.23",
          "The change: change the admin password the server came with",
        ],
      },
    },
    {
      id: "write",
      kind: "write",
      title: "Write it for Sam",
      minutes: 5,
      summary: "Your answers become a one-page finding. You write the two-sentence opening in plain English, then compare it with a model answer.",
      prompt: "Write the two-sentence opening of your finding for Sam: what happened, in plain English, and what to do now. Say plainly anything that is not yet known.",
      placeholder: "On Thursday night...",
      minWords: 20,
      mention: {
        anyOf: ["file server", "server", "admin", "password", "signed in", "sign-in", "data", "drawing", "backup2", "account", "198.51", "203.0", "attacker", "thornacre", "logs"],
        hint: "name what happened in Thornacre's own terms: such as the file server, the admin password or the data that left",
      },
      model: "On Thursday night an attacker guessed the file server's admin password, which was still the one it came with, signed in, and just after midnight the server sent 2.1 GB to an outside address; we do not yet know which drawings were in it. Today we take the server off the open internet, change that password, remove the backup2 account the attacker made, and find out which drawings were sent.",
      checks: [
        { id: "top", label: "Names the way in: the admin password the server came with", anyOf: ["admin", "password", "came with", "default"] },
        { id: "out", label: "Says data left the server", anyOf: ["2.1", "sent", "data", "drawings", "copied", "left"] },
        { id: "close", label: "Says the file server comes off the open internet", match: [/\b(off|away from|from) the (open |public )?(internet|web)\b|\boffline\b|\b(server|it)\b[^.]{0,25}\b(closed|shut|cut|locked|taken) (off|down)\b|\b(clos(e|es|ing)|shut(ting)?|cut(ting)?|lock(ing)?|tak(e|es|ing)) (off |down )?(the |our |that )?(file )?server\b|\b(only|no longer|cannot|can't|nobody|stop\w*|not)\b[^.]{0,40}\breach(es|ed|ing)?\b[^.]{0,15}\b(it|server)\b/] },
        { id: "now", label: "Says what to do now", anyOf: ["change", "remove", "delete", "today", "reset"] },
      ],
      stuck: {
        nudge: "Write it for someone who was not there and cannot read a log. What happened, how did they get in, and what is still unknown?",
        hint: "Lead with the way in: the admin password the server came with. Then the data leaving, what is not yet known, and what happens today, starting with a server anyone on the internet can still reach.",
        why: "A finding says what happened, grounds it in the evidence, states the impact, and ends with what to do, honest about what is not yet known.",
        answer: [
          "On Thursday night an attacker guessed the file server's admin password, which was still the one it came with, signed in, and just after midnight the server sent 2.1 GB to an outside address; we do not yet know which drawings were in it.",
          "Today we take the server off the open internet, change that password, remove the backup2 account the attacker made, and find out which drawings were sent.",
        ],
      },
    },
  ],
  reflectionMinutes: 5,
  reflection: [
    {
      id: "q1",
      topic: { id: "m14t1", title: "Logs as evidence" },
      question: "You could say exactly when admin signed in, and from where. What made that possible?",
      options: [
        { id: "a", label: "The firewall blocked most of the attacker's scan", reason: "Blocking is the firewall's job, not the reason the sign-in is known. It is known because it was recorded." },
        { id: "b", label: "The sign-ins were logged, and the logs were kept", reason: "Right. Every action leaves a footprint only if it is logged and kept. No record, no evidence." },
        { id: "c", label: "A SIEM rebuilds events that were never logged", reason: "Nothing can rebuild what was never recorded. A SIEM searches the logs it is given." },
        { id: "d", label: "Every system records every sign-in by itself", reason: "Logging is neither automatic nor total. It was there because someone set it up and kept it." },
      ],
      answer: "b",
    },
    {
      id: "q2",
      topic: { id: "m14t2", title: "Triage a real capture" },
      question: "The 212 failures tried admin, root and user. What does that pattern point to?",
      options: [
        { id: "a", label: "A member of staff who forgot their own password", reason: "Staff do not try three account names 212 times from an outside address. It is a list being worked through." },
        { id: "b", label: "Someone who already knew the admin password", reason: "Someone who knew it would not need 212 tries. The guessing is the clue." },
        { id: "c", label: "A fault in the file server's sign-in software", reason: "A fault does not try common account names from one outside address. The pattern is deliberate." },
        { id: "d", label: "Common names and passwords, tried in bulk", reason: "Right. Lists of common and factory-set names and passwords, worked through against an exposed server. Change the defaults and the list fails." },
      ],
      answer: "d",
    },
    {
      id: "q3",
      topic: { id: "m14t3", title: "Searching at scale" },
      question: "\"Every file-server sign-in on Friday afternoon\" used good filters. Why was it still a poor search?",
      options: [
        { id: "a", label: "The break-in was on Thursday night, outside its window", reason: "Right. The right filters in the wrong window find nothing. Match the scope to the question." },
        { id: "b", label: "Friday's logs would already have been deleted by then", reason: "Nothing says the logs were gone. The problem is that the window misses the night." },
        { id: "c", label: "Sign-ins never appear in the results of a SIEM search", reason: "They do: the good admin search found them. The window was the problem." },
        { id: "d", label: "It should have sorted every sign-in by its username first", reason: "Sorting does not narrow anything. The window missed the night, whatever the order." },
      ],
      answer: "a",
    },
    {
      id: "q4",
      topic: { id: "m14t4", title: "Correlating into a story" },
      question: "The 00:30 lookup shows no attacker address and no account. Why does it still belong in the story?",
      options: [
        { id: "a", label: "Every DNS lookup made late at night is an attack", reason: "Servers look up names at night for good reasons. This one is linked by what happened around it." },
        { id: "b", label: "It was recorded in the same log as the sign-ins", reason: "It was in the DNS log, not the sign-in log. What links it is the server and the time." },
        { id: "c", label: "It is that server, soon after, finding the data's address", reason: "Right. Correlation links entries by time and system as well as address: the lookup leads to the data leaving." },
        { id: "d", label: "It happened before the attacker first reached the server", reason: "It came after the break-in, at 00:30. That is part of why it belongs." },
      ],
      answer: "c",
    },
    {
      id: "q5",
      topic: { id: "m14t5", title: "Writing up a finding" },
      question: "The model opening says nobody yet knows which drawings were sent. Why say so?",
      options: [
        { id: "a", label: "It sounds calmer, so Sam does not worry too much", reason: "A finding is not there to soothe. It says what is uncertain because that is the truth." },
        { id: "b", label: "Findings must always open with whatever is not yet known", reason: "No rule says that. It opens with what happened, and says plainly what is not yet known." },
        { id: "c", label: "It keeps the IT company from being blamed for it", reason: "Findings are blameless and factual. Saying what is unknown is about honesty, not blame." },
        { id: "d", label: "Precise on what is known, honest about what is not", reason: "Right. Be precise about what the evidence shows, and honest about what it does not show yet." },
      ],
      answer: "d",
    },
  ],
  deliverable: {
    title: "Thornacre Joinery: what the logs say",
    subtitle: "For Sam, the owner \u00b7 practice exercise \u00b7 Cyber Pro Module 14 Extension",
    fileName: "thornacre-finding",
    heading: "A one-page finding, written by you",
    tables: [{ from: "evidence", heading: "The evidence, read" }],
    sections: [
      {
        heading: "What we do now",
        lines: [
          "Take the file server off the open internet today, and agree another way for architects and builders to send drawings.",
          { from: "story", pick: { password: "Change the admin password the server came with." } },
          "Remove the backup2 account the attacker made, and check the server for anything else they left.",
        ],
      },
    ],
    opening: "write",
    topCheck: "top",
    topNote: {
      met: "Your opening names the same way in as the model answer: the admin password the server came with.",
      missed: "The model answer leads with the way in, the admin password the server came with, which the IT company confirmed on Friday: compare your opening with it.",
    },
    notes: [
      "Six entries across four logs tell one story, linked by the attacker's address, the admin account and the server soon after.",
      "The way in was a password the server came with, on a server anyone on the internet could reach. Both are put right today.",
      "Which drawings left is not yet known. The next step is to find out.",
    ],
  },
  doneLine: "It is another piece of evidence for the portfolio you assemble in Module 21.",
};

export default module14Extension;
