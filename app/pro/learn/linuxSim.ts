/* A small, honest Linux practice machine for Cyber Pro Module 22.
 *
 * Pure TypeScript: no React, no randomness at run time, no clock reads. Every
 * scenario builds the same machine on the server and in the browser, so the
 * terminal renders identically on both. The engine never touches anything
 * real: the "machine" is a plain object (a file tree, a process table, the
 * listening sockets, the services and the waiting updates) and each command
 * returns a new copy of it with the change applied.
 *
 * What it models, on purpose:
 *   - a file tree where every file and folder has an owner, a group and an
 *     octal mode, and those permissions are enforced (read, write, and the
 *     execute bit on folders for walking through them);
 *   - one ordinary user (analyst, uid 1000, in the sudo group) who can borrow
 *     root for a single command with sudo;
 *   - the parser a beginner meets first: quotes, pipes, ~, . and .., and
 *     simple * globs. No redirection, no variables, no chaining.
 *
 * Every command also returns a one-line plain-English "what that did", which
 * the lab shows under its output. */

/* ------------------------------------------------------------------ types */

export interface FileNode {
  kind: "file";
  owner: string;
  group: string;
  mode: number;
  content: string;
  /* Shown size for files whose content stands in for something bigger (a
   * program, an archive). Defaults to the content's byte length. */
  size?: number;
  mtime?: string;
}

export interface DirNode {
  kind: "dir";
  owner: string;
  group: string;
  mode: number;
  mtime?: string;
  children: Record<string, VNode>;
}

export type VNode = FileNode | DirNode;

export interface Account {
  name: string;
  uid: number;
  gid: number;
  /* Supplementary groups (by name), besides the primary group. */
  groups: string[];
  home: string;
  shell: string;
  gecos?: string;
}

export interface Proc {
  pid: number;
  ppid: number;
  user: string;
  cpu: number;
  mem: number;
  vsz: number;
  rss: number;
  tty: string;
  stat: string;
  start: string;
  time: string;
  command: string;
  /* The systemd unit this process belongs to, if any. */
  unit?: string;
}

export interface Listener {
  proto: "tcp" | "udp";
  addr: string;
  port: number;
  pid: number;
  program: string;
}

export interface ProcTemplate {
  user: string;
  cpu: number;
  mem: number;
  vsz: number;
  rss: number;
  stat: string;
  command: string;
  /* Index of the parent within the same template list; omitted = pid 1. */
  parent?: number;
}

export interface Service {
  unit: string; // "ssh.service"
  aliases: string[]; // names a learner may type: "ssh", "sshd"
  description: string;
  unitFile: string;
  active: boolean;
  enabled: boolean;
  since: string;
  procs: ProcTemplate[];
  listens: { proto: "tcp" | "udp"; addr: string; port: number }[];
  /* Program name shown against its listening ports (defaults to the first process's name). */
  program?: string;
}

export interface Pkg {
  name: string;
  from: string;
  to: string;
  suite: string;
  security: boolean;
}

export interface Clock {
  /* `date` output, e.g. "Sat Dec 19 09:14:07 GMT 2026" */
  date: string;
  /* ls -l style stamp for things touched "now", e.g. "Dec 19 09:14" */
  stamp: string;
  /* "09:14" for ps START of new processes */
  hhmm: string;
  /* uptime shown by top, e.g. "11:02" */
  up: string;
  /* systemctl style, e.g. "Sat 2026-12-19 09:14:07 GMT" */
  iso: string;
}

export interface Machine {
  host: string;
  user: string;
  accounts: Account[];
  groupIds: Record<string, number>;
  cwd: string;
  oldpwd: string;
  fs: DirNode;
  procs: Proc[];
  listeners: Listener[];
  services: Service[];
  upgradable: Pkg[];
  os: { pretty: string; kernel: string };
  clock: Clock;
  history: string[];
  nextPid: number;
}

/* What one stage of a pipeline did, kept so the lab's task checks can ask
 * plain questions ("did they run ls -l on /srv/payroll?"). */
export interface StageRec {
  cmd: string;
  args: string[];
  sudo: boolean;
  ok: boolean;
  /* The short flags used, letters only ("la" for ls -la). */
  flags: string;
  /* Absolute paths the command acted on (for ls with no path: the cwd). */
  targets: string[];
  out: string;
  err: string;
  /* Anything else a check might want (tail's line count, a unit name). */
  meta: Record<string, string | number | boolean>;
}

export interface NanoOpen {
  path: string; // absolute
  shown: string; // as the learner typed it
  content: string;
  exists: boolean;
  readable: boolean;
  writable: boolean;
  sudo: boolean;
}

export interface RunResult {
  line: string;
  prompt: string;
  out: string;
  err: string;
  explain: string;
  stages: StageRec[];
  cwdBefore: string;
  cwdAfter: string;
  clear?: boolean;
  nano?: NanoOpen;
}

/* ---------------------------------------------------------------- helpers */

const enc = typeof TextEncoder !== "undefined" ? new TextEncoder() : null;
function byteLen(s: string): number {
  return enc ? enc.encode(s).length : s.length;
}

export function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

export function homeOf(m: Machine, user = m.user): string {
  return m.accounts.find((a) => a.name === user)?.home ?? "/";
}

/* The prompt, as bash on Ubuntu prints it: analyst@web01:~$ */
export function promptFor(m: Machine): string {
  const home = homeOf(m);
  let p = m.cwd;
  if (p === home) p = "~";
  else if (p.startsWith(home + "/")) p = "~" + p.slice(home.length);
  return `${m.user}@${m.host}:${p}$`;
}

/* Turn any path the learner types into a clean absolute path. */
export function resolvePath(m: Machine, p: string): string {
  let raw = p;
  if (raw === "~" || raw.startsWith("~/")) raw = homeOf(m) + raw.slice(1);
  if (!raw.startsWith("/")) raw = (m.cwd === "/" ? "" : m.cwd) + "/" + raw;
  const out: string[] = [];
  for (const seg of raw.split("/")) {
    if (seg === "" || seg === ".") continue;
    if (seg === "..") out.pop();
    else out.push(seg);
  }
  return "/" + out.join("/");
}

function dirname(abs: string): string {
  if (abs === "/") return "/";
  const i = abs.lastIndexOf("/");
  return i <= 0 ? "/" : abs.slice(0, i);
}
function basename(abs: string): string {
  if (abs === "/") return "/";
  return abs.slice(abs.lastIndexOf("/") + 1);
}

function account(m: Machine, user: string): Account | undefined {
  return m.accounts.find((a) => a.name === user);
}
function groupName(m: Machine, gid: number): string {
  return Object.keys(m.groupIds).find((g) => m.groupIds[g] === gid) ?? String(gid);
}
function userGroups(m: Machine, user: string): string[] {
  const a = account(m, user);
  if (!a) return [];
  return [groupName(m, a.gid), ...a.groups];
}

type Bit = 4 | 2 | 1;
export function can(m: Machine, user: string, node: VNode, bit: Bit): boolean {
  if (user === "root") {
    if (bit !== 1 || node.kind === "dir") return true;
    return (node.mode & 0o111) !== 0;
  }
  if (node.owner === user) return ((node.mode >> 6) & bit) !== 0;
  if (userGroups(m, user).includes(node.group)) return ((node.mode >> 3) & bit) !== 0;
  return (node.mode & bit) !== 0;
}

type Lookup = { node: VNode; err?: undefined } | { node?: undefined; err: "ENOENT" | "EACCES" | "ENOTDIR" };

/* Walk to an absolute path as `user`, enforcing the execute ("search") bit on
 * every folder on the way, the way the kernel does. */
export function lookup(m: Machine, user: string, abs: string): Lookup {
  let cur: VNode = m.fs;
  if (abs === "/") return { node: cur };
  const parts = abs.split("/").filter(Boolean);
  for (const part of parts) {
    if (cur.kind !== "dir") return { err: "ENOTDIR" };
    if (!can(m, user, cur, 1)) return { err: "EACCES" };
    const next: VNode | undefined = cur.children[part];
    if (!next) return { err: "ENOENT" };
    cur = next;
  }
  return { node: cur };
}

/* Read a node without any permission checks (for task checks and tests). */
export function peek(m: Machine, abs: string): VNode | undefined {
  return lookup({ ...m, user: "root" }, "root", abs).node;
}

export function sizeOf(n: VNode): number {
  if (n.kind === "dir") return 4096;
  return n.size ?? byteLen(n.content);
}

export function modeString(n: Pick<VNode, "kind" | "mode">): string {
  const t = n.kind === "dir" ? "d" : "-";
  const m = n.mode;
  const trip = (shift: number, special: boolean, ch: string) => {
    const r = (m >> shift) & 4 ? "r" : "-";
    const w = (m >> shift) & 2 ? "w" : "-";
    const xOn = ((m >> shift) & 1) !== 0;
    const x = special ? (xOn ? ch : ch.toUpperCase()) : xOn ? "x" : "-";
    return r + w + x;
  };
  return t + trip(6, (m & 0o4000) !== 0, "s") + trip(3, (m & 0o2000) !== 0, "s") + trip(0, (m & 0o1000) !== 0, "t");
}

export function octal(mode: number): string {
  const s = (mode & 0o7777).toString(8);
  return mode & 0o7000 ? s.padStart(4, "0") : s.padStart(3, "0");
}

/* Plain English for a mode, e.g. "the owner can read and change it, the
 * group can read it, and everyone else can do nothing with it". */
export function describeMode(mode: number, isDir = false): string {
  const verbs = (bits: number) => {
    const v: string[] = [];
    if (bits & 4) v.push(isDir ? "list it" : "read it");
    if (bits & 2) v.push(isDir ? "add or delete files in it" : "change it");
    if (bits & 1) v.push(isDir ? "go into it" : "run it");
    if (v.length === 0) return "do nothing with it";
    if (v.length === 1) return v[0];
    return v.slice(0, -1).join(", ") + " and " + v[v.length - 1];
  };
  return `the owner can ${verbs((mode >> 6) & 7)}, the group can ${verbs((mode >> 3) & 7)}, and everyone else can ${verbs(mode & 7)}`;
}

function human(n: number): string {
  if (n < 1024) return String(n);
  const units = ["K", "M", "G"];
  let v = n;
  let u = -1;
  do {
    v /= 1024;
    u++;
  } while (v >= 1024 && u < units.length - 1);
  if (v < 10) return (Math.ceil(v * 10) / 10).toFixed(1) + units[u];
  return Math.ceil(v) + units[u];
}

function globToRegExp(glob: string): RegExp {
  let s = "^";
  for (const c of glob) {
    if (c === "*") s += ".*";
    else if (c === "?") s += ".";
    else s += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(s + "$");
}

function sortKey(name: string): string {
  return name.replace(/^\.+/, "").toLowerCase();
}
function byName(a: string, b: string): number {
  const ka = sortKey(a);
  const kb = sortKey(b);
  return ka < kb ? -1 : ka > kb ? 1 : a < b ? -1 : a > b ? 1 : 0;
}

function lines(text: string): string[] {
  if (text === "") return [];
  const l = text.split("\n");
  if (l[l.length - 1] === "") l.pop();
  return l;
}
function joinLines(l: string[]): string {
  return l.length ? l.join("\n") + "\n" : "";
}

/* ------------------------------------------------------------------ SHA-256
 * A small synchronous SHA-256 so sha256sum gives the same real fingerprint on
 * the server and in the browser. */

const K256 = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

export function sha256Hex(text: string): string {
  const bytes = enc ? enc.encode(text) : Uint8Array.from(text, (c) => c.charCodeAt(0) & 0xff);
  const bitLen = bytes.length * 8;
  const total = ((bytes.length + 9 + 63) >> 6) << 6;
  const buf = new Uint8Array(total);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(total - 4, bitLen >>> 0);
  view.setUint32(total - 8, Math.floor(bitLen / 0x100000000));
  const h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const w = new Array<number>(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < total; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + K256[i] + w[i]) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      hh = g;
      g = f;
      f = e;
      e = (d + t1) | 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) | 0;
    }
    h[0] = (h[0] + a) | 0;
    h[1] = (h[1] + b) | 0;
    h[2] = (h[2] + c) | 0;
    h[3] = (h[3] + d) | 0;
    h[4] = (h[4] + e) | 0;
    h[5] = (h[5] + f) | 0;
    h[6] = (h[6] + g) | 0;
    h[7] = (h[7] + hh) | 0;
  }
  return h.map((x) => (x >>> 0).toString(16).padStart(8, "0")).join("");
}

/* ------------------------------------------------------------------ parser */

export interface Token {
  v: string;
  /* true when part of the word was quoted (quoted words are never globbed) */
  quoted: boolean;
}

export type Parsed = { ok: true; pipeline: Token[][] } | { ok: false; message: string };

/* Split a command line into pipeline stages of words. Handles single and
 * double quotes, backslash escapes outside single quotes, and |. Anything we
 * deliberately do not model (redirects, chaining, substitution) is refused
 * with a plain sentence rather than half-working. */
export function parseLine(line: string): Parsed {
  const stages: Token[][] = [[]];
  let cur = "";
  let inWord = false;
  let quoted = false;
  let q: "'" | '"' | null = null;
  const push = () => {
    if (inWord) stages[stages.length - 1].push({ v: cur, quoted });
    cur = "";
    inWord = false;
    quoted = false;
  };
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q === "'") {
      if (c === "'") q = null;
      else cur += c;
      continue;
    }
    if (q === '"') {
      if (c === '"') q = null;
      else if (c === "\\" && i + 1 < line.length && '"\\$`'.includes(line[i + 1])) cur += line[++i];
      else cur += c;
      continue;
    }
    if (c === "'" || c === '"') {
      q = c;
      inWord = true;
      quoted = true;
      continue;
    }
    if (c === "\\") {
      if (i + 1 < line.length) cur += line[++i];
      inWord = true;
      quoted = true;
      continue;
    }
    if (c === " " || c === "\t") {
      push();
      continue;
    }
    if (c === "|") {
      if (line[i + 1] === "|") return { ok: false, message: "This practice machine runs one command, or one pipeline joined with |, at a time. Type the commands one by one." };
      push();
      stages.push([]);
      continue;
    }
    if (c === ">" || c === "<") return { ok: false, message: "Saving output to a file (> and <) is not part of this practice machine. The output simply prints below." };
    if (c === ";" || c === "&") return { ok: false, message: "This practice machine runs one command, or one pipeline joined with |, at a time. Type the commands one by one." };
    if (c === "`" || (c === "$" && line[i + 1] === "(")) return { ok: false, message: "Running a command inside another command is not part of this practice machine." };
    cur += c;
    inWord = true;
  }
  if (q) return { ok: false, message: `There is an opening ${q} with no closing ${q}. Close the quote and try again.` };
  push();
  if (stages.length > 1 && stages.some((s) => s.length === 0)) return { ok: false, message: "bash: syntax error near unexpected token `|'" };
  return { ok: true, pipeline: stages };
}

/* Expand an unquoted word containing * against the file tree (last path
 * segment only, which is all a beginner needs: *.log, /var/log/*). */
