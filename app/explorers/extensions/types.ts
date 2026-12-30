/* Cyber Explorers Extensions: the shape of one case's extension.
 *
 * An extension is optional, harder practice on the SAME skills as its case,
 * offered once the case is closed (owner ruling 2026-12-26: "move on to the
 * next case" or "solidify everything you've learnt"). It never teaches a new
 * skill and never counts: no XP, rank, clearance, block bonus, journal, Zero
 * File, certificate or progress number moves. Finishing it only records
 * "Case NNN extension done" under its own key (app/lib/explorersExtensions.ts).
 *
 * Pure data, no React: the server (the finish action, the staff class view)
 * and the client (the player, the case board) all read these files. A new
 * case's extension is one new caseNN.ts built from the parts below, plus one
 * line in index.ts. content.test.ts enforces the shape: three stages, each a
 * different kind, and a reflection of exactly five questions with reasons.
 *
 * STAGE KINDS are a growing library of generic interactions, each named for
 * what the learner does, never for one case, and each the same interaction
 * as one of the case engines (app/explorers/mechanics) so an extension feels
 * like the case it follows:
 *   inbox      file each message on two axes (how it feels, who sent it)
 *   forensics  read a web address: real or a disguise, then why
 *   response   help a friend, one step at a time (Decide / Build)
 *   spot       tap every line in a document that gives it away (Inspect / Redact)
 *   sort       put each item in one of two or three bins (Sort / Trace)
 *   verdict    make a call between two or more choices, then say why (Unmask / Decide)
 * Any stage kind can sit in any of the three places. A new kind is added
 * only when a case's skill cannot be practised with these, and must be as
 * generic as they are. Where an option order is fixed in the content, put the
 * right one in different places (content.test.ts checks). */

export type StageKind = ExtensionStage["kind"];

/* ---------------------------------------------------------- inbox */

/** How a message makes you feel. "calm" means it pushes no feeling at all. */
export type Feeling = "fear" | "greed" | "rush" | "calm";

/** One message in the mixed inbox. It is filed on two axes at once: does it
 *  push a feeling (urgent) or not (calm), and is it real or fake. */
export interface InboxMessage {
  id: string;
  /** The friendly name shown at the top ("PixelPlay Security"). */
  fromName: string;
  /** The real address behind the name ("security@pixelplay.com"). */
  address: string;
  subject: string;
  body: string;
  /** The link the body talks about ("the link below", "sign in here"),
   *  shown under it as a link that cannot be tapped. */
  link?: string;
  feeling: Feeling;
  real: boolean;
  /** Why it feels the way it does. Shown when the feeling half is filed wrong, and once filed. */
  feelingNote: string;
  /** Who really owns the address. Shown when the real/fake half is filed wrong, and once filed. */
  addressNote: string;
}

export interface InboxStage {
  kind: "inbox";
  id: string;
  title: string;
  minutes: number;
  /** WREN's instruction, word for word what she says in `voice`. */
  instruction: string;
  voice: string;
  /** The app the messages arrive in ("PIXELPLAY MAIL"). */
  app: string;
  /** Whose phone it is ("MAYA'S PHONE"). */
  owner: string;
  messages: InboxMessage[];
  /** Shown once every message is filed. */
  solved: string;
}

/* ---------------------------------------------------------- forensics */

/** One reason in a "why?" picker. Exactly one per item is right. */
export interface Reason {
  text: string;
  correct?: boolean;
  /** Why this reason is right or wrong for THIS address. */
  why: string;
}

export interface ForensicsItem {
  id: string;
  address: string;
  /** The brand it claims to be ("PixelPlay"). */
  brand: string;
  /** The brand's real owner ("pixelplay.com"). */
  brandDomain: string;
  real: boolean;
  /** The two chunks before the first slash, highlighted once solved. */
  owner: string;
  /** Question 2. The right one's `why` is the explanation, so question 1
   *  only ever confirms the call (voice.ts verdictRight). */
  reasons: Reason[];
}

export interface ForensicsStage {
  kind: "forensics";
  id: string;
  title: string;
  minutes: number;
  instruction: string;
  voice: string;
  items: ForensicsItem[];
  solved: string;
}

/* ---------------------------------------------------------- response */

/** One choice at a step of the response. */
export interface ResponseOption {
  text: string;
  correct?: boolean;
  /** What happens if you do this: the branch it leads to. */
  outcome: string;
  /** Why it is the right or wrong move at this point. */
  why: string;
}

export interface ResponseStep {
  id: string;
  prompt: string;
  options: ResponseOption[];
  /** The line added to the response log once this step is done right. */
  log: string;
}

export interface ResponseStage {
  kind: "response";
  id: string;
  title: string;
  minutes: number;
  instruction: string;
  voice: string;
  /** Who the friend is, and what they sent you. */
  friend: string;
  /** The message the friend forwarded. `link` is shown as one pretend link
   *  (never tappable); leave it out when the message has none. */
  forwarded: { fromName: string; address: string; body: string; link?: string };
  /** The friend's own words under the forward. */
  friendSays: string;
  steps: ResponseStep[];
  /** Shuffle each step's options once per run (kept in the save). Case 001
   *  was built this way; a new extension leaves it out and puts the right
   *  option in a different place from step to step instead. */
  shuffle?: boolean;
  solved: string;
}

/* ---------------------------------------------------------- spot */

/** One line of a document in a spot stage. Either it gives the game away
 *  (`tell`) or it is an ordinary part of the document. Every line explains
 *  itself in `why`, said when it is tapped: why it is a giveaway, or why it
 *  is fine to leave. */
export interface SpotLine {
  id: string;
  text: string;
  tell?: boolean;
  why: string;
  /** Show it in a code face (a password, a web address). */
  mono?: boolean;
  /** The line is the web address itself. It looks like a link and is tapped
   *  as a line, so an address that gives the game away can be found. */
  link?: boolean;
}

