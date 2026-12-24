import type { TopicManifest } from "../../learn/types";
import { LinuxLogsLab } from "../../learn/LinuxTerminalLab";

/* Module 22 - Topic 3: reading the machine's diary. Logs, the auth log,
 * grep and pipes, and what a brute-force attack looks like. Case:
 * Shellshock (CVE-2014-6271), made public on 24 September 2014, a flaw in
 * Bash that had sat unnoticed for about 25 years and was probed across the
 * internet within hours, in plain sight in web server logs. Public record:
 * NVD entries and the US-CERT alert. */
const topic3: TopicManifest = {
  id: "m22t3",
  weekLabel: "Module 22",
  act: "Act 4 - Get hired",
  title: "Reading the machine's diary",
  role: "Reading logs is the heart of a SOC analyst's day. A SIEM does it at scale, but when you need an answer about one server, right now, a terminal and a few joined-up commands get you there in seconds.",
  minutes: 25,
  promise: "Find the login log, search it with grep, join small tools with pipes, and spot a brute-force attack and the one guess that worked.",
  brief: "In this lesson, we'll read a Linux machine's diary: its logs. You'll learn where they live, why the login log matters most, and how to search thousands of lines with grep. Then you'll join small commands together with pipes, like a conveyor belt, to rank every address that tried to break in. Finally you'll see Shellshock, a flaw that had hidden in the shell for about 25 years and was attacked, in plain view in the logs, within hours of becoming public.",

  learn: [
    {
      heading: "Logs: the machine's diary",
      body: [
        "Linux machines keep a running diary of what happens to them, written as plain text files in `/var/log`. Each line starts with a date and time, then the machine's name, then the program that wrote it, then what happened. Because it is plain text, you can read it with the same tools you use for any other file.",
        "For a defender the most important page is the login record. On Ubuntu and Debian it is `/var/log/auth.log` (on Red Hat style systems it is `/var/log/secure`). It records every attempt to log in, whether it worked or not, and every use of sudo. If someone is trying to guess their way in, or has already got in, it is written down here.",
      ],
      examples: [
        "Dec 19 01:31:57 web01 sshd[1415]: Accepted password for deploy from 203.0.113.45 port 40122 ssh2",
        "`tail -n 20 /var/log/auth.log` shows the newest 20 lines, because new entries are added at the bottom.",
        "Logs are evidence, so attackers who reach root often try to delete lines from them. Copying logs to another machine as they are written defeats that.",
      ],
      terminal: {
        title: "analyst@web01: ~",
        lines: [
          { cmd: "tail -n 20 /var/log/auth.log" },
        ],
      },
      analogy: {
        plain: "The visitor book at a building's reception: every name, every time, every door, written as it happens. It only helps if somebody reads it.",
        realTerm: "logs",
      },
    },
    {
      heading: "grep, and the pipe as a conveyor belt",
      body: [
        "A busy server writes thousands of lines a night, far too many to read by eye. `grep` keeps only the lines that contain what you are looking for: `grep \"Failed password\" /var/log/auth.log` prints just the failed logins (the quotes keep the two words together). Add `-c` to count them instead, `-i` to ignore upper and lower case, or `-v` to show the lines that do not match.",
        "The real power is the pipe, the `|` character. It takes the output of one command and feeds it straight into the next, like a conveyor belt between machines in a factory. Small tools that each do one job become a production line. `grep` finds the lines, `awk '{print $11}'` picks out the eleventh word on each (here, the address), `sort` lines them up, `uniq -c` counts each one, `sort -nr` ranks them biggest first, and `head` keeps the top ten.",
      ],
      examples: [
        "`grep \"Failed password\" /var/log/auth.log | wc -l` counts the failed logins.",
        "`grep 203.0.113.45 /var/log/auth.log | grep Accepted` asks: did this address ever get in?",
        "The whole belt: `grep \"Failed password\" /var/log/auth.log | awk '{print $11}' | sort | uniq -c | sort -nr | head`",
      ],
      terminal: {
        title: "analyst@web01: ~",
        lines: [
          { cmd: "grep \"Failed password\" /var/log/auth.log | wc -l" },
          { cmd: "grep 203.0.113.45 /var/log/auth.log | grep Accepted" },
          { cmd: "grep \"Failed password\" /var/log/auth.log | awk '{print $11}' | sort | uniq -c | sort -nr | head" },
        ],
      },
      analogy: {
        plain: "A factory line: one machine picks out the faulty parts, the next reads the supplier's code stamped on each, the next sorts them into piles, and the last counts the piles.",
        realTerm: "pipes",
      },
    },
    {
      heading: "What a brute-force attack looks like",
      body: [
        "Every server that can be reached over the internet is knocked on constantly. Automated tools try common account names (root, admin, test) with long lists of passwords, one after another. In the login log this is a brute-force attack: dozens or hundreds of 'Failed password' lines from the same address, seconds apart.",
        "A little background noise from many addresses is normal. What matters is the pattern: one address far above the rest, and above all a single 'Accepted' line from that same address after all its failures. That is the moment a guess worked. From there an analyst asks which account it was, what it did next (a sudo line straight afterwards is a very bad sign), and how to shut the door: lock the account, block the address, and switch password logins off in favour of keys.",
      ],
      examples: [
        "Hundreds of failures from one address against root, admin and test, a few seconds apart, is a brute-force attack.",
        "One 'Accepted password' from that same address afterwards means the attack worked.",
        "Key-only logins make this whole attack pointless, as Topic 5 shows.",
      ],
      analogy: {
        plain: "Someone trying every key on a giant key ring at your front door, all night long. The visitor book records each attempt; the one line that matters is the moment the door opened.",
        realTerm: "brute force",
      },
    },
  ],

  glossary: [
    { term: "log", definition: "A file where a program or the system writes down what happened, one line per event, with the date and time." },
    { term: "auth.log", definition: "The login record on Ubuntu and Debian (/var/log/auth.log): every login attempt, and every use of sudo." },
    { term: "SSH", definition: "Secure Shell: the encrypted way administrators log in to a Linux machine over the network, usually on port 22." },
    { term: "grep", definition: "A command that keeps only the lines containing what you search for. -c counts them; -v shows the ones that do not match." },
    { term: "pipe", definition: "The | character: it sends one command's output straight into the next command, so small tools can work as a chain." },
    { term: "awk", definition: "A tool for working with columns of text. awk '{print $11}' prints the eleventh word of every line." },
    { term: "brute-force attack", definition: "Guessing logins over and over, automatically, until one works. In a log it shows as many failures from one place." },
  ],

  seeHeading: "A 25-year-old flaw, attacked within hours, in plain view",

  cases: [
    {
      org: "Shellshock (Bash)",
      year: "2014",
      headline: "A flaw in the shell itself, probed across the internet within hours",
      whatHappened: "On 24 September 2014, a flaw was made public in Bash, the shell installed on most Linux machines and on Apple Macs of the time. A specially crafted piece of text, passed to Bash in a setting that should have been harmless, would be run as a command. Web servers that handed parts of a visitor's request to Bash scripts could be taken over by anyone who sent the right text. The flaw had been in Bash since about 1989. Within hours attackers were scanning the internet for vulnerable servers, and their attempts showed up plainly in ordinary web server logs as requests carrying the tell-tale string () { :; };. It is tracked as CVE-2014-6271.",
      theMissedMeasure: "The fix was a Bash update, and the first one turned out to be incomplete, so more followed within days. Teams that patched promptly and read their logs saw the probing and closed the door. Teams that did neither had no idea they had been tested.",
      theCost: "Security researchers reported attackers using the flaw to install malware on unpatched servers within days. Because Bash was everywhere, the exposure also reached network devices and appliances that were rarely updated.",
      control: "patching",
      impact: ["in Bash for about 25 years", "attack attempts seen within hours", "plainly visible in ordinary web logs"],
      source: "NVD entries CVE-2014-6271 and CVE-2014-7169; US-CERT alert TA14-268A, 'GNU Bourne-Again Shell (Bash) Shellshock Vulnerability', September 2014.",
      brandColor: "#4EAA25",
    },
  ],

  lab: {
    title: "One night in web01's login log",
    intro: "This practice machine lives in your browser. Nothing you type leaves your device or can break anything real.",
    prompts: [
      "The log holds roughly 400 lines from one night. Start at the end, where the newest lines are.",
      "Build the ranking one link at a time: run grep alone, then add | awk, then | sort, and watch the output change.",
      "The up arrow brings back your last command, so you can add the next link without retyping.",
    ],
    component: LinuxLogsLab,
  },

  check: {
    explain: {
      prompt: "Your manager asks how you can tell, from the login log alone, whether last night's attack on the web server succeeded. Explain your method in your own words.",
      modelAnswer: [
        "Logins are recorded in /var/log/auth.log; grep pulls out just the Failed password lines.",
        "Piping them through awk, sort, uniq -c and sort -nr ranks the addresses, so one stands out.",
        "Then grep that address for Accepted: one Accepted line after the failures means a guess worked.",
        "Read on: which account, and was sudo used? Then lock it, block the address and end password login.",
      ],
    },
    quiz: [
      {
        q: "In grep \"Failed password\" auth.log | wc -l, what does the | do?",
        options: [
          "It saves grep's matching lines into a new file called wc on disk",
          "It runs both commands side by side and prints both of the results",
          "It sends grep's output straight into wc, which counts the lines",
          "It tells grep to search only the first line of the log for a match",
          "It hides the output, so that nothing sensitive appears on screen",
        ],
        answer: 2,
        reasons: [
          "Nothing is saved to a file. The pipe passes the text directly from one command to the next.",
          "They are joined, not side by side: grep's output becomes wc's input, and only the final result prints.",
          "Right. The pipe is the conveyor belt: grep keeps the failed lines, wc -l counts them.",
          "The pipe has nothing to do with which lines grep searches. grep still reads the whole file.",
          "The pipe does not hide anything for safety. It feeds one command into the next.",
        ],
      },
      {
        q: "A login log shows 214 failed logins from one address, then one 'Accepted password' from it. What does that most likely mean?",
        options: [
          "The attacker gave up, and a real user happened to log in just after",
          "A guess finally worked, and the attacker now has a working login",
          "The server blocked the address, which it records as Accepted",
          "The failures were a fault in the log, so they can be ignored safely",
          "The address belongs to the analyst, who kept mistyping a password",
        ],
        answer: 1,
        reasons: [
          "The Accepted line comes from the very same address as the failures. That is the attacker, not a passer-by.",
          "Right. Hundreds of guesses, then success from the same place: the brute force worked. Find the account and act now.",
          "Accepted means a login succeeded. A block would never be written down that way.",
          "A long run of failures from one address, seconds apart, is the classic pattern of an attack, not a fault.",
          "Real users make a few mistakes, not hundreds in minutes against root, admin and test.",
        ],
      },
      {
        q: "Why did Shellshock attempts stand out so clearly in web server logs?",
        options: [
          "Bash wrote a warning into every log each time a request arrived",
          "Attackers signed their own names so that victims would know",
          "Logs are encrypted, and only the attack traffic was left readable",
          "The attack text travelled inside web requests, which get logged",
          "The flaw switched logging on for machines that had it switched off",
        ],
        answer: 3,
        reasons: [
          "Bash did not warn anyone; that is why the flaw went unnoticed for so long.",
          "Attackers did not sign anything. The giveaway was the odd text in their requests.",
          "Web server logs are ordinary readable text. Every request was logged, attack or not.",
          "Right. The crafted text, such as () { :; };, was inside the request itself, and web servers log requests, so anyone reading saw it.",
          "The flaw had nothing to do with logging settings. Logs were simply there for anyone who read them.",
        ],
      },
    ],
  },

  wrap: {
    headline: "You can now read a Linux login log and tell whether an attack worked.",
    takeaways: [
      "Logs live in /var/log; auth.log records every login attempt and every use of sudo. The newest lines are at the bottom.",
      "grep finds lines; the pipe | joins small tools into a production line that counts and ranks: grep | awk | sort | uniq -c | sort -nr | head.",
      "A brute-force attack is many failures from one address. The line that matters is the single Accepted that follows them.",
    ],
    project: {
      name: "Rank your own visitors",
      blurb: "Download a sample web or SSH log from a reputable training site, or use one from a machine you run yourself. Use grep, awk, sort and uniq -c to rank the addresses in it. Write one line on the busiest address and whether it looks like a person or an automated tool, and keep the command you used: it is a reusable recipe.",
    },
    ethicsNote: "Read logs only from machines you own or are responsible for. Logs contain personal data, such as addresses and account names, so copying or reading someone else's without permission can breach the Computer Misuse Act 1990 and data protection law.",
  },
};

export default topic3;
