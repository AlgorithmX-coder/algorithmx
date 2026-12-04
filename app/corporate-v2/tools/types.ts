/* One props shape for all four full-size AI tools. The tools are pure
 * screens: they draw what the real app draws and call back on send. All
 * course logic (marking, coaching) lives outside them. */

export type ToolMessage = { id: string; role: "user" | "assistant"; text: string; pending?: boolean };

export type ToolTier = "consumer-free" | "consumer-paid" | "enterprise";

export type ToolProps = {
  firmName: string;
  learnerName: string;
  /** Default enterprise: the firm's own work account. */
  tier?: ToolTier;
  messages: ToolMessage[];
  draft: string;
  onDraftChange: (v: string) => void;
  onSend: () => void;
  canSend: boolean;
  onNewChat?: () => void;
  attachment?: { title: string; kind: string };
  recents?: string[];
  /** Copilot and Claude only. Light is the default. */
  theme?: "light" | "dark";
};
