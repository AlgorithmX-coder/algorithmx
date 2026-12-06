/* The five practice machines for Cyber Pro Module 22, one per topic. Each is
 * a deterministic Machine (see linuxSim.ts) plus a task list that ticks itself
 * as the learner works. Every address is from the reserved documentation
 * ranges (203.0.113.0/24, 198.51.100.0/24, 192.0.2.0/24); every name, host
 * and account is invented. */

import type { SyntaxGroup } from "./SyntaxHelp";
import {
  baseFs, buildMachine, cronService, dir, file, peek, put, rsyslogService, sha256Hex, sshService,
  type Machine, type RunResult, type Service, type StageRec,
} from "./linuxSim";

/* ------------------------------------------------------------- task model */

export type LabEvent =
  | { kind: "cmd"; r: RunResult }
  | { kind: "save"; path: string; ok: boolean }
  | { kind: "answer"; task: string; choice: number };

export interface CheckCtx {
  m: Machine;
  ev: LabEvent;
}

export interface LinuxTask {
  id: string;
  /* What to do, in plain words. */
  text: string;
  /* First hint: a nudge in words. */
  nudge: string;
  /* Second hint: the exact command(s), in order. */
  exact: string[];
  /* For editor tasks: what to change once the file is open (shown with the
   * exact command), and the change itself (used by the replay test). */
  editNote?: string;
  edit?: { path: string; apply: (content: string) => string };
  /* A question answered with buttons instead of a command. */
  question?: { prompt: string; options: string[]; answer: number; reasons: string[] };
  check?: (c: CheckCtx) => boolean;
}

export interface LinuxScenario {
  id: string;
  host: string;
  /* Lines printed when the terminal first opens. */
  welcome: string;
  build: () => Machine;
  tasks: LinuxTask[];
  help: SyntaxGroup[];
}

/* Which tasks are now done, after one event. Done tasks stay done. */
export function tickTasks(s: LinuxScenario, ctx: CheckCtx, done: readonly string[]): string[] {
  const out = [...done];
  for (const t of s.tasks) {
    if (out.includes(t.id)) continue;
    let ok = false;
    if (t.question) ok = ctx.ev.kind === "answer" && ctx.ev.task === t.id && ctx.ev.choice === t.question.answer;
    else if (t.check) {
      try {
        ok = t.check(ctx);
      } catch {
        ok = false;
      }
    }
    if (ok) out.push(t.id);
  }
  return out;
}

/* ---------------------------------------------------------- check helpers */

const READERS = ["cat", "less", "more", "head", "tail", "grep", "nano"];

function stages(ev: LabEvent): StageRec[] {
  return ev.kind === "cmd" ? ev.r.stages : [];
}
function anyStage(ev: LabEvent, pred: (s: StageRec) => boolean): boolean {
  return stages(ev).some(pred);
}
function lastOut(ev: LabEvent): string {
  return ev.kind === "cmd" ? ev.r.out : "";
}
function readOk(ev: LabEvent, abs: string, sudo?: boolean): boolean {
  return anyStage(ev, (s) => READERS.includes(s.cmd) && s.ok && s.targets.includes(abs) && (sudo === undefined || s.sudo === sudo));
}
function firstWord(line: string): string {
  const w = line.trim().split(/\s+/);
  return w[0] === "sudo" ? w[1] ?? "" : w[0];
}

/* ------------------------------------------------------------ shared text */

const WELCOME = (host: string) =>
  `Welcome to Ubuntu 24.04.1 LTS (GNU/Linux 6.8.0-52-generic x86_64)\n\nLast login: Sat Dec 19 08:58:12 2026 from 198.51.100.20\nYou are logged in to ${host} as analyst. Type help to see what this practice machine understands.`;

