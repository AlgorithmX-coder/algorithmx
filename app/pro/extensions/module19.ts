import type { ExtensionManifest } from "./types";

/* Module 19 Extension: "Ready for the bad day". Nothing new is taught: all
 * five Module 19 topics (continuity and disaster recovery; backups that
 * survive ransomware; RTO and RPO; redundancy and single points of failure;
 * testing your recovery) are used at once on one small vet practice. Halverby
 * Vets is made up. The learner judges the copies, sets the targets, finds
 * the single points of failure and reads a restore test; nothing is tested
 * or attacked.
 *
 * Fact table (every task, hint, reflection reason and the debrief draws only
 * on these, all of which are on screen):
 * - Halverby Vets: one surgery, and an out-of-hours vet who works from home;
 *   24 staff.
 * - The back-office server runs the practice system: appointments, pet
 *   records and bills. There is one server, with no spare.
 * - Five copies of the server's data (task 1): a NAS in the back office,
 *   plugged in all the time, copying every hour; a USB drive the practice
 *   manager fills each Friday, then unplugs and takes home; a cloud sync
 *   folder that mirrors every change within a minute, deletions included; a
 *   cloud backup each night at 02:00 keeping 30 days of versions nobody can
 *   change or delete, not even the practice's admin account; a second copy
 *   in another folder on the server's own disk.
 * - The cloud backup's report has said "success" every night. Nobody has
 *   ever restored from it.
 * - The practice manager is the only one who knows the backup password and
 *   how to restore. She is away for two weeks from Monday.
 * - The broadband: one line from one provider. The out-of-hours vet reads
 *   pet records from home over it.
 * - One admin password for the server, shared by the whole team.
 * - The four systems' needs (task 2) are stated on each item.
 * - The restore test (task 4): the cloud copy restored to a spare PC; it
 *   worked, but took 9 hours, and the newest copy was from 02:00. */

