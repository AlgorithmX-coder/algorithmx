/* The gallery states, shared by the page (server) and the gallery (client). */

export const STATES = {
  "B1 Sign-in and browser": [
    ["signin-real", "Sign-in, real address"],
    ["signin-fake", "Sign-in, lookalike address"],
    ["signin-password", "Password"],
    ["signin-code", "Authenticator code"],
    ["signin-stay", "Stay signed in?"],
    ["signin-blank", "Went blank"],
    ["update", "Fake update pop-up"],
    ["downloads", "Downloads flyout"],
    ["extensions", "Extensions menu"],
    ["ext-popup", "Extension pop-up"],
    ["ext-summary", "Extension summary"],
  ],
  "B2 Share dialog": [
    ["share-anyone", "Anyone link, external"],
    ["share-audience", "Audience picker"],
    ["share-role", "Permission menu"],
    ["share-settings", "Link settings"],
    ["share-board", "Named people, ends Friday"],
    ["share-add", "Add people"],
  ],
  "B3 PDF viewer": [
    ["pdf-redacted", "Drawn-on redaction"],
    ["pdf-find", "Find under the boxes"],
    ["pdf-hidden", "White text (Cleared M4)"],
  ],
  "B4 Finance system": [
    ["fin-suppliers", "Suppliers"],
    ["fin-search", "No such supplier"],
    ["fin-supplier", "Supplier record"],
    ["fin-orders", "Purchase orders"],
    ["fin-order", "One order"],
    ["fin-invoices", "Invoices"],
    ["fin-run", "Payment run"],
  ],
} as const;

export type SurfaceState = (typeof STATES)[keyof typeof STATES][number][0];
export const ALL_STATES = Object.values(STATES).flat().map((s) => s[0]) as SurfaceState[];