const H_MOVE: SyntaxGroup = {
  group: "Finding your way",
  items: [
    { code: "pwd", note: "Print the folder you are in right now." },
    { code: "ls -la", note: "List everything here, hidden files too, with permissions, owner and size." },
    { code: "cd /var/log", note: "Go to a folder. cd .. goes up one; cd on its own goes home (~)." },
    { code: "cat FILE", note: "Print a file. less, head and tail are gentler on long ones." },
    { code: "man ls", note: "Two plain lines on what a command does." },
  ],
};
const H_PERMS: SyntaxGroup = {
  group: "Who can do what",
  items: [
    { code: "whoami / id", note: "Your account name, its number and its groups." },
    { code: "sudo COMMAND", note: "Run one command as root. Only works for accounts in the sudo group." },
    { code: "-rw-r-----", note: "Owner can read and write, group can read, everyone else nothing (640)." },
    { code: "chmod 640 FILE", note: "Set permissions with numbers: read 4 + write 2 + run 1, for owner, group, others." },
    { code: "chmod o-w FILE", note: "Or with letters: take (-) write (w) away from others (o)." },
    { code: "find /path -perm -o+w", note: "Find files anyone on the machine can change." },
  ],
};
const H_LOGS: SyntaxGroup = {
  group: "Reading logs",
  items: [
    { code: "tail -n 20 FILE", note: "The last 20 lines: the newest entries in a log." },
    { code: "grep \"Failed password\" FILE", note: "Keep only the lines containing those words. Quotes keep the words together." },
    { code: "grep -c WORD FILE", note: "Count the matching lines instead of printing them." },
    { code: "A | B", note: "The pipe: send A's output into B, like a conveyor belt." },
    { code: "awk '{print $11}'", note: "Print the 11th word of every line. cut -d ' ' -f 11 does the same." },
    { code: "sort | uniq -c | sort -nr | head", note: "Count identical lines and rank them, biggest first, top ten." },
  ],
};
const H_PROCS: SyntaxGroup = {
  group: "Processes and services",
  items: [
    { code: "ps aux", note: "Every running process: owner, PID (its number), CPU and memory use, command." },
    { code: "top", note: "The busiest processes first." },
    { code: "sudo ss -tulpn", note: "Every listening port and the program behind it. netstat -tulpn is the older twin." },
    { code: "sudo kill PID", note: "Stop a process by its number. kill -9 PID forces it." },
    { code: "systemctl status NAME", note: "Is a service running, and does it start at boot?" },
    { code: "sudo systemctl stop NAME", note: "Stop it now. disable stops it starting at boot; you usually want both." },
  ],
};
const H_HARDEN: SyntaxGroup = {
  group: "Locking the door",
  items: [
    { code: "apt list --upgradable", note: "Updates waiting to be installed. -security ones are security fixes." },
    { code: "sudo apt update", note: "Fetch the latest list of available versions." },
    { code: "sudo apt upgrade", note: "Install every waiting update." },
    { code: "sudo nano FILE", note: "Edit a settings file. Save, then Exit." },
    { code: "sudo systemctl restart ssh", note: "Make the SSH server re-read its settings." },
    { code: "sha256sum FILE", note: "A file's fingerprint. Compare it with the publisher's published value." },
  ],
};

/* ================================================================ TOPIC 1
 * web01: your first ten minutes. */

const HANDOVER = `Handover from Sam (previous analyst), Friday evening

Welcome to web01, the company's public web server.

- The machine's diary is in /var/log. auth.log records every login
  attempt, and nginx/ holds the website's visitor log. Start there.
- Settings live in /etc. Please do not change anything in there
  without a ticket.
- /tmp is scratch space that anyone can write to. Worth a glance now
  and then, because that is where uninvited things tend to land.
- I never worked as root. Use sudo for the odd command that needs it.

Good luck. Sam
`;

function web01Fs() {
  const fs = baseFs("web01");
  put(fs, "/home/analyst/handover.txt", file(HANDOVER, "analyst", "analyst", 0o644, { mtime: "Dec 18 17:41" }));
  put(fs, "/home/analyst/.selected_editor", file("SELECTED_EDITOR=\"/bin/nano\"\n", "analyst", "analyst", 0o644));
  put(fs, "/var/log/nginx", dir({
    "access.log": file('198.51.100.31 - - [19/Dec/2026:08:41:02 +0000] "GET / HTTP/1.1" 200 612\n192.0.2.44 - - [19/Dec/2026:08:52:19 +0000] "GET /contact HTTP/1.1" 200 1840\n', "www-data", "adm", 0o640),
    "error.log": file("", "www-data", "adm", 0o640),
  }, "root", "adm", 0o755));
  put(fs, "/tmp/sess_8f1c2a", file("cart=2;theme=dark\n", "www-data", "www-data", 0o600));
  return fs;
}

function nginxService(): Service {
  return {
    unit: "nginx.service", aliases: ["nginx"], description: "A high performance web server and a reverse proxy server", unitFile: "/usr/lib/systemd/system/nginx.service",
    active: true, enabled: true, since: "Fri 2026-12-18 22:12:04 GMT; 11h ago", program: "nginx",
    procs: [
      { user: "root", cpu: 0, mem: 0.1, vsz: 55228, rss: 1660, stat: "Ss", command: "nginx: master process /usr/sbin/nginx -g daemon on; master_process on;" },
      { user: "www-data", cpu: 0.1, mem: 0.2, vsz: 55880, rss: 5628, stat: "S", command: "nginx: worker process", parent: 0 },
      { user: "www-data", cpu: 0.1, mem: 0.2, vsz: 55880, rss: 5628, stat: "S", command: "nginx: worker process", parent: 0 },
    ],
    listens: [{ proto: "tcp", addr: "0.0.0.0", port: 80 }, { proto: "tcp", addr: "0.0.0.0", port: 443 }],
  };
}

