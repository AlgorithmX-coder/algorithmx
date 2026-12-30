import type { EvidenceDoc, ExtensionDef, LogLine } from "./types";

/* Module 11 Extension: "What the Machine Kept".
 *
 * Same topic as Module 11, Digital Forensics: reading a log for the
 * compromise, finding the implant in a process list, building a timeline,
 * indicators of compromise, careful attribution, and preserving evidence
 * with a chain of custody. Nothing new is taught. In Module 11 each stage
 * was set up for the learner; here they run the whole investigation on
 * copies, choose indicators that would not fire on an ordinary day, keep
 * the account owner from being blamed, and stop evidence being destroyed.
 * Quarry Lane Makerspace is made up, on .range hosts and documentation
 * addresses.
 *
 * Fact table (every part is written from this; nothing relies on anything
 * the learner cannot see on screen at that moment):
 *   Client: Quarry Lane Makerspace. Contact: Ottilie Vance, Space Manager.
 *     Volunteer IT: Declan. Teammate: Mira. Chidi Ndiaye, a volunteer host,
 *     owns the account c.ndiaye and signs in from the studio desk, 10.8.0.14.
 *   Scope (Ottilie's email): Declan's fingerprinted copies only (log,
 *     process list, disk); check the fingerprints before and after; change
 *     nothing; do not touch the live portal, bookings.quarrylane.range; do
 *     not contact or scan any address found. Card payments go through
 *     PayDock: the portal never stores card numbers.
 *   Declan: copied the process list Tue 08:12, took the server offline at
 *     08:15, then copied the log and disk.
 *   The log (10 lines, 5 attack lines, all from 198.51.100.77):
 *     Mon 18:42:10 c.ndiaye in from 10.8.0.14; Mon 21:05:33 c.ndiaye out;
 *     Tue 02:11:40 40 failed sign-ins for c.ndiaye in 90 seconds (guessing);
 *     Tue 02:13:12 sign-in OK as c.ndiaye (the way in);
 *     Tue 02:13:40 members list opened; Tue 02:14:05 members.csv exported,
 *     1,240 rows (names, emails, phone numbers, membership type);
 *     Tue 02:15:30 plugin qs-helper.zip uploaded (after the way in);
 *     Tue 03:00:00 nightly backup from 10.8.0.2, as every night;
 *     Tue 07:52:18 c.ndiaye in from 10.8.0.14 (Chidi opening up);
 *     Tue 08:10:31 declan in from 10.8.0.20 (Declan looking).
 *   Process list: system services all started Sun 04:00 from system
 *     folders; PID 4471 /tmp/.qs -d, user www, started Tue 02:15:31, one
 *     second after the upload: the implant.
 *   Indicators: 198.51.100.77, /tmp/.qs, qs-helper.zip. Not indicators:
 *     any c.ndiaye sign-in, the 03:00 backup, any www process, any /tmp file.
 *   What to do now ends with the people affected: tell the 1,240 members, and
 *     check whether it must be reported to the ICO within 72 hours.
 *   Nothing in the copies names who is behind 198.51.100.77. */

