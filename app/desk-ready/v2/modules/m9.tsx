"use client";

import type { ModuleDefV2 } from "../shell/types";
import { BRAND } from "../shell/tokens";
import { CloudGlyph, FileGlyph, Ico, OrgGlyph, SyncGlyph, ThisPcGlyph } from "../win11/icons";
import { ButtonsSpot } from "./m8Figures";
import { ExplorerFigure, LinkFigure, NameFigure, PlacesFigure, SearchFigure, ShareFigure, TeamsFilesFigure, VersionsFigure } from "./m9Figures";
import { FOLDERS_DO, NAMES_DO, PLACES_DO, SEND_DO, SHARE_DO } from "./m9Steps";

/* Module 9, v2: Files and sharing. Folders that make sense, file names
 * anyone can find, the three places a work file lives (this PC, OneDrive,
 * the team's SharePoint library, which Teams shows too), a link or a copy,
 * and exactly who can open a file, all done for real on the practice
 * computer: File Explorer, OneDrive and SharePoint in Edge, a team's Shared
 * tab in Teams, Outlook's attach chip and the Share box. Wording carries
 * over the good parts of v1 (lessons/m9.tsx). Welcome facts as in Module 8,
 * checked at source on 4 December 2026: "Essential Digital Skills for Work
 * 2024", Ipsos, commissioned by Lloyds Banking Group, published 21 January
 * 2025. */