export const firstTenMinutes: LinuxScenario = {
  id: "m22-first-ten",
  host: "web01",
  welcome: WELCOME("web01"),
  build: () => buildMachine({ host: "web01", fs: web01Fs(), services: [sshService(), cronService(), rsyslogService(), nginxService()] }),
  help: [H_MOVE],
  tasks: [
    {
      id: "pwd",
      text: "Print where you are on the machine.",
      nudge: "There is a three-letter command that prints your working directory.",
      exact: ["pwd"],
      check: ({ ev }) => anyStage(ev, (s) => s.cmd === "pwd" && s.ok),
    },
    {
      id: "ls-la",
      text: "List your home folder, including the hidden files.",
      nudge: "ls lists a folder. Add the flag that shows ALL files (hidden ones start with a dot) and the one for the long form.",
      exact: ["ls -la"],
      check: ({ ev }) => anyStage(ev, (s) => s.cmd === "ls" && s.ok && s.flags.includes("a") && s.targets.includes("/home/analyst")),
    },
    {
      id: "handover",
      text: "Read the note your predecessor left you, handover.txt.",
      nudge: "You are in your home folder, where the note is. cat prints a file to the screen.",
      exact: ["cat handover.txt"],
      check: ({ ev }) => readOk(ev, "/home/analyst/handover.txt"),
    },
    {
      id: "varlog",
      text: "Go to the folder the note mentions, /var/log, and list what is in it.",
      nudge: "Two steps: cd to move into the folder, then ls to list it.",
      exact: ["cd /var/log", "ls"],
      check: ({ ev }) => ev.kind === "cmd" && ev.r.cwdBefore === "/var/log" && anyStage(ev, (s) => s.cmd === "ls" && s.ok && s.targets.includes("/var/log")),
    },
    {
      id: "os",
      text: "Read /etc/os-release to find out which Linux this machine runs.",
      nudge: "It is a short settings file in /etc. Print it with cat, using its full path.",
      exact: ["cat /etc/os-release"],
      check: ({ ev }) => readOk(ev, "/etc/os-release"),
    },
    {
      id: "home",
      text: "Get back to your home folder with one short command.",
      nudge: "cd on its own, with nothing after it, always takes you home. So does cd ~.",
      exact: ["cd"],
      check: ({ ev }) => ev.kind === "cmd" && ev.r.cwdAfter === "/home/analyst" && ev.r.cwdBefore !== "/home/analyst" && anyStage(ev, (s) => s.cmd === "cd" && s.ok),
    },
  ],
};

/* ================================================================ TOPIC 2
 * files01: who is allowed to touch what. */

const SALARIES = `employee_id,name,team,band,salary_gbp
E1041,Ada Brennan,Finance,B3,41200
E1077,Tomasz Wolny,Support,B1,27900
E1102,Priya Nair,Engineering,B4,58300
E1135,Owen Gallagher,Sales,B2,34600
E1189,Mei Lin Ho,Engineering,B3,47750
`;

function files01Fs() {
  const fs = baseFs("files01");
  put(fs, "/srv/payroll", dir({
    "README.txt": file("Payroll exports. Owned by the HR system account. Ask HR before changing anything here.\n", "hr", "payroll", 0o644, { mtime: "Nov 30 10:02" }),
    "budget-2027.xlsx": file("(a spreadsheet)\n", "hr", "payroll", 0o640, { size: 48221, mtime: "Dec 11 16:20" }),
    "salaries.csv": file(SALARIES, "hr", "payroll", 0o666, { mtime: "Dec 18 18:05" }),
  }, "hr", "payroll", 0o755));
  put(fs, "/usr/local/bin", dir({
    "backup-sync.sh": file("#!/bin/bash\n# Nightly copy of /srv to the backup server. Runs as root from cron.\nrsync -a /srv/ backup@192.0.2.60:/backups/files01/\n", "root", "root", 0o777, { mtime: "Oct  2 09:13" }),
    "healthcheck": file("#!/bin/bash\nsystemctl is-active ssh cron rsyslog\n", "root", "root", 0o755, { mtime: "Sep 14 11:40" }),
    "report-gen": file("#!/bin/bash\n# Builds the weekly disk-usage report.\ndf -h > /var/tmp/disk-report.txt\n", "root", "root", 0o755, { mtime: "Sep 14 11:40" }),
    "rotate-logs.sh": file("#!/bin/bash\n# Compress logs older than a week.\nfind /var/log -name '*.log' -mtime +7 -exec gzip {} +\n", "root", "root", 0o755, { mtime: "Sep 14 11:40" }),
  }));
  put(fs, "/etc/cron.d/backup", file("# Run the backup sync every night at 02:00, as root\n0 2 * * * root /usr/local/bin/backup-sync.sh\n"));
  return fs;
}