function expandGlob(m: Machine, t: Token): string[] {
  if (t.quoted || !/[*?]/.test(t.v)) return [t.v];
  const slash = t.v.lastIndexOf("/");
  const dirPart = slash >= 0 ? t.v.slice(0, slash + 1) : "";
  const pat = slash >= 0 ? t.v.slice(slash + 1) : t.v;
  if (/[*?]/.test(dirPart)) return [t.v];
  const dirAbs = resolvePath(m, dirPart || ".");
  const d = lookup(m, m.user, dirAbs);
  if (!d.node || d.node.kind !== "dir" || !can(m, m.user, d.node, 4)) return [t.v];
  const re = globToRegExp(pat);
  const hits = Object.keys(d.node.children)
    .filter((n) => (pat.startsWith(".") || !n.startsWith(".")) && re.test(n))
    .sort(byName);
  return hits.length ? hits.map((n) => dirPart + n) : [t.v];
}

/* ---------------------------------------------------------------- commands */

interface Ctx {
  m: Machine;
  sudo: boolean;
  user: string; // effective user ("root" under sudo)
  stdin: string | null;
}

interface Out {
  out?: string;
  err?: string;
  ok?: boolean;
  explain: string;
  /* A shorter explanation used when this command is one link in a pipe. */
  short?: string;
  flags?: string;
  targets?: string[];
  meta?: Record<string, string | number | boolean>;
  clear?: boolean;
  nano?: NanoOpen;
}

type Impl = (ctx: Ctx, args: string[]) => Out;

/* Split short flags off the front of args: "-la" -> "la". Stops at "--" or
 * the first non-flag. Returns the first letter not in `allowed` as `bad`. */
function shortFlags(args: string[], allowed: string): { flags: string; rest: string[]; bad?: string } {
  let flags = "";
  const rest: string[] = [];
  let done = false;
  for (const a of args) {
    if (!done && a === "--") {
      done = true;
      continue;
    }
    if (!done && a.length > 1 && a.startsWith("-") && !a.startsWith("--")) {
      for (const ch of a.slice(1)) {
        if (!allowed.includes(ch)) return { flags, rest, bad: ch };
        if (!flags.includes(ch)) flags += ch;
      }
      continue;
    }
    if (!done && a.startsWith("--")) return { flags, rest, bad: a };
    rest.push(a);
  }
  return { flags, rest };
}

function badOption(cmd: string, bad: string): Out {
  const what = bad.startsWith("--") ? `unrecognized option '${bad}'` : `invalid option -- '${bad}'`;
  return { err: `${cmd}: ${what}\nTry '${cmd} --help' for more information.`, ok: false, explain: `${cmd} does not understand that option on this practice machine. Type man ${cmd} for the ones it does.` };
}

function denyExplain(what: string): string {
  return `You do not have permission to ${what}. On a real server that is the system protecting itself. If your job allows it, the same command with sudo in front borrows root for that one command.`;
}

function errFor(cmd: string, shown: string, e: "ENOENT" | "EACCES" | "ENOTDIR", verb = "cannot access"): string {
  const msg = e === "ENOENT" ? "No such file or directory" : e === "EACCES" ? "Permission denied" : "Not a directory";
  return verb ? `${cmd}: ${verb} '${shown}': ${msg}` : `${cmd}: ${shown}: ${msg}`;
}

/* Read a file's text as ctx.user, or an error line in the given command's
 * style (cat style: "cat: x: No such file or directory"). */
function readFile(ctx: Ctx, cmd: string, shown: string): { text?: string; abs: string; err?: string; denied?: boolean } {
  const abs = resolvePath(ctx.m, shown);
  const r = lookup(ctx.m, ctx.user, abs);
  if (r.err) return { abs, err: errFor(cmd, shown, r.err, ""), denied: r.err === "EACCES" };
  if (r.node.kind === "dir") return { abs, err: `${cmd}: ${shown}: Is a directory` };
  if (!can(ctx.m, ctx.user, r.node, 4)) return { abs, err: `${cmd}: ${shown}: Permission denied`, denied: true };
  return { abs, text: r.node.content };
}

/* ls */
function lsLong(m: Machine, name: string, n: VNode, h: boolean): string {
  const links = n.kind === "dir" ? 2 + Object.values(n.children).filter((c) => c.kind === "dir").length : 1;
  const size = sizeOf(n);
  return [modeString(n), String(links), n.owner.padEnd(8), n.group.padEnd(8), (h ? human(size) : String(size)).padStart(h ? 5 : 6), n.mtime ?? m.clock.stamp, name].join(" ");
}

const ls: Impl = (ctx, args) => {
  const f = shortFlags(args, "lahtrS1d");
  if (f.bad) return badOption("ls", f.bad);
  const long = f.flags.includes("l");
  const all = f.flags.includes("a");
  const h = f.flags.includes("h");
  const shownPaths = f.rest.length ? f.rest : ["."];
  const errs: string[] = [];
  const blocks: string[] = [];
  const targets: string[] = [];
  let denied = false;
  const files: { shown: string; node: VNode }[] = [];
  const dirs: { shown: string; abs: string; node: DirNode }[] = [];
  for (const p of shownPaths) {
    const abs = resolvePath(ctx.m, p);
    const r = lookup(ctx.m, ctx.user, abs);
    if (r.err) {
      errs.push(errFor("ls", p, r.err));
      if (r.err === "EACCES") denied = true;
      continue;
    }
    if (r.node.kind === "file" || f.flags.includes("d")) files.push({ shown: p, node: r.node });
    else dirs.push({ shown: p, abs, node: r.node });
    targets.push(abs);
  }
  if (files.length) blocks.push(long ? files.map((x) => lsLong(ctx.m, x.shown, x.node, h)).join("\n") : files.map((x) => x.shown).join("  "));
  for (const d of dirs) {
    if (!can(ctx.m, ctx.user, d.node, 4)) {
      errs.push(`ls: cannot open directory '${d.shown}': Permission denied`);
      denied = true;
      continue;
    }
    let names = Object.keys(d.node.children).filter((n) => all || !n.startsWith("."));
    names.sort(byName);
    // -t keeps name order (the practice clock makes most times equal); -S sorts by size.
    if (f.flags.includes("S")) names = [...names].sort((a, b) => sizeOf(d.node.children[b]) - sizeOf(d.node.children[a]));
    if (f.flags.includes("r")) names.reverse();
    const entries: { name: string; node: VNode }[] = names.map((n) => ({ name: n, node: d.node.children[n] }));
    if (all) {
      const parent = lookup(ctx.m, "root", dirname(d.abs)).node ?? d.node;
      entries.unshift({ name: "..", node: parent }, { name: ".", node: d.node });
      entries.sort((a, b) => (a.name === "." ? -1 : b.name === "." ? 1 : 0));
    }
    let body: string;
    if (long) {
      const blocksK = entries.reduce((s, e) => s + Math.ceil(sizeOf(e.node) / 4096) * 4, 0);
      body = [`total ${h ? human(blocksK * 1024) : blocksK}`, ...entries.map((e) => lsLong(ctx.m, e.name, e.node, h))].join("\n");
    } else {
      body = entries.map((e) => e.name).join("  ");
    }
    const head = dirs.length + files.length > 1 ? `${d.shown}:\n` : "";
    if (body) blocks.push(head + body);
    else if (head) blocks.push(head.trimEnd());
  }
  const out = blocks.length ? blocks.join("\n\n") + "\n" : "";
  const where = shownPaths.length === 1 && shownPaths[0] === "." ? "this folder" : shownPaths.join(", ");
  let explain: string;
  if (denied && !out) explain = denyExplain("look inside that folder");
  else if (errs.length && !out) explain = "ls could not find that. Check the spelling, or use pwd and ls to see where you are.";
  else {
    explain = `ls listed what is in ${where}.`;
    if (long && all) explain = `ls -la listed everything in ${where}, hidden files included (names starting with a dot), in long form: permissions, owner, group, size and date for each.`;
    else if (long) explain = `ls -l listed ${where} in long form: for each entry, its permissions, owner, group, size and last change.${h ? " -h shows sizes as K and M instead of bytes." : ""}`;
    else if (all) explain = `ls -a listed everything in ${where}, including hidden files whose names start with a dot. . means this folder and .. means the one above.`;
  }
  return { out, err: errs.join("\n"), ok: errs.length === 0, explain, flags: f.flags, targets };
};

const pwd: Impl = (ctx, args) => {
  if (args.length && args[0].startsWith("-") && !/^-[LP]$/.test(args[0])) return badOption("pwd", args[0].slice(1, 2));
  return { out: ctx.m.cwd + "\n", explain: "pwd (print working directory) printed the folder you are standing in. Everything you do with a short path happens here." };
};

const cd: Impl = (ctx, args) => {
  if (ctx.sudo) return { err: "sudo: cd: command not found", ok: false, explain: "cd is built into the shell itself, so sudo cannot run it. To look inside a protected folder, use sudo ls on it instead." };
  if (args.length > 1) return { err: "bash: cd: too many arguments", ok: false, explain: "cd takes one folder. If the name has a space in it, put it in quotes." };
  const m = ctx.m;
  let target = args[0] ?? "~";
  if (target === "-") target = m.oldpwd;
  const abs = resolvePath(m, target);
  const r = lookup(m, m.user, abs);
  if (r.err) return { err: `bash: cd: ${args[0] ?? target}: ${r.err === "ENOENT" ? "No such file or directory" : r.err === "EACCES" ? "Permission denied" : "Not a directory"}`, ok: false, explain: r.err === "EACCES" ? denyExplain("go into that folder") : "cd could not go there. Check the spelling, or use ls to see what folders exist here." };
  if (r.node.kind !== "dir") return { err: `bash: cd: ${args[0]}: Not a directory`, ok: false, explain: "That is a file, not a folder. You can read a file with cat, but you can only cd into folders." };
  if (!can(m, m.user, r.node, 1)) return { err: `bash: cd: ${args[0]}: Permission denied`, ok: false, explain: denyExplain("go into that folder") };
  const before = m.cwd;
  m.oldpwd = before;
  m.cwd = abs;
  const home = homeOf(m);
  let explain = `cd moved you into ${abs}. The prompt now shows where you are.`;
  if (abs === home && args.length === 0) explain = "cd on its own took you straight back to your home folder, shown as ~ in the prompt.";
  else if (abs === home) explain = "cd took you back to your home folder, shown as ~ in the prompt.";
  else if (args[0] === "..") explain = `cd .. moved you up one level, into ${abs}.`;
  return { explain, targets: [abs] };
};

function catLike(cmd: "cat" | "less" | "more"): Impl {
  return (ctx, args) => {
    const f = shortFlags(args, cmd === "cat" ? "n" : "NS");
    if (f.bad) return badOption(cmd, f.bad);
    if (f.rest.length === 0) {
      if (ctx.stdin === null) return { err: `${cmd}: missing file name. Try ${cmd} FILE.`, ok: false, explain: `${cmd} needs the name of a file to show.` };
      return { out: ctx.stdin, explain: `${cmd} passed along the text it was given.` };
    }
    let out = "";
    const errs: string[] = [];
    const targets: string[] = [];
    let denied = false;
    for (const p of f.rest) {
      const r = readFile(ctx, cmd, p);
      if (r.err) {
        errs.push(r.err);
        if (r.denied) denied = true;
        continue;
      }
      out += r.text ?? "";
      targets.push(r.abs);
    }
    if (f.flags.includes("n")) out = joinLines(lines(out).map((l, i) => `${String(i + 1).padStart(6)}\t${l}`));
    const name = f.rest.join(" and ");
    let explain = `${cmd} printed the contents of ${name} to the screen. Nothing was changed.`;
    if (cmd === "less") explain = `less shows a file one screen at a time on a real machine (q quits). Here it simply prints ${name}.`;
    if (denied && !out) explain = denyExplain(`read ${name}`);
    else if (errs.length && !out) explain = `${cmd} could not open that. Check the spelling, or run ls to see the exact file names here.`;
    else if (ctx.sudo) explain = `sudo borrowed root's permissions for this one command, so ${cmd} could read ${name}.`;
    return { out, err: errs.join("\n"), ok: errs.length === 0, explain, flags: f.flags, targets };
  };
}

function headTail(cmd: "head" | "tail"): Impl {
  return (ctx, args) => {
    let n = 10;
    const files: string[] = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === "-n") {
        const v = args[++i];
        if (!v || !/^\d+$/.test(v)) return { err: `${cmd}: invalid number of lines: '${v ?? ""}'`, ok: false, explain: `${cmd} -n needs a number after it, like ${cmd} -n 20 FILE.` };
        n = Number(v);
      } else if (/^-n\d+$/.test(a)) n = Number(a.slice(2));
      else if (/^-\d+$/.test(a)) n = Number(a.slice(1));
      else if (a === "-f" && cmd === "tail") return { err: "tail: -f keeps watching a file for new lines, which this practice machine cannot do. Try tail -n 20 FILE.", ok: false, explain: "tail -f follows a log live on a real server. This practice machine shows a fixed snapshot instead." };
      else if (a.startsWith("-") && a.length > 1) return badOption(cmd, a.startsWith("--") ? a : a.slice(1, 2));
      else files.push(a);
    }
    const pick = (t: string) => {
      const l = lines(t);
      return joinLines(cmd === "head" ? l.slice(0, n) : l.slice(Math.max(0, l.length - n)));
    };
    const word = cmd === "head" ? "first" : "last";
    if (files.length === 0) {
      if (ctx.stdin === null) return { err: `${cmd}: missing file name. Try ${cmd} -n 20 FILE.`, ok: false, explain: `${cmd} needs a file, or text piped into it.` };
      return { out: pick(ctx.stdin), explain: `${cmd} kept only the ${word} ${n} lines of what it was given.`, short: `${cmd} kept the ${word} ${n}.`, meta: { n } };
    }
    let out = "";
    const errs: string[] = [];
    const targets: string[] = [];
    let denied = false;
    for (const p of files) {
      const r = readFile(ctx, cmd, p);
      if (r.err) {
        errs.push(r.err.replace(`${cmd}: ${p}:`, `${cmd}: cannot open '${p}' for reading:`));
        if (r.denied) denied = true;
        continue;
      }
      if (files.length > 1) out += `${out ? "\n" : ""}==> ${p} <==\n`;
      out += pick(r.text ?? "");
      targets.push(r.abs);
    }
    let explain = `${cmd} showed the ${word} ${n} lines of ${files.join(", ")}. ${cmd === "tail" ? "The newest entries in a log are at the bottom, so tail is how you see what just happened." : "Handy for a quick look at the start of a long file."}`;
    if (denied && !out) explain = denyExplain(`read ${files.join(", ")}`);
    else if (errs.length && !out) explain = `${cmd} could not open that. Check the spelling with ls.`;
    return { out, err: errs.join("\n"), ok: errs.length === 0, explain, targets, meta: { n } };
  };
}

/* grep's default patterns are "basic" regular expressions, where + ? | ( ) {
 * } are ordinary characters unless escaped. Translate to a JavaScript one. */
function breToJs(p: string): string {
  let s = "";
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    if (c === "\\" && i + 1 < p.length) {
      const n = p[i + 1];
      if ("+?|(){}".includes(n)) s += n;
      else s += "\\" + n;
      i++;
    } else if ("+?|(){}".includes(c)) s += "\\" + c;
    else s += c;
  }
  return s;
}

