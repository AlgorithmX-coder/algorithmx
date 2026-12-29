import type { ScreenDef } from "@/app/lesson/weekContent/types";

/* A Cyber Heroes week Extension ("Power-Up"): optional extra practice offered
 * when a week is finished (owner ruling 2026-12-26). It is pure data, so the
 * server pages, the finish action, the player and the content test all read
 * the same object.
 *
 * Play order is the order of the fields as written (after `offer`, which is
 * spoken on the week's own finish screen): opener, the three challenges, the
 * reflection intro, the five reflection questions, then the finish. Keep the
 * source file in that order too: the narration recorder and
 * the narration audits read the file top to bottom as the spoken script.
 *
 * It NEVER counts. Nothing here writes a week's Progress, stars, XP, badge,
 * sticker or certificate; finishing records only "Week N extension done"
 * (app/lib/heroesExtensions.ts). */

type Narration = { speaker: "adam" | "layla"; lines: string[] };

/** One reflection question: four options, exactly one right, and a reason for
 *  every option. Played on the QuickCheck engine (recall mode), with the
 *  reason shown and spoken for whichever option the child picks; a wrong pick
 *  teaches and the child tries again. Never scored. */
export type ReflectionQuestion = Extract<ScreenDef, { type: "quickCheck" }> & {
  mode: "recall";
  /** Which of the week's powers this question checks (shown above it). */
  power: string;
  choices: { text: string; isCorrect: boolean; why: string }[];
};

/** The exercise engines an extension may play. Each one, inside an extension,
 *  speaks its instruction and its verdicts, and shows no star, score or XP
 *  (BonusPlayContext). Add an engine here only with its case in
 *  ExtensionPlayer's Challenge and its teaching check in content.test.ts. */
export const CHALLENGE_ENGINES = [
  // Week 1: passwords
  "weakSorter",
  "passcodeForge",
  "replyCards",
  // Week 2: private info
  "vaultDrop",
  "usernameBuilder",
  "requestInspector",
  // Week 3: stranger danger
  "popupPanic",
  "clueStamper",
  "chatSimulator",
  // Week 4: scams and tricks
  "nameTagCheck",
  "firewallBuilder",
  "stringsAttached",
  // Week 7: in-game spending
  "oddsJar",
  "truePriceLever",
  "chooseYourPath",
  // Week 8: photos and videos
  "undoTest",
  "askRing",
  "believeOMeter",
  // Week 13: screen time
  "nightFall",
  "setTheDial",
  "powerPanel",
  // Week 14: smart devices
  "lensCheck",
  "settingsSwitch",
] as const;
export type ChallengeEngine = (typeof CHALLENGE_ENGINES)[number];

/** The three challenges. Each is an existing exercise engine's screen, ideally
 *  one the child met in that week, with new and harder content. */
export type ChallengeScreen = Extract<ScreenDef, { type: ChallengeEngine }>;

export interface HeroesExtension {
  /** The week this extends. */
  week: number;
  /** The full name, as children and staff see it. */
  title: string;
  /** The short name on buttons and the map ("Week 1 Power-Up"). */
  shortTitle: string;
  /** About how long it takes, in minutes. */
  minutes: number;
  /** The week's powers, in order, for the finish screen. */
  powers: { icon: string; label: string; line: string }[];
  /** Spoken on the week's finish screen over the two big choices; `blurb` is
   *  the line on the extension card (never spoken). */
  offer: { blurb: string; narration: Narration };
  /** Spoken opener: the Raccoon is back, what you will do, it is a bonus. */
  opener: Extract<ScreenDef, { type: "threat" }> & { raccoonLine: string; narration: Narration };
  /** Exactly three: spot it, build it, use it. Each needs a spoken intro and payoff. */
  challenges: { label: string; screen: ChallengeScreen }[];
  /** The spoken card before the reflection. */
  reflectionIntro: Extract<ScreenDef, { type: "info" }> & { narration: Narration };
  /** Exactly five questions, one per power. */
  reflection: ReflectionQuestion[];
  /** The finish screen. */
  finish: { title: string; line: string; narration: Narration };
}