export const whoTouchesWhat: LinuxScenario = {
  id: "m22-perms",
  host: "files01",
  welcome: WELCOME("files01"),
  build: () => buildMachine({ host: "files01", fs: files01Fs(), services: [sshService(), cronService(), rsyslogService()] }),
  help: [H_PERMS, H_MOVE],
  tasks: [
    {
      id: "who",
      text: "Ask the machine who you are: run whoami, then id.",
      nudge: "Two short commands, one after the other. id also shows the groups you belong to. Look for sudo.",
      exact: ["whoami", "id"],
      check: ({ m, ev }) => ev.kind === "cmd" && ["whoami", "id"].includes(firstWord(ev.r.line)) && m.history.some((h) => firstWord(h) === "whoami") && m.history.some((h) => firstWord(h) === "id"),
    },
    {
      id: "shadow-denied",
      text: "Try to read /etc/shadow as yourself, and watch the machine refuse.",
      nudge: "Use cat on the full path, without sudo. Being refused is the point.",
      exact: ["cat /etc/shadow"],
      check: ({ ev }) => anyStage(ev, (s) => READERS.includes(s.cmd) && !s.sudo && /shadow.*Permission denied/.test(s.err)),
    },
    {
      id: "shadow-sudo",
      text: "Now read /etc/shadow with sudo, and see what the file protects.",
      nudge: "Put sudo in front of the same command. It borrows root for that one command.",
      exact: ["sudo cat /etc/shadow"],
      check: ({ ev }) => readOk(ev, "/etc/shadow", true),
    },
    {
      id: "payroll-ls",
      text: "List /srv/payroll in long form and spot the file everyone can read and change.",
      nudge: "ls with the l flag, on the folder's full path. Read the left-hand column: look for rw in the last group of three.",
      exact: ["ls -l /srv/payroll"],
      check: ({ ev }) => anyStage(ev, (s) => s.cmd === "ls" && s.ok && s.flags.includes("l") && s.targets.includes("/srv/payroll")),
    },
    {
      id: "payroll-fix",
      text: "Fix salaries.csv so only its owner and group can use it (640).",
      nudge: "chmod sets permissions. The file is not yours, so it needs sudo. 6 for the owner (read and write), 4 for the group (read), 0 for everyone else.",
      exact: ["sudo chmod 640 /srv/payroll/salaries.csv"],
      check: ({ m }) => {
        const n = peek(m, "/srv/payroll/salaries.csv");
        return !!n && (n.mode & 0o007) === 0 && (n.mode & 0o600) === 0o600;
      },
    },
    {
      id: "payroll-confirm",
      text: "Confirm the fix by listing the folder in long form again.",
      nudge: "The same ls command as before. The line for salaries.csv should now end in ---.",
      exact: ["ls -l /srv/payroll"],
      check: ({ m, ev }) => {
        const n = peek(m, "/srv/payroll/salaries.csv");
        const fixed = !!n && (n.mode & 0o007) === 0 && (n.mode & 0o600) === 0o600;
        return fixed && anyStage(ev, (s) => s.cmd === "ls" && s.ok && s.flags.includes("l") && s.out.includes("salaries.csv"));
      },
    },
    {
      id: "find-ww",
      text: "Find the one program in /usr/local/bin that everyone on the machine can change.",
      nudge: "find can search by permission: -perm -o+w means 'others can write'. Or list the folder with ls -l and read the last three letters of each line.",
      exact: ["find /usr/local/bin -perm -o+w"],
      check: ({ ev }) => anyStage(ev, (s) => (s.cmd === "find" || (s.cmd === "ls" && s.flags.includes("l"))) && s.ok && s.targets.some((t) => t.startsWith("/usr/local/bin")) && s.out.includes("backup-sync.sh")),
    },
    {
      id: "fix-ww",
      text: "Take the write permission away from everyone else on that file, and leave the rest alone.",
      nudge: "chmod with letters changes just one bit: o for others, minus to take away, w for write. It is root's file, so sudo.",
      exact: ["sudo chmod o-w /usr/local/bin/backup-sync.sh"],
      check: ({ m }) => {
        const n = peek(m, "/usr/local/bin/backup-sync.sh");
        return !!n && (n.mode & 0o002) === 0 && (n.mode & 0o100) !== 0;
      },
    },
  ],
};

/* ================================================================ TOPIC 3
 * web01: one night in auth.log. Generated from a fixed seed, so every
 * render and every test sees the same ~400 lines. */

export const ATTACKER_IP = "203.0.113.45";

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function stamp(secFrom2100: number): string {
  const total = 21 * 3600 + secFrom2100;
  const day = 18 + Math.floor(total / 86400);
  const s = total % 86400;
  const hh = String(Math.floor(s / 3600)).padStart(2, "0");
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `Dec ${day} ${hh}:${mm}:${ss}`;
}

