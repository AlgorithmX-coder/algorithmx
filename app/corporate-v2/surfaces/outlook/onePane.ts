/* Outlook on a window as narrow as a phone shows one pane at a time, as
 * Outlook's phone app does: the message list, or the open message or reply
 * filling the width with a back arrow to the list. Which pane is in front
 * is decided here; whether the window is narrow enough is decided by width
 * in outlook-x.css (ONE_PANE_MAX_MAIN) and outlook-copilot.css
 * (COPILOT_FULL_MAX), never by module. Wide windows show every pane as
 * before, whatever this says. */

/** The main area (list and reading pane, the Copilot pane not counted) at
 * or under this width shows one pane at a time: below it the 220px list
 * would leave the reading pane under 300px. */
export const ONE_PANE_MAX_MAIN = 540;

/** The Outlook window at or under this width shows the Copilot pane alone,
 * over the mail, until it is closed: beside it the mail would be under
 * 300px wide. */
export const COPILOT_FULL_MAX = 660;

export type PaneInFront = "list" | "read";

/** The pane in front on a narrow window: the reading pane while a message
 * or a reply is open, unless the learner went back to the list. */
export function paneInFront({ reading, toList }: { reading: boolean; toList: boolean }): PaneInFront {
  return reading && !toList ? "read" : "list";
}
