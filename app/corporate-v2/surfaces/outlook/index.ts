/* Outlook surfaces for the corporate v2 rollout (O1 compose, Sent Items,
 * the full profile card, D1 company directory, Report, links and buttons
 * in a message). Import from here. */

export { OutlookSurface, type OutlookModule, type OutlookSurfaceProps } from "./Outlook";
export { Compose, mailTipsFor, LARGE_AUDIENCE } from "./Compose";
export { ContactCard } from "./ContactCard";
export { Reading, type CardState } from "./Reading";
export { matchPeople } from "./People";
export { AttachmentChip, Av, avatarColour, bodyText, initialsOf } from "./bits";
export { CopilotMark, CopilotPane, DraftWithCopilot, SummaryCard } from "./Copilot";
export type { ComposeDraft, ComposeHandlers, ComposePick, MailAttachment, MailFolder, MailItem, MailLink, MailPara, Person, Recipient, RecipientField, ReportHow } from "./types";
export type { CopilotAdjust, CopilotDraft, CopilotDraftHandlers, CopilotLength, CopilotPaneState, CopilotSummary, CopilotTone, OutlookCopilot } from "./types";