export function buildAuthLog(): string {
  const rnd = mulberry32(20261219);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rnd() * xs.length)];
  const port = () => 32768 + Math.floor(rnd() * 28000);
  const pid = () => 1200 + Math.floor(rnd() * 3000);
  const ev: { t: number; s: string }[] = [];
  const add = (t: number, s: string) => ev.push({ t, s: `${stamp(t)} web01 ${s}` });

  // Hourly housekeeping by cron (21:17 to 08:17).
  for (let h = 0; h < 12; h++) {
    const t = h * 3600 + 17 * 60 + 1;
    const p = pid();
    add(t, `CRON[${p}]: pam_unix(cron:session): session opened for user root(uid=0) by root(uid=0)`);
    add(t + 1, `CRON[${p}]: pam_unix(cron:session): session closed for user root`);
  }

  // The analyst's own evening login, with a key.
  {
    const p = pid();
    add(1810, `sshd[${p}]: Accepted publickey for analyst from 198.51.100.20 port 50412 ssh2: ED25519 SHA256:PRACTICEONLY`);
    add(1810, `sshd[${p}]: pam_unix(sshd:session): session opened for user analyst(uid=1000) by analyst(uid=0)`);
    add(1811, `systemd-logind[540]: New session 12 of user analyst.`);
    add(2950, `sshd[${p}]: pam_unix(sshd:session): session closed for user analyst`);
  }

  // Background noise: the internet knocking all night.
  const noise: [string, number, number][] = [
    ["198.51.100.88", 9, 2400],
    ["192.0.2.150", 6, 9100],
    ["198.51.100.23", 5, 22300],
    ["192.0.2.7", 3, 30500],
    ["203.0.113.9", 2, 35200],
  ];
  for (const [ip, n, start] of noise) {
    let t = start;
    for (let i = 0; i < n; i++) {
      const user = pick(["root", "admin", "deploy", "root", "test"] as const);
      const p = pid();
      add(t, `sshd[${p}]: Failed password for ${user} from ${ip} port ${port()} ssh2`);
      if (i === n - 1) add(t + 1, `sshd[${p}]: Connection closed by authenticating user ${user} ${ip} port ${port()} [preauth]`);
      t += 20 + Math.floor(rnd() * 90);
    }
  }
  // Scanners that connect and leave without trying a password.
  const scanners = ["192.0.2.33", "198.51.100.140", "192.0.2.201", "198.51.100.61", "203.0.113.120", "192.0.2.98", "198.51.100.7", "203.0.113.201", "192.0.2.166", "198.51.100.199", "203.0.113.66", "192.0.2.12"];
  scanners.forEach((ip, i) => {
    const n = 3 + (i % 3);
    for (let k = 0; k < n; k++) {
      const t = 600 + i * 3100 + k * 37 + Math.floor(rnd() * 20);
      add(t, `sshd[${pid()}]: Connection closed by ${ip} port ${port()} [preauth]`);
      if (k === n - 1 && i % 2 === 0) add(t + 2, `sshd[${pid()}]: Received disconnect from ${ip} port ${port()}:11: Bye Bye [preauth]`);
    }
  });

  // The attack: 214 password guesses from one address, then one that works.
  const users = ["root", "root", "root", "admin", "test", "deploy", "root", "admin"] as const;
  let t = 4 * 3600 + 12 * 60 + 4; // 01:12:04
  let p = pid();
  for (let i = 0; i < 214; i++) {
    if (i % 6 === 0) p = pid();
    const user = users[i % users.length];
    if (i % 5 === 0) add(t, `sshd[${p}]: pam_unix(sshd:auth): authentication failure; logname= uid=0 euid=0 tty=ssh ruser= rhost=${ATTACKER_IP}  user=${user}`);
    add(t, `sshd[${p}]: Failed password for ${user} from ${ATTACKER_IP} port ${port()} ssh2`);
    if (i % 6 === 5) add(t + 1, `sshd[${p}]: Disconnecting authenticating user ${user} ${ATTACKER_IP} port ${port()}: Too many authentication failures [preauth]`);
    t += 3 + Math.floor(rnd() * 6);
  }
  t += 4;
  p = pid();
  add(t, `sshd[${p}]: Accepted password for deploy from ${ATTACKER_IP} port 40122 ssh2`);
  add(t, `sshd[${p}]: pam_unix(sshd:session): session opened for user deploy(uid=1001) by deploy(uid=0)`);
  add(t + 1, `systemd-logind[540]: New session 14 of user deploy.`);
  add(t + 95, `sudo:   deploy : TTY=pts/1 ; PWD=/home/deploy ; USER=root ; COMMAND=/usr/bin/bash`);
  add(t + 95, `sudo: pam_unix(sudo:session): session opened for user root(uid=0) by deploy(uid=1001)`);

  // This morning: the analyst logs in.
  {
    const q = pid();
    const tm = 11 * 3600 + 58 * 60 + 12; // 08:58:12
    add(tm, `sshd[${q}]: Accepted publickey for analyst from 198.51.100.20 port 51544 ssh2: ED25519 SHA256:PRACTICEONLY`);
    add(tm, `sshd[${q}]: pam_unix(sshd:session): session opened for user analyst(uid=1000) by analyst(uid=0)`);
    add(tm + 1, `systemd-logind[540]: New session 15 of user analyst.`);
  }

  ev.sort((a, b) => a.t - b.t);
  return ev.map((e) => e.s).join("\n") + "\n";
}

export const AUTH_LOG = buildAuthLog();
const failedLines = AUTH_LOG.split("\n").filter((l) => l.includes("Failed password"));
export const FAILED_TOTAL = failedLines.length;
export const ATTACKER_FAILS = failedLines.filter((l) => l.includes(`from ${ATTACKER_IP} `)).length;

