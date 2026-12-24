"use client";

import type { ModuleDefV2 } from "../shell/types";
import { BRAND } from "../shell/tokens";
import { BookingFigure, DeliveryNoteFigure, InvoiceFigure, InvoiceSpot, PhoneFigure, ReceiptsFigure, TimesheetFigure } from "./m10Figures";
import { ADMIN_DO, BOOK_DO, MATCH_DO, PHONE_DO, READ_DO } from "./m10Steps";

/* Module 10, v2: Admin in practice. The paperwork and the small jobs every
 * office runs on, done for real on the practice computer: an invoice and
 * its purchase order side by side in Edge, three invoices checked against
 * their delivery notes and decided in the Invoice log, a timesheet with the
 * break taken off, holiday on the HR site, an expenses claim from photos of
 * receipts, a courier booked, cancelled and rebooked, and voicemails passed
 * on by email. Wording carries over the good parts of v1 (lessons/m10.tsx).
 * Welcome facts as in Modules 6 and 8, checked at source by those modules:
 * the Survey of Adult Skills 2023 (PIAAC) National Report for England, DfE,
 * 10 December 2024; and "Essential Digital Skills for Work 2024", Ipsos for
 * Lloyds Banking Group, 21 January 2025. */

const m10: ModuleDefV2 = {
  id: "m10",
  number: 10,
  part: 4,
  partLabel: "Part 4: The everyday office",
  title: "Admin in practice",

  welcome: {
    tag: "Check an invoice before it is paid, keep your own hours and expenses right, book a courier, and pass on a phone message nobody has to ring back about.",
    hero: { open: ["outlook"], caption: "A practice copy of Outlook on Windows 11, with invoices, a timesheet, a courier's website and a desk phone to work with. Everything in it is pretend." },
    primer: {
      term: "A three-way match",
      what: "Checking an invoice against two other papers before it is paid: the purchase order, which says what we agreed to buy and at what price, and the delivery note, which says what really arrived.",
      key: "Part hold",
      example: "Harlow bill 12 pallets of wrap. The order was for 12, but the delivery note, signed at goods-in, says only 10 came.",
      returns: "You pay for the 10 that came and hold back the 2 that did not, with VAT on both, then ask Harlow for a credit note. That is what this module teaches.",
    },
    outcomes: ["Read a purchase order and an invoice, and check one against the other", "Decide an invoice from its order and delivery note: approve, hold, or part hold", "Work out your hours, overtime and expenses to the penny", "Book, cancel and rebook a courier exactly as asked", "Turn a voicemail into an email someone can act on"],
    tools: [
      { name: "Outlook", color: BRAND.outlook, glyph: "mail", blurb: "Invoices arrive here, and it is where you ask, answer and pass messages on.", here: true },
      { name: "Edge", color: BRAND.edge, glyph: "browser", blurb: "PDFs side by side, the HR site and a courier's booking site." },
      { name: "Excel", color: BRAND.excel, glyph: "sheet", blurb: "The Invoice log, your timesheet and your expenses claim." },
      { name: "Teams", color: BRAND.teams, glyph: "chat", blurb: "The desk phone: calls, voicemail and a transcript of each message." },
    ],
    why: "Most office jobs come with paperwork: invoices to check before they are paid, hours to put in, holiday to book, expenses to claim, parcels to send and calls to pass on. None of it is hard, but every bit of it has a small trap: paying for goods that never came, a break left in the hours, a card slip with no receipt, a collection booked twice, a phone number with two digits swapped. The person who catches those is the person everyone trusts with the work.",
    whyPunch: "Check it against the paper. Get it right to the penny. Pass it on complete.",
    clipping: {
      kicker: "From the research",
      fact: "About one in five adults in England have low numeracy skills.",
      detail: "For numeracy, 21% of adults in England were classed as low performers (Level 1 or below) in the international Survey of Adult Skills, compared with 25% across the OECD.",
      source: "Survey of Adult Skills 2023 (PIAAC): National Report for England, Department for Education, published 10 December 2024.",
    },
    now: {
      stat: "82%",
      label: "of the people surveyed had the essential digital skills for work.",
      body: "Most people have the basics. Checking an invoice line by line, or getting a timesheet right first time, is what makes someone easy to rely on. You are practising it here.",
      source: "Essential Digital Skills for Work 2024, Ipsos for Lloyds Banking Group, published 21 January 2025.",
    },
    jobs: ["Office administrator", "Accounts assistant", "Purchase ledger clerk", "Receptionist", "Warehouse administrator", "Team secretary", "HR assistant"],
  },

  brief: {
    company: "Northfield Supplies",
    address: "Unit 2, Abbey Trade Park, Leicester LE4 5AA",
    you: "You are the new office administrator.",
    manager: { name: "Daniel Okafor", role: "Office Manager" },
    today: "Today is an admin day. You check four invoices for Priya in Accounts, fill in your week's hours, book some holiday, claim November's expenses, sort out three courier bookings for Sarah, and pass on two voicemails from the desk phone.",
    note: "Morning! Lots of small jobs today, and each one matters. Check every invoice against its order and the delivery note before Priya pays it, and if anything looks odd, especially bank details, say so. Copy numbers carefully.",
    where: "Your desk PC",
    using: "Outlook, Edge, Excel and Teams on Windows 11",
  },

  glossary: [
    { term: "purchase order", definition: "Our order to a supplier: what we want, how many and at what price, with its own number. Often called a PO.", example: "PO 4436: 20 packs of boxes at 21.60." },
    { term: "PO", definition: "Short for purchase order.", example: "PO 4417." },
    { term: "invoice", definition: "The supplier's bill. It quotes our PO number and says what to pay, by when and into which bank account.", example: "HP-2318 from Harlow Packaging." },
    { term: "delivery note", definition: "The paper that comes with the goods. Whoever counts them in signs it and writes on anything short or damaged.", example: "DN-77812: 12 sent, 10 received." },
    { term: "net", definition: "The amount before VAT.", example: "432.00." },
    { term: "VAT", definition: "Value Added Tax: 20% on most things, added to the net. Businesses can usually claim it back, so it is kept separate.", example: "432.00 x 20% = 86.40." },
    { term: "gross", definition: "The total with VAT: net plus VAT. What the supplier is owed.", example: "518.40." },
    { term: "zero-rated", definition: "Goods with 0% VAT, such as most food, including flour.", example: "Kent Flour's invoices." },
    { term: "three-way match", definition: "Checking the invoice against the purchase order and the delivery note before paying it.", example: "Same item, same quantity, same price." },
    { term: "part hold", definition: "Paying the part of an invoice that is right and holding back the part in dispute.", example: "Pay 576.00, hold 115.20." },
    { term: "credit note", definition: "A supplier's document taking money off an invoice: for goods short, damaged or overcharged.", example: "CN-0417 for 115.20." },
    { term: "due date", definition: "The day an invoice must be paid by: the invoice date plus the payment terms.", example: "30 days from 1 December: 31 December." },
    { term: "bank details", definition: "The sort code and account number to pay into. A change on an invoice is checked by phone, on the number you already have, before paying.", example: "Sort code 30-94-57." },
    { term: "timesheet", definition: "The record of the hours you worked each day, which your pay is worked out from.", example: "Start 08:30, finish 17:00, break 30." },
    { term: "overtime", definition: "Time worked over your contracted day.", example: "9.5 hours on a 7.5-hour day: 2 hours." },
    { term: "annual leave", definition: "Paid holiday. You ask for it, your manager approves it, and it comes off the days you have left.", example: "3 days left this year." },
    { term: "bank holiday", definition: "A public holiday. The office is shut, and it does not come off your leave.", example: "Christmas Day." },
    { term: "expenses claim", definition: "Asking to be paid back for things you bought for work, each with a receipt.", example: "A train fare to a supplier." },
    { term: "VAT receipt", definition: "A receipt showing what was bought, the seller's VAT number and the VAT in the price.", example: "Parking 6.00, VAT 1.00." },
    { term: "card slip", definition: "The slip a card machine prints. It shows you paid, but not what for: it is not a receipt.", example: "SALE 14.99." },
    { term: "mileage", definition: "Being paid back for driving your own car for work, per mile, there and back.", example: "38 miles at 45p: 17.10." },
    { term: "tracking number", definition: "The courier's number for a parcel, which anyone can follow online. Give it to whoever is waiting for the parcel.", example: "HWP 3320 0815." },
    { term: "booking reference", definition: "The courier's number for your booking, for their own website: cancelling, changing, invoices.", example: "HW-P2M6RA." },
    { term: "voicemail", definition: "A message left on the phone when nobody answered. Teams writes out the words as it plays.", example: "Imran Ahmed, Kent Bakery, 0:27." },
  ],

  lessons: [
    {
      id: "m10l1",
      title: "Reading a PO and an invoice",
      short: "Invoices",
      minutes: 12,
      learn: [
        {
          h: "Here is an invoice",
          body: ["This is a supplier's invoice, as it arrives by email as a PDF. At the top, who it is from (1), and its number and date (2). Under those, our own order number, the PO number (3).", "Then the lines (4): what, how many, the price each and the amount. The sums (5): net, VAT and the total. When it must be paid (6), and where to pay it (7)."],
          figure: <InvoiceFigure />,
        },
        {
          h: "Every invoice answers an order",
          body: ["Before anything is bought, the office raises a purchase order (a PO): what we want, how many and at what price. The supplier's invoice quotes that PO number, so you can find the order it is for.", "Check them against each other line by line: the same item, the same quantity, the same price. If they match, the invoice is what we agreed to pay."],
          figure: <InvoiceFigure focus={["po", "lines"]} />,
          good: [{ text: "PO 4436: 20 x CB-450 at 21.60. Invoice HP-2318: 20 x CB-450 at 21.60.", note: "A match." }],
        },
        {
          h: "Net, VAT and the total",
          body: ["Net is the amount before VAT. VAT is 20% on most things, so the VAT is the net times 20%. Net plus VAT is the gross: the total to pay.", "Check the sums yourself, they are quick: 20 x 21.60 = 432.00. 432.00 x 20% = 86.40. 432.00 + 86.40 = 518.40. Most food, flour included, is zero-rated: VAT 0."],
          figure: <InvoiceFigure focus={["sums"]} />,
          good: [{ text: "Net 432.00, VAT 86.40, Gross 518.40", note: "Each in its own column, in pounds." }],
          bad: [{ text: "VAT 20%", note: "That is the rate. The log wants the pounds: 86.40." }],
        },
        {
          h: "Side by side on one screen",
          body: ["Open the invoice in Edge, not just in the Outlook preview: the arrow on the attachment, then Open in Microsoft Edge. Open the PO from the team's files too; it opens as a second tab.", "Tabs show one page at a time, so right-click the PO's tab and choose Move tab to new window. Then click the invoice and press Windows + Left: it fills the left half, and Snap Assist offers your other windows for the right half."],
          tip: "Windows + Left and Windows + Right work on any window, in any program.",
        },
        {
          h: "Log it the way Accounts does",
          body: ["Most offices keep a list of invoices in, so nothing is paid twice or missed. Type each one exactly as the invoice says: the supplier, the invoice number, our PO number, net, VAT and gross as numbers, and the due date.", "The due date is when it must be paid, not the date on the invoice: 30 days from 1 December is 31 December."],
          bad: [{ text: "Due date: 01/12/2026", note: "That is the invoice date." }],
        },
      ],
      doIt: READ_DO,
      check: [
        {
          kind: "spot",
          q: "Which of these tells you which purchase order an invoice is for?",
          picture: (p) => <InvoiceSpot {...p} />,
          spots: [
            { id: "po", label: "PO number", correct: true, why: "Our own order number, quoted by the supplier. Open that PO to check against." },
            { id: "no", label: "Invoice no", why: "The supplier's number for the bill itself." },
            { id: "account", label: "Account", why: "The supplier's number for us as a customer." },
            { id: "delivery", label: "Delivery", why: "The delivery note's number: useful for the next lesson's check." },
          ],
        },
        {
          kind: "choice",
          q: "An invoice says Net 250.00, VAT 50.00, Total 300.00. What goes in the log's Gross column?",
          options: [
            { text: "250.00", why: "That is the net, before VAT." },
            { text: "300.00", correct: true, why: "Gross is the total with VAT." },
            { text: "50.00", why: "That is the VAT." },
          ],
        },
        {
          kind: "choice",
          q: "You want the order on the right half of the screen. What do you press, with its window clicked?",
          options: [
            { text: "Windows + Right", correct: true, why: "It snaps the window to the right half." },
            { text: "Ctrl + Right", why: "That moves the cursor a word at a time." },
            { text: "Alt + Tab", why: "That switches windows, but does not move them." },
          ],
        },
      ],
    },
    {
      id: "m10l2",
      title: "Checking an invoice against a delivery",
      short: "Checking",
      minutes: 14,
      learn: [
        {
          h: "Here is a delivery note",
          body: ["A delivery note comes with the goods. It has its own number (1) and our PO number (2), and lists what the supplier says they sent (3).", "Whoever counts it in at goods-in writes what really came (4), notes anything wrong in the margin (5), and signs and dates it (6). What was counted in is what we pay for."],
          figure: <DeliveryNoteFigure />,
        },
        {
          h: "The three-way match",
          body: ["Before an invoice is paid, put three papers side by side: the order (what we agreed), the delivery note (what came) and the invoice (what they want paying for).", "If all three agree, Approve. If only part is wrong, Part hold: pay the part that is right and hold back the rest. Hold the whole invoice only when none of it can be paid."],
          figure: <DeliveryNoteFigure focus={["sent", "got", "note"]} />,
          good: [{ text: "12 ordered, 10 counted in, 12 billed: Part hold, pay for 10.", note: "Harlow get paid for what came." }],
          bad: [
            { text: "Approve all 12", note: "Paying for 2 pallets that never arrived." },
            { text: "Hold it all", note: "The 10 that came are right, and Harlow are owed for them." },
          ],
        },
        {
          h: "Work out pay and hold, with VAT",
          body: ["Both amounts include VAT, because the invoice does. For the 2 missing pallets at 48.00: 2 x 48.00 = 96.00, plus 20% VAT = 115.20 to hold. The rest, 576.00, is paid.", "A price higher than the order works the same way. 30 cases at 18.50 against 18.00 agreed: 30 x 0.50 = 15.00, plus VAT 3.00 = 18.00 to hold; 648.00 to pay. Pay plus hold always comes back to the invoice's total."],
          tip: "Check: pay + hold = the invoice total. 576.00 + 115.20 = 691.20.",
        },
        {
          h: "New bank details: stop and check",
          body: ["If an invoice or an email asks you to pay into a new bank account, do not change anything because it says so. That is how invoice fraud works: a fake invoice, or a real one changed, and the money goes to a criminal.", "Flag it to Accounts, and check it by phone, on the number you already have for the supplier, never the one on the invoice. Module 11 goes into this further."],
          figure: <InvoiceFigure focus={["bank"]} />,
        },
        {
          h: "Tell the people who need to know",
          body: ["Ask the supplier to put it right: say what was wrong and ask for a credit note for exactly that, with the amount. Then tell Accounts what you decided on each invoice, and flag anything odd."],
          good: [{ text: "Please send a credit note for the 2 missing pallets, 115.20 with VAT.", note: "What, why and how much." }],
        },
      ],
      doIt: MATCH_DO,
      check: [
        {
          kind: "choice",
          q: "The order and the invoice say 12. The delivery note, signed at goods-in, says 10 came. What do you do?",
          options: [
            { text: "Part hold: pay for 10, hold back 2", correct: true, why: "Pay for what came; the 2 missing wait for a credit note." },
            { text: "Approve it: the invoice matches the order", why: "The delivery note says only 10 came. Never pay for more than was delivered." },
            { text: "Hold the whole invoice", why: "The 10 that came are right, and the supplier is owed for them." },
          ],
        },
        {
          kind: "choice",
          q: "An invoice asks you to pay into new bank details. What is the safe check?",
          options: [
            { text: "Ring the number printed on the invoice", why: "If the invoice is fake, so is the number on it." },
            { text: "Ring the supplier on the number we already have", correct: true, why: "A number from your own records can be trusted. The invoice may be fake." },
            { text: "Update the details, it is on their headed paper", why: "Headed paper is easy to copy. Check by phone first." },
          ],
        },
        {
          kind: "order",
          q: "Put the three-way match in order.",
          items: ["Find the PO number on the invoice", "Check the invoice against the purchase order", "Check it against the signed delivery note", "Decide: Approve, Part hold or Hold"],
          why: "The PO number finds the order; the order and the delivery note together say what is owed.",
        },
      ],
    },
    {
      id: "m10l3",
      title: "Timesheets, holidays and expenses",
      short: "Your admin",
      minutes: 16,
      learn: [
        {
          h: "Here is a timesheet",
          body: ["Many offices keep the week's hours in Excel. Each day has a start and finish (1) and an unpaid break in minutes (2). The formula (3) works out the hours (4), and the overtime (5) is anything over the contracted day. The totals (6) add up by themselves."],
          figure: <TimesheetFigure />,
        },
        {
          h: "Sums with times",
          body: ["Excel keeps a time as part of a day: 12:00 is 0.5. So finish minus start is part of a day too, and times 24 turns it into hours.", "The break is in minutes, so divide it by 60 and take it off: =(D2-C2)*24-E2/60. Type it once in F2, then fill it down."],
          figure: <TimesheetFigure focus={["times", "break", "fx"]} />,
          good: [{ text: "=(D2-C2)*24-E2/60", note: "Monday: 8.00 hours." }],
          bad: [
            { text: "=(D2-C2)*24", note: "8.50: the break is still in." },
            { text: "=D2-C2", note: "0.35: part of a day, not hours." },
          ],
        },
        {
          h: "Overtime, never below 0",
          body: ["Overtime is time over the 7.5-hour day. F2-7.5 alone gives a minus number on a short day, and a short day is not minus overtime.", "MAX picks the bigger of two numbers, so =MAX(0,F2-7.5) is the overtime, or 0."],
          figure: <TimesheetFigure focus={["over", "total"]} />,
        },
        {
          h: "Booking holiday",
          body: ["Holiday is booked on the HR site: check the days you have left, and who else is off. Many teams can only have one person off at a time.", "Click the first day and the last: weekends and bank holidays do not count. If you get it wrong, cancel the request and send a new one, so only one is left for your manager."],
          tip: "Book it, then put it in your calendar too, so people know.",
        },
        {
          h: "Here is a receipt, and a card slip",
          body: ["A VAT receipt shows who you paid (1) and their VAT number (2), what you bought (3) and the VAT in the price (4). A card slip (5) only shows that you paid: no items, no VAT. It is not a receipt."],
          figure: <ReceiptsFigure />,
        },
        {
          h: "Claiming expenses",
          body: ["Read the policy before you claim. Claim only what it pays, each item once, each with a proper receipt. Put any VAT shown in the VAT column, so the company can claim it back.", "Driving your own car is paid per mile, there and back: 19 miles each way is 38 miles. At 45p a mile, =C4*0.45 is 17.10."],
          bad: [
            { text: "A card slip and the receipt for the same parking", note: "One payment, claimed twice." },
            { text: "Lunch on a day trip", note: "Not paid, by this policy." },
          ],
        },
      ],
      doIt: ADMIN_DO,
      check: [
        {
          kind: "choice",
          q: "You start at 08:30, finish at 17:00 and take a 30-minute unpaid break. How many hours did you work?",
          options: [
            { text: "8.5", why: "That leaves the unpaid break in." },
            { text: "8.3", why: "30 minutes is half an hour, 0.5, not 0.3." },
            { text: "8", correct: true, why: "8.5 hours from start to finish, less half an hour." },
          ],
        },
        {
          kind: "choice",
          q: "You have only a card slip for something you bought for work. Can you claim it?",
          options: [
            { text: "Not by this policy: it needs a receipt that shows what you bought", correct: true, why: "A card slip only proves you paid. Ask the shop for a receipt." },
            { text: "Yes, it shows the amount", why: "It does not show what was bought, or any VAT." },
            { text: "Yes, if you claim it twice to be safe", why: "Never claim the same payment twice." },
          ],
        },
        {
          kind: "choice",
          q: "It is 12 miles each way to a supplier. At 45p a mile, what do you claim?",
          options: [
            { text: "5.40", why: "That is only one way." },
            { text: "10.80", correct: true, why: "24 miles there and back, x 0.45." },
            { text: "24.00", why: "That is the miles, not the money." },
          ],
        },
      ],
    },
    {
      id: "m10l4",
      title: "Booking systems",
      short: "Bookings",
      minutes: 12,
      learn: [
        {
          h: "Here is a booking page",
          body: ["This is a courier's Book a collection page. Where from and where to (1), how many parcels and the weight of each (2), the size (3), how fast (4), the collection date (5) and your reference (6), printed on the label. The price shows before you book (7).", "Room bookings, delivery slots and appointments all work the same way: a form, a price, one press of Book."],
          figure: <BookingFigure />,
        },
        {
          h: "Fill it in from the request",
          body: ["Take every field from the email asking for it, one by one. Weight is per parcel: two 12 kg boxes is 2 parcels of 12 kg, not 24.", "Pick the smallest size that fits both the size and the weight, and the service asked for: a faster one costs more."],
          figure: <BookingFigure focus={["count", "size", "service"]} />,
          bad: [{ text: "1 parcel, 24 kg, Large", note: "Two boxes need two labels, and Large costs more." }],
        },
        {
          h: "Check, then press Book once",
          body: ["Read the summary and the price before you book. Press Book collection once: pressing again books it again.", "A confirmation email comes with a booking reference, for the courier's site, and a tracking number, which anyone can follow."],
          figure: <BookingFigure focus={["date", "ref", "book"]} />,
        },
        {
          h: "Changing it means cancel and book again",
          body: ["Most booking sites do not let you change a booking. Cancel it in My bookings and book again: Book again fills the form from the old one, so only the new date needs choosing.", "Cancel the old one as well, or a driver still comes, and you pay twice. Before you cancel, check the reference: a cancelled booking cannot be brought back."],
          good: [{ text: "Cancel HW-P2M6RA, Book again for the next day", note: "One live booking, on the right day." }],
        },
        {
          h: "Pass on the tracking number",
          body: ["Whoever is waiting for the parcel needs the tracking number, not the booking reference. Forwarding the confirmation email sends it with every other detail."],
        },
      ],
      doIt: BOOK_DO,
      check: [
        {
          kind: "choice",
          q: "Two boxes, 9 kg each. What goes in Weight of each?",
          options: [
            { text: "18", why: "That is both together. The courier asks for each one." },
            { text: "2", why: "That is how many parcels." },
            { text: "9", correct: true, why: "Each parcel, with 2 in Parcels." },
          ],
        },
        {
          kind: "choice",
          q: "A collection was booked twice by mistake. The customer already has the first booking's tracking number. Which do you cancel?",
          options: [
            { text: "The second one", correct: true, why: "Keep the one whose tracking number is already out there." },
            { text: "The first one", why: "Then the tracking number the customer has stops working." },
            { text: "Both, then book again", why: "That makes a new tracking number for no reason." },
          ],
        },
        {
          kind: "choice",
          q: "A customer asks how to follow their parcel. What do you send them?",
          options: [
            { text: "The booking reference", why: "That is for your account on the courier's site." },
            { text: "The price", why: "They want to know where it is, not what it cost." },
            { text: "The tracking number", correct: true, why: "Anyone can follow a parcel with it on the courier's site." },
          ],
        },
      ],
    },
    {
      id: "m10l5",
      title: "Phone message into an email",
      short: "Messages",
      minutes: 10,
      learn: [
        {
          h: "Here is the desk phone's voicemail",
          body: ["Many offices use Teams as the desk phone. Calls (1), then Voicemail (2), lists every message left (3). Play (4) plays one, and the words appear as it plays (5). Call back (6) rings them."],
          figure: <PhoneFigure />,
        },
        {
          h: "Listen for five things",
          body: ["Who called, where they are from, the number to ring back, what they want, and by when. And listen for who the message is for: it is not always the person whose phone it is.", "Play it again if you need to. The transcript lets you copy names and numbers exactly."],
          figure: <PhoneFigure focus={["play", "words"]} />,
        },
        {
          h: "A subject that says what it is",
          body: ["The subject should tell the person what it is before they open it: who, and what about. A busy person reads the subject first, often on a phone."],
          good: [{ text: "Kent Bakery: 30 sacks on Thursday, call back by 4pm", note: "Who, what and when, before it is opened." }],
          bad: [{ text: "Phone message", note: "From whom? About what?" }],
        },
        {
          h: "Numbers digit by digit",
          body: ["Copy a phone number in the groups it was said in, 0116 496 0738, and check it against the message, digit by digit. Two digits swapped send the call to a stranger.", "Put the deadline in words they cannot misread: before 4pm today, by Friday."],
          tip: "Read the number back to yourself from the email, then from the transcript. They should match exactly.",
        },
        {
          h: "Send it to the person it is for",
          body: ["A phone message is a new email, to the person it is for, with everything they need to act on it without ringing anyone first."],
          good: [{ text: "Imran Ahmed from Kent Bakery rang. They need 30 sacks on Thursday, not 20. Please ring him before 4pm today on 0116 496 0738.", note: "All five things, in two lines." }],
        },
      ],
      doIt: PHONE_DO,
      check: [
        {
          kind: "order",
          q: "Put a phone message in a sensible order for the email.",
          items: ["Who rang, and from where", "What they want", "By when", "The number to ring back"],
          /* the order the Do it steps say it in is just as good */
          also: [["Who rang, and from where", "The number to ring back", "What they want", "By when"]],
          why: "Who rang comes first, so the reader knows who it is from, then what they want and by when. The number to ring back can go straight after who rang, or at the end.",
        },
        {
          kind: "choice",
          q: "Which subject line is best for a phone message?",
          options: [
            { text: "Phone message", why: "It does not say who or what." },
            { text: "Tom Hale, Harlow: credit note CN-0417, please confirm by Friday", correct: true, why: "Who, what and when, before it is opened." },
            { text: "URGENT", why: "It says nothing about what it is." },
          ],
        },
        {
          kind: "choice",
          q: "A caller asks for Priya, but it rang on your phone. Who gets the email?",
          options: [
            { text: "Your manager", why: "Only if Priya is away and it cannot wait." },
            { text: "Nobody: you ring them back yourself", why: "They asked for Priya. Pass it on." },
            { text: "Priya", correct: true, why: "The message is hers to act on." },
          ],
        },
      ],
    },
  ],

  cheatsheet: {
    title: "Admin in practice: the quick guide",
    blurb: "Everything from this module on one page. You do not need to memorise any of it: open this whenever you are not sure, then close it and carry on.",
    sample: {
      title: "An invoice, part by part",
      caption: "What to check on every invoice. Tap a row under the picture to light that part up.",
      picture: <InvoiceFigure />,
    },
    groups: [
      {
        heading: "Invoices",
        entries: [
          { code: "PO number", what: "Find the order the invoice is for, and check them line by line.", example: "4436." },
          { code: "Net + VAT = Gross", what: "VAT is 20% of the net on most things, 0 on most food.", example: "432.00 + 86.40 = 518.40." },
          { code: "Due date", what: "Invoice date plus the terms. Not the invoice date.", example: "31/12/2026." },
          { code: "Windows + Left / Right", what: "Snaps a window to half the screen. Snap Assist fills the other half.", example: "Invoice left, order right." },
          { code: "Move tab to new window", what: "Right-click a tab in Edge. Each window can then go on its own half.", example: "The PO." },
        ],
      },
      {
        heading: "Checking",
        entries: [
          { code: "Three-way match", what: "Order, delivery note and invoice: same item, quantity and price.", example: "12, 10 counted in, 12 billed." },
          { code: "Approve", what: "All three agree.", example: "Kent Flour KF-1175." },
          { code: "Part hold", what: "Pay what is right, hold back the rest. Both with VAT.", example: "Pay 576.00, hold 115.20." },
          { code: "Credit note", what: "Ask the supplier for one, for exactly what is wrong.", example: "2 pallets, 115.20." },
          { code: "New bank details", what: "Never change them on the invoice's word. Phone the number you already have.", example: "Flag it to Accounts." },
        ],
      },
      {
        heading: "Your hours",
        entries: [
          { code: "=(D2-C2)*24-E2/60", what: "Hours: finish minus start, times 24, less the break in minutes over 60.", example: "8.00." },
          { code: "=MAX(0,F2-7.5)", what: "Overtime over a 7.5-hour day, never below 0.", example: "2.00 on Wednesday." },
          { code: "Fill down", what: "Drag the small square at the corner of the first cell.", example: "F2 to F6." },
        ],
      },
      {
        heading: "Holiday and expenses",
        entries: [
          { code: "Time off", what: "Check days left and who else is off, then first day, last day, Send request.", example: "Wednesday to Friday." },
          { code: "VAT receipt", what: "Shows what was bought and the VAT. Put the VAT in its column.", example: "Parking 6.00, VAT 1.00." },
          { code: "Card slip", what: "Only shows you paid. Not a receipt.", example: "SALE 14.99." },
          { code: "Mileage", what: "There and back, at the rate per mile.", example: "38 x 0.45 = 17.10." },
        ],
      },
      {
        heading: "Bookings",
        entries: [
          { code: "Weight of each", what: "Per parcel, not all together.", example: "2 x 12 kg." },
          { code: "Book once", what: "Read the price, then press Book once. Check My bookings for doubles.", example: "One live booking." },
          { code: "Cancel, Book again", what: "How to change a booking. Cancel the old one too.", example: "A new date." },
          { code: "Tracking number", what: "What a customer follows. The booking reference is for the courier's site.", example: "HWP 3320 0815." },
        ],
      },
      {
        heading: "Phone messages",
        entries: [
          { code: "Calls, Voicemail", what: "Play the message; the words appear as it plays.", example: "Play it again to check." },
          { code: "Five things", what: "Who, from where, the number, what they want, by when.", example: "Before 4pm today." },
          { code: "New mail", what: "To the person it is for, with a subject that says who and what.", example: "Kent Bakery: 30 sacks on Thursday." },
        ],
      },
    ],
  },

  takeaway: "Check an invoice against its order and what really came before it is paid, keep your own hours and claims right to the penny, book things once and exactly as asked, and pass a message on complete to the person it is for.",
  outcomes: ["Open an invoice and its purchase order side by side, and log the invoice exactly", "Decide invoices with a three-way match, part hold to the penny, and flag changed bank details", "Work out hours and overtime by formula, book holiday without a clash, and claim only what the policy pays", "Book, cancel and rebook a courier without a duplicate, and pass on the tracking number", "Take a voicemail and email it to the right person with who, where, the number, what and when"],
  next: { id: "m11", title: "Staying safe at work", blurb: "Spot a scam email and keep other people's details safe." },
};

export default m10;
