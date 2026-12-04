/* Every state the Word review page can show, by id (?s=<id>). */

export const STATES = [
  { id: "plain", label: "Plain Word (no Copilot)" },
  { id: "pane-empty", label: "Copilot pane, empty" },
  { id: "pane-summary", label: "Pane with a summary reply" },
  { id: "draft", label: "Draft with Copilot" },
  { id: "narrow", label: "Narrow: summary, pick a sentence" },
] as const;
export type StateId = (typeof STATES)[number]["id"];
