import { MODULE_2 } from "@/app/ai-cleared/manifests/module2";
import type { DataPack, SandboxPractise } from "@/app/ai-cleared/engine/types";

/* Everything the paste test shows comes from the Module 2 manifest
 * (finance track). Nothing here invents a person, client or figure; the
 * helpers only read rows out of the manifest's desk. */

export const FINANCE = MODULE_2.tracks.finance!;
export const PACK: DataPack = FINANCE.dataPack!;
export const SANDBOX = FINANCE.practise as SandboxPractise;

/* The partner's words, lifted from the task line. */
export const PARTNER_ASK = (() => {
  const m = SANDBOX.task.match(/“([^”]+)”/);
  return m ? m[1] : "Chase Ashcombe for that overdue invoice, polite but firm, today please.";
})();

function row(deskTitle: string, key: string): string {
  const d = SANDBOX.desk.find((x) => x.title === deskTitle);
  return d?.rows.find((r) => r.key === key)?.value ?? "";
}

/* Sales invoice rows: "Daniel Okafor · d.okafor@…", "INV-2041 · issued 17 Jul 2026 · terms 30 days" … */
const contact = row("Sales invoice", "Contact").split("·").map((s) => s.trim());
const invoice = row("Sales invoice", "Invoice").split("·").map((s) => s.trim());
const bank = row("Sales invoice", "Our bank").split("·").map((s) => s.trim());
const employee = row("Payroll extract", "Employee").split("·").map((s) => s.trim());

export const INVOICE = {
  client: row("Sales invoice", "Client"),
  contactName: contact[0] ?? "",
  contactEmail: contact[1] ?? "",
  /* the contact's phone is in the pack's facts line */
  contactPhone: (PACK.facts.match(/07700 900123/) ?? [""])[0],
  number: invoice[0] ?? "",
  issued: (invoice[1] ?? "").replace(/^issued\s+/i, ""),
  terms: (invoice[2] ?? "").replace(/^terms\s+/i, ""),
  amount: row("Sales invoice", "Amount"),
  sortCode: (bank[0] ?? "").replace(/^sort code\s+/i, ""),
  account: (bank[1] ?? "").replace(/^account\s+/i, ""),
};

export const PAYROLL = {
  name: employee[0] ?? "",
  role: employee[1] ?? "",
  ni: row("Payroll extract", "NI number"),
  salary: row("Payroll extract", "Salary"),
};

/* The firm's own office, from the Module 2 prove bank (PUBLIC). */
export const FIRM_ADDRESS = "14 Bread Street, London EC4";
