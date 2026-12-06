import { describe, expect, it } from "vitest";
import { complete, parseLine, peek, resolvePath, run, saveFile, sha256Hex, type Machine } from "./linuxSim";
import {
  ATTACKER_FAILS, ATTACKER_IP, AUTH_LOG, FAILED_TOTAL, LINUX_SCENARIOS, MALWARE_PID, firstTenMinutes, lockingTheDoor,
  readingTheDiary, sshdHardened, tickTasks, whatIsRunning, whoTouchesWhat, type LabEvent, type LinuxScenario,
} from "./linuxScenarios";

/* Run several lines in turn and return the last result plus the machine. */
function play(m0: Machine, ...lines: string[]) {
  let m = m0;
  let last = run(m, "").result;
  for (const l of lines) {
    const r = run(m, l);
    m = r.machine;
    last = r.result;
  }
  return { m, r: last };
}

describe("paths", () => {
  const m = firstTenMinutes.build();
  it("resolves ~, ., .. and relative paths against the working folder", () => {
    expect(resolvePath(m, "~")).toBe("/home/analyst");
    expect(resolvePath(m, "~/handover.txt")).toBe("/home/analyst/handover.txt");
    expect(resolvePath(m, "../../etc/./passwd")).toBe("/etc/passwd");
    expect(resolvePath(m, "/var/log/../log/nginx/")).toBe("/var/log/nginx");
    expect(resolvePath(m, "..")).toBe("/home");
    expect(resolvePath({ ...m, cwd: "/" }, "..")).toBe("/");
  });
  it("cd moves and the prompt follows", () => {
    const { m: a, r } = play(m, "cd /var/log", "pwd");
    expect(r.out).toBe("/var/log\n");
    expect(r.prompt).toBe("analyst@web01:/var/log$");
    const { r: back } = play(a, "cd", "pwd");
    expect(back.out).toBe("/home/analyst\n");
    expect(play(m, "cd nowhere").r.err).toContain("No such file or directory");
  });
  it("lists hidden files only with -a, and long form with -l", () => {
    expect(play(m, "ls").r.out).not.toContain(".bashrc");
    const la = play(m, "ls -la").r.out;
    expect(la).toContain(".bashrc");
    expect(la).toMatch(/-rw-r--r-- 1 analyst\s+analyst\s+\d+ Dec 18 17:41 handover.txt/);
    expect(play(m, "ls -z").r.err).toContain("invalid option -- 'z'");
  });
  it("expands a simple * glob", () => {
    expect(play(m, "ls /var/log/*.log").r.out).toContain("/var/log/auth.log");
  });
});

describe("parser", () => {
  it("keeps quoted words together and splits pipes", () => {
    const p = parseLine(`grep "Failed password" /var/log/auth.log | awk '{print $11}' | sort`);
    expect(p.ok).toBe(true);
    if (!p.ok) return;
    expect(p.pipeline.map((s) => s.map((t) => t.v))).toEqual([["grep", "Failed password", "/var/log/auth.log"], ["awk", "{print $11}"], ["sort"]]);
  });
  it("refuses redirection and chaining in plain words", () => {
    expect(parseLine("ls > out.txt").ok).toBe(false);
    expect(parseLine("ls && pwd").ok).toBe(false);
    expect(parseLine(`echo "open`).ok).toBe(false);
  });
  it("says command not found with a pointer to help", () => {
    const r = play(firstTenMinutes.build(), "dir").r;
    expect(r.err).toContain("dir: command not found");
    expect(r.err).toContain("Type help");
  });
});

