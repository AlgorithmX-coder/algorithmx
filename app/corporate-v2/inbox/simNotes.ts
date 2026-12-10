/* Owner 2026-12-10: every control the practice draws does something. The
 * inbox draws Outlook, Teams, Windows and an iPhone in full, and most of
 * their controls are drawn only (spans with a tooltip, or ribbon buttons
 * with no action). One click handler on the screen finds the control that
 * was pressed and answers with a short note: what the real app would do,
 * and, where it matters to the lesson, why it is not the same as
 * reporting. Controls the lesson uses (Report, Report phishing, Report
 * this message, Report Spam, the sender, links) keep their own handlers
 * and are never matched here. */

/** The drawn-only controls. A match must not sit inside a real button. */
export const DECOR_SELECTOR = [
  "[data-sim-label]",
  "span[title]",
  "span.ibt-mi",
  ".ibo-tab",
  ".ibo-pivot",
  ".ibt-conv-tab",
  ".ibo-btn",
  ".ibo-search",
  ".ibt-search",
  "button.ibo-rb[data-k]:not([data-k='report'])",
].join(", ");

/** The note for a control, by its label (tooltip or visible words). */
export function noteFor(raw: string): string {
  const label = raw.replace(/\s+/g, " ").trim();
  const l = label.toLowerCase();
  if (!l) return "That works in the real app. Here, check each message and sort it.";
  if (l === "reply" || l === "reply all" || l === "forward") {
    return "In the real app, this starts a reply. Never reply to or forward a message you think is phishing: report it.";
  }
  if (l === "delete") return "Deleting is not reporting. If it is phishing, use Report, then Report phishing.";
  if (l === "archive" || l === "sweep" || l === "move to") return "Moving a message away is not reporting. If it is phishing, use Report, then Report phishing.";
  if (l === "block caller") return "In the real app, this blocks the number. To report a scam text, use Report Spam under the message.";
  if (l === "copy link") return "Nothing is copied in this practice. Never pass on a link you have doubts about.";
  if (l === "minimise" || l === "maximise" || l === "close") return "The window stays open for this practice.";
  if (l === "search") return "In the real app, this searches. Here, every message you need is already on screen.";
  return `${label} works in the real app. Here, check each message and sort it.`;
}

/** Skip a control that is already the selected one (Home, Focused, Mail). */
export function isCurrent(attrs: { active?: string | null; selected?: string | null }): boolean {
  return attrs.active === "true" || attrs.selected === "true";
}
