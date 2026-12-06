/* Outlook's People: the people Jordan works with. The Northfield staff and
 * the supplier contact every module already uses, as their own email
 * signatures give them (name, job, company, work phone), plus whoever is in
 * this computer's address book (the contacts a lesson adds, the people
 * Jordan has written to). Nothing here is new: each line comes from a
 * module's signatures and addresses. Data only, so People never changes
 * what a lesson checks. */

import { DOMAIN, type Contact, type Person } from "./mail";

export interface Card extends Person {
  /** The line under the name: their job, and the company when it is not Northfield. */
  title?: string;
  company?: string;
  /** Work phone, only where every module that gives one agrees. */
  phone?: string;
}

const NF = "Northfield Supplies";

/** The people every module shares, as their signatures give them. Ravi
 *  Desai's phone is left out: his signature gives 01632 960 409, which is
 *  also Jordan's old number in Module 2. */
export const DIRECTORY: Card[] = [
  { name: "Daniel Okafor", address: `daniel.okafor@${DOMAIN}`, title: "Office Manager", company: NF, phone: "01632 960 400" },
  { name: "Sarah Patel", address: `sarah.patel@${DOMAIN}`, title: "Warehouse Supervisor", company: NF, phone: "01632 960 412" },
  { name: "Priya Shah", address: `priya.shah@${DOMAIN}`, title: "Accounts", company: NF, phone: "01632 960 405" },
  { name: "Emma Clarke", address: `emma.clarke@${DOMAIN}`, title: "HR Advisor", company: NF, phone: "01632 960 407" },
  { name: "Ravi Desai", address: `ravi.desai@${DOMAIN}`, title: "IT Support", company: NF },
  { name: "Tom Hale", address: "tom.hale@harlowpackaging.example", title: "Account Manager", company: "Harlow Packaging Ltd", phone: "01632 960 552" },
];

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** A contact's "detail" line ("Baker, Kent Bakery") split into job and company. */
function fromDetail(c: Contact): Card {
  const d = c.detail?.trim();
  if (!d) return { name: c.name, address: c.address };
  const i = d.indexOf(", ");
  /* "Kent Flour Mills (a supplier)" or "Harlow Packaging (External)" is a firm, not a job */
  const firm = i < 0 ? /^(.+?)\s*\((?:a supplier|a customer|external)\)$/i.exec(d) : null;
  if (firm) return { name: c.name, address: c.address, company: firm[1] };
  return i > 0 ? { name: c.name, address: c.address, title: d.slice(0, i), company: d.slice(i + 2) } : { name: c.name, address: c.address, title: d };
}

/** Everyone, once each (by email address), A to Z by name. The shared
 *  people keep their signature details; anyone else shows what the
 *  address book knows. */
export function peopleList(contacts: readonly Contact[]): Card[] {
  const out: Card[] = DIRECTORY.map((c) => ({ ...c }));
  for (const c of contacts) {
    if (out.some((x) => same(x.address, c.address))) continue;
    out.push(fromDetail(c));
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, "en-GB") || a.address.localeCompare(b.address));
}

/** The search box: any word of the query in the name, email, job or company. */
export function filterPeople(list: readonly Card[], query: string): Card[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [...list];
  return list.filter((c) => {
    const hay = [c.name, c.address, c.title ?? "", c.company ?? ""].join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

/** The line under a name in the list and on the card. */
export function cardLine(c: Card): string {
  return [c.title, c.company].filter(Boolean).join(", ");
}
