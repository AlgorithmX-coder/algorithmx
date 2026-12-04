"use client";

import type { ToolId } from "../shell/Workstation";
import type { ToolProps } from "./types";
import Copilot from "./Copilot";
import ChatGPT from "./ChatGPT";
import Claude from "./Claude";
import Gemini from "./Gemini";

export type { ToolMessage, ToolProps, ToolTier } from "./types";
export { useToolChat } from "./useToolChat";

/* Mount one of the four full-size tools by id. */
export function ToolApp({ tool, ...props }: ToolProps & { tool: ToolId }) {
  switch (tool) {
    case "copilot": return <Copilot {...props} />;
    case "chatgpt": return <ChatGPT {...props} />;
    case "claude": return <Claude {...props} />;
    case "gemini": return <Gemini {...props} />;
  }
}