export const readingTheDiary: LinuxScenario = {
  id: "m22-diary",
  host: "web01",
  welcome: WELCOME("web01"),
  build: () => {
    const fs = web01Fs();
    put(fs, "/var/log/auth.log", file(AUTH_LOG, "syslog", "adm", 0o640));
    return buildMachine({ host: "web01", fs, services: [sshService(), cronService(), rsyslogService(), nginxService()] });
  },
  help: [H_LOGS, H_MOVE],
  tasks: [
    {
      id: "tail",
      text: "Show the last 20 lines of the login log, /var/log/auth.log.",
      nudge: "tail shows the end of a file. Tell it how many lines with -n.",
      exact: ["tail -n 20 /var/log/auth.log"],
      check: ({ ev }) => anyStage(ev, (s) => s.cmd === "tail" && s.ok && s.meta.n === 20 && s.targets.includes("/var/log/auth.log")),
    },
    {
      id: "count",
      text: "Count how many failed password attempts the log holds.",
      nudge: "grep keeps the lines that say \"Failed password\" (keep the quotes). Then count them: pipe into wc -l, or use grep -c.",
      exact: [`grep "Failed password" /var/log/auth.log | wc -l`],
      check: ({ ev }) => ev.kind === "cmd" && ev.r.out.trim() === String(FAILED_TOTAL) && anyStage(ev, (s) => s.cmd === "grep"),
    },
    {
      id: "rank",
      text: "Rank the addresses that failed most, with the worst offender at the top.",
      nudge: "Build a conveyor belt: grep the failed lines, pull out the address (it is word 11, so awk '{print $11}'), then sort, count with uniq -c, sort by number biggest first, and keep the top with head.",
      exact: [`grep "Failed password" /var/log/auth.log | awk '{print $11}' | sort | uniq -c | sort -nr | head`],
      check: ({ ev }) => {
        const top = lastOut(ev).split("\n").find((l) => l.trim() !== "") ?? "";
        const r = /^\s*(\d+)\s+(\S+)\s*$/.exec(top);
        return !!r && r[2] === ATTACKER_IP && Number(r[1]) === ATTACKER_FAILS;
      },
    },
    {
      id: "got-in",
      text: "Find out whether that top address ever logged in successfully.",
      nudge: "A successful login says \"Accepted\". Search the log for the address, then pipe that into a second grep for Accepted.",
      exact: [`grep ${ATTACKER_IP} /var/log/auth.log | grep Accepted`],
      check: ({ ev }) => lastOut(ev).includes(`Accepted password for deploy from ${ATTACKER_IP}`),
    },
    {
      id: "which-account",
      text: "Answer: which account did the attacker get into?",
      nudge: "Read the Accepted line: the account name comes straight after the word for.",
      exact: [`grep Accepted /var/log/auth.log`],
      question: {
        prompt: "Which account did the attacker get into?",
        options: ["root", "admin", "deploy", "test", "analyst"],
        answer: 2,
        reasons: [
          "Most of the guesses were against root, but none of them worked. Guessing the most famous account is a habit, not a success.",
          "admin was guessed many times and never accepted. Look for the Accepted line.",
          "Right. \"Accepted password for deploy from 203.0.113.45\", then that account ran sudo. A guessable password on an account with sudo rights is the whole story.",
          "test was tried and refused every time. Only one line from that address says Accepted.",
          "analyst logged in from 198.51.100.20 with a key, both times. That is you, not the attacker.",
        ],
      },
    },
  ],
};

/* ================================================================ TOPIC 4
 * app02: what is running, and who is it talking to. */

export const MALWARE_PID = 4242;

function app02Fs() {
  const fs = baseFs("app02");
  put(fs, "/tmp/.cache", dir({
    kworkerds: file(String.fromCharCode(0x7f) + "ELF (a compiled program; not readable text)\n", "www-data", "www-data", 0o755, { size: 2871104, mtime: "Dec 19 03:41" }),
    ".cfg": file(`{"pool":"203.0.113.77:3333","threads":2}\n`, "www-data", "www-data", 0o644, { mtime: "Dec 19 03:41" }),
  }, "www-data", "www-data", 0o755, { mtime: "Dec 19 03:41" }));
  put(fs, "/srv/app", dir({ "server.js": file("// the company web app\n", "appsvc", "appsvc", 0o644) }, "appsvc", "appsvc", 0o755));
  return fs;
}

function telnetService(): Service {
  return {
    unit: "telnet.service", aliases: ["telnet", "telnetd", "inetutils-telnetd"], description: "Telnet server (plain-text remote login)", unitFile: "/usr/lib/systemd/system/telnet.service",
    active: true, enabled: true, since: "Fri 2026-12-18 22:12:05 GMT; 11h ago", program: "telnetd",
    procs: [{ user: "root", cpu: 0, mem: 0.1, vsz: 6012, rss: 2304, stat: "Ss", command: "/usr/sbin/telnetd -debug 23" }],
    listens: [{ proto: "tcp", addr: "0.0.0.0", port: 23 }],
  };
}
function webappService(): Service {
  return {
    unit: "webapp.service", aliases: ["webapp"], description: "Company web app", unitFile: "/etc/systemd/system/webapp.service",
    active: true, enabled: true, since: "Fri 2026-12-18 22:12:06 GMT; 11h ago", program: "node",
    procs: [{ user: "appsvc", cpu: 1.2, mem: 3.4, vsz: 1021344, rss: 136220, stat: "Ssl", command: "node /srv/app/server.js" }],
    listens: [{ proto: "tcp", addr: "127.0.0.1", port: 3000 }],
  };
}

