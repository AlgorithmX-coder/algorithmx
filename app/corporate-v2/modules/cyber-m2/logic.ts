import type { LearnScreen } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_2 } from "@/app/cyber-awareness/manifests/module2";
import type { MailItem, Person, Recipient } from "@/app/corporate-v2/surfaces/outlook";
import { addressFor, domainOf } from "@/app/corporate-v2/modules/cyber-m1/logic";

/* Cyber Awareness Module 2, Learn "the tells that work": the five
 * switches, each shown on the real Outlook. This file holds what the
 * screen draws (pure data, so it can be tested without a browser). Every
 * word here is something Outlook would show: a sender, a subject, a body.
 * Details the manifest does not give (subjects, bodies, times, the client's
 * name, the share link's and the personal address) are marked GUESS. */

type Toggles = Extract<LearnScreen, { kind: "toggles" }>;

const labelsOf = (s: Pick<Toggles, "toggles">) => s.toggles.map((g) => g.label).join("|");
const M2_LABELS = AWARENESS_MODULE_2.learn.filter((l): l is Toggles => l.kind === "toggles").map(labelsOf);

/** True for Module 2's five tells (matched on the switches' labels). */
export function isCyberM2Tells(screen: Pick<Toggles, "toggles">): boolean {
  return M2_LABELS.includes(labelsOf(screen));
}

/** What switch `i` turns on in the software. */
export type Reveal =
  /** The sender's hover card: the address behind the display name. */
  | "card"
  /** The full profile card, its address selected where the letters swap. */
  | "letters"
  /** The button's true address in Outlook's tooltip and the status line. */
  | "link"
  /** The share opens in Edge on a sign-in page. */
  | "signin"
  /** A reply to the personal address, with Outlook's MailTip. */
  | "route";
export const REVEALS: Reveal[] = ["card", "letters", "link", "signin", "route"];

/* The addresses the manifest gives, word for word. */
export const SERVICE_DESK = "servicedesk@it-support-portal.example";
export const COURIER = "bookings@pe11owstrand.example";
/** The part of the courier's address to select: the swapped letters. */
export const LOOKALIKE = "pe11owstrand";
export const ONEDRIVE_LINK = "https://onedrive-files-share.example/sign-in";
/* GUESS: where Leah's share really goes, and Tom's personal address. */
export const SHARE_LINK = "https://sharepoint-docs-view.example/personal/leah_brennan/Q4-bonus-figures.xlsx";
export const PERSONAL = "tomellis.home@personalmail.example";

export type TellsWorld = {
  me: Person;
  people: Person[];
  /** The five messages, in the switches' order. */
  mails: MailItem[];
  /** The reply that the fifth switch opens. */
  reply: { to: Recipient[]; subject: string; attachment: { id: string; name: string; size: string } };
};

export function buildTells({ firmName, learnerName }: { firmName: string; learnerName: string }): TellsWorld {
  const domain = domainOf(firmName);
  const first = learnerName.split(" ")[0] || learnerName;
  const me: Person = { name: learnerName, address: `${learnerName.toLowerCase().replace(/[^a-z]/g, "") || "me"}@${domain}` };
  const to: Recipient[] = [{ id: "me", name: me.name, address: me.address }];

  const desk: Person = { name: "IT Service Desk", address: SERVICE_DESK, external: true };
  const courier: Person = { name: "Pellow & Strand Couriers", address: COURIER, external: true, company: "Pellow & Strand Couriers" };
  /* GUESS: a client who shares files with the firm. */
  const client: Person = { name: "Mark Holloway", address: "mark.holloway@hollowaypartners.example", external: true, company: "Holloway Partners" };
  const leah: Person = { name: "Leah Brennan", address: addressFor("Leah Brennan", domain), company: firmName };
  const tom: Person = { name: "Tom Ellis", address: addressFor("Tom Ellis", domain), company: firmName };

  /* GUESS: subjects, bodies and times. Newest first is the caller's job. */
  const mails: MailItem[] = [
    {
      id: "t0",
      from: desk,
      to,
      subject: "Your password expires today",
      time: "10:52",
      when: "",
      body: [
        `Your password for ${me.address} expires today at 17:00.`,
        "To keep your current password, confirm it before then.",
        { label: "Keep my password", href: "https://it-support-portal.example/keep-password", style: "button" },
        "IT Service Desk",
      ],
    },
    {
      id: "t1",
      from: courier,
      to,
      subject: "Delivery attempted: parcel PS-48213",
      time: "10:31",
      when: "",
      body: [
        `We tried to deliver a parcel for ${firmName} this morning, but nobody was available to sign for it.`,
        "Choose a new delivery slot by 15:00 today, or the parcel will be returned to the sender.",
        { label: "Choose a delivery slot", href: "https://pe11owstrand.example/redeliver", style: "button" },
        "Pellow & Strand Couriers",
      ],
    },
    {
      id: "t2",
      from: client,
      to,
      subject: "Signed engagement letter",
      time: "10:07",
      when: "",
      body: [`Hi ${first},`, "The signed engagement letter is in our shared folder.", { label: "Open in OneDrive", href: ONEDRIVE_LINK, style: "button" }, "Kind regards,", "Mark"],
    },
    {
      id: "t3",
      from: leah,
      to,
      subject: 'Leah Brennan shared "Q4 bonus figures.xlsx" with you',
      time: "09:44",
      when: "",
      body: ["Leah Brennan shared a file with you", "Q4 bonus figures.xlsx", { label: "Open", href: SHARE_LINK, style: "button" }],
    },
    {
      id: "t4",
      from: tom,
      to,
      subject: "Client list",
      time: "09:18",
      when: "",
      body: [`Hi ${first},`, "Our system is down, so send the client list to my personal email for now.", PERSONAL, "Thanks,", "Tom"],
    },
  ];

  return {
    me,
    people: [desk, courier, client, leah, tom],
    mails,
    reply: { to: [{ id: "personal", address: PERSONAL, external: true }], subject: "RE: Client list", attachment: { id: "a0", name: "Client list.xlsx", size: "48 KB" } },
  };
}

/** The message a switch belongs to. */
export const mailIdOf = (i: number) => `t${i}`;