const grep: Impl = (ctx, args) => {
  const f = shortFlags(args, "ivcnEFwh");
  if (f.bad) return badOption("grep", f.bad);
  const [pattern, ...files] = f.rest;
  if (pattern === undefined) return { err: "Usage: grep [OPTION]... PATTERNS [FILE]...\nTry 'grep --help' for more information.", ok: false, explain: "grep needs something to search for, then a file to search in: grep WORD FILE." };
  let re: RegExp;
  try {
    let src = f.flags.includes("F") ? pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : f.flags.includes("E") ? pattern : breToJs(pattern);
    if (f.flags.includes("w")) src = `(^|[^A-Za-z0-9_])(${src})($|[^A-Za-z0-9_])`;
    re = new RegExp(src, f.flags.includes("i") ? "i" : "");
  } catch {
    return { err: "grep: Invalid regular expression", ok: false, explain: "grep read your search as a pattern and could not make sense of it. Put plain words in quotes." };
  }
  const inv = f.flags.includes("v");
  const sources: { name: string; text: string; abs?: string }[] = [];
  const errs: string[] = [];
  let denied = false;
  if (files.length === 0) {
    if (ctx.stdin === null) return { err: "grep: no file given. Try grep PATTERN FILE, or pipe text into it.", ok: false, explain: "grep needs a file to search, or text piped into it with |." };
    sources.push({ name: "(standard input)", text: ctx.stdin });
  } else {
    for (const p of files) {
      const r = readFile(ctx, "grep", p);
      if (r.err) {
        errs.push(r.err);
        if (r.denied) denied = true;
      } else sources.push({ name: p, text: r.text ?? "", abs: r.abs });
    }
  }
  const multi = sources.length > 1;
  const outL: string[] = [];
  let total = 0;
  for (const s of sources) {
    const l = lines(s.text);
    let count = 0;
    l.forEach((line, i) => {
      if (re.test(line) !== inv) {
        count++;
        if (!f.flags.includes("c")) outL.push(`${multi && !f.flags.includes("h") ? s.name + ":" : ""}${f.flags.includes("n") ? i + 1 + ":" : ""}${line}`);
      }
    });
    total += count;
    if (f.flags.includes("c")) outL.push(`${multi ? s.name + ":" : ""}${count}`);
  }
  const where = files.length ? files.join(", ") : "the text piped into it";
  let explain = `grep searched ${where} and kept only the lines ${inv ? "that do NOT contain" : "containing"} "${pattern}"${f.flags.includes("i") ? ", ignoring upper and lower case" : ""}.`;
  if (f.flags.includes("c")) explain = `grep -c counted the lines in ${where} ${inv ? "that do NOT contain" : "containing"} "${pattern}" instead of printing them.`;
  if (f.flags.includes("n")) explain += " -n put each line's number in front.";
  if (!f.flags.includes("c") && total === 0 && sources.length) explain = `grep found no lines ${inv ? "without" : "containing"} "${pattern}" in ${where}. No output means no match.`;
  if (denied && sources.length === 0) explain = denyExplain(`read ${files.join(", ")}`);
  const short = f.flags.includes("c") ? `grep -c counted the lines ${inv ? "without" : "with"} "${pattern}".` : `grep kept the lines ${inv ? "without" : "with"} "${pattern}".`;
  return { out: joinLines(outL), err: errs.join("\n"), ok: errs.length === 0, explain, short, flags: f.flags, targets: sources.map((s) => s.abs).filter((x): x is string => !!x), meta: { pattern, matches: total } };
};

function stdinOrFiles(ctx: Ctx, cmd: string, files: string[]): { text: string; errs: string[]; denied: boolean; targets: string[] } | { usage: Out } {
  if (files.length === 0) {
    if (ctx.stdin === null) return { usage: { err: `${cmd}: missing file name.`, ok: false, explain: `${cmd} needs a file, or text piped into it with |.` } };
    return { text: ctx.stdin, errs: [], denied: false, targets: [] };
  }
  let text = "";
  const errs: string[] = [];
  const targets: string[] = [];
  let denied = false;
  for (const p of files) {
    const r = readFile(ctx, cmd, p);
    if (r.err) {
      errs.push(r.err);
      if (r.denied) denied = true;
    } else {
      text += r.text ?? "";
      targets.push(r.abs);
    }
  }
  return { text, errs, denied, targets };
}

const wc: Impl = (ctx, args) => {
  const f = shortFlags(args, "lwc");
  if (f.bad) return badOption("wc", f.bad);
  const src = stdinOrFiles(ctx, "wc", f.rest);
  if ("usage" in src) return src.usage;
  if (src.denied && !src.targets.length) return { err: src.errs.join("\n"), ok: false, explain: denyExplain(`read ${f.rest.join(", ")}`) };
  const nl = (src.text.match(/\n/g) ?? []).length;
  const words = src.text.split(/\s+/).filter(Boolean).length;
  const bytes = byteLen(src.text);
  const name = f.rest.length ? " " + f.rest.join(" ") : "";
  const flags = f.flags || "lwc";
  const parts: string[] = [];
  if (flags.includes("l")) parts.push(String(nl));
  if (flags.includes("w")) parts.push(String(words));
  if (flags.includes("c")) parts.push(String(bytes));
  const out = (f.flags ? parts.join(" ") : parts.map((p) => p.padStart(7)).join(" ").trimStart()) + name + "\n";
  const explain = f.flags === "l" ? `wc -l counted the lines${f.rest.length ? " in " + f.rest.join(", ") : " it was given"}: ${nl}. Counting is often the first question an analyst asks.` : `wc counted lines, words and bytes${f.rest.length ? " in " + f.rest.join(", ") : ""}.`;
  return { out, err: src.errs.join("\n"), ok: src.errs.length === 0, explain, short: "wc -l counted them.", flags: f.flags, targets: src.targets };
};

function leadingNumber(s: string): number {
  const m = /^\s*(-?\d+(\.\d+)?)/.exec(s);
  return m ? Number(m[1]) : 0;
}

const sortCmd: Impl = (ctx, args) => {
  const f = shortFlags(args, "nru");
  if (f.bad) return badOption("sort", f.bad);
  const src = stdinOrFiles(ctx, "sort", f.rest);
  if ("usage" in src) return src.usage;
  let l = lines(src.text);
  const cmpStr = (a: string, b: string) => {
    const ka = a.toLowerCase().replace(/[^a-z0-9]/g, "");
    const kb = b.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (ka !== kb) return ka < kb ? -1 : 1;
    return a < b ? -1 : a > b ? 1 : 0;
  };
  l = [...l].sort((a, b) => {
    if (f.flags.includes("n")) {
      const d = leadingNumber(a) - leadingNumber(b);
      if (d !== 0) return d;
    }
    return cmpStr(a, b);
  });
  if (f.flags.includes("r")) l.reverse();
  if (f.flags.includes("u")) l = l.filter((x, i) => i === 0 || x !== l[i - 1]);
  const how = f.flags.includes("n") ? (f.flags.includes("r") ? "by number, biggest first" : "by number, smallest first") : f.flags.includes("r") ? "in reverse alphabetical order" : "into alphabetical order";
  const explain = `sort put the lines ${how}.${!f.flags.includes("n") ? " Sorting first puts identical lines next to each other, which is what uniq needs." : ""}`;
  return { out: joinLines(l), err: src.errs.join("\n"), ok: src.errs.length === 0, explain, short: f.flags.includes("n") ? `sort -${f.flags} ranked them ${how}.` : "sort lined up identical lines next to each other.", flags: f.flags, targets: src.targets };
};

const uniq: Impl = (ctx, args) => {
  const f = shortFlags(args, "cd");
  if (f.bad) return badOption("uniq", f.bad);
  const src = stdinOrFiles(ctx, "uniq", f.rest);
  if ("usage" in src) return src.usage;
  const l = lines(src.text);
  const groups: { line: string; n: number }[] = [];
  for (const x of l) {
    const g = groups[groups.length - 1];
    if (g && g.line === x) g.n++;
    else groups.push({ line: x, n: 1 });
  }
  const keep = f.flags.includes("d") ? groups.filter((g) => g.n > 1) : groups;
  const out = joinLines(keep.map((g) => (f.flags.includes("c") ? `${String(g.n).padStart(7)} ${g.line}` : g.line)));
  const explain = f.flags.includes("c") ? "uniq -c squashed each run of identical lines into one and put how many there were in front. It only spots repeats that sit next to each other, which is why sort comes first." : "uniq squashed each run of identical lines into one. It only spots repeats that sit next to each other, so sort first.";
  return { out, err: src.errs.join("\n"), ok: src.errs.length === 0, explain, short: f.flags.includes("c") ? "uniq -c squashed each run of repeats into one line with a count in front." : "uniq squashed the repeats.", flags: f.flags, targets: src.targets };
};

function parseFieldList(spec: string): number[] | null {
  const out: number[] = [];
  for (const part of spec.split(",")) {
    const r = /^(\d+)(-(\d+))?$/.exec(part);
    if (!r) return null;
    const a = Number(r[1]);
    const b = r[3] ? Number(r[3]) : a;
    if (a < 1 || b < a) return null;
    for (let i = a; i <= b; i++) out.push(i);
  }
  return out;
}

const cut: Impl = (ctx, args) => {
  let delim = "\t";
  let fields: number[] | null = null;
  const files: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "-d") delim = args[++i] ?? "";
    else if (a.startsWith("-d")) delim = a.slice(2);
    else if (a === "-f") fields = parseFieldList(args[++i] ?? "");
    else if (a.startsWith("-f")) fields = parseFieldList(a.slice(2));
    else if (a.startsWith("-") && a.length > 1) return badOption("cut", a.slice(1, 2));
    else files.push(a);
  }
  if (delim.length !== 1) return { err: "cut: the delimiter must be a single character\nTry 'cut --help' for more information.", ok: false, explain: "cut -d takes exactly one character to split on, such as -d ' ' for a space or -d ':' for a colon." };
  if (!fields) return { err: "cut: you must specify a list of bytes, characters, or fields\nTry 'cut --help' for more information.", ok: false, explain: "cut needs -f and a field number, such as -f 1 for the first column." };
  const src = stdinOrFiles(ctx, "cut", files);
  if ("usage" in src) return src.usage;
  const out = joinLines(lines(src.text).map((l) => (l.includes(delim) ? l.split(delim).filter((_, i) => fields!.includes(i + 1)).join(delim) : l)));
  const d = delim === " " ? "a space" : delim === "\t" ? "a tab" : `"${delim}"`;
  return { out, err: src.errs.join("\n"), ok: src.errs.length === 0, explain: `cut split every line wherever there is ${d} and kept only field ${fields.join(",")}. Think of it as picking one column out of a table.`, short: `cut kept field ${fields.join(",")} of each line.`, targets: src.targets };
};

const awk: Impl = (ctx, args) => {
  const [prog, ...files] = args;
  const r = prog ? /^\s*\{\s*print\s+(\$(\d+|NF)(\s*,\s*\$(\d+|NF))*)\s*;?\s*\}\s*$/.exec(prog) : null;
  if (!prog || prog.startsWith("-") || !r) return { err: "awk: this practice machine only understands the form awk '{print $N}'", ok: false, explain: "awk is a whole programming language. This practice machine knows its most common use: awk '{print $N}' prints the Nth word of every line. Keep the single quotes." };
  const picks = r[1].split(",").map((s) => s.trim().slice(1));
  const src = stdinOrFiles(ctx, "awk", files);
  if ("usage" in src) return src.usage;
  const out = joinLines(
    lines(src.text).map((l) => {
      const w = l.split(/\s+/).filter(Boolean);
      return picks.map((p) => (p === "NF" ? w[w.length - 1] ?? "" : w[Number(p) - 1] ?? "")).join(" ");
    }),
  );
  const which = picks.map((p) => (p === "NF" ? "the last" : `number ${p}`)).join(" and ");
  return { out, err: src.errs.join("\n"), ok: src.errs.length === 0, explain: `awk split every line into words wherever there are spaces and printed word ${which}. It is the quickest way to pull one column out of a log.`, short: `awk printed word ${which} of each line.`, targets: src.targets };
};

function permMask(spec: string): number | null {
  if (/^[0-7]{1,4}$/.test(spec)) return parseInt(spec, 8);
  let mask = 0;
  for (const clause of spec.split(",")) {
    const r = /^([ugoa]*)[+=]([rwx]+)$/.exec(clause);
    if (!r) return null;
    const who = r[1] || "a";
    let bits = 0;
    if (r[2].includes("r")) bits |= 4;
    if (r[2].includes("w")) bits |= 2;
    if (r[2].includes("x")) bits |= 1;
    if (who.includes("u") || who.includes("a")) mask |= bits << 6;
    if (who.includes("g") || who.includes("a")) mask |= bits << 3;
    if (who.includes("o") || who.includes("a")) mask |= bits;
  }
  return mask;
}

const find: Impl = (ctx, args) => {
  const starts: string[] = [];
  let i = 0;
  while (i < args.length && !args[i].startsWith("-")) starts.push(args[i++]);
  if (starts.length === 0) starts.push(".");
  const tests: ((n: VNode, name: string) => boolean)[] = [];
  const said: string[] = [];
  while (i < args.length) {
    const a = args[i++];
    const v = args[i++];
    if (["-name", "-iname", "-type", "-user", "-perm", "-group"].includes(a) && v === undefined) return { err: `find: missing argument to \`${a}'`, ok: false, explain: `find ${a} needs a value after it.` };
    if (a === "-name" || a === "-iname") {
      const re = globToRegExp(a === "-iname" ? v.toLowerCase() : v);
      tests.push((_, name) => re.test(a === "-iname" ? name.toLowerCase() : name));
      said.push(`named like "${v}"`);
    } else if (a === "-type") {
      if (v !== "f" && v !== "d") return { err: `find: Unknown argument to -type: ${v}`, ok: false, explain: "find -type takes f for files or d for folders." };
      tests.push((n) => (v === "f" ? n.kind === "file" : n.kind === "dir"));
      said.push(v === "f" ? "that are files" : "that are folders");
    } else if (a === "-user") {
      if (!account(ctx.m, v)) return { err: `find: '${v}' is not the name of a known user`, ok: false, explain: "find -user needs the name of an account on this machine." };
      tests.push((n) => n.owner === v);
      said.push(`owned by ${v}`);
    } else if (a === "-group") {
      tests.push((n) => n.group === v);
      said.push(`in group ${v}`);
    } else if (a === "-perm") {
      const mode = v.startsWith("-") || v.startsWith("/") ? v.slice(1) : v;
      const mask = permMask(mode);
      if (mask === null) return { err: `find: invalid mode '${v}'`, ok: false, explain: "find -perm takes a mode such as 777, -o+w (everyone can write) or -002." };
      if (v.startsWith("-")) {
        tests.push((n) => (n.mode & mask) === mask);
        said.push(mask === 0o002 ? "that anyone on the machine can change" : `with at least the permissions ${v.slice(1)}`);
      } else if (v.startsWith("/")) {
        tests.push((n) => (n.mode & mask) !== 0);
        said.push(`with any of the permissions ${v.slice(1)}`);
      } else {
        tests.push((n) => (n.mode & 0o7777) === mask);
        said.push(`with exactly the permissions ${v}`);
      }
    } else return { err: `find: unknown predicate \`${a}'`, ok: false, explain: "This practice machine's find understands -name, -type, -user and -perm." };
  }
  const out: string[] = [];
  const errs: string[] = [];
  const targets: string[] = [];
  const walk = (shown: string, n: VNode, name: string) => {
    if (tests.every((t) => t(n, name))) out.push(shown);
    if (n.kind !== "dir") return;
    if (!can(ctx.m, ctx.user, n, 4) || !can(ctx.m, ctx.user, n, 1)) {
      errs.push(`find: '${shown}': Permission denied`);
      return;
    }
    for (const k of Object.keys(n.children).sort(byName)) walk(shown.endsWith("/") ? shown + k : `${shown}/${k}`, n.children[k], k);
  };
  for (const s of starts) {
    const abs = resolvePath(ctx.m, s);
    const r = lookup(ctx.m, ctx.user, abs);
    if (r.err) {
      errs.push(`find: '${s}': ${r.err === "ENOENT" ? "No such file or directory" : "Permission denied"}`);
      continue;
    }
    targets.push(abs);
    walk(s, r.node, basename(abs));
  }
  const explain = `find walked through ${starts.join(", ")} and every folder inside it, listing everything${said.length ? " " + said.join(", ") : ""}.${errs.some((e) => e.includes("Permission denied")) ? " The Permission denied lines are folders you are not allowed into; sudo find would search them too." : ""}${out.length === 0 ? " Nothing matched." : ""}`;
  return { out: joinLines(out), err: errs.join("\n"), ok: errs.length === 0, explain, targets, meta: { matches: out.length } };
};

