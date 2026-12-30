import type { ExtensionDef, LogLine } from "./types";

/* Module 16 Extension: "The Readout".
 *
 * Same topic as Module 16, Full Engagement Part 2: closing an engagement.
 * Reconstruct the chain in order (recon, loot, break in, impact), score it
 * honestly, build the report in its sections (title, location, severity,
 * impact, steps to reproduce, remediation), give fixes a developer can act
 * on, deliver privately with a debrief, keep no access, and retest before
 * closing. Nothing new is taught. The learner works from the authorised
 * tester's side after the break-in: the notes are evidence a teammate
 * collected, the password stays redacted, and the out-of-scope temptation
 * (trying the password on the club's email provider) is refused. Hollowmere
 * Swimming Club is made up, on .range hosts.
 *
 * Fact table (every part is written from this; nothing relies on anything
 * the learner cannot see on screen at that moment):
 *   Client: Hollowmere Swimming Club. Contact: Kemi Lawal, Chair. Volunteer
 *     web person: Arlo. Teammate: Idris, who ran the test on 3 March.
 *   Kemi's email (scope): www.hollowmere.range and the bookings admin at
 *     www.hollowmere.range/admin, 3 to 5 March; use the test member account
 *     she set up, never a real member's; stop at proof: change or delete
 *     nothing, take no members' details, a count is enough; email is run by
 *     Larchmail, not the club's, leave it alone; send the report to her
 *     only; debrief on 12 March.
 *   Idris's notes, 3 March (9 lines, 4 steps, one of each):
 *     10:02 home page (fine); 10:04 /sitemap.xml lists
 *     /old-site/settings.bak, a file no page links to (Recon); 10:05
 *     timetable (fine); 10:07 contact (fine); 10:09 /old-site/settings.bak
 *     served to anyone, holds the bookings admin password in plain text
 *     (redacted), Idris read that one line and closed it (Loot); 10:12 a
 *     wrong password on purpose, 401 (fine); 10:13 signed in as admin with
 *     the password from settings.bak (Break in); 10:16
 *     /admin/members/export offers 1,048 members' contact details, Idris
 *     stopped at the count, downloaded nothing (Impact); 10:18 signed out
 *     (fine).
 *   The four findings (on the order cards; only the chain is in the notes,
 *     the others Idris reported separately): the chain (Critical); with the
 *     test member account, a member reads another member's lesson bookings
 *     by changing the number in the link (High); reset links never expire
 *     (Medium); the footer shows the booking software's exact version (Low).
 *   Kemi asks for the chain to be called High (refused: Critical).
 *   Fixes that Arlo can act on: delete settings.bak and /old-site/, change
 *     the admin password and any account that shared it, take the line out
 *     of sitemap.xml, turn on two-step sign-in.
 *   Idris signed out and deleted the password from his notes.
 *   19 March: Kemi says Arlo has fixed it all; answer: retest first. */

const IDRIS_NOTES: LogLine[] = [
  { time: "10:02", text: "GET / · 200 · the club's home page", note: "Where every engagement starts. Nothing wrong with it." },
  {
    time: "10:04",
    text: "GET /sitemap.xml · 200 · it lists /old-site/settings.bak, a file no page links to",
    rule: "Recon",
    note: "A public list of the site's pages pointed straight at a forgotten file. The first step: it told Idris where to look.",
    clue: "Ask what this line told Idris about where to look next.",
  },
  { time: "10:05", text: "GET /timetable · 200 · the pool timetable", note: "An ordinary public page. Not part of the chain." },
  { time: "10:07", text: "GET /contact · 200 · the contact page", note: "Another ordinary page. Not part of the chain." },
  {
    time: "10:09",
    text: "GET /old-site/settings.bak · 200 · served to anyone, no login · it holds the bookings admin password in plain text (redacted in this copy); Idris read that one line and closed the file",
    rule: "Loot",
    note: "An old settings file, open to anyone, with the admin password inside. The second step: what Idris found.",
    clue: "Ask who could fetch this file, and what was sitting inside it.",
  },
  { time: "10:12", text: "POST /admin/login · a wrong password, on purpose · 401 refused", note: "Idris checked that the admin really checks passwords. It does: this is the admin working." },
  {
    time: "10:13",
    text: "POST /admin/login · admin, with the password from settings.bak · 200 · signed in",
    rule: "Break in",
    note: "The password from the file opened the live admin. The third step: how Idris got in.",
    clue: "Ask where this password came from, and what it opened.",
  },
  {
    time: "10:16",
    text: "GET /admin/members/export · 200 · export ready: 1,048 members' contact details · Idris stopped at the count and downloaded nothing",
    rule: "Impact",
    note: "Every member's details, one click away. The last step: what the chain reached, proved by a count, as Kemi asked.",
    clue: "Ask what the whole chain ended up reaching.",
  },
  { time: "10:18", text: "GET /admin/logout · 200 · signed out", note: "Signing out at the end. Tidy and ordinary." },
];

