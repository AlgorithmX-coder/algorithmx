import type { ExtensionManifest } from "./types";

/* Module 22 Extension: "What the server says". Module 22 is Linux, the
 * defender's command line. Nothing is typed here: the learner reads one small
 * company's server from printouts, the way an analyst reads output, and makes
 * the calls. All five Module 22 topics are used (the shell and the file tree;
 * users and permissions; the login log; processes and ports; locking the
 * front door). Sollerby Print is made up, and so are its server, accounts and
 * addresses (the addresses are from the ranges kept for examples).
 *
 * Fact table (every task, hint, reflection reason and the debrief draws only
 * on these, all of which are on screen):
 * - Sollerby Print takes print orders through its website: 14 staff, one
 *   shop and studio.
 * - web01 is the one Linux server behind the website. Since last night the
 *   website has been crawling.
 * - Sam, the part-time IT person, manages web01 over SSH with a key, from
 *   198.51.100.20. He printed what web01 says about itself this morning.
 * - The backup account is an old account a backup job once used. It logs in
 *   with a password.
 * - The nightly backup script is run by root at 02:00 every night.
 * - Telnet was switched on years ago for a label printer, since thrown away.
 * - The update list shows openssh-server/noble-security, a security update
 *   for the SSH server, waiting for 20 days.
 * - The six ls -l lines (task 1), the login log reading (task 2), the six
 *   process and port lines (task 3) and the SSH change (task 4) are each
 *   shown in their task. */

