import type { Practise } from "@/app/ai-cleared/engine/types";

/* What the top bar chip and the coach say about what happens to what the
 * learner types. Every practice kind declares it here; the Record over
 * every kind means a new kind does not type-check until it says what it
 * does, so it cannot quietly inherit "nothing is sent". A practice marked
 * in the browser says nothing is sent; one whose text goes to an AI model
 * when live says to use made-up details, and the coach adds one line
 * saying what the model does with it. */

/* none: marked in the browser, nothing sent. Otherwise what the model does. */
export type ModelUse = "none" | "answers" | "marks" | "answers-and-marks";

export type PracticeSends = {
  model: ModelUse;
  /* The chip for one practice, when it needs its own words (for example, a
   * practice on the learner's own work). Null or absent: from model. */
  chip?: (practise: Practise) => string | null;
  /* Where the learner can choose to keep what they typed, for the coach line. */
  keeps?: (practise: Practise) => string | null;
};

export const NOTHING_SENT_CHIP = "Practice copy · nothing is sent";
export const MADE_UP_CHIP = "Practice copy · use made-up details";
/* A practice on the learner's own work (LoopPractise.bracketCheck): a
   placeholder in [square brackets] goes in place of each real detail. */
export const OWN_WORK_CHIP = "Practice copy · [brackets], not real details";

const NONE: PracticeSends = { model: "none" };

export const PRACTICE_SENDS: Record<Practise["kind"], PracticeSends> = {
  /* Cyber Awareness */
  moments: NONE,
  inbox: NONE,
  phone: NONE,
  scene: NONE,
  outbox: NONE,
  payments: NONE,
  calls: NONE,
  reports: NONE,
  /* AI Cleared. Module 2: the AI Cleared grade route marks each send and
     the reply route answers it. */
  sandbox: { model: "answers-and-marks" },
  sort: NONE,
  situations: NONE,
  reframe: NONE,
  triage: NONE,
  inspect: NONE,
  /* Module 6's approvals desk: decided in the browser. */
  approvals: NONE,
  /* AI Fluent. The AI Fluent grade route marks each send and the reply
     route answers it; a prompt is kept only if the learner saves it to
     their playbook. */
  loop: {
    model: "answers-and-marks",
    chip: (pr) => (pr.kind === "loop" && pr.bracketCheck ? OWN_WORK_CHIP : null),
    keeps: (pr) => (pr.kind === "loop" && pr.playbook ? "your playbook" : null),
  },
  spot: NONE,
  sources: NONE,
  /* The AI Fluent library's other practices: each is scripted and marked
     in the browser; none calls a model route or sends what is typed. */
  bins: NONE,
  checkRun: NONE,
  taskRun: NONE,
  weekRun: NONE,
  fileDesk: NONE,
  helper: NONE,
  schedule: NONE,
  browse: NONE,
  instruct: NONE,
};

export function chipFor(practise: Practise, sends: PracticeSends = PRACTICE_SENDS[practise.kind] ?? NONE): string {
  return sends.chip?.(practise) ?? (sends.model === "none" ? NOTHING_SENT_CHIP : MADE_UP_CHIP);
}

const DOES: Record<Exclude<ModelUse, "none">, string> = {
  answers: "to be answered",
  marks: "to be marked",
  "answers-and-marks": "to be answered and marked",
};

/** The coach line under the brief, or null when nothing goes to a model. */
export function modelNoteFor(practise: Practise, sends: PracticeSends = PRACTICE_SENDS[practise.kind] ?? NONE): string | null {
  if (sends.model === "none") return null;
  const kept = sends.keeps?.(practise);
  return `What you type here goes to an AI model ${DOES[sends.model]}. We do not store it${kept ? ` unless you save it to ${kept}` : ""}.`;
}
