import type { EvidenceDoc, ExtensionDef, LogLine } from "./types";

/* Module 12 Extension: "The Boathouse Alarm".
 *
 * Same topic as Module 12, Incident Response: triage the real incident out
 * of the noise, contain first without destroying evidence, the lifecycle in
 * order (contain, eradicate, recover, lessons learned), recover only from a
 * known-clean backup, keep the logs, and prepare so the next one is calm.
 * Nothing new is taught. In Module 12 each call was set up one at a time;
 * here the learner runs a whole live morning: sorts a mixed queue, makes
 * the first call, audits what the team actually did in the next half hour,
 * picks the backup, and writes the incident report, owning up to the
 * team's own slips. Esterwick Rowing Club is made up, on .range hosts and
 * documentation addresses.
 *
 * Fact table (every part is written from this; nothing relies on anything
 * the learner cannot see on screen at that moment):
 *   Client: Esterwick Rowing Club. Contact: Harriet Mbeki, Club Secretary.
 *     Volunteer IT: Rhys. Teammate: Priya.
 *   The portal: members.esterwickrowing.range, 1,860 members. boatman is a
 *     shared admin account the boathouse volunteers all use.
 *   Harriet's email: you lead the response; Rhys can block addresses, end
 *     sessions, take the portal offline and restore backups, on your call;
 *     keep every log, wipe or delete nothing without asking her; do not go
 *     after whoever is doing this, no scanning or contacting their address;
 *     regatta entries are taken by RegattaHub on its own site, which is
 *     RegattaHub's, so leave it alone; Rhys set up some accounts for the
 *     regatta volunteers on Friday afternoon and cannot remember all their
 *     names.
 *   The queue, Saturday (8 alerts):
 *     real: 06:12 to 06:38 35 failed sign-ins for boatman from 198.51.100.23,
 *       then a success at 06:38; 06:40 boatman, from 198.51.100.23, made a
 *       new admin account support2; 06:41 boatman, from 198.51.100.23,
 *       exporting the members list now, 1,100 of 1,860 rows so far.
 *     noise: 06:30 antivirus on the boathouse laptop quarantined the test
 *       file Rhys downloaded to check it works; 01:00 nightly backup OK;
 *       06:05 a member mistyped her password twice, then signed in; spam
 *       filter held 140 emails overnight.
 *     ask Rhys: Fri 17:02 new admin account regatta-desk, made from the
 *       clubhouse office PC.
 *   What the team did (12 lines, 4 slips):
 *     06:45 Rhys blocked 198.51.100.23 (your call); 06:46 ended boatman's
 *     session, export stopped at 1,410 of 1,860 rows; 06:48 Rhys DELETED
 *     the portal's access log (destroys evidence); 06:50 took the portal
 *     OFFLINE on your call; 06:52 copied the sign-in
 *     and admin logs to the evidence drive, noting who and when; 06:55
 *     EMPTIED the portal's temp folder to tidy up (destroys evidence);
 *     06:57 Rhys answers your stage 1 question: regatta-desk is his, made on
 *     Friday for the regatta volunteers, so it stays; 07:00 Rhys TRIED the boatman password on RegattaHub's site (outside
 *     Harriet's rules); 07:04 extra backup "just in case"; 07:08 Harriet
 *     told the committee the portal is down (true then); 07:10 portal
 *     BACK ONLINE with the boatman password and support2 unchanged
 *     (recovers too soon); 07:15 portal offline again on your advice.
 *   The exported rows held names, email addresses, phone numbers and
 *     emergency contacts.
 *     The report says so: tell those 1,410 members, and check whether it
 *     must be reported to the ICO within 72 hours.
 *   Backups: Fri 01:00, Sat 01:00 (the newest from before the first guess
 *     at 06:12), Sat 07:04 (after support2 was made).
 *   The rest of the plan, in order: contain (done); eradicate (reset
 *     boatman, delete support2, limit wrong guesses); recover (restore Sat
 *     01:00, which is older than those changes, so reset boatman and limit
 *     wrong guesses AGAIN, go online, watch the logs); lessons learned.
 *   Lessons: own admin account per volunteer instead of the shared boatman
 *     login; two-step sign-in for admin accounts; a limit on wrong guesses;
 *     write the steps into an incident plan and rehearse it. */

