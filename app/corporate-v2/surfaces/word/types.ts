import type { StopNote } from "@/app/corporate-v2/tools/types";
/* The Word surface's props. Everything on screen comes in through these;
 * the surface draws what Word draws and calls back. No course wording. */

/** Word's built-in paragraph styles, as the Normal template names them. */
export type WordStyle = "title" | "subtitle" | "heading1" | "heading2" | "heading3" | "normal" | "bullet" | "number";

/** One paragraph. Consecutive "bullet" or "number" paragraphs form one list,
 * as they do in Word. `text` may carry **bold** runs. */
export type WordBlock = { id: string; style?: WordStyle; text: string };

/** A citation in a Copilot reply: the "[n]" marker in the reply's text
 * points at a paragraph of the open document. */
export type WordRef = { n: number; blockId: string };

export type WordCopilotMessage = {
  id: string;
  role: "user" | "copilot";
  /** Paragraphs, "- " bullets, "1. " lists, **bold** and [n] markers. */
  text: string;
  /** Still writing: dots until text arrives, then the stop button. */
  pending?: boolean;
  refs?: WordRef[];
  /** Copilot wrote something for the document: offer Keep it and Discard. */
  offerKeep?: boolean;
  /** Keep it was pressed: the buttons give way to a quiet note. */
  kept?: boolean;
};

/** A sentence or paragraph the learner picked in the document. */
export type WordPick = { blockId: string; sentence?: number; text: string };

export type WordCopilotProps = {
  /** The pane. Uncontrolled when left out (starts closed). */
  paneOpen?: boolean;
  onPaneOpenChange?: (open: boolean) => void;
  messages: WordCopilotMessage[];
  draft: string;
  onDraftChange: (v: string) => void;
  onSend: () => void;
  /** Default: there is text in the composer. */
  canSend?: boolean;
  /** The prompt cards under the composer in an empty chat. */
  suggestions?: string[];
  onSuggestion?: (text: string, index: number) => void;
  onCopy?: (messageId: string, text: string) => void;
  onKeep?: (messageId: string) => void;
  onDiscard?: (messageId: string) => void;
  /** A citation chip in a reply was clicked; Word also scrolls to it. */
  onReference?: (ref: WordRef, messageId: string) => void;
  onNewChat?: () => void;
  /** The empty pane's heading. */
  greeting?: string;
  /** The composer's mode chip: "Allow editing" (Word's default) or "Chat only". */
  mode?: "edit" | "chat";
  onModeChange?: (m: "edit" | "chat") => void;
  /** The Copilot button in the corner of the page (default on). */
  actionButton?: boolean;
  /** The licence line at the foot of an empty pane, e.g. "M365 Copilot". */
  plan?: string;
  /** Why the last send was stopped, right above the composer (a course
   * line, not Word's; ComposerStop in tools/shared.tsx). */
  stop?: StopNote;
};

/** "Draft with Copilot" at the top of a blank page. */
export type WordDraftBoxProps = {
  prompt: string;
  onPromptChange: (v: string) => void;
  onGenerate: () => void;
  /** Writing: Stop shows in place of Generate. */
  pending?: boolean;
  /** A draft has been written into the page: Keep it, Regenerate, Discard. */
  done?: boolean;
  onKeep?: () => void;
  onRegenerate?: () => void;
  onDiscard?: () => void;
  onClose?: () => void;
};

export type WordSurfaceProps = {
  /** "Month-end commentary.docx". The title bar drops ".docx". */
  fileName: string;
  /** After the name: "Saved", "Last Modified: Just now". Empty hides it. */
  status?: string;
  /** The sensitivity label beside the name ("General", "Confidential"). */
  sensitivity?: string;
  autoSave?: boolean;
  blocks: WordBlock[];
  /** A number (1 = 100%) or "fit": the page width fits the window. */
  zoom?: number | "fit";
  /** The proofing language in the status bar. */
  language?: string;
  /** "Colourful" draws the title bar in Word blue, as the Colourful Office
   * theme does; the default is the light title bar of the 2025 captures. */
  theme?: "light" | "colourful";

  /* ---- the document ---- */
  /** Hovering shades a sentence or a paragraph as a selection would;
   * clicking calls onPick. Off: plain text you can select. */
  pick?: "sentence" | "paragraph" | null;
  picked?: { blockId: string; sentence?: number } | null;
  onPick?: (p: WordPick) => void;
  /** Text selected with the mouse, and the paragraphs it touches. */
  onSelectText?: (text: string, blockIds: string[]) => void;
  onBlockClick?: (blockId: string) => void;
  /** Paragraphs drawn as selected (for example, a cited passage). */
  highlight?: string[];

  /* ---- Copilot ---- */
  /** Present only when the learner's tool is Copilot. Left out, this is
   * plain Word: no Copilot button, no pane. */
  copilot?: WordCopilotProps | null;
  /** Draft with Copilot over the top of the page (needs `copilot`). */
  draftBox?: WordDraftBoxProps | null;
};
