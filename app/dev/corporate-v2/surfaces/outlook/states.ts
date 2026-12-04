/* The review states of the Outlook and Excel surfaces, in order. Shared by
 * the server page (to read ?state=) and the client gallery. */

export const STATES = [
  { id: "compose", label: "Compose: wrong Sam" },
  { id: "suggest", label: "Compose: typing Sam" },
  { id: "many", label: "Compose: 40 in To, Bcc shown" },
  { id: "sendmenu", label: "Compose: Send menu" },
  { id: "popped", label: "Compose: popped out, workbook attached" },
  { id: "sent", label: "Sent Items" },
  { id: "card", label: "Sender card, full" },
  { id: "people", label: "Company directory" },
  { id: "excel", label: "Excel: workbook" },
  { id: "tabmenu", label: "Excel: tab menu" },
  { id: "unhide", label: "Excel: Unhide dialog" },
  { id: "unhidden", label: "Excel: sheet unhidden" },
] as const;

export type StateId = (typeof STATES)[number]["id"];