const whoami: Impl = (ctx) => ({ out: ctx.user + "\n", explain: ctx.sudo ? "Under sudo you are root for that one command, so whoami answered root." : `whoami printed the account you are logged in as: ${ctx.user}. Everything you do is allowed, or refused, as this account.` });

const id: Impl = (ctx, args) => {
  const name = args[0] ?? ctx.user;
  const a = account(ctx.m, name);
  if (!a) return { err: `id: '${name}': no such user`, ok: false, explain: "There is no account with that name on this machine." };
  const gs = [groupName(ctx.m, a.gid), ...a.groups];
  const out = `uid=${a.uid}(${a.name}) gid=${a.gid}(${groupName(ctx.m, a.gid)}) groups=${gs.map((g) => `${ctx.m.groupIds[g]}(${g})`).join(",")}\n`;
  const explain = a.name === "root" ? "id shows root: user number 0, the all-powerful account." : `id showed ${a.name}'s user number (uid), main group and every group it belongs to.${gs.includes("sudo") ? " Being in the sudo group is what lets this account borrow root, one command at a time." : ""}`;
  return { out, explain };
};

/* chmod */
function applySymbolic(mode: number, spec: string): number | null {
  let m = mode;
  for (const clause of spec.split(",")) {
    const r = /^([ugoa]*)([+\-=])([rwxt]*)$/.exec(clause);
    if (!r) return null;
    const who = r[1] || "a";
    let bits = 0;
    if (r[3].includes("r")) bits |= 4;
    if (r[3].includes("w")) bits |= 2;
    if (r[3].includes("x")) bits |= 1;
    const shifts: number[] = [];
    if (who.includes("u") || who.includes("a")) shifts.push(6);
    if (who.includes("g") || who.includes("a")) shifts.push(3);
    if (who.includes("o") || who.includes("a")) shifts.push(0);
    for (const s of shifts) {
      if (r[2] === "+") m |= bits << s;
      else if (r[2] === "-") m &= ~(bits << s);
      else m = (m & ~(7 << s)) | (bits << s);
    }
    if (r[3].includes("t")) m = r[2] === "-" ? m & ~0o1000 : m | 0o1000;
  }
  return m;
}

const chmod: Impl = (ctx, args) => {
  const f = shortFlags(args, "Rv");
  if (f.bad) return badOption("chmod", f.bad);
  if (f.flags.includes("R")) return { err: "chmod: -R is switched off on this practice machine. Change one file at a time.", ok: false, explain: "chmod -R changes a whole folder tree at once, which is a classic way to cause damage. Here you change files one by one." };
  const [spec, ...files] = f.rest;
  if (!spec || files.length === 0) return { err: "chmod: missing operand\nTry 'chmod --help' for more information.", ok: false, explain: "chmod needs a new mode and a file, such as chmod 640 notes.txt or chmod o-w script.sh." };
  const octalSpec = /^[0-7]{3,4}$/.test(spec);
  if (!octalSpec && applySymbolic(0, spec) === null) return { err: `chmod: invalid mode: '${spec}'\nTry 'chmod --help' for more information.`, ok: false, explain: "That mode is not one chmod understands. Use three digits like 640, or letters like o-w (take write away from others) or u+x (let the owner run it)." };
  const errs: string[] = [];
  const done: { shown: string; mode: number; dir: boolean }[] = [];
  const targets: string[] = [];
  let denied = false;
  for (const p of files) {
    const abs = resolvePath(ctx.m, p);
    const r = lookup(ctx.m, ctx.user, abs);
    if (r.err) {
      errs.push(errFor("chmod", p, r.err));
      if (r.err === "EACCES") denied = true;
      continue;
    }
    if (ctx.user !== "root" && r.node.owner !== ctx.user) {
      errs.push(`chmod: changing permissions of '${p}': Operation not permitted`);
      denied = true;
      continue;
    }
    const next = octalSpec ? parseInt(spec, 8) : (applySymbolic(r.node.mode, spec) as number);
    r.node.mode = next;
    r.node.mtime = r.node.mtime ?? ctx.m.clock.stamp;
    done.push({ shown: p, mode: next, dir: r.node.kind === "dir" });
    targets.push(abs);
  }
  let explain: string;
  if (done.length) {
    const d = done[0];
    explain = `chmod set ${d.shown} to ${modeString({ kind: d.dir ? "dir" : "file", mode: d.mode }).slice(1)} (${octal(d.mode)}): ${describeMode(d.mode, d.dir)}.`;
    if (!octalSpec) explain = `chmod ${spec} adjusted only the bits you named, leaving the rest alone. ` + explain;
  } else if (denied) explain = "Only a file's owner, or root, can change its permissions. If this is your job, put sudo in front.";
  else explain = "chmod could not find that file. Check the path with ls.";
  return { err: errs.join("\n"), ok: errs.length === 0, explain, targets, meta: { spec } };
};

const chown: Impl = (ctx, args) => {
  const [spec, ...files] = args.filter((a) => a !== "-v");
  if (!spec || files.length === 0) return { err: "chown: missing operand\nTry 'chown --help' for more information.", ok: false, explain: "chown needs a new owner and a file, such as sudo chown hr:payroll report.csv." };
  const [u, g] = spec.split(":");
  if (u && !account(ctx.m, u)) return { err: `chown: invalid user: '${spec}'`, ok: false, explain: "There is no account with that name on this machine." };
  if (g !== undefined && g !== "" && ctx.m.groupIds[g] === undefined) return { err: `chown: invalid group: '${spec}'`, ok: false, explain: "There is no group with that name on this machine." };
  const errs: string[] = [];
  const targets: string[] = [];
  for (const p of files) {
    const abs = resolvePath(ctx.m, p);
    const r = lookup(ctx.m, ctx.user, abs);
    if (r.err) {
      errs.push(errFor("chown", p, r.err));
      continue;
    }
    if (ctx.user !== "root") {
      errs.push(`chown: changing ownership of '${p}': Operation not permitted`);
      continue;
    }
    if (u) r.node.owner = u;
    if (g) r.node.group = g;
    targets.push(abs);
  }
  const explain = targets.length ? `chown handed ${files.join(", ")} to ${u || "the same owner"}${g ? ` and group ${g}` : ""}. Only root can give a file away, which stops users dodging responsibility for what they own.` : errs.some((e) => e.includes("not permitted")) ? "Only root can change who owns a file. Put sudo in front if this is your job." : "chown could not find that file.";
  return { err: errs.join("\n"), ok: errs.length === 0, explain, targets };
};

/* Can ctx.user create or remove entries in the folder at abs? */
function parentWritable(ctx: Ctx, abs: string): { dir?: DirNode; err?: "ENOENT" | "EACCES" | "ENOTDIR" } {
  const r = lookup(ctx.m, ctx.user, dirname(abs));
  if (r.err) return { err: r.err };
  if (r.node.kind !== "dir") return { err: "ENOTDIR" };
  if (!can(ctx.m, ctx.user, r.node, 2) || !can(ctx.m, ctx.user, r.node, 1)) return { err: "EACCES" };
  return { dir: r.node };
}

function newFile(ctx: Ctx, content = "", mode = 0o644): FileNode {
  const a = account(ctx.m, ctx.user);
  return { kind: "file", owner: ctx.user, group: a ? groupName(ctx.m, a.gid) : ctx.user, mode, content, mtime: ctx.m.clock.stamp };
}

const touch: Impl = (ctx, args) => {
  if (args.length === 0) return { err: "touch: missing file operand", ok: false, explain: "touch needs a file name. It creates an empty file, or updates the date on one that exists." };
  const errs: string[] = [];
  const targets: string[] = [];
  for (const p of args) {
    const abs = resolvePath(ctx.m, p);
    const r = lookup(ctx.m, ctx.user, abs);
    if (r.node) {
      if (ctx.user !== "root" && r.node.owner !== ctx.user && !can(ctx.m, ctx.user, r.node, 2)) errs.push(`touch: cannot touch '${p}': Permission denied`);
      else {
        r.node.mtime = ctx.m.clock.stamp;
        targets.push(abs);
      }
      continue;
    }
    const pw = parentWritable(ctx, abs);
    if (pw.err) {
      errs.push(`touch: cannot touch '${p}': ${pw.err === "ENOENT" ? "No such file or directory" : pw.err === "EACCES" ? "Permission denied" : "Not a directory"}`);
      continue;
    }
    pw.dir!.children[basename(abs)] = newFile(ctx, "", 0o664);
    targets.push(abs);
  }
  return { err: errs.join("\n"), ok: errs.length === 0, explain: targets.length ? `touch created ${args.join(", ")} as an empty file (or, if it already existed, just updated its date).` : denyExplain("create files in that folder"), targets };
};

const mkdir: Impl = (ctx, args) => {
  const f = shortFlags(args, "pv");
  if (f.bad) return badOption("mkdir", f.bad);
  if (f.rest.length === 0) return { err: "mkdir: missing operand", ok: false, explain: "mkdir needs a name for the new folder." };
  const errs: string[] = [];
  const targets: string[] = [];
  for (const p of f.rest) {
    const abs = resolvePath(ctx.m, p);
    const parts = abs.split("/").filter(Boolean);
    let cur = "";
    for (let i = 0; i < parts.length; i++) {
      cur += "/" + parts[i];
      const last = i === parts.length - 1;
      const r = lookup(ctx.m, ctx.user, cur);
      if (r.node) {
        if (last && !f.flags.includes("p")) errs.push(`mkdir: cannot create directory '${p}': File exists`);
        if (r.node.kind !== "dir") {
          errs.push(`mkdir: cannot create directory '${p}': Not a directory`);
          break;
        }
        continue;
      }
      if (!last && !f.flags.includes("p")) {
        errs.push(`mkdir: cannot create directory '${p}': No such file or directory`);
        break;
      }
      const pw = parentWritable(ctx, cur);
      if (pw.err) {
        errs.push(`mkdir: cannot create directory '${p}': ${pw.err === "EACCES" ? "Permission denied" : "No such file or directory"}`);
        break;
      }
      const a = account(ctx.m, ctx.user);
      pw.dir!.children[parts[i]] = { kind: "dir", owner: ctx.user, group: a ? groupName(ctx.m, a.gid) : ctx.user, mode: 0o775, mtime: ctx.m.clock.stamp, children: {} };
      if (last) targets.push(abs);
    }
  }
  return { err: errs.join("\n"), ok: errs.length === 0, explain: targets.length ? `mkdir made a new folder: ${f.rest.join(", ")}.${f.flags.includes("p") ? " -p also made any missing folders on the way." : ""}` : errs.some((e) => e.includes("Permission")) ? denyExplain("create folders there") : "mkdir could not make that folder.", targets };
};

const rm: Impl = (ctx, args) => {
  const f = shortFlags(args, "rfRiv");
  if (f.bad) return badOption("rm", f.bad);
  const rec = f.flags.includes("r") || f.flags.includes("R");
  const force = f.flags.includes("f");
  if (f.rest.length === 0) return { err: force ? "" : "rm: missing operand", ok: force, explain: "rm needs the name of what to delete." };
  const errs: string[] = [];
  const targets: string[] = [];
  for (const p of f.rest) {
    const abs = resolvePath(ctx.m, p);
    if (abs === "/" || abs === "/home" || abs === "/etc" || abs === "/var" || abs === "/usr") {
      errs.push(abs === "/" ? "rm: it is dangerous to operate recursively on '/'\nrm: use --no-preserve-root to override this failsafe" : `rm: refusing to remove '${p}' on this practice machine`);
      continue;
    }
    const r = lookup(ctx.m, ctx.user, abs);
    if (r.err) {
      if (!(force && r.err === "ENOENT")) errs.push(`rm: cannot remove '${p}': ${r.err === "ENOENT" ? "No such file or directory" : "Permission denied"}`);
      continue;
    }
    if (r.node.kind === "dir" && !rec) {
      errs.push(`rm: cannot remove '${p}': Is a directory`);
      continue;
    }
    const pw = parentWritable(ctx, abs);
    if (pw.err) {
      errs.push(`rm: cannot remove '${p}': Permission denied`);
      continue;
    }
    if ((pw.dir!.mode & 0o1000) && ctx.user !== "root" && r.node.owner !== ctx.user && pw.dir!.owner !== ctx.user) {
      errs.push(`rm: cannot remove '${p}': Operation not permitted`);
      continue;
    }
    delete pw.dir!.children[basename(abs)];
    targets.push(abs);
  }
  let explain = targets.length ? `rm deleted ${targets.map(basename).join(", ")}. There is no recycle bin: on a real machine it is gone for good.` : errs.some((e) => e.includes("Is a directory")) ? "rm will not delete a folder unless you add -r. That pause is deliberate." : errs.some((e) => /Permission|not permitted/.test(e)) ? denyExplain("delete that") : "rm could not find that.";
  if (targets.length && rec) explain = `rm -r deleted ${targets.map(basename).join(", ")} and everything inside it. There is no undo. This is exactly the command in the GitLab story.`;
  return { err: errs.join("\n"), ok: errs.length === 0, explain, targets };
};

