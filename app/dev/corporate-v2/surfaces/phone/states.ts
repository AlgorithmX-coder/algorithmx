/* The gallery states, shared by the page (server) and the gallery (client). */

export type GalleryStateId =
  | "lock-asleep"
  | "lock-alert"
  | "lock-centre"
  | "lock-bombing"
  | "lock-whatsapp"
  | "auth-type"
  | "auth-approve"
  | "auth-pick"
  | "passkey"
  | "whatsapp"
  | "call-in"
  | "call-unknown"
  | "call-locked"
  | "call-captions"
  | "call-out"
  | "recents"
  | "recents-info"
  | "contacts"
  | "contact-card"
  | "keypad"
  | "messages-list"
  | "messages-thread";

export const STATES: { group: string; items: { id: GalleryStateId; label: string }[] }[] = [
  {
    group: "Lock Screen (P1)",
    items: [
      { id: "lock-asleep", label: "02:14 lights up" },
      { id: "lock-alert", label: "Account alert" },
      { id: "lock-centre", label: "Notification Centre" },
      { id: "lock-bombing", label: "Five prompts in a row" },
      { id: "lock-whatsapp", label: "Message, then a prompt" },
    ],
  },
  {
    group: "Authenticator and passkey (P1)",
    items: [
      { id: "auth-type", label: "Number matching" },
      { id: "auth-approve", label: "Approve / Deny" },
      { id: "auth-pick", label: "Pick a number" },
      { id: "passkey", label: "Passkey with Face ID" },
    ],
  },
  {
    group: "Calls and WhatsApp (P2)",
    items: [
      { id: "whatsapp", label: "WhatsApp, unknown" },
      { id: "call-in", label: "Incoming, contact" },
      { id: "call-unknown", label: "Incoming, maybe:" },
      { id: "call-locked", label: "Incoming, locked" },
      { id: "call-captions", label: "In call, captions" },
      { id: "call-out", label: "Calling" },
    ],
  },
  {
    group: "Phone app and Messages (P2)",
    items: [
      { id: "recents", label: "Recents" },
      { id: "recents-info", label: "Call details" },
      { id: "contacts", label: "Contacts" },
      { id: "contact-card", label: "Contact card" },
      { id: "keypad", label: "Keypad" },
      { id: "messages-list", label: "Messages list" },
      { id: "messages-thread", label: "Messages thread" },
    ],
  },
];
