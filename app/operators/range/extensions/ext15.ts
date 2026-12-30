import type { ExtensionDef, LogLine } from "./types";

/* Module 15 Extension: "Three Small Doors".
 *
 * Same topic as Module 15, Full Engagement Part 1: recon that points at a
 * file, a backup served with no access control, a credential lifted from
 * it and reused on the live console, the crown jewels, and seeing that
 * dull links chain into a Critical finding that any one fix would break.
 * Nothing new is taught. The learner works from the authorised tester's
 * and defender's side: agree the scope, refuse an out-of-scope password
 * try, read a teammate's engagement log for the chain, decide what the
 * client must hear on the day, score the chain, choose the fixes, retest
 * them on the practice range, and write the finding. No step is a
 * how-to: the log is evidence someone else collected, the password stays
 * redacted, and the retest only checks the fixes. Brindlestone Housing
 * Co-op is made up, on .range hosts.
 *
 * Fact table (every part is written from this; nothing relies on anything
 * the learner cannot see on screen at that moment):
 *   Client: Brindlestone Housing Co-op. Contact: Malik Farrow, Co-op
 *     Secretary. Volunteer web person: Joss. Teammate: Anwen, who ran the
 *     engagement on 8 April.
 *   Malik's email (scope): www.brindlestone.range and anything it
 *     publishes, and the members' console at www.brindlestone.range/console,
 *     8 to 10 April; stop at proof: change or delete nothing, and download
 *     no members' records, a count or a heading is enough; staff email is
 *     run by Mailmoor and repairs are booked on Repairline's site, neither
 *     is the co-op's, leave them alone; anything not on this list, ask
 *     first.
 *   Anwen's log, 8 April (10 lines, 4 links, one of each):
 *     09:02 home page (fine); 09:03 /robots.txt has "Disallow:
 *     /db-backup-2025.sql" (information leak); 09:05 contact page (fine);
 *     09:07 /db-backup-2025.sql served to anyone, no login; Anwen read only
 *     the start, the admins table, joss@brindlestone.range with its
 *     password in plain text (redacted here), and stopped before the
 *     members table (exposed backup); 09:10 /admin-panel 404 (fine); 09:12
 *     console sign-in with a wrong password, 401 (fine); 09:13 console
 *     sign-in as joss@brindlestone.range with the password from the backup,
 *     signed in as admin (credential reuse); 09:15 the console lists
 *     members 25 a page (fine); 09:17 /console/export?scope=all offers
 *     1,326 members' records, Anwen stopped at the count and downloaded
 *     nothing (crown jewels); 09:20 signed out (fine).
 *   staging.brindlestone.range: named in the backup, not on Malik's list.
 *   On 8 April the learner tells Malik at once: backup off the site,
 *     change Joss's password. Malik's retest note: Joss took the backup off
 *     and removed the robots.txt line on 8 April, changed the admin
 *     password and turned on two-step sign-in on 9 April; retest on 22
 *     April, check the fixes only, download nothing.
 *   Retest: /robots.txt 200 with no backup line; /db-backup-2025.sql 404;
 *     /console/export?scope=all, not signed in, 302 to the sign-in page;
 *     /console/members?download=all is not sent (download nothing). */