function copyOrMove(cmd: "cp" | "mv"): Impl {
  return (ctx, args) => {
    const f = shortFlags(args, cmd === "cp" ? "rRvip" : "vif");
    if (f.bad) return badOption(cmd, f.bad);
    if (f.rest.length < 2) return { err: `${cmd}: missing destination file operand`, ok: false, explain: `${cmd} needs a source and a destination: ${cmd} FROM TO.` };
    const dest = f.rest[f.rest.length - 1];
    const srcs = f.rest.slice(0, -1);
    const destAbs = resolvePath(ctx.m, dest);
    const destR = lookup(ctx.m, ctx.user, destAbs);
    const intoDir = destR.node?.kind === "dir";
    const errs: string[] = [];
    const targets: string[] = [];
    for (const s of srcs) {
      const sAbs = resolvePath(ctx.m, s);
      const r = lookup(ctx.m, ctx.user, sAbs);
      if (r.err) {
        errs.push(`${cmd}: cannot stat '${s}': ${r.err === "ENOENT" ? "No such file or directory" : "Permission denied"}`);
        continue;
      }
      if (r.node.kind === "dir" && cmd === "cp" && !/[rR]/.test(f.flags)) {
        errs.push(`cp: -r not specified; omitting directory '${s}'`);
        continue;
      }
      if (cmd === "cp" && r.node.kind === "file" && !can(ctx.m, ctx.user, r.node, 4)) {
        errs.push(`cp: cannot open '${s}' for reading: Permission denied`);
        continue;
      }
      const to = intoDir ? `${destAbs === "/" ? "" : destAbs}/${basename(sAbs)}` : destAbs;
      const pw = parentWritable(ctx, to);
      if (pw.err) {
        errs.push(`${cmd}: cannot create regular file '${dest}': ${pw.err === "EACCES" ? "Permission denied" : "No such file or directory"}`);
        continue;
      }
      if (cmd === "mv") {
        const from = parentWritable(ctx, sAbs);
        if (from.err) {
          errs.push(`mv: cannot move '${s}' to '${dest}': Permission denied`);
          continue;
        }
        delete from.dir!.children[basename(sAbs)];
        pw.dir!.children[basename(to)] = r.node;
      } else {
        const copy = clone(r.node);
        const a = account(ctx.m, ctx.user);
        const restamp = (n: VNode) => {
          n.owner = ctx.user;
          n.group = a ? groupName(ctx.m, a.gid) : ctx.user;
          n.mtime = ctx.m.clock.stamp;
          if (n.kind === "dir") Object.values(n.children).forEach(restamp);
        };
        restamp(copy);
        pw.dir!.children[basename(to)] = copy;
      }
      targets.push(to);
    }
    const explain = targets.length ? (cmd === "cp" ? `cp made a copy of ${srcs.join(", ")} at ${dest}. The copy belongs to you.` : `mv moved ${srcs.join(", ")} to ${dest}. mv is also how you rename a file.`) : errs.some((e) => e.includes("Permission")) ? denyExplain(cmd === "cp" ? "copy that there" : "move that") : `${cmd} could not find that. Check the names with ls.`;
    return { err: errs.join("\n"), ok: errs.length === 0, explain, targets };
  };
}

const echo: Impl = (_ctx, args) => {
  const nl = args[0] === "-n";
  const text = (nl ? args.slice(1) : args).join(" ");
  return { out: text + (nl ? "" : "\n"), explain: "echo printed the words you gave it. It is mostly used to feed text into other commands, or in scripts." };
};

/* processes */
function procName(p: Pick<Proc, "command">): string {
  const first = p.command.split(" ")[0];
  return first.startsWith("[") ? first : basename(first).replace(/:$/, "");
}

const ps: Impl = (ctx, args) => {
  const a = args.join(" ");
  const style = a === "" ? "plain" : /^-?aux$|^-?ax$|^-?aux[ww]*$/.test(a) ? "aux" : /^-ef$|^-e$|^-A$|^-eF$/.test(a) ? "ef" : null;
  if (!style) return { err: `error: unsupported option (BSD syntax)\n\nUsage:\n ps [options]\n\n Try 'ps aux' or 'ps -ef'.`, ok: false, explain: "This practice machine's ps understands ps, ps aux and ps -ef." };
  const m = ctx.m;
  const self: Proc = { pid: m.nextPid, ppid: 0, user: ctx.user, cpu: 0, mem: 0.1, vsz: 11084, rss: 4480, tty: "pts/0", stat: "R+", start: m.clock.hhmm, time: "0:00", command: a ? `ps ${a}` : "ps" };
  const shell = m.procs.find((p) => p.user === m.user && p.command === "-bash");
  if (style === "plain") {
    const rows = [shell, self].filter((p): p is Proc => !!p);
    const out = "    PID TTY          TIME CMD\n" + rows.map((p) => `${String(p.pid).padStart(7)} ${p.tty.padEnd(8)} 00:00:00 ${procName(p)}`).join("\n") + "\n";
    return { out, explain: "ps on its own lists only the programs running in your own terminal: your shell and ps itself. Add aux to see every process on the machine." };
  }
  const all = [...m.procs, self].sort((x, y) => x.pid - y.pid);
  let out: string;
  if (style === "aux") {
    out = "USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND\n" + all.map((p) => `${p.user.slice(0, 8).padEnd(8)} ${String(p.pid).padStart(7)} ${p.cpu.toFixed(1).padStart(4)} ${p.mem.toFixed(1).padStart(4)} ${String(p.vsz).padStart(6)} ${String(p.rss).padStart(5)} ${p.tty.padEnd(8)} ${p.stat.padEnd(4)} ${p.start.padEnd(5)} ${p.time.padStart(6)} ${p.command}`).join("\n") + "\n";
  } else {
    out = "UID          PID    PPID  C STIME TTY          TIME CMD\n" + all.map((p) => `${p.user.slice(0, 8).padEnd(8)} ${String(p.pid).padStart(7)} ${String(p.ppid).padStart(7)} ${String(Math.round(p.cpu)).padStart(2)} ${p.start.padEnd(5)} ${p.tty.padEnd(8)} ${("00:" + p.time.padStart(5, "0")).padStart(8)} ${p.command}`).join("\n") + "\n";
  }
  const explain = style === "aux" ? "ps aux listed every process on the machine: who runs it (USER), its number (PID), how much processor (%CPU) and memory (%MEM) it uses, when it started and the command that launched it." : "ps -ef listed every process with its owner (UID), its number (PID), its parent's number (PPID), when it started and the command behind it.";
  return { out, explain, flags: style };
};

const top: Impl = (ctx, args) => {
  if (args.length && !(args.length === 1 && (args[0] === "-b" || args[0] === "-n1" || args[0] === "-bn1"))) return badOption("top", args[0].replace(/^-/, "").slice(0, 1));
  const m = ctx.m;
  const sorted = [...m.procs].sort((a, b) => b.cpu - a.cpu || a.pid - b.pid);
  const us = Math.min(99.9, sorted.reduce((s, p) => s + p.cpu, 0) / 2);
  const load = (us / 50).toFixed(2);
  const users = new Set(m.procs.filter((p) => p.tty.startsWith("pts")).map((p) => p.user)).size;
  const head = [
    `top - ${m.clock.date.split(" ")[3]} up ${m.clock.up},  ${users} user${users === 1 ? "" : "s"},  load average: ${load}, ${load}, ${(Number(load) * 0.9).toFixed(2)}`,
    `Tasks: ${m.procs.length + 1} total,   ${sorted.filter((p) => p.cpu > 5).length + 1} running, ${m.procs.length - sorted.filter((p) => p.cpu > 5).length} sleeping,   0 stopped,   0 zombie`,
    `%Cpu(s): ${us.toFixed(1).padStart(4)} us,  0.8 sy,  0.0 ni, ${(100 - us - 0.8).toFixed(1).padStart(4)} id,  0.0 wa,  0.0 hi,  0.1 si,  0.0 st`,
    "MiB Mem :   3916.2 total,   1204.6 free,   1022.9 used,   1688.7 buff/cache",
    "",
    "    PID USER      PR  NI    VIRT    RES  S  %CPU  %MEM     TIME+ COMMAND",
  ];
  const rows = sorted.slice(0, 12).map((p) => `${String(p.pid).padStart(7)} ${p.user.slice(0, 8).padEnd(8)}  20   0 ${String(p.vsz).padStart(7)} ${String(p.rss).padStart(6)}  ${p.stat[0]} ${p.cpu.toFixed(1).padStart(5)} ${p.mem.toFixed(1).padStart(5)} ${p.time.padStart(9)} ${procName(p)}`);
  return { out: [...head, ...rows].join("\n") + "\n", explain: "top shows the busiest processes first, by processor use. On a real server it refreshes every few seconds until you press q; this practice machine shows one snapshot." };
};

function removeProcs(m: Machine, pred: (p: Proc) => boolean) {
  const gone = new Set(m.procs.filter(pred).map((p) => p.pid));
  m.procs = m.procs.filter((p) => !gone.has(p.pid));
  m.listeners = m.listeners.filter((l) => !gone.has(l.pid));
}

const kill: Impl = (ctx, args) => {
  let sig = "TERM";
  const pids: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "-s") sig = (args[++i] ?? "").replace(/^SIG/, "");
    else if (/^-(9|KILL|SIGKILL)$/.test(a)) sig = "KILL";
    else if (/^-(15|TERM|SIGTERM)$/.test(a)) sig = "TERM";
    else if (a === "-l") return { out: " 1) SIGHUP\t 2) SIGINT\t 3) SIGQUIT\t 9) SIGKILL\t15) SIGTERM\n", explain: "kill -l lists signal names. 15 (TERM) asks a program to stop politely; 9 (KILL) stops it at once." };
    else if (a.startsWith("-")) return { err: `bash: kill: ${a.slice(1)}: invalid signal specification`, ok: false, explain: "This practice machine's kill understands plain kill PID, or kill -9 PID to force it." };
    else pids.push(a);
  }
  if (pids.length === 0) return { err: "kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]", ok: false, explain: "kill needs the number (PID) of the process to stop. Find it with ps aux." };
  const m = ctx.m;
  const errs: string[] = [];
  const killed: Proc[] = [];
  for (const s of pids) {
    if (!/^\d+$/.test(s)) {
      errs.push(`bash: kill: ${s}: arguments must be process or job IDs`);
      continue;
    }
    const pid = Number(s);
    const p = m.procs.find((x) => x.pid === pid);
    if (!p) {
      errs.push(`bash: kill: (${pid}) - No such process`);
      continue;
    }
    if (ctx.user !== "root" && p.user !== ctx.user) {
      errs.push(`bash: kill: (${pid}) - Operation not permitted`);
      continue;
    }
    if (pid === 1 || p.command === "-bash") continue; // init ignores it; your own shell stays
    if (p.unit) {
      const svc = m.services.find((v) => v.unit === p.unit);
      if (svc) svc.active = false;
      removeProcs(m, (x) => x.unit === p.unit);
    } else removeProcs(m, (x) => x.pid === pid || x.ppid === pid);
    killed.push(p);
  }
  const explain = killed.length ? `kill sent signal ${sig === "KILL" ? "9 (KILL), which stops a process immediately without letting it tidy up," : "15 (TERM), the polite request to stop,"} to ${killed.map((p) => `${procName(p)} (PID ${p.pid})`).join(", ")}. Check with ps aux that it has really gone.` : errs.some((e) => e.includes("not permitted")) ? "You can only stop your own processes. This one belongs to another account, so stopping it needs sudo." : errs.some((e) => e.includes("No such")) ? "There is no process with that number. Run ps aux to read the PID column again." : pids.includes("1") ? "PID 1 is the system itself. It ignores the signal, which is what keeps a slip like this from taking the machine down." : "That is your own shell. This practice machine keeps it running.";
  return { err: errs.join("\n"), ok: errs.length === 0, explain, meta: { killed: killed.map((p) => p.pid).join(","), sig } };
};

const PORT_NAMES: Record<number, string> = { 22: "ssh", 23: "telnet", 25: "smtp", 53: "domain", 80: "http", 443: "https", 5432: "postgresql" };

function socketRows(ctx: Ctx, flags: string): { rows: Listener[]; hidden: boolean } {
  const wantT = flags.includes("t");
  const wantU = flags.includes("u");
  const rows = ctx.m.listeners.filter((l) => (!wantT && !wantU) || (wantT && l.proto === "tcp") || (wantU && l.proto === "udp")).sort((a, b) => (a.proto === b.proto ? a.port - b.port : a.proto === "tcp" ? -1 : 1));
  const owner = (l: Listener) => ctx.m.procs.find((p) => p.pid === l.pid)?.user;
  const hidden = flags.includes("p") && ctx.user !== "root" && rows.some((l) => owner(l) !== ctx.user);
  return { rows, hidden };
}

function ssLike(cmd: "ss" | "netstat"): Impl {
  return (ctx, args) => {
    const f = shortFlags(args, "tulpna");
    if (f.bad) return badOption(cmd, f.bad);
    const flags = f.flags;
    const { rows, hidden } = socketRows(ctx, flags);
    const canSee = (l: Listener) => ctx.user === "root" || ctx.m.procs.find((p) => p.pid === l.pid)?.user === ctx.user;
    const port = (l: Listener) => (flags.includes("n") ? String(l.port) : PORT_NAMES[l.port] ?? String(l.port));
    if (!flags.includes("l")) {
      return { out: cmd === "ss" ? "Netid State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process\n" : "Active Internet connections (w/o servers)\nProto Recv-Q Send-Q Local Address           Foreign Address         State\n", explain: `Without -l, ${cmd} shows live conversations rather than open doors. Add -l (listening), as in ${cmd} -tulpn, to see which ports are open.`, flags };
    }
    let out: string;
    if (cmd === "ss") {
      out = "Netid State  Recv-Q Send-Q   Local Address:Port    Peer Address:Port Process\n" + rows.map((l) => {
        const local = `${l.addr}:${port(l)}`;
        const proc = flags.includes("p") && canSee(l) ? `users:(("${l.program}",pid=${l.pid},fd=3))` : "";
        return `${(l.proto === "tcp" ? "tcp" : "udp").padEnd(5)} ${(l.proto === "tcp" ? "LISTEN" : "UNCONN").padEnd(6)} 0      ${l.proto === "tcp" ? "4096" : "0   "}   ${local.padStart(20)} ${(l.addr === "0.0.0.0" || l.addr === "127.0.0.1" ? "0.0.0.0:*" : "*:*").padStart(20)} ${proc}`.trimEnd();
      }).join("\n") + "\n";
    } else {
      out = (hidden ? "(Not all processes could be identified, non-owned process info\n will not be shown, you would have to be root to see it all.)\n" : "") + "Active Internet connections (only servers)\nProto Recv-Q Send-Q Local Address           Foreign Address         State       PID/Program name\n" + rows.map((l) => {
        const local = `${l.addr}:${port(l)}`;
        const proc = flags.includes("p") ? (canSee(l) ? `${l.pid}/${l.program}` : "-") : "";
        return `${l.proto.padEnd(5)} ${"0".padStart(6)} ${"0".padStart(6)} ${local.padEnd(23)} ${"0.0.0.0:*".padEnd(23)} ${(l.proto === "tcp" ? "LISTEN" : "").padEnd(11)} ${proc}`.trimEnd();
      }).join("\n") + "\n";
    }
    let explain = `${cmd} -${flags} listed every open door on this machine: each Local Address:Port is a port a program is listening on, waiting for connections. 0.0.0.0 means it accepts them from anywhere; 127.0.0.1 means only from this machine itself.`;
    if (flags.includes("p")) explain += hidden ? " Without sudo it cannot show which program owns doors that belong to other accounts; sudo shows them all." : " The last column names the program behind each door.";
    return { out, explain, flags, meta: { ports: rows.map((r) => r.port).join(",") } };
  };
}

