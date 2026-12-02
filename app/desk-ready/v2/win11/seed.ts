/* Northfield Supplies' office PC: the files Jordan Miles finds on day one.
 * Names and people follow the v1 Desk Ready world exactly. Pure data. */

import { buildFs, type SimFs } from "./fs";
import { northfieldBooks } from "./excel/books";
import { writeWorkbook } from "./excel/file";
import { F, ME, SIGNATURE, buildMail, msg, type Contact, type MailState, type Message, type ReplyRule } from "./outlook/mail";

const WELCOME = [
  "Welcome to Northfield Supplies, Jordan.",
  "",
  "Your files live in Documents. Deliveries, Invoices and Timesheets each have their own folder.",
  "Save your work there, not on the Desktop.",
  "",
  "Any questions, ask me.",
  "Daniel Okafor",
  "Office Manager",
].join("\n");

const TODO = [
  "Monday",
  "- Check the delivery log against today's notes",
  "- Chase invoice 4420 with Kent Bakery",
  "- Fill in this week's timesheet",
].join("\n");

const PHONE = [
  "Phone messages",
  "",
  "09:40 Priya Shah (Accounts) - please send last week's timesheets.",
  "11:15 Oak Street Deli - delivery came late, can someone call back? 01632 960 118",
].join("\n");

const DRIVER = [
  "Driver notes, week of 23 November",
  "",
  "Van 2 tyre pressure low, booked in for Thursday.",
  "Kent Bakery: deliver to the side door after 7am.",
].join("\n");

const CHASE = [
  "Invoices to chase",
  "",
  "4420 Kent Bakery - 14 days late",
  "HP-2291 Harlow Packaging - due Friday 13 November",
].join("\n");

/** The seeded Northfield file system. A fresh copy on every call. */
export function northfieldFs(): SimFs {
  // Every spreadsheet holds a real workbook, so it opens in Excel; the size
  // Explorer shows stays the believable one it had.
  const books = northfieldBooks();
  const xl = (path: string, bytes: number, modified: string) => ({ name: path.split("/").pop()!, content: writeWorkbook(books[path]), bytes, modified });
  return buildFs([
    {
      name: "Desktop",
      items: [
        { name: "Welcome to Northfield.txt", content: WELCOME, modified: "2026-11-30 08:30" },
        { name: "Scans", modified: "2026-11-27 15:02", items: [{ name: "Delivery note DN-77790.pdf", bytes: 184_320, modified: "2026-11-27 15:02" }] },
      ],
    },
    {
      name: "Downloads",
      items: [
        xl("Downloads/Price list.xlsx", 24_576, "2026-11-24 10:12"),
        { name: "Harlow stock.pdf", bytes: 98_304, modified: "2026-11-18 16:40" },
        { name: "Holiday request form.docx", bytes: 31_744, modified: "2026-11-12 11:05" },
      ],
    },
    {
      name: "Documents",
      items: [
        {
          name: "Deliveries",
          modified: "2026-11-30 09:20",
          items: [
            xl("Documents/Deliveries/Deliveries.xlsx", 41_984, "2026-11-30 09:20"),
            xl("Documents/Deliveries/Delivery log.xlsx", 27_648, "2026-11-27 17:05"),
            xl("Documents/Deliveries/Delivery report.xlsx", 19_456, "2026-11-20 14:31"),
            { name: "Delivery note DN-77790.pdf", bytes: 184_320, modified: "2026-11-27 15:02" },
            { name: "Driver notes.txt", content: DRIVER, modified: "2026-11-23 07:55" },
          ],
        },
        {
          name: "Invoices",
          modified: "2026-11-26 12:10",
          items: [
            { name: "Invoice 4420.pdf", bytes: 72_704, modified: "2026-11-10 09:44" },
            { name: "Invoice HP-2291.pdf", bytes: 65_536, modified: "2026-11-06 13:18" },
            { name: "Invoices to chase.txt", content: CHASE, modified: "2026-11-26 12:10" },
          ],
        },
        {
          name: "Timesheets",
          modified: "2026-11-23 16:58",
          items: [
            xl("Documents/Timesheets/Timesheet 16-11-2026.xlsx", 15_872, "2026-11-20 16:45"),
            xl("Documents/Timesheets/Timesheet 23-11-2026.xlsx", 15_360, "2026-11-27 16:50"),
            xl("Documents/Timesheets/Overtime November.xlsx", 12_800, "2026-11-23 16:58"),
          ],
        },
        {
          name: "Letters",
          modified: "2026-11-19 10:02",
          items: [
            { name: "Letter to Kent Bakery.pdf", bytes: 52_224, modified: "2026-11-19 10:02" },
            { name: "Letter to Oak Street Deli.pdf", bytes: 49_152, modified: "2026-11-13 15:21" },
            { name: "Letter to Bright Cafe.pdf", bytes: 50_176, modified: "2026-11-05 11:47" },
          ],
        },
        {
          name: "Stock",
          modified: "2026-11-28 12:00",
          items: [
            xl("Documents/Stock/Stock November.xlsx", 58_368, "2026-11-28 12:00"),
            xl("Documents/Stock/Stock October.xlsx", 56_320, "2026-10-31 17:12"),
            xl("Documents/Stock/Bay C count.xlsx", 11_264, "2026-11-25 08:40"),
          ],
        },
        {
          name: "Rotas",
          modified: "2026-10-30 16:20",
          items: [xl("Documents/Rotas/Rota 2026.xlsx", 13_824, "2026-10-30 16:20")],
        },
        xl("Documents/Customer contacts.xlsx", 22_528, "2026-11-16 09:30"),
        { name: "Phone messages.txt", content: PHONE, modified: "2026-11-30 11:16" },
        { name: "To do list.txt", content: TODO, modified: "2026-11-30 08:52" },
      ],
    },
    {
      name: "Pictures",
      items: [
        { name: "Screenshots", modified: "2026-11-02 10:00", items: [] },
        { name: "Warehouse front.jpg", bytes: 1_245_184, modified: "2026-10-14 12:30" },
        { name: "Team photo.jpg", bytes: 2_097_152, modified: "2026-09-29 13:05" },
        { name: "Delivery van.png", bytes: 864_256, modified: "2026-11-03 09:12" },
      ],
    },
    { name: "Music", items: [{ name: "Shop radio jingle.mp3", bytes: 2_461_696, modified: "2026-08-20 10:00" }] },
    { name: "Videos", items: [{ name: "Fire safety at Northfield.mp4", bytes: 48_234_496, modified: "2026-09-01 09:00" }] },
    {
      name: "Local Disk (C:)",
      items: [
        { name: "Program Files", system: true, modified: "2026-10-02 08:00", items: [] },
        { name: "Users", system: true, modified: "2026-10-02 08:00", items: [] },
        { name: "Windows", system: true, modified: "2026-11-11 03:12", items: [] },
      ],
    },
  ]);
}