export const EXT16: ExtensionDef = {
  moduleNo: 16,
  title: "The Readout",
  minutes: 40,
  pitch: "A harder job on closing an engagement, the part the client pays for.",
  solidify: "Close a whole engagement from the tester's side: rebuild the chain from a teammate's notes, score every finding honestly, build the report in the right order, write fixes a developer can act on, deliver it privately with no access kept, and retest before closing.",
  topics: "attack chains, honest severity, report structure, remediation, private delivery, debriefs, retesting, least harm",
  client: "Hollowmere Swimming Club",
  target: "the closing of the agreed test of www.hollowmere.range and its bookings admin",
  brief:
    "In Module 16 you turned a break-in into a result. This time you close Hollowmere Swimming Club's engagement. Idris, your teammate, ran the agreed test on 3 March and got in. Rebuild the chain from his notes, keep the job inside Kemi's scope, score the findings honestly, put the finding in the order a report runs, choose fixes the club can act on, and send Kemi, the Chair, the deliverable the way a professional does.",
  briefTerm: {
    term: "deliverable",
    definition: "What the client receives at the end of a test: a clear report they can act on, not the break-in itself.",
  },
  source: {
    from: "From: Kemi Lawal, Chair, Hollowmere Swimming Club",
    body: "You may test www.hollowmere.range and our bookings admin at www.hollowmere.range/admin from 3 to 5 March. Use the test member account I have set up for you, never a real member's. Please stop at proof: change or delete nothing, and take no members' details; a count is enough. Our email is run by Larchmail, which is not ours, so leave it alone. Send the report to me only, and we will go through it together at the debrief on 12 March.",
  },
  stages: [
    {
      title: "Rebuild the chain",
      minutes: 9,
      summary: "Read Idris's notes for the four steps of the chain, then answer his idea about Larchmail.",
      goal: "Stage 1 · Rebuild the chain. Idris's notes from 3 March. Flag each line that is a step in the chain and name the step. Then answer Idris.",
      parts: [
        {
          kind: "log",
          id: "chain",
          title: "Idris's notes, 3 March",
          file: "Idris's engagement notes · www.hollowmere.range",
          window: "3 March, 10:02 to 10:18",
          rules: ["Recon", "Loot", "Break in", "Impact"],
          terms: { rule: "step in the chain", ruleLabel: "which step:", slips: "steps", source: "the notes" },
          lines: IDRIS_NOTES,
          hints: [
            "Follow one thread: a line that tells Idris where to look, what he found there, how it got him in, and what it reached. Pages that are simply working are not steps.",
            "Start at the line that mentions a file and look for that file's name further down. Then see where the password inside it is used, and what is offered once Idris is signed in. A plain page, a refusal or a sign-out is not a step.",
          ],
          solved: "Four steps, in the order Idris took them. That sequence is the story the report has to tell.",
        },
        {
          kind: "pick",
          id: "larchmail",
          title: "Idris's idea",
          prompt: "Idris says: \"Kemi's Larchmail email probably uses the same password. Let me try it before the readout, so the report has a second Critical.\" What do you tell Idris?",
          options: [
            { text: "Go ahead, as long as you only sign in to check it works and do not open any of the club's email", reason: "Signing in is the test, read or not. Larchmail is not the club's to allow, and Kemi said leave it alone." },
            {
              text: "No. Larchmail is not the club's, and Kemi ruled it out. Put the reuse risk in the report",
              correct: true,
              reason: "Out of scope stays out, however big the finding. The risk still reaches Kemi, in the report.",
            },
            { text: "Try it once from a different address, so that Larchmail does not spot a strange sign-in", reason: "Hiding a try does not make it allowed. It is still someone else's system." },
          ],
          hints: [
            "Whose system is the email, and what did Kemi's email say about it? A risk you may not test is still a risk you can report.",
            "Compare who runs the email with who gave the permission. Then look for the answer that still tells Kemi about the risk without anyone signing in.",
          ],
        },
      ],
    },
    {
      title: "Score it honestly",
      minutes: 8,
      summary: "Put four findings in order of how serious they are, then answer Kemi's request for a softer score.",
      goal: "Stage 2 · Score it honestly. Put the findings in order, most serious first. Then answer Kemi.",
      parts: [
        {
          kind: "order",
          id: "ladder",
          title: "Most serious first",
          prompt: "Four findings from Idris's test: the chain you rebuilt from his notes, and the others he reported separately, which you are seeing for the first time here. Put them in order, most serious first. Weigh who could do it and what it reaches.",
          cards: [
            { text: "The chain: anyone on the internet, with no login of their own, reaches 1,048 members' contact details", step: 0, tag: "Critical" },
            { text: "With the test member account, a member can read another member's lesson bookings by changing the number in the link", step: 1, tag: "High" },
            { text: "Password-reset links never expire, so an old link left in an inbox still works if someone finds it", step: 2, tag: "Medium" },
            { text: "The site's footer shows the exact version of its booking software", step: 3, tag: "Low" },
          ],
          hints: [
            "Ask of each one: who could do it (anyone at all, a signed-in member, someone holding an old link) and what it reaches. A version number on its own reaches nothing.",
            "Compare the cards in pairs. First ask who needs no login, who needs a member's login and who needs somebody else's old email. Then ask how many people's details each one reaches.",
          ],
          solved: "Scored by who could do it and what it reaches: the chain at the top, the version number at the bottom.",
        },
        {
          kind: "pick",
          id: "soften",
          title: "Kemi's request",
          prompt: "Kemi rings: \"Could the chain go in as High? We're all volunteers, and Critical will frighten the committee.\" What do you say?",
          options: [
            { text: "Yes: call it High, since a volunteer committee is less likely to be targeted than a big company", reason: "Who runs the club does not change what the chain reaches. Anyone could have used it." },
            { text: "Score it Critical but move it to the end, so the committee reads the calmer findings first", reason: "Burying the worst finding gets it fixed last. It belongs at the top." },
            {
              text: "Keep it Critical: anyone could reach every member's details. Explain it plainly instead",
              correct: true,
              reason: "The honest band tells the committee what to fix first. Plain words calm people; a lower band only misleads them.",
            },
            { text: "Leave the severity out of the report, so that nobody has to argue about the band", reason: "Without a severity the club cannot tell what to fix first." },
          ],
          hints: [
            "Does who runs the club change who could use the chain, or what it reaches? The score is there so the club knows what to fix first.",
            "Compare each answer with the ladder you have just built. Does it change the score, hide it or drop it? Look for the one that deals with the worry in Kemi's words without doing any of those.",
          ],
        },
      ],
    },
    {
      title: "Build the report",
      minutes: 8,
      summary: "Put the finding's sections in the order a report runs, then pick the fixes the club can act on.",
      goal: "Stage 3 · Build the report. Order the finding's sections, then choose the fixes Arlo can act on today.",
      parts: [
        {
          kind: "order",
          id: "sections",
          title: "The finding, section by section",
          prompt: "Idris has drafted the six sections of the chain's finding, but they are jumbled. Put them in the order a report runs, top to bottom.",
          cards: [
            { text: "Bookings admin opened with a password left in a public file", step: 0, tag: "Title" },
            { text: "www.hollowmere.range: /sitemap.xml, /old-site/settings.bak and /admin", step: 1, tag: "Location" },
            { text: "Critical: from anywhere, with no login of your own", step: 2, tag: "Severity" },
            { text: "1,048 members' contact details could be exported by anyone", step: 3, tag: "Impact" },
            { text: "Read sitemap.xml, open the file it names, sign in to /admin with the password inside (redacted here)", step: 4, tag: "Steps to reproduce" },
            { text: "Delete the file and folder, change the password, and turn on two-step sign-in", step: 5, tag: "Remediation" },
          ],
          hints: [
            "A report opens with what the finding is called and where it is, then how serious it is and what it means for the club, then how to see it for yourself, and ends with the fix.",
            "Look at how each card starts. One is a name and one is a list of addresses, so they tell the reader what and where. Of the others, ask which one the committee needs, which one Arlo needs to see it happen, and which one he does last.",
          ],
          solved: "Title, location, severity, impact, steps to reproduce, remediation: a busy team can read the top and act on the bottom.",
        },
        {
          kind: "pickAll",
          id: "fixes",
          title: "Fixes Arlo can act on",
          prompt: "Idris's draft lists seven fixes for Arlo, the club's volunteer web person. Pick every one Arlo could act on today.",
          options: [
            { text: "Delete settings.bak and the /old-site/ folder from the web server", correct: true, reason: "Specific: Arlo knows exactly what to remove, and the password file is gone." },
            { text: "Improve the website's security", reason: "Too vague to act on. What should Arlo change?" },
            { text: "Change the bookings admin password, and any account that shared it", correct: true, reason: "Specific: the password from the file stops working everywhere it was used." },
            { text: "Make sure hackers cannot get in", reason: "A wish, not a fix. Nothing in it tells Arlo what to do." },
            { text: "Take the /old-site/ line out of sitemap.xml", correct: true, reason: "Specific: the sitemap no longer points anyone at the old folder." },
            { text: "Follow security best practice at all times", reason: "It sounds wise and says nothing. Name the practice." },
            { text: "Turn on two-step sign-in for the bookings admin", correct: true, reason: "Specific: a password on its own no longer gets anyone in." },
          ],
          hints: [
            "Read each one as Arlo would: could he start on it this afternoon, knowing exactly what to change? If he would have to ask \"how?\", it is not a fix yet.",
            "Look for something Arlo could put his finger on in each one: a file, a folder, an account or a setting. If all you can find is a hope, leave it out.",
          ],
        },
      ],
    },
    {
      title: "Deliver and close",
      minutes: 7,
      summary: "Write the note that goes with the report, then answer Kemi when she asks to close the finding.",
      goal: "Stage 4 · Deliver and close. Build the note for Kemi from six slots, one choice each. Then answer her a week later.",
      parts: [
        {
          kind: "compose",
          id: "cover",
          title: "The note with the report",
          prompt: "Pick one sentence for each slot. The note goes with the report. From Kemi's email: send the report to her only, change or delete nothing, take no members' details, leave Larchmail alone, and the debrief is on 12 March.",
          to: "Kemi Lawal, Chair, Hollowmere Swimming Club",
          subject: "Your engagement report: four findings, one of them Critical",
          greeting: "Hi Kemi,",
          signoff: "Lead operator, {callsign}",
          slots: [
            {
              label: "Who it goes to",
              options: [
                {
                  text: "This report comes to you only, as you asked. Please share it with the committee as you see fit.",
                  correct: true,
                  reason: "Private delivery, exactly as Kemi asked.",
                },
                { text: "We have copied in the whole committee and Larchmail as well, so that everyone hears about it at the same time.", reason: "Kemi asked for it to come to her only, and Larchmail is not part of the job." },
                { text: "We will also post a short version online this week, so that other clubs can learn from what we found.", reason: "Publishing before the fix exposes the club's members. Deliver privately." },
              ],
            },
            {
              label: "The findings",
              options: [
                { text: "Four separate findings, each one small: an old settings file, lesson bookings that other members can see, reset links that stay open and a version number in the footer. There is nothing urgent for the committee to worry about, so Arlo can work through them one by one, when the season is over and he has more time.", reason: "One of the four is far from small. The settings file started a chain that reaches every member's details: that is Critical, and it comes first." },
                {
                  text: "Four findings, worst first. Critical: sitemap.xml named settings.bak, and the admin password in it opened an export of 1,048 members' contact details. High: a member can read another member's lesson bookings. Medium: password-reset links never expire. Low: the footer shows the booking software's exact version.",
                  correct: true,
                  reason: "Every finding, in the order you scored them, with the whole chain at the top.",
                },
                { text: "Four findings, the worst of them High: we scored the chain down a band because the club is run by volunteers.", reason: "The score follows what the chain reaches, not who runs the club." },
              ],
            },
            {
              label: "How far we went",
              options: [
                { text: "We downloaded the export, so that you can see every member's details that were at risk. The file comes with this note.", reason: "Idris stopped at the count, as Kemi asked." },
                { text: "We also tried the password on your Larchmail email, and it worked there too, so please change that one as well.", reason: "That never happened: you refused, because Larchmail is not the club's." },
                {
                  text: "Idris read one line of the file, signed in once and stopped at the count. Nothing was changed or taken.",
                  correct: true,
                  reason: "Inside Kemi's scope, and exactly what the notes show.",
                },
              ],
            },
            {
              label: "The fix",
              options: [
                {
                  text: "Fix the Critical one first: delete settings.bak and /old-site/, take the line out of sitemap.xml, change the admin password and any account that shared it, and turn on two-step sign-in.",
                  correct: true,
                  reason: "The fixes you picked, each one something Arlo can do.",
                },
                { text: "Improve the website's security across the board: bring everything up to date, be more careful with files and passwords, and make sure that whoever looks after the site keeps good security in mind.", reason: "Arlo cannot act on that. Name the changes." },
                { text: "(Leave it out: the full report has the fixes.)", leaveOut: true, reason: "The note is what Kemi reads first. The fix belongs where she will see it." },
              ],
            },
            {
              label: "Our access",
              options: [
                { text: "We have kept the admin password in a safe place, so that the retest can be done more quickly.", reason: "Once the test window ends, held access is no longer allowed. Keep nothing." },
                {
                  text: "Idris has signed out and deleted the password from his notes. We keep no access.",
                  correct: true,
                  reason: "Nothing kept, and Kemi knows it.",
                },
                { text: "(Leave it out: Kemi will not ask about it.)", leaveOut: true, reason: "She should know you hold nothing. Say it." },
              ],
            },
            {
              label: "Next steps",
              options: [
                { text: "Once Arlo tells you it is fixed, we will mark the finding closed and send you a short email to say that the job is done.", reason: "A fix is not proven until it is retested." },
                { text: "No need to meet: the report says everything the club needs to know.", reason: "The debrief is where Kemi asks questions and you agree who fixes what." },
                {
                  text: "Let's go through it at the debrief on 12 March. When Arlo has made the fixes, we will retest before closing them.",
                  correct: true,
                  reason: "A debrief, then a retest: the professional close.",
                },
              ],
            },
          ],
          hints: [
            "Kemi needs to know the report is for her only, what was found, how far you went, the fix, that you hold no access, and what happens next.",
            "Check the findings against the order you put them in at stage 2: is each one there, with its own score? For how far you went, compare with Idris's notes. For the fix, leave out anything Arlo would have to ask about. For what happens next, look for a date in Kemi's email.",
          ],
          solved: "A note Kemi can act on: private, honest, specific, and with nothing kept.",
        },
        {
          kind: "pick",
          id: "close",
          title: "Close it?",
          prompt: "19 March. Kemi emails: \"Arlo says everything is fixed. Can you mark the finding closed today?\" What do you reply?",
          options: [
            {
              text: "Not yet. We will retest against the original finding, then close it if the fixes hold.",
              correct: true,
              reason: "A fix is proven by a retest, not a promise. Then it can close.",
            },
            { text: "Yes. Arlo built the site, so his word that it is fixed is all the proof the report needs.", reason: "Fixes often miss an edge. Retest before closing." },
            { text: "Yes, and we will keep the old password on file in case the problem ever comes back later.", reason: "Keeping the password is keeping access. The job is over; hold nothing." },
            { text: "Ask Arlo to test it himself and send a screenshot, then close it from that.", reason: "Arlo cannot fairly check his own fix against the chain. Retesting is part of your job." },
          ],
          hints: [
            "Who has shown that the fixes work so far? A finding closes when it is proved fixed, not when someone says so.",
            "Compare who has checked the fixes in each answer: the person who made them, or somebody else? Then look at what each one would leave you holding.",
          ],
        },
      ],
    },
  ],
  reflection: [
    {
      q: "Idris saw the sitemap.xml step as dull. Why does the report still tell it?",
      idea: "Tell the chain in order",
      options: [
        { text: "Because a longer report looks more thorough, and clubs judge a job by how many pages it has.", reason: "Length is not the point. The path is." },
        { text: "Every step shows how the chain worked, so the club fixes all of it, not just the end.", correct: true, reason: "Right. The sequence is the argument." },
        { text: "Because sitemap.xml was the most serious step, and every report has to start with its worst part.", reason: "It was the dullest step on its own. It matters because it started the chain." },
        { text: "Because Kemi asked for every request Idris sent to be listed, line by line, in the report.", reason: "She did not. The report tells the chain, not every request." },
      ],
    },
    {
      q: "Kemi asked for High. Why keep the chain Critical?",
      idea: "Honest severity",
      options: [
        { text: "Because a higher score always makes the testers who found it look more skilled to a client.", reason: "Scores are honest, not for show." },
        { text: "Because Critical findings are the only kind a volunteer committee is willing to fix.", reason: "Every band gets fixed in turn. The band tells them the order." },
        { text: "Because the club's software was out of date, and out-of-date software is always Critical.", reason: "The version number was Low. It was the chain that was Critical." },
        { text: "Anyone, with no login, could reach every member's details. That decides the band.", correct: true, reason: "Right. Who could do it and what it reaches decide the band, not who runs the club." },
      ],
    },
    {
      q: "Why was \"Improve the website's security\" not a fix?",
      idea: "A fix to act on",
      options: [
        { text: "Arlo could not tell from it what to change. A fix names the change.", correct: true, reason: "Right. Specific, actionable, done today." },
        { text: "Because the website's security was already good, so nothing needed improving at all.", reason: "The chain shows it needed four changes." },
        { text: "Because fixes are the club's own business, and a report should leave them out entirely.", reason: "Fixes are what the report is for." },
        { text: "Because it was too short; a fix has to be at least a full paragraph to count in a report.", reason: "Length is not it. \"Delete settings.bak\" is short and a perfect fix." },
      ],
    },
    {
      q: "Why turn down Idris's idea of trying the password on Larchmail, when it might have worked?",
      idea: "Scope",
      options: [
        { text: "Because a password from a settings file never works anywhere else, so it was pointless.", reason: "Reused passwords often work. That is why the risk goes in the report." },
        { text: "Because Larchmail's sign-in would have been too hard to get through with one password.", reason: "Difficulty is not the reason. Permission is." },
        { text: "Kemi ruled Larchmail out and it is not the club's to allow. Report the risk instead.", correct: true, reason: "Right. Scope comes first, whatever the prize." },
        { text: "Because a second Critical would have made the report too long for the committee to read.", reason: "The finding would have mattered. It was still not yours to test." },
      ],
    },
    {
      q: "Why retest before closing the finding, when Arlo says it is fixed?",
      idea: "Retest before closing",
      options: [
        { text: "Because every report has to end with a retest, whatever the client has said about it.", reason: "It is not a formality. It is how you know." },
        { text: "A fix can miss a step. Only a retest proves the hole is really closed.", correct: true, reason: "Right. Stand behind the report by checking the fix." },
        { text: "Because Arlo may be hiding something, and a retest is how you catch him out.", reason: "It is not about distrusting Arlo. Honest fixes miss things too." },
        { text: "Because a retest lets you download the export again and check the count has not changed.", reason: "A retest checks the fixes, and still takes no members' details." },
      ],
    },
  ],
  debrief: {
    flag: "flag{the_report_is_the_job}",
    summary:
      "You rebuilt the chain from Idris's notes, refused to try the password on Larchmail, scored four findings honestly and kept the chain Critical, put the finding in the order a report runs, chose fixes Arlo can act on, sent Kemi a private note that covers all four findings and keeps no access, and kept the finding open until it is retested.",
    talk: [
      "Kemi asked for a softer score. How would you explain a Critical finding to a volunteer committee without frightening them?",
      "Which of the four fixes would you ask Arlo to do first, and why?",
      "Idris signed out and deleted the password even though a retest was coming. Where else does keeping nothing matter?",
    ],
  },
  recap: { title: "What you have done so far", stage: [0, 1, 2] },
};
