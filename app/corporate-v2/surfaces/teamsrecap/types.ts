/* Props for the Teams meeting recap (M1). Everything shown comes in
 * through these: the surface holds no course content and decides nothing. */

import type { StopNote, ToolMessage } from "@/app/corporate-v2/tools/types";

export type RecapPerson = { name: string; address?: string };

/** A file shared in the meeting, shown under Files. */
export type RecapFile = { name: string; kind: "word" | "excel" | "powerpoint" | "pdf" };

/** One line of the transcript: who spoke, when (time into the meeting, as
 * Teams prints it: "0:12", "13:40", "1:02:05") and what they said. */
export type RecapLine = { id: string; speaker: string; at: string; text: string };

/** A section of the AI notes ("Meeting notes"): a bold heading, the line
 * after it, and bullet points under it when the section is open. */
export type RecapSection = {
  id: string;
  heading: string;
  text?: string;
  bullets?: string[];
  /** Where in the recording the section starts ("3:00"). */
  at?: string;
};

/** A follow-up task Copilot found. */
export type RecapTask = { id: string; text: string; owner?: string };

/** "Name mentioned you": the line in which the learner was named. */
export type RecapMention = { id: string; who: string; at: string; text: string; name: string };

/** The tabs in the recap's notes card. */
export type RecapTab = "summary" | "mentions" | "transcript";

/** A row in the chat list besides the meeting itself. */
export type RecapChatRow = { id: string; name: string; preview: string; time: string; unread?: boolean };

/** The Copilot pane in the meeting. */
export type RecapCopilotState = {
  messages: ToolMessage[];
  draft: string;
  onDraftChange: (v: string) => void;
  onSend: () => void;
  canSend: boolean;
  /** Suggested questions, as chips over the composer. */
  suggestions?: string[];
  onSuggestion?: (s: string) => void;
  /** A reply drawn as sentences (ToolMessage.sentences) can be picked. */
  onPickSentence?: (messageId: string, index: number) => void;
  onFeedback?: (messageId: string, up: boolean) => void;
  /** "View prompts" under the thread. */
  onViewPrompts?: () => void;
  /** Why the last send was stopped, right above the composer (a course
   * line; ComposerStop in tools/shared.tsx). */
  stop?: StopNote;
};
