/* The review states of the Teams meeting recap (M1), in order. Shared by
 * the server page (to read ?state=) and the client gallery. */

export const STATES = [
  { id: "summary", label: "Recap: AI summary" },
  { id: "spot", label: "AI summary, lines pickable" },
  { id: "transcript", label: "Recap: Transcript" },
  { id: "mentions", label: "Recap: Mentions" },
  { id: "copilot", label: "Copilot in the meeting: empty" },
  { id: "chat", label: "Copilot: recap reply, pickable" },
  { id: "window", label: "Popped out, with Copilot" },
  { id: "chatgpt", label: "Not Copilot (ChatGPT firm)" },
] as const;

export type StateId = (typeof STATES)[number]["id"];
