import type { StuckText } from "../learn/StuckHelp";

/* Content contract for a Cyber Pro module Extension.
 *
 * An Extension is one optional, harder, hands-on challenge per module, on the
 * same topic as that module (owner, 2026-12-26). It opens once its module is
 * finished, never blocks the next module, and never counts towards readiness
 * or the certificate: finishing one is recorded under its own key
 * (CourseUnitCompletion, course "pro-ext"), never in ProProgress.
 *
 * Each module's extension is ONE data file in this folder (module01.ts ...),
 * registered in index.ts. The player (app/pro/learn/ExtensionPlayer.tsx) and
 * the marking rules (marking.ts) are shared, so a new extension never touches
 * engine code. These files live outside app/pro/lessons on purpose: the
 * content stamps hash only the lessons, so editing an extension never sends a
 * learner part-way through a module back to its first screen. */

/* ---- task kinds (each reusable by any module) ---- */

/** Rate each row against each column on a short scale (for example the C, I
 *  and A impact of four assets, low / medium / high). One step out is close
 *  enough, except the row's dominant column(s): those must be at the top of
 *  the scale, and the note under the table says so. */
export interface RateTask {
  kind: "rate";
  /** `short`: the row's name in a sentence ("question 2"); the label when left out. */
  rows: { id: string; label: string; short?: string; detail?: string; why: string }[];
  cols: { id: string; label: string; short: string }[];
  /** Lowest first, for example ["Low", "Medium", "High"]. */
  scale: string[];
  /** The expected index on `scale`, per row then column. */
  answer: Record<string, Record<string, number>>;
  /** The column(s) that matter most for each row: must be rated at the top. */
  dominant: Record<string, string[]>;
  /** The table's own words, for a table that is not Module 1's C, I and A
   *  of assets. Each one left out is Module 1's wording, word for word. A
   *  task that sets `words` also gets its own lines for a row left blank
   *  ("Not answered yet: ...") and for a cell two steps out, naming the
   *  column, where Module 1 keeps its one shared line. */
  words?: {
    /** The small caps line over the table. Default: "Impact if each is lost \u00b7 low, medium or high". */
    label?: string;
    /** The heading over the row names. Default: "Asset". */
    rowHead?: string;
    /** When a dominant column is not at the top. Default: "The pillar that matters most here should be High." */
    dominant?: string;
    /** When every column is at the top but should not be. Default: "If everything is High, nothing stands out. Which pillar matters most?" */
    flat?: string;
    /** After the column(s) two steps out are named: what to look at again. */
    far?: string;
    /** The line under the table. Default: Module 1's note about the pillar that matters most. */
    note?: string;
  };
}

export interface SlotOption { id: string; label: string; /** How it reads inside the risk sentence. */ phrase: string }

/** Compose items from given parts (pick a weakness and an asset for each
 *  threat), then place each on a likelihood / impact grid. One square out is
 *  "near" and counts; the `top` item must be in its exact square. */
export interface RegisterTask {
  kind: "register";
  slots: { id: string; label: string; options: SlotOption[] }[];
  /** The sentence each item reads as, with {lead} and {slotId} filled in. */
  sentence: string;
  items: {
    id: string;
    code: string;
    lead: string;
    /** Accepted option ids per slot. */
    accept: Record<string, string[]>;
    /** The expected square: x = likelihood index, y = impact index (0 = lowest). */
    place: { x: number; y: number };
    top?: boolean;
    why: string;
    /** Its own line when a pick does not fit, in place of the register's. */
    misfit?: string;
  }[];
  grid: { x: string[]; y: string[]; xAxis: string; yAxis: string };
  /** The items that must come first on the learner's own grid (rankRisks), in
   *  this order. A "near" square that changes that does not count, and shows
   *  `line`. Left out: any near square counts. */
  first?: { ids: string[]; line: string };
  /** The register's own words, for items that are not threat + weakness +
   *  asset (a vulnerability, say). Each one left out is Module 1's wording. */
  words?: {
    /** The small caps line over the items. Default: "Write each risk · threat + weakness + asset". */
    compose?: string;
    /** What each item's lead is, on its card: "Threat: A phishing email". Default: "Threat". */
    lead?: string;
    /** When a pick does not fit. Default: "That weakness or asset does not fit this threat. Check the site notes." */
    misfit?: string;
    /** What every item needs, in the not-yet line. Default: "a weakness, an asset and a square on the grid". */
    needs?: string;
  };
}