const LOG: LogLine[] = [
  { time: "Mon 18:42:10", text: "c.ndiaye · sign-in OK · from 10.8.0.14 (studio desk)", note: "Chidi starting his evening shift at the studio desk, as he does every week." },
  { time: "Mon 21:05:33", text: "c.ndiaye · signed out · from 10.8.0.14 (studio desk)", note: "Chidi going home. Ordinary." },
  {
    time: "Tue 02:11:40",
    text: "c.ndiaye · 40 failed sign-ins in 90 seconds · from 198.51.100.77",
    rule: "Guessing",
    note: "Forty wrong passwords in a minute and a half, from an address outside the club, in the middle of the night. Someone guessing, not Chidi mistyping.",
    clue: "Look at how many tries, how fast, and from where.",
  },
  {
    time: "Tue 02:13:12",
    text: "c.ndiaye · sign-in OK · from 198.51.100.77",
    rule: "The way in",
    note: "The same outside address, straight after the failures, now signed in. A guess worked: this is the compromise.",
    clue: "Compare the address with the line just before, and ask what changed.",
  },
  {
    time: "Tue 02:13:40",
    text: "c.ndiaye · opened /admin/members (members list) · from 198.51.100.77",
    rule: "After the way in",
    note: "Once in, the attacker went straight for the members list.",
    clue: "Check which address did this, and what it had just done.",
  },
  {
    time: "Tue 02:14:05",
    text: "c.ndiaye · exported members.csv, 1,240 rows (names, emails, phone numbers, membership type) · from 198.51.100.77",
    rule: "After the way in",
    note: "Every member's details, taken in one export. No card numbers: the portal never stores them.",
    clue: "Check which address did this, and what it had just done.",
  },
  {
    time: "Tue 02:15:30",
    text: "c.ndiaye · uploaded plugin qs-helper.zip to /admin/plugins · from 198.51.100.77",
    rule: "After the way in",
    note: "A plugin runs code on the server. Uploading one is how an attacker leaves a way back in.",
    clue: "Check which address did this, and what it had just done.",
  },
  { time: "Tue 03:00:00", text: "backup · nightly backup ran · from 10.8.0.2 (backup server), as every night", note: "The club's own backup server, at the same time every night. Coming after the attack does not make it part of it." },
  { time: "Tue 07:52:18", text: "c.ndiaye · sign-in OK · from 10.8.0.14 (studio desk)", note: "Chidi opening up for the morning, from the studio desk as usual. Same account, different person from the one at 02:13." },
  { time: "Tue 08:10:31", text: "declan · sign-in OK · from 10.8.0.20 (office laptop)", note: "Declan looking into why the portal was slow, just before he copied the process list." },
];

const LOG_DOC: EvidenceDoc = {
  tag: "LOG",
  via: "Declan's fingerprinted copy of the portal log",
  title: "bookings.quarrylane.range sign-in and admin log",
  lines: LOG.map((l) => `${l.time} · ${l.text}`),
};

const PROCESS_DOC: EvidenceDoc = {
  tag: "PROCESSES",
  via: "Declan's fingerprinted copy, taken Tue 08:12 before the server went offline",
  title: "Running programs on the portal server",
  lines: [
    "PID · program · user · started",
    "1 · /sbin/init · root · Sun 04:00:02",
    "612 · /usr/sbin/sshd · root · Sun 04:00:05",
    "880 · /usr/sbin/nginx · www · Sun 04:00:06",
    "1032 · /usr/sbin/postgres · postgres · Sun 04:00:06",
    "1101 · /usr/sbin/cron · root · Sun 04:00:07",
    "2210 · /usr/sbin/php-fpm · www · Sun 04:00:08",
    "4471 · /tmp/.qs -d · www · Tue 02:15:31",
  ],
};

