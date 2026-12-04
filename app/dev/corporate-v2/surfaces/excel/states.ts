/* The review states of the Excel surface (X1), in order. Shared by the
 * server page (to read ?state=) and the client gallery. */

export const STATES = [
  { id: "plain", label: "Excel: no Copilot, formula in the bar" },
  { id: "range", label: "Excel: range, status bar totals" },
  { id: "tabmenu", label: "Excel: hidden sheet, tab menu" },
  { id: "button", label: "Copilot button in the sheet" },
  { id: "empty", label: "Copilot pane: empty" },
  { id: "reply", label: "Copilot pane: analysis reply" },
  { id: "spot", label: "Copilot pane: sentences to pick" },
  { id: "ribbon", label: "Copilot button moved to the ribbon" },
] as const;

export type StateId = (typeof STATES)[number]["id"];
