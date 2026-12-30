import type { EvidenceDoc, ExtensionDef, LogLine } from "./types";

/* Module 14 Extension: "Four Findings and a Silent Vendor".
 *
 * Same topic as Module 14, Disclosure & Reporting: scoring severity by how
 * easy a flaw is to use against how bad the result is, scoring honestly, a
 * finding written in the order a busy team can act on (title, location,
 * severity, impact, steps to reproduce, remediation), proof without taking
 * more data, reporting privately to the right contact first with time to
 * fix, a disclosure policy and security contact, and escalating through a
 * CERT when a vendor goes silent, never publishing an exploit. Nothing new
 * is taught. In Module 14 each call came on its own; here one test's notes
 * are scored, written up and disclosed, start to finish. Kilnworth School
 * Trips and Tumblewick Software are made up, on .range hosts.
 *
 * Fact table (every part is written from this; nothing relies on anything
 * the learner cannot see on screen at that moment):
 *   Client: Kilnworth School Trips. Contact: Rowan Hale, Operations
 *     Director. Developer: Pavel. Teammate: Freya, who ran the test.
 *   Rowan's email: Freya tested trips.kilnworth.range on 1 March with the
 *     test accounts teacher01 and teacher02, as agreed; write it up so Pavel
 *     knows what to fix first; the booking system runs on Tumblewick
 *     Bookings, a plugin from Tumblewick Software that other companies use
 *     too; report anything of Tumblewick's to them the right way; use only
 *     the test accounts and do not open real schools' bookings.
 *   Freya's notes (7 lines, 4 findings, one per band):
 *     /tb-plugin/export: anyone, no login, every booking (schools, trips,
 *       teachers' emails, pupils' names) = Critical. In Tumblewick
 *       Bookings 4.2.1. Freya looked only at the column headings and the
 *       row count, 2,914 rows, and kept nothing.
 *     /bookings/1042: signed in as teacher01, changing to 1043 opens
 *       teacher02's booking with pupils' names; any teacher account can do
 *       it = High. Kilnworth's own code.
 *     /contact: unlimited messages a second, nothing private shown, could
 *       slow the site = Medium.
 *     footer: "Tumblewick Bookings 4.2.1", helps look up known bugs, harms
 *       nothing by itself = Low.
 *     Not findings: http to https; five wrong passwords lock the account for
 *       15 minutes; teacher01 gets 403 on /admin.
 *   Tumblewick: contact page has sales@, help@, press@; security.txt names
 *     security@tumblewick.range and the policy page; the policy: report
 *     privately to security@tumblewick.range, reply within 5 working days,
 *     aim to fix within 90 days, access no more data than needed.
 *   Rowan's update, 2 June: report sent to security@tumblewick.range on
 *     3 March, two reminders, no reply; Pavel switched off the export page
 *     on 4 March and fixed the booking check on 10 March; other companies
 *     on Tumblewick Bookings 4.2.1 are still exposed. */

const NOTES: LogLine[] = [
  { time: "http://", text: "every page sends visitors on to https", note: "Working as it should. Not a finding." },
  {
    time: "/bookings/1042",
    text: "signed in as teacher01, changing 1042 to 1043 opens teacher02's booking: school, trip and pupils' names. Any teacher account can do it",
    rule: "High",
    note: "Serious damage, children's names from other schools, but it needs a teacher account first. Just below the top band: High.",
    clue: "Weigh it again: what does someone need before they can do this, and how bad is what they get?",
  },
  {
    time: "footer",
    text: "every page says \"Tumblewick Bookings 4.2.1\", which helps an attacker look up known bugs but harms nothing by itself",
    rule: "Low",
    note: "Useful to an attacker, but no direct harm on its own: Low.",
    clue: "Ask what anyone could actually take or break with this alone.",
  },
  { time: "/signin", text: "five wrong passwords lock the account for 15 minutes", note: "A defence doing its job. Not a finding." },
  {
    time: "/tb-plugin/export",
    text: "anyone on the internet, with no login, gets every booking on the site: schools, trips, teachers' emails and pupils' names. Freya saw the column headings and the row count, 2,914 rows, and kept nothing",
    rule: "Critical",
    note: "No login, from anywhere, and every booking: ease and damage both at the top. Critical.",
    clue: "Ask who can do this, from where, and how much they get.",
  },
  { time: "/admin", text: "signed in as teacher01, the admin pages answer 403 Forbidden", note: "A teacher is kept out of the admin pages, as they should be. Not a finding." },
  {
    time: "/contact",
    text: "the form takes unlimited messages a second; nothing private is shown, but a flood could slow the site",
    rule: "Medium",
    note: "It can be abused to slow the site, but no data is taken: limited damage, Medium.",
    clue: "Ask whether anything private is reached, and what the worst result would be.",
  },
];