/* systemctl */
function findService(m: Machine, name: string): Service | undefined {
  const n = name.replace(/\.service$/, "");
  return m.services.find((s) => s.unit === n + ".service" || s.aliases.includes(n));
}

function startService(m: Machine, svc: Service) {
  if (svc.active) return;
  svc.active = true;
  svc.since = `${m.clock.iso}; just now`;
  const base = m.nextPid;
  svc.procs.forEach((t, i) => {
    m.procs.push({ pid: base + i, ppid: t.parent !== undefined ? base + t.parent : 1, user: t.user, cpu: t.cpu, mem: t.mem, vsz: t.vsz, rss: t.rss, tty: "?", stat: t.stat, start: m.clock.hhmm, time: "0:00", command: t.command, unit: svc.unit });
  });
  m.nextPid += svc.procs.length + 3;
  for (const l of svc.listens) m.listeners.push({ ...l, pid: base, program: svc.program ?? procName(svc.procs[0] ?? { command: svc.unit }) });
}

function stopService(m: Machine, svc: Service) {
  svc.active = false;
  removeProcs(m, (p) => p.unit === svc.unit);
}

const systemctl: Impl = (ctx, args) => {
  const m = ctx.m;
  const [sub, name, ...extra] = args;
  if (!sub) return { err: "systemctl: try systemctl status NAME, or systemctl list-units --type=service", ok: false, explain: "systemctl manages services, the programs the machine starts for you. Try systemctl status ssh." };
  if (sub === "list-units" || sub === "--type=service") {
    const rows = m.services.map((s) => `  ${s.unit.padEnd(26)} loaded ${(s.active ? "active" : "inactive").padEnd(8)} ${(s.active ? "running" : "dead").padEnd(7)} ${s.description}`);
    return { out: `  UNIT                       LOAD   ACTIVE   SUB     DESCRIPTION\n${rows.join("\n")}\n\n${m.services.length} loaded units listed.\n`, explain: "systemctl list-units listed the services this machine knows about, and whether each is running right now." };
  }
  const verbs = ["status", "stop", "start", "restart", "enable", "disable", "is-active", "is-enabled"];
  if (!verbs.includes(sub)) return { err: `Unknown command verb '${sub}'.`, ok: false, explain: "This practice machine's systemctl understands status, start, stop, restart, enable, disable and list-units." };
  if (!name) return { err: `Too few arguments.`, ok: false, explain: `systemctl ${sub} needs the name of a service, such as systemctl ${sub} ssh.` };
  if (extra.length) return { err: "Too many arguments. Name one service at a time on this practice machine.", ok: false, explain: "Name one service at a time." };
  const svc = findService(m, name);
  const unitName = name.endsWith(".service") ? name : name + ".service";
  if (!svc) {
    const msg = sub === "status" ? `Unit ${unitName} could not be found.` : `Failed to ${sub} ${unitName}: Unit ${unitName} not loaded.`;
    return { err: msg, ok: false, explain: "There is no service by that name. systemctl list-units shows the ones that exist." };
  }
  const meta = { unit: svc.unit, sub };
  if (sub === "status" || sub === "is-active" || sub === "is-enabled") {
    if (sub === "is-active") return { out: (svc.active ? "active" : "inactive") + "\n", explain: `${svc.unit} is ${svc.active ? "running" : "not running"}.`, meta };
    if (sub === "is-enabled") return { out: (svc.enabled ? "enabled" : "disabled") + "\n", explain: `${svc.unit} ${svc.enabled ? "will" : "will not"} start by itself when the machine boots.`, meta };
    const main = m.procs.filter((p) => p.unit === svc.unit).sort((a, b) => a.pid - b.pid)[0];
    const out = [
      `${svc.active ? "●" : "○"} ${svc.unit} - ${svc.description}`,
      `     Loaded: loaded (${svc.unitFile}; ${svc.enabled ? "enabled" : "disabled"}; preset: enabled)`,
      `     Active: ${svc.active ? `active (running) since ${svc.since}` : "inactive (dead)"}`,
      ...(svc.active && main ? [`   Main PID: ${main.pid} (${procName(main)})`, `      Tasks: ${m.procs.filter((p) => p.unit === svc.unit).length}`] : []),
    ].join("\n") + "\n";
    return { out, explain: `systemctl status showed whether ${svc.unit} is running now (Active) and whether it starts by itself at boot (enabled or disabled on the Loaded line).`, meta };
  }
  if (ctx.user !== "root") return { err: `Failed to ${sub} ${svc.unit}: Access denied`, ok: false, explain: `Starting, stopping or changing a service affects everyone on the machine, so it needs root. Put sudo in front: sudo systemctl ${sub} ${name}.`, meta };
  let out = "";
  let explain = "";
  if (sub === "stop") {
    stopService(m, svc);
    explain = `systemctl stop shut ${svc.unit} down now. On its own that lasts only until the next reboot; disable stops it coming back.`;
  } else if (sub === "start") {
    startService(m, svc);
    explain = `systemctl start launched ${svc.unit}.`;
  } else if (sub === "restart") {
    stopService(m, svc);
    startService(m, svc);
    explain = `systemctl restart stopped ${svc.unit} and started it again, so it re-read its settings file. Changes to a service's settings only take effect after a restart.`;
  } else if (sub === "enable") {
    if (!svc.enabled) out = `Created symlink /etc/systemd/system/multi-user.target.wants/${svc.unit} → ${svc.unitFile}.\n`;
    svc.enabled = true;
    explain = `systemctl enable set ${svc.unit} to start by itself whenever the machine boots. It does not start it now; that is start.`;
  } else if (sub === "disable") {
    if (svc.enabled) out = `Removed "/etc/systemd/system/multi-user.target.wants/${svc.unit}".\n`;
    svc.enabled = false;
    explain = `systemctl disable stopped ${svc.unit} from starting at boot. It does not stop it now; that is stop. A door you have closed should be both stopped and disabled.`;
  }
  return { out, explain, meta };
};

/* apt */
const apt: Impl = (ctx, args) => {
  const m = ctx.m;
  const [sub, ...rest] = args;
  if (sub === "update") {
    if (ctx.user !== "root") return { out: "Reading package lists... Done\n", err: "E: Could not open lock file /var/lib/apt/lists/lock - open (13: Permission denied)\nE: Unable to lock directory /var/lib/apt/lists/", ok: false, explain: "Updating the package lists changes the system, so apt needs root. Try sudo apt update." };
    const n = m.upgradable.length;
    return {
      out: `Hit:1 http://mirror.example.net/ubuntu noble InRelease\nGet:2 http://mirror.example.net/ubuntu noble-security InRelease [126 kB]\nGet:3 http://mirror.example.net/ubuntu noble-updates InRelease [126 kB]\nFetched 252 kB in 1s (241 kB/s)\nReading package lists... Done\nBuilding dependency tree... Done\nReading state information... Done\n${n ? `${n} package${n === 1 ? " can" : "s can"} be upgraded. Run 'apt list --upgradable' to see them.` : "All packages are up to date."}\n`,
      explain: "apt update fetched the latest list of available versions from the software sources. It does not install anything; it only finds out what is waiting.",
      meta: { sub },
    };
  }
  if (sub === "list") {
    if (rest[0] !== "--upgradable" && rest[0] !== "--upgradeable") return { err: "E: This practice machine understands apt list --upgradable", ok: false, explain: "Try apt list --upgradable to see the updates waiting." };
    const out = "Listing... Done\n" + m.upgradable.map((p) => `${p.name}/${p.suite} ${p.to} amd64 [upgradable from: ${p.from}]`).join("\n") + (m.upgradable.length ? "\n" : "");
    const sec = m.upgradable.filter((p) => p.security).map((p) => p.name);
    return { out, explain: m.upgradable.length ? `apt list --upgradable showed the installed packages with a newer version waiting. Anything from a -security source is a security fix${sec.length ? `: here ${sec.join(", ")}` : ""}.` : "Nothing is waiting: every package is on its newest version.", meta: { sub } };
  }
  if (sub === "upgrade" || sub === "full-upgrade") {
    const bad = rest.filter((r) => r !== "-y" && r !== "--yes");
    if (bad.length) return { err: `E: This practice machine upgrades everything waiting; try sudo apt ${sub}`, ok: false, explain: "Run sudo apt upgrade on its own to install every waiting update." };
    if (ctx.user !== "root") return { err: "E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\nE: Unable to acquire the dpkg frontend lock (/var/lib/dpkg/lock-frontend), are you root?", ok: false, explain: "Installing software changes the system, so apt needs root. Try sudo apt upgrade." };
    if (m.upgradable.length === 0) return { out: "Reading package lists... Done\nBuilding dependency tree... Done\nReading state information... Done\nCalculating upgrade... Done\n0 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.\n", explain: "Nothing to install: every package is already up to date.", meta: { sub } };
    const names = m.upgradable.map((p) => p.name);
    const out = [
      "Reading package lists... Done",
      "Building dependency tree... Done",
      "Reading state information... Done",
      "Calculating upgrade... Done",
      "The following packages will be upgraded:",
      "  " + names.join(" "),
      `${names.length} upgraded, 0 newly installed, 0 to remove and 0 not upgraded.`,
      "Need to get 2,148 kB of archives.",
      `Do you want to continue? [Y/n] Y${rest.length ? "" : "   (this practice machine answers Y for you)"}`,
      ...m.upgradable.map((p, i) => `Get:${i + 1} http://mirror.example.net/ubuntu ${p.suite}/main amd64 ${p.name} amd64 ${p.to}`),
      ...m.upgradable.map((p) => `Setting up ${p.name} (${p.to}) ...`),
      "Processing triggers for man-db ...",
    ].join("\n") + "\n";
    m.upgradable = [];
    const ssh = findService(m, "ssh");
    if (ssh && ssh.active && names.includes("openssh-server")) {
      stopService(m, ssh);
      startService(m, ssh);
    }
    return { out, explain: "apt upgrade downloaded and installed every waiting update. Keeping software up to date closes known holes before attackers can use them; it is the single most effective habit on a server.", meta: { sub } };
  }
  if (sub === "install" || sub === "remove" || sub === "purge") return { err: `E: apt ${sub} is not part of this practice machine.`, ok: false, explain: "This practice machine understands apt update, apt list --upgradable and apt upgrade." };
  return { err: "apt: try apt update, apt list --upgradable or apt upgrade", ok: false, explain: "apt is the package manager: the tool that installs and updates software on Ubuntu and Debian." };
};

const sha256sum: Impl = (ctx, args) => {
  const f = shortFlags(args, "c");
  if (f.bad) return badOption("sha256sum", f.bad);
  if (f.rest.length === 0) return { err: "sha256sum: missing file name.", ok: false, explain: "sha256sum needs a file: sha256sum FILE." };
  const out: string[] = [];
  const errs: string[] = [];
  const targets: string[] = [];
  if (f.flags.includes("c")) {
    let failed = 0;
    for (const listFile of f.rest) {
      const r = readFile(ctx, "sha256sum", listFile);
      if (r.err) {
        errs.push(r.err);
        continue;
      }
      for (const l of lines(r.text ?? "")) {
        const mm = /^([0-9a-f]{64})\s+\*?(.+)$/.exec(l.trim());
        if (!mm) continue;
        const fr = readFile(ctx, "sha256sum", mm[2]);
        if (fr.err) {
          errs.push(fr.err);
          out.push(`${mm[2]}: FAILED open or read`);
          failed++;
          continue;
        }
        targets.push(fr.abs);
        const okHash = sha256Hex(fr.text ?? "") === mm[1];
        if (!okHash) failed++;
        out.push(`${mm[2]}: ${okHash ? "OK" : "FAILED"}`);
      }
    }
    if (failed) errs.push(`sha256sum: WARNING: ${failed} computed checksum${failed === 1 ? " did" : "s did"} NOT match`);
    return { out: joinLines(out), err: errs.join("\n"), ok: errs.length === 0, explain: failed ? "sha256sum -c worked out each file's fingerprint and compared it with the published list. A FAILED line means the file is not the one the publisher released: do not run it." : "sha256sum -c worked out each file's fingerprint and compared it with the published list for you. OK means the file is exactly what the publisher released.", flags: f.flags, targets, meta: { check: true, failed } };
  }
  for (const p of f.rest) {
    const r = readFile(ctx, "sha256sum", p);
    if (r.err) {
      errs.push(r.err);
      continue;
    }
    targets.push(r.abs);
    out.push(`${sha256Hex(r.text ?? "")}  ${p}`);
  }
  return { out: joinLines(out), err: errs.join("\n"), ok: errs.length === 0, explain: targets.length ? "sha256sum worked out the file's fingerprint: a long number that changes completely if even one byte of the file changes. Compare it with the value the publisher lists. If they match, the file is genuine." : "sha256sum could not read that file.", targets };
};

const uname: Impl = (ctx, args) => {
  const m = ctx.m;
  const f = shortFlags(args, "asnrm");
  if (f.bad) return badOption("uname", f.bad);
  const parts: string[] = [];
  const fl = f.flags || "s";
  if (fl.includes("a")) parts.push("Linux", m.host, m.os.kernel, "#52-Ubuntu SMP PREEMPT_DYNAMIC", "x86_64", "x86_64", "x86_64", "GNU/Linux");
  else {
    if (fl.includes("s")) parts.push("Linux");
    if (fl.includes("n")) parts.push(m.host);
    if (fl.includes("r")) parts.push(m.os.kernel);
    if (fl.includes("m")) parts.push("x86_64");
  }
  return { out: parts.join(" ") + "\n", explain: fl.includes("a") ? "uname -a printed the kernel (the core of Linux) this machine runs: its name, the host name, its version and the processor type. Attackers run this first to see which flaws might apply." : "uname printed the name of the operating system's core: Linux." };
};

const hostname: Impl = (ctx) => ({ out: ctx.m.host + "\n", explain: `hostname printed this machine's name: ${ctx.m.host}. Checking it before you run anything risky is how you avoid doing the right thing on the wrong server.` });
const date: Impl = (ctx) => ({ out: ctx.m.clock.date + "\n", explain: "date printed the machine's clock. Times in logs come from this clock, so it matters that it is right." });

const BUILTINS = new Set(["cd", "history", "help", "echo", "pwd", "kill", "clear"]);
const which: Impl = (ctx, args) => {
  if (args.length === 0) return { ok: false, explain: "which needs the name of a command." };
  const out: string[] = [];
  for (const a of args) {
    if (a === "cd" || a === "history" || a === "help") continue;
    if (COMMANDS[a] || a === "sudo") out.push(`/usr/bin/${a}`);
  }
  return { out: joinLines(out), ok: out.length === args.length, explain: out.length ? `which showed where the program file for ${args.join(", ")} lives. Commands are just programs stored in folders like /usr/bin.` : `${args.join(", ")} is not a program file here${args.some((a) => BUILTINS.has(a)) ? " (cd and history are built into the shell itself)" : ""}.` };
};