describe("permissions", () => {
  const m = whoTouchesWhat.build();
  it("refuses /etc/shadow to the analyst and allows it under sudo", () => {
    const denied = play(m, "cat /etc/shadow").r;
    expect(denied.err).toBe("cat: /etc/shadow: Permission denied");
    expect(denied.out).toBe("");
    const ok = play(m, "sudo cat /etc/shadow").r;
    expect(ok.err).toBe("");
    expect(ok.out).toContain("analyst:$y$");
  });
  it("blocks walking into /root without sudo", () => {
    expect(play(m, "ls /root").r.err).toContain("Permission denied");
    expect(play(m, "cat /root/notes.txt").r.err).toContain("Permission denied");
    expect(play(m, "sudo cat /root/notes.txt").r.out).toContain("Only root");
    expect(play(m, "cd /root").r.err).toContain("Permission denied");
    expect(play(m, "sudo cd /root").r.err).toContain("sudo: cd: command not found");
  });
  it("chmod with octal needs ownership or sudo", () => {
    expect(play(m, "chmod 640 /srv/payroll/salaries.csv").r.err).toContain("Operation not permitted");
    const { m: after, r } = play(m, "sudo chmod 640 /srv/payroll/salaries.csv", "ls -l /srv/payroll");
    expect(peek(after, "/srv/payroll/salaries.csv")!.mode).toBe(0o640);
    expect(r.out).toMatch(/-rw-r----- 1 hr\s+payroll .* salaries.csv/);
  });
  it("chmod with letters changes only the named bits", () => {
    const { m: after } = play(m, "sudo chmod o-w /usr/local/bin/backup-sync.sh");
    expect(peek(after, "/usr/local/bin/backup-sync.sh")!.mode).toBe(0o775);
    const { m: x } = play(m, "touch notes.sh", "chmod u+x notes.sh", "chmod go-r notes.sh");
    expect(peek(x, "/home/analyst/notes.sh")!.mode).toBe(0o720);
  });
  it("find -perm spots the file everyone can write", () => {
    const r = play(m, "find /usr/local/bin -perm -o+w").r;
    expect(r.out).toBe("/usr/local/bin/backup-sync.sh\n");
    expect(play(m, "find /usr/local/bin -perm -002 -type f").r.out).toBe("/usr/local/bin/backup-sync.sh\n");
  });
  it("only root can give a file away", () => {
    expect(play(m, "touch a.txt", "chown hr a.txt").r.err).toContain("Operation not permitted");
    const { m: after } = play(m, "touch a.txt", "sudo chown hr:payroll a.txt");
    expect(peek(after, "/home/analyst/a.txt")!.owner).toBe("hr");
  });
  it("whoami and id tell the truth with and without sudo", () => {
    expect(play(m, "whoami").r.out).toBe("analyst\n");
    expect(play(m, "sudo whoami").r.out).toBe("root\n");
    expect(play(m, "id").r.out).toBe("uid=1000(analyst) gid=1000(analyst) groups=1000(analyst),4(adm),27(sudo)\n");
  });
});

