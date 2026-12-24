import type { TopicManifest } from "../../learn/types";
import { LinuxProcessesLab } from "../../learn/LinuxTerminalLab";

/* Module 22 - Topic 4: what is running, and who is it talking to.
 * Processes and PIDs, services and systemctl, listening ports (tying back to
 * Module 2), and spotting the odd one out. Case: the XZ Utils backdoor
 * (CVE-2024-3094), made public on 29 March 2024 after an engineer noticed
 * SSH logins taking about half a second too long. Public record: Andres
 * Freund's oss-security post and the NVD entry. */
const topic4: TopicManifest = {
  id: "m22t4",
  weekLabel: "Module 22",
  act: "Act 4 - Get hired",
  title: "What is running, and who is it talking to",
  role: "When an alert fires on a server, the first questions an incident responder asks are what is running, who is it running as, and which doors are open. The answers come from three or four commands you will learn here.",
  minutes: 20,
  promise: "List what is running and which doors are open, spot the program that does not belong, and shut it down properly.",
  brief: "In this lesson, we'll look at what a Linux machine is actually doing right now. You'll learn that every running program is a process with an owner and a number, that services are programs the machine starts for you, and that listening ports are the open doors you met in Module 2. Then you'll learn the tells of a program that does not belong, and see how one engineer's eye for normal caught the XZ Utils backdoor before it reached most of the world's servers.",

  learn: [
    {
      heading: "Processes: every running program has an owner and a number",
      body: [
        "A program sitting on disk does nothing. When it runs, it becomes a process: a live copy in memory, doing work. Every process has a number, its process ID or PID, and an owner, the account it runs as, which limits what it can touch. The system also tracks how much processor (CPU) and memory each one is using.",
        "`ps aux` lists every process on the machine, one per line: the owner, the PID, %CPU, %MEM, when it started and the command that launched it. `top` shows the same picture with the busiest first. To stop a process you use `kill` with its PID: plain `kill` asks it politely to stop, and `kill -9` stops it at once. Stopping a process that belongs to another account needs sudo.",
      ],
      examples: [
        "`www-data  613 ... nginx: worker process` is the web server, running as its own limited account.",
        "A process at 97% CPU for hours, on a machine that serves a small website, deserves a closer look.",
        "`kill 4242` stops process 4242. Check with `ps aux` that it has really gone.",
      ],
      terminal: {
        title: "analyst@web01: ~",
        lines: [
          { cmd: "ps aux" },
          { cmd: "kill 4242" },
        ],
      },
      analogy: {
        plain: "A recipe book on a shelf is a program; a cook actually making the recipe is a process. Every cook wears a name badge (the owner) and has a number on the rota (the PID).",
        realTerm: "processes",
      },
    },
    {
      heading: "Services and open doors",
      body: [
        "Some programs are started by the machine itself when it boots and kept running in the background: the web server, the SSH server, the job scheduler. These are services, and on modern Linux they are managed with `systemctl`. `systemctl status ssh` shows whether a service is running. `stop` and `start` do what they say; `disable` and `enable` decide whether it starts again at the next boot. To truly close something, you stop it now and disable it for later.",
        "Many services listen on a network port, waiting for connections: the numbered doors from Module 2. `sudo ss -tulpn` (or the older `netstat -tulpn`) lists every listening port and the program behind it. `0.0.0.0:22` means SSH accepts connections from anywhere; `127.0.0.1:3000` means a program only accepts connections from the machine itself. Every open door you do not need is attack surface.",
      ],
      examples: [
        "Port 22 with sshd behind it is normal on a server you manage remotely.",
        "Port 23 is Telnet, which sends passwords across the network as plain text. It should be stopped and disabled.",
        "`sudo systemctl stop telnet`, then `sudo systemctl disable telnet`, closes it now and keeps it closed after a reboot.",
      ],
      terminal: {
        title: "analyst@web01: ~",
        lines: [
          { cmd: "systemctl status ssh", out: [
            "● ssh.service - OpenBSD Secure Shell server",
            "     Loaded: loaded (/usr/lib/systemd/system/ssh.service; enabled; preset: enabled)",
            "     Active: active (running) since Fri 2026-12-18 22:12:03 GMT; 11h ago",
            "   Main PID: 600 (sshd)",
            "      Tasks: 1",
          ] },
          { cmd: "sudo ss -tulpn" },
          { cmd: "sudo systemctl stop telnet" },
          { cmd: "sudo systemctl disable telnet" },
        ],
      },
      analogy: {
        plain: "Services are the staff who are always on shift, and ports are the doors each one stands behind. Closing a door properly means sending that person home today (stop) and taking them off the rota (disable).",
        realTerm: "services and ports",
      },
    },
    {
      heading: "Spotting the odd one out",
      body: [
        "There is no single sign of malware, but there are reliable tells, and every one of them comes from knowing what normal looks like. A program running from `/tmp` or a hidden folder (a name starting with a dot), where real software is never installed. A name that imitates a genuine system process, such as `kworkerds` dressed up to look like the kernel's own kworker threads. Very high processor use with no good reason, which is the signature of hidden cryptocurrency mining. A listening port nobody can explain.",
        "When you find one, write down what you saw before you change anything: the PID, the owner, the full command and the port. Then stop it, check that it has gone, and ask how it got there, because the hole it came through is still open. If it runs as www-data, the web server's account, the website is the first place to look.",
      ],
      examples: [
        "`/tmp/.cache/kworkerds`: a hidden folder, inside /tmp, holding a program with a name dressed up as a kernel thread.",
        "97% CPU for five hours on a quiet web server is not normal.",
        "Port 4444 is the default port of Metasploit, a well-known attack tool. A listener there needs an explanation.",
      ],
      analogy: {
        plain: "A security guard who knows the regulars notices the 'delivery driver' in a borrowed uniform, carrying boxes out of the back door at three in the morning.",
        realTerm: "spotting anomalies",
      },
    },
  ],

  glossary: [
    { term: "process", definition: "A program that is running right now, with an owner, a number (PID) and a share of the processor and memory." },
    { term: "PID", definition: "Process ID: the number Linux gives each running process. kill uses it to say which one to stop." },
    { term: "service", definition: "A program the machine starts for you, usually at boot, and keeps running in the background, such as the web server." },
    { term: "systemctl", definition: "The command that controls services: status, start, stop, restart, and enable or disable at boot." },
    { term: "listening port", definition: "A numbered door a program has opened, waiting for connections. ss -tulpn lists them." },
    { term: "baseline", definition: "What normal looks like on a machine: its usual processes, owners, ports and load. Anything far from it is worth a look." },
  ],

  seeHeading: "Half a second that saved a great many servers",

  cases: [
    {
      org: "XZ Utils backdoor",
      year: "2024",
      headline: "A slow login led one engineer to a backdoor years in the making",
      whatHappened: "On 29 March 2024, Andres Freund, a software engineer, posted to a public security mailing list about something odd he had noticed while testing: SSH logins on a Debian test machine were taking about half a second longer than they should, and the SSH server was using more processor than it should. He dug in and found that the newest versions of XZ Utils, a compression library used by most Linux systems, contained a deliberately hidden backdoor that interfered with SSH logins. It had been slipped in by a contributor who had spent around two years earning trust in the project. It is tracked as CVE-2024-3094.",
      theMissedMeasure: "None of the usual checks caught it: the code arrived through the project's normal release process. What caught it was one person who knew what normal looked like for SSH on his own machine, noticed a small difference, and refused to ignore it.",
      theCost: "Because it was found so quickly, the affected versions had mostly reached test and fast-moving releases rather than the stable versions most servers run, and distributions withdrew them within days. Had it spread, it could have given its author a way into a vast number of servers.",
      control: "malware-protection",
      impact: ["found from about half a second of delay", "about two years of trust-building by the contributor", "caught before most stable releases shipped it"],
      source: "Andres Freund, 'backdoor in upstream xz/liblzma leading to ssh server compromise', oss-security mailing list, 29 March 2024; NVD entry CVE-2024-3094.",
      brandColor: "#5b8def",
    },
  ],

  lab: {
    title: "Something is wrong on app02",
    intro: "This practice machine lives in your browser. Nothing you type leaves your device or can break anything real.",
    prompts: [
      "app02 is slow and its fan is loud. Find out why before you change anything.",
      "Read each process's owner, CPU and command. Ask: would a real program live there?",
      "Close doors properly: stop now, and disable so it does not come back at boot.",
    ],
    component: LinuxProcessesLab,
  },

  check: {
    explain: {
      prompt: "In your own words, describe how you would decide that a process on a Linux server is suspicious, and what you would do about it.",
      modelAnswer: [
        "Know normal first: the usual processes, their owners, their CPU use and the listening ports.",
        "Red flags: running from /tmp or a hidden folder, a name copying a system process, high CPU, an odd port.",
        "Note the PID, owner, command and port, then stop it with sudo kill and check with ps aux it has gone.",
        "Stop and disable services you do not need, then find how it got in, because that hole is still open.",
      ],
    },
    quiz: [
      {
        q: "Which of these is the strongest sign that a process may be malicious?",
        options: [
          "It is owned by root and started when the machine was switched on",
          "It is called sshd and is listening on port 22 for remote logins",
          "It belongs to www-data and is one of the web server's workers",
          "It runs from a hidden folder in /tmp and uses nearly all the CPU",
          "It started a moment ago, because you have just run ps aux yourself",
        ],
        answer: 3,
        reasons: [
          "Plenty of genuine system processes run as root from boot. On its own that is normal.",
          "sshd on port 22 is the normal SSH server on a machine you manage remotely.",
          "Web server workers running as www-data are exactly what you expect to see.",
          "Right. Real software is never installed in a hidden folder in /tmp, and sustained high CPU with no reason suggests mining.",
          "ps itself appears in its own list. That one is you.",
        ],
      },
      {
        q: "You stop the telnet service with systemctl stop, but you do not disable it. What happens at the next reboot?",
        options: [
          "It starts again, because it is still set to start at every boot",
          "It stays off, because stop removed the program from the disk",
          "The machine refuses to boot until telnet has been disabled",
          "It starts again, but only the root account can connect to it",
          "Nothing, because services never start unless a person asks",
        ],
        answer: 0,
        reasons: [
          "Right. stop affects now; enable and disable affect boot. A closed door needs both stop and disable.",
          "stop only ends the running process. The program is still installed and still set to start.",
          "A machine does not refuse to boot over an enabled service. It simply starts it again.",
          "Telnet would come back exactly as before, open to anyone who can reach port 23.",
          "Services are started by the machine itself at boot when they are enabled. That is what makes them services.",
        ],
      },
      {
        q: "What did the XZ Utils case show about defending Linux machines?",
        options: [
          "Open-source software cannot be trusted and should not be used",
          "Backdoors are always found by antivirus during routine scans",
          "Knowing normal behaviour lets a small difference stand out",
          "SSH should be replaced by Telnet, which has no such libraries",
          "Slow logins are normal, so they should simply be put up with",
        ],
        answer: 2,
        reasons: [
          "Open source is how it was caught: the code was public, so one engineer could trace the cause. The lesson is about vigilance.",
          "No routine scan caught this one. A person noticing half a second of delay did.",
          "Right. Freund knew how fast SSH logins normally were on his machine, so half a second extra stood out.",
          "Telnet sends passwords as plain text. Replacing SSH with it would make every login visible.",
          "Ignoring a slow login is exactly what would have let the backdoor spread.",
        ],
      },
    ],
  },

  wrap: {
    headline: "You can now see what a Linux machine is doing, and shut down what does not belong.",
    takeaways: [
      "Every running program is a process with an owner and a PID. ps aux and top show them; sudo kill PID stops one.",
      "Services are managed with systemctl: stop for now, disable for good. ss -tulpn shows every open door and who is behind it.",
      "Know normal. A program in /tmp, a copycat name, high CPU or an unexplained port are the tells; record, stop, then find the way in.",
    ],
    project: {
      name: "Know your normal",
      blurb: "On a Linux machine you own, run ps aux (or top) and sudo ss -tulpn; on a Mac, use top and lsof -iTCP -sTCP:LISTEN -n -P. Write down the five busiest processes and every listening port, with one line on what each one is. That list is your baseline: next time something is different, you will notice.",
    },
    ethicsNote: "Investigate processes and ports only on machines you own or are responsible for. Probing other people's machines without permission can be an offence under the Computer Misuse Act 1990.",
  },
};

export default topic4;
