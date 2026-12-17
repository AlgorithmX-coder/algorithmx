import type { ReactNode } from "react";
import type { FirmView, LearnScreen, Tool } from "@/app/ai-cleared/engine/types";

/* The contract for a software-shaped Learn screen (learn/Placeholders.tsx
 * and the module components that fill them). See README.md, "The Learn
 * hook". */

export type LearnVerdict = { tone: "ok" | "warn" | "crit"; title: string; body?: ReactNode };

/* What a software Learn screen adds to the coach. The player keeps the
 * screen's heading (the coach title), the manifest's lead and note, the
 * firm's rules, Back and the Continue label. */
export type LearnCoach = {
  /* The screen's own coach lines, after the lead and before the note. */
  body?: ReactNode;
  /* The verdict box, under the body, as on a practice. */
  verdict?: LearnVerdict | null;
  /* Hold Continue until the screen's task is done (the live player's
   * gate, for example every switch flipped or every source opened). */
  hold?: boolean;
};

export type SoftwareLearnProps<K extends LearnScreen["kind"]> = {
  screen: Extract<LearnScreen, { kind: K }>;
  /* The player's fill: {{firm.*}}, {{tool}}, {{class.*}}. */
  t: (s: string) => string;
  /* For the software's own chrome (account names, initials, paths). */
  learnerName: string;
  firm: FirmView;
  /* The learner's tool (cv2:tool, else the firm's tool). */
  tool: Tool;
  /* Sets the coach. Call it from an effect keyed on the screen's own state,
   * not on every render. The player clears it when the screen changes. */
  setCoach: (coach: LearnCoach | null) => void;
  /* A library module's own fictional workplace (manifest.sim): the
   * software shows its company and its recent chats, never the default
   * practice company's. Absent on edition 1 and the other courses. */
  sim?: { company: string; recents?: string[] };
};