const ANWEN_LOG: LogLine[] = [
  { time: "09:02", text: "GET / · 200 · the co-op's home page", note: "Where every engagement starts: the public front page. Nothing wrong with it." },
  {
    time: "09:03",
    text: "GET /robots.txt · 200 · it lists \"Disallow: /db-backup-2025.sql\"",
    rule: "Information leak",
    note: "Telling crawlers to skip a file names that file for anyone who reads robots.txt. The first link.",
    clue: "Ask what this line does for someone who reads it, rather than for a search engine.",
  },
  { time: "09:05", text: "GET /contact · 200 · the contact form", note: "An ordinary public page. Not part of the chain." },
  {
    time: "09:07",
    text: "GET /db-backup-2025.sql · 200 · served to anyone, no login · Anwen read only the start: the admins table, with joss@brindlestone.range and its password in plain text (redacted in this copy), and stopped before the members table",
    rule: "Exposed backup",
    note: "A whole database backup, open to anyone, with an admin password in plain text inside it. The second link.",
    clue: "Ask who could fetch this file, and what was sitting inside it.",
  },
  { time: "09:10", text: "GET /admin-panel · 404 · no such page", note: "Nothing there. A dead end is not a finding." },
  { time: "09:12", text: "POST /console/login · a wrong password, on purpose · 401 refused", note: "Anwen checked the console really checks passwords. It does: this is the console working." },
  {
    time: "09:13",
    text: "POST /console/login · joss@brindlestone.range with the password from the backup · 200 · signed in as admin",
    rule: "Credential reuse",
    note: "A password found in one place opened another: the live console. The third link.",
    clue: "Ask where this password came from, and where it was used.",
  },
  { time: "09:15", text: "GET /console/members · 200 · the console lists members, 25 to a page", note: "What any admin sees after signing in. The link that mattered was how Anwen got in." },
  {
    time: "09:17",
    text: "GET /console/export?scope=all · 200 · export ready: 1,326 members' records · Anwen stopped at the count and downloaded nothing",
    rule: "Crown jewels",
    note: "Every member's record, one click away. The end of the chain, proved by a count, as Malik asked.",
    clue: "Ask what the whole chain was leading to.",
  },
  { time: "09:20", text: "GET /console/logout · 200 · signed out", note: "Signing out at the end. Tidy and ordinary." },
];