describe("pipes on the auth log", () => {
  const m = readingTheDiary.build();
  it("has about 400 lines, one loud attacker and one quiet success", () => {
    const n = AUTH_LOG.split("\n").filter(Boolean).length;
    expect(n).toBeGreaterThan(350);
    expect(n).toBeLessThan(460);
    expect(ATTACKER_FAILS).toBeGreaterThan(200);
    expect(AUTH_LOG.match(/Accepted password/g)).toHaveLength(1);
    // Topic 3's Learn card quotes this exact line.
    expect(AUTH_LOG).toContain("Dec 19 01:31:57 web01 sshd[1415]: Accepted password for deploy from 203.0.113.45 port 40122 ssh2");
    expect(AUTH_LOG).not.toMatch(/\b(?!203\.0\.113\.|198\.51\.100\.|192\.0\.2\.|127\.0\.)\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/);
  });
  it("counts the failed lines two ways", () => {
    expect(play(m, `grep "Failed password" /var/log/auth.log | wc -l`).r.out).toBe(`${FAILED_TOTAL}\n`);
    expect(play(m, `grep -c "Failed password" /var/log/auth.log`).r.out).toBe(`${FAILED_TOTAL}\n`);
  });
  it("the classic pipeline ranks the attacker first, by awk or by cut", () => {
    const viaAwk = play(m, `grep "Failed password" /var/log/auth.log | awk '{print $11}' | sort | uniq -c | sort -nr | head`).r.out;
    const viaCut = play(m, `grep "Failed password" /var/log/auth.log | cut -d ' ' -f 11 | sort | uniq -c | sort -nr | head`).r.out;
    expect(viaAwk.split("\n")[0]).toBe(`${String(ATTACKER_FAILS).padStart(7)} ${ATTACKER_IP}`);
    expect(viaCut).toBe(viaAwk);
    expect(viaAwk.split("\n").filter(Boolean).length).toBe(6);
  });
  it("tail -n and -N agree", () => {
    const a = play(m, "tail -n 20 /var/log/auth.log").r.out;
    expect(a.split("\n").filter(Boolean)).toHaveLength(20);
    expect(play(m, "tail -20 /var/log/auth.log").r.out).toBe(a);
  });
  it("grep -v, -i and -n behave", () => {
    const acc = play(m, `grep ${ATTACKER_IP} /var/log/auth.log | grep Accepted`).r.out;
    expect(acc).toContain("Accepted password for deploy");
    expect(play(m, "grep -i accepted /var/log/auth.log | wc -l").r.out).toBe("3\n");
    expect(play(m, "grep -n Accepted /var/log/auth.log | head -n 1").r.out).toMatch(/^\d+:/);
    const all = play(m, "wc -l /var/log/auth.log").r.out;
    const notFailed = Number(play(m, `grep -v "Failed password" /var/log/auth.log | wc -l`).r.out);
    expect(Number(all.split(" ")[0])).toBe(notFailed + FAILED_TOTAL);
  });
});

describe("processes, sockets and services", () => {
  const m = whatIsRunning.build();
  it("shows the miner in ps and its port in ss, and kill removes both", () => {
    expect(play(m, "ps aux").r.out).toMatch(/www-data\s+4242\s+97\.3/);
    expect(play(m, "sudo ss -tulpn").r.out).toContain(`0.0.0.0:4444`);
    expect(play(m, "sudo ss -tulpn").r.out).toContain(`users:(("kworkerds",pid=${MALWARE_PID}`);
    expect(play(m, "ss -tulpn").r.out).not.toContain("kworkerds");
    expect(play(m, `kill ${MALWARE_PID}`).r.err).toContain("Operation not permitted");
    const { m: after, r } = play(m, `sudo kill -9 ${MALWARE_PID}`, "ps aux");
    expect(r.out).not.toContain("kworkerds");
    expect(play(after, "sudo ss -tulpn").r.out).not.toContain(":4444");
    expect(play(after, "sudo netstat -tulpn").r.out).not.toContain(":4444");
  });
  it("systemctl stop and disable close port 23 and survive a status check", () => {
    expect(play(m, "systemctl stop telnet").r.err).toContain("Access denied");
    const { m: after } = play(m, "sudo systemctl stop telnet", "sudo systemctl disable telnet");
    const st = play(after, "systemctl status telnet").r.out;
    expect(st).toContain("inactive (dead)");
    expect(st).toContain("disabled");
    expect(play(after, "sudo ss -tulpn").r.out).not.toMatch(/:23\s/);
    const { m: again } = play(after, "sudo systemctl start telnet");
    expect(play(again, "sudo ss -tulpn").r.out).toMatch(/0\.0\.0\.0:23\s/);
  });
});