const module19Extension: ExtensionManifest = {
  module: 19,
  unit: "module-19-ext",
  title: "Ready for the bad day",
  rowTitle: "Extension: ready for the bad day",
  rowSummary: "Get a small vet practice ready for the bad day: judge what each of its five copies would survive, set recovery targets for four systems, find its single points of failure, read its first restore test, and write a one-page resilience plan. Harder than the labs, and yours to keep.",
  minutes: 40,
  intro: "Module 19 was about surviving the bad day: continuity and disaster recovery, backups that survive ransomware, RTO and RPO, redundancy and single points of failure, and testing your recovery. Here you use all of it on one small vet practice that has never tested a restore.",
  brief: {
    from: "From the senior vet",
    initials: "SV",
    quote: "\"We back up five different ways, so I assumed we were safe. Then the server froze last month and nobody knew what to do while our practice manager was out. Can you give me one page: what would really survive, what we need back first, and what to fix?\"",
    note: "Halverby Vets is a made-up practice of 24 people, built for this exercise, and so is everything on its server. Everything happens on paper and in your browser: you read the notes and make the calls, you do not test or attack anything.",
  },
  notes: {
    file: "halverby-resilience.txt \u00b7 your notes",
    place: "Halverby Vets",
    items: [
      { lead: "The practice", text: "has one surgery, and an out-of-hours vet who works from home: 24 staff." },
      { lead: "The back-office server", text: "runs the practice system: appointments, pet records and bills. There is one server, with no spare." },
      { lead: "Five copies", text: "of the server's data are described in task 1. The cloud backup's report has said \"success\" every night. Nobody has ever restored from it." },
      { lead: "The practice manager", text: "is the only one who knows the backup password and how to restore. She is away for two weeks from Monday." },
      { lead: "The broadband", text: "is one line from one provider. The out-of-hours vet reads pet records from home over it." },
      { lead: "The admin password", text: "for the server is one password, shared by the whole team." },
    ],
  },
  tasks: [
    {
      id: "copies",
      kind: "classify",
      title: "Judge the five copies",
      minutes: 8,
      summary: "Five copies of the server's data. For each, say whether it would survive the server's disk failing, a fire at the practice, and ransomware.",
      label: "Copies of the server \u00b7 five",
      itemHead: "Copy",
      fields: [
        {
          id: "disk",
          label: "Disk failure",
          name: "what happens if the disk fails",
          miss: "Not quite. Ask: is this copy on a different device from the server?",
          options: [
            { id: "yes", label: "Survives" },
            { id: "no", label: "Lost too" },
          ],
        },
        {
          id: "fire",
          label: "Fire",
          name: "what happens in a fire",
          miss: "Not quite. Ask: is this copy kept somewhere other than the practice?",
          options: [
            { id: "yes", label: "Survives" },
            { id: "no", label: "Lost too" },
          ],
        },
        {
          id: "ransom",
          label: "Ransomware",
          name: "what happens with ransomware",
          miss: "Not quite. Ask: could ransomware on the server reach this copy and change it?",
          options: [
            { id: "yes", label: "Survives" },
            { id: "no", label: "Lost too" },
          ],
        },
      ],
      items: [
        {
          id: "nas",
          label: "A NAS in the back office, plugged in all the time, copying the server every hour",
          short: "the NAS",
          sheet: "NAS in the back office, hourly",
          accept: { disk: ["yes"], fire: ["no"], ransom: ["no"] },
          why: "A separate device, so it survives a failed disk. But it sits in the same building, and it is always connected, so ransomware can reach it.",
          miss: {
            disk: "The NAS is a separate device from the server, so its copy is still there if the server's disk fails.",
            fire: "It sits in the back office, in the same building as the server: a fire takes both.",
            ransom: "It is plugged in all the time, so ransomware on the server can reach it and lock it too.",
          },
        },
        {
          id: "usb",
          label: "A USB drive the practice manager fills each Friday, then unplugs and takes home",
          short: "the USB drive",
          sheet: "USB drive, Fridays, taken home",
          accept: { disk: ["yes"], fire: ["yes"], ransom: ["yes"] },
          why: "A separate device, kept off site, and unplugged except while it is being filled: it survives all three. It is up to a week old, though.",
          miss: {
            disk: "It is a separate drive, so the server's disk failing does not touch it.",
            fire: "It goes home with the practice manager, away from the practice.",
            ransom: "It is unplugged except while it is being filled, so ransomware cannot reach it the rest of the week.",
          },
        },
        {
          id: "sync",
          label: "A cloud sync folder that mirrors every change on the server within a minute, deletions included",
          short: "the sync folder",
          sheet: "Cloud sync folder, mirrors changes",
          accept: { disk: ["yes"], fire: ["yes"], ransom: ["no"] },
          why: "It is in the cloud, so a disk failure or a fire leaves it. But it copies every change, so files locked by ransomware are copied over the good ones within a minute.",
          miss: {
            disk: "The copy lives in the cloud, not on the server's disk.",
            fire: "The copy is in the cloud, away from the practice.",
            ransom: "It mirrors every change within a minute: files locked by ransomware replace the good copies.",
          },
        },
        {
          id: "cloud",
          label: "A cloud backup each night at 02:00, keeping 30 days of versions nobody can change or delete, not even the admin account",
          short: "the cloud backup",
          sheet: "Cloud backup, nightly, 30 days kept",
          accept: { disk: ["yes"], fire: ["yes"], ransom: ["yes"] },
          why: "Off site, and its versions cannot be changed or deleted, even with the admin account: it survives all three. This is the copy ransomware cannot touch.",
          miss: {
            disk: "It is in the cloud, not on the server's disk.",
            fire: "It is in the cloud, away from the practice.",
            ransom: "Nobody can change or delete its versions, not even the admin account, so last night's copy is still there.",
          },
        },
        {
          id: "same",
          label: "A second copy of the records, in another folder on the server's own disk",
          short: "the second folder",
          sheet: "Second folder on the server's disk",
          accept: { disk: ["no"], fire: ["no"], ransom: ["no"] },
          why: "It is on the very disk it is meant to protect. Anything that takes the server takes this copy too.",
          miss: {
            disk: "It is on the server's own disk: when that disk fails, this copy goes with it.",
            fire: "It is inside the server, inside the practice.",
            ransom: "It is on the server itself, right where ransomware is running.",
          },
        },
      ],
      stuck: {
        nudge: "For each copy ask three things: is it on another device, is it away from the building, and could ransomware on the server reach and change it?",
        hint: "Two copies survive all three. One survives nothing. Anything always connected, or that mirrors changes, is reachable by ransomware.",
        why: "3-2-1, with one copy offline or immutable: several independent copies, one off site, and one that ransomware cannot reach or change.",
        answer: [
          "NAS: survives a disk failure; lost in a fire and to ransomware",
          "USB drive: survives all three",
          "Cloud sync folder: survives a disk failure and a fire; lost to ransomware",
          "Cloud backup: survives all three",
          "Second folder on the server's disk: lost in all three",
        ],
      },
    },
    {
      id: "targets",
      kind: "classify",
      title: "Set the recovery targets",
      minutes: 8,
      summary: "Four systems, with what the practice says about each. Set the RTO of each, how fast it must come back, and its RPO, how much recent data it can lose.",
      label: "The systems \u00b7 four",
      itemHead: "System",
      fields: [
        {
          id: "rto",
          label: "RTO",
          name: "its RTO",
          miss: "Not quite. RTO is about time: how long can the practice manage without it?",
          options: [
            { id: "hours", label: "Back within hours", short: "Hours" },
            { id: "day", label: "Back within a day", short: "A day" },
            { id: "week", label: "Back within a week", short: "A week" },
          ],
        },
        {
          id: "rpo",
          label: "RPO",
          name: "its RPO",
          miss: "Not quite. RPO is about data: how often does it change, and how much could be lost?",
          options: [
            { id: "minutes", label: "Minutes of data", short: "Minutes" },
            { id: "day", label: "A day of data", short: "A day" },
            { id: "week", label: "A week of data", short: "A week" },
          ],
        },
      ],
      items: [
        {
          id: "practice",
          label: "The practice system",
          short: "the practice system",
          detail: "The front desk can manage on paper for 4 hours at most. Vets type consultation notes all day, and anything lost must be typed again from memory.",
          accept: { rto: ["hours"], rpo: ["minutes"] },
          why: "4 hours on paper is the limit, so it must be back within hours. Notes are typed all day, so only minutes of data can be lost.",
          miss: {
            rto: "The front desk can manage on paper for 4 hours at most: it must be back within hours.",
            rpo: "Notes are typed all day and cannot be typed again from memory: only minutes of data can be lost.",
          },
        },
        {
          id: "booking",
          label: "The online booking page",
          short: "the booking page",
          detail: "Clients can phone instead: a day without it does little harm, a week would lose clients. The page itself changes only when opening hours do.",
          accept: { rto: ["day"], rpo: ["week"] },
          why: "A day without it is fine, a week is not: back within a day. It hardly ever changes, so even a week-old copy is the same page.",
          miss: {
            rto: "A day without it does little harm, but a week would lose clients: back within a day.",
            rpo: "The page changes only when opening hours do, so a week-old copy loses nothing that matters.",
          },
        },
        {
          id: "accounts",
          label: "The accounts",
          short: "the accounts",
          detail: "Bills are paid at the end of each month, so a few days without it does little harm. Invoices are entered once each evening.",
          accept: { rto: ["week"], rpo: ["day"] },
          why: "A few days without it does little harm: back within a week. Invoices go in each evening, so a day of data is the most to lose.",
          miss: {
            rto: "Bills are paid at month-end, so a few days without it does little harm: back within a week.",
            rpo: "Invoices are entered once each evening, so at most a day's worth could be lost.",
          },
        },
        {
          id: "rota",
          label: "The staff rota",
          short: "the rota",
          detail: "A printed copy is on the staffroom wall. It is updated once a week, on Mondays.",
          accept: { rto: ["week"], rpo: ["week"] },
          why: "The printed copy covers the week, and it only changes on Mondays: a week for both.",
          miss: {
            rto: "A printed copy is on the wall, so the practice can manage for a week.",
            rpo: "It only changes once a week, on Mondays, so a week-old copy is at most one update behind.",
          },
        },
      ],
      stuck: {
        nudge: "Read each system's own line. For RTO ask how long the practice can manage without it; for RPO ask how often its data changes.",
        hint: "Only the practice system needs hours and minutes. The rota can wait a week on both. The booking page and the accounts sit in between, the other way round from each other.",
        why: "RTO is how fast a system must be back; RPO is how much recent data it can lose. Set both per system, from what the business needs.",
        answer: [
          "Practice system: back within hours, can lose minutes of data",
          "Booking page: back within a day, can lose a week of data",
          "Accounts: back within a week, can lose a day of data",
          "Staff rota: back within a week, can lose a week of data",
        ],
      },
    },
    {
      id: "spof",
      kind: "register",
      title: "Find the single points of failure",
      minutes: 8,
      summary: "Four things at Halverby that are the only one of their kind. For each, say what kind of single point it is and what stops if it fails, then place it on the grid.",
      words: {
        compose: "Each single point \u00b7 what it is + what stops",
        lead: "Single point",
        misfit: "That does not fit this one. Check the notes: what kind of thing is it, and what depends on it?",
        needs: "a kind, what stops and a square on the grid",
      },
      slots: [
        {
          id: "kind",
          label: "What kind of single point",
          options: [
            { id: "hardware", label: "Hardware: one of it, no spare", phrase: "hardware with no spare" },
            { id: "person", label: "A person: the only one who knows", phrase: "the only person who knows" },
            { id: "supplier", label: "A supplier: one line, one provider", phrase: "one line from one provider" },
            { id: "credential", label: "A credential: one password, shared", phrase: "one shared password" },
          ],
        },
        {
          id: "stops",
          label: "What stops if it fails",
          options: [
            { id: "system", label: "Appointments, pet records and bills", phrase: "appointments, records and bills stop" },
            { id: "restore", label: "Any restore from a backup", phrase: "no restore can happen" },
            { id: "remote", label: "The out-of-hours vet's records", phrase: "the out-of-hours vet loses the records" },
            { id: "accounts", label: "Every account on the server at once", phrase: "every account is exposed at once" },
          ],
        },
      ],
      sentence: "{lead}: {kind}, so {stops}.",
      items: [
        {
          id: "s1",
          code: "S1",
          lead: "The back-office server",
          accept: { kind: ["hardware"], stops: ["system"] },
          place: { x: 1, y: 2 },
          top: true,
          misfit: "Check the notes on the server: is there a spare, and what runs on it?",
          why: "Possible: it froze only last month. High: appointments, records and bills all stop, and there is no spare to switch to. This is the top single point.",
        },
        {
          id: "s2",
          code: "S2",
          lead: "The practice manager",
          accept: { kind: ["person"], stops: ["restore"] },
          place: { x: 2, y: 1 },
          misfit: "Check the notes on the practice manager: what does only she know?",
          why: "Likely: she is away for two weeks from Monday. Medium: nothing stops on its own, but if anything fails while she is away, nobody can restore.",
        },
        {
          id: "s3",
          code: "S3",
          lead: "The broadband line",
          accept: { kind: ["supplier"], stops: ["remote"] },
          place: { x: 1, y: 1 },
          misfit: "Check the notes on the broadband: how many lines, and who uses it from home?",
          why: "Possible: lines do go down. Medium: the surgery carries on, but the out-of-hours vet cannot read pet records from home.",
        },
        {
          id: "s4",
          code: "S4",
          lead: "The admin password",
          accept: { kind: ["credential"], stops: ["accounts"] },
          place: { x: 0, y: 2 },
          misfit: "Check the notes on the admin password: how many people share it, and what does it open?",
          why: "Unlikely on any one day. High: one shared password opens every account on the server, so if it leaks, everything is exposed at once.",
        },
      ],
      grid: { x: ["Unlikely", "Possible", "Likely"], y: ["Low", "Medium", "High"], xAxis: "how likely it is to fail", yAxis: "how much would stop" },
      stuck: {
        nudge: "Each single point is a different kind: hardware, a person, a supplier and a credential. Then ask what depends on it.",
        hint: "The server stops the most and has no spare. The practice manager's absence is certain from Monday, but only matters if something else fails. The password is unlikely to leak on any one day, but opens everything.",
        why: "Redundancy removes single points of failure, and they hide in people, suppliers and shared credentials as well as hardware.",
        answer: [
          "S1: the server, hardware with no spare, appointments, records and bills stop: possible, high (the top one)",
          "S2: the practice manager, the only person who knows, no restore can happen: likely, medium",
          "S3: the broadband, one line from one provider, the out-of-hours vet loses the records: possible, medium",
          "S4: the admin password, one shared password, every account exposed at once: unlikely, high",
        ],
      },
    },
    {
      id: "test",
      kind: "chain",
      title: "Read the restore test",
      minutes: 7,
      summary: "Halverby's first restore test, from the cloud backup. Put its steps in order, then say what the result means.",
      orderLabel: "The restore test \u00b7 first step at the top",
      steps: [
        { id: "restore", label: "Restore the cloud backup to a spare PC, never the live server" },
        { id: "open", label: "Open pet records and appointments on the spare PC, and check they work" },
        { id: "measure", label: "Compare the time it took, and the data missing, with the RTO and RPO" },
        { id: "fix", label: "Write down what fell short, and fix the plan" },
        { id: "again", label: "Book the next test, and test again after any big change" },
      ],
      start: ["measure", "again", "restore", "fix", "open"],
      pick: {
        question: "The records opened and worked. But the restore took 9 hours, and the newest copy was from 02:00. What does that mean for the practice system?",
        noun: "conclusion",
        cue: "pick what it means",
        wrongLine: "is not what the result means",
        answer: "both",
        options: [
          { id: "pass", label: "It passed: the data came back and it opened", reason: "Working is only half of it. The test measures against the targets, and it missed both." },
          { id: "rto", label: "Only the RTO was missed; a nightly copy is fine", reason: "The practice system can lose only minutes of data. A copy from 02:00 loses a whole day of notes." },
          { id: "both", label: "It misses both targets: too slow, too old", reason: "Right. 9 hours is far past 4 hours on paper, and a 02:00 copy loses the day's notes: faster recovery and more frequent copies are needed." },
          { id: "useless", label: "Backups are useless: stop relying on them", reason: "The restore worked. The test showed what to fix, which is exactly what a test is for." },
        ],
      },
      stuck: {
        nudge: "You restore first, somewhere safe. Then check it works, then measure it, then fix, then plan the next one.",
        hint: "Measuring needs a restore that works. For the question: the practice system's RTO is hours (4 at most on paper), and its RPO is minutes.",
        why: "A backup that reports success has only been copied. Testing means actually restoring, then measuring time and data loss against the RTO and RPO.",
        answer: [
          "Restore the cloud backup to a spare PC",
          "Check records and appointments work",
          "Compare the time and the data missing with the RTO and RPO",
          "Write down what fell short, and fix the plan",
          "Book the next test, and test after big changes",
          "It misses both targets: 9 hours is too slow, and a 02:00 copy is too old",
        ],
      },
    },
    {
      id: "write",
      kind: "write",
      title: "Write it for the senior vet",
      minutes: 4,
      summary: "Your answers become a one-page resilience plan. You write the two-sentence opening in plain English, then compare it with a model answer.",
      prompt: "Write the two-sentence opening of your one-pager for the senior vet: the biggest single point of failure, what the restore test showed, and the main fix.",
      placeholder: "Our biggest weakness is...",
      minWords: 20,
      mention: {
        anyOf: ["server", "practice system", "restore", "backup", "9 hours", "nine hours", "practice manager", "spare", "cloud", "test", "halverby", "records", "rto", "rpo"],
        hint: "name something from Halverby's own situation: such as the server, the restore test or the practice manager",
      },
      model: "Our biggest weakness is the single back-office server: if it fails, appointments, records and bills all stop, and our first restore test took 9 hours against a 4-hour limit, from a copy made at 02:00. We will add a spare to fail over to, copy the practice system far more often, and teach a second person to restore before the practice manager goes away, then test again.",
      checks: [
        { id: "top", label: "Names the top single point: the one server", match: [/\b(one|single|only|lone|same|back office)\b[^.]{0,30}\b(server|machine|computer)\b|\bserver\b[^.]{0,60}\b(fails?|stops?|breaks?|dies|goes down|down|on its own)\b/] },
        { id: "test", label: "Says what the restore test showed", match: [/\b(9|nine) hours?\b|\brestore test\b|\btest(ed|s)?\b[^.]{0,40}\b(too long|slow|hours|took)\b|\b(restor\w*|recover\w*|getting [^.]{0,20}back)\b[^.]{0,60}\b(took|hours|too long|too slow)\b/] },
        { id: "fix", label: "Says the main fix: a spare, more frequent copies, or a second person", match: [/\bspares?\b|fail ?over|\b(second|another|extra|stand ?by|back ?up) (server|machine|computer|person|member|pair)\b|more (often|frequent\w*)|\bevery (few |couple of |\w+ )?(minutes?|hours?|hour)\b|hourly|\b(teach\w*|train\w*|show\w*)\b[^.]{0,30}\b(second|another|someone|somebody|else|staff|colleague|people|person)\b|\b(someone|somebody) else\b/] },
      ],
      stuck: {
        nudge: "Write it for a vet, not an IT team. What stops everything, what did the test prove, and what changes?",
        hint: "Lead with the single server and what stops with it. Give the 9 hours against the 4-hour limit. Then the fix.",
        why: "Resilience is planned in advance: name what would stop the practice, prove the recovery by testing it, and fix what the test shows.",
        answer: [
          "Our biggest weakness is the single back-office server: if it fails, appointments, records and bills all stop, and our first restore test took 9 hours against a 4-hour limit, from a copy made at 02:00.",
          "We will add a spare to fail over to, copy the practice system far more often, and teach a second person to restore before the practice manager goes away, then test again.",
        ],
      },
    },
  ],
  reflectionMinutes: 5,
  reflection: [
    {
      id: "q1",
      topic: { id: "m19t1", title: "Continuity & disaster recovery" },
      question: "While a restore runs, why does it matter that the front desk can manage on paper?",
      options: [
        { id: "a", label: "Paper records are safer than the server", reason: "They are not safer, just separate. They keep the surgery running while the system is restored." },
        { id: "b", label: "It keeps the practice open while IT recovers", reason: "Right. Continuity keeps the business running through the disruption; recovery brings the systems back. You need both." },
        { id: "c", label: "It means the restore can take as long as it likes", reason: "Paper lasts 4 hours at most. Continuity buys time; it does not remove the need to recover fast." },
        { id: "d", label: "Paper is the practice's real backup of the records", reason: "Paper covers the gap; the backups hold the records. Continuity and recovery do different jobs." },
      ],
      answer: "b",
    },
    {
      id: "q2",
      topic: { id: "m19t2", title: "Backups that survive ransomware" },
      question: "Why would the cloud backup survive ransomware when the sync folder would not?",
      options: [
        { id: "a", label: "Ransomware cannot spread to anything in the cloud", reason: "The sync folder is in the cloud too, and it would be lost. What matters is whether the copy can be changed." },
        { id: "b", label: "The cloud backup runs at night, when ransomware sleeps", reason: "Ransomware runs whenever it can. The backup survives because its versions cannot be changed." },
        { id: "c", label: "Its versions cannot be changed, even by admin", reason: "Right. An immutable copy survives even if the attacker has the admin account; a mirror copies the damage." },
        { id: "d", label: "The sync folder is too small to keep the files", reason: "Size is not the problem. It mirrors every change, so locked files replace good ones." },
      ],
      answer: "c",
    },
    {
      id: "q3",
      topic: { id: "m19t3", title: "RTO and RPO" },
      question: "Why can the rota lose a week of data when the practice system can lose only minutes?",
      options: [
        { id: "a", label: "The rota changes weekly; notes change all day", reason: "Right. RPO follows how often the data changes and what losing it would cost, system by system." },
        { id: "b", label: "The rota is less important to the senior vet", reason: "Importance is part of it, but the reason here is how often each one changes." },
        { id: "c", label: "Every system other than the main one gets a week", reason: "There is no blanket rule: the accounts can lose only a day. Each system gets its own target." },
        { id: "d", label: "Printed copies do not need a recovery target at all", reason: "The rota still has targets: a week for both. The printed copy is why a week is enough." },
      ],
      answer: "a",
    },
    {
      id: "q4",
      topic: { id: "m19t4", title: "Redundancy & failover" },
      question: "The practice manager is not a machine. Why is she still a single point of failure?",
      options: [
        { id: "a", label: "Staff on holiday make the server more likely to fail", reason: "Her absence does not make anything fail. It means nobody can restore if something does." },
        { id: "b", label: "She is the only person who has a key to the office", reason: "Nothing says that. What only she has is the backup password and how to restore." },
        { id: "c", label: "Every member of staff counts as a single point", reason: "Only someone the practice cannot do without. She is, because nobody else can restore." },
        { id: "d", label: "Only she can restore, and she is away from Monday", reason: "Right. Single points hide in people as well as hardware: the fix is a second person who can restore." },
      ],
      answer: "d",
    },
    {
      id: "q5",
      topic: { id: "m19t5", title: "Testing your recovery" },
      question: "The cloud backup's report said \"success\" every night. Why test a restore anyway?",
      options: [
        { id: "a", label: "Reports like that are usually written to mislead", reason: "The report was honest: the copy succeeded. A copy is not the same as a recovery." },
        { id: "b", label: "Success means copied, not restored in time", reason: "Right. Only a real restore shows it works and how long it takes: here, 9 hours, against a 4-hour limit." },
        { id: "c", label: "Testing is needed only when the report shows a failure", reason: "A clean report is exactly when people stop testing. This one hid a 9-hour restore." },
        { id: "d", label: "The law requires every backup to be restored monthly", reason: "There is no such law here. You test because untested recovery fails when needed." },
      ],
      answer: "b",
    },
  ],
  deliverable: {
    title: "Halverby Vets: ready for the bad day",
    subtitle: "For the senior vet \u00b7 practice exercise \u00b7 Cyber Pro Module 19 Extension",
    fileName: "halverby-resilience-plan",
    heading: "A one-page resilience plan, written by you",
    tables: [
      { from: "copies", heading: "Our five copies, and what each survives" },
      { from: "targets", heading: "Recovery targets, system by system" },
    ],
    opening: "write",
    topCheck: "top",
    topNote: {
      met: "Your opening names the same top single point as the model answer: the one back-office server.",
      missed: "The model answer leads with the single back-office server, which stops appointments, records and bills: compare your opening with it.",
    },
    notes: [
      "The USB drive and the cloud backup are the copies that survive ransomware: one offline, one that cannot be changed.",
      "A second person learns to restore before the practice manager goes away.",
      "We restore for real again once these fixes are in, and after any big change, and measure it against these targets.",
    ],
  },
  doneLine: "It is another piece of evidence for the portfolio you assemble in Module 21.",
};

export default module19Extension;
