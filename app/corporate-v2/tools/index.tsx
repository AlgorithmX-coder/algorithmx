"use client";

import type { ToolId } from "../shell/Workstation";
import type { ToolProps } from "./types";
import Copilot from "./Copilot";
import ChatGPT from "./ChatGPT";
import Claude from "./Claude";
import Gemini from "./Gemini";

export type { ToolAttachment, ToolMessage, ToolProps, ToolTier, ToolCitation, ToolPhoto, ToolSettingsOpen } from "./types";
export { useToolChat } from "./useToolChat";
/* T2: what a citation opens in its new tab. T1: Gemini's History page,
 * which Gemini opens in its own tab rather than a dialog. */
export { SourcePage, sourceTab, sourceKind } from "./SourcePage";
export { GeminiHistoryPage, GEMINI_HISTORY_URL } from "./GeminiExtras";
export { faviconFor, signedInEmail } from "./extras";

/* Mount one of the four full-size tools by id. */
export function ToolApp({ tool, ...props }: ToolProps & { tool: ToolId }) {
  switch (tool) {
    case "copilot": return <Copilot {...props} />;
    case "chatgpt": return <ChatGPT {...props} />;
    case "claude": return <Claude {...props} />;
    case "gemini": return <Gemini {...props} />;
  }
}