const history: Impl = (ctx) => ({ out: joinLines(ctx.m.history.map((h, i) => `${String(i + 1).padStart(5)}  ${h}`)), explain: "history listed the commands typed in this session. On a real server ~/.bash_history keeps them, which is also why investigators read it after a break-in." });

const clear: Impl = () => ({ clear: true, explain: "" });

export const MAN: Record<string, [string, string]> = {
  pwd: ["pwd - print the folder you are in.", "Short for print working directory. Run it whenever you are not sure where you are."],
  ls: ["ls - list what is in a folder.", "-l long form (permissions, owner, size), -a include hidden files, -h readable sizes. ls -la shows everything."],
  cd: ["cd - change folder.", "cd /var/log goes there; cd .. goes up one; cd on its own goes home."],
  cat: ["cat - print a file to the screen.", "Short for concatenate. Good for short files; for long ones use head, tail or grep."],
  less: ["less - read a long file a screen at a time.", "On a real machine: space for the next page, q to quit. Here it prints the file."],
  head: ["head - show the first lines of a file.", "head -n 20 FILE shows the first 20. Default is 10."],
  tail: ["tail - show the last lines of a file.", "tail -n 20 FILE shows the last 20. Logs add to the bottom, so tail shows the newest."],
  grep: ["grep - keep only the lines that match.", "grep WORD FILE. -i ignore case, -v invert (lines that do NOT match), -c count, -n line numbers."],
  wc: ["wc - count lines, words and bytes.", "wc -l counts lines. Put it at the end of a pipe to count results."],
  sort: ["sort - put lines in order.", "-n sorts by number, -r reverses. sort | uniq -c | sort -nr ranks the most common lines."],
  uniq: ["uniq - squash repeated lines next to each other.", "uniq -c puts a count in front of each. Sort first so repeats sit together."],
  cut: ["cut - pick columns out of each line.", "cut -d ' ' -f 11 splits on spaces and keeps field 11."],
  awk: ["awk - a small language for working on columns of text.", "awk '{print $11}' prints the 11th word of every line. Keep the single quotes."],
  find: ["find - search folders for files.", "find /etc -name '*.conf', -type f files only, -user NAME, -perm -o+w (anyone can write)."],
  whoami: ["whoami - print your account name.", "Under sudo it prints root."],
  id: ["id - print your account number and groups.", "Being in the sudo group is what lets an account borrow root."],
  chmod: ["chmod - change who can read, write or run a file.", "chmod 640 FILE, or with letters: chmod o-w FILE takes write away from others."],
  chown: ["chown - change who owns a file.", "sudo chown USER:GROUP FILE. Only root can give a file away."],
  touch: ["touch - create an empty file.", "Or update the date on one that exists."],
  mkdir: ["mkdir - make a folder.", "mkdir -p a/b/c makes the whole path."],
  rm: ["rm - delete files.", "There is no recycle bin. rm -r deletes a folder and everything in it. Check where you are first."],
  cp: ["cp - copy a file.", "cp FROM TO."],
  mv: ["mv - move or rename a file.", "mv old.txt new.txt renames."],
  echo: ["echo - print some text.", "Mostly used in scripts, or to feed text into a pipe."],
  ps: ["ps - list running processes.", "ps aux shows every process with its owner, PID and CPU use."],
  top: ["top - the busiest processes, live.", "On a real machine it refreshes until you press q. Here it shows one snapshot."],
  kill: ["kill - stop a process by its number (PID).", "kill PID asks politely; kill -9 PID forces it. Other people's processes need sudo."],
  ss: ["ss - show network sockets.", "ss -tulpn lists every listening port (t tcp, u udp, l listening, p program, n numbers)."],
  netstat: ["netstat - the older tool for network sockets.", "netstat -tulpn shows the same listening ports as ss -tulpn."],
  systemctl: ["systemctl - control services.", "status, start, stop, restart, enable (start at boot), disable (do not start at boot)."],
  apt: ["apt - install and update software (Ubuntu, Debian).", "sudo apt update fetches the lists; apt list --upgradable shows what is waiting; sudo apt upgrade installs it."],
  sha256sum: ["sha256sum - work out a file's fingerprint.", "Compare it with the publisher's value. sha256sum -c SHA256SUMS does the comparing for you."],
  uname: ["uname - print the system's core name.", "uname -a prints the kernel version and more."],
  hostname: ["hostname - print this machine's name.", "Check it before anything risky: right command, wrong server is a classic mistake."],
  date: ["date - print the date and time.", "Log times come from this clock."],
  which: ["which - show where a command's program file lives.", "which ls prints /usr/bin/ls."],
  history: ["history - list the commands typed so far.", "Up and down arrows also step through them."],
  clear: ["clear - wipe the screen.", "Nothing is lost; it only tidies the view."],
  help: ["help - list what this practice machine understands.", ""],
  man: ["man - show the manual for a command.", "On a real machine the manual is long; here it is two plain lines."],
  nano: ["nano - a simple text editor.", "nano FILE opens it. sudo nano FILE for system settings files. Here: Save and Exit buttons."],
  sudo: ["sudo - run one command as root.", "sudo COMMAND. On a real machine it asks for your own password and logs what you ran."],
};

const man: Impl = (_ctx, args) => {
  if (!args[0]) return { err: "What manual page do you want?\nFor example, try 'man man'.", ok: false, explain: "man needs the name of a command, such as man ls." };
  const page = MAN[args[0]];
  if (!page) return { err: `No manual entry for ${args[0]}`, ok: false, explain: "This practice machine has short manual pages for the commands it understands. Type help to see them." };
  return { out: `${page[0]}\n${page[1] ? page[1] + "\n" : ""}`, explain: `man showed the manual for ${args[0]}. Real manual pages run to many screens; these are trimmed to two lines.` };
};

const help: Impl = () => ({
  out: [
    "This practice machine understands:",
    "  Finding your way   pwd  ls  cd  cat  less  head  tail  man  clear  history",
    "  Searching          grep  find  wc  sort  uniq  cut  awk  (join them with |)",
    "  Who and what       whoami  id  hostname  uname  date  which",
    "  Files              touch  mkdir  cp  mv  rm  chmod  chown  nano  echo",
    "  Processes          ps  top  kill  ss  netstat  systemctl",
    "  Updates            apt  sha256sum",
    "  Borrow root        sudo COMMAND",
    "Type man NAME for two plain lines on any of them.",
  ].join("\n") + "\n",
  explain: "help listed every command this practice machine knows. Real Linux has thousands; these are the ones a defender uses daily.",
});

const nano: Impl = (ctx, args) => {
  const files = args.filter((a) => !a.startsWith("-"));
  if (files.length !== 1) return { err: "nano: open one file at a time on this practice machine: nano FILE", ok: false, explain: "nano needs the name of one file to open." };
  const shown = files[0];
  const abs = resolvePath(ctx.m, shown);
  const r = lookup(ctx.m, ctx.user, abs);
  if (r.node?.kind === "dir") return { err: `nano: ${shown} is a directory`, ok: false, explain: "That is a folder. nano opens files." };
  let readable = true;
  let writable = true;
  let content = "";
  const exists = !!r.node;
  if (r.node && r.node.kind === "file") {
    readable = can(ctx.m, ctx.user, r.node, 4);
    writable = can(ctx.m, ctx.user, r.node, 2);
    content = readable ? r.node.content : "";
  } else if (r.err === "EACCES") {
    readable = false;
    writable = false;
  } else {
    writable = !parentWritable(ctx, abs).err;
  }
  return { nano: { path: abs, shown, content, exists, readable, writable, sudo: ctx.sudo }, explain: writable ? `nano opened ${shown} for editing.` : `nano opened ${shown}, but you cannot save changes to it as ${ctx.user}. For system settings files, open them with sudo nano.`, targets: [abs] };
};

const COMMANDS: Record<string, Impl> = {
  pwd, ls, cd, cat: catLike("cat"), less: catLike("less"), more: catLike("more"), head: headTail("head"), tail: headTail("tail"),
  grep, wc, sort: sortCmd, uniq, cut, awk, find, whoami, id, chmod, chown, touch, mkdir, rm, cp: copyOrMove("cp"), mv: copyOrMove("mv"),
  echo, ps, top, kill, ss: ssLike("ss"), netstat: ssLike("netstat"), systemctl, apt, "apt-get": apt, sha256sum, uname, hostname, date,
  which, history, clear, help, man, nano,
};

export const COMMAND_NAMES = Object.keys(COMMANDS).concat("sudo").sort();

/* ------------------------------------------------------------------ run */

function runStage(m: Machine, words: string[], stdin: string | null): { o: Out; cmd: string; args: string[]; sudo: boolean } {
  let sudo = false;
  let w = words;
  if (w[0] === "sudo") {
    const nxt = w[1];
    if (nxt === undefined) return { cmd: "sudo", args: [], sudo: false, o: { err: "usage: sudo COMMAND\nType a command after sudo, such as sudo cat /etc/shadow.", ok: false, explain: "sudo runs ONE command as root. Put the command after it." } };
    if (nxt === "-l") return { cmd: "sudo", args: ["-l"], sudo: true, o: { out: `User ${m.user} may run the following commands on ${m.host}:\n    (ALL : ALL) ALL\n`, explain: `sudo -l listed what ${m.user} may do as root: anything, because ${m.user} is in the sudo group. That is a lot of trust, which is why sudo logs every use.` } };
    if (nxt === "-i" || nxt === "-s" || nxt === "su" || nxt === "bash" || (nxt === "-u" && w[2] === "root" && w.length === 3)) return { cmd: "sudo", args: w.slice(1), sudo: true, o: { err: "This practice machine keeps you as analyst.", ok: false, explain: "Becoming root for a whole session is exactly the habit to avoid: one slip and nothing stops you. Put sudo in front of each command that needs it instead." } };
    if (nxt.startsWith("-")) return { cmd: "sudo", args: w.slice(1), sudo: true, o: { err: `sudo: option ${nxt} is not part of this practice machine`, ok: false, explain: "Use sudo followed by the command, such as sudo ls /root." } };
    sudo = true;
    w = w.slice(1);
  }
  const [cmd, ...args] = w;
  if (cmd === "su" || cmd === "exit" || cmd === "logout") {
    return { cmd, args, sudo, o: { err: cmd === "su" ? "su: Authentication failure" : "", ok: cmd !== "su", explain: cmd === "su" ? "su switches to another account for a whole session and needs that account's password. Nobody should work as root all day; use sudo for single commands instead." : "This practice machine stays open. Use Reset machine to start again from scratch." } };
  }
  const impl = COMMANDS[cmd];
  if (!impl) {
    return { cmd, args, sudo, o: { err: sudo ? `sudo: ${cmd}: command not found` : `${cmd}: command not found\nType help to see what this practice machine understands.`, ok: false, explain: /^[A-Z]/.test(cmd) && COMMANDS[cmd.toLowerCase()] ? `Linux commands are case-sensitive: try ${cmd.toLowerCase()}, all lower case.` : "The shell found no program with that name. Check the spelling; commands are lower case." } };
  }
  const ctx: Ctx = { m, sudo, user: sudo ? "root" : m.user, stdin };
  return { cmd, args, sudo, o: impl(ctx, args) };
}

/* Run one line typed at the prompt. Returns a new machine (the input is never
 * changed) and what to show. */
export function run(machine: Machine, rawLine: string): { machine: Machine; result: RunResult } {
  const m = clone(machine);
  const line = rawLine.trim();
  const prompt = promptFor(machine);
  const base: RunResult = { line, prompt, out: "", err: "", explain: "", stages: [], cwdBefore: m.cwd, cwdAfter: m.cwd };
  if (!line) return { machine: m, result: base };
  m.history.push(line);
  const parsed = parseLine(line);
  if (!parsed.ok) return { machine: m, result: { ...base, err: parsed.message, explain: "Nothing ran." } };
  let stdin: string | null = null;
  const errs: string[] = [];
  const explains: string[] = [];
  let clear = false;
  let nanoOpen: NanoOpen | undefined;
  const stages: StageRec[] = [];
  for (let i = 0; i < parsed.pipeline.length; i++) {
    const words = parsed.pipeline[i].flatMap((t) => expandGlob(m, t));
    const { o, cmd, args, sudo } = runStage(m, words, stdin);
    if (o.err) errs.push(o.err);
    const piece = parsed.pipeline.length > 1 ? o.short ?? o.explain : o.explain;
    if (piece) explains.push(i === 0 ? piece : "Then " + piece);
    if (o.clear) clear = true;
    if (o.nano) nanoOpen = o.nano;
    stdin = o.out ?? "";
    stages.push({ cmd, args, sudo, ok: o.ok !== false, flags: o.flags ?? "", targets: o.targets ?? [], out: o.out ?? "", err: o.err ?? "", meta: o.meta ?? {} });
  }
  if (parsed.pipeline.length > 1) explains.unshift("The pipe | passed each command's output straight into the next, like a conveyor belt.");
  if (stages.some((s) => s.sudo) && !explains.some((e) => e.includes("sudo"))) explains.push("sudo ran it as root, for this one command only.");
  const result: RunResult = { ...base, out: stdin ?? "", err: errs.join("\n"), explain: explains.join(" "), stages, cwdAfter: m.cwd, clear: clear || undefined, nano: nanoOpen };
  return { machine: m, result };
}

/* Save from the nano editor. `asRoot` is whether nano was opened with sudo. */
export function saveFile(machine: Machine, abs: string, content: string, asRoot: boolean): { machine: Machine; ok: boolean; message: string } {
  const m = clone(machine);
  const user = asRoot ? "root" : m.user;
  const ctx: Ctx = { m, sudo: asRoot, user, stdin: null };
  const r = lookup(m, user, abs);
  const text = content.endsWith("\n") || content === "" ? content : content + "\n";
  const n = lines(text).length;
  if (r.node) {
    if (r.node.kind === "dir") return { machine, ok: false, message: `[ ${abs} is a directory ]` };
    if (!can(m, user, r.node, 2)) return { machine, ok: false, message: `[ Error writing ${abs}: Permission denied ]` };
    r.node.content = text;
    r.node.size = undefined;
    r.node.mtime = m.clock.stamp;
    return { machine: m, ok: true, message: `[ Wrote ${n} line${n === 1 ? "" : "s"} ]` };
  }
  const pw = parentWritable(ctx, abs);
  if (pw.err) return { machine, ok: false, message: `[ Error writing ${abs}: ${pw.err === "EACCES" ? "Permission denied" : "No such file or directory"} ]` };
  pw.dir!.children[basename(abs)] = newFile(ctx, text, 0o644);
  return { machine: m, ok: true, message: `[ Wrote ${n} line${n === 1 ? "" : "s"} ]` };
}

/* ------------------------------------------------------------ completion */

function commonPrefix(xs: string[]): string {
  if (xs.length === 0) return "";
  let p = xs[0];
  for (const x of xs) while (!x.startsWith(p)) p = p.slice(0, -1);
  return p;
}

/* Tab completion for the word under the cursor (the end of the line):
 * command names in command position, paths everywhere else. */