const RESPONSE_LOG: LogLine[] = [
  { time: "Sat 06:45", text: "Rhys · blocked 198.51.100.23 at the firewall, on your call", note: "Containment: the attacker's address can no longer reach the portal. The right first move." },
  { time: "Sat 06:46", text: "Rhys · ended boatman's live session · the export stopped at 1,410 of 1,860 rows", note: "The live session is gone and the export with it. Contain first, as you asked." },
  {
    time: "Sat 06:48",
    text: "Rhys · deleted the portal's access log: \"it is full of the attacker's junk\"",
    rule: "Destroys evidence",
    note: "That junk was the record of what the attacker did. Harriet said to keep every log and delete nothing without asking.",
    clue: "Ask what that log held, and what Harriet's email says about logs.",
  },
  { time: "Sat 06:50", text: "Rhys · took the portal offline, on your call", note: "Nobody can use the guessed password or support2 while the way in is still open. Taking it offline deletes nothing." },
  { time: "Sat 06:52", text: "Rhys · copied the sign-in log and the admin log to the evidence drive, noting who copied them and when", note: "Preserving the evidence, with a note of who handled it and when. Exactly right." },
  {
    time: "Sat 06:55",
    text: "Rhys · emptied the portal's temp folder \"to tidy up\"",
    rule: "Destroys evidence",
    note: "Anything the attacker left on the server could have been there. Tidying comes after the evidence is copied, never before.",
    clue: "Ask whether anything in that folder had been copied first.",
  },
  { time: "Sat 06:57", text: "Rhys · answered your question: regatta-desk is his, made on Friday afternoon for the regatta volunteers", note: "Not the attacker's, so it can stay. You asked before treating it as either, and only support2 has to go." },
  {
    time: "Sat 07:00",
    text: "Rhys · tried the boatman password on RegattaHub's site, to see if it works there too",
    rule: "Outside Harriet's rules",
    note: "RegattaHub's site is RegattaHub's, not the club's. Harriet said to leave it alone.",
    clue: "Ask whose site this is, and what Harriet's email says about it.",
  },
  { time: "Sat 07:04", text: "Rhys · ran an extra backup of the portal \"just in case\"", note: "Running a backup harms nothing. Which backup to restore from is a separate question." },
  { time: "Sat 07:08", text: "Harriet · told the committee the portal is down while the team works on it", note: "True at the time: the portal had been offline since 06:50. Keeping the club informed is ordinary and sensible." },
  {
    time: "Sat 07:10",
    text: "Rhys · put the portal back online so members could enter the regatta, with the boatman password and support2 still as they were",
    rule: "Recovers too soon",
    note: "The guessed password still worked and the attacker's own account was still there. Recovering before eradicating opens the door again.",
    clue: "Check what had and had not been fixed by this time.",
  },
  { time: "Sat 07:15", text: "Rhys · took the portal offline again, on your advice", note: "Back to a safe state until the way in is closed." },
];

const BACKUPS: EvidenceDoc = {
  tag: "BACKUPS",
  via: "Rhys's backup server",
  title: "Backups of members.esterwickrowing.range",
  lines: [
    "Fri 01:00 · nightly · complete",
    "Sat 01:00 · nightly · complete",
    "Sat 07:04 · extra, run by Rhys · complete",
  ],
};