export const whatIsRunning: LinuxScenario = {
  id: "m22-procs",
  host: "app02",
  welcome: WELCOME("app02"),
  build: () => buildMachine({
    host: "app02",
    fs: app02Fs(),
    services: [sshService(), cronService(), rsyslogService(), nginxService(), webappService(), telnetService()],
    extraProcs: [
      { pid: 2, user: "root", cpu: 0, mem: 0, vsz: 0, rss: 0, tty: "?", stat: "S", start: "Dec18", time: "0:00", command: "[kthreadd]", ppid: 0 },
      { pid: 37, user: "root", cpu: 0, mem: 0, vsz: 0, rss: 0, tty: "?", stat: "I", start: "Dec18", time: "0:01", command: "[kworker/0:1-events]", ppid: 2 },
      { pid: 88, user: "root", cpu: 0, mem: 0, vsz: 0, rss: 0, tty: "?", stat: "I", start: "Dec18", time: "0:00", command: "[kworker/1:2-mm_percpu_wq]", ppid: 2 },
      { pid: MALWARE_PID, user: "www-data", cpu: 97.3, mem: 2.1, vsz: 245760, rss: 86412, tty: "?", stat: "Rl", start: "03:41", time: "323:18", command: "/tmp/.cache/kworkerds -c /tmp/.cache/.cfg", listens: [{ proto: "tcp", addr: "0.0.0.0", port: 4444 }] },
    ],
  }),
  help: [H_PROCS],
  tasks: [
    {
      id: "ps",
      text: "List every running process and find the one using the most processor (%CPU).",
      nudge: "ps with aux lists every process on the machine. Read down the %CPU column. top shows the busiest first.",
      exact: ["ps aux"],
      check: ({ ev }) => anyStage(ev, (s) => (s.cmd === "ps" || s.cmd === "top") && s.ok && s.out.includes("kworkerds")),
    },
    {
      id: "ports",
      text: "Show the listening ports, and which program is behind each one.",
      nudge: "ss with the flags t, u, l, p and n lists the open doors. Without sudo it hides the names of other accounts' programs.",
      exact: ["sudo ss -tulpn"],
      check: ({ ev }) => anyStage(ev, (s) => (s.cmd === "ss" || s.cmd === "netstat") && s.ok && s.flags.includes("l") && String(s.meta.ports ?? "").split(",").includes("4444")),
    },
    {
      id: "kill",
      text: "Stop the suspicious process.",
      nudge: "kill takes the process's number from the PID column. It belongs to www-data, not you, so it needs sudo.",
      exact: [`sudo kill ${MALWARE_PID}`],
      check: ({ m }) => !m.procs.some((p) => p.command.includes("kworkerds")),
    },
    {
      id: "gone",
      text: "Confirm it has gone.",
      nudge: "List the processes again and look for it.",
      exact: ["ps aux"],
      check: ({ m, ev }) => !m.procs.some((p) => p.command.includes("kworkerds")) && anyStage(ev, (s) => (s.cmd === "ps" || s.cmd === "top") && s.ok && (s.cmd === "top" || s.flags !== "") && !s.out.includes("kworkerds")),
    },
    {
      id: "telnet",
      text: "Stop the telnet service and stop it starting again at boot.",
      nudge: "systemctl stop shuts a service down now; systemctl disable stops it coming back after a reboot. You need both, and both need sudo.",
      exact: ["sudo systemctl stop telnet", "sudo systemctl disable telnet"],
      check: ({ m }) => {
        const s = m.services.find((x) => x.unit === "telnet.service");
        return !!s && !s.active && !s.enabled;
      },
    },
    {
      id: "port23",
      text: "Confirm that port 23 is now closed.",
      nudge: "List the listening ports again, the same way as before.",
      exact: ["sudo ss -tulpn"],
      check: ({ m, ev }) => {
        const s = m.services.find((x) => x.unit === "telnet.service");
        return !!s && !s.active && anyStage(ev, (st) => (st.cmd === "ss" || st.cmd === "netstat") && st.ok && st.flags.includes("l") && !String(st.meta.ports ?? "").split(",").includes("23"));
      },
    },
  ],
};

/* ================================================================ TOPIC 5
 * web01: locking the front door. */

export const SSHD_WEAK = `# sshd_config: settings for the SSH server.
# Lines starting with # are comments and are ignored.
# The first value set for a setting is the one that counts.

Port 22
PermitRootLogin yes
PasswordAuthentication yes
PubkeyAuthentication yes
KbdInteractiveAuthentication no
UsePAM yes
X11Forwarding yes
PrintMotd no
`;

/* The value sshd would actually use for a keyword: the first line that sets
 * it, ignoring comments and case, like sshd itself. */