export const EXT11: ExtensionDef = {
  moduleNo: 11,
  title: "What the Machine Kept",
  minutes: 40,
  pitch: "A harder job on the digital forensics you just learned.",
  solidify: "Run a whole investigation on copies: read the log for the way in, find what was left running, build the timeline, choose indicators that point only at the attack, keep the blame where the evidence puts it, and write the finding.",
  topics: "logs, process lists, timelines, indicators of compromise, attribution, preserving evidence",
  client: "Quarry Lane Makerspace",
  target: "Declan's fingerprinted copies of bookings.quarrylane.range (log, process list, disk)",
  brief:
    "In Module 11 each stage of the investigation was set up for you. This time you run it. Quarry Lane Makerspace's booking portal crawled overnight, and Declan, who looks after its computers, found a file he did not recognise. He took the server offline and sent you fingerprinted copies of its log, its list of running programs and its disk. Find how they got in and what they left running, build the timeline, list the indicators of compromise Declan can check the club's other computers for, and write the finding for Ottilie without blaming the wrong person.",
  briefTerm: {
    term: "indicators of compromise",
    definition: "The tell-tale signs an attack leaves behind, such as an address, a file name or a program, that you can check other machines for. A good one points at the attack and nothing else.",
  },
  source: {
    from: "From: Ottilie Vance, Space Manager, Quarry Lane Makerspace",
    body: "On Tuesday morning our members' booking portal, bookings.quarrylane.range, was crawling, and Declan, our volunteer IT, found a file on the server he did not recognise. At 08:12 he copied the list of running programs, then took the server offline at 08:15 and copied its log and its disk. He has fingerprinted each copy and sent them to you. Please work only on those copies, check the fingerprints before and after, and change nothing on them. Do not touch the live portal, and do not contact or scan any address you find. Card payments go through PayDock, so the portal never stores card numbers. Tell me what happened, what was taken, and what Declan should do next.",
  },
  stages: [
    {
      title: "Read the log",
      minutes: 8,
      summary: "Read the portal's log from Monday evening to Tuesday morning, flag every attack line and say which stage it belongs to, then answer Mira.",
      goal: "Stage 1 · Read the log. The portal's log from Monday evening to Tuesday morning, from Declan's copy. Flag every line that is part of the attack and say which stage it belongs to. Then answer Mira.",
      parts: [
        {
          kind: "log",
          id: "portal",
          title: "Portal log, Monday evening to Tuesday morning",
          file: "portal-auth.log · Declan's fingerprinted copy",
          window: "Mon 18:00 to Tue 08:15",
          rules: ["Guessing", "The way in", "After the way in"],
          terms: { rule: "stage of the attack", ruleLabel: "stage of the attack:", slips: "attack lines", source: "the log" },
          lines: LOG,
          hints: [
            "Look for a burst of failures from one address, then follow what that same address did next. The club's own addresses (10.8.0.x) going about their usual business are not the attack.",
            "Five lines are the attack, all from 198.51.100.77: the 40 failed tries (guessing), the sign-in that worked (the way in), then the members list, the export and the plugin upload (after the way in).",
          ],
          solved: "Five attack lines in a few minutes, all from one outside address, and five lines of the club's ordinary night and morning.",
        },
        {
          kind: "pick",
          id: "backup",
          title: "Mira's question",
          prompt: "Mira says: \"Look, the backup at 03:00 came from inside the network, straight after the break-in. That must be the attacker moving deeper in. Flag it.\" What do you tell Mira?",
          options: [
            { text: "Agreed: anything soon after a break-in is part of it", reason: "Coming next in time is not the same as being caused by it. Check what the line itself says." },
            {
              text: "Not on this evidence. It is the club's own backup server, 10.8.0.2, at the same time it runs every night. Coming after the attack does not make it part of it",
              correct: true,
              reason: "A timeline orders events; it does not join them. Only evidence does that.",
            },
            { text: "Agreed: an inside address doing anything at night is suspicious", reason: "The backup is meant to run at night from inside. The line says it runs every night." },
          ],
          hints: [
            "Read the 03:00 line again: which machine is it, and how often does it run?",
            "It is the backup server, running as it does every night. Nothing links it to 198.51.100.77.",
          ],
        },
      ],
    },
    {
      title: "Find what it left",
      minutes: 9,
      summary: "Find the program the attacker left running, then choose the indicators of compromise Declan can check the club's other computers for.",
      goal: "Stage 2 · Find what it left. Read the list of running programs Declan copied before the server went offline, and find the attacker's. Then choose the signs Declan can look for on the club's other computers.",
      parts: [
        {
          kind: "pick",
          id: "implant",
          title: "What did it leave running?",
          prompt: "Declan copied the list of running programs at 08:12, before he took the server offline. Which one is the attacker's?",
          docs: [PROCESS_DOC],
          options: [
            { text: "PID 880, /usr/sbin/nginx: the web server the attacker came in through", reason: "nginx started with the server on Sunday and lives where system programs live. Coming in through the website does not make the web server the attacker's." },
            { text: "PID 1032, /usr/sbin/postgres: it holds the members list that was exported", reason: "The database started with everything else on Sunday. The members list was read through the portal, not by replacing the database." },
            {
              text: "PID 4471, /tmp/.qs -d: a hidden name, running from /tmp as the web server's user, started Tue 02:15:31, one second after the plugin upload",
              correct: true,
              reason: "A hidden name, a temp folder and a start time one second after the upload: the implant.",
            },
          ],
          hints: [
            "Real services live in system folders with clear names, and started when the server did. Look for the program that is odd on all three.",
            "One program runs from /tmp with a hidden name (it starts with a dot) and started early on Tuesday, not Sunday. Compare its start time with the plugin upload in the log.",
          ],
        },
        {
          kind: "pickAll",
          id: "iocs",
          title: "Indicators of compromise",
          prompt: "Mira has drafted seven signs for Declan to check the club's other computers for. Both copies are above them. Pick every one that is a real sign of this attack and would not go off on an ordinary day.",
          docs: [LOG_DOC, PROCESS_DOC],
          options: [
            { text: "Any sign-in from 198.51.100.77", correct: true, reason: "The address every attack line came from, and no ordinary one." },
            { text: "Any sign-in by c.ndiaye", reason: "Chidi signs in every day. It would go off constantly and bury the real signs. The account was the victim, not the sign." },
            { text: "A file or program at /tmp/.qs", correct: true, reason: "The implant's own name and place." },
            { text: "The nightly backup from 10.8.0.2", reason: "It runs every night. It is not part of the attack." },
            { text: "A plugin called qs-helper.zip", correct: true, reason: "What the attacker uploaded to leave a way back in." },
            { text: "Any program run by the www user", reason: "nginx and php-fpm run as www all the time. The hidden name is the sign, not the user." },
            { text: "Any file in /tmp", reason: "/tmp is full of ordinary temporary files. The hidden name .qs is the sign." },
          ],
          hints: [
            "A good indicator points at the attack and nothing else. Ask of each one: would it also go off on an ordinary day at the club?",
            "Three are real: the outside address, the hidden program at /tmp/.qs and the plugin qs-helper.zip. Chidi signs in every day, the backup runs every night, the web server always runs as www, and /tmp is full of ordinary files.",
          ],
        },
      ],
    },
    {
      title: "Build the timeline",
      minutes: 8,
      summary: "Put the night's six events in order by working out what each one needed first, then stop Declan destroying the evidence.",
      goal: "Stage 3 · Build the timeline. Put the night's events in the order they happened, by working out what each one needed first. Then answer Declan before he cleans up.",
      parts: [
        {
          kind: "order",
          id: "timeline",
          title: "The night, in order",
          prompt: "Ottilie wants the night in order. Put the six events in the order they happened, first at the top. Work it out from what each one needed before it could happen: the log's times come back when your order is right.",
          cards: [
            { text: "From the members list, the attacker exports every member's details", step: 3, tag: "02:14:05 · takes the data" },
            { text: "Someone at 198.51.100.77 tries password after password for c.ndiaye", step: 0, tag: "02:11:40 · guessing" },
            { text: "A hidden program, /tmp/.qs, starts running as the web server's user", step: 5, tag: "02:15:31 · the implant runs" },
            { text: "Now signed in, the attacker opens the members list", step: 2, tag: "02:13:40 · looks around" },
            { text: "With the details already taken, the attacker uploads a plugin, qs-helper.zip", step: 4, tag: "02:15:30 · leaves a way back" },
            { text: "One guess works, and the attacker is signed in as c.ndiaye", step: 1, tag: "02:13:12 · the way in" },
          ],
          hints: [
            "Ask of each event what had to come first. Nobody can open the members list before they are in, and something had to put the hidden program there.",
            "It starts with the guessing and ends with the hidden program, one second after the plugin. In between, a guess had to work before the list could be opened, and the list had to be open before it could be exported.",
          ],
          solved: "From the first guess to a program left running, in a few minutes in the middle of the night, and each step explains the next.",
        },
        {
          kind: "pick",
          id: "cleanup",
          title: "Declan's plan",
          prompt: "Declan says: \"Right, I will delete /tmp/.qs and the plugin from the server now, restart it and have the portal back up by lunchtime.\" What do you tell Declan?",
          options: [
            { text: "Go ahead: the sooner it is gone the better", reason: "Deleting it destroys the evidence, and the way in is still open: c.ndiaye's password still works for whoever guessed it." },
            {
              text: "Not yet. Keep the server offline, copy and fingerprint /tmp/.qs and the plugin first and note who handled them and when, then remove them, reset c.ndiaye's password, and only then bring the portal back",
              correct: true,
              reason: "Preserve first, then clean up, then close the way in before anything comes back online.",
            },
            { text: "Restart it first to stop the program, then copy whatever is left", reason: "A restart ends the running program and loses whatever only existed while it ran. Copy first." },
          ],
          hints: [
            "Ask what would be lost if the file vanished now, and whether the way in would still be open afterwards.",
            "Copy and fingerprint first and record who handled it, then remove it, and close the way in by resetting c.ndiaye's password before the portal comes back.",
          ],
        },
      ],
    },
    {
      title: "Write the finding",
      minutes: 7,
      summary: "Write the finding for Ottilie: what happened, who the evidence points to, what was taken, what to look for, what to do now, and how the work was done.",
      goal: "Stage 4 · Write the finding. Build the finding for Ottilie from six slots, one choice each: what happened, who it points to, what was taken, what to look for, what to do now, and how the work was done.",
      parts: [
        {
          kind: "compose",
          id: "finding",
          title: "The finding",
          prompt: "Pick one sentence for each slot. The finding builds as you go. Ottilie's scope, from her email: Declan's fingerprinted copies only, nothing changed on them, the live portal left alone, and no address contacted or scanned.",
          to: "Ottilie Vance, Space Manager, Quarry Lane Makerspace",
          subject: "Finding: what happened to the booking portal early on Tuesday",
          greeting: "Hi Ottilie,",
          signoff: "Lead operator, {callsign}",
          slots: [
            {
              label: "What happened",
              options: [
                { text: "On Tuesday a hacker group broke in and took everything on the server: the members list, the club's emails and every file it has ever stored. They were inside for a long time before anybody noticed, and they left a hidden program, /tmp/.qs, behind them.", reason: "The copies show one address, one account and one export. Say exactly that." },
                { text: "Chidi Ndiaye let an attacker into the portal.", reason: "His account was used; nothing shows he did anything. The guesses came from outside the club." },
                {
                  text: "On Tuesday between 02:11 and 02:16, someone at 198.51.100.77 guessed the password of the volunteer account c.ndiaye after 40 tries, signed in, opened the members list, exported it, and uploaded a plugin that started a hidden program, /tmp/.qs.",
                  correct: true,
                  reason: "The timeline, in order, with the evidence for each step.",
                },
              ],
            },
            {
              label: "Who it points to",
              options: [
                {
                  text: "The account used was c.ndiaye, but the evidence points away from Chidi: the guesses came from 198.51.100.77, outside the club, while his own sign-ins come from the studio desk, 10.8.0.14. The copies cannot say who is behind that address.",
                  correct: true,
                  reason: "Careful attribution: the account, the address, and what the evidence cannot say.",
                },
                { text: "The attacker was Chidi, because his account did everything: c.ndiaye signed in at night, opened the members list, exported it and uploaded the plugin. Nobody else's account was used, so nobody else needs looking at, and the club should speak to him today.", reason: "An account is only a name the attacker used. Follow all the evidence, not just the account." },
                { text: "The attack came from a well-known criminal gang: 198.51.100.77 is outside the club, a hidden program was left behind, and the members list was taken to be sold. That is how these gangs work, so the police will already know who is behind that address.", reason: "Nothing in the copies names anyone behind the address." },
              ],
            },
            {
              label: "What was taken",
              options: [
                { text: "(Leave it out: Ottilie only needs to know it is fixed.)", leaveOut: true, reason: "Ottilie has to tell 1,240 members what was taken, so she needs to know exactly what it was." },
                {
                  text: "The export held 1,240 members' names, emails, phone numbers and membership types. It held no card numbers: payments go through PayDock, and the portal never stores them.",
                  correct: true,
                  reason: "Exactly what the export held, and what it could not have held.",
                },
                { text: "Members' card numbers were taken, together with the names, emails and phone numbers of all 1,240 members. Each of them should ring their bank and cancel their card today, before it is used.", reason: "The portal never stores card numbers. Payments go through PayDock." },
              ],
            },
            {
              label: "What to look for",
              options: [
                {
                  text: "Declan can check the club's other computers for these signs: any sign-in from 198.51.100.77, a file or program at /tmp/.qs, and a plugin called qs-helper.zip.",
                  correct: true,
                  reason: "Indicators that point at this attack and nothing else.",
                },
                { text: "Declan should check every computer in the club for any sign-in by c.ndiaye, at any time of day, and treat each one he finds as the attacker coming back, even on the studio desk.", reason: "Chidi signs in every day. That would bury the real signs." },
                { text: "Declan should check every file in /tmp on every computer in the club, and delete anything that he does not know by name, because that is the folder the attacker's program was kept in.", reason: "/tmp is full of ordinary files. Look for the hidden name, .qs." },
              ],
            },
            {
              label: "What to do now",
              options: [
                { text: "Delete the plugin and /tmp/.qs, restart the server and put the portal back online today, so that members can book again as soon as possible. The program will be gone and the server will be quick again, so there is nothing to tell the 1,240 members, nothing to report to anybody, and no need to change c.ndiaye's password.", reason: "That destroys the evidence, leaves the guessed password working, and keeps the people affected in the dark." },
                { text: "(Leave it out: Declan has it in hand.)", leaveOut: true, reason: "Declan was about to delete the evidence and restart the portal. The order of the clean-up matters." },
                {
                  text: "Keep the server offline until the plugin and /tmp/.qs are copied and fingerprinted, then remove them, reset c.ndiaye's password and limit failed sign-ins. Tell the 1,240 members what was taken, and check today whether it must be reported to the ICO within 72 hours.",
                  correct: true,
                  reason: "Preserve, clean up, close the way in, tell the people affected, and check the reporting duty. The ICO is the UK's data protection regulator: a breach of personal details must reach it within 72 hours of being found, unless it is unlikely to put people at risk.",
                },
              ],
            },
            {
              label: "How the work was done",
              options: [
                { text: "We worked on Declan's fingerprinted copies, and also scanned 198.51.100.77 to see who runs it and whether the attacker was still there. We changed nothing on the live portal, and it was only a quick scan.", reason: "Ottilie ruled that out, and it never happened." },
                {
                  text: "We worked only on Declan's fingerprinted copies, checked the fingerprints matched before and after, changed nothing, and did not touch the live portal or contact any address.",
                  correct: true,
                  reason: "What was done, inside Ottilie's scope, and proof the evidence is unchanged.",
                },
                { text: "We tidied up the server while we were looking at it.", reason: "Ottilie asked for nothing to be changed, and you only had copies." },
              ],
            },
          ],
          hints: [
            "Ottilie needs the night in order with the evidence for it, who it points to and what it cannot say, what was taken, the clean-up in the right order, and who has to be told. Never blame a person the evidence does not point to.",
            "In each slot pick the line that sticks to the copies: the timeline, the account versus the address, the export without card numbers, the address, file and plugin to look for, preserve then clean up then who to tell, and the copies left unchanged.",
          ],
          solved: "That is a finding Ottilie can act on and Chidi can read without being blamed for something he did not do.",
        },
      ],
    },
  ],
  reflection: [
    {
      q: "You put the night's events in order before writing the finding. Why does the timeline matter?",
      idea: "Timeline",
      options: [
        {
          text: "It turns separate clues into one story: how they got in, what they did and what they left, in order, so each event explains the next and the fix closes the real way in.",
          correct: true,
          reason: "Right. The timeline shows the guessed password came first, so resetting it is part of the fix.",
        },
        { text: "Because the client likes to see times.", reason: "The order is the point, not the times for their own sake." },
        { text: "Because the latest event is always the most important.", reason: "The way in came first, and it matters most for the fix." },
        { text: "Because the first line in a log is always the attacker.", reason: "Here the first line was Chidi starting his shift." },
      ],
    },
    {
      q: "Why was 'any sign-in by c.ndiaye' left off the list of indicators of compromise?",
      idea: "Indicators of compromise",
      options: [
        { text: "Because Chidi is a trusted volunteer.", reason: "Trust is not the reason. It would go off every day." },
        { text: "Because account names cannot be checked on other computers.", reason: "They can. It just would not tell the attack apart from an ordinary day." },
        {
          text: "Chidi signs in every day, so it would go off on ordinary days and bury the real signs. A good indicator points at the attack and nothing else: the address, the file, the plugin.",
          correct: true,
          reason: "Right. Indicators have to separate the attack from normal life.",
        },
        { text: "Because the attacker will never use that account again.", reason: "Nobody can know that. The point is that it fires on ordinary days." },
      ],
    },
    {
      q: "The log showed a plugin upload. What did the list of running programs add that the log could not?",
      idea: "Artifacts beyond the logs",
      options: [
        { text: "The attacker's name.", reason: "No copy names the attacker." },
        { text: "The members' details that were exported.", reason: "That was in the log. The process list showed something else." },
        { text: "Nothing: the log already showed everything.", reason: "The log never showed a program running from /tmp." },
        {
          text: "What was still running: a hidden program from /tmp, started one second after the upload. The log records what happened through the portal; the machine itself keeps other traces.",
          correct: true,
          reason: "Right. Logs, processes and files each tell part of the story.",
        },
      ],
    },
    {
      q: "Every attack line says c.ndiaye. Why does the finding not blame Chidi?",
      idea: "Attribution",
      options: [
        { text: "Because volunteers cannot be blamed.", reason: "Anyone can be, if the evidence points to them. Here it does not." },
        {
          text: "The account is only the name the attacker used. The guesses came from 198.51.100.77, outside the club, while Chidi's own sign-ins come from the studio desk. Attribution follows all the evidence, not just the account name.",
          correct: true,
          reason: "Right. Trails can mislead, so check them against each other.",
        },
        { text: "Because the log does not show the account name.", reason: "It does, on every line. That is exactly why care is needed." },
        { text: "Because the attacker's address proves who they are.", reason: "An address does not name a person. The copies cannot say who is behind it." },
      ],
    },
    {
      q: "Why must the hidden program be copied and fingerprinted before Declan deletes it?",
      idea: "Preserve the evidence",
      options: [
        { text: "So it can be run again later to see what it does.", reason: "Running it is not the job. Keeping it unchanged is." },
        { text: "Because deleting files is against the rules.", reason: "It will be deleted. The order is what matters." },
        {
          text: "Once it is deleted it is gone. A fingerprinted copy, with a note of who handled it and when, shows it was never changed, so the finding still stands if anyone checks.",
          correct: true,
          reason: "Right. Preserve first, keep the chain of custody, then clean up.",
        },
        { text: "Because the fingerprint shows who wrote it.", reason: "A fingerprint proves a copy is unchanged. It says nothing about who made the file." },
      ],
    },
  ],
  debrief: {
    flag: "flag{the_log_remembers}",
    summary:
      "You read the portal log for the guessing, the way in and what followed, found the hidden program from /tmp in the list of running programs, built the night's timeline, chose indicators that point only at the attack, stopped the evidence being deleted, and gave Ottilie a finding that does not blame Chidi for something the evidence shows he did not do.",
    talk: [
      "The log said c.ndiaye did everything, yet Chidi was at home. Where else might an account name point at the wrong person?",
      "Declan copied the list of running programs before he switched the server off. What would have been lost if he had done it the other way round?",
      "Ottilie has to tell 1,240 members their details were taken. What should that message say, and what should it leave out?",
    ],
  },
  // The log's lines are already in time order, so they stay off the timeline stage.
  recap: { title: "What you have found so far", stage: [0, 1, 2], skip: [{ stage: 0, on: 2 }] },
};
