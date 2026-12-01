/* Northfield Supplies' office PC: the files Jordan Miles finds on day one.
 * Names and people follow the v1 Desk Ready world exactly. Pure data. */

import { buildFs, type SimFs } from "./fs";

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
        { name: "Price list.xlsx", bytes: 24_576, modified: "2026-11-24 10:12" },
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
            { name: "Deliveries.xlsx", bytes: 41_984, modified: "2026-11-30 09:20" },
            { name: "Delivery log.xlsx", bytes: 27_648, modified: "2026-11-27 17:05" },
            { name: "Delivery report.xlsx", bytes: 19_456, modified: "2026-11-20 14:31" },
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
            { name: "Timesheet 16-11-2026.xlsx", bytes: 15_872, modified: "2026-11-20 16:45" },
            { name: "Timesheet 23-11-2026.xlsx", bytes: 15_360, modified: "2026-11-27 16:50" },
            { name: "Overtime November.xlsx", bytes: 12_800, modified: "2026-11-23 16:58" },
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
            { name: "Stock November.xlsx", bytes: 58_368, modified: "2026-11-28 12:00" },
            { name: "Stock October.xlsx", bytes: 56_320, modified: "2026-10-31 17:12" },
            { name: "Bay C count.xlsx", bytes: 11_264, modified: "2026-11-25 08:40" },
          ],
        },
        { name: "Customer contacts.xlsx", bytes: 22_528, modified: "2026-11-16 09:30" },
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
