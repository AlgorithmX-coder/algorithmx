import type { MailItem, Person, Recipient } from "@/app/corporate-v2/surfaces/outlook";
import type { PhoneContact, RecentCall } from "@/app/corporate-v2/surfaces/phone";
import { addressOf, firmDomain } from "./logic";

/* What the software on the screen needs to draw Module 8's Thursday, and
 * that the manifest does not say: addresses, numbers, the two emails as
 * Outlook lists them, the call in the iPhone's Recents. Every name, time,
 * address and number the manifest gives is used as given (Sam Patel in
 * Marketing, sam.patel@hartwellgroup.example at 11:14, the 15:05 call from
 * 01632 960452, mailbox-quota-help.example). Everything else here is a
 * guess, listed in the builder's report, and invented the way the course
 * invents: addresses end in .example and numbers sit in Ofcom's drama
 * ranges (01632 960xxx, 07700 900xxx). */

/* The course's Thursday. Today's galleries are dated Friday 4 December 2026,
 * and the wrong-Sam email in the Outlook gallery is Thu 03/12/2026. */
export const DAY = { lock: "Thursday 3 December", short: "Thu", numeric: "03/12/2026" };

/* The lookalike page the learner typed into (incident 1). The host is the
 * manifest's; the path is the one the web surfaces gallery uses. */
export const FAKE_SIGNIN_URL = "https://mailbox-quota-help.example/common/login";

/* GUESSES: the contact's two numbers and Sam Patel's work number. */
const CONTACT_MOBILE = "07700 900461";
const CONTACT_WORK = "01632 960210";
const SAM_WORK = "01632 960387";

const svg = (s: string) => `data:image/svg+xml;utf8,${encodeURIComponent(s)}`;
export const TAB_ICON = {
  microsoft: svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 23 23'><rect width='10.9' height='10.9' fill='#f25022'/><rect x='12.1' width='10.9' height='10.9' fill='#7fba00'/><rect y='12.1' width='10.9' height='10.9' fill='#00a4ef'/><rect x='12.1' y='12.1' width='10.9' height='10.9' fill='#ffb900'/></svg>"),
  globe: svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><circle cx='8' cy='8' r='6.5' fill='none' stroke='#5f6368' stroke-width='1.2'/><path d='M1.5 8h13M8 1.5c2 2 2 11 0 13M8 1.5c-2 2-2 11 0 13' fill='none' stroke='#5f6368' stroke-width='1.1'/></svg>"),
};

export type World = ReturnType<typeof buildWorld>;

export function buildWorld({ firmName, contactName, contactRole, learnerName }: { firmName: string; contactName: string; contactRole: string; learnerName: string }) {
  const domain = firmDomain(firmName);
  const me: Person = { name: learnerName, address: addressOf(learnerName.split(" ")[0], domain), company: firmName };
  const contact: Person = {
    name: contactName,
    address: addressOf(contactName, domain),
    title: contactRole || undefined,
    company: firmName,
    workPhone: CONTACT_WORK,
    mobile: CONTACT_MOBILE,
  };
  const samHere: Person = { name: "Sam Patel", address: addressOf("Sam Patel", domain), department: "Marketing", company: firmName, workPhone: SAM_WORK };
  /* The manifest's wrong Sam: "sam.patel@hartwellgroup.example, a Sam at another firm". */
  const samThere: Person = { name: "Sam Patel", address: "sam.patel@hartwellgroup.example", external: true };
  const contactRcpt: Recipient = { id: "contact", name: contact.name, address: contact.address };

  /* Incident 1: the email that started it. The manifest gives its title,
   * that it asked you to sign in to keep your messages, and that you
   * clicked at about 09:35. GUESSES: the sender's name and address, the
   * time it arrived and its wording. */
  const phish: MailItem = {
    id: "phish",
    from: { name: "Microsoft 365", address: "no-reply@mailbox-quota-help.example", external: true },
    to: [{ id: "me", name: me.name, address: me.address }],
    subject: "Mailbox almost full",
    time: "09:31",
    when: `${DAY.short} ${DAY.numeric} 09:31`,
    body: ["Your mailbox is almost full.", "Sign in to keep your messages."],
  };

  /* Incident 2: the email as it sits in Sent Items. Time and recipient are
   * the manifest's; the subject, body and file are the Outlook gallery's
   * (marked PLACEHOLDER there, GUESSES here). */
  const wrongSam: MailItem = {
    id: "wrong-sam",
    from: me,
    to: [{ id: "sp", name: samThere.name, address: samThere.address, external: true }],
    subject: "Client contact list",
    time: "11:14",
    when: `${DAY.short} ${DAY.numeric} 11:14`,
    body: ["Hi Sam, here is the client contact list for the newsletter."],
    attachments: [{ id: "list", name: "Client contact list.xlsx", size: "52 KB" }],
  };

  const phoneContacts: PhoneContact[] = [
    {
      id: "contact",
      name: contact.name,
      subtitle: contactRole ? `${contactRole}, ${firmName}` : firmName,
      numbers: [
        { label: "mobile", number: CONTACT_MOBILE },
        { label: "work", number: CONTACT_WORK },
      ],
      email: contact.address,
    },
    { id: "sam", name: samHere.name, subtitle: `Marketing, ${firmName}`, numbers: [{ label: "work", number: SAM_WORK }], email: samHere.address },
  ];
  const contactNumbers = phoneContacts[0].numbers.map((n) => n.number);

  /* Incident 3: the call, as Recents lists an answered call from a number
   * that is not a contact. GUESS: its length. */
  const caller: RecentCall = { id: "caller", number: "01632 960452", label: "United Kingdom", when: "15:05", day: "Today", duration: "1 minute" };

  return { domain, me, contact, contactRcpt, samHere, samThere, phish, wrongSam, phoneContacts, contactNumbers, caller };
}

/* A call the learner made to the contact, as Recents lists it. GUESS: its
 * length. */
export function outgoingCall(id: string, w: World, number: string, when: string): RecentCall {
  const label = w.phoneContacts[0].numbers.find((n) => n.number === number)?.label ?? "mobile";
  return { id, name: w.contact.name, number, label, when, day: "Today", outgoing: true, duration: "2 minutes", contactId: "contact" };
}