export type ControlKind = "preventive" | "detective" | "corrective";

/** For each item of a register task: pick a treatment, tick the controls that
 *  fit and tag each one preventive, detective or corrective. */
export interface TreatTask {
  kind: "treat";
  /** The register task whose items are treated (their codes and sentences show here). */
  from: string;
  /** The learner's own top risks (their `count` highest on their grid in the
   *  register task, ranked by marking.ts rankRisks) each need `layers`
   *  layers, whichever risks those are. Every item must have at least that
   *  many fitting controls. */
  top?: { count: number; layers: number };
  treatments: { id: string; label: string; note: string }[];
  items: {
    id: string;
    accept: string[];
    /** Overrides a treatment's general note for this item. */
    notes?: Record<string, string>;
    /** Layers it needs when it is not one of the learner's top risks. */
    minLayers: number;
    controls: {
      id: string;
      label: string;
      kind: ControlKind;
      fits: boolean;
      /** Why it does not fit (fits: false), shown when it is ticked. */
      note?: string;
      /** The shorter wording used as the "first action" on the one-pager. */
      action?: string;
    }[];
  }[];
}

/** Put steps in order, then pick one answer that uses that order (in Module
 *  1: switch sides and pick the one control that breaks the chain). */
export interface ChainTask {
  kind: "chain";
  /** The small caps line over the steps. Default: Module 1's attack path. */
  orderLabel?: string;
  /** The correct order. The player starts them in `start` order. */
  steps: { id: string; label: string }[];
  /** Other orders that are just as right (step ids), where two steps do not depend on each other. */
  also?: string[][];
  start: string[];
  pick: {
    question: string;
    options: { id: string; label: string; reason: string }[];
    answer: string;
    /** What is being picked, in the feedback lines: "control" (the default), "reason", "change". */
    noun?: string;
    /** How the not-yet line asks for it. Default: "pick the one that breaks the chain". */
    cue?: string;
    /** What a wrong pick fails to do. Default: "does not break the chain for certain". */
    wrongLine?: string;
  };
}

/** Write a short piece in your own words, then compare it with a model answer. */
export interface WriteTask {
  kind: "write";
  prompt: string;
  placeholder: string;
  minWords: number;
  /** Different real words (three letters or more) it needs before it can be
   *  compared; half of minWords when left out. Stops "a a a ..." counting. */
  minDistinct?: number;
  /** It must mention something from the scenario (any of these, lower case),
   *  with the line shown when it does not. */
  mention?: { anyOf: string[]; hint: string };
  model: string;
  /** Self-check lines shown with the model answer. */
  checks: WriteCheck[];
}

/** One self-check line. Openings are asked for in plain English, so a point
 *  is recognised by what it says, not by one set phrase: `match` holds one
 *  pattern per idea the point needs, and every one of them must be found
 *  (marking.ts tidies the text first: lower case, straight quotes, hyphens as
 *  spaces). Without `match`, any of `anyOf` (lower case) meets it. */
export interface WriteCheck {
  id: string;
  label: string;
  anyOf?: string[];
  match?: RegExp[];
}

/** Sort each item by one or more short choices (for example the service
 *  behind each open port, and what to do about it). Each item lists the
 *  choice or choices accepted for every field; nothing is "close enough". A
 *  wrong pick shows the item's own note for that pick, else the item's line
 *  for that field, else the field's general line. */
export interface ClassifyTask {
  kind: "classify";
  /** The small caps line over the items: "The scan \u00b7 five open ports". */
  label: string;
  /** What the items are: the first column of the one-pager table ("Open port"). */
  itemHead: string;
  fields: {
    id: string;
    /** The heading over the choice: "Service behind it". */
    label: string;
    /** The same in a sentence, for "Not answered yet: choose the service ...": "the service". */
    name: string;
    options: { id: string; label: string; /** Shorter wording for the one-pager. */ short?: string }[];
    /** For a pick that does not fit, when the item has nothing of its own for it. */
    miss: string;
  }[];
  items: {
    id: string;
    label: string;
    /** Its name in a sentence ("port 23"); the label when left out. */
    short?: string;
    detail?: string;
    /** Accepted option ids, per field. */
    accept: Record<string, string[]>;
    /** How the item reads in the one-pager table ("Port 23, the CCTV recorder"); the label when left out. */
    sheet?: string;
    /** Shown once every field of the item is right. */
    why: string;
    /** For a pick that does not fit: notes[fieldId][optionId]. */
    notes?: Record<string, Record<string, string>>;
    /** For any other pick that does not fit this field: miss[fieldId]. */
    miss?: Record<string, string>;
  }[];
}

