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
  /** A second rule this line breaks just as truly: naming either one is right,
   *  and both show once the log is solved. */
  also?: string;
  /** Lines that show one weakness between them (two codes that run in order)
   *  share a word here: flagging any one of them, or all, finds it. */
  together?: string;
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

/** A log part's words, for a part that is not an activity log (a raw HTTP
 *  response read line by line, say). Every one is optional; the defaults are
 *  the activity log's own words. */
export interface LogTerms {
  /** The thing named on each flagged line ("rule"; "leak"): "Name the rule for every line you flag". */
  rule?: string;
  /** The label before the choices on a flagged line ("rule broken:"; "what it leaks:"). */
  ruleLabel?: string;
  /** What there is more of while some are still missed ("slips"; "leaks"). */
  slips?: string;
  /** What is being read ("the log"; "the response"). The check button names it
   *  too ("CHECK THE RESPONSE"), so set it on every part that is not a log. */
  source?: string;
}

/** One public document or source the learner reads (an "answer" part). Shown
 *  whole, line by line: everything a question relies on must be in it. */
export interface EvidenceDoc {
  /** The kind of source, in capitals on its tab ("WEBSITE", "CERT LOG"). */
  tag: string;
  /** Where it was read ("kestrelferries.range/crew"). */
  via: string;
  title: string;
  lines: string[];
}

/** A wrong answer the learner is likely to type, with what to look at again. */
export interface NearAnswer {
  answer: string;
  note: string;
}

/** One value of a modelled request that the learner can change ("probe" part). */
export interface ProbeField {
  /** The key the replies match on ("email", "unitPrice"). */
  key: string;
  /** How it is shown in the request ("email", "X-Role (header)"). */
  label: string;
  /** The values the learner can send, as buttons. The first is the starting value. */
  options: string[];
  /** Options the learner has to find first: they join the buttons once this
   *  reply has come back (a path robots.txt names), or once they were sent. */
  found?: { options: string[]; when: Record<string, string>; note: string };
  /** "base64": each option is shown as written and sent base64-encoded, as an
   *  unsigned session cookie is. The request shows both. */
  encode?: "base64";
}

/** What the modelled system says back to one request. */
export interface ProbeReply {
  /** The field values this reply answers. A field it does not name matches any value. */
  when: Record<string, string>;
  /** The HTTP status (200); unused for a blocked request. */
  status: number;
  /** One line after the status ("OK", "Forbidden"). */
  title: string;
  lines: string[];
  /** What this reply tells the tester, shown under it. */
  note: string;
  /** Getting this reply is part of what the part asks the learner to prove. */
  needed?: boolean;
  /** The request is outside the job: the range does not send it, and the note says why. */
  blocked?: boolean;
}

export type ExtensionPart =
  | { kind: "buckets"; id: string; title: string; prompt: string; labels: Record<BucketKey, string>; items: BucketItem[]; hints: Hints; solved: string }
  /* pick and pickAll may carry the documents the question is read from (`docs`), shown above the options. */
  | { kind: "pick"; id: string; title: string; prompt: string; options: PickOption[]; hints: Hints; docs?: EvidenceDoc[] }
  | { kind: "pickAll"; id: string; title: string; prompt: string; options: PickOption[]; hints: Hints; docs?: EvidenceDoc[] }
  | { kind: "log"; id: string; title: string; file: string; window: string; rules: string[]; lines: LogLine[]; hints: Hints; solved: string; terms?: LogTerms }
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
    }
  | {
      /** Work something out from public documents and type it (a login email, a hostname). */
      kind: "answer";
      id: string;
      title: string;
      prompt: string;
      docs: EvidenceDoc[];
      /** The label over the answer box ("The IT manager's most likely email"). */
      label: string;
      placeholder: string;
      /** Every answer that is right. Compared after trimming and closing up spaces,
       *  ignoring capitals unless `caseSensitive`. The first is the one a reveal fills in. */
      accept: string[];
      caseSensitive?: boolean;
      /** Likely wrong answers, each with its own note. */
      near: NearAnswer[];
      /** The note for any other wrong answer. It points back at the documents. */
      miss: string;
      hints: Hints;
      solved: string;
      /** What the recap shows for this part on later stages (default: the first accepted answer). */
      recap?: string[];
    }
  | {
      /** Send requests to a modelled practice system, change one value at a
       *  time, and read what comes back, until the things asked for are proved. */
      kind: "probe";
      id: string;
      title: string;
      prompt: string;
      /** The practice host, shown in the window bar ("staging.fernwaybikes.range"). */
      host: string;
      method: "GET" | "POST";
      /** The path; "{key}" is replaced with that field's value ("{path}"). */
      path: string;
      fields: ProbeField[];
      /** Checked in order: the first whose `when` matches answers. */
      replies: ProbeReply[];
      /** The reply when none matches. */
      fallback: Omit<ProbeReply, "when" | "needed" | "blocked">;
      /** Set: a request that changes more than one field from its starting value
       *  is not sent, and this says why (one change at a time, or the reply
       *  cannot say which change did it). */
      oneAtATime?: string;
      hints: Hints;
      solved: string;
      /** What the recap shows for this part on later stages (default: nothing). */
      recap?: string[];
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
  /** Show earlier stages' finished results again on the stages after them, in
   *  a panel the learner can open and close (recap.ts). Module 1 recaps the
   *  scope from stage 1, which stage 2 checks Kit's log against. `stage` is
   *  one stage index or several; each one shows from the stage after it on. */
  recap?: {
    title: string;
    stage: number | number[];
    /** Stages whose results are left off one later stage, because they would
     *  hand over that stage's answer. They come back on the stages after it. */
    skip?: { stage: number; on: number }[];
  };
}