/** One document to search: a post, an advert, a form. */
export interface SpotDoc {
  id: string;
  /** The bar across the top ("GROUP CHAT · YEAR 7"). */
  app: string;
  /** Who or where it is from, on the bar's right. */
  from: string;
  /** What to tap in this document, shown above it. */
  ask: string;
  /** What a found giveaway is called on its chip ("Bait", "Black it out"). */
  tellLabel: string;
  /** What an ordinary line is called once tapped ("Normal", "Harmless"). */
  fineLabel: string;
  lines: SpotLine[];
  /** The web address the document talks about, shown as one pretend link
   *  that can't be tapped. When the address is itself a giveaway, make it a
   *  line with `link` instead. */
  link?: string;
  /** Said once every giveaway in this document is found. The last document
   *  has none: the stage's `solved` line closes it. */
  done?: string;
}

export interface SpotStage {
  kind: "spot";
  id: string;
  title: string;
  minutes: number;
  instruction: string;
  voice: string;
  docs: SpotDoc[];
  solved: string;
}

/* ---------------------------------------------------------- sort */

export interface SortBin {
  id: string;
  label: string;
  /** A few words under the label ("falls in seconds"). */
  hint: string;
}

/** One item to sort. Shown as a card: an optional line on top (where it was
 *  seen, who sent it), then the item itself. */
export interface SortItem {
  id: string;
  /** "SCHOOL CHAT · unknown number". */
  meta?: string;
  text: string;
  /** The web address the item talks about, shown as one pretend link. */
  link?: string;
  /** Show the text in a code face (a password). */
  mono?: boolean;
  bin: string;
  /** Said once it is in the right bin: why it belongs there. */
  why: string;
  /** Said when it is put in a wrong bin: a nudge back to the rule, never
   *  the answer. */
  hint: string;
}

export interface SortStage {
  kind: "sort";
  id: string;
  title: string;
  minutes: number;
  instruction: string;
  voice: string;
  /** Earlier evidence the sort depends on, shown again above the items. */
  context?: { title: string; lines: string[] };
  /** What the items are called in the count ("cards", "passwords"). */
  noun: string;
  bins: SortBin[];
  items: SortItem[];
  solved: string;
}

/* ---------------------------------------------------------- verdict */

export interface VerdictChoice {
  text: string;
  correct?: boolean;
  /** A fact shown under the choice ("a line from a hit song's chorus"). */
  note?: string;
  mono?: boolean;
}

/** One call to make, then the reason for it. */
export interface VerdictItem {
  id: string;
  /** What this call is about, on a card above question 1 when each item has
   *  its own (a message, a scene): `meta` on top (where it was seen, who sent
   *  it), then the text, and the web address it talks about as one pretend
   *  link. Leave it out when the choices are the evidence (Case 003). */
  evidence?: { meta?: string; text: string; link?: string };
  /** Question 1's options. Exactly one is right. */
  choices: VerdictChoice[];
  /** Said when question 1 is answered wrong: back to the rule, never a
   *  reason from question 2 (UAT 2026-12-28). */
  hint: string;
  /** Question 2. In the order written: put the right one in a different
   *  place from item to item. */
  reasons: Reason[];
}

export interface VerdictStage {
  kind: "verdict";
  id: string;
  title: string;
  minutes: number;
  instruction: string;
  voice: string;
  /** Earlier evidence the calls depend on, shown again above them. */
  context?: { title: string; lines: string[] };
  /** What an item is called in the count ("duel", "account"). */
  noun: string;
  /** Question 1, the same for every item ("Which key makes the rig work longer?"). */
  ask: string;
  /** Said when question 1 is right: confirms the call and nothing more, so
   *  question 2 is still the learner's to answer ("Right. Now, why?"). */
  right: string;
  items: VerdictItem[];
  solved: string;
}

export type ExtensionStage = InboxStage | ForensicsStage | ResponseStage | SpotStage | SortStage | VerdictStage;

/* ---------------------------------------------------------- reflection */

export interface ReflectionOption {
  text: string;
  correct?: boolean;
  /** One line, shown when this option is picked. */
  reason: string;
}

/** One "Agent debrief" question. Four options, exactly one right; a wrong pick
 *  shows its reason and can be tried again. Never scored against the learner.
 *  The options are shown in the order written, so put the right one in a
 *  different place from question to question. */
export interface ReflectionQuestion {
  q: string;
  /** Which of the case's skills it checks ("The feeling is the clue"). */
  skill: string;
  /** A web address or message the question is about, shown in mono. */
  evidence?: string;
  options: ReflectionOption[];
}

/* ---------------------------------------------------------- the whole */

export interface ExplorersExtension {
  /** The case it belongs to (1-20). */
  caseNo: number;
  /** The case's id on the board ("explorers-m01"). */
  caseId: string;
  /** "The Copycat". */
  title: string;
  /** About how long it takes, in minutes. */
  minutes: number;
  /** What the end-of-case choice says this extension does. */
  solidify: string;
  /** The skills it practises, one line each, from the case itself. */
  skills: string[];
  briefing: {
    /** WREN's briefing, word for word what she says in `voice`. */
    text: string;
    voice: string;
    /** The three stages in a line each, shown under the briefing. */
    plan: string[];
  };
  /** Exactly three stages, each a different kind. */
  stages: [ExtensionStage, ExtensionStage, ExtensionStage];
  /** Exactly five questions. */
  reflection: ReflectionQuestion[];
  debrief: {
    /** "What you proved", one line per stage. */
    proved: string[];
    /** WREN's closing line, word for word what she says in `voice`. */
    text: string;
    voice: string;
  };
}