export function complete(m: Machine, line: string): { line: string; options: string[] } {
  const lastBreak = Math.max(line.lastIndexOf(" "), line.lastIndexOf("|"));
  const before = line.slice(0, lastBreak + 1);
  const word = line.slice(lastBreak + 1);
  const prevWords = before.split("|").pop()!.trim().split(/\s+/).filter(Boolean);
  const commandPos = prevWords.length === 0 || (prevWords.length === 1 && prevWords[0] === "sudo");
  if (commandPos) {
    const opts = COMMAND_NAMES.filter((c) => c.startsWith(word));
    if (opts.length === 1) return { line: before + opts[0] + " ", options: [] };
    const cp = commonPrefix(opts);
    return { line: before + (cp.length > word.length ? cp : word), options: opts.length > 1 ? opts : [] };
  }
  const slash = word.lastIndexOf("/");
  const dirPart = slash >= 0 ? word.slice(0, slash + 1) : "";
  const partial = slash >= 0 ? word.slice(slash + 1) : word;
  const dirAbs = resolvePath(m, dirPart || ".");
  const d = lookup(m, m.user, dirAbs);
  if (!d.node || d.node.kind !== "dir" || !can(m, m.user, d.node, 4)) return { line, options: [] };
  const names = Object.keys(d.node.children).filter((n) => n.startsWith(partial) && (partial.startsWith(".") || !n.startsWith("."))).sort(byName);
  if (names.length === 0) return { line, options: [] };
  const dirNode = d.node;
  const suffix = (n: string) => (dirNode.children[n].kind === "dir" ? "/" : " ");
  if (names.length === 1) return { line: before + dirPart + names[0] + suffix(names[0]), options: [] };
  const cp = commonPrefix(names);
  return { line: before + dirPart + (cp.length > partial.length ? cp : partial), options: names.map((n) => n + (dirNode.children[n].kind === "dir" ? "/" : "")) };
}

/* ---------------------------------------------------------- building a box */

export const ACCOUNTS: Account[] = [
  { name: "root", uid: 0, gid: 0, groups: [], home: "/root", shell: "/bin/bash", gecos: "root" },
  { name: "daemon", uid: 1, gid: 1, groups: [], home: "/usr/sbin", shell: "/usr/sbin/nologin", gecos: "daemon" },
  { name: "www-data", uid: 33, gid: 33, groups: [], home: "/var/www", shell: "/usr/sbin/nologin", gecos: "www-data" },
  { name: "syslog", uid: 104, gid: 104, groups: ["adm"], home: "/nonexistent", shell: "/usr/sbin/nologin" },
  { name: "sshd", uid: 105, gid: 65534, groups: [], home: "/run/sshd", shell: "/usr/sbin/nologin" },
  { name: "analyst", uid: 1000, gid: 1000, groups: ["adm", "sudo"], home: "/home/analyst", shell: "/bin/bash", gecos: "Security Analyst" },
  { name: "deploy", uid: 1001, gid: 1001, groups: ["sudo"], home: "/home/deploy", shell: "/bin/bash", gecos: "Deploy bot" },
  { name: "admin", uid: 1002, gid: 1002, groups: [], home: "/home/admin", shell: "/bin/bash", gecos: "Old admin account" },
  { name: "test", uid: 1003, gid: 1003, groups: [], home: "/home/test", shell: "/bin/bash", gecos: "Test account" },
  { name: "hr", uid: 1004, gid: 1004, groups: ["payroll"], home: "/home/hr", shell: "/bin/bash", gecos: "HR system" },
  { name: "appsvc", uid: 1005, gid: 1005, groups: [], home: "/srv/app", shell: "/usr/sbin/nologin", gecos: "App service" },
];

export const GROUP_IDS: Record<string, number> = {
  root: 0, daemon: 1, adm: 4, sudo: 27, "www-data": 33, shadow: 42, syslog: 104, nogroup: 65534,
  analyst: 1000, deploy: 1001, admin: 1002, test: 1003, hr: 1004, appsvc: 1005, payroll: 1100,
};

export function file(content: string, owner = "root", group = "root", mode = 0o644, extra: Partial<FileNode> = {}): FileNode {
  return { kind: "file", owner, group, mode, content, ...extra };
}
export function dir(children: Record<string, VNode>, owner = "root", group = "root", mode = 0o755, extra: Partial<DirNode> = {}): DirNode {
  return { kind: "dir", owner, group, mode, children, ...extra };
}

/* Put a node at an absolute path, creating root-owned folders on the way. */
export function put(root: DirNode, abs: string, node: VNode): void {
  const parts = abs.split("/").filter(Boolean);
  let cur = root;
  for (let i = 0; i < parts.length - 1; i++) {
    const next = cur.children[parts[i]];
    if (!next || next.kind !== "dir") cur.children[parts[i]] = dir({});
    cur = cur.children[parts[i]] as DirNode;
  }
  cur.children[parts[parts.length - 1]] = node;
}

const BIN = String.fromCharCode(0x7f) + "ELF (a compiled program; not readable text)\n";

export function passwdFile(): string {
  return joinLines(ACCOUNTS.map((a) => `${a.name}:x:${a.uid}:${a.gid}:${a.gecos ?? ""}:${a.home}:${a.shell}`));
}
export function groupFile(): string {
  return joinLines(Object.entries(GROUP_IDS).map(([g, gid]) => `${g}:x:${gid}:${ACCOUNTS.filter((a) => a.groups.includes(g)).map((a) => a.name).join(",")}`));
}

/* The bones every scenario shares: a small, believable Ubuntu server. */
export function baseFs(host: string): DirNode {
  const root = dir({});
  const binNames = ["bash", "cat", "chmod", "chown", "cp", "date", "echo", "grep", "hostname", "less", "ls", "mkdir", "more", "mv", "nano", "ps", "pwd", "rm", "ss", "touch", "uname", "which"];
  const usrBin = ["apt", "apt-get", "awk", "cut", "find", "head", "id", "kill", "man", "netstat", "sha256sum", "sort", "sudo", "systemctl", "tail", "top", "uniq", "wc", "whoami"];
  put(root, "/usr/bin", dir(Object.fromEntries([...binNames, ...usrBin].sort().map((n) => [n, file(BIN, "root", "root", n === "sudo" ? 0o4755 : 0o755, { size: 35000 + n.length * 1371 })]))));
  put(root, "/usr/sbin", dir({ sshd: file(BIN, "root", "root", 0o755, { size: 921288 }), cron: file(BIN, "root", "root", 0o755, { size: 47432 }), rsyslogd: file(BIN, "root", "root", 0o755, { size: 731256 }) }));
  put(root, "/usr/local/bin", dir({}));
  put(root, "/boot", dir({ "vmlinuz-6.8.0-52-generic": file(BIN, "root", "root", 0o600, { size: 14965128 }) }));
  put(root, "/etc", dir({}));
  put(root, "/etc/hostname", file(host + "\n"));
  put(root, "/etc/hosts", file(`127.0.0.1 localhost\n127.0.1.1 ${host}\n`));
  put(root, "/etc/os-release", file('PRETTY_NAME="Ubuntu 24.04.1 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"\nVERSION="24.04.1 LTS (Noble Numbat)"\nVERSION_CODENAME=noble\nID=ubuntu\nID_LIKE=debian\nHOME_URL="https://www.ubuntu.com/"\n'));
  put(root, "/etc/passwd", file(passwdFile()));
  put(root, "/etc/group", file(groupFile()));
  put(root, "/etc/shadow", file(
    joinLines(ACCOUNTS.map((a) => (a.shell.endsWith("nologin") ? `${a.name}:*:20079:0:99999:7:::` : `${a.name}:$y$j9T$PRACTICEONLY${a.uid}$notarealhashjustastandin${a.name.length}Xq:20079:0:99999:7:::`))),
    "root", "shadow", 0o640,
  ));
  put(root, "/etc/sudoers", file("# Members of group sudo may run any command as root\n%sudo   ALL=(ALL:ALL) ALL\n", "root", "root", 0o440));
  put(root, "/etc/ssh/sshd_config", file(SSHD_HARDENED));
  put(root, "/etc/crontab", file("# m h dom mon dow user command\n17 *    * * *   root    cd / && run-parts --report /etc/cron.hourly\n"));
  put(root, "/home", dir({}));
  put(root, "/home/analyst", dir({
    ".bashrc": file("# ~/.bashrc: settings for your shell\nalias ll='ls -alF'\n", "analyst", "analyst", 0o644),
    ".profile": file("# ~/.profile: runs when you log in\n", "analyst", "analyst", 0o644),
    ".bash_history": file("", "analyst", "analyst", 0o600),
    ".ssh": dir({ authorized_keys: file("ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIPRACTICEKEYONLYnotarealkey analyst@laptop\n", "analyst", "analyst", 0o600) }, "analyst", "analyst", 0o700),
  }, "analyst", "analyst", 0o750));
  put(root, "/root", dir({ ".bashrc": file("# root's shell settings\n", "root", "root", 0o644), "notes.txt": file("Only root can read this folder.\n", "root", "root", 0o600) }, "root", "root", 0o700));
  put(root, "/tmp", dir({}, "root", "root", 0o1777));
  put(root, "/srv", dir({}));
  put(root, "/var", dir({}));
  put(root, "/var/log", dir({}, "root", "syslog", 0o775));
  put(root, "/var/log/syslog", file(`Dec 19 06:25:01 ${host} CRON[1882]: (root) CMD (test -x /usr/sbin/anacron || run-parts --report /etc/cron.daily)\nDec 19 07:00:01 ${host} systemd[1]: Starting logrotate.service - Rotate log files...\nDec 19 07:00:01 ${host} systemd[1]: logrotate.service: Deactivated successfully.\n`, "syslog", "adm", 0o640));
  put(root, "/var/log/auth.log", file(`Dec 19 08:58:12 ${host} sshd[2210]: Accepted publickey for analyst from 198.51.100.20 port 51544 ssh2: ED25519 SHA256:PRACTICEONLY\nDec 19 08:58:12 ${host} sshd[2210]: pam_unix(sshd:session): session opened for user analyst(uid=1000) by analyst(uid=0)\n`, "syslog", "adm", 0o640));
  put(root, "/var/log/kern.log", file(`Dec 19 06:00:00 ${host} kernel: [    0.000000] Linux version 6.8.0-52-generic\n`, "syslog", "adm", 0o640));
  put(root, "/var/log/dpkg.log", file("2026-12-12 06:14:22 status installed tzdata:all 2026a-0ubuntu0.24.04\n", "root", "root", 0o644));
  put(root, "/var/log/apt", dir({ "history.log": file("Start-Date: 2026-12-12  06:14:02\nCommandline: apt upgrade -y\nUpgrade: tzdata:amd64 (2025b, 2026a)\nEnd-Date: 2026-12-12  06:14:23\n", "root", "root", 0o644) }));
  put(root, "/var/www", dir({ html: dir({ "index.html": file("<h1>It works</h1>\n", "www-data", "www-data", 0o644) }, "www-data", "www-data") }));
  return root;
}

export const SSHD_HARDENED = "# sshd_config: settings for the SSH server\nPort 22\nPermitRootLogin prohibit-password\nPasswordAuthentication no\nPubkeyAuthentication yes\nX11Forwarding no\n";

export const DEFAULT_CLOCK: Clock = { date: "Sat Dec 19 09:14:07 GMT 2026", stamp: "Dec 19 09:14", hhmm: "09:14", up: "11:02", iso: "Sat 2026-12-19 09:14:07 GMT" };

/* Common services: ssh, cron, rsyslog. Scenarios add their own. */
export function sshService(): Service {
  return { unit: "ssh.service", aliases: ["ssh", "sshd"], description: "OpenBSD Secure Shell server", unitFile: "/usr/lib/systemd/system/ssh.service", active: true, enabled: true, since: "Fri 2026-12-18 22:12:03 GMT; 11h ago", procs: [{ user: "root", cpu: 0, mem: 0.2, vsz: 12188, rss: 7448, stat: "Ss", command: "sshd: /usr/sbin/sshd -D [listener] 0 of 10-100 startups" }], listens: [{ proto: "tcp", addr: "0.0.0.0", port: 22 }] };
}
export function cronService(): Service {
  return { unit: "cron.service", aliases: ["cron", "crond"], description: "Regular background program processing daemon", unitFile: "/usr/lib/systemd/system/cron.service", active: true, enabled: true, since: "Fri 2026-12-18 22:12:01 GMT; 11h ago", procs: [{ user: "root", cpu: 0, mem: 0.1, vsz: 6696, rss: 2720, stat: "Ss", command: "/usr/sbin/cron -f -P" }], listens: [] };
}
export function rsyslogService(): Service {
  return { unit: "rsyslog.service", aliases: ["rsyslog", "syslog"], description: "System Logging Service", unitFile: "/usr/lib/systemd/system/rsyslog.service", active: true, enabled: true, since: "Fri 2026-12-18 22:12:01 GMT; 11h ago", procs: [{ user: "syslog", cpu: 0, mem: 0.2, vsz: 222508, rss: 5632, stat: "Ssl", command: "/usr/sbin/rsyslogd -n -iNONE" }], listens: [] };
}

/* Assemble a machine: start every active service, add the extra processes,
 * and the analyst's own login shell. */
export function buildMachine(opts: {
  host: string;
  fs: DirNode;
  services: Service[];
  extraProcs?: (Omit<Proc, "ppid"> & { ppid?: number; listens?: { proto: "tcp" | "udp"; addr: string; port: number }[] })[];
  upgradable?: Pkg[];
  cwd?: string;
  clock?: Clock;
}): Machine {
  const m: Machine = {
    host: opts.host,
    user: "analyst",
    accounts: clone(ACCOUNTS),
    groupIds: { ...GROUP_IDS },
    cwd: opts.cwd ?? "/home/analyst",
    oldpwd: opts.cwd ?? "/home/analyst",
    fs: opts.fs,
    procs: [{ pid: 1, ppid: 0, user: "root", cpu: 0, mem: 0.3, vsz: 22316, rss: 13184, tty: "?", stat: "Ss", start: "Dec18", time: "0:04", command: "/sbin/init" }],
    listeners: [],
    services: [],
    upgradable: opts.upgradable ?? [],
    os: { pretty: "Ubuntu 24.04.1 LTS", kernel: "6.8.0-52-generic" },
    clock: opts.clock ?? DEFAULT_CLOCK,
    history: [],
    nextPid: 600,
  };
  for (const s of opts.services) {
    const wasActive = s.active;
    const copy = { ...s, active: false };
    m.services.push(copy);
    if (wasActive) {
      startService(m, copy);
      copy.since = s.since;
      for (const p of m.procs) if (p.unit === copy.unit) p.start = "Dec18";
    }
  }
  for (const p of opts.extraProcs ?? []) {
    const { listens, ...rest } = p;
    m.procs.push({ ppid: 1, ...rest });
    for (const l of listens ?? []) m.listeners.push({ ...l, pid: p.pid, program: procName(rest) });
  }
  m.procs.push({ pid: 2210, ppid: 1, user: "analyst", cpu: 0, mem: 0.1, vsz: 8948, rss: 5504, tty: "pts/0", stat: "Ss", start: "08:58", time: "0:00", command: "-bash" });
  m.nextPid = Math.max(m.nextPid, ...m.procs.map((p) => p.pid)) + 7;
  return m;
}