describe("nano and updates", () => {
  const m = lockingTheDoor.build();
  it("saving from nano changes the file, and respects permissions", () => {
    const open = run(m, "nano /etc/ssh/sshd_config").result.nano!;
    expect(open.readable).toBe(true);
    expect(open.writable).toBe(false);
    const fixed = open.content.replace("PermitRootLogin yes", "PermitRootLogin no").replace("PasswordAuthentication yes", "PasswordAuthentication no");
    const refused = saveFile(m, open.path, fixed, false);
    expect(refused.ok).toBe(false);
    expect(refused.message).toContain("Permission denied");
    expect(sshdHardened(refused.machine)).toBe(false);
    const sudoOpen = run(m, "sudo nano /etc/ssh/sshd_config").result.nano!;
    expect(sudoOpen.writable).toBe(true);
    const saved = saveFile(m, sudoOpen.path, fixed, true);
    expect(saved.ok).toBe(true);
    expect(sshdHardened(saved.machine)).toBe(true);
    expect(play(saved.machine, "cat /etc/ssh/sshd_config").r.out).toContain("PermitRootLogin no");
  });
  it("apt needs sudo to install and empties the list", () => {
    expect(play(m, "apt list --upgradable").r.out).toContain("openssh-server/noble-security");
    expect(play(m, "apt upgrade").r.err).toContain("are you root?");
    const { m: after } = play(m, "sudo apt upgrade");
    expect(after.upgradable).toHaveLength(0);
  });
  it("sha256sum gives a real fingerprint that matches the published list", () => {
    expect(sha256Hex("")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    expect(sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    const { m: d, r } = play(m, "cd ~/Downloads", "sha256sum tool.tar.gz");
    const sums = play(d, "cat SHA256SUMS").r.out;
    expect(sums.split(" ")[0]).toBe(r.out.split(" ")[0]);
    expect(play(d, "sha256sum -c SHA256SUMS").r.out).toBe("tool.tar.gz: OK\n");
  });
});

describe("tab completion", () => {
  const m = firstTenMinutes.build();
  it("completes commands and paths", () => {
    expect(complete(m, "hostn").line).toBe("hostname ");
    expect(complete(m, "sudo systemc").line).toBe("sudo systemctl ");
    expect(complete(m, "cat hand").line).toBe("cat handover.txt ");
    expect(complete(m, "cd /var/l").line).toBe("cd /var/log/");
    expect(complete(m, "ls /var/log/a").options).toEqual(["apt/", "auth.log"]);
  });
});

/* Replay every task's exact-command hint, in order, and check every task
 * ticks. This is the promise to a learner on a phone: Type it for me always
 * gets you there. */
function replay(s: LinuxScenario): string[] {
  let m = s.build();
  let done: string[] = [];
  const fire = (ev: LabEvent) => {
    done = tickTasks(s, { m, ev }, done);
  };
  for (const t of s.tasks) {
    if (t.question) {
      fire({ kind: "answer", task: t.id, choice: t.question.answer });
      continue;
    }
    for (const line of t.exact) {
      const { machine, result } = run(m, line);
      m = machine;
      fire({ kind: "cmd", r: result });
      if (result.nano && t.edit) {
        const saved = saveFile(m, result.nano.path, t.edit.apply(result.nano.content), result.nano.sudo);
        m = saved.machine;
        fire({ kind: "save", path: result.nano.path, ok: saved.ok });
      }
    }
  }
  return done;
}

describe("every scenario can be finished from its hints alone", () => {
  for (const s of LINUX_SCENARIOS) {
    it(`${s.id}: all ${s.tasks.length} tasks tick`, () => {
      expect(replay(s)).toEqual(s.tasks.map((t) => t.id));
    });
  }
  it("a wrong answer does not tick the question", () => {
    const m = readingTheDiary.build();
    const q = readingTheDiary.tasks.find((t) => t.question)!;
    expect(tickTasks(readingTheDiary, { m, ev: { kind: "answer", task: q.id, choice: 0 } }, [])).toEqual([]);
  });
  it("is deterministic: two builds are identical", () => {
    for (const s of LINUX_SCENARIOS) expect(JSON.stringify(s.build())).toBe(JSON.stringify(s.build()));
  });
  it("uses only documentation address ranges in every file", () => {
    for (const s of LINUX_SCENARIOS) {
      const all = JSON.stringify(s.build());
      const ips = all.match(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/g) ?? [];
      for (const ip of ips) expect(ip).toMatch(/^(203\.0\.113\.|198\.51\.100\.|192\.0\.2\.|127\.0\.|0\.0\.0\.0)/);
    }
  });
});