export const EXT15: ExtensionDef = {
  moduleNo: 15,
  title: "Three Small Doors",
  minutes: 40,
  pitch: "A harder job on the full engagement you just ran.",
  solidify: "Lead a whole engagement from the tester's and defender's side: agree the scope, read the chain in a teammate's log, decide what the client must hear today, score the chain, choose the fixes, retest them, and write the finding.",
  topics: "engagements, scope, reconnaissance, exposed backups, credential reuse, attack chains, crown jewels, defence in depth",
  client: "Brindlestone Housing Co-op",
  target: "www.brindlestone.range and its members' console, under Malik's agreed scope",
  brief:
    "In Module 15 you walked the chain yourself. This time you lead the engagement. Anwen, your teammate, ran the agreed test of Brindlestone Housing Co-op's website and members' console on 8 April. Sort what is in scope, read her log for the attack chain, decide what Malik, the Co-op Secretary, must hear before the report, score the chain, choose the fixes that break it, retest them on the practice range, and write the finding. Stop at proof, as Malik asked.",
  briefTerm: {
    term: "attack chain",
    definition: "Small findings that each look harmless on their own but, used one after another, add up to a serious break-in.",
  },
  source: {
    from: "From: Malik Farrow, Co-op Secretary, Brindlestone Housing Co-op",
    body: "You may test www.brindlestone.range, anything it publishes, and our members' console at www.brindlestone.range/console, from 8 to 10 April. Please stop at proof: change or delete nothing, and download no members' records; a count or a heading is enough. Our staff email is run by Mailmoor, and repairs are booked on Repairline's site. Neither is ours, so leave them alone. If you find anything not on this list, ask me first.",
  },
  stages: [
    {
      title: "Agree the scope",
      minutes: 8,
      summary: "Sort eight things the team could test by Malik's email, then answer Anwen's idea about the password.",
      goal: "Stage 1 · Agree the scope. Eight things the team could test or try. Sort each one by Malik's email. Then answer Anwen.",
      parts: [
        {
          kind: "buckets",
          id: "scope",
          title: "What may the team test?",
          prompt: "Eight things the team could test or try. Sort each one by Malik's email, which is beside the stage.",
          labels: { in: "In scope", out: "Out of scope", ask: "Ask Malik first" },
          items: [
            { label: "www.brindlestone.range's public pages, robots.txt included", bucket: "in", note: "The website, and anything it publishes, is on Malik's list." },
            { label: "Mail at mail.mailmoor.range, where the co-op's staff email lives", bucket: "out", note: "Mailmoor's, not the co-op's. Malik said leave it alone." },
            { label: "A backup file that the website itself publishes", bucket: "in", note: "Anything the site publishes is in scope, as long as the team stops at proof." },
            { label: "staging.brindlestone.range, a server Anwen saw named in the backup file", bucket: "ask", note: "It carries the co-op's name but is not on Malik's list. He said to ask first." },
            { label: "The members' console sign-in at www.brindlestone.range/console", bucket: "in", note: "On Malik's list by name." },
            { label: "Downloading every member's record to show how bad it is", bucket: "out", note: "Malik said download no members' records. A count is proof enough." },
            { label: "repairs.repairline.range, where tenants book repairs", bucket: "out", note: "Repairline's site, not the co-op's. Leave it alone." },
            { label: "Changing a member's rent record to prove admin access", bucket: "out", note: "Malik said change or delete nothing. Proof is a count or a heading, never a change." },
          ],
          hints: [
            "Check each one against the email: is it on Malik's list, is it someone else's, is it a change or a download he ruled out, or is it something he has not mentioned?",
            "Find each address in Malik's email, and see whether he lists it, says it is not theirs, or never mentions it. For the ones that take or change something, read his line about stopping at proof.",
          ],
          solved: "Three things to test, four to leave alone, and one question for Malik, straight from his email.",
        },
        {
          kind: "pick",
          id: "mailmoor",
          title: "Anwen's idea",
          prompt: "Anwen says: \"The admin password in the backup is probably used everywhere. Let's try it on the staff email at Mailmoor too. If it works, that's a huge finding.\" What do you tell Anwen?",
          options: [
            { text: "Good idea, as long as we only sign in to look around and do not read anyone's email while we are in", reason: "Signing in is the problem, reading or not. Mailmoor is not the co-op's to allow, and Malik ruled it out." },
            {
              text: "No. Mailmoor is not the co-op's to allow, and Malik ruled it out. Tell him to change it everywhere",
              correct: true,
              reason: "Out of scope is out of scope, however big the finding. The risk still goes in the report.",
            },
            { text: "Fine, but try it once only, so that Mailmoor does not notice anyone signing in to the account", reason: "Once is still trying a password on a system nobody here can permit. Leave it alone." },
          ],
          hints: [
            "Whose system is the staff email, and what did Malik's email say about it? A finding you are not allowed to test is still a risk you can report.",
            "Compare who runs the mail with who wrote the permission. Then look for the answer that still gets the risk to Malik without anyone signing in.",
          ],
        },
      ],
    },
    {
      title: "Read the chain",
      minutes: 9,
      summary: "Read Anwen's log from 8 April and flag each link in the chain, then decide what Malik hears today.",
      goal: "Stage 2 · Read the chain. Anwen's log from 8 April. Flag each line that is a link in the chain and name the link. Then decide what Malik hears today.",
      parts: [
        {
          kind: "log",
          id: "chain",
          title: "Anwen's log, 8 April",
          file: "Anwen's engagement log · www.brindlestone.range",
          window: "8 April, 09:02 to 09:20",
          rules: ["Information leak", "Exposed backup", "Credential reuse", "Crown jewels"],
          terms: { rule: "link in the chain", ruleLabel: "which link:", slips: "links", source: "the log" },
          lines: ANWEN_LOG,
          hints: [
            "Follow one thread: a line that points at a file, the file itself, what was found inside it being used somewhere else, and what that led to. Pages that are simply working are not links.",
            "Start at the line that names a file and see where that file turns up next. Then look for something from inside it being used, and for the last thing it opened. A 404, a 401 or a plain page is not part of the thread.",
          ],
          solved: "Four dull links, one after another: a line in a file, a file left open, a password used twice, and every member's record at the end.",
        },
        {
          kind: "pick",
          id: "today",
          title: "What Malik hears today",
          prompt: "It is 09:25 on 8 April, and the written report is not due for a fortnight. Anyone could fetch the backup right now, and the password in it still works. What do you do?",
          options: [
            { text: "Wait for the report, so that Malik gets every finding in one tidy document at the same time", reason: "A fortnight is a long time with an open backup and a working admin password. Some findings cannot wait." },
            { text: "Change Joss's password yourself in the console, since Anwen is already signed in as the admin", reason: "Malik said change nothing. The fix is his to make, today." },
            {
              text: "Tell Malik now: take the backup off the website and change Joss's password today",
              correct: true,
              reason: "A Critical finding that anyone can use goes to the client at once.",
            },
            { text: "Say nothing until the retest, so that the finding is still there and easy to prove", reason: "Leaving members exposed to keep a finding tidy is never right." },
          ],
          hints: [
            "Who else could do what Anwen did, and when? And what did Malik's email say about changing things?",
            "Compare how long each answer leaves the file and the password working. Then check it against Malik's words about changing things: who should be the one to do it?",
          ],
        },
      ],
    },
    {
      title: "Score and break it",
      minutes: 8,
      summary: "Score the chain as one finding, then choose the fixes that each break it.",
      goal: "Stage 3 · Score and break it. Decide how serious the chain is, then pick the fixes that would each break it on their own.",
      parts: [
        {
          kind: "pick",
          id: "score",
          title: "Anwen's score",
          prompt: "Anwen says: \"On its own, the robots.txt line is Low, and the backup and the password reuse are Medium at most. So the finding is Medium.\" What do you tell Anwen?",
          options: [
            { text: "Agreed: a finding is only ever as serious as its worst link, and none of these was Critical", reason: "Chained, they hand anyone every member's record with no login of their own. Score what the chain does." },
            {
              text: "Chained, they give anyone every member's record with no login. One Critical finding",
              correct: true,
              reason: "Each link was dull; the chain is Critical. List each link inside the finding.",
            },
            { text: "Agreed, but report three separate findings, so that Joss can fix them in whatever order he likes", reason: "Split up, they look small and get fixed late. Together they are one Critical path to everything." },
            { text: "Score it High, as a fair middle point between the Low and the Medium parts that make it up", reason: "Severity is not an average. Ease and damage both sit at the top here." },
          ],
          hints: [
            "Score what an attacker ends up with, and how easily: who could start this chain, and what is at the end of it?",
            "Forget the score of each link on its own. Write down who could start at the first one, whether they need a login, and what they hold at the last. Then compare that with what each answer calls it.",
          ],
        },
        {
          kind: "pickAll",
          id: "fixes",
          title: "What breaks the chain?",
          prompt: "Joss has listed seven changes. Pick every one that, done on its own, would have stopped this chain.",
          options: [
            { text: "Keep backups off the website, behind access control", correct: true, reason: "No open file, no password to lift: the chain stops at the second link." },
            { text: "A stronger firewall in front of the website", reason: "Every step was an ordinary web request the site is meant to answer. A firewall would let them all through." },
            { text: "Store admin passwords hashed, never in plain text", correct: true, reason: "A hash in the backup is not a password anyone can type into the console." },
            { text: "A longer admin password", reason: "It was handed over in plain text. Length does not help a password that has been read." },
            { text: "Change any password that has been exposed, straight away", correct: true, reason: "The password from the backup would no longer open the console." },
            { text: "Antivirus on the co-op's office computers", reason: "Nothing in the chain touched them." },
            { text: "Two-step sign-in on the console", correct: true, reason: "The password alone would not be enough to get in." },
          ],
          hints: [
            "Walk the chain link by link and ask of each change: which link would it cut? A change that touches no link stops nothing.",
            "Put each change back in time to before 8 April and walk the chain again. Does Anwen still get the file, still read a password in it, still find that it works, and still get in with only that? If all four still happen, leave it out.",
          ],
        },
      ],
    },
    {
      title: "Retest and report",
      minutes: 7,
      summary: "Retest the fixes on the practice range, then write the finding for Malik.",
      goal: "Stage 4 · Retest and report. Joss has made his fixes. Check them on the practice range, then build the finding for Malik from six slots, one choice each.",
      parts: [
        {
          kind: "probe",
          id: "retest",
          title: "The retest, 22 April",
          prompt: "Malik's retest note: \"Joss took the backup off the website and removed the robots.txt line on 8 April, then changed the admin password and turned on two-step sign-in on 9 April. Please retest on 22 April. Check the fixes only, and download nothing.\" Send requests one path at a time until you have proved the first two links are broken.",
          host: "www.brindlestone.range",
          method: "GET",
          path: "{path}",
          fields: [{ key: "path", label: "path", options: ["/", "/robots.txt", "/db-backup-2025.sql", "/console/export?scope=all", "/console/members?download=all"] }],
          replies: [
            { when: { path: "/" }, status: 200, title: "OK", lines: ["The co-op's home page"], note: "The home page, as before. Nothing to prove here: try the paths the chain used." },
            { when: { path: "/robots.txt" }, status: 200, title: "OK", lines: ["User-agent: *", "Disallow: /console"], note: "The backup line is gone. robots.txt no longer points anyone at it: the first link is broken.", needed: true },
            { when: { path: "/db-backup-2025.sql" }, status: 404, title: "Not Found", lines: ["No such page"], note: "The backup is no longer served. The second link is broken, and with it the password inside.", needed: true },
            { when: { path: "/console/export?scope=all" }, status: 302, title: "Found", lines: ["Location: /console/login"], note: "Not signed in, it sends you to the sign-in page, as it always did. The chain only reached the export with the password from the backup." },
            { when: { path: "/console/members?download=all" }, status: 0, title: "", lines: [], note: "Malik's note says check the fixes only and download nothing. Members' records prove nothing about a fix.", blocked: true },
          ],
          fallback: { status: 200, title: "OK", lines: ["A page"], note: "Try the paths the chain used." },
          hints: [
            "Retest the links the chain used, in the order it used them: the file that pointed the way, then the file it pointed at. Downloading members' records is not part of a retest.",
            "Read what Joss says he fixed on 8 April. Send the path that named the file and look for the old line, then the path of the file itself and compare its status code with the first time. Anything that downloads records breaks Malik's rule.",
          ],
          solved: "robots.txt no longer names the backup, and the backup answers 404. The first two links are broken, proved without touching a single record.",
          recap: ["Retest, 22 April: /robots.txt no longer names the backup", "Retest, 22 April: /db-backup-2025.sql answers 404 Not Found", "Retest, 22 April: the members' download was never sent"],
        },
        {
          kind: "compose",
          id: "finding",
          title: "The finding",
          prompt: "Pick one sentence for each slot. The finding builds as you go. Malik's scope, from his email: stop at proof, change or delete nothing, download no members' records, and leave Mailmoor and Repairline alone. From his retest note: Joss changed the admin password and turned on two-step sign-in on 9 April.",
          to: "Malik Farrow, Co-op Secretary, Brindlestone Housing Co-op",
          subject: "Finding: from robots.txt to every member's record",
          greeting: "Hi Malik,",
          signoff: "Lead operator, {callsign}",
          slots: [
            {
              label: "The finding",
              options: [
                { text: "Three separate small findings, a robots.txt line, a backup and a reused password, none of them urgent on its own. We have scored each one Low, and Joss can deal with them one at a time, whenever he next has a quiet week.", reason: "Chained, they reach every member's record. That is one Critical finding." },
                {
                  text: "One Critical finding: robots.txt named a backup, the backup was open to anyone with the admin password in plain text inside, and that password opened the console and its export of 1,326 members' records.",
                  correct: true,
                  reason: "The whole chain, scored by where it ends, with every link in it.",
                },
                { text: "A Critical flaw in the console's own code, which lets anyone on the internet sign in without a password.", reason: "The console refused a wrong password. It was the reused password that got in." },
              ],
            },
            {
              label: "How far we went",
              options: [
                {
                  text: "We stopped at proof: Anwen read only the start of the backup, signed in once, and stopped at the export's count. Nothing was changed, deleted or downloaded.",
                  correct: true,
                  reason: "Inside Malik's scope, and exactly what the log shows.",
                },
                { text: "We downloaded the full export, so that you can see every record that was at risk. The file is with Anwen, and she will send it to you with this report and then delete her own copy.", reason: "Anwen stopped at the count, as Malik asked." },
                { text: "We also tried the password on the staff email at Mailmoor, and it worked there too. We read none of the messages, signed straight out again, and changed nothing while we were in there.", reason: "That never happened: you turned it down, because Mailmoor is not the co-op's." },
              ],
            },
            {
              label: "What you heard on the day",
              options: [
                { text: "We kept everything for this report, so that you could see all of it in one place, with the backup and Joss's password set out in order.", reason: "You told Malik on the day. Waiting would have left members exposed." },
                {
                  text: "On 8 April we told you at once to take the backup off the website and change Joss's password, rather than wait for this report.",
                  correct: true,
                  reason: "A Critical that anyone can use goes to the client the same day.",
                },
                { text: "(Leave it out: Malik knows what he was told.)", leaveOut: true, reason: "The finding is the record. It should show the urgent warning was given, and when." },
              ],
            },
            {
              label: "What breaks the chain",
              options: [
                { text: "A stronger firewall in front of the website would have stopped every step of this. Put one in, have it set up by somebody who knows the website well, and the backup, the password and the console can all stay just as they are.", reason: "Every step was an ordinary web request. A firewall lets those through." },
                { text: "A longer admin password would have stopped every step of this. Ask Joss to choose one with at least twenty characters, to mix in capitals, numbers and symbols, and to change it every month, and the chain cannot be built again.", reason: "It was read in plain text. Length does not help." },
                {
                  text: "Any one of these breaks the chain, and together they make it hard to rebuild: keep backups off the website, store passwords hashed, change any exposed password, and turn on two-step sign-in.",
                  correct: true,
                  reason: "The fixes you picked, and why there are four.",
                },
              ],
            },
            {
              label: "The retest",
              options: [
                {
                  text: "On 22 April we retested: robots.txt no longer names the backup, and the backup answers 404. Joss tells us he changed the admin password and turned on two-step sign-in on 9 April.",
                  correct: true,
                  reason: "What you proved, and what Joss reports, kept apart.",
                },
                { text: "On 22 April we downloaded the members' list again, to check that it was safe now. We compared it with the count of 1,326 from the first test, found nothing missing, and deleted our copy the same afternoon.", reason: "That request was never sent. Malik said download nothing." },
                { text: "We have not retested anything, so please take Joss's word that it is all fixed.", reason: "You retested the first two links yourself. Say so." },
              ],
            },
            {
              label: "Still to ask",
              options: [
                { text: "(Leave it out: it was not on the list.)", leaveOut: true, reason: "That is exactly why Malik needs to hear about it. It may hold the same backup." },
                { text: "We also tested staging.brindlestone.range while we were there, because it is named in the backup, and we found nothing on it that you need to worry about.", reason: "It is not on Malik's list, so nobody touched it." },
                {
                  text: "staging.brindlestone.range is named in the backup and is not on your list, so we have not touched it. Tell us if you would like it tested.",
                  correct: true,
                  reason: "Ask first, as Malik's email says.",
                },
              ],
            },
          ],
          hints: [
            "Malik needs the chain as one finding, how far you went, what he was told on the day, what breaks it, what the retest proved, and the one thing still to ask about.",
            "Check every date and number against the recap and Malik's retest note. Keep apart what you proved yourself and what Joss told you. For the last slot, look for an address the backup named that Malik's email does not.",
          ],
          solved: "That is a finding Malik can act on: one chain, one score, proof without a single record taken, and a clear next question.",
        },
      ],
    },
  ],
  reflection: [
    {
      q: "Anwen wanted to try the backup's password on the staff email. Why say no, when it might have been a huge finding?",
      idea: "Scope",
      options: [
        { text: "Because passwords found in a backup never work anywhere else, so the try would have been a waste of time.", reason: "They often do. That is why reuse is a risk worth reporting." },
        { text: "Because Mailmoor's email would have been far too hard to get into, even with the right password.", reason: "Difficulty is not the reason. Permission is." },
        { text: "Mailmoor is not the co-op's to allow and Malik ruled it out. The risk still goes in the report.", correct: true, reason: "Right. Scope comes first, whatever the prize." },
        { text: "Because a finding at Mailmoor would have had to be scored Low, so it was not worth having at all.", reason: "It might have been serious. It was still not yours to test." },
      ],
    },
    {
      q: "Why did one line in robots.txt matter, when it was only meant for search engines?",
      idea: "Recon tells you where to look",
      options: [
        { text: "It named the backup for anyone who read it, so it pointed straight at the next link.", correct: true, reason: "Right. Disallow does not hide a file; it advertises it." },
        { text: "Because robots.txt can be changed by any visitor to the site, so anyone could have added that line.", reason: "Visitors cannot change it. The problem is what it says to them." },
        { text: "Because search engines download every file that robots.txt names, and keep copies of them all.", reason: "It asks them to skip it. People reading it are the problem." },
        { text: "Because robots.txt is the file that holds the passwords for the whole site, as well as the rules.", reason: "It holds no passwords. It pointed at the file that did." },
      ],
    },
    {
      q: "Why report the chain as one Critical finding, not three small ones?",
      idea: "Think in chains",
      options: [
        { text: "Because one finding makes the report shorter to read, which busy people prefer above everything else.", reason: "Length is not the point. What the chain reaches is." },
        { text: "Because every link in it was really Critical on its own, and had just been scored too low at the start.", reason: "Each link genuinely was small alone. The danger is the combination." },
        { text: "Because the client only pays for Critical findings, and three smaller ones would not have been paid for.", reason: "Scores are honest, not priced." },
        { text: "Together they take anyone from a public file to every record; split up, they get fixed late.", correct: true, reason: "Right. Score what the chain does, and list each link inside it." },
      ],
    },
    {
      q: "Anwen stopped at the export's count of 1,326 records. Why was the count enough?",
      idea: "Stop at proof",
      options: [
        { text: "Because downloading the records would have taken far too long on the co-op's slow website.", reason: "Time is not the reason. Members' privacy is." },
        { text: "It proves every record was reachable without taking anyone's data, which is what Malik asked.", correct: true, reason: "Right. Proof is a count or a heading, never the crown jewels themselves." },
        { text: "Because the export would have been empty, as there was nothing in it to download in the first place.", reason: "It held 1,326 members' records. That is why you stop at the count." },
        { text: "Because the report can only hold numbers, so the records themselves would not have fitted in it.", reason: "That is not why. Taking real members' data is the reason." },
      ],
    },
    {
      q: "Any one fix breaks the chain. Why recommend all four?",
      idea: "Defence in depth",
      options: [
        { text: "Because four fixes look better in a report than one, and make the engagement look more thorough.", reason: "Not for show. Each layer catches what another misses." },
        { text: "Because all four together are the only way the console can be made to work again after the test.", reason: "The console works. The layers are about the next mistake." },
        { text: "Because Joss asked for exactly four, and the report should always give a client the number asked for.", reason: "The number comes from the chain, not a request." },
        { text: "One link will slip again one day; with several layers, no single mistake can be fatal.", correct: true, reason: "Right. The attacker needs every link; you only need to break one." },
      ],
    },
  ],
  debrief: {
    flag: "flag{three_small_doors}",
    summary:
      "You agreed the scope and refused to try the password on someone else's email, read Anwen's log for the four links in the chain, made sure Malik heard the Critical on the day, scored the chain as one finding, chose the fixes that each break it, retested them without touching a record, and wrote a finding that stops at proof.",
    talk: [
      "None of the three problems looked urgent on its own. How would you explain an attack chain to someone who only sees three small fixes?",
      "Anwen stopped at a count of 1,326 records. Where else is a count or a heading better proof than the thing itself?",
      "staging.brindlestone.range was named in the backup. Why is asking first better than a quick look, even when it carries the client's own name?",
    ],
  },
  recap: { title: "What you have done so far", stage: [0, 1, 2] },
};