const m9: ModuleDefV2 = {
  id: "m9",
  number: 9,
  part: 3,
  partLabel: "Part 3: Documents and files",
  title: "Files and sharing",

  welcome: {
    tag: "Keep files where the team can find them, name them so anyone can, and share them with exactly the right people.",
    hero: { open: ["explorer:Documents"], caption: "A practice copy of File Explorer on Windows 11, with OneDrive and the team's library in it. Everything in it is pretend." },
    primer: {
      term: "A shared file",
      what: "A file kept in the team's library on SharePoint, or in your OneDrive, that other people open too. Where it lives, what it is called and who can open it decide whether it helps the team or gets lost.",
      key: "Share",
      example: "Priya needs the December stock sheet to put prices in. You send her a link to the team's sheet that only she can use, and she can edit.",
      returns: "Priya types her prices straight into the one sheet everyone uses, and nobody else gets in through that link. That is what this module teaches.",
    },
    outcomes: ["Make folders and move files into them without losing any", "Name a file the house way: the date, year first, then what it is", "Keep your drafts in OneDrive and the team's files in its library", "Send a colleague a link, and someone outside a copy", "Share a file with exactly the right people, and take access away"],
    tools: [
      { name: "File Explorer", color: BRAND.explorer, glyph: "folder", blurb: "Folders, names, and your OneDrive and the team's library on this PC.", here: true },
      { name: "Edge", color: BRAND.edge, glyph: "browser", blurb: "OneDrive and the team's SharePoint site, with Version history and Manage access." },
      { name: "Teams", color: BRAND.teams, glyph: "chat", blurb: "A channel's Shared tab: the very same files as the team site." },
      { name: "Outlook", color: BRAND.outlook, glyph: "mail", blurb: "Where you choose between sending a link and attaching a copy." },
    ],
    why: "Every office keeps its work in shared folders, and expects you to put files in the right place, name them the same way as everyone else, and share them carefully. A report saved only on your PC is lost to the team. A file called FINAL v2 is lost to everyone. And a link that lets the whole company edit a sheet, or a supplier who still has access, is how mistakes and leaks happen.",
    whyPunch: "Right place. Plain name. Right people.",
    clipping: {
      kicker: "From the research",
      fact: "Fewer than half of UK adults can do all 20 of the everyday digital tasks of work.",
      detail: "In a 2024 survey of UK adults, 48% could do the full set of 20 digital work tasks, up from 46% in 2023.",
      source: "Essential Digital Skills for Work 2024, Ipsos for Lloyds Banking Group, published 21 January 2025.",
    },
    now: {
      stat: "82%",
      label: "of the people surveyed had the essential digital skills for work.",
      body: "Most people have the basics. Keeping files where the team can find them, and sharing them safely, is what makes a new starter easy to work with. You are practising it here.",
      source: "Essential Digital Skills for Work 2024, Ipsos for Lloyds Banking Group, published 21 January 2025.",
    },
    jobs: ["Office administrator", "Administrative assistant", "Receptionist", "Customer service assistant", "HR assistant", "Warehouse administrator", "Team secretary"],
  },

  brief: {
    company: "Northfield Supplies",
    address: "Unit 2, Abbey Trade Park, Leicester LE4 5AA",
    you: "You are the new office administrator.",
    manager: { name: "Daniel Okafor", role: "Office Manager" },
    today: "Today is a files day. You tidy the Deliveries folder, give three scanned and saved files proper names, put the team's files on the team site, answer four people who want a file, and check who can open three shared files.",
    note: "Morning! Our files have got messy. Put the team's work in the team's library, name everything the house way, the date first, and be careful who you share with: the right people, and only what they need.",
    where: "Your desk PC",
    using: "File Explorer, Edge, Teams and Outlook on Windows 11",
  },

  glossary: [
    { term: "folder", definition: "A place for files that belong together. Folders can hold other folders.", example: "Documents > Deliveries > 2025." },
    { term: "address bar", definition: "Shows the folder you are in and every folder above it. Click a step to go back up.", example: "Documents > Deliveries." },
    { term: "move", definition: "Takes a file from one folder to another: one file, in a new place. Drag it, or Cut and Paste.", example: "A 2025 report into 2025." },
    { term: "copy", definition: "Makes a second file. The two then drift apart as people change one and not the other.", example: "Delivery report (1).xlsx." },
    { term: "Cut, Paste", definition: "Ctrl+X takes a file to move it; Ctrl+V puts it down in the folder you are in.", example: "The letter into Letters." },
    { term: "F2", definition: "Renames the file you have clicked. The ending, such as .pdf, stays.", example: "scan002.pdf." },
    { term: "the house name", definition: "Northfield's way of naming files: the date, year first, with dashes, then a few plain words.", example: "2026-12-02 Purchase order PO 3312.pdf." },
    { term: "OneDrive", definition: "Your own work files, kept safe online and on your PC. Private until you share them.", example: "OneDrive - Northfield Supplies > Drafts." },
    { term: "SharePoint", definition: "Where a team's files live online: the team site, with its library of folders. Everyone in the team can open them.", example: "Operations Team - Documents." },
    { term: "library", definition: "The team's folder of files on SharePoint, synced to File Explorer and shown in Teams.", example: "Northfield Supplies > Operations Team - Documents." },
    { term: "Shared tab", definition: "In a Teams channel: that channel's folder in the team's library. The same files, not copies. Some workplaces call it Files.", example: "Operations Team > Stock > Shared." },
    { term: "sync", definition: "Keeping the files on your PC and online the same. A green tick in Status means up to date.", example: "A cloud means online only." },
    { term: "Version history", definition: "Every saved version of a file in OneDrive or SharePoint, with when and who. Restore brings one back.", example: "Yesterday 16:05, Priya Shah." },
    { term: "link", definition: "Opens the one file where it lives. Changes go into that file. Only works for the people it is set for.", example: "Recipients can edit." },
    { term: "attachment", definition: "A copy of the file itself, sent with the email. Theirs to keep; it never changes when ours does.", example: "A PDF for a customer." },
    { term: "Share", definition: "Gives named people access to a file, Can edit or Can view, and emails them a link.", example: "Emma Clarke, Can view." },
    { term: "Manage access", definition: "Lists everyone who can open a file, and every link. Change a role, remove someone, or delete a link.", example: "Remove access for a leaver." },
    { term: "external", definition: "Someone outside Northfield: a supplier or a customer. Our links do not open for them.", example: "Tom Hale at Harlow Packaging." },
  ],

  lessons: [
    {
      id: "m9l1",
      title: "Folders that make sense",
      short: "Folders",
      minutes: 11,
      learn: [
        {
          h: "Here is a folder in File Explorer",
          body: ["This is File Explorer, open on Documents > Deliveries. On the left are your places (1); along the top, where you are (2) and the buttons for working with files: New (3), then Cut, Copy, Paste, Rename, Share and Delete (4).", "Over the list are the column headings (5) and the search box (6). In the list, folders come first (7), then files (8), each with when it was last saved."],
          figure: <ExplorerFigure />,
        },
        {
          h: "One folder for each thing, and for each year",
          body: ["A folder holds files that belong together: Deliveries, Letters, Invoices. When a folder fills up over the years, put each year in its own folder inside it: 2025, 2026.", "Make one with New, then Folder. Type its name straight away and press Enter. Call it plainly for what goes in it: the folder above already says what kind of files they are."],
          figure: <ExplorerFigure focus={["new", "folder"]} />,
          good: [{ text: "Deliveries > 2025", note: "Anyone can guess what is inside." }],
          bad: [{ text: "Deliveries > Old stuff", note: "Old what? Up to when?" }],
        },
        {
          h: "Move, never copy",
          body: ["Drag a file onto a folder to move it there: the folder lights up when you are over it. Or click the file, press Ctrl+X (Cut), open the folder and press Ctrl+V (Paste).", "Holding Ctrl while you drag, or Ctrl+C (Copy), makes a second file instead. Two copies soon say different things, and nobody knows which is right."],
          figure: <ExplorerFigure focus={["edit", "folder"]} />,
          tip: "Ctrl+Z undoes the last move, rename or delete, so you can always put it back.",
        },
        {
          h: "Sort the list, and search",
          body: ["Click the Date modified heading to put the newest at the top; click it again to turn it round. Click Name to go back to A to Z.", "To find one file, type part of its name in the search box (1). It looks in this folder and every folder inside it, and capitals do not matter. Here it found the delivery note (2) inside the 2026 folder. Clear the box to see the folder again (3)."],
          figure: <SearchFigure />,
        },
        {
          h: "Spot a copy, and delete it safely",
          body: ["(1) on the end of a name means Windows made a copy. Open both if you are not sure they match, then delete the one ending (1).", "Delete sends it to the Recycle Bin, so it can come back. Shift+Delete skips the Recycle Bin: avoid it."],
          bad: [{ text: "2026-11-27 Delivery report (1).xlsx", note: "A copy. Which one is right?" }],
        },
      ],
      doIt: FOLDERS_DO,
      check: [
        {
          kind: "spot",
          q: "You want to move a file to another folder with the keyboard. Which do you press first?",
          picture: (p) => (
            <ButtonsSpot
              {...p}
              buttons={[
                { id: "copy", icon: Ico.copy(22), label: "Copy" },
                { id: "cut", icon: Ico.cut(22), label: "Cut" },
                { id: "rename", icon: Ico.rename(22), label: "Rename" },
              ]}
            />
          ),
          spots: [
            { id: "cut", label: "Cut", correct: true, why: "Cut (Ctrl+X), then Paste (Ctrl+V) in the new folder: one file, moved." },
            { id: "copy", label: "Copy", why: "Copy leaves the file where it was and makes a second one." },
            { id: "rename", label: "Rename", why: "That changes the name, not the folder." },
          ],
        },
        {
          kind: "choice",
          q: "You drag a file onto a folder while holding Ctrl. What happens?",
          options: [
            { text: "It is copied: there are two now", correct: true, why: "Ctrl while dragging copies. Drag without it to move." },
            { text: "It is moved, as usual", why: "Ctrl makes it a copy." },
            { text: "It is deleted", why: "Dragging never deletes, unless it is onto the Recycle Bin." },
          ],
        },
        {
          kind: "choice",
          q: "Which file is the copy to delete?",
          options: [
            { text: "2026-11-27 Delivery report (1).xlsx", correct: true, why: "(1) on the end: Windows made it as a copy." },
            { text: "2026-11-27 Delivery report.xlsx", why: "That is the original. Keep it." },
            { text: "Both, to be safe", why: "Then the report is gone. Keep one." },
          ],
        },
      ],
    },
    {
      id: "m9l2",
      title: "File names you can find again",
      short: "Names",
      minutes: 10,
      learn: [
        {
          h: "Here is a file name, part by part",
          body: ["Northfield names files the house way: the date (1), year first, then one space (2), then a few plain words saying what it is (3). The ending (4), such as .pdf, tells Windows what kind of file it is.", "Underneath are names nobody can find (5): no date, the date the American way round, or words like FINAL and v2."],
          figure: <NameFigure />,
        },
        {
          h: "The date, year first",
          body: ["Write the date as year, month, day, with dashes and two digits each: 2 December 2026 is 2026-12-02.", "Year first means a list in A to Z order is also in date order: 2025 before 2026, November (11) before December (12). Day first, or month first, mixes the years up."],
          figure: <NameFigure focus={["date"]} />,
          good: [{ text: "2026-12-02", note: "Year, month, day. Sorts by itself." }],
          bad: [
            { text: "12-02-2026", note: "Month first, the American way. Is it 2 December or 12 February?" },
            { text: "02.12.26", note: "Day first, dots and two digits for the year." },
          ],
        },
        {
          h: "Use the date on the paper",
          body: ["The date in the name is the date the file is about: the date printed on the order, the date the letter is dated. Not today's date, unless that is the same.", "So someone looking for the purchase order of 2 December finds it under 2026-12-02, whenever it was scanned."],
          tip: "Read the date off the paper. If it says 28 November 2026, the name starts 2026-11-28.",
        },
        {
          h: "Then a few plain words",
          body: ["After the date, say what it is in the words someone would search for: Purchase order PO 3312, Letter to Bright Cafe, Kent Bakery order.", "Leave out FINAL, v2, new, latest and your initials. The date says which one it is, and Version history keeps the older ones."],
          figure: <NameFigure focus={["words", "bad"]} />,
          good: [{ text: "2026-11-30 Kent Bakery order.xlsx", note: "When, and what." }],
          bad: [{ text: "Kent order FINAL v2.xlsx", note: "Final until the next one." }],
        },
        {
          h: "Rename with F2, or the right-click menu",
          body: ["Click the file once and press F2. The name turns into a box with the words chosen, and the ending left alone. Type the new name and press Enter.", "Or right-click the file and choose Rename: the box with an I in it. Either way, check the ending is still there when you finish."],
          figure: <NameFigure focus={["ext"]} />,
        },
      ],
      doIt: NAMES_DO,
      check: [
        {
          kind: "choice",
          q: "An order is dated 4 January 2027. Which name follows the house way?",
          options: [
            { text: "2027-01-04 Kent Bakery order.xlsx", correct: true, why: "Year, month, day, then what it is." },
            { text: "04-01-2027 Kent Bakery order.xlsx", why: "Day first. It will not sort into date order." },
            { text: "Kent Bakery order 2027-01-04.xlsx", why: "The date goes at the start, so the list sorts by it." },
          ],
        },
        {
          kind: "order",
          q: "Put these in the order File Explorer lists them by Name, top to bottom.",
          items: ["2025-12-15 Delivery report.xlsx", "2026-01-09 Delivery report.xlsx", "2026-11-28 Letter to Bright Cafe.docx", "2026-12-02 Purchase order PO 3312.pdf"],
          why: "With the year first, A to Z is date order: the year, then the month, then the day.",
        },
        {
          kind: "choice",
          q: "You rename scan002.pdf with F2 and type only the new words. What happens to .pdf?",
          options: [
            { text: "It stays on the end", correct: true, why: "F2 chooses the name, not the ending." },
            { text: "It is lost, and the file breaks", why: "File Explorer keeps the ending for you." },
            { text: "It changes to .docx", why: "The ending only changes if you type a new one." },
          ],
        },
      ],
    },
    {
      id: "m9l3",
      title: "OneDrive, SharePoint and Teams files",
      short: "Places",
      minutes: 13,
      learn: [
        {
          h: "Here are the three places a work file lives",
          body: ["This is File Explorer on a work PC. OneDrive - Northfield Supplies (1) holds your own work files, safe online. Northfield Supplies (2) is the team's library on SharePoint, synced here. This PC (3) is only this computer.", "The Status column shows each file's state: a green tick (4) is up to date, a cloud (5) is online only, a solid green tick (6) is always kept on this PC. Two people (7) means it is shared."],
          figure: <PlacesFigure />,
        },
        {
          h: "Which place for which file",
          body: ["The team's files go in the team's library: the stock sheet, delivery reports, the rota. Everyone in the team can open them, and there is only ever one of each.", "Your own drafts and notes go in your OneDrive, private until you share them. Only things nobody else ever needs stay on This PC: if the PC breaks, they are gone."],
          figure: <PlacesFigure focus={["onedrive", "library", "pc"]} />,
          good: [{ text: "Operations Team - Documents > Deliveries", note: "The team's report, where the team looks." }],
          bad: [{ text: "This PC > Documents > Deliveries", note: "Nobody else can open it." }],
        },
        {
          h: "Teams shows the same files",
          body: ["In Teams, each channel has a Shared tab (3): the files in that channel's folder of the team's library. They are the very same files as on the team site and in File Explorer, not copies.", "So open the team's stock sheet from Teams, the site or File Explorer, and you are in the one file everybody uses. A copy saved on This PC is yours alone, and nobody sees what you type in it."],
          figure: <TeamsFilesFigure />,
          tip: "Some workplaces' Teams call the tab Files instead of Shared. It is the same thing.",
        },
        {
          h: "Bring back an older version",
          body: ["OneDrive and SharePoint keep every save of a file. In Edge, tick the file and press Version history: each version (2) with when and who saved it.", "Open the ... menu (3) beside the one you want and choose Restore (4). It becomes the current version again, and the one it replaces stays in the list."],
          figure: <VersionsFigure />,
          tip: "Find the right one by the time and the name. View it first if you are not sure.",
        },
        {
          h: "Online only, or always on this PC",
          body: ["A cloud in Status means the file is online only: it downloads when you open it, so you need the internet. Right-click it and choose Always keep on this device to keep it here for a trip with no Wi-Fi.", "Free up space does the opposite: it keeps the file online and takes the copy off this PC."],
          figure: <PlacesFigure focus={["local", "online", "always"]} />,
        },
      ],
      doIt: PLACES_DO,
      check: [
        {
          kind: "spot",
          q: "Where does the team's delivery report go?",
          picture: (p) => (
            <ButtonsSpot
              {...p}
              buttons={[
                { id: "onedrive", icon: <CloudGlyph size={26} />, label: "OneDrive" },
                { id: "library", icon: <OrgGlyph size={26} />, label: "Team's library" },
                { id: "pc", icon: <ThisPcGlyph size={26} />, label: "This PC" },
              ]}
            />
          ),
          spots: [
            { id: "library", label: "Team's library", correct: true, why: "The team's work goes where the team can open it." },
            { id: "onedrive", label: "OneDrive", why: "That is yours alone until you share it: for your own drafts." },
            { id: "pc", label: "This PC", why: "Only this computer: nobody else can open it." },
          ],
        },
        {
          kind: "spot",
          q: "Which Status icon means the file is online only, and needs the internet to open?",
          picture: (p) => (
            <ButtonsSpot
              {...p}
              buttons={[
                { id: "local", icon: <SyncGlyph state="local" size={26} />, label: "Green tick" },
                { id: "online", icon: <SyncGlyph state="online" size={26} />, label: "Cloud" },
                { id: "always", icon: <SyncGlyph state="always" size={26} />, label: "Solid tick" },
              ]}
            />
          ),
          spots: [
            { id: "online", label: "Cloud", correct: true, why: "Online only: it downloads when you open it." },
            { id: "local", label: "Green tick", why: "That one is on this PC and up to date." },
            { id: "always", label: "Solid tick", why: "Always kept on this PC, even with no internet." },
          ],
        },
        {
          kind: "choice",
          q: "Someone saved over the price list this morning. What do you do?",
          options: [
            { text: "Version history, then Restore yesterday's", correct: true, why: "The old prices come back exactly, and nothing is lost." },
            { text: "Type yesterday's prices back in", why: "Easy to get one wrong. Version history has them exactly." },
            { text: "Ask everyone to use their own copy", why: "Then nobody knows which prices are right." },
          ],
        },
      ],
    },
    {
      id: "m9l4",
      title: "Send a link or attach a file?",
      short: "Link or copy",
      minutes: 12,
      learn: [
        {
          h: "Here is a link and a copy in Outlook",
          body: ["This is a reply in Outlook with two files. The first has a cloud on its icon (1): it is a link to the one file in the team's library. Under its name (2) it says who the link works for.", "The chip's menu (3) has Manage access and Attach as a copy. The second file has no cloud and shows a size (4): a copy of the file itself. And Outlook warns you in red (5) when someone cannot open a link."],
          figure: <LinkFigure />,
        },
        {
          h: "A colleague working on the file: a link",
          body: ["Attach file lists the newest files from your OneDrive and the team's library under Suggested files. Choose one and it goes as a link: everyone opens the one file, so changes go straight into it.", "Read who the link works for under its name. Recipients can edit lets only the people on the email in, and lets them change it. Recipients can view lets them read it."],
          figure: <LinkFigure focus={["link", "who", "menu"]} />,
          good: [{ text: "Stock December.xlsx, Recipients can edit", note: "Priya types into the team's one sheet." }],
        },
        {
          h: "Give the least they need",
          body: ["Someone who only needs to look gets Recipients can view, so nothing changes by mistake.", "Anyone in my organisation lets everyone at Northfield in, whoever the email is forwarded to. Choose it only when everyone should have it."],
          figure: <LinkFigure focus={["who"]} />,
          bad: [{ text: "Anyone in my organisation can edit", note: "The whole company could change it." }],
        },
        {
          h: "Someone outside, or a finished document: a copy",
          body: ["Suppliers and customers work outside Northfield, so our links will not open for them. Attach a copy: choose Attach as a copy on the chip's menu, or Browse this computer.", "A customer gets the finished document as a PDF, attached, never the Word draft. It looks the same on any screen and cannot be changed by mistake."],
          figure: <LinkFigure focus={["copy", "tip"]} />,
          tip: "Inside and working on it: a link. Outside, or keeping it as it is: a copy.",
        },
      ],
      doIt: SEND_DO,
      check: [
        {
          kind: "choice",
          q: "Tom Hale at Harlow Packaging, a supplier, wants a file. How does it go?",
          options: [
            { text: "Attached as a copy", correct: true, why: "He is outside Northfield, so our links will not open for him." },
            { text: "A link, Recipients can view", why: "A link to our files will not open outside Northfield." },
            { text: "A link, Anyone in my organisation", why: "He is not in our organisation, so it will not open." },
          ],
        },
        {
          kind: "choice",
          q: "Priya needs to type prices into the team's stock sheet. What do you send?",
          options: [
            { text: "A link, Recipients can edit", correct: true, why: "She types into the one sheet, and nobody else gets in." },
            { text: "A copy of the sheet", why: "Her prices would go in her copy, never the team's." },
            { text: "A link, Recipients can view", why: "She could read it, but not put her prices in." },
          ],
        },
        {
          kind: "spot",
          q: "Which chip will NOT open for a customer?",
          picture: (p) => (
            <ButtonsSpot
              {...p}
              buttons={[
                { id: "link", icon: <span style={{ position: "relative", display: "grid" }}><FileGlyph name="x.pdf" size={26} /><span style={{ position: "absolute", right: -6, bottom: -4 }}><CloudGlyph size={14} /></span></span>, label: "Refund letter, org link" },
                { id: "copy", icon: <FileGlyph name="x.pdf" size={26} />, label: "Refund letter, 64 KB" },
              ]}
            />
          ),
          spots: [
            { id: "link", label: "Refund letter, org link", correct: true, why: "A cloud: a link that only works inside Northfield." },
            { id: "copy", label: "Refund letter, 64 KB", why: "A size and no cloud: a copy. That one opens for anyone." },
          ],
        },
      ],
    },
    {
      id: "m9l5",
      title: "Who can see it: sharing settings",
      short: "Sharing",
      minutes: 12,
      learn: [
        {
          h: "Here is the Share box, and Manage access",
          body: ["On the left is the Share box. Type names (1), choose Can edit or Can view (2) and press Send (3). Copy link (4) makes a link, and says who it works for.", "On the right is Manage access, from the ... menu at the top (5): everyone who can open the file, each with their role (6), every link (7), and Stop sharing (8)."],
          figure: <ShareFigure />,
        },
        {
          h: "The right person: check the job",
          body: ["When you type a name, everyone it could be comes up, with their job or company underneath. There may be two Sarahs, or two Toms, and one of them outside the company.", "Pick by the job: Tom Reid, Delivery Driver, not Tom Hale at Harlow Packaging."],
          figure: <ShareFigure focus={["people"]} />,
          bad: [{ text: "Sarah Pearce, Pearce Catering (External)", note: "The wrong Sarah, outside the company." }],
          good: [{ text: "Sarah Patel, Warehouse Supervisor", note: "The one who asked." }],
        },
        {
          h: "Only what they need",
          body: ["Can view for people who only need to read it; Can edit for people who need to change it. Share with people by name rather than copying a link.", "Before you copy a link, read who it works for. People in Northfield Supplies with the link lets in the whole company, whoever it is passed to."],
          figure: <ShareFigure focus={["role", "link"]} />,
        },
        {
          h: "Delete a link that lets too many in",
          body: ["In Manage access, a link for the whole company shows under Links (7). Open its ... menu and choose Delete link. It stops working for everyone who has it.", "Then share with the right people by name."],
          figure: <ShareFigure focus={["wide", "access"]} />,
        },
        {
          h: "When someone leaves, take their access away",
          body: ["An agency worker or a colleague who has left can still open whatever was shared with them. In Manage access, press the role beside their name and choose Remove access.", "Stop sharing (8) takes everyone off at once, the people who still need it too. Remove only the one person."],
          figure: <ShareFigure focus={["person", "stop"]} />,
          tip: "A role of Can view still lets them in. Remove access is the only way out.",
        },
      ],
      doIt: SHARE_DO,
      check: [
        {
          kind: "choice",
          q: "Emma in HR needs to read the rota, not change it. What do you give her?",
          options: [
            { text: "Share with Emma, Can view", correct: true, why: "Just her, and just what she needs." },
            { text: "Share with Emma, Can edit", why: "She only needs to read it." },
            { text: "Copy a link for Northfield and send it", why: "That lets the whole company in." },
          ],
        },
        {
          kind: "order",
          q: "Kai has left, but can still edit the stock sheet. Put the steps in order.",
          items: ["Tick the stock sheet in the team's library", "Open Manage access", "Press the role beside Kai Morgan", "Choose Remove access"],
          why: "Remove only Kai: everyone else keeps what they had.",
        },
        {
          kind: "choice",
          q: "Two Sarahs come up when you type Sarah. How do you pick?",
          options: [
            { text: "By the job or company under the name", correct: true, why: "Sarah Patel, Warehouse Supervisor, is the one at Northfield." },
            { text: "The first one in the list", why: "The first one may be outside the company." },
            { text: "Add both, to be safe", why: "Then someone outside has our file." },
          ],
        },
      ],
    },
  ],

  cheatsheet: {
    title: "Files and sharing: the quick guide",
    blurb: "Everything from this module on one page. You do not need to memorise any of it: open this whenever you are not sure, then close it and carry on.",
    sample: {
      title: "The Share box and Manage access",
      caption: "Who can open a file, and how to change it. Tap a row under the picture to light that part up.",
      picture: <ShareFigure />,
    },
    groups: [
      {
        heading: "Folders",
        entries: [
          { code: "New, Folder", what: "Makes a folder where you are. Type its name, then Enter.", example: "2025." },
          { code: "Drag onto a folder", what: "Moves the file. Holding Ctrl copies it instead.", example: "A report into 2025." },
          { code: "Ctrl + X, Ctrl + V", what: "Cut and Paste: moves the file to the folder you paste in.", example: "A letter into Letters." },
          { code: "Date modified", what: "Click the heading to sort, newest first. Again to turn it round.", example: "Today's work at the top." },
          { code: "Search box", what: "Part of the name. Looks in every folder inside this one.", example: "77812." },
          { code: "Ctrl + Z", what: "Undoes the last move, rename or delete.", example: "Put it back." },
        ],
      },
      {
        heading: "Names",
        entries: [
          { code: "F2", what: "Renames the file you clicked. The ending stays.", example: "scan002.pdf." },
          { code: "YYYY-MM-DD", what: "The date on the paper, year first, with dashes.", example: "2026-12-02." },
          { code: "Then plain words", what: "What it is. No FINAL, v2 or initials.", example: "Purchase order PO 3312." },
        ],
      },
      {
        heading: "Places",
        entries: [
          { code: "Team's library", what: "The team's files: one of each, everyone can open them.", example: "Northfield Supplies > Operations Team - Documents." },
          { code: "OneDrive", what: "Your own drafts, safe online, private until shared.", example: "OneDrive > Drafts." },
          { code: "Shared tab", what: "In a Teams channel: the same files as the library.", example: "Operations Team > Stock." },
          { code: "Version history", what: "Every save, with when and who. ... then Restore.", example: "Yesterday 16:05." },
        ],
      },
      {
        heading: "Link or copy",
        entries: [
          { code: "Suggested files", what: "Attach file: a file from OneDrive or the library goes as a link.", example: "Stock December.xlsx." },
          { code: "Manage access", what: "On the chip's menu: who the link works for.", example: "Recipients can edit." },
          { code: "Attach as a copy", what: "On the chip's menu: the file itself goes. For anyone outside.", example: "A supplier, a customer." },
          { code: "PDF for customers", what: "The finished document, as a copy. Never the Word draft.", example: "Refund letter.pdf." },
        ],
      },
      {
        heading: "Who can see it",
        entries: [
          { code: "Share", what: "Type the name, check the job, Can view or Can edit, Send.", example: "Tom Reid, Delivery Driver." },
          { code: "Manage access", what: "Everyone who can open it, and every link.", example: "On the ... menu." },
          { code: "Delete link", what: "On a link's ... menu. It stops working for everyone.", example: "People in Northfield Supplies." },
          { code: "Remove access", what: "Beside a person's role. Only they lose it.", example: "A leaver." },
        ],
      },
    ],
  },

  takeaway: "Put files where the team can find them, name them the date first, send colleagues links and outsiders copies, and share only with the people who need it.",
  outcomes: ["Make folders and move files into them, without copies left behind", "Name a file the house way: the date on the paper, year first, then what it is", "Keep drafts in OneDrive and the team's files in its library, and bring back an older version", "Send a colleague a link with the right access, and someone outside a copy", "Share with exactly the right people, delete a link for everyone, and remove a leaver"],
  next: { id: "m10", title: "Admin in practice", blurb: "Handle invoices, orders, timesheets and messages." },
};

export default m9;