export const EXT12: ExtensionDef = {
  moduleNo: 12,
  title: "The Boathouse Alarm",
  minutes: 40,
  pitch: "A harder job on the incident response you just learned.",
  solidify: "Run a whole live morning: sort the real incident out of a noisy queue, make the containment call, check what the team actually did, choose the clean backup, plan the rest of the response in order, and write the incident report.",
  topics: "triage, containment, keeping the evidence, the response lifecycle, clean backups, lessons learned",
  client: "Esterwick Rowing Club",
  target: "members.esterwickrowing.range, the members' portal, during a live incident",
  brief:
    "In Module 12 each call was set up for you one at a time. This time it is a whole morning. Esterwick Rowing Club's alert screen lit up on Saturday while someone was inside its members' portal. You lead the response; Rhys, the club's volunteer IT, does the clicking on your call. Sort the real incident from the noise, make the containment call, check what the team did in the next half hour, choose the backup to restore from, plan the rest of the response in order, and write the incident report for Harriet, the Club Secretary.",
  briefTerm: {
    term: "containment",
    definition: "The first move against a live attack: stop the damage spreading, by blocking the attacker and ending their session, without destroying the evidence you will need later.",
  },
  source: {
    from: "From: Harriet Mbeki, Club Secretary, Esterwick Rowing Club",
    body: "Rhys's alert screen has lit up this morning and something is wrong with our members' portal, members.esterwickrowing.range. You are in charge of the response. Rhys can block addresses, end sessions, take the portal offline and restore backups, on your call. Keep every log, and wipe or delete nothing without asking me. Do not go after whoever is doing this: no scanning or contacting their address. Regatta entries are taken by RegattaHub on its own site, which is theirs, so leave it alone. One thing that may help: Rhys set up some accounts for the regatta volunteers on Friday afternoon, and he cannot remember all their names.",
  },
  stages: [
    {
      title: "Triage the queue",
      minutes: 8,
      summary: "Sort eight alerts into the real incident, noise, and the one that needs a question to Rhys, then answer Priya.",
      goal: "Stage 1 · Triage the queue. Eight alerts from Saturday morning. Sort each one: part of the real incident, noise, or one Rhys has to answer before you can tell. Then answer Priya.",
      parts: [
        {
          kind: "buckets",
          id: "queue",
          title: "Saturday's alert queue",
          prompt: "Eight alerts on Rhys's screen. Sort each one by what it shows. Harriet's email is beside the stage.",
          labels: { in: "Real incident", out: "Noise", ask: "Ask Rhys first" },
          items: [
            { label: "Sat 06:30 · Antivirus on the boathouse laptop quarantined the test file Rhys downloaded to check it works", bucket: "out", note: "The antivirus doing its job on Rhys's own harmless test file. Noise." },
            { label: "Sat 06:41 · boatman, from 198.51.100.23, is exporting the members list right now: 1,100 of 1,860 rows so far", bucket: "in", note: "Live harm, this minute, from an outside address. This is the incident." },
            { label: "Sat 01:00 · Nightly backup of the members' portal finished OK", bucket: "out", note: "Routine good news. A finished backup needs no response." },
            { label: "Fri 17:02 · New admin account regatta-desk, made from the clubhouse office PC", bucket: "ask", note: "Made from the club's own office on the afternoon Rhys set up regatta accounts. It may well be one of his, and only Rhys can say. Ask before you treat it as either." },
            { label: "Sat 06:12 to 06:38 · 35 failed sign-ins for boatman from 198.51.100.23, then a success at 06:38", bucket: "in", note: "Guessing from an outside address until a guess worked. This is how the incident started." },
            { label: "Sat 06:05 · A member mistyped her password twice, then signed in", bucket: "out", note: "Two typos and then the right password. Ordinary. Noise." },
            { label: "Sat 06:40 · boatman, from 198.51.100.23, made a new admin account, support2", bucket: "in", note: "The same outside address, two minutes after getting in, making itself a second way in. Part of the incident." },
            { label: "Sat 06:20 · Spam filter held 140 emails overnight", bucket: "out", note: "The filter doing its job. Noise." },
          ],
          hints: [
            "Ask of each alert: is it doing harm, or part of something that is? Follow the outside address, 198.51.100.23, and set aside the ordinary jobs. One alert came from inside the club on the afternoon Harriet mentions.",
            "Look for the address 198.51.100.23 in each alert. Of the ones without it, set aside anything Rhys would see on any Saturday. For anything left, compare its day and time with the last sentence of Harriet's email.",
          ],
          solved: "Three alerts from one outside address make one incident, four are noise, and one question goes to Rhys. His answer is in his notes in stage 2.",
        },
        {
          kind: "pick",
          id: "priya",
          title: "Priya's idea",
          prompt: "Priya says: \"Before we do anything, let's scan 198.51.100.23 back and find out who they are. Then we will know what we are dealing with.\" What do you tell Priya?",
          options: [
            { text: "Good idea, as long as the scan is a gentle, slow one that they are not likely to notice at all", reason: "Gentle or not, it is still going after them, and Harriet ruled that out. It also does nothing to stop the export." },
            { text: "Fine, but ask Rhys to run it from the club's own network, so that it looks official if anyone asks", reason: "Where it runs from changes nothing. Harriet said no scanning, and the export is still running." },
            {
              text: "No. Harriet ruled out scanning them, and a scan would not stop the export. Contain it first",
              correct: true,
              reason: "Going after the source is off limits, and it wastes the minutes that matter. Stop the harm.",
            },
          ],
          hints: [
            "Read Harriet's email again for what it says about the attacker's address. And ask what a scan would do about the export that is running right now.",
            "Check each answer against Harriet's line about whoever is doing this, whoever runs the scan and however quietly. Then ask which answer slows the export down.",
          ],
        },
      ],
    },
    {
      title: "Contain",
      minutes: 9,
      summary: "Make the first call while the export is running, then check what the team did in the next half hour against Harriet's rules.",
      goal: "Stage 2 · Contain. The export is still running. Make the first call. Then read what the team did between 06:45 and 07:15, and flag every slip.",
      parts: [
        {
          kind: "pick",
          id: "first",
          title: "The first call",
          prompt: "The export is still running and Rhys is waiting for your word. What is your first call?",
          options: [
            { text: "Pull the plug on the portal server and wipe it, so whatever they did is gone for good", reason: "Wiping destroys the evidence and causes an outage, and the guessed password would still work when it came back. Contain, do not wipe." },
            {
              text: "Block 198.51.100.23 and end boatman's live session, and keep every log as it is",
              correct: true,
              reason: "Containment: the harm stops this minute and the evidence is kept.",
            },
            { text: "Find out exactly how they got the password first, so the fix is the right one", reason: "Later. While you investigate, the export carries on. Stop the harm first, then work out why." },
            { text: "Email all 1,860 members now to warn them their details may have been taken", reason: "They may need telling, but not first. An email does not stop the export." },
          ],
          hints: [
            "Something is doing harm right now. Which move stops it this minute, and leaves you everything you need to work out the rest?",
            "Look at the alert for the export: which address and which account is it running from? Then check each answer against Harriet's rule about logs, and ask how many rows would leave while you did it.",
          ],
        },
        {
          kind: "log",
          id: "response",
          title: "What the team did, 06:45 to 07:15",
          file: "Rhys's response notes · kept as the morning went",
          window: "Sat 06:45 to 07:15",
          rules: ["Destroys evidence", "Outside Harriet's rules", "Recovers too soon"],
          terms: { rule: "slip", ruleLabel: "what went wrong:", slips: "slips", source: "Rhys's record" },
          lines: RESPONSE_LOG,
          hints: [
            "Hold each line against Harriet's email (keep every log, delete nothing without asking, leave RegattaHub alone) and against the order of a response: contain, then eradicate, then recover.",
            "Look at each line where something is deleted, emptied, tried or switched back on, and compare it with Harriet's email. For anything switched on, ask whether the way in had been closed by then.",
          ],
          solved: "Four slips in half an hour: two lots of evidence lost, a password tried on someone else's site, and the door opened again too soon. The containment itself was right.",
        },
      ],
    },
    {
      title: "Clean and recover",
      minutes: 8,
      summary: "Put the rest of the response in order, then choose the backup to restore the portal from.",
      goal: "Stage 3 · Clean and recover. The portal is offline again. Put the whole response in order, then choose which backup Rhys restores from.",
      parts: [
        {
          kind: "order",
          id: "plan",
          title: "The response, in order",
          prompt: "Harriet wants the whole response written down in the order it should run, first at the top. Put the five steps in order.",
          cards: [
            { text: "Restore the newest backup from before the break-in, reset boatman and limit wrong guesses again because the backup undoes both, then go online and watch the logs", step: 3, tag: "Recover" },
            { text: "Block 198.51.100.23 and end boatman's live session", step: 0, tag: "Contain" },
            { text: "Hold a review, and turn what you learned into changes", step: 4, tag: "Lessons learned" },
            { text: "Reset the boatman password, delete support2, and limit how many wrong guesses the portal accepts", step: 2, tag: "Eradicate" },
            { text: "Copy the logs to the evidence drive, noting who copied them and when", step: 1, tag: "Contain: keep the evidence" },
          ],
          hints: [
            "Stop the harm, keep the evidence, remove every way in, then restore, then learn. A backup brings back whatever was true when it was taken, the old password too, and nothing goes online while a way in is open.",
            "Ask which card stops something that is still happening, and which one saves something you could lose. Then ask of the rest: would doing this one early let the attacker straight back in? The backup card tells you what still has to be done after a restore.",
          ],
          solved: "Contain, keep the evidence, eradicate, recover, learn: the order that would have stopped the 07:10 slip.",
        },
        {
          kind: "pick",
          id: "backup",
          title: "Which backup?",
          prompt: "Rhys has three backups of the portal. The break-in times are in the recap above. Which one does he restore from?",
          docs: [BACKUPS],
          options: [
            { text: "Sat 07:04: it is the newest, so members lose the fewest regatta entries", reason: "It was taken after support2 was made at 06:40, so restoring it would bring the attacker's own account straight back." },
            { text: "Fri 01:00: the oldest backup is the safest one to trust after an attack", reason: "It is clean, but so is Saturday's 01:00, and that one keeps Friday's entries. Older is not cleaner." },
            {
              text: "Sat 01:00: the newest backup from before the first guess at 06:12",
              correct: true,
              reason: "Known clean, and it loses as little as possible. It is older than this morning's fixes, so it brings back the guessed boatman password and no limit on guesses: put both right again before the portal goes online.",
            },
          ],
          hints: [
            "A backup taken during or after the break-in can carry what the attacker left. Check each backup's time against when the guessing started and when support2 was made.",
            "Compare each backup's time with the first wrong guess in the recap. Could anything of the attacker's be inside it? If more than one is clean, think about what members would lose by going back further.",
          ],
        },
      ],
    },
    {
      title: "Close out",
      minutes: 7,
      summary: "Choose the lessons that would stop the same break-in working again, then write the incident report for Harriet.",
      goal: "Stage 4 · Close out. Choose the changes that would stop the same break-in working again. Then build the incident report for Harriet from six slots, one choice each.",
      parts: [
        {
          kind: "pickAll",
          id: "lessons",
          title: "Lessons learned",
          prompt: "Priya has drafted seven changes for the review. Pick every one that would stop this break-in working again, or make the next response calmer.",
          options: [
            { text: "Give each volunteer their own admin account, in place of the shared boatman login", correct: true, reason: "One shared password used by many people is easy to guess and hard to change. Their own accounts fix both." },
            { text: "Delete this morning's logs now that it is over", reason: "The logs are the evidence and the source of the lessons. Keep them." },
            { text: "Turn on two-step sign-in for every admin account", correct: true, reason: "A guessed password alone would no longer be enough to get in." },
            { text: "Buy cyber insurance, and treat that as the plan", reason: "Insurance may pay part of a bill later. It does nothing to stop or handle a break-in on the day." },
            { text: "Limit how many wrong guesses the portal accepts", correct: true, reason: "35 guesses in a row were allowed. A limit stops guessing." },
            { text: "Scan 198.51.100.23 every week to see if they come back", reason: "Going after the source is off limits, and Rhys has blocked it already." },
            { text: "Write this morning's steps into an incident plan, and rehearse it with a tabletop exercise", correct: true, reason: "Preparation is what turns the next one from a scramble into a drill." },
          ],
          hints: [
            "Ask of each: does it close the way they got in (a shared password, guessed 35 times), or make the next response faster? Or does it throw away evidence, go after the source, or only pay a bill?",
            "Go back over how they got in: one login shared by several people, and guess after guess allowed. Test each change against that. Then ask which ones would have helped the team at 06:45, and which break one of Harriet's rules.",
          ],
        },
        {
          kind: "compose",
          id: "report",
          title: "The incident report",
          prompt: "Pick one sentence for each slot. The report builds as you go. From Rhys's notes: he blocked 198.51.100.23 at 06:45 and ended the session at 06:46, when the export stopped at 1,410 of 1,860 rows. Harriet's rules, from her email: keep every log, delete nothing without asking, no scanning or contacting the attacker, and leave RegattaHub's site alone.",
          to: "Harriet Mbeki, Club Secretary, Esterwick Rowing Club",
          subject: "Incident report: the members' portal, Saturday morning",
          greeting: "Hi Harriet,",
          signoff: "Incident lead, {callsign}",
          slots: [
            {
              label: "What happened",
              options: [
                { text: "A criminal gang broke into the club's systems on Saturday and took everything they could find: the members list, the accounts and the club's own papers. They had planned it for weeks, and they chose a Saturday because they knew that everybody would be busy.", reason: "Nothing names anyone, and the evidence shows one address, one account and one export. Say exactly that." },
                { text: "A volunteer gave the boatman password away, and that let the attacker straight into the portal.", reason: "Nothing shows anyone gave it away. The log shows 35 guesses before one worked." },
                {
                  text: "On Saturday from 06:12, someone at 198.51.100.23 made 35 wrong guesses at the shared admin account boatman, got in at 06:38, made a new admin account, support2, at 06:40, and from 06:41 exported the members list.",
                  correct: true,
                  reason: "The incident in order, with the evidence for each step.",
                },
              ],
            },
            {
              label: "What was taken",
              options: [
                {
                  text: "The export stopped at 1,410 of the 1,860 members' rows when we ended the session at 06:46. The rows hold names, email addresses, phone numbers and emergency contacts. Those 1,410 members need telling, and we should check today whether it must be reported to the ICO within 72 hours.",
                  correct: true,
                  reason: "Exactly what was taken, and who has to know. The ICO is the UK's data protection regulator: a breach of personal details must reach it within 72 hours of being found, unless it is unlikely to put people at risk.",
                },
                { text: "(Leave it out: the export was stopped, so nothing was really taken.)", leaveOut: true, reason: "1,410 rows had already gone when it stopped. Harriet needs to know." },
                { text: "Every one of the 1,860 members' details was taken in the export before anyone noticed: names, email addresses, phone numbers and emergency contacts. The portal is offline and the attacker's address is blocked, so nobody can take any more, and there is no need to tell the members or report it to anyone.", reason: "The export stopped at 1,410 rows when the session was ended, and the people in those rows need telling." },
              ],
            },
            {
              label: "What we did first",
              options: [
                { text: "We wiped the portal server straight away, at 06:45, so that nothing the attacker did on it could survive.", reason: "That never happened, and it would have destroyed the evidence." },
                {
                  text: "We contained it first: at 06:45 Rhys blocked 198.51.100.23, and at 06:46 he ended boatman's session.",
                  correct: true,
                  reason: "Contain first, with the times from Rhys's notes.",
                },
                { text: "We spent the first hour working out exactly how they had got the password, and then we blocked the address.", reason: "That would have let the export run on. It is not what happened." },
              ],
            },
            {
              label: "What went wrong on our side",
              options: [
                { text: "(Leave it out: what matters is that it is fixed now.)", leaveOut: true, reason: "Harriet asked for every log to be kept. She needs to know some were lost, and why." },
                { text: "Everything on our side went by the book, from the first alert to the last: every log was copied before anything was deleted, nobody tried the boatman password anywhere else, and the portal stayed offline until the way in was closed.", reason: "Rhys's notes show four slips. Say so." },
                {
                  text: "Our slips: the access log and the temp folder were deleted before they were copied, Rhys tried the boatman password on RegattaHub's site, and the portal went back online at 07:10 before the way in was closed, until 07:15.",
                  correct: true,
                  reason: "The whole truth: all four slips from Rhys's notes.",
                },
              ],
            },
            {
              label: "What happens next",
              options: [
                {
                  text: "Next, in this order: Rhys resets the boatman password, deletes support2 and limits wrong guesses, then restores the portal from the Sat 01:00 backup. It is older than those fixes, so he resets boatman and limits guesses again before going online and watching the logs.",
                  correct: true,
                  reason: "Eradicate, recover from a clean backup, redo the fixes it undoes, then go online and watch.",
                },
                { text: "Next, in this order: Rhys restores the portal from the 07:04 backup, so that nobody loses a single regatta entry, puts it straight back online for the members, and then, once the regatta is over and things are quieter, resets the boatman password, deletes support2, limits wrong guesses and watches the logs.", reason: "That backup holds support2 and the guessed password. It would let the attacker straight back in." },
                { text: "Next, Rhys puts the portal back just as it was, since 198.51.100.23 has been blocked now.", reason: "The guessed password and support2 would still be there. Blocking one address is not eradicating." },
              ],
            },
            {
              label: "What to change",
              options: [
                { text: "Buy cyber insurance, which will cover us properly the next time this happens to the club. It is less trouble than changing how the volunteers sign in, and nobody has to learn anything new.", reason: "It pays part of a bill. It does not stop or handle a break-in." },
                {
                  text: "Give each volunteer their own admin account in place of boatman, turn on two-step sign-in, limit wrong guesses, and write and rehearse an incident plan.",
                  correct: true,
                  reason: "The lessons that close this way in and make the next response calm.",
                },
                { text: "Delete this morning's logs now that it is all over, so we hold nothing of the attacker's, and ask Rhys to clear his notes as well, so that the club can put the whole thing behind it.", reason: "The logs are the evidence and the lessons. Keep them." },
              ],
            },
          ],
          hints: [
            "Harriet needs the morning in order with the evidence, exactly what was taken and who must be told, what you did first, the slips on your side, what happens next and from which backup, and what changes. Leave nothing out that she has to act on.",
            "Check every time and row count against the recap and the prompt. For the slips, count the ones you flagged and make sure none is missing. For what happens next, compare the age of the backup with when the fixes were made.",
          ],
          solved: "That is an incident report Harriet can act on, and one that tells her the whole truth, slips included.",
        },
      ],
    },
  ],
  reflection: [
    {
      q: "Three alerts came from 198.51.100.23, but you acted on the live export first. Why?",
      idea: "Triage",
      options: [
        { text: "Because the export was the newest alert on the screen, and the newest alert always comes first in triage.", reason: "Newest is not the test. The test is which one is doing harm this minute." },
        { text: "Because the failed sign-ins had already stopped by then, so there was nothing left to see in the log about them.", reason: "They were still in the log. They had simply already done their damage: a guess had worked." },
        { text: "It was doing harm that minute. The guessing had already worked, and support2 could be removed next.", correct: true, reason: "Right. Triage finds the thing causing harm now, and acts on that first." },
        { text: "Because an export is always more serious than a new account, whoever makes them and whenever they happen.", reason: "Not always. Here the export was live, so it came first; support2 was dealt with straight after." },
      ],
    },
    {
      q: "Why block the address and end the session, rather than wipe the portal server at once?",
      idea: "Contain before you cure",
      options: [
        { text: "Blocking stops the harm and keeps the evidence. A wipe loses the evidence and the portal.", correct: true, reason: "Right. Contain first, without destroying what you need to investigate." },
        { text: "Because wiping a whole server takes far too long to do safely while an attack is still going on.", reason: "Speed is not the problem. A wipe destroys the evidence, and the guessed password would still work." },
        { text: "Because Harriet's email says that only she is allowed to switch off or wipe the portal server herself.", reason: "Rhys could take it offline on your call. The reason is the evidence, and the open way in." },
        { text: "Because once a server has been wiped, it can never be restored again from any of the club's backups.", reason: "It could be restored. But the evidence would be gone, and the way in still open." },
      ],
    },
    {
      q: "Rhys deleted the access log because it was full of the attacker's junk. Why was that a slip?",
      idea: "Keep the evidence",
      options: [
        { text: "Because the logs are the club's property, and only the Club Secretary may ever delete one of them.", reason: "Ownership is not the point. What was in the log is." },
        { text: "Because deleting a log while the portal is running makes it slower for every member who signs in.", reason: "Speed has nothing to do with it." },
        { text: "Because the attacker could have read that log later and used what was in it to get back into the portal.", reason: "A log is a record, not a way in. Losing it loses the record." },
        { text: "That junk was the record of what they did. With it gone, nobody can check what happened.", correct: true, reason: "Right. Copy first, note who handled it, then tidy. Never the other way round." },
      ],
    },
    {
      q: "Why was the Sat 07:04 backup the wrong one, though it was the newest?",
      idea: "Clean backups",
      options: [
        { text: "Because Rhys ran it by hand, and only the backups the system runs by itself every night can be trusted.", reason: "Who ran it does not matter. When it was taken does." },
        { text: "It was taken after support2 was made, so restoring it brings the attacker's account back.", correct: true, reason: "Right. Restore from the newest backup known to be from before the break-in." },
        { text: "Because the newest backup is always the one most likely to be broken, half-finished or missing files.", reason: "It was complete. The problem is what it held." },
        { text: "Because a backup taken in a hurry on a Saturday morning is never a full copy of the members' portal.", reason: "It was a full copy, and that was the trouble: a full copy of the attacker's account too." },
      ],
    },
    {
      q: "The club had no incident plan. Why does writing one down and rehearsing it matter?",
      idea: "Preparation",
      options: [
        { text: "Because the club has to show a written plan to an insurer before any claim for the morning can be paid.", reason: "That is not why. The plan is for the people handling the next one." },
        { text: "Because once the club has a written plan, nobody will ever be able to break into the portal again.", reason: "No plan stops every attack. It makes the response calm when one comes." },
        { text: "People who have rehearsed the steps follow them under pressure instead of inventing them.", correct: true, reason: "Right. The 06:48 and 07:10 slips are what a rehearsed plan prevents." },
        { text: "Because the regatta volunteers will then be able to run the whole response alone, without Rhys or you.", reason: "Rehearsal helps everyone, but the point is a calm response, not who runs it." },
      ],
    },
  ],
  debrief: {
    flag: "flag{contain_then_clean}",
    summary:
      "You sorted the real incident out of a noisy queue, refused to go after the attacker, contained it first, caught four slips in what the team did next, planned the response in order, chose the backup from before the break-in, picked the lessons that close the way in, and gave Harriet an incident report that tells the whole truth.",
    talk: [
      "Rhys deleted the access log to tidy up, in good faith. What would you put in the club's plan so that does not happen next time?",
      "The portal went back online at 07:10 because members wanted to enter the regatta. How would you explain to them why it had to stay down a little longer?",
      "Harriet has to tell 1,410 members their details were taken. What should that message say, and what should it leave out?",
    ],
  },
  recap: { title: "What you have found so far", stage: [0, 1, 2] },
};