export function sshdSetting(config: string, key: string): string | null {
  for (const raw of config.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const [k, ...v] = line.split(/\s+/);
    if (k.toLowerCase() === key.toLowerCase()) return v.join(" ").toLowerCase();
  }
  return null;
}

export function sshdHardened(m: Machine): boolean {
  const n = peek(m, "/etc/ssh/sshd_config");
  if (!n || n.kind !== "file") return false;
  return sshdSetting(n.content, "PermitRootLogin") === "no" && sshdSetting(n.content, "PasswordAuthentication") === "no";
}

export const TOOL_ARCHIVE = "logwatch-tool 2.4.1 release archive. In real life this is a compressed bundle of program files; on this practice machine it is a stand-in with the same fingerprint every time.\n";

export const lockingTheDoor: LinuxScenario = {
  id: "m22-harden",
  host: "web01",
  welcome: WELCOME("web01"),
  build: () => {
    const fs = web01Fs();
    put(fs, "/etc/ssh/sshd_config", file(SSHD_WEAK, "root", "root", 0o644, { mtime: "Mar 14  2026" }));
    put(fs, "/home/analyst/Downloads", dir({
      "tool.tar.gz": file(TOOL_ARCHIVE, "analyst", "analyst", 0o644, { size: 48213, mtime: "Dec 19 09:02" }),
      SHA256SUMS: file(`${sha256Hex(TOOL_ARCHIVE)}  tool.tar.gz\n`, "analyst", "analyst", 0o644, { mtime: "Dec 19 09:02" }),
    }, "analyst", "analyst", 0o755));
    return buildMachine({
      host: "web01",
      fs,
      services: [sshService(), cronService(), rsyslogService(), nginxService()],
      upgradable: [
        { name: "openssh-client", from: "1:9.6p1-3ubuntu13.4", to: "1:9.6p1-3ubuntu13.5", suite: "noble-security", security: true },
        { name: "openssh-server", from: "1:9.6p1-3ubuntu13.4", to: "1:9.6p1-3ubuntu13.5", suite: "noble-security", security: true },
        { name: "sudo", from: "1.9.15p5-3ubuntu5", to: "1.9.15p5-3ubuntu5.1", suite: "noble-security", security: true },
        { name: "tzdata", from: "2026a-0ubuntu0.24.04", to: "2026b-0ubuntu0.24.04", suite: "noble-updates", security: false },
      ],
    });
  },
  help: [H_HARDEN],
  tasks: [
    {
      id: "list-updates",
      text: "List the updates waiting to be installed.",
      nudge: "apt is the package manager. Ask it to list what is upgradable.",
      exact: ["apt list --upgradable"],
      check: ({ ev }) => anyStage(ev, (s) => s.cmd.startsWith("apt") && s.ok && s.out.includes("openssh-server")),
    },
    {
      id: "install-updates",
      text: "Install them.",
      nudge: "apt upgrade installs everything waiting. Installing software changes the system, so it needs sudo.",
      exact: ["sudo apt upgrade"],
      check: ({ m }) => m.upgradable.length === 0,
    },
    {
      id: "sshd-config",
      text: "Open the SSH server's settings with sudo nano, switch off root login and password login, and save.",
      nudge: "The file is /etc/ssh/sshd_config and belongs to root, so open it with sudo nano. Change two lines from yes to no.",
      exact: ["sudo nano /etc/ssh/sshd_config"],
      editNote: "In the editor, change PermitRootLogin yes to PermitRootLogin no, and PasswordAuthentication yes to PasswordAuthentication no. Then press Save, then Exit.",
      edit: {
        path: "/etc/ssh/sshd_config",
        apply: (c) => c.replace("PermitRootLogin yes", "PermitRootLogin no").replace("PasswordAuthentication yes", "PasswordAuthentication no"),
      },
      check: ({ m }) => sshdHardened(m),
    },
    {
      id: "restart-ssh",
      text: "Restart the SSH service so the new settings take effect.",
      nudge: "systemctl restart, with sudo, on the service called ssh. Do it after saving the file, or it restarts with the old settings.",
      exact: ["sudo systemctl restart ssh"],
      check: ({ m, ev }) => sshdHardened(m) && anyStage(ev, (s) => s.cmd === "systemctl" && s.ok && s.meta.sub === "restart" && s.meta.unit === "ssh.service"),
    },
    {
      id: "checksum",
      text: "Check that ~/Downloads/tool.tar.gz matches the fingerprint the publisher lists in SHA256SUMS.",
      nudge: "sha256sum prints a file's fingerprint. Run it on tool.tar.gz, then cat SHA256SUMS and compare the two long numbers. (sha256sum -c SHA256SUMS compares them for you.)",
      exact: ["cd ~/Downloads", "sha256sum tool.tar.gz", "cat SHA256SUMS"],
      check: ({ ev }) => anyStage(ev, (s) => s.cmd === "sha256sum" && s.ok && s.targets.includes("/home/analyst/Downloads/tool.tar.gz")),
    },
  ],
};

export const LINUX_SCENARIOS = [firstTenMinutes, whoTouchesWhat, readingTheDiary, whatIsRunning, lockingTheDoor];
