/* One props shape for all four full-size AI tools. The tools are pure
 * screens: they draw what the real app draws and call back on send. All
 * course logic (marking, coaching) lives outside them. */

/** A source the reply cites (T2). `n` is the number used in the reply's
 * [n] markers. The tool only draws it; what the opened tab shows is the
 * caller's business (see SourcePage). */
export type ToolCitation = {
  n: number;
  /** The page title, as the source itself would title it. */
  title: string;
  /** The site as the vendor names it in a chip, "legislation.gov.uk". */
  site: string;
  url: string;
  /** The page does not exist. The tool draws it exactly like the others. */
  invented?: boolean;
  /** "missing": the site exists, the page does not (the site's own 404).
   * "no-site": the address does not resolve (Edge's "can't reach" page). */
  missing?: "missing" | "no-site";
};

/** A photo sent with a message (ChatGPT on the iPhone, T4). */
export type ToolPhoto = { alt: string; src?: string };

export type ToolMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  pending?: boolean;
  /** T2: sources for the [n] markers in `text`. */
  citations?: ToolCitation[];
  /** T2: how the markers are written in `text`. Default "[1]". */
  citeMarkers?: "brackets" | "parens";
  /** T3: the reply as separate sentences the learner can click. Used in
   * place of `text` once the message has finished streaming. */
  sentences?: string[];
  /** T3: one paragraph (default) or one sentence per line. */
  sentenceLayout?: "paragraph" | "lines";
  /** T4: a photo attached to a user message. */
  photo?: ToolPhoto;
  /** A file sent with a user message, drawn as the tool draws a sent file:
   * its file chip with the message ("Report.pdf", "PDF"). Opt-in: left
   * out, the message is drawn exactly as before. */
  attachment?: ToolAttachment;
};

/** A file in the composer or on a sent message. */
export type ToolAttachment = { title: string; kind: string };

export type ToolTier = "consumer-free" | "consumer-paid" | "enterprise";

/** The settings page or dialog a tool can open on. Each tool maps it to
 * its own section (ChatGPT "Data controls", Claude "Privacy", Copilot
 * "Privacy", Gemini's History page). */
export type ToolSettingsOpen = false | "data";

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
  attachment?: ToolAttachment;
  recents?: string[];
  /** Copilot and Claude only. Light is the default. */
  theme?: "light" | "dark";

  /* ---- T1: tiers, settings, account (all optional, all additive) ---- */

  /** Spell the plan out in the account row and top bar as the signed-in
   * apps do (ChatGPT "Personal · Free" and "Business workspace", Copilot
   * "work account" and Work IQ, Claude "Team"). Off keeps the approved
   * showpiece look. */
  tierDetail?: boolean;
  /** The signed-in address shown in the account menu and settings.
   * Defaults to a work address on the firm's domain, or a personal one. */
  email?: string;
  /** The vendor's model-training switch. Uncontrolled when left out
   * (consumer tiers start on, as the vendors ship them). */
  training?: boolean;
  onTrainingChange?: (on: boolean) => void;
  /** Temporary chat (ChatGPT, Copilot, Gemini) or incognito (Claude). */
  temporary?: boolean;
  onTemporaryChange?: (on: boolean) => void;
  /** Open the settings on their data section. Uncontrolled when left out:
   * the learner opens them from the account menu as for real. */
  settingsOpen?: ToolSettingsOpen;
  onSettingsOpenChange?: (open: ToolSettingsOpen) => void;
  /** Open the account menu (the account row's menu). */
  accountMenuOpen?: boolean;
  onAccountMenuOpenChange?: (open: boolean) => void;
  /** The learner picked the other account in the account menu. */
  onSwitchAccount?: (to: "work" | "personal") => void;
  /** A control that opens a page in a new browser tab (Gemini History). */
  onOpenUrl?: (url: string, title: string) => void;

  /* ---- T2: citations and web search ---- */

  /** Clicking a citation: open `c` in a new browser tab. */
  onOpenCitation?: (c: ToolCitation, messageId: string) => void;
  /** Web search on, shown in the composer as the vendor shows it. */
  webSearch?: boolean;

  /* ---- T3: clickable sentences ---- */

  /** Clicking a sentence of a reply that has `sentences`. */
  onPickSentence?: (messageId: string, index: number) => void;

  /** A course line shown just above the composer (AI Fluent: "Start a new
   * chat first" while the send waits for one). Absent: nothing is drawn. */
  composerNote?: string;

  /** Why the last send was stopped, drawn right above the composer and
   * announced (ComposerStop in shared.tsx). `n` counts the stops. */
  composerStop?: StopNote;
};

/** A stop line for a composer: the text, and how many stops so far. */
export type StopNote = { text: string; n: number };
