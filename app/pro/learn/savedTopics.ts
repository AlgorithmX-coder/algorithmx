/* Saved topics on Cyber Pro: the rules, in one place, shared by the server
 * (app/lib/proSavedTopics.ts and /api/pro/saved) and the browser. Pure data
 * and pure functions: no Prisma, no React, so both sides import it.
 *
 * A learner can save any topic of a module to come back to. A topic id is
 * only accepted when it is one of the course's own (Module 18, the Code Lab,
 * has no topics to save), and an account keeps at most SAVED_TOPIC_CAP.
 *
 * TOPIC_TITLES is each topic's title as the lesson gives it, so the course
 * home can list saved topics without loading every lesson; savedTopics.test.ts
 * checks it against the lessons, so a renamed topic fails the test here. */

import { PRO_TOPIC_IDS } from "./proCourse";

export const SAVED_TOPIC_CAP = 50;

/** Every topic id a learner can save, in course order. */
export const SAVEABLE_TOPIC_IDS: readonly string[] = PRO_TOPIC_IDS.filter((id) => id !== "m18t1");
const SAVEABLE = new Set(SAVEABLE_TOPIC_IDS);

export function isSaveableTopicId(id: unknown): id is string {
  return typeof id === "string" && SAVEABLE.has(id);
}

/** The module a saved topic belongs to: "w1t*" is Module 3, "m{n}t*" is Module n. */
export function moduleOfSavedTopic(id: string): number | null {
  if (!isSaveableTopicId(id)) return null;
  if (id.startsWith("w1t")) return 3;
  return Number(id.slice(1, id.indexOf("t")));
}

/** Where a saved topic opens: its module page, straight into the topic. */
export function savedTopicHref(id: string): string | null {
  const n = moduleOfSavedTopic(id);
  if (n === null) return null;
  return `/pro/module${String(n).padStart(2, "0")}?topic=${encodeURIComponent(id)}`;
}

/** Which topic of its module (0 to 4) a saved topic is. */
export function savedTopicIndex(id: string): number | null {
  if (!isSaveableTopicId(id)) return null;
  return Number(id.slice(id.indexOf("t") + 1)) - 1;
}

export type SaveDecision =
  | { ok: true; next: string[]; changed: boolean }
  | { ok: false; reason: "invalid" | "full" };

/** Save or remove one topic on a list of saved ids (newest first). Saving a
 *  topic already saved, or removing one that is not, changes nothing and is
 *  fine, so a repeat request is harmless. A new save past the cap is refused. */
export function decideSave(current: readonly string[], topicId: unknown, save: boolean): SaveDecision {
  if (!isSaveableTopicId(topicId)) return { ok: false, reason: "invalid" };
  const has = current.includes(topicId);
  if (!save) return has ? { ok: true, next: current.filter((id) => id !== topicId), changed: true } : { ok: true, next: [...current], changed: false };
  if (has) return { ok: true, next: [...current], changed: false };
  if (current.length >= SAVED_TOPIC_CAP) return { ok: false, reason: "full" };
  return { ok: true, next: [topicId, ...current], changed: true };
}

/** Keep only ids that are still real topics, without repeats, in the order given. */
export function cleanSavedList(ids: readonly unknown[]): string[] {
  const out: string[] = [];
  for (const id of ids) if (isSaveableTopicId(id) && !out.includes(id)) out.push(id);
  return out.slice(0, SAVED_TOPIC_CAP);
}

export const SAVE_FULL_MESSAGE = `You have saved ${SAVED_TOPIC_CAP} topics, the most you can keep. Remove one to save another.`;
export const SAVE_FAILED_MESSAGE = "That did not save just now. Please try again.";

