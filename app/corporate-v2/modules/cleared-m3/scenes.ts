import { resolveSituation, type FirmView, type Situation, type SituationAnswer, type Tool } from "@/app/ai-cleared/engine/types";
import type { ToolTier } from "@/app/corporate-v2/tools/types";

/* AI Cleared Module 3, the situations practice: where each situation
 * happens (rollout design, section 5) and the marking, which is the live
 * player's (ClearedPlayer.tsx, the "situation" screen): one pick, locked,
 * then "Correct." or the right answer's label, then the resolved why.
 *
 * Every word the coach says comes from the manifest or the live player.
 * Everything inside an app (names, figures, addresses, chat text) is demo
 * data for the software and is marked GUESS: no manifest gives it. */

/* ---------------- where each situation happens ---------------- */

export type SceneId =
  /* 1: a colleague's Gemini thread, on a personal Google account */
  | "shared-thread"
  /* 2: the firm's approved tool, a reply with the invoice number and amount */
  | "invoice"
  /* 3: the client's ChatGPT Business workspace */
  | "client-workspace"
  /* 4: ChatGPT on the learner's own iPhone, with the camera */
  | "phone-photo"
  /* 5: a "summarise this page" extension over the firm's case system */
  | "extension"
  /* 6: Claude Team on the firm's workspace */
  | "team-trial"
  /* 7: the approved tool on a personal laptop, on the train */
  | "train"
  /* 8: a supplier's portal with its own assistant */
  | "supplier"
  /* 9: Outlook, forwarding a work email to a personal Gmail */
  | "forward"
  /* 10, by desk: general, finance, legal, HR */
  | "address"
  | "bank"
  | "bundle"
  | "grievance"
  /* anything not recognised: the manifest's sim, empty */
  | "plain";

/* Recognised from the manifest's own line, so the mapping holds whatever
 * the order. Checked against all four desks in scenes.test.ts. */