export type TaskBody = RateTask | RegisterTask | TreatTask | ChainTask | WriteTask | ClassifyTask;

export type ExtensionTask = TaskBody & {
  id: string;
  title: string;
  minutes: number;
  /** One or two lines under the title. */
  summary: string;
  /** The Pro "Stuck?" control: nudge, stronger hint, then the worked answer. */
  stuck: StuckText & { answer: string[] };
};

/* ---- the reflection ---- */

/** One multiple-choice question in the reflection that closes every
 *  extension: about a judgement call the learner just made in it (why, not
 *  recall), and tied back to one topic of the module. */
export interface ReflectionQuestion {
  id: string;
  /** The module topic it looks back to: its progress id ("m1t2") and its title. */
  topic: { id: string; title: string };
  question: string;
  /** Four options. Each carries the one-line reason shown when it is picked, right or wrong. */
  options: { id: string; label: string; reason: string }[];
  /** The id of the one right option. */
  answer: string;
}

/* ---- the one-pager's short sections ---- */

/** One line of a one-pager section. Lines built from a task carry only the
 *  learner's own answers; a plain string is given to every learner. */
export type SectionLine =
  | string
  /** A classify task: one line per item ("Item: choice"), or, with `group`,
   *  one line per choice ("Choice: item; item"). `keep` limits it to these
   *  choices, in this order; `lead` replaces the choice's own name. */
  | { from: string; field: string; keep?: string[]; group?: boolean; lead?: string }
  /** A chain task's steps, in the learner's order, each in its short wording. */
  | { from: string; lead: string; steps: Record<string, string> }
  /** What the learner picked in a chain task, in its one-pager wording. */
  | { from: string; pick: Record<string, string> };

/* ---- the extension ---- */

export interface ExtensionManifest {
  /** The module it belongs to (its number never changes). */
  module: number;
  /** The ResumePoint unit for the part-way save: "module-01-ext". */
  unit: string;
  title: string;
  /** The dashed row on the module page. */
  rowTitle: string;
  rowSummary: string;
  minutes: number;
  intro: string;
  brief: { from: string; initials: string; quote: string; note: string };
  notes: { file: string; place: string; items: { lead: string; text: string }[] };
  tasks: ExtensionTask[];
  /** Five questions after the last task and before the one-pager. All five
   *  must be answered (any number of tries) to finish; never counted in
   *  readiness or the certificate. */
  reflection: ReflectionQuestion[];
  /** Minutes the reflection takes; with the tasks' minutes it makes `minutes`. */
  reflectionMinutes: number;
  /** The one-pager built from the learner's answers. */
  deliverable: {
    title: string;
    subtitle: string;
    /** File name for the PDF, without ".pdf". */
    fileName: string;
    /** The heading over the finished one-pager. Default: "A one-page risk summary, written by you". */
    heading?: string;
    /** A risk table (Module 1): the register task its rows come from, and the
     *  treat task its first actions come from. Give both or neither. */
    register?: string;
    treat?: string;
    /** Tables built from classify tasks, in this order, each under its own
     *  heading: the item, then the learner's own choice for each field. */
    tables?: {
      from: string;
      heading: string;
      /** Rows given to the learner, shown above their own: the item, then one cell per field. */
      given?: string[][];
    }[];
    /** Short sections of lines, for what the tables do not carry: the answer
     *  to an ordering task, or a list drawn from a classify task. Shown under
     *  the tables, or above them when `top` is set. */
    sections?: { heading: string; top?: boolean; lines: SectionLine[] }[];
    /** The write task whose text is the opening. */
    opening: string;
    /** What the opening is called, on the page and beside the button. Default: "Opening". */
    openingHead?: string;
    /** The write-task check that means "names the same top risk as the model". */
    topCheck?: string;
    /** The line about that check, met or not: shown to the learner beside the one-pager, never on it. */
    topNote?: { met: string; missed: string };
    notes: string[];
  };
  /** What finishing unlocks, in a line (the portfolio link). */
  doneLine: string;
}