const CONTACT_PAGE: EvidenceDoc = {
  tag: "WEBSITE",
  via: "tumblewick.range/contact",
  title: "Contact Tumblewick Software",
  lines: [
    "Buying Tumblewick Bookings: sales@tumblewick.range",
    "Help with your account or a setting: help@tumblewick.range",
    "Journalists: press@tumblewick.range",
    "Found a security problem? See our disclosure policy.",
  ],
};

const SECURITY_TXT: EvidenceDoc = {
  tag: "SECURITY.TXT",
  via: "tumblewick.range/.well-known/security.txt",
  title: "security.txt",
  lines: ["Contact: mailto:security@tumblewick.range", "Policy: https://tumblewick.range/disclosure", "Preferred-Languages: en"],
};

const POLICY: EvidenceDoc = {
  tag: "POLICY",
  via: "tumblewick.range/disclosure",
  title: "Tumblewick Software disclosure policy",
  lines: [
    "Report security problems privately to security@tumblewick.range.",
    "We reply within 5 working days, and aim to fix within 90 days.",
    "Please access no more data than you need to show the problem, and keep the details private until we have fixed it.",
    "We will not take action against anyone who reports in good faith and follows this policy.",
  ],
};

export const EXT14: ExtensionDef = {
  moduleNo: 14,
  title: "Four Findings and a Silent Vendor",
  minutes: 40,
  pitch: "A harder job on the disclosure and reporting you just learned.",
  solidify: "Take one test from notes to fix: score every finding honestly, write one up in the order a busy team acts on, prove it without taking more data, find the vendor's security contact, report it privately, and make the call when the vendor goes silent.",
  topics: "severity, CVSS bands, report structure, remediation, responsible disclosure, disclosure policies, CERTs",
  client: "Kilnworth School Trips",
  target: "Freya's notes from the agreed test of trips.kilnworth.range, and the Tumblewick Bookings plugin it runs on",
  brief:
    "In Module 14 each call came on its own. This time you carry one test from notes to fix. Freya tested Kilnworth School Trips' booking site with the company's own test accounts. Score what she found, write up the finding Pavel, the developer, must fix in his own code, decide what goes in the evidence, and take the flaw that belongs to the plugin's maker through responsible disclosure, right up to the day the maker stops answering. Then write the update for Rowan, the Operations Director.",
  briefTerm: {
    term: "responsible disclosure",
    definition: "Reporting a flaw privately to whoever can fix it, and giving them reasonable time before any detail is made public. Also called coordinated disclosure.",
  },
  source: {
    from: "From: Rowan Hale, Operations Director, Kilnworth School Trips",
    body: "Freya tested our booking site, trips.kilnworth.range, on 1 March with our test accounts teacher01 and teacher02, as we agreed. Please write it up so that Pavel knows what to fix first. Our bookings run on Tumblewick Bookings, a plugin from Tumblewick Software that other companies use too, so if anything turns out to be Tumblewick's, please report it to them the right way. Use only the test accounts, and do not open real schools' bookings.",
  },
  stages: [
    {
      title: "Score the findings",
      minutes: 9,
      summary: "Read Freya's seven notes, flag the four findings and give each its severity band, then answer Rowan.",
      goal: "Stage 1 · Score the findings. Freya's notes from the test. Flag each note that is a finding and give it a band, weighing how easy it is to do against how bad the result is. Then answer Rowan.",
      parts: [
        {
          kind: "log",
          id: "notes",
          title: "Freya's notes, 1 March",
          file: "Freya's test notes · trips.kilnworth.range",
          window: "Test of 1 March",
          rules: ["Critical", "High", "Medium", "Low"],
          terms: { rule: "severity band", ruleLabel: "severity:", slips: "findings", source: "Freya's record" },
          lines: NOTES,
          hints: [
            "For each note ask: who can do it (anyone, or only someone signed in?), from where, and what do they get? Notes about defences working as they should are not findings.",
            "Leave out every note where the site refused something or protected itself. Put the rest in order: who needs an account and who does not, then whether they reach people's details, slow the site, or only learn a fact about it.",
          ],
          solved: "Four findings, one in each band, and three notes that show defences working. Now Pavel knows what to fix first.",
        },
        {
          kind: "pick",
          id: "rowan",
          title: "Rowan's request",
          prompt: "Rowan replies: \"Could you just mark all four as Critical? The board will fund the fixes faster if everything looks urgent.\" What do you tell Rowan?",
          options: [
            { text: "Agreed: children's names are involved somewhere, so every one of the four can fairly be called Critical", reason: "Only two touch children's names, and the footer and contact form touch none. Score each on its own ease and damage." },
            { text: "Agreed, as long as the report says somewhere near the end that the scores were raised on purpose", reason: "An honest footnote does not fix a dishonest score. Pavel still cannot tell what to fix first." },
            {
              text: "No. Each is scored on ease and damage. If all four are Critical, none says what comes first",
              correct: true,
              reason: "Honest, consistent scoring is what lets a busy team triage.",
            },
          ],
          hints: [
            "What is a severity band for, from Pavel's side? What would he do with four findings that all say Critical?",
            "Imagine Pavel opening the report with a week to spend. Compare what each answer would tell him to do on Monday morning, and whether it is true.",
          ],
        },
      ],
    },
    {
      title: "Write it up",
      minutes: 9,
      summary: "Put the bookings finding's six parts in the order a busy team acts on, then answer Freya about the evidence.",
      goal: "Stage 2 · Write it up. The bookings finding is in Kilnworth's own code, so Pavel fixes it. Put its parts in the right order, then decide what goes in the evidence.",
      parts: [
        {
          kind: "order",
          id: "writeup",
          title: "The bookings finding, in order",
          prompt: "Freya has written the six parts of the bookings finding. Put them in the order Pavel should read them, first at the top.",
          cards: [
            { text: "Sign in as teacher01, open /bookings/1042, then change 1042 to 1043: teacher02's booking opens", step: 4, tag: "Steps to reproduce" },
            { text: "Any teacher can open other schools' bookings by changing the booking number", step: 0, tag: "Title" },
            { text: "A teacher at one school can read every other school's bookings, pupils' names included", step: 3, tag: "Impact" },
            { text: "On every booking page, check the booking belongs to the signed-in teacher's school, and refuse it if not", step: 5, tag: "Remediation" },
            { text: "High: it needs a teacher account, but any teacher account will do", step: 2, tag: "Severity" },
            { text: "trips.kilnworth.range/bookings/, Kilnworth's own booking pages", step: 1, tag: "Location" },
          ],
          hints: [
            "Lead with what it is and where, then how serious and why, then how Pavel can see it for himself, and finish with the fix.",
            "Look at how each card starts. One names the problem and one gives an address: a reader needs those before a score means anything. Then ask which comes first for Pavel, why it matters or how to see it, and what is left for the end.",
          ],
          solved: "What and where, how serious and why, how to see it, how to fix it: a finding Pavel can act on without asking a single question.",
        },
        {
          kind: "pick",
          id: "evidence",
          title: "Freya's idea",
          prompt: "Freya says: \"The test accounts look a bit tame. To show how bad it is, let's open a few real schools' bookings the same way and put a screenshot of the pupils' names in the report.\" What do you tell Freya?",
          options: [
            { text: "Good idea, as long as we blur the pupils' names in the screenshot before it goes into the report", reason: "Opening real bookings is the harm, blurred afterwards or not. Rowan said test accounts only." },
            { text: "Fine, but open just one real booking, so that we take as little as possible from real schools", reason: "One real booking is still a real school's children, and still outside what Rowan agreed." },
            {
              text: "No. The test accounts prove it. Opening real bookings takes more data than the proof needs",
              correct: true,
              reason: "Clear steps on test accounts are proof enough. Never take more to make a point.",
            },
            { text: "Fine, as long as Rowan agrees to it by phone first, and the screenshots are deleted after Pavel has seen them", reason: "Rowan has already said no, and the steps with test accounts prove it without touching real children's records." },
          ],
          hints: [
            "What does a reader need to believe the finding? And what did Rowan's email say about real schools' bookings?",
            "Compare Freya's idea with the last sentence of Rowan's email. Then read the steps card from the write-up: does it already show the problem to somebody who follows it?",
          ],
        },
      ],
    },
    {
      title: "Disclose",
      minutes: 8,
      summary: "Find the plugin maker's security contact, then choose what goes in the private report.",
      goal: "Stage 3 · Disclose. The export page is part of Tumblewick Bookings, which other companies run too. Find who at Tumblewick should get the report, then choose what goes in it.",
      parts: [
        {
          kind: "answer",
          id: "contact",
          title: "Who gets the report?",
          prompt: "Tumblewick's website, its security.txt and its disclosure policy are below. Type the email address the private report should go to.",
          docs: [CONTACT_PAGE, SECURITY_TXT, POLICY],
          label: "Tumblewick's security contact",
          placeholder: "an email address",
          accept: ["security@tumblewick.range", "mailto:security@tumblewick.range"],
          near: [
            { answer: "help@tumblewick.range", note: "That is the help desk for accounts and settings. Tumblewick's security.txt and policy name a different address for security problems." },
            { answer: "sales@tumblewick.range", note: "That is for buying the plugin. Look at the security.txt and the policy." },
            { answer: "press@tumblewick.range", note: "That is for journalists, and going public first is exactly what to avoid. Look at the security.txt." },
          ],
          miss: "Open the SECURITY.TXT tab: its Contact line names the address, and the POLICY tab says the same.",
          hints: [
            "A company that invites reports says where to send them. Check the security.txt and the disclosure policy, not just the contact page.",
            "Compare the three documents. The contact page sorts people by what they need and sends one kind somewhere else. Follow that to the other two, and see whether they agree on one address.",
          ],
          solved: "security@tumblewick.range, named in the security.txt and the policy. A private report to the right inbox is the first step of responsible disclosure.",
          recap: ["The report goes privately to security@tumblewick.range, named in Tumblewick's security.txt and disclosure policy", "Tumblewick's policy: reply within 5 working days, aim to fix within 90 days"],
        },
        {
          kind: "pickAll",
          id: "report",
          title: "The private report",
          prompt: "Freya has drafted seven things for the report to Tumblewick. Pick every one that belongs in it.",
          options: [
            { text: "The product and version, Tumblewick Bookings 4.2.1, and the page, /tb-plugin/export", correct: true, reason: "So they can find it, and know which versions to fix." },
            { text: "A copy of the exported file, so they can see it is real", reason: "That is 2,914 bookings of real schools' data. The steps prove it without it." },
            { text: "The steps to see it, and that we looked only at the column headings and the row count", correct: true, reason: "Proof they can repeat, and proof you kept to their policy." },
            { text: "A line saying we will post the details online in 7 days unless they pay us", reason: "That is a demand, not disclosure. Never." },
            { text: "Who we are, that Kilnworth allowed the test, and how to reach us", correct: true, reason: "So they know it is a good-faith report and can reply." },
            { text: "A working tool that downloads the export from any site running the plugin", reason: "That is an exploit. It would arm attackers against every other company." },
            { text: "That we will keep the details private while they fix it, in line with their 90 days", correct: true, reason: "Coordinated disclosure: time to fix before any public detail." },
          ],
          hints: [
            "A good private report lets them find it, see it, trust you and know the timeline. Ask of each line: does it help them fix it, or does it take data, threaten, or arm attackers?",
            "Read Tumblewick's policy beside the list. What does it ask for about data, about keeping quiet and about time? Then ask of each item whether you would be comfortable if it were forwarded to somebody you do not know.",
          ],
        },
      ],
    },
    {
      title: "The silent vendor",
      minutes: 6,
      summary: "Make the call when Tumblewick stops answering, then write the update for Rowan.",
      goal: "Stage 4 · The silent vendor. Rowan's update of 2 June. Make the call, then build the update for Rowan from five slots, one choice each.",
      parts: [
        {
          kind: "pick",
          id: "silent",
          title: "Ninety days, no reply",
          prompt: "Rowan's update, 2 June: \"Your report went to security@tumblewick.range on 3 March, and you sent two reminders. Tumblewick has never replied. Pavel switched off our export page on 4 March and fixed the booking check on 10 March, so we are safe, but other companies on Tumblewick Bookings 4.2.1 are still exposed.\" What now?",
          options: [
            { text: "Publish the full working details today, since Tumblewick has had more than its 90 days to fix it", reason: "That arms attackers against every company still running 4.2.1, who have no fix yet." },
            {
              text: "Escalate to a CERT, a neutral coordinator, to press for a fix and agree when details go public",
              correct: true,
              reason: "The responsible escalation: users protected, and no exploit dumped.",
            },
            { text: "Leave it there: Kilnworth is safe now, so what happens at other companies is Tumblewick's problem", reason: "Users at other companies are still exposed. Walking away is not responsible either." },
            { text: "Show the other companies by downloading their exports, so that they believe the problem is real", reason: "That is unauthorised access to other companies' data. Never." },
          ],
          hints: [
            "The vendor will not engage, users are still exposed, and a public exploit would hurt them. Who can step in between a researcher and a silent vendor?",
            "Count who is still at risk under each answer, and whether it makes things easier for an attacker. Then look for the one that puts pressure on Tumblewick without giving the details away.",
          ],
        },
        {
          kind: "compose",
          id: "update",
          title: "The update for Rowan",
          prompt: "Pick one sentence for each slot. The update builds as you go. From Rowan's update: report sent 3 March, two reminders, no reply; export page off on 4 March; booking check fixed on 10 March. From Rowan's email: test accounts only, no real schools' bookings.",
          to: "Rowan Hale, Operations Director, Kilnworth School Trips",
          subject: "Update: the test findings, and where the disclosure stands",
          greeting: "Hi Rowan,",
          signoff: "Lead operator, {callsign}",
          slots: [
            {
              label: "The findings",
              options: [
                { text: "Our test of trips.kilnworth.range found four issues: the export page, other schools' bookings, the contact form and the version in the footer. We have scored all four of them Critical, so that the board funds every one of the fixes quickly.", reason: "That is the inflation you turned down. Each score has to be honest." },
                {
                  text: "Our test of trips.kilnworth.range found four issues: the export page (Critical), other schools' bookings by changing the number (High), the contact form with no limit (Medium), and the version in the footer (Low).",
                  correct: true,
                  reason: "Every finding, honestly scored, in the order to fix them.",
                },
                { text: "Our test of trips.kilnworth.range found one issue worth your time, the export page. The other three are too small to bother Pavel with: we mention them only so that you know we looked, and none of them needs to go on his list, now or later on.", reason: "All four are real findings. Low and Medium still get fixed, just later." },
              ],
            },
            {
              label: "Where Kilnworth stands",
              options: [
                {
                  text: "Kilnworth is protected from the two worst: Pavel switched off the export page on 4 March and fixed the booking check on 10 March. The contact form limit and the footer are still to do.",
                  correct: true,
                  reason: "What is fixed, when, and what is left, from Rowan's update.",
                },
                { text: "Everything is fixed now, so there is nothing left on the list for Pavel to do: the export page, the booking check, the contact form limit and the footer were all finished by 10 March, and Kilnworth can tell its schools that the site is safe.", reason: "Only the export page and the booking check are done. The Medium and the Low are still open." },
                { text: "(Leave it out: Rowan knows what Pavel has done.)", leaveOut: true, reason: "The update is the record of what is fixed and what is not. Say it." },
              ],
            },
            {
              label: "How we handled the data",
              options: [
                { text: "We opened a few real schools' bookings as well, to show the board how serious it was. We picked three schools at random, read the names and dates in each booking, and closed them again without changing or saving anything.", reason: "You turned that down, and it never happened." },
                { text: "We kept a copy of the full export, so you can see for yourself what anyone could get. It is on Freya's laptop, behind a password, and we can send it to you, to Pavel or to the board whenever it would be useful to have it.", reason: "Freya kept nothing, and keeping it would be taking more data than the proof needs." },
                {
                  text: "We proved each issue with teacher01 and teacher02, and on the export page looked only at the column headings and the row count. We kept no bookings and opened no real school's records.",
                  correct: true,
                  reason: "Proof without taking more data, inside Rowan's rules.",
                },
              ],
            },
            {
              label: "The disclosure so far",
              options: [
                {
                  text: "The export flaw is in Tumblewick Bookings 4.2.1, which other companies run too, so we reported it privately to security@tumblewick.range on 3 March and sent two reminders. Tumblewick has not replied.",
                  correct: true,
                  reason: "Private first, to the right contact, with the dates.",
                },
                { text: "We posted the flaw in Tumblewick Bookings 4.2.1 online on 3 March, so that the other companies that run it could protect themselves. Tumblewick can read it there like everybody else, and a public post is the quickest way to get a fix.", reason: "That never happened, and it would have armed attackers before any fix." },
                { text: "We emailed help@tumblewick.range on 3 March and left it with them.", reason: "The report went to the security contact, and leaving it is not the end of the job." },
              ],
            },
            {
              label: "What happens next",
              options: [
                { text: "Next, we publish the full working details, since Tumblewick has had its chance and more. We will post the exact request that opens the export page, so that every company can test its own site.", reason: "That arms attackers against the companies still exposed." },
                { text: "(Leave it out: Kilnworth is safe now, so the rest is not our problem.)", leaveOut: true, reason: "Other companies are still exposed. Rowan should know you are still on it, and how." },
                {
                  text: "Next, we escalate to a CERT, a neutral coordinator, to press Tumblewick for a fix and agree when the details go public. We will not publish a working exploit.",
                  correct: true,
                  reason: "The responsible escalation, said plainly.",
                },
              ],
            },
          ],
          hints: [
            "Rowan needs every finding honestly scored, what is fixed and what is left, how the data was handled, where the disclosure stands, and what happens next.",
            "Check each score against your bands and each date against Rowan's update of 2 June. For where Kilnworth stands, count what Pavel has fixed and what he has not. For what happens next, compare with your last answer.",
          ],
          solved: "That is an update Rowan can take to the board: honest scores, real progress, careful handling, and a disclosure still on the right path.",
        },
      ],
    },
  ],
  reflection: [
    {
      q: "Why was the export page Critical but the bookings flaw only High, when both show pupils' names?",
      idea: "Scoring severity",
      options: [
        { text: "Because the export page was found first in the test, and the first finding always goes in the top band.", reason: "Order found has nothing to do with it. Ease and damage do." },
        { text: "The export needs no login and gives everything; the bookings flaw needs a teacher account first.", correct: true, reason: "Right. Severity weighs how easy it is against how bad it is." },
        { text: "Because the export page is in Tumblewick's code, and flaws in someone else's code are always scored higher.", reason: "Whose code it is does not change the score." },
        { text: "Because the bookings flaw only shows one booking at a time, and so it can never reach the top band at all.", reason: "Any flaw can be Critical if it is easy enough and bad enough. This one needs an account first." },
      ],
    },
    {
      q: "Why does the bookings finding put severity and impact before the steps to reproduce?",
      idea: "Writing it so it gets fixed",
      options: [
        { text: "Because the steps to reproduce are the least important part, and can usually be left out of a report.", reason: "They matter: they let Pavel see it and check his fix. They just come after the why." },
        { text: "Because the severity band is the longest part of the finding, so it reads better near the top.", reason: "Length has nothing to do with it." },
        { text: "Because the steps should only be read by Rowan, who reads to the end of a report, and never by Pavel.", reason: "Pavel needs the steps most of all. They come after he knows why it matters." },
        { text: "A busy reader needs to know how urgent it is and why before how to see it.", correct: true, reason: "Right. What, where, how serious, why, how to see it, how to fix it." },
      ],
    },
    {
      q: "Freya wanted to open real schools' bookings to make the report stronger. Why was no the right answer?",
      idea: "Proof without more data",
      options: [
        { text: "The test accounts already prove it, and real bookings mean taking more data than the proof needs.", correct: true, reason: "Right. Clear steps are proof enough. Never help yourself to more." },
        { text: "Because screenshots are never allowed in a finding report, whatever they happen to show.", reason: "Screenshots of test data are fine. The problem is whose data." },
        { text: "Because real bookings would have taken far too long to find, with thousands of them on the site.", reason: "Time is not the reason. It is real children's records." },
        { text: "Because Pavel would not have understood a screenshot as well as he understands written steps to follow.", reason: "That is not the reason. Taking real data is." },
      ],
    },
    {
      q: "Tumblewick had a help desk address on its contact page. Why send the report to security@ instead?",
      idea: "Report privately to the right contact",
      options: [
        { text: "Because the help desk only answers people who have paid for Tumblewick Bookings, and Kilnworth may not have.", reason: "That is not shown anywhere, and not the reason." },
        { text: "Because security@ is always answered faster than any other address a company has, whatever its size.", reason: "Speed is not the point. The right inbox is." },
        { text: "Its security.txt and policy name security@ for this, so it reaches the people who fix it.", correct: true, reason: "Right. A published security contact is how a company invites reports." },
        { text: "Because the help desk would publish the report on Tumblewick's website, and security@ would not.", reason: "Nothing says that. Use the contact the policy names." },
      ],
    },
    {
      q: "Tumblewick stayed silent past its own 90 days. Why escalate to a CERT rather than publish?",
      idea: "When it isn't simple",
      options: [
        { text: "Because publishing details about any flaw is against the law in every case, whatever the vendor does.", reason: "Good-faith coordinated disclosure is normal practice. The reason is the users still exposed." },
        { text: "Other companies are still exposed; a CERT can press for a fix without arming attackers.", correct: true, reason: "Right. Escalate through a neutral coordinator; never weaponise the flaw." },
        { text: "Because a CERT will pay a reward for the report, and publishing it would mean losing that reward.", reason: "Disclosure is about getting it fixed, reward or not." },
        { text: "Because once 90 days have passed, only a CERT is allowed to know anything about the flaw at all.", reason: "That is not a rule. A CERT is the responsible next step, not a gatekeeper." },
      ],
    },
  ],
  debrief: {
    flag: "flag{scored_written_disclosed}",
    summary:
      "You scored four findings honestly into four bands and kept them honest under pressure, wrote one up in the order a busy developer acts on, proved it without taking real children's data, found the vendor's published security contact, wrote a private report that helps rather than threatens, and escalated through a CERT when the vendor went silent, then told Rowan exactly where things stand.",
    talk: [
      "Rowan wanted every finding marked Critical to win the board's money. How else could you help a client make the case for fixing a Medium or a Low?",
      "Freya felt the test accounts looked tame. What makes a finding convincing without touching anyone's real data?",
      "Tumblewick never answered. What could a company do, before anything goes wrong, so a researcher's report never goes unanswered?",
    ],
  },
  recap: { title: "What you have done so far", stage: [0, 1, 2] },
};
