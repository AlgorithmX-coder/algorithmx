import type { ComponentType, ReactNode } from "react";
import type { FirmView, ModuleManifest, Practise, Tool, Track, Verdict } from "@/app/ai-cleared/engine/types";
import type { FluentVerdict } from "@/app/ai-fluent/engine/grading";
import type { AttemptBody } from "../progress";
import type { TaskGuide } from "@/app/corporate-v2/shell/DoThis";

/* The one contract every v2 practice component implements. The player
 * owns the Workstation, the top bar and the coach strip; a practice draws
 * the left screen (the real software) and tells the player what the coach
 * says. Documented in ../README.md. */

/* What the coach strip shows while the practice runs. The player adds the
 * firm's rules (the manifest's dock) under it, and falls back to its own
 * Back (to the last Learn screen) when `back` is absent. */
export type PracticeCoach = {
  eyebrow: string;
  title: string;
  /* The one thing to do now, in the learner's words. */
  task?: ReactNode;
  /* The Do-this box as a checklist: steps, the shape of a good prompt and
   * a hint (AI Fluent). Absent: the plain sentence, as before. */
  guide?: TaskGuide | null;
  children?: ReactNode;
  /* The marker's verdict, shown in the coach. onScreen: the practice also
   * shows its own copy on the screen where the learner tapped, so the coach
   * never moves the page to its copy (shell/reveal.ts). Set it on every
   * practice that does; leave it off everywhere else. */
  verdict?: { tone: "ok" | "warn" | "crit"; title: string; body?: ReactNode; onScreen?: boolean } | null;
  hint?: string;
  back?: () => void;
  next?: { label: string; onClick: () => void; disabled?: boolean };
};

/* What finishing a practice hands back. Exactly what the live player
 * carries out of a practice into scoring and the progress row: the best
 * sandbox verdict (AI Cleared) and the best Fluent rubric verdict (AI
 * Fluent). The Cyber Awareness practices carry nothing: in the live player
 * finishing them only unlocks "Continue to Prove", and Prove alone decides
 * the module. Pass {} for those. */
export type PracticeResult = {
  bestVerdict?: Verdict;
  bestFluent?: FluentVerdict;
};

export type PracticeProps<P extends Practise = Practise> = {
  /* The manifest's practice object, exactly as written (placeholders such
   * as {{firm.contact}} not yet filled: use `fill`). */
  practise: P;
  /* Its index among the module's practices (a module can have several). */
  index: number;
  /* Only for a practice whose registry entry sets `keeps` (Cyber Awareness
   * Module 6's payments): what it last handed to `keep`, held by the player
   * by this practice's index for the life of the page, so stepping Back to
   * a Learn screen and on again finds the practice as it was left.
   * Undefined the first time, and after a page load. */
  kept?: unknown;
  keep?: (state: unknown) => void;
  manifest: ModuleManifest;
  /* The desk the block was resolved for (resolveTrack). */
  track: Track;
  firm: FirmView;
  firmName: string;
  learnerName: string;
  /* The learner's tool: cv2:tool, else the firm's, else Copilot. */
  tool: Tool;
  /* Fill {{firm.*}}, {{tool}} and {{class.*}} slots, as the live player's t(). */
  fill: (s: string) => string;
  /* False in a dev preview: no API calls, scripted replies, nothing saved. */
  live: boolean;
  /* Set what the coach strip says. Call it from an effect keyed on the
   * practice's own state (not on every render), or the player re-renders
   * in a loop. */
  setCoach: (coach: PracticeCoach) => void;
  /* Record one sandbox or Fluent attempt, as the live player does after
   * each send. A no-op when live is false. */
  recordAttempt: (body: Omit<AttemptBody, "type" | "course" | "module">) => void;
  /* Call once, when the practice is finished (the moment the live player
   * would enable "Continue to Prove"). The player keeps the best verdicts
   * and moves to the first Prove item. */
  onComplete: (result: PracticeResult) => void;
  /* Leave the practice backwards, to the last Learn screen. */
  onBack: () => void;
  /* Where the shell's Course link and a finished showpiece go. */
  exitHref: string;
  /* Only for a practice that draws its own shell (registry ownsShell: the
   * Module 2 inbox): the player's top-bar buttons (Notes, Key card) for its
   * Workstation's `actions`, and their drawers and save toast for its
   * `overlay`. Every other practice gets neither: the player's own shell
   * carries them. */
  actions?: ReactNode;
  overlay?: ReactNode;
};

export type PracticeComponent<P extends Practise = Practise> = ComponentType<PracticeProps<P>>;

export type PracticeEntry = {
  component: PracticeComponent;
  /* True for a practice that still draws its own Workstation (the inbox
   * showpiece, until it takes an `embedded` prop). The player then renders
   * it alone, without its own shell around it. */
  ownsShell?: (practise: Practise) => boolean;
  /* True for a practice that keeps its own work across Back (PracticeProps
   * kept / keep). Every other practice gets neither and mounts fresh, as
   * before. */
  keeps?: boolean;
  /* False while the kind has no v2 component (it shows the placeholder). */
  built: (practise: Practise) => boolean;
};