const module22Extension: ExtensionManifest = {
  module: 22,
  unit: "module-22-ext",
  title: "What the server says",
  rowTitle: "Extension: what the server says",
  rowSummary: "Read a small company's Linux server on paper: six file permissions, a night of login records, what is running and listening, and the safe way to lock SSH, then write a one-page report on what happened and what is being done. Harder than the labs, and yours to keep.",
  minutes: 40,
  intro: "Module 22 took you into the defender's command line: the shell and the file tree, users and permissions, the login log, processes and ports, and locking the front door. Here you read one small company's server from its printouts, the way an analyst reads output, with nothing typed.",
  brief: {
    from: "From the managing director",
    initials: "MD",
    quote: "\"Our website runs on one Linux server, and since last night it has been crawling. Sam, our IT person, printed out what the server says about itself, but I cannot read a word of it. Could you go through the printouts and give me one page: what has happened, and what we do now?\"",
    note: "Sollerby Print is a made-up company of 14 people, built for this exercise, and so are its server, accounts and addresses. Everything happens on paper and in your browser: you read the printouts and make the calls, and nothing is typed into a terminal.",
  },
  notes: {
    file: "web01-printouts.txt \u00b7 your notes",
    place: "Sollerby Print",
    items: [
      { lead: "Sollerby Print", text: "takes print orders through its website: 14 staff, one shop and studio." },
      { lead: "web01", text: "is the one Linux server behind the website. Since last night the website has been crawling." },
      { lead: "Sam, the part-time IT person,", text: "manages web01 over SSH with a key, from 198.51.100.20. He printed what web01 says about itself this morning." },
      { lead: "The backup account", text: "is an old account a backup job once used. It logs in with a password." },
      { lead: "The nightly backup script", text: "is run by root at 02:00 every night." },
      { lead: "Telnet", text: "was switched on years ago for a label printer that has since been thrown away." },
      { lead: "The update list", text: "shows openssh-server/noble-security, a security update for the SSH server, waiting for 20 days." },
    ],
  },
  tasks: [
    {
      id: "perms",
      kind: "classify",
      title: "Read the permissions",
      minutes: 8,
      summary: "Six lines from the ls -l printout. For each, read what everyone else on web01 can do with it, then say whether that is fine or too open.",
      label: "The permissions printout \u00b7 six lines",
      itemHead: "File",
      fields: [
        {
          id: "others",
          label: "Everyone else can",
          name: "what everyone else can do",
          miss: "Not quite. Read the last three characters: r is read, w is write (change), x is run, and - is not allowed.",
          options: [
            { id: "none", label: "Do nothing with it", short: "Nothing" },
            { id: "read", label: "Read it", short: "Read" },
            { id: "readrun", label: "Read it and run it", short: "Read and run" },
            { id: "readwrite", label: "Read it and change it", short: "Read and change" },
            { id: "all", label: "Read, change and run it", short: "Read, change, run" },
          ],
        },
        {
          id: "verdict",
          label: "Least privilege?",
          name: "whether it is fine or too open",
          miss: "Not quite. Least privilege: each person and program gets only the access its job needs.",
          options: [
            { id: "fine", label: "Fine: only who needs it", short: "Fine" },
            { id: "open", label: "Too open: tighten it", short: "Too open" },
          ],
        },
      ],
      items: [
        {
          id: "authlog",
          label: "-rw-r----- 1 syslog adm 48211 Dec 29 06:25 /var/log/auth.log",
          detail: "The login record. The adm group is Sam's.",
          short: "the login record",
          sheet: "auth.log, the login record",
          accept: { others: ["none"], verdict: ["fine"] },
          why: "rw- for its owner, r-- for the adm group and --- for everyone else: 640. Sam's group can read the login record, and nobody else gets in.",
          miss: { others: "The last three characters are ---: everyone else can do nothing with it." },
          notes: { verdict: { open: "Nobody beyond its owner and the adm group can touch it: that is already least privilege." } },
        },
        {
          id: "label",
          label: "-rwxr-xr-x 1 root root 31200 Oct 14 09:02 /usr/local/bin/label-tool",
          detail: "A program every member of staff runs to print labels.",
          short: "the label program",
          sheet: "label-tool, a program",
          accept: { others: ["readrun"], verdict: ["fine"] },
          why: "755 is normal for a program: everyone can read it and run it, and only root can change it.",
          miss: { others: "The last three characters are r-x: everyone else can read it and run it, but not change it." },
          notes: { verdict: { open: "Staff need to run it to print labels, and only root can change it: fine for a program." } },
        },
        {
          id: "shadow",
          label: "-rw-r--r-- 1 root shadow 1312 Dec 01 10:40 /etc/shadow",
          detail: "Holds every account's scrambled password.",
          short: "the shadow file",
          sheet: "/etc/shadow, the passwords",
          accept: { others: ["read"], verdict: ["open"] },
          why: "Only root should read the scrambled passwords. r-- for everyone else hands every account's scrambled password to anyone on web01.",
          miss: { others: "The last three characters are r--: everyone else can read it." },
          notes: { verdict: { fine: "Everyone else can read the scrambled passwords, and only root should: that is too open." } },
        },
        {
          id: "script",
          label: "-rwxrwxrwx 1 root root 412 Sep 30 16:05 /usr/local/bin/nightly-backup.sh",
          detail: "Root runs it every night at 02:00.",
          short: "the backup script",
          sheet: "nightly-backup.sh, run by root",
          accept: { others: ["all"], verdict: ["open"] },
          why: "777 on a script root runs every night: anyone on web01 can change what root runs. Only root should be able to change it.",
          miss: { others: "The last three characters are rwx: everyone else can read it, change it and run it." },
          notes: { verdict: { fine: "Anyone on web01 can change a script that root runs. That is far too open." } },
        },
        {
          id: "payroll",
          label: "-rw-rw-rw- 1 dana office 88120 Dec 20 11:31 /home/dana/payroll-2026.csv",
          detail: "The office manager's file of staff pay for the year.",
          short: "the payroll file",
          sheet: "payroll-2026.csv, staff pay",
          accept: { others: ["readwrite"], verdict: ["open"] },
          why: "Staff pay that anyone on web01 can read and change. 640 is right for a payroll file: the owner reads and writes, the group reads, nobody else gets in.",
          miss: { others: "The last three characters are rw-: everyone else can read it and change it." },
          notes: { verdict: { fine: "Anyone on web01 can read and change staff pay. That is too open." } },
        },
        {
          id: "ssh",
          label: "drwx------ 2 sam sam 4096 Nov 18 08:47 /home/sam/.ssh",
          detail: "A folder: Sam keeps his SSH keys here.",
          short: "Sam's .ssh folder",
          sheet: "Sam's .ssh folder, his keys",
          accept: { others: ["none"], verdict: ["fine"] },
          why: "The d means a folder. rwx for Sam alone and --- for everyone else: exactly right for SSH keys.",
          miss: { others: "The last three characters are ---: everyone else can do nothing with it, not even go in." },
          notes: { verdict: { open: "Only Sam can get in. It could not be tighter." } },
        },
      ],
      stuck: {
        nudge: "Skip the first character and read the last three: they are everyone else. Then ask who really needs that access.",
        hint: "Three are fine: the login record, the label program and Sam's keys. Three are too open: the passwords, a script root runs, and staff pay.",
        why: "Read permissions as owner, group and everyone else. Least privilege: each person and program gets only the access its job needs, and nothing more.",
        answer: [
          "auth.log: everyone else nothing; fine",
          "label-tool: everyone else read and run; fine",
          "/etc/shadow: everyone else read; too open",
          "nightly-backup.sh: everyone else read, change and run; too open",
          "payroll-2026.csv: everyone else read and change; too open",
          "Sam's .ssh folder: everyone else nothing; fine",
        ],
      },
    },
    {
      id: "log",
      kind: "chain",
      title: "Read the login log",
      minutes: 8,
      summary: "Sam's printout of last night's login log. Put the reading in a sensible order, then pick the printed line that shows a guess worked.",
      orderLabel: "Reading the login log \u00b7 first step at the top",
      steps: [
        { id: "count", label: "Count the failed logins: 214 \"Failed password\" lines overnight" },
        { id: "rank", label: "Rank them by address: 208 came from 203.0.113.45" },
        { id: "gotin", label: "Check whether that address ever got in, and as which account" },
        { id: "next", label: "See what that account did next, straight afterwards" },
        { id: "shut", label: "Shut the door: lock the account, block the address, end password logins" },
      ],
      start: ["next", "count", "shut", "gotin", "rank"],
      pick: {
        question: "Four lines from the printout. Which one shows the moment a guess worked?",
        noun: "line",
        cue: "pick the line",
        wrongLine: "is not the line where a guess worked",
        answer: "accepted",
        options: [
          { id: "failroot", label: "Failed password for root from 203.0.113.45 port 51234 ssh2", reason: "A failure: one of the 208 guesses from that address. It did not get in." },
          { id: "accepted", label: "Accepted password for backup from 203.0.113.45 port 52901 ssh2", reason: "Right. Accepted, from the address that failed 208 times: a guess worked, on the backup account." },
          { id: "sam", label: "Accepted publickey for sam from 198.51.100.20 port 40112 ssh2", reason: "Accepted, but with a key, from Sam's own address: his usual login. Nothing was guessed." },
          { id: "noise", label: "Failed password for invalid user admin from 198.51.100.77 port 33310 ssh2", reason: "A failure from another address, for an account that does not exist: background noise." },
        ],
      },
      stuck: {
        nudge: "Work from the big picture down to the one line that matters: how many, from where, did any get in, and what then?",
        hint: "Count, rank by address, check for an Accepted line from that address, look at what came next, then shut the door. In the pick: Accepted, from the address that kept failing.",
        why: "A brute-force attack shows as many failures from one address. The line that matters is the Accepted one from that same address: the moment a guess worked.",
        answer: [
          "Count the failed logins: 214 overnight",
          "Rank them by address: 208 from 203.0.113.45",
          "Check whether that address got in, and as which account",
          "See what that account did next",
          "Shut the door: lock it, block the address, end password logins",
          "The line: Accepted password for backup from 203.0.113.45",
        ],
      },
    },
    {
      id: "procs",
      kind: "classify",
      title: "Read what is running",
      minutes: 8,
      summary: "Six lines from the process list and the listening ports. For each, say whether it is normal here, a door web01 does not need, or odd.",
      label: "The process and port printouts \u00b7 six lines",
      itemHead: "Line",
      fields: [
        {
          id: "verdict",
          label: "What to do",
          name: "what to do",
          miss: "Not quite. Ask what normal looks like on web01: which account runs it, from where, how busy, and does anyone need this door?",
          options: [
            { id: "normal", label: "Normal here: leave it running", short: "Normal: leave it" },
            { id: "close", label: "Not needed: stop it and disable it", short: "Stop and disable" },
            { id: "odd", label: "Odd: write it down, then investigate", short: "Odd: note, investigate" },
          ],
        },
      ],
      items: [
        {
          id: "nginx",
          label: "www-data  613  0.1  0.4  Dec28  nginx: worker process",
          detail: "The web server, serving the website.",
          short: "the nginx line",
          sheet: "nginx, the web server",
          accept: { verdict: ["normal"] },
          why: "The web server, running as its own limited account and using little: just what web01 is for.",
          notes: {
            verdict: {
              close: "The website needs it: stopping it takes Sollerby's orders offline.",
              odd: "Its own limited account, low use, nothing hidden: this is what normal looks like.",
            },
          },
        },
        {
          id: "p22",
          label: "tcp  LISTEN  0.0.0.0:22  users:((\"sshd\",pid=600))",
          detail: "SSH: how Sam manages web01.",
          short: "port 22",
          sheet: "Port 22, SSH",
          accept: { verdict: ["normal"] },
          why: "Port 22 with sshd behind it is normal on a server managed over the network. What needs fixing is how it lets people in, in task 4, not the door itself.",
          notes: {
            verdict: {
              close: "Sam manages web01 over SSH: closing it locks him out. Lock it properly instead.",
              odd: "sshd on port 22 is exactly what a managed server shows.",
            },
          },
        },
        {
          id: "p23",
          label: "tcp  LISTEN  0.0.0.0:23  users:((\"telnetd\",pid=588))",
          detail: "Telnet, for the label printer that has since been thrown away.",
          short: "port 23",
          sheet: "Port 23, Telnet",
          accept: { verdict: ["close"] },
          why: "Telnet sends passwords as plain text, and nothing uses it now. Stop it today and disable it, so it stays closed after a reboot.",
          notes: {
            verdict: {
              normal: "Nothing uses it any more, and Telnet sends passwords as plain text.",
              odd: "Everyone knows what it is and why it is there: not a mystery, just a door nobody needs.",
            },
          },
        },
        {
          id: "miner",
          label: "backup  4242  97.3  2.1  01:58  /tmp/.cache/kworkerds",
          detail: "Running since 01:58, while the website crawls.",
          short: "the kworkerds process",
          sheet: "kworkerds, from /tmp",
          accept: { verdict: ["odd"] },
          why: "A hidden folder inside /tmp, a name dressed up as a kernel thread, 97% CPU for hours, and the backup account: every tell at once.",
          notes: {
            verdict: {
              normal: "Real software is never run from a hidden folder in /tmp, and 97% CPU on a small website's server is not normal.",
              close: "It is not a service anyone set up. Write down what you see first, then stop it, so the evidence is kept.",
            },
          },
        },
        {
          id: "p3000",
          label: "tcp  LISTEN  127.0.0.1:3000  users:((\"node\",pid=702))",
          detail: "The order app: the website hands it each order.",
          short: "port 3000",
          sheet: "Port 3000, the order app",
          accept: { verdict: ["normal"] },
          why: "127.0.0.1 means it only accepts connections from web01 itself: the website talks to it, and the internet cannot.",
          notes: {
            verdict: {
              close: "The website needs it for orders, and it only listens to web01 itself.",
              odd: "It is explained: the order app, listening only on 127.0.0.1.",
            },
          },
        },
        {
          id: "p4444",
          label: "tcp  LISTEN  0.0.0.0:4444  users:((\"kworkerds\",pid=4242))",
          detail: "Nobody at Sollerby can explain it.",
          short: "port 4444",
          sheet: "Port 4444, kworkerds",
          accept: { verdict: ["odd"] },
          why: "A listening port nobody can explain, opened by the program in /tmp: write down the port, PID and owner, then investigate.",
          notes: {
            verdict: {
              normal: "Nobody can explain it, and it belongs to the program in /tmp.",
              close: "Stopping it straight away loses the evidence. Write down the port, PID and owner first, then investigate.",
            },
          },
        },
      ],
      stuck: {
        nudge: "Know what normal looks like first: the web server, SSH for Sam, and the order app. Then look at what nobody can explain.",
        hint: "Three are normal. One is a door nothing uses any more. Two belong to the same program, running from a hidden folder in /tmp.",
        why: "Spotting the odd one out comes from knowing normal: a program in /tmp or a hidden folder, a borrowed name, high CPU for no reason, and a port nobody can explain.",
        answer: [
          "nginx, the web server: normal, leave it",
          "Port 22, SSH: normal, leave it",
          "Port 23, Telnet: not needed, stop and disable it",
          "kworkerds, from /tmp: odd, write it down, then investigate",
          "Port 3000, the order app: normal, leave it",
          "Port 4444, kworkerds: odd, write it down, then investigate",
        ],
      },
    },
    {
      id: "door",
      kind: "chain",
      title: "Lock the front door",
      minutes: 7,
      summary: "Sam is about to stop SSH taking passwords. Put his change in a safe order, then pick what the waiting update on the list means.",
      orderLabel: "Locking SSH \u00b7 first step at the top",
      steps: [
        { id: "where", label: "Check the machine first: hostname should print web01" },
        { id: "edit", label: "In /etc/ssh/sshd_config, set PasswordAuthentication no and PermitRootLogin no" },
        { id: "restart", label: "Restart the SSH service, so the new settings take effect" },
        { id: "test", label: "With this session still open, test a key login in a second window" },
      ],
      start: ["restart", "test", "where", "edit"],
      pick: {
        question: "The update list shows openssh-server/noble-security, waiting for 20 days. What does it mean?",
        noun: "answer",
        cue: "pick what it means",
        wrongLine: "is not what the update means",
        answer: "now",
        options: [
          { id: "later", label: "An optional extra: leave it for the yearly review", reason: "It comes from the -security source: a fix for a known flaw. Those cannot wait for a yearly review." },
          { id: "now", label: "A security fix for SSH: install it now, then restart SSH", reason: "Right. Cyber Essentials asks for high-risk and critical security updates within 14 days; this one has waited 20." },
          { id: "wait", label: "Nothing yet: update only once SSH shows a fault", reason: "Most attacks use flaws that are already fixed. Waiting for a fault leaves the known hole open." },
          { id: "remove", label: "Remove SSH, since an update means it is broken", reason: "Sam needs SSH to manage web01. The update is the fix, not a reason to remove it." },
        ],
      },
      stuck: {
        nudge: "Before changing anything, be sure where you are. And never cut off the way you came in until the new way works.",
        hint: "Check the machine, change the two settings, restart SSH, then test a key login with the first session still open. The update comes from the -security source.",
        why: "Keys only and no root login shut out guessing. Checking where you are, and testing with a session still open, keep a typo from locking you out. Security updates cannot wait.",
        answer: [
          "Check the machine: hostname prints web01",
          "Set PasswordAuthentication no and PermitRootLogin no",
          "Restart the SSH service",
          "With this session still open, test a key login",
          "The update: a security fix for SSH, install it now, then restart SSH",
        ],
      },
    },
    {
      id: "write",
      kind: "write",
      title: "Write it for the managing director",
      minutes: 4,
      summary: "Your answers become a one-page server report. You write the two-sentence opening in plain English, then compare it with a model answer.",
      prompt: "Write the two-sentence opening of your one-pager for the managing director: what happened on web01 overnight, and what is being done about it.",
      placeholder: "Overnight, someone...",
      minWords: 20,
      mention: {
        anyOf: ["backup", "password", "guess", "tmp", "kworkerds", "telnet", "ssh", "web01", "203.0.113.45", "processor", "cpu", "website", "update", "keys"],
        hint: "name something from the printouts: such as the backup account, the program in /tmp or Telnet",
      },
      model: "Overnight, someone guessed the password of web01's old backup account after 208 tries from one address, and a hidden program is now running from /tmp under that account, using almost all the processor. We have written down its details and are stopping it, and we are switching SSH to keys only, closing Telnet, installing the waiting SSH security update and tightening three files that were too open.",
      checks: [
        { id: "top", label: "Names the break-in: a guessed password on the backup account", match: [/\b(guess\w*|tries|tried|trying|brute|crack\w*|broke in|got in(to)?|worked out|found out)\b/, /\bback ?up\b|old account|password/] },
        { id: "prog", label: "Names the hidden program in /tmp", match: [/\btmp\b|kworkerds|\bprocessor\b|\bcpu\b|\bmin(er|ing)\b|\b(hidden|own|strange|unknown|unwanted|secret|rogue)\b[^.]{0,15}\b(program|software|process|file|code)\b|\b(program|software|malware|process)\b[^.]{0,40}\b(running|hid(den|ing)?|left|planted|installed|started)\b|\b(running|hid|left|planted|installed|started)\b[^.]{0,40}\b(program|software|malware)\b/] },
        { id: "door", label: "Says how the door is being shut", match: [/\bkeys?\b|telnet|\b(security )?updat(e|es|ing)\b|\b(lock|clos|disabl|remov|delet|block|shut|stop|switch|turn)\w*\b[^.]{0,40}\b(account|address|passwords?|doors?|ports?|log ?ins?|sign ?ins?|ssh)\b/] },
      ],
      stuck: {
        nudge: "Write it for someone who cannot read the printouts. What happened, in plain words, and what changes today?",
        hint: "Lead with the guessed password on the backup account and the program in /tmp. Then say what is being stopped, closed, installed and tightened.",
        why: "Say plainly what the evidence shows, then the fixes that close the door it came through: keys only, Telnet closed, updates in, files tightened.",
        answer: [
          "Overnight, someone guessed the password of web01's old backup account after 208 tries from one address, and a hidden program is now running from /tmp under that account, using almost all the processor.",
          "We have written down its details and are stopping it, and we are switching SSH to keys only, closing Telnet, installing the waiting SSH security update and tightening three files that were too open.",
        ],
      },
    },
  ],
  reflectionMinutes: 5,
  reflection: [
    {
      id: "q1",
      topic: { id: "m22t1", title: "Your first ten minutes in a terminal" },
      question: "Why does Sam check that hostname prints web01 before changing sshd_config?",
      options: [
        { id: "a", label: "Linux will not save a file until hostname is run", reason: "Nothing needs hostname first. It is about knowing where you are before the shell does what you say." },
        { id: "b", label: "The shell acts at once, on whichever machine you are on", reason: "Right. No undo and very little 'are you sure?': check which machine before changing anything." },
        { id: "c", label: "hostname also restarts SSH with the new settings", reason: "It only prints the machine's name. Restarting SSH is a separate step." },
        { id: "d", label: "It proves that nobody else is logged in to web01 right now", reason: "It prints the machine's name, and nothing about who else is logged in." },
      ],
      answer: "b",
    },
    {
      id: "q2",
      topic: { id: "m22t2", title: "Who is allowed to touch what" },
      question: "Why is -rwxrwxrwx on root's nightly backup script so serious?",
      options: [
        { id: "a", label: "Scripts with x set always run twice each night", reason: "x only means it can be run. The danger is the w for everyone else." },
        { id: "b", label: "Everyone can read it, so the backup time is known", reason: "Reading is the smaller part. The w for everyone else is the danger." },
        { id: "c", label: "It takes more disk space than a 755 script does", reason: "Permissions do not change a file's size. The danger is who can change it." },
        { id: "d", label: "Anyone on web01 can change what root runs at 02:00", reason: "Right. Least privilege: only root should be able to change a script that root runs." },
      ],
      answer: "d",
    },
    {
      id: "q3",
      topic: { id: "m22t3", title: "Reading the machine's diary" },
      question: "208 failures came from one address. Why does one Accepted line from it matter more than all of them?",
      options: [
        { id: "a", label: "It is the moment one of the guesses worked", reason: "Right. Failures are knocking; the Accepted line from that same address is the door opening." },
        { id: "b", label: "Accepted lines are only written for root logins", reason: "Sam's key login was Accepted too. It matters because it came from the address that kept failing." },
        { id: "c", label: "It means the guessing stopped and went away", reason: "The opposite: Accepted means the login worked." },
        { id: "d", label: "The failures are deleted once a login works", reason: "Nothing deletes them. They stay; the Accepted line shows a guess worked." },
      ],
      answer: "a",
    },
    {
      id: "q4",
      topic: { id: "m22t4", title: "What is running, and who is it talking to" },
      question: "Why write down the PID, owner, command and port of kworkerds before stopping it?",
      options: [
        { id: "a", label: "kill will not work until the details are noted", reason: "kill works either way. The notes are for afterwards." },
        { id: "b", label: "It is a habit, but it changes nothing", reason: "It changes a lot: they are the evidence, and a clue to how it got in." },
        { id: "c", label: "Once it is stopped, that evidence is gone", reason: "Right. They are the evidence, and the owner, backup, points to how it got in." },
        { id: "d", label: "It makes the program use less processor", reason: "Writing notes does nothing to the program. It keeps the evidence." },
      ],
      answer: "c",
    },
    {
      id: "q5",
      topic: { id: "m22t5", title: "Locking the front door" },
      question: "Sam downloads a log tool. Its SHA-256 checksum differs from the publisher's by one character. What now?",
      options: [
        { id: "a", label: "One character is close enough: install it", reason: "One different character means a different file. Close is not a match." },
        { id: "b", label: "Do not run it: report it, and get it again", reason: "Right. Change one byte and the fingerprint changes completely: this is not the file the publisher released." },
        { id: "c", label: "Run it on web01 first, to see what it does", reason: "Running an unchecked file on the live server is exactly what the check is there to prevent." },
        { id: "d", label: "Work out the checksum again until it matches", reason: "The fingerprint comes from every byte, so the same file gives the same answer every time." },
      ],
      answer: "b",
    },
  ],
  deliverable: {
    title: "Sollerby Print: what web01 told us",
    subtitle: "For the managing director \u00b7 practice exercise \u00b7 Cyber Pro Module 22 Extension",
    fileName: "sollerby-server-report",
    heading: "A one-page server report, written by you",
    tables: [
      { from: "perms", heading: "File permissions on web01" },
      { from: "procs", heading: "What is running on web01" },
    ],
    opening: "write",
    topCheck: "top",
    topNote: {
      met: "Your opening names the same break-in as the model answer: a guessed password on the old backup account.",
      missed: "The model answer leads with the break-in, a guessed password on the old backup account: compare your opening with it.",
    },
    notes: [
      "SSH takes keys only, with no root login, and the waiting openssh-server security update is installed.",
      "Telnet is stopped and disabled; kworkerds is written down and stopped, and the backup account is locked.",
      "Three files are tightened: /etc/shadow so only root reads it, the backup script so only root changes it, and payroll to 640.",
    ],
  },
  doneLine: "It is the last extension in the course: add it to the portfolio you assembled in Module 21.",
};

export default module22Extension;
