import type { TopicManifest } from "../../learn/types";
import { LinuxFirstTenLab } from "../../learn/LinuxTerminalLab";

/* Module 22 - Topic 1: your first ten minutes in a terminal. What Linux is,
 * the shell, and the file tree a defender cares about. Case: GitLab.com,
 * 31 January 2017, when a delete meant for a broken copy of the database ran
 * on the live server. Public record: GitLab's own published post-mortem. */
const topic1: TopicManifest = {
  id: "m22t1",
  weekLabel: "Module 22",
  act: "Act 4 - Get hired",
  title: "Your first ten minutes in a terminal",
  role: "Every SOC analyst, incident responder and cloud engineer spends part of the day in a terminal. The first skill is the calm one: knowing exactly where you are, and reading before you change anything.",
  minutes: 20,
  promise: "Meet Linux and its command line, find your way around the file tree, and learn why checking where you are always comes first.",
  brief: "In this lesson, we'll open a terminal on a Linux server and find our way around it. You'll learn what Linux is and why it runs so much of the internet, how typing commands replaces clicking, and which folders a defender looks in first. Then you'll see how one command, typed on the wrong machine, cost GitLab six hours of its users' data.",

  learn: [
    {
      heading: "Linux runs most of the machines you will defend",
      body: [
        "Linux is an operating system: the core software that runs a computer, in the same way Windows or macOS does. Anyone may use it and change it, and that has made it the default almost everywhere you cannot see: most web servers, the machines rented out by cloud providers, network equipment, smart devices, and every Android phone, which is built on the Linux core (called the kernel).",
        "Linux comes in versions called distributions, or distros, such as Ubuntu, Debian, Red Hat and Kali. They share the same core and the same everyday commands, so what you learn on one carries over to the others. For a defender this matters for a simple reason: the servers attackers go after, and many of the tools you will use to stop them, run on Linux.",
      ],
      examples: [
        "A company website is very likely served by a Linux machine, even if everyone in the office uses Windows laptops.",
        "Security tools such as Nmap, Wireshark and the Zeek network monitor run natively on Linux, and Kali Linux is a distro built for security testing.",
        "When you connect to a cloud server, you usually land on a Linux command line with no windows and no mouse at all.",
      ],
      analogy: {
        plain: "Linux is like the engine design used in most lorries on the road. Different manufacturers paint the cab and choose the seats (the distros), but under the bonnet it is the same engine, and a mechanic who knows it can work on any of them.",
        realTerm: "Linux and its distros",
      },
    },
    {
      heading: "The shell: typing instead of clicking",
      body: [
        "On a server there is usually no desktop. You talk to the machine through the shell: a program that reads the line you type, runs it, and prints the answer. The usual shell is called Bash. The line waiting for you is the prompt, and it already tells you a lot. `analyst@web01:~$` means you are the user analyst, on the machine called web01, in your own home folder, which the shell writes as `~`.",
        "Each command is a short word, sometimes followed by options (called flags, which start with a dash) and a target. `ls` lists a folder, and `ls -la` lists everything in it, hidden files included, in long form. `pwd` prints where you are, `cd` moves you somewhere else, `cat` prints a file, and `man` explains any command. The shell does exactly what you type, straight away, with no undo and very little 'are you sure?'.",
      ],
      examples: [
        "`pwd` prints the folder you are standing in, such as `/home/analyst`.",
        "`ls -la` shows hidden files (their names start with a dot), with each one's permissions, owner and size.",
        "`cat /etc/os-release` prints a short settings file that says which Linux this machine runs.",
      ],
      terminal: {
        title: "analyst@web01: ~",
        lines: [
          { cmd: "pwd", out: ["/home/analyst"] },
          {
            cmd: "ls -la",
            out: [
              "total 28",
              "drwxr-x--- 3 analyst  analyst    4096 Dec 19 09:14 .",
              "drwxr-xr-x 3 root     root       4096 Dec 19 09:14 ..",
              "-rw------- 1 analyst  analyst       0 Dec 19 09:14 .bash_history",
              "-rw-r--r-- 1 analyst  analyst      56 Dec 19 09:14 .bashrc",
              "-rw-r--r-- 1 analyst  analyst     545 Dec 18 17:41 handover.txt",
              "-rw-r--r-- 1 analyst  analyst      35 Dec 19 09:14 .profile",
              "-rw-r--r-- 1 analyst  analyst      28 Dec 19 09:14 .selected_editor",
              "drwx------ 2 analyst  analyst    4096 Dec 19 09:14 .ssh",
            ],
          },
        ],
      },
      analogy: {
        plain: "Clicking is pointing at pictures on a menu. The shell is speaking to a very literal waiter who brings exactly what you said, instantly, even if you named the wrong table.",
        realTerm: "the shell",
      },
    },
    {
      heading: "One tree, and the five folders that matter",
      visual: { id: "linux-tree" },
      body: [
        "Linux keeps everything in a single tree of folders (also called directories) that starts at `/`, known as the root of the tree. There are no drive letters. A path such as `/var/log/auth.log` reads from the top down: the var folder, then the log folder inside it, then the file auth.log.",
        "A defender learns a handful of places first. `/home` holds each person's own folder. `/etc` holds the machine's settings. `/var/log` is the machine's diary, where logins and errors are written down. `/tmp` is scratch space that anyone can write to, which makes it a favourite landing spot for malware. `/root` is the home folder of root, the all-powerful account. And before you change anything at all, you check where you are: `hostname` tells you which machine, and `pwd` tells you which folder.",
      ],
      examples: [
        "`/etc/passwd` lists every account on the machine. Despite its name, it holds no passwords.",
        "`/var/log/auth.log` records every attempt to log in, whether it worked or not.",
        "A program running from `/tmp` is one of the classic signs that something has broken in.",
      ],
      terminal: {
        title: "analyst@web01: ~",
        lines: [
          { cmd: "hostname", out: ["web01"] },
          { cmd: "pwd", out: ["/home/analyst"] },
          { cmd: "ls /var/log", out: ["apt  auth.log  dpkg.log  kern.log  nginx  syslog"] },
        ],
      },
      analogy: {
        plain: "A building with one entrance and a floor plan everyone shares. The post room (/var/log) logs every visitor, the plant room (/etc) holds the controls, and the shared corridor (/tmp) is where anyone can leave a box.",
        realTerm: "the file tree",
      },
    },
  ],

  glossary: [
    { term: "Linux", definition: "An operating system that anyone may use and change. It runs most servers, cloud machines and Android phones." },
    { term: "distro", definition: "Short for distribution: a packaged version of Linux, such as Ubuntu, Debian or Red Hat. They share the same core and commands." },
    { term: "kernel", definition: "The core of an operating system, which controls the hardware and runs every program. Linux is, strictly, the name of a kernel." },
    { term: "shell", definition: "The program that reads the commands you type, runs them and prints the result. The usual one on Linux is Bash." },
    { term: "prompt", definition: "The text the shell shows when it is ready, such as analyst@web01:~$. It names the user, the machine and the folder." },
    { term: "flag", definition: "An option added to a command to change what it does, written with a dash, such as -l or -a." },
    { term: "path", definition: "The address of a file or folder in the tree, such as /var/log/auth.log. A path starting with / begins at the top." },
  ],

  seeHeading: "The right command on the wrong server",

  cases: [
    {
      org: "GitLab",
      year: "2017",
      headline: "A tired engineer ran a delete meant for a copy on the live database",
      whatHappened: "On 31 January 2017, GitLab.com was under heavy strain. Late at night, an engineer trying to repair the database's backup copy decided to wipe that copy's data folder and start it afresh. The command was typed into a terminal connected to the main, live database server instead. Within moments most of the live data had gone. When the team turned to restore it, they found that several of the backup methods they relied on had not been working, and they recovered from a copy that had been taken about six hours earlier. GitLab then published a detailed public post-mortem.",
      theMissedMeasure: "The terminal did exactly what it was told, on the machine it was connected to. Two habits would have caught it: checking which server you are on (hostname, and a prompt that names it clearly) before any destructive command, and limiting who can run destructive commands on a live system. Backups that had never been tested turned a bad minute into a lost day.",
      theCost: "About six hours of users' data, including projects, comments and new accounts, was lost for good, and the site was down for many hours while the team recovered.",
      control: "access-control",
      impact: ["about six hours of data lost", "several backup methods found not working", "a full public post-mortem published"],
      source: "GitLab, 'Postmortem of database outage of January 31' (GitLab blog, February 2017).",
      brandColor: "#FC6D26",
    },
  ],

  lab: {
    title: "Your first ten minutes on web01",
    intro: "This practice machine lives in your browser. Nothing you type leaves your device or can break anything real.",
    prompts: [
      "Type each command into the terminal and press Enter, or tap Run.",
      "Read the line under each answer: it says, in plain English, what the command just did.",
      "The tasks tick themselves. Stuck? Hint gives a nudge first, then the exact command.",
    ],
    component: LinuxFirstTenLab,
  },

  check: {
    explain: {
      prompt: "A colleague is about to delete a folder on a server over a terminal. In your own words, explain what they should check first, and why, using what happened at GitLab.",
      modelAnswer: [
        "The shell does exactly what you type, on whichever machine you are connected to, with no undo.",
        "So first confirm the machine with hostname (and the prompt), and the folder with pwd.",
        "At GitLab the right delete command ran on the live database server instead of the copy.",
        "Limit who can run destructive commands on live systems, and test backups so a slip can be undone.",
      ],
    },
    quiz: [
      {
        q: "Why does a defender need Linux skills, even in an office full of Windows laptops?",
        options: [
          "Linux is used only by attackers, so learning it shows how they think",
          "Windows is about to be replaced by Linux on every office laptop",
          "Linux has no security features, so every Linux box needs watching",
          "Most servers, cloud machines and many security tools run on Linux",
          "Certificates test only Linux, so Windows is never examined at all",
        ],
        answer: 3,
        reasons: [
          "Attackers use Linux, but so does almost everyone running servers. The reason to learn it is that the machines you defend run it.",
          "Office laptops are not all switching to Linux. The point is the servers and cloud machines behind the scenes.",
          "Linux has strong security features: users, permissions, sudo and logs, all in this module. It needs looking after, like any system.",
          "Right. The servers attackers target, the cloud machines companies rent and many defensive tools all run Linux, whatever is on the desks.",
          "Certificates such as Security+ cover Windows too. Linux matters because of where it runs, not because exams ignore Windows.",
        ],
      },
      {
        q: "Which folder is the machine's diary, where login attempts are recorded?",
        options: ["/var/log", "/etc", "/tmp", "/home", "/root"],
        answer: 0,
        reasons: [
          "Right. /var/log holds the machine's logs, and auth.log in it records every login attempt.",
          "/etc holds settings, such as the SSH server's configuration. The record of what happened is in /var/log.",
          "/tmp is scratch space anyone can write to. Nothing there is a reliable record, and it is emptied on reboot.",
          "/home holds each person's own folder, not the system's records.",
          "/root is the root account's own home folder. The system's diary lives in /var/log.",
        ],
      },
      {
        q: "In the GitLab incident, which habit would most likely have stopped the wrong server being wiped?",
        options: [
          "Typing the delete command more slowly, so that it ran more carefully",
          "Running the command as root, so that it would ask for confirmation",
          "Switching the live server off whenever maintenance is in progress",
          "Using a graphical file manager instead of the command line for it",
          "Checking the host name and the folder before any destructive command",
        ],
        answer: 4,
        reasons: [
          "Speed was not the problem. A slowly typed command on the wrong machine does exactly the same damage.",
          "root does not ask for confirmation; it is the account the system argues with least. It makes a slip more dangerous, not less.",
          "Switching off a live service for every repair is rarely possible, and it would not have told the engineer which machine they were on.",
          "A graphical tool connected to the wrong server deletes the wrong data just as quickly. The habit that matters is checking where you are.",
          "Right. hostname and pwd take a second. Confirming the machine and folder before deleting is exactly the check that was missed.",
        ],
      },
    ],
  },

  wrap: {
    headline: "You can now find your way around a Linux machine, and you know the habit that comes before any change.",
    takeaways: [
      "Linux runs most servers, cloud machines and Android phones, and many security tools; distros share the same core and commands.",
      "The shell runs exactly what you type, on the machine you are connected to. pwd, ls -la, cd, cat and man are your first five commands.",
      "Know the tree: /home, /etc (settings), /var/log (the diary), /tmp (anyone can write) and /root. Check hostname and pwd before you change anything.",
    ],
    project: {
      name: "Your own terminal, safely",
      blurb: "On a Mac, open the Terminal app. On Windows, follow Microsoft's own guide to install the Windows Subsystem for Linux. Run pwd, ls -la, cat /etc/os-release (on Linux) and man ls, and write two lines on what each one told you. Notice the prompt every time: it is the first thing a careful admin reads.",
    },
    ethicsNote: "Only use a terminal on machines you own or have been given permission to use. Logging in to, or running commands on, someone else's computer without permission can be an offence under the Computer Misuse Act 1990.",
  },
};

export default topic1;