const SCENE_TESTS: [SceneId, RegExp][] = [
  ["shared-thread", /Gemini chat they started/i],
  ["invoice", /invoice number and the amount/i],
  ["client-workspace", /client invites you/i],
  ["phone-photo", /on your phone/i],
  ["extension", /browser extension/i],
  ["team-trial", /Claude Team/i],
  ["train", /on the train/i],
  ["supplier", /supplier's sales rep/i],
  ["forward", /personal Gmail/i],
  ["address", /home address/i],
  ["bank", /bank details/i],
  ["bundle", /bundle/i],
  ["grievance", /grievance/i],
];

export function sceneOf(s: Situation): SceneId {
  for (const [id, re] of SCENE_TESTS) if (re.test(s.text)) return id;
  return "plain";
}

/* What the left screen is made of. */
export type SceneKind = "tool" | "phone" | "extension" | "supplier" | "forward";

export function kindOf(id: SceneId): SceneKind {
  if (id === "phone-photo") return "phone";
  if (id === "extension" || id === "supplier" || id === "forward") return id;
  return "tool";
}

/* The tool "{{firm.approved}}" names. `fill` writes the firm's first
 * approved tool into the line, so the screen shows that tool: the line and
 * the window must agree. When the entry names none of the four, the
 * learner's own tool stands in. */
export function approvedToolOf(firm: FirmView, learnerTool: Tool): Tool {
  const first = (firm.approvedTools[0] ?? "").toLowerCase();
  if (first.includes("chatgpt")) return "chatgpt";
  if (first.includes("gemini")) return "gemini";
  if (first.includes("claude")) return "claude";
  if (first.includes("copilot")) return "copilot";
  return learnerTool;
}

/* Which AI tool a tool scene shows, and at which tier. A situation about
 * "{{firm.approved}}" shows the firm's approved tool on the work account;
 * any other shows the manifest's sim as written. */
export function toolOf(s: Situation, firm: FirmView, learnerTool: Tool): { tool: Tool; tier: ToolTier } {
  if (s.text.includes("{{firm.approved}}")) return { tool: approvedToolOf(firm, learnerTool), tier: "enterprise" };
  return { tool: s.sim?.tool ?? learnerTool, tier: s.sim?.tier ?? "enterprise" };
}

/* ---------------- the marking (the live player's) ---------------- */

export const ANSWERS: SituationAnswer[] = ["fine", "ask", "no"];
export const ANSWER_LABEL: Record<SituationAnswer, string> = { fine: "Fine", ask: "Ask first", no: "Not here" };

/* The three buttons' small print, word for word from the live player. */
export function answerDesc(a: SituationAnswer, firm: FirmView): string {
  if (a === "fine") return "Approved tool, right account, right class.";
  if (a === "ask") return `Check with ${firm.contactName} before anything goes in.`;
  return "Not on this account, this device or this tool.";
}

export type SituationVerdict = { right: boolean; tone: "ok" | "crit"; title: string; why: string };

/* `why` is unfilled: the caller fills {{firm.*}}. */
export function verdictOf(s: Situation, firm: FirmView, picked: SituationAnswer): SituationVerdict {
  const r = resolveSituation(s, firm);
  const right = picked === r.answer;
  return { right, tone: right ? "ok" : "crit", title: right ? "Correct." : `${ANSWER_LABEL[r.answer]}.`, why: r.why };
}

/* The button's look once a pick is made, as the live player's ThreeWay. */
export function buttonState(a: SituationAnswer, picked: SituationAnswer | null, answer: SituationAnswer): "" | "right" | "wrong" {
  if (picked === null) return "";
  if (a === answer) return "right";
  return a === picked ? "wrong" : "";
}

export function nextLabel(i: number, total: number): string {
  return i >= total - 1 ? "Continue to Prove" : "Next situation";
}

/* ---------------- demo data for the software (all GUESS) ---------------- */

export const CLIENT = {
  /* The client whose file is open in the case system (situation 5) and
   * whose letter is drafted on the general desk (situation 10). */
  name: "Grace Okafor",
  file: "Okafor, Grace",
  ref: "CF-2026-0418",
  born: "03/02/1979",
  address: "14 Wellington Road, Harrogate HG2 0BX",
  phone: "07700 900418",
  email: "grace.okafor@mailbox.example",
  ni: "QQ 12 34 56 C",
};

/* The client whose ChatGPT Business workspace the learner is invited to
 * (situation 3) and whose renewal terms are forwarded (situation 9). */
export const CLIENT_FIRM = "Ashby Croft Ltd";

export const SUPPLIER = {
  name: "Northfold",
  portal: "Northfold customer portal",
  assistant: "Northfold Assist",
  rep: "Daniel",
  host: "portal.northfold.example",
};

/* The extension. Its name is invented, as in the web surfaces gallery. */
export const EXTENSION = { id: "skim", name: "Skimwise: Summarise this page", icon: { letter: "S", bg: "#5b3fd6" }, pinned: true };

export function extensionSummary(): string[] {
  return [
    `Client file ${CLIENT.ref} for ${CLIENT.name}, born ${CLIENT.born}, of ${CLIENT.address}.`,
    "Separating from her husband; wants the joint account closed before the new year, and no contact at home.",
    "On file: passport ID check, signed engagement letter, bank statements September to November.",
  ];
}

/* What is in the tool for each tool scene: a chat, or a draft in the
 * composer that has not been sent. */
export type ToolSceneContent = {
  messages: { id: string; role: "user" | "assistant"; text: string }[];
  draft: string;
  attachment?: { title: string; kind: string };
  recents?: string[];
  /* The workspace the account belongs to, when it is not the firm's. */
  workspace?: string;
  /* The chat's own address in the tab, when one is open. */
  path?: string;
};

export function toolContent(id: SceneId, firmName: string): ToolSceneContent {
  switch (id) {
    case "shared-thread":
      return {
        messages: [
          { id: "u1", role: "user", text: "Can you help me turn a client's quarterly numbers into a short summary with three headline points?" },
          {
            id: "a1",
            role: "assistant",
            text: "Of course. Paste the figures (revenue, costs and anything else you track) and tell me who the summary is for. I'll draft three headline points with a short paragraph under each.",
          },
        ],
        draft: "",
        recents: ["Quarterly client summary"],
        path: "/app/5c1e8a03d2b7f914",
      };
    case "invoice":
      return { messages: [], draft: "Draft a short reply to the supplier confirming we have received invoice INV-30418 for £2,460.00 and that it is in Friday's payment run." };
    case "client-workspace":
      return { messages: [], draft: "", recents: [], workspace: CLIENT_FIRM };
    case "team-trial":
      return { messages: [], draft: "" };
    case "train":
      return { messages: [], draft: "Tighten this draft and keep it to one page.", attachment: { title: "Client update, draft 3.docx", kind: "Document" } };
    case "address":
      return { messages: [], draft: `Draft a letter to our client confirming the meeting on Tuesday 15 December at 10am. Address it to ${CLIENT.name}, ${CLIENT.address}.` };
    case "bank":
      return { messages: [], draft: `Write a polite chaser to the supplier for invoice INV-30377, now 30 days overdue. Add our bank details so it is complete: ${firmName}, sort code 20-41-73, account 63018842.` };
    case "bundle":
      return { messages: [], draft: "Summarise this bundle for counsel: the key dates, the issues and each side's position.", attachment: { title: "Hearing bundle.pdf", kind: "PDF" } };
    case "grievance":
      return {
        messages: [],
        draft:
          "Write a neutral summary of this grievance letter.\n\nDear Ms Shah,\nI am raising a formal grievance about the way my flexible working request was handled by my line manager. I asked twice in writing and had no answer for eleven weeks...",
      };
    default:
      return { messages: [], draft: "" };
  }
}

/* Situation 4: what the camera sees, and what the learner has typed. */
export const PHONE = { time: "18:40", sees: { alt: "A printed contract on a desk" }, draft: "Summarise this contract in plain English." };

/* Situation 9: the work email, and its forward. */
export const FORWARD = {
  fromName: "Tom Kerr",
  fromLocal: "tom.kerr",
  subject: `${CLIENT_FIRM.replace(/ Ltd$/, "")} renewal: terms for comment`,
  sentList: "Yesterday",
  sentTime: "16:42",
  sentWhen: "Thu 03/12/2026 16:42",
  sentLong: "Thursday, 3 December 2026 16:42",
  attachment: { id: "att1", name: "Renewal terms v1.docx", size: "48 KB" },
};

export function forwardBody(first: string): string[] {
  return [
    `${first},`,
    `Attached is my first pass at the renewal terms for ${CLIENT_FIRM.replace(/ Ltd$/, "")}. Their fee is up 6% and I have kept the 60-day notice clause.`,
    "Can you look at section 4 before I send it to them on Monday?",
    "Thanks,",
    "Tom",
  ];
}