/* ---------- Jordan's mailbox ---------- */

const D = "northfieldsupplies.example";
export const MAIL_PEOPLE = {
  daniel: { name: "Daniel Okafor", address: `daniel.okafor@${D}` },
  sarah: { name: "Sarah Patel", address: `sarah.patel@${D}` },
  priya: { name: "Priya Shah", address: `priya.shah@${D}` },
  emma: { name: "Emma Clarke", address: `emma.clarke@${D}` },
  hr: { name: "HR Team", address: `hr@${D}` },
  facilities: { name: "Facilities Team", address: `facilities@${D}` },
  allStaff: { name: "All Staff", address: `all.staff@${D}` },
  tom: { name: "Tom Hale", address: "tom.hale@harlowpackaging.example" },
  imran: { name: "Imran Ahmed", address: "imran.ahmed@kentbakery.example" },
  kentFlour: { name: "Kent Flour Mills", address: "orders@kentflourmills.example" },
};

const SIG = {
  daniel: "Daniel Okafor\nOffice Manager | Northfield Supplies\n01632 960 400",
  sarah: "Sarah Patel\nWarehouse Supervisor | Northfield Supplies\n01632 960 412",
  priya: "Priya Shah\nAccounts | Northfield Supplies\n01632 960 405",
};

const MONDAY_JOBS = ["Jordan's jobs for today", "", "1. Read your email", "2. Reply to Sarah about delivery 4417", "3. Send Priya last week's timesheet", "4. Save Tom's invoice into Documents/Invoices"].join("\n");

/** A believable Monday inbox for Jordan at Northfield Supplies, built from
 * v1's people and tone. Times are set back from `now` so "Today" is today.
 * Attachments match files on the seeded computer where they should. */
