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
 * different kind, and a reflection of exactly five questions with reasons. */

/* ---------------------------------------------------------- stage 1 */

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

/* ---------------------------------------------------------- stage 2 */

/** One reason in the "why?" picker. Exactly one per address is right. */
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

/* ---------------------------------------------------------- stage 3 */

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
  forwarded: { fromName: string; address: string; body: string; link: string };
  /** The friend's own words under the forward. */
  friendSays: string;
  steps: ResponseStep[];
  solved: string;
}

export type ExtensionStage = InboxStage | ForensicsStage | ResponseStage;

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
