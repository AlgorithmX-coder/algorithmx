/* Cyber Ops Extensions: the shape of one module's extension.
 *
 * An extension is an optional, harder, hands-on job on the SAME topic as its
 * module, played after the module is cleared. It never teaches anything new,
 * never blocks the next module, and never counts towards rank, reputation or
 * the certificate (its completion is kept under its own key, see
 * app/lib/opsExtensions.ts).
 *
 * Pure data, no React: the server (the portfolio, the staff class view, the
 * finish action) and the client (the player) both read these files. A new
 * module's extension is one new extNN.ts file built from the stage parts
 * below, plus one line in index.ts. */

/** A three-way sort: each item goes in one of three buckets. */
export type BucketKey = "in" | "out" | "ask";

export interface BucketItem {
  label: string;
  bucket: BucketKey;
  /** Why it belongs where it does: shown on a wrong pick, and on every item once solved. */
  note: string;
}

/** One option of a pick-one or pick-all question. */
export interface PickOption {
  text: string;
  correct?: boolean;
  reason: string;
  /** A compose slot only: picking this leaves the slot's line out of the note
   *  ("(Leave it out: ...)"), so nothing of it is printed in the email. */
  leaveOut?: boolean;
}

/** One line of an activity log to audit. `rule` names the broken rule; a fine line has none. */
export interface LogLine {
  time: string;
  text: string;
  rule?: string;
  note: string;
  /** A slip only: the nudge shown when it is flagged with the wrong rule. It
   *  points at what to look at, never names the rule itself. */
  clue?: string;
}

/** One task card to put in order. `step` is its place, from 0. */
export interface OrderCard {
  text: string;
  step: number;
  /** The word for that place, shown on the card once the order is right ("Recon"). */
  tag: string;
}

/** One slot of a note built from choices. */
export interface ComposeSlot {
  label: string;
  options: PickOption[];
}

/** Two hints, then "stuck? reveal", on every part (the module's own pattern). */
export type Hints = [string, string];

export type ExtensionPart =
  | { kind: "buckets"; id: string; title: string; prompt: string; labels: Record<BucketKey, string>; items: BucketItem[]; hints: Hints; solved: string }
  | { kind: "pick"; id: string; title: string; prompt: string; options: PickOption[]; hints: Hints }
  | { kind: "pickAll"; id: string; title: string; prompt: string; options: PickOption[]; hints: Hints }
  | { kind: "log"; id: string; title: string; file: string; window: string; rules: string[]; lines: LogLine[]; hints: Hints; solved: string }
  | { kind: "order"; id: string; title: string; prompt: string; cards: OrderCard[]; hints: Hints; solved: string }
  | {
      kind: "compose";
      id: string;
      title: string;
      prompt: string;
      to: string;
      subject: string;
      greeting: string;
      /** The sign-off; "{callsign}" is replaced with the learner's callsign. */
      signoff: string;
      slots: ComposeSlot[];
      hints: Hints;
      solved: string;
    };

export interface ExtensionStage {
  /** Short name for the stage bar and the pills ("Audit the log"). */
  title: string;
  /** About how long it takes, in minutes. */
  minutes: number;
  /** One line for the stage overview beside the job. */
  summary: string;
  /** The goal box at the top of the stage. The text before the first full stop is set in bold. */
  goal: string;
  parts: ExtensionPart[];
}

/** One reflection question, asked after the last stage and before the debrief.
 *  It asks WHY about a call the learner just made in this extension, and ties
 *  it back to one idea from the module. Four options, exactly one correct;
 *  every option's reason is one line, shown when that option is picked. */
export interface ReflectionQuestion {
  q: string;
  /** The module idea it ties back to, shown as "Module 1 idea: {idea}" ("Scope"). */
  idea: string;
  options: PickOption[];
}

export interface ExtensionDef {
  /** The module this extension belongs to (1-20). */
  moduleNo: number;
  /** "The Kickoff Pack". */
  title: string;
  /** About how long the whole extension takes, in minutes. */
  minutes: number;
  /** One line for the course home ("A harder job on the rules you just learned."). */
  pitch: string;
  /** What the module-finished choice says this extension does. */
  solidify: string;
  /** The module's topics, for the stage overview ("authorisation, scope, method, least impact, disclosure"). */
  topics: string;
  client: string;
  target: string;
  brief: string;
  /** A glossary term in the brief, underlined as in the module ("rules of engagement"). */
  briefTerm?: { term: string; definition: string };
  /** The email or note the job starts from, kept beside the first stage. */
  source?: { from: string; body: string };
  stages: ExtensionStage[];
  /** Five multiple-choice reflection questions on this job's judgement calls.
   *  Finishing the extension needs all five answered (any number of tries);
   *  the score is shown on the debrief and counts towards nothing. */
  reflection: ReflectionQuestion[];
  debrief: {
    flag: string;
    summary: string;
    /** Questions a centre can use with a group, or a learner on their own. */
    talk: string[];
  };
  /** Show one stage's finished result again on the stages after it, in a
   *  panel the learner can open and close (recap.ts). Module 1 recaps the
   *  scope from stage 1, which stage 2 checks Kit's log against. */
  recap?: { title: string; stage: number };
}