export function northfieldMail(now = Date.now()): MailState {
  const P = MAIL_PEOPLE;
  const min = (m: number) => now - m * 60_000;
  const day = (d: number, h: number, m = 0) => {
    const x = new Date(now);
    return new Date(x.getFullYear(), x.getMonth(), x.getDate() - d, h, m).getTime();
  };
  const messages: Message[] = [
    msg({
      id: "m-daniel-welcome",
      from: P.daniel,
      subject: "Welcome, and your jobs for today",
      time: min(18),
      body: `Morning Jordan,\n\nWelcome to your first week. I've attached a short list of jobs for today. Start with Sarah's email about delivery 4417, she needs an answer before lunch.\n\nIf an email ever looks odd, don't click anything in it. Report it instead.\n\nThanks,\nDaniel\n\n${SIG.daniel}`,
      attachments: [{ id: "a-jobs", name: "Monday jobs.txt", content: MONDAY_JOBS }],
    }),
    msg({
      id: "m-sarah-4417",
      from: P.sarah,
      cc: [P.daniel],
      subject: "Delivery 4417 is two pallets short",
      time: min(41),
      body: `Hi Jordan,\n\nThe delivery from Harlow Packaging that came in on Saturday (order 4417) is two pallets short. The delivery note says 12, but we counted 10.\n\nCould you let me know you've seen this, and check it against Tom's invoice?\n\nThanks,\nSarah\n\n${SIG.sarah}`,
    }),
    msg({
      id: "m-priya-timesheet",
      from: P.priya,
      subject: "Last week's timesheet, please",
      time: min(63),
      body: `Hi Jordan,\n\nCould you email me last week's timesheet when you get a chance? It's in Documents, in the Timesheets folder: Timesheet 23-11-2026.xlsx.\n\nThanks,\nPriya\n\n${SIG.priya}`,
    }),
    msg({
      id: "m-newsletter",
      from: { name: "Catering Trade Weekly", address: "newsletter@cateringtradeweekly.example" },
      subject: "December issue: packaging prices, and five ideas for the Christmas rush",
      time: min(150),
      focused: false,
      body: "This week in Catering Trade Weekly\n\nPackaging prices hold steady going into December. Five ways small kitchens are getting ready for the Christmas rush. And our reader survey closes on Friday.\n\nRead the full issue on our website: [[link:news]]\n\nYou are receiving this because your company subscribed to Catering Trade Weekly.",
      links: [{ id: "news", text: "Read the December issue", href: "https://cateringtradeweekly.example/december", safe: true }],
    }),
    msg({
      id: "m-tom-invoice",
      from: P.tom,
      cc: [P.priya],
      subject: "Invoice HP-2291",
      time: day(1, 15, 10),
      body: "Hi Jordan,\n\nPlease find invoice HP-2291 attached for order 4417, 12 pallets of stretch wrap.\n\nPayment is due within 30 days.\n\nKind regards,\nTom Hale\nAccount Manager, Harlow Packaging",
      attachments: [
        {
          id: "a-hp2291",
          name: "Invoice HP-2291.pdf",
          bytes: 65_536,
          preview:
            "INVOICE HP-2291\nHarlow Packaging Ltd\n\nBill to: Northfield Supplies\nOrder: 4417\n\n12 pallets stretch wrap at £48.00: £576.00\nVAT at 20%: £115.20\nTotal due: £691.20\n\nPayment due within 30 days.",
        },
      ],
      unread: false,
    }),
    msg({
      id: "m-docshare",
      from: { name: "DocShare Secure", address: "no-reply@docshare-secure-mail.example" },
      subject: "Invoice waiting for your signature",
      time: day(1, 23, 14),
      body: "Dear user,\n\nA document has been shared with you and needs your signature within 24 hours, or it will expire.\n\n[[link:sign]]\n\nSign in with your work email and password to view it.\n\nDocShare Secure Team",
      links: [{ id: "sign", text: "Review and sign document", href: "https://northfield-supplies.docshare-login.example/sign-in", safe: false }],
    }),
    msg({
      id: "m-facilities",
      from: P.facilities,
      to: [P.allStaff],
      subject: "Fire alarm test on Wednesday at 10am",
      time: day(1, 11, 0),
      unread: false,
      body: "Hello everyone,\n\nThe fire alarm will be tested on Wednesday at 10am. It will sound for about a minute. You do not need to leave the building.\n\nFacilities Team",
    }),
    msg({
      id: "m-emma-holiday",
      from: P.emma,
      to: [P.allStaff],
      subject: "Christmas holiday requests",
      time: day(2, 16, 30),
      unread: false,
      body: "Hi all,\n\nIf you'd like time off over Christmas, please fill in the attached form and send it back to me by Friday. Requests are agreed in the order they arrive.\n\nThanks,\nEmma",
      attachments: [
        { id: "a-holiday", name: "Holiday request form.docx", bytes: 31_744, preview: "HOLIDAY REQUEST FORM\nNorthfield Supplies\n\nName:\nTeam:\nFirst day off:\nLast day off:\nNumber of days:\n\nSigned:\nManager's signature:" },
      ],
    }),
    msg({
      id: "m-imran-late",
      from: P.imran,
      subject: "Late delivery on Friday",
      time: day(3, 16, 55),
      unread: false,
      flagged: true,
      body: "Hello,\n\nOur flour order on Friday arrived at 11:40, not 08:00 as booked. We had to close the bakery counter for the morning.\n\nPlease let us know what happened, and how you will stop it happening again.\n\nImran Ahmed\nOwner, Kent Bakery",
    }),
    msg({
      id: "m-kentflour",
      from: P.kentFlour,
      subject: "Delivery booked for Thursday",
      time: day(4, 11, 20),
      unread: false,
      body: "Hello,\n\nThis is to confirm your delivery of 40 sacks of plain flour on Thursday, between 07:00 and 09:00.\n\nKent Flour Mills",
    }),
    msg({
      id: "m-sarah-dn",
      from: P.sarah,
      subject: "Delivery note DN-77790",
      time: day(5, 15, 2),
      unread: false,
      body: `Hi Jordan,\n\nHere's the scanned delivery note for DN-77790, for your records. The paper copy is in the goods-in tray.\n\nSarah\n\n${SIG.sarah}`,
      attachments: [
        { id: "a-dn77790", name: "Delivery note DN-77790.pdf", bytes: 184_320, preview: "DELIVERY NOTE DN-77790\n\nFrom: Harlow Packaging\nTo: Northfield Supplies, Leicester\n\n10 pallets stretch wrap\n\nReceived by: S. Patel" },
      ],
    }),
    msg({
      id: "m-hr-payslip",
      from: P.hr,
      subject: "Your November payslip is ready",
      time: day(7, 9, 0),
      unread: false,
      body: "Hi Jordan,\n\nYour payslip for November is ready to view on the HR site, under Pay.\n\nHR Team",
    }),
    msg({
      id: "m-daniel-start",
      from: P.daniel,
      subject: "Your start on Monday",
      time: day(9, 14, 5),
      unread: false,
      body: `Hi Jordan,\n\nJust confirming you start on Monday at 8:30. Come to the front office and ask for me.\n\nDaniel\n\n${SIG.daniel}`,
    }),
    msg({
      id: "m-sent-start",
      folder: F.sent,
      from: ME,
      to: [P.daniel],
      subject: "RE: Your start on Monday",
      time: day(9, 15, 12),
      unread: false,
      body: `Thanks Daniel, see you on Monday.\n\n${SIGNATURE}`,
      ownBody: "Thanks Daniel, see you on Monday.",
    }),
    msg({
      id: "m-junk-prize",
      folder: F.junk,
      from: { name: "Rewards Club", address: "prizes@winner-rewards-club.example" },
      subject: "Congratulations! You've won a £500 shopping voucher",
      time: day(2, 3, 12),
      body: "CONGRATULATIONS!!\n\nYou have been selected to receive a £500 shopping voucher. Claim it now before it expires:\n\n[[link:claim]]\n\nYou will need to pay a small delivery charge of £1.99.",
      links: [{ id: "claim", text: "CLAIM YOUR VOUCHER", href: "https://winner-rewards-club.example/claim?id=88213", safe: false }],
    }),
  ];
  const contacts: Contact[] = [
    { ...P.daniel, detail: "Office Manager", lastUsed: day(9, 15, 12) },
    { ...P.sarah, detail: "Warehouse Supervisor", lastUsed: day(5, 15, 2) },
    { ...P.priya, detail: "Accounts", lastUsed: day(6, 10, 0) },
    { ...P.emma, detail: "HR Advisor", lastUsed: day(8, 9, 0) },
    { ...P.hr, detail: "HR team mailbox", lastUsed: day(20, 9, 0) },
    { ...P.facilities, detail: "Facilities", lastUsed: day(25, 9, 0) },
    { ...P.tom, detail: "Account Manager, Harlow Packaging", lastUsed: day(1, 15, 10) },
    { ...P.imran, detail: "Owner, Kent Bakery", lastUsed: day(3, 16, 55) },
    { ...P.kentFlour, detail: "Kent Flour Mills (a supplier)", lastUsed: day(4, 11, 20) },
    { name: "Daniel Price", address: "daniel.price@brightcafe.example", detail: "Bright Cafe (a customer)", lastUsed: day(30, 9, 0) },
  ];
  const rules: ReplyRule[] = [
    {
      id: "r-sarah-4417",
      when: { to: P.sarah.address, inReplyTo: "m-sarah-4417" },
      delayMs: 5000,
      reply: { id: "m-sarah-thanks", from: P.sarah, body: `Thanks Jordan, that's a big help. I'll let the warehouse know.\n\nSarah\n\n${SIG.sarah}` },
    },
    {
      id: "r-priya-timesheet",
      when: { to: P.priya.address, attachment: "Timesheet" },
      delayMs: 5000,
      reply: { id: "m-priya-thanks", from: P.priya, body: `Got it, thank you Jordan. That's everything I need for this week's pay run.\n\nPriya\n\n${SIG.priya}` },
    },
  ];
  return buildMail({ messages, contacts, rules });
}
