import type { TopicManifest } from "../../learn/types";
import { LinuxPermissionsLab } from "../../learn/LinuxTerminalLab";

/* Module 22 - Topic 2: who is allowed to touch what. Users, groups, root,
 * sudo, reading permission strings and their numbers, least privilege.
 * Case: PwnKit (CVE-2021-4034), disclosed by Qualys on 25 January 2022, a
 * flaw in polkit's pkexec, present since 2009, that let any local user
 * become root. Public record: the Qualys advisory and the NVD entry. */
const topic2: TopicManifest = {
  id: "m22t2",
  weekLabel: "Module 22",
  act: "Act 4 - Get hired",
  title: "Who is allowed to touch what",
  role: "Permissions are the first thing an investigator checks and the first thing an attacker tries to get around. Reading them at a glance, and fixing them without breaking anything, is daily work for admins and analysts alike.",
  minutes: 20,
  promise: "Learn users, groups and root, borrow power safely with sudo, and read and fix permissions like -rw-r----- by hand.",
  brief: "In this lesson, we'll look at who is allowed to do what on a Linux machine. You'll meet users, groups and root, the account that can do anything, and learn how sudo lets you borrow that power for one command at a time. You'll learn to read permissions like -rw-r----- and the numbers behind them. Then you'll see PwnKit, a bug that quietly let any ordinary user become root for twelve years.",

  learn: [
    {
      heading: "Users, groups, and the one account that can do anything",
      body: [
        "Linux was built for many people sharing one machine, so every file, folder and running program belongs to an account, called a user. Users can be collected into groups, so a whole team can be given access in one go. Your own account has a name (analyst) and a number, the user ID or uid. `whoami` prints your name, and `id` prints your number and every group you belong to.",
        "One account is different. root (uid 0) can read, change or delete anything, stop any program and change any setting; the system does not argue with it. That makes root the account attackers want most, and the one nobody should use for everyday work. A single typo as root can damage the whole machine, and anything that tricks you into running it inherits all of that power.",
      ],
      examples: [
        "Services usually run as their own limited accounts, such as www-data for the web server, so a flaw in the website does not hand over the whole machine.",
        "`/etc/passwd` lists every account. `/etc/shadow` holds their scrambled passwords, and only root can read it.",
        "`id` might print `groups=1000(analyst),4(adm),27(sudo)`. Being in the sudo group is what lets an account borrow root.",
      ],
      terminal: {
        title: "analyst@web01: ~",
        lines: [
          { cmd: "whoami", out: [
            "analyst",
          ] },
          { cmd: "id", out: [
            "uid=1000(analyst) gid=1000(analyst) groups=1000(analyst),4(adm),27(sudo)",
          ] },
        ],
      },
      analogy: {
        plain: "A hotel. Guests have key cards for their own rooms, housekeeping has a card for the floors it cleans, and the manager has a master key for every door. Nobody carries the master key around while having breakfast.",
        realTerm: "users, groups and root",
      },
    },
    {
      heading: "sudo: borrowing root for one command",
      body: [
        "Instead of logging in as root, administrators use `sudo` (short for superuser do). Putting `sudo` in front of a single command runs that one command as root, if your account is allowed to, and then you are back to being yourself. On a real machine `sudo` asks for your own password first, and it writes a line to the log saying who ran what, and when.",
        "That combination is the whole point: power is used briefly, on purpose, and on the record. When a command answers 'Permission denied', that is the system protecting itself. The right response is to ask whether you should be doing this at all, and only then to reach for sudo.",
      ],
      examples: [
        "`cat /etc/shadow` is refused. `sudo cat /etc/shadow` works for an account in the sudo group.",
        "Each use of sudo is written to `/var/log/auth.log` with the account, the folder and the exact command.",
        "Stopping a service, installing updates and changing system files all need `sudo`.",
      ],
      terminal: {
        title: "analyst@web01: ~",
        lines: [
          { cmd: "cat /etc/shadow", out: [
            "cat: /etc/shadow: Permission denied",
          ] },
          { cmd: "sudo cat /etc/shadow" },
        ],
      },
      analogy: {
        plain: "Signing the master key out from reception for one job, with your name and the time written in the book, then handing it straight back.",
        realTerm: "sudo",
      },
    },
    {
      heading: "Reading -rw-r----- and the numbers behind it",
      visual: { id: "permission-bits" },
      body: [
        "`ls -l` shows each file's permissions as ten characters, such as `-rw-r-----`. The first says what it is: `-` for a file, `d` for a folder. The other nine are three sets of three: what the owner can do, what the file's group can do, and what everyone else on the machine can do. In each set, `r` means read, `w` means write (change or delete), `x` means execute (run it as a program, or go into it if it is a folder), and `-` means not allowed.",
        "The same thing is often written as three digits, adding read 4, write 2 and execute 1 for each set. `rw-` is 6, `r--` is 4 and `---` is 0, so `-rw-r-----` is 640. You change permissions with `chmod`, either with the number (`chmod 640 file`) or with letters (`chmod o-w file` takes write away from others). The rule behind all of it is least privilege: give each person and each program only the access its job needs, and nothing more.",
      ],
      examples: [
        "640: the owner reads and writes, the group reads, nobody else gets in. Right for a payroll file.",
        "755: everyone can read and run it, only the owner can change it. Normal for a program.",
        "777: anyone on the machine can change it. On a script that root runs every night, that hands root to anyone.",
      ],
      terminal: {
        title: "analyst@web01: ~",
        lines: [
          { cmd: "chmod 640 file" },
          { cmd: "chmod o-w file" },
        ],
      },
      analogy: {
        plain: "A shared document with three rows of tick boxes: the author, the team, and the rest of the company. Each row has view, edit and run. Most of the time the bottom row should be mostly empty.",
        realTerm: "file permissions",
      },
    },
  ],

  glossary: [
    { term: "root", definition: "The all-powerful account on a Linux machine (user number 0). It can read, change or stop anything, so it is used sparingly." },
    { term: "uid", definition: "User ID: the number Linux uses for an account. Your name is for people; the number is what the system checks." },
    { term: "group", definition: "A named set of accounts that can be given the same access at once, such as a team that shares a folder." },
    { term: "sudo", definition: "Runs one command as root, for accounts that are allowed to, and records who ran what in the log." },
    { term: "chmod", definition: "The command that changes a file's permissions, with numbers (chmod 640) or letters (chmod o-w)." },
    { term: "least privilege", definition: "Giving each person and program only the access its job needs, and nothing more." },
    { term: "Permission denied", definition: "The answer Linux gives when your account is not allowed to do something. It is the system protecting itself." },
  ],

  seeHeading: "Twelve years with the line between user and root wide open",

  cases: [
    {
      org: "PwnKit (polkit)",
      year: "2022",
      headline: "A bug in a trusted helper let any user become root",
      whatHappened: "On 25 January 2022, the security firm Qualys disclosed a flaw in pkexec, a small helper program that is part of polkit and is installed by default on most major Linux distributions. The bug had been present since pkexec's first version in 2009. It let any ordinary user who could run programs on the machine, with no special rights at all, turn themselves into root. Qualys named it PwnKit and confirmed it on default installations of Ubuntu, Debian, Fedora and CentOS. It is tracked as CVE-2021-4034.",
      theMissedMeasure: "Every other control on a machine assumes that ordinary users cannot simply become root. A flaw in a trusted, root-owned helper broke that line. The real fix was the update each distribution released; until it was installed, machines stayed exposed. As a stopgap, Qualys advised removing pkexec's special permission to run as root.",
      theCost: "Any attacker who gained even a low-powered foothold on an unpatched Linux machine, for example through a weak web application or a stolen password, could take full control of it.",
      control: "patching",
      impact: ["present since 2009", "default installs of major distributions affected", "any local user could become root"],
      source: "Qualys Threat Research Unit, 'PwnKit: Local Privilege Escalation Vulnerability Discovered in polkit's pkexec (CVE-2021-4034)', 25 January 2022; NVD entry CVE-2021-4034.",
      brandColor: "#ED2E26",
    },
  ],

  lab: {
    title: "Lock down files01",
    intro: "This practice machine lives in your browser. Nothing you type leaves your device or can break anything real.",
    prompts: [
      "Start by asking the machine who you are, then let it refuse you something.",
      "Read permissions in ls -l from the left: owner, group, everyone else.",
      "Fix only what is wrong. Use sudo only for the commands that need it.",
    ],
    component: LinuxPermissionsLab,
  },

  check: {
    explain: {
      prompt: "Someone has managed to log in to a server as an ordinary user. In your own words, explain why they are still a long way from owning the machine, and what PwnKit did to that gap.",
      modelAnswer: [
        "An ordinary user can only touch what permissions allow; root can read, change and stop anything.",
        "Permissions and sudo keep that line: power is borrowed for one command at a time, and logged.",
        "PwnKit let any local user become root through a trusted helper, so the line simply vanished.",
        "Prompt patching, plus least privilege so footholds are rare and weak, is what keeps the line holding.",
      ],
    },
    quiz: [
      {
        q: "A file shows -rw-rw-rw- in ls -l. What does that mean?",
        options: [
          "Only the owner can read and change it; everyone else is shut out",
          "The owner, the group and everyone else can all read and change it",
          "It is a folder that anyone on the machine is allowed to go into",
          "It is a program that anyone on the machine is allowed to run now",
          "The file is encrypted, so nobody can read it without a password",
        ],
        answer: 1,
        reasons: [
          "That would be -rw-------. Here the rw- is repeated for the group and for everyone else too.",
          "Right. rw- three times: owner, group and others can all read and write. On a sensitive file that is a serious problem.",
          "A folder starts with d. This starts with -, so it is an ordinary file.",
          "Running needs an x. There is no x anywhere in -rw-rw-rw-.",
          "Permissions say who may read or change a file. They have nothing to do with encryption.",
        ],
      },
      {
        q: "Why do administrators use sudo instead of logging in as root?",
        options: [
          "sudo makes commands run faster because it skips permission checks",
          "root has been removed from modern Linux, so sudo is the only way",
          "sudo hides what you did, which keeps the system logs short and tidy",
          "sudo lets ordinary users run any command without any password",
          "Power is borrowed for one command at a time, and each use is logged",
        ],
        answer: 4,
        reasons: [
          "sudo does not make anything faster. It changes who the command runs as, for that one command.",
          "root still exists on every Linux machine. sudo is a safer way to use its power, not a replacement for it.",
          "The opposite: sudo writes each use to the log, so there is a record of who did what.",
          "Only accounts that are allowed to may use sudo, and on a real machine it asks for your own password.",
          "Right. You stay yourself, borrow root briefly and on purpose, and the log records it. A slip is limited and traceable.",
        ],
      },
      {
        q: "A payroll file should be editable by its owner, readable by the team, and closed to everyone else. Which number?",
        options: ["777", "755", "640", "644", "600"],
        answer: 2,
        reasons: [
          "777 lets everyone on the machine read, change and run it: the opposite of what is wanted.",
          "755 lets everyone read it and run it. Payroll data should not be readable by everyone.",
          "Right. 6 (read and write) for the owner, 4 (read) for the group, 0 for everyone else.",
          "644 lets everyone else read it. Close, but every salary would be visible to every account.",
          "600 shuts the team out as well. The group needs to read it, so the middle digit should be 4.",
        ],
      },
    ],
  },

  wrap: {
    headline: "You can now read and fix Linux permissions, and use root's power the safe way.",
    takeaways: [
      "Everything belongs to a user and a group. root can do anything, so nobody works as root; sudo borrows it for one logged command.",
      "Read -rw-r----- as owner, group, everyone else; read 4, write 2, run 1 gives the number, so that is 640.",
      "Least privilege: give only the access a job needs. A world-writable file that root runs is a way for anyone to become root.",
    ],
    project: {
      name: "Audit your own permissions",
      blurb: "On a Linux or Mac machine you own, run ls -l in your home folder and in one project folder. Find anything with w in the last set of three (everyone can change it), and write one line per file on whether that is really needed. Fix the ones that are not with chmod o-w, then run ls -l again to prove it.",
    },
    ethicsNote: "Getting at files you have not been given access to is not a puzzle to solve: on someone else's machine it can be an offence under the Computer Misuse Act 1990. Practise privilege checks only on machines you own or are authorised to test.",
  },
};

export default topic2;