/** Every topic's title, by topic id, as the lessons give it. */
export const TOPIC_TITLES: Readonly<Record<string, string>> = {
  m1t1: "The CIA triad: what security is protecting",
  m1t2: "Threat, vulnerability, and risk",
  m1t3: "The kinds of defence: preventive, detective, corrective",
  m1t4: "Defence in depth and least privilege",
  m1t5: "Thinking like a defender, and an attacker",
  m2t1: "The journey of a message",
  m2t2: "IP and DNS: how you reach a website",
  m2t3: "HTTP, HTTPS and the padlock",
  m2t4: "Ports and protocols in plain English",
  m2t5: "Where each attack fits into the flow",
  w1t1: "How your password is really stored",
  w1t2: "How attackers crack the stolen file",
  w1t3: "Building passwords worth trusting",
  w1t4: "The second lock: multi-factor authentication",
  w1t5: "Lock down your own accounts",
  m4t1: "Why we encrypt",
  m4t2: "Symmetric vs asymmetric",
  m4t3: "Hashing vs encryption",
  m4t4: "HTTPS, TLS & certificates",
  m4t5: "Digital signatures & PKI",
  m5t1: "The Computer Misuse Act 1990",
  m5t2: "UK GDPR and data protection",
  m5t3: "Authorised testing, consent and scope",
  m5t4: "Responsible disclosure",
  m5t5: "Finish your Personal Security Audit",
  m6t1: "Who the attackers are, and why",
  m6t2: "The real cybercrime economy",
  m6t3: "The attack lifecycle: the kill chain",
  m6t4: "Reconnaissance and OSINT",
  m6t5: "How defenders use the same map",
  m7t1: "Why humans are the target",
  m7t2: "The phishing family",
  m7t3: "The psychology of the con",
  m7t4: "Reading a suspicious email",
  m7t5: "Spot, report, and test",
  m8t1: "The malware family tree",
  m8t2: "Ransomware: held hostage",
  m8t3: "How infection really happens",
  m8t4: "What malware does inside",
  m8t5: "A safe look at malware",
  m9t1: "How websites talk to databases",
  m9t2: "SQL injection: empty a database",
  m9t3: "Cross-site scripting (XSS)",
  m9t4: "Broken access control",
  m9t5: "The OWASP Top 10 & the fix mindset",
  m10t1: "Eavesdropping and the middleman",
  m10t2: "Wi-Fi attacks: the evil twin",
  m10t3: "Spoofing and impersonation",
  m10t4: "Denial of service",
  m10t5: "Moving sideways, and stopping it",
  m11t1: "What a vulnerability really is",
  m11t2: "The patch race",
  m11t3: "Reading a vulnerability report",
  m11t4: "Prioritising what to fix first",
  m11t5: "End-of-life, and the human problem",
  m12t1: "The Cyber Essentials five controls",
  m12t2: "Secure baselines & attack surface",
  m12t3: "Least privilege in practice",
  m12t4: "Patch & update management",
  m12t5: "Build a hardening checklist",
  m13t1: "What a SOC actually is",
  m13t2: "Tiers, roles & escalation",
  m13t3: "Alerts, events & incidents",
  m13t4: "The tools: SIEM & EDR",
  m13t5: "A day in the life & good triage",
  m14t1: "Logs as evidence",
  m14t2: "Triage a real capture",
  m14t3: "Searching at scale",
  m14t4: "Correlating into a story",
  m14t5: "Writing up a finding",
  m15t1: "Signatures vs behaviour",
  m15t2: "Indicators of compromise",
  m15t3: "Threat intelligence",
  m15t4: "Mapping to MITRE ATT&CK",
  m15t5: "Cutting through the noise",
  m16t1: "The incident-response lifecycle",
  m16t2: "Containment vs eradication",
  m16t3: "Evidence & chain of custody",
  m16t4: "Building an incident timeline",
  m16t5: "Tabletops & the incident report",
  m17t1: "What risk management really is",
  m17t2: "The frameworks",
  m17t3: "Policies, standards & controls",
  m17t4: "Third-party & supply-chain risk",
  m17t5: "Audits & evidence",
  m19t1: "Continuity & disaster recovery",
  m19t2: "Backups that survive ransomware",
  m19t3: "RTO and RPO",
  m19t4: "Redundancy & failover",
  m19t5: "Testing your recovery",
  m20t1: "The real entry roles",
  m20t2: "What each job actually does",
  m20t3: "The certification roadmap",
  m20t4: "The honest market",
  m20t5: "Your background as an asset",
  m21t1: "Your portfolio",
  m21t2: "CV & LinkedIn for cyber",
  m21t3: "Interview prep",
  m21t4: "Your home lab & staying current",
  m21t5: "The capstone",
  m22t1: "Your first ten minutes in a terminal",
  m22t2: "Who is allowed to touch what",
  m22t3: "Reading the machine's diary",
  m22t4: "What is running, and who is it talking to",
  m22t5: "Locking the front door",
};

/** The topic a link opens (?topic=<id>), as its place in the module, or null
 *  when the link names no topic of this module. */
export function deepLinkTopic(moduleTopicIds: readonly string[], search: string): number | null {
  const id = new URLSearchParams(search).get("topic");
  if (!id || !isSaveableTopicId(id)) return null;
  const i = moduleTopicIds.indexOf(id);
  return i >= 0 ? i : null;
}
