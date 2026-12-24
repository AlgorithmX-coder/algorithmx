import type { TopicManifest } from "../../learn/types";
import { LinuxHardeningLab } from "../../learn/LinuxTerminalLab";

/* Module 22 - Topic 5: locking the front door. SSH keys instead of
 * passwords, no direct root login, updates through apt, checking a download
 * with a checksum, and a short hardening checklist mapped to the Cyber
 * Essentials five controls. Case: the Linux Mint website compromise of
 * 20 February 2016, when attackers pointed a download link at a tampered
 * installer. (Mirai, the case first planned here, is already taught in
 * Modules 2 and 14.) Public record: the Linux Mint project's own blog. */
const topic5: TopicManifest = {
  id: "m22t5",
  weekLabel: "Module 22",
  act: "Act 4 - Get hired",
  title: "Locking the front door",
  role: "Hardening a fresh server is one of the first real jobs a junior admin or security engineer is trusted with, and an auditor's checklist reads almost exactly like this topic.",
  minutes: 20,
  promise: "Shut SSH to password guessers and direct root logins, install the security updates waiting, and prove a download is genuine before you trust it.",
  brief: "In this lesson, we'll lock a Linux server's front door. You'll learn why SSH is the door attackers knock on all day, and the two settings that shut most of them out. You'll install updates the way admins do, and check a downloaded file against its published fingerprint. Then you'll see how attackers once swapped a popular Linux download for a tampered copy, and how a fingerprint check gave users a way to tell.",

  learn: [
    {
      heading: "SSH: the front door everyone knocks on",
      body: [
        "SSH (Secure Shell) is how administrators reach a Linux server over the network: an encrypted connection to a command line, usually on port 22. Because it is the way in for the people who run the machine, it is also the door attackers try first. Any server with SSH open to the internet sees automated login attempts all day, as you saw in Topic 3.",
        "Two settings in the SSH server's configuration file, `/etc/ssh/sshd_config`, shut most of those attempts out. `PasswordAuthentication no` means nobody can log in with a password at all, only with a key: a matched pair of files where the private half never leaves the administrator's own computer, so there is nothing to guess. `PermitRootLogin no` means nobody can log in directly as root; people log in as themselves and use sudo, which leaves a record of who did what. The changes take effect when the SSH service is restarted.",
      ],
      examples: [
        "With password login switched off, the 214 guesses in Topic 3 could never have succeeded.",
        "Default and guessable passwords are the oldest open door: the Mirai botnet in Module 2 was built from devices still using their factory logins.",
        "Keep your current session open while you test a new login after a change, so a typo cannot lock you out.",
      ],
      code: {
        title: "/etc/ssh/sshd_config",
        lines: [
          "PasswordAuthentication no",
          "PermitRootLogin no",
        ],
      },
      analogy: {
        plain: "Swapping a keypad lock that anyone can try codes on for one that only opens to a particular physical key, and banning the master key from the front door altogether.",
        realTerm: "SSH keys and no root login",
      },
    },
    {
      heading: "Updates: the single most effective habit",
      body: [
        "Most attacks on servers use flaws that are already known and already fixed; the fix simply has not been installed. On Ubuntu and Debian, software is installed and kept up to date by the package manager, `apt`. `sudo apt update` fetches the latest list of versions, `apt list --upgradable` shows what is waiting, and `sudo apt upgrade` installs it. Updates from a `-security` source are security fixes, and they are the ones that cannot wait.",
        "PwnKit and Shellshock, earlier in this module, were both closed by an ordinary update. Many organisations switch on automatic security updates (on Ubuntu, a package called unattended-upgrades) and then check that they really are happening. Cyber Essentials asks for high-risk and critical security updates to be installed within 14 days of their release.",
      ],
      examples: [
        "openssh-server/noble-security in the list means a security fix for the SSH server is waiting.",
        "Restart a service after updating it, or the old version keeps running in memory.",
        "An update that has not been installed protects nobody.",
      ],
      terminal: {
        title: "analyst@web01: ~",
        lines: [
          { cmd: "sudo apt update" },
          { cmd: "apt list --upgradable" },
          { cmd: "sudo apt upgrade" },
        ],
      },
      analogy: {
        plain: "A car recall. The manufacturer has found the fault and made the new part, but the car is only safe once it has actually been to the garage.",
        realTerm: "patching",
      },
    },
    {
      heading: "Trust, but verify the download",
      body: [
        "Before you install or run something you have downloaded, you want to know it is exactly the file its publisher released, not a copy someone has tampered with. Publishers list a fingerprint for each file, usually a SHA-256 checksum: a 64-character value worked out from every byte of the file. Change a single byte and the fingerprint changes completely. `sha256sum file` prints the fingerprint of your copy; if it matches the published value, the file is genuine. `sha256sum -c SHA256SUMS` does the comparing for you. The check is strongest when the published value is signed by the publisher or comes from a separate source, because an attacker who can swap a file on a website may be able to swap the value beside it too.",
        "Put together, a server's front-door checklist maps neatly onto the Cyber Essentials five controls. Firewalls: only the ports you need are open. Secure configuration: no root login, no password login, no Telnet. Access control: least privilege, and sudo instead of root. Malware protection: only software you have checked. Security update management: `apt upgrade`, promptly.",
      ],
      examples: [
        "The value in SHA256SUMS matches the output of `sha256sum tool.tar.gz`: the file is the one that was published.",
        "One different character anywhere in the 64: stop, do not run it, and report it.",
        "Publishers often sign their checksum files, so you can check the list itself has not been swapped.",
      ],
      terminal: {
        title: "analyst@web01: ~",
        lines: [
          { cmd: "sha256sum tool.tar.gz" },
        ],
      },
      analogy: {
        plain: "The tamper-evident seal on a medicine bottle. You check the seal is intact before you trust what is inside.",
        realTerm: "checksums",
      },
    },
  ],

  glossary: [
    { term: "sshd_config", definition: "The SSH server's settings file, /etc/ssh/sshd_config. The first value set for a setting is the one that counts." },
    { term: "SSH key", definition: "A matched pair of files used to log in instead of a password. The private half stays on your own computer." },
    { term: "apt", definition: "The package manager on Ubuntu and Debian: it installs software and its updates from trusted sources." },
    { term: "security update", definition: "A new version of a program that fixes a known flaw. On apt it comes from a -security source." },
    { term: "checksum", definition: "A fingerprint worked out from every byte of a file. If yours matches the publisher's, the file has not been changed." },
    { term: "hardening", definition: "Reducing the ways a system can be attacked: closing doors, removing defaults and keeping software up to date." },
  ],

  seeHeading: "The download that was not what it seemed",

  cases: [
    {
      org: "Linux Mint website",
      year: "2016",
      headline: "Attackers pointed a popular Linux download at a tampered copy",
      whatHappened: "On 20 February 2016, attackers broke into the website of Linux Mint, a popular Linux distribution, and changed the download link for one edition, Linux Mint 17.3 Cinnamon, so that it pointed to a copy they had modified to include a backdoor. Anyone who downloaded that edition that day may have received the tampered copy. The next day the project's leader published a warning on the project's blog, telling users how to check whether their download was genuine by comparing its checksum with the official value, and to treat any computer installed from a bad copy as compromised.",
      theMissedMeasure: "The website itself was the weak point: once attackers controlled it, they controlled where people's downloads came from. On the user's side, the defence was the one this topic teaches: check a download's fingerprint against the publisher's value before installing it.",
      theCost: "Anyone who installed from the tampered copy had a computer that an attacker could control remotely, and was advised to take it offline, back up their files and reinstall from scratch.",
      control: "malware-protection",
      impact: ["one day of tampered downloads", "a backdoor hidden inside an installer", "a checksum comparison was how users could tell"],
      source: "Linux Mint blog, 'Beware of hacked ISOs if you downloaded Linux Mint on February 20th!', 21 February 2016.",
      brandColor: "#87CF3E",
    },
  ],

  lab: {
    title: "Harden web01's front door",
    intro: "This practice machine lives in your browser. Nothing you type leaves your device or can break anything real.",
    prompts: [
      "Start with the updates waiting: list them, then install them.",
      "Open the SSH settings with sudo nano, change the two lines, Save, then Exit.",
      "Settings only take effect after a restart. Finish by checking a download is genuine.",
    ],
    component: LinuxHardeningLab,
  },

  check: {
    explain: {
      prompt: "A friend has just set up a small Linux server for their business and asks you which changes matter most. Explain them in your own words, and why each one matters.",
      modelAnswer: [
        "Install security updates now and keep them coming: most attacks use flaws that already have a fix.",
        "In sshd_config set PasswordAuthentication no and log in with keys, so there is nothing to guess.",
        "Set PermitRootLogin no; log in as yourself and use sudo, so every action is traceable.",
        "Restart ssh to apply it, close ports you do not need, and check downloads against their checksums.",
      ],
    },
    quiz: [
      {
        q: "Why does setting PasswordAuthentication no defeat a password-guessing attack on SSH?",
        options: [
          "It hides the SSH port, so that attackers can no longer find it",
          "It slows each password guess down to one attempt every minute",
          "It blocks every address except those on an approved list only",
          "It makes the server ask for two passwords instead of just one",
          "Only key holders can log in, so there is no password to guess",
        ],
        answer: 4,
        reasons: [
          "The port stays open and visible. What changes is that a password will never be accepted on it.",
          "That would describe rate limiting. With password login off, guesses do not slow down; they simply cannot work.",
          "An allow list is a different control. This setting changes how people prove who they are, not where they connect from.",
          "Asking for more passwords would still leave something to guess. This setting removes passwords altogether.",
          "Right. Logins need the private key, which never leaves its owner's computer, so a brute-force attack has nothing to aim at.",
        ],
      },
      {
        q: "apt list --upgradable shows openssh-server from noble-security. What should you do?",
        options: [
          "Wait for the next major release, which will include the fix anyway",
          "Install it promptly with sudo apt upgrade, then restart the service",
          "Remove openssh-server, since a security update means it is broken",
          "Ignore it, because updates from a -security source are optional",
          "Copy the update from a colleague's machine to save download time",
        ],
        answer: 1,
        reasons: [
          "Waiting leaves a known, fixed flaw open on the very service attackers knock on most. Cyber Essentials allows 14 days, not months.",
          "Right. A -security update to the SSH server is exactly the kind that cannot wait. Restart so the new version is the one running.",
          "Every program gets security updates. The fix is to install the update, not to remove the server everyone logs in through.",
          "-security updates are the most important ones, not the optional ones.",
          "Packages should come from the trusted source through apt, which checks them. A copied file skips those checks.",
        ],
      },
      {
        q: "Your sha256sum output differs from the publisher's value by one character. What does that tell you?",
        options: [
          "The file is not the one that was released, so do not install it",
          "One character is close enough, so the file is safe to be used",
          "Checksums often vary between computers, so it can be ignored",
          "The file is newer than the published one, so it is even safer",
          "Run it once quickly, then check the fingerprint again later on",
        ],
        answer: 0,
        reasons: [
          "Right. Any change to the file changes the fingerprint completely. A mismatch means it is not the published file.",
          "There is no 'close enough'. Even a one-byte change produces a completely different value.",
          "The same file gives the same SHA-256 on every computer. That is what makes it useful.",
          "A checksum says nothing about age. A mismatch means the file is not the one the value describes.",
          "Running it first is exactly the risk the check exists to prevent.",
        ],
      },
    ],
  },

  wrap: {
    headline: "You can now harden a Linux server's front door and prove a download is genuine.",
    takeaways: [
      "SSH is the door attackers knock on all day. PasswordAuthentication no and PermitRootLogin no, then restart ssh, shut most of them out.",
      "apt list --upgradable shows what is waiting; sudo apt upgrade installs it. Security updates cannot wait.",
      "Check downloads with sha256sum against the publisher's value. The whole checklist maps onto the Cyber Essentials five controls.",
    ],
    project: {
      name: "A hardening checklist with proof",
      blurb: "If you have a Linux machine or virtual machine of your own, turn this topic into a checklist: updates installed, a key set up and PasswordAuthentication no, PermitRootLogin no, unneeded services stopped and disabled. Next to each item, write the command that proves it. That page is a portfolio piece: it is exactly what a junior admin or analyst is asked to produce.",
    },
    ethicsNote: "Harden and test only machines you own or are responsible for. Trying logins against someone else's SSH server, even to 'check' it, is unauthorised access under the Computer Misuse Act 1990.",
  },
};

export default topic5;
