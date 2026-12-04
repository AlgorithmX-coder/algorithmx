/* The review states of Copilot in Outlook (O2), in order. Shared by the
 * server page (to read ?state=) and the client gallery. */

export const STATES = [
  { id: "help", label: "Reply: Help me write" },
  { id: "prompt", label: "Draft with Copilot: prompt box" },
  { id: "typed", label: "Draft with Copilot: prompt typed" },
  { id: "generating", label: "Draft with Copilot: generating" },
  { id: "draft", label: "Draft with Copilot: the draft" },
  { id: "kept", label: "Draft kept" },
  { id: "new", label: "New mail: prompt box" },
  { id: "summarize", label: "Message: Summarize" },
  { id: "summary", label: "Summary by Copilot" },
  { id: "pane", label: "Copilot pane: empty" },
  { id: "chat", label: "Copilot pane: chat" },
  { id: "chatgpt", label: "Not Copilot (ChatGPT firm)" },
] as const;

export type StateId = (typeof STATES)[number]["id"];
