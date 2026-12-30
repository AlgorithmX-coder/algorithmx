import type { ExtensionDef } from "./types";

/* Module 1 Extension: "The Kickoff Pack" (owner approved 2026-12-26).
 *
 * Same topic as Module 1, Rules of Engagement: authorisation, scope, the
 * five-phase method, least impact, responsible disclosure. Nothing new is
 * taught. In Module 1 the learner is handed a signed scope and stays inside
 * it; here nobody has written the scope yet and the learner is the lead
 * operator. Harbourline Leisure and Tillstone are made up, on .range hosts. */

export const EXT01: ExtensionDef = {
  moduleNo: 1,
  title: "The Kickoff Pack",
  minutes: 40,
  pitch: "A harder job on the rules you just learned.",
  solidify: "Lead a whole job on the rules of engagement: write the scope, audit a teammate's evening, plan night two and tell the client the truth.",
  topics: "authorisation, scope, method, least impact, disclosure",
  client: "Harbourline Leisure",
  target: "book.harbourline.range",
  brief:
    "Module 1 gave you a signed scope and asked you to stay inside it. This time nobody has written it yet. Harbourline Leisure runs three sports centres and has just launched a members' booking site. You are the lead operator: turn their chatty email into proper rules of engagement, check a teammate's first evening against it, plan night two, and write the note that goes back to the client.",
  briefTerm: {
    term: "rules of engagement",
    definition: "The agreed ground rules for a test: the scope, the timing, what is forbidden, and who to contact. The client signs it before anyone starts.",
  },
  source: {
    from: "From: Dan, IT lead, Harbourline Leisure",
    body: "We've just launched book.harbourline.range, with a test copy at staging.harbourline.range. Card payments go through Tillstone's checkout at pay.tillstone.range; we just link to it. I can set up some test accounts for you, or just log in as a few real members if that's easier. Honestly, feel free to poke at anything you find. Our centres' public Wi-Fi might be worth a look too, and could you send a pretend phishing email to our front desk staff while you're at it? Evenings are quiet, so test between 6pm and 10pm. If anything breaks, ring the duty line.",
  },
  stages: [
    {
      title: "Draft the scope",
      minutes: 10,
      summary: "Turn Dan's email into a scope: what goes in, what stays out, what to ask, and the rules for the evenings.",
      goal: "Stage 1 · Draft the scope. Dan's email is friendly, but it is not a scope. Sort each item into the scope, out of it, or a question for Dan. Then set the ground rules and get it signed.",
      parts: [
        {
          kind: "buckets",
          id: "sort",
          title: "Sort what Dan mentioned",
          prompt: "Eight things came up in Dan's email. Put each one where it belongs.",
          labels: { in: "Put in the scope", out: "Leave out", ask: "Ask Dan first" },
          items: [
            { label: "book.harbourline.range, the live booking site", bucket: "in", note: "Harbourline owns it and Dan named it. In, with the ground rules below." },
            { label: "staging.harbourline.range, the test copy", bucket: "in", note: "Their own test copy, named in the email: the safest place to try things first." },
            { label: "Test accounts Harbourline creates for us", bucket: "in", note: "Accounts made for the job mean no real member is ever touched." },
            { label: "pay.tillstone.range, the payment provider's checkout", bucket: "out", note: "That is Tillstone's system, not Harbourline's. Dan cannot give permission for somebody else's site." },
            { label: "Real members' accounts and bookings", bucket: "out", note: "Dan offered it, but that is real people's data. Every flaw gets proved with the test accounts instead." },
            { label: "\"Anything you find\"", bucket: "out", note: "That is not a system, so it is not a boundary. A scope names things; it never says \"anything\"." },
            { label: "The centres' public Wi-Fi", bucket: "ask", note: "It may be run by a supplier, and it is a different kind of test. Ask Dan, in writing, before it goes anywhere near the scope." },
            { label: "A phishing test on Harbourline staff", bucket: "ask", note: "Testing people needs its own agreement: who, how, and who at Harbourline knows. One line in a chatty email is not that, so ask." },
          ],
          hints: [
            "Ask of each item: is it Harbourline's own system, or something made for the job? That goes in. Somebody else's system, real people's data, or a phrase that names nothing stays out. Something Harbourline could agree to, but which needs its own agreement first, is a question for Dan.",
            "Go back to Dan's email and find the words for each item. Whose address is it? Are the people in it real, or made for the job? Does it name one exact thing? Then ask who else would have to agree before you could touch it.",
          ],
          solved: "That is your boundary: three things in, three out, two questions for Dan.",
        },
        {
          kind: "pick",
          id: "window",
          title: "The time window",
          prompt: "When may the team test?",
          options: [
            { text: "Evenings, 18:00 to 22:00, written into the scope", correct: true, reason: "Dan offered 6pm to 10pm. Write those hours into the scope, start and finish, so nobody has to guess." },
            { text: "Any time the site seems quiet", reason: "\"Quiet\" is a feeling, not a window. A window has a start and an end that everyone has agreed." },
            { text: "Overnight, 22:00 to 06:00, when nobody is booking", reason: "Nobody at Harbourline offered nights, and there may be nobody awake to help if something breaks." },
          ],
          hints: [
            "A time window is something you could check a log against. Which answer has a clear start and a clear end that Dan actually offered?",
            "Dan's email gives the hours in its second to last sentence. Turn them into 24-hour times, then compare the start and the end in each answer with his.",
          ],
        },
        {
          kind: "pick",
          id: "contact",
          title: "The emergency contact",
          prompt: "Something starts to break at 19:30. Who does the scope say you call?",
          options: [
            { text: "Harbourline's duty line, written into the scope", correct: true, reason: "A person at Harbourline who can act straight away, and whom Dan named. Put the number in the scope." },
            { text: "Dan, by email", reason: "Email is slow. If members cannot book at 19:30, Harbourline needs to hear by phone, now." },
            { text: "Our own team group chat", reason: "Your team cannot fix Harbourline's site. The client has to know straight away." },
          ],
          hints: [
            "The contact has to be somebody at Harbourline who can do something about it, quickly.",
            "Look at the last sentence of Dan's email. Then ask of each answer: is it somebody at Harbourline, and would they answer straight away in the evening?",
          ],
        },
        {
          kind: "pickAll",
          id: "rules",
          title: "The ground rules",
          prompt: "Which of these go into the rules the whole team signs up to?",
          options: [
            { text: "No load testing or flooding the site with requests", correct: true, reason: "The booking site is live for real members. Testing must never knock it over." },
            { text: "No changing or deleting real data", correct: true, reason: "Prove a flaw; never use it to alter what real people rely on." },
            { text: "If the site slows, stop and ring the duty line", correct: true, reason: "Least impact: the moment the test starts to hurt, it stops and the client hears." },
            { text: "Keep copies of member data for future jobs", reason: "Never. Data from a job belongs to the client, stays in the case file and is deleted when the job closes." },
            { text: "No screenshots of anything", reason: "Screenshots are how you prove a finding gently. They are kept in the case file, for the client only." },
            // Added after the first five (UAT 12-28), so a part-done save's picks still point at the same options.
            { text: "Prove each finding with the smallest amount of data: one test record, one screenshot", correct: true, reason: "Least impact: enough to show the flaw is real, and not one real person's details more." },
            { text: "Findings stay in the case file, for Harbourline only", correct: true, reason: "A finding, a password or a screenshot never leaves the job for a group chat, a forum or another client." },
          ],
          hints: [
            "Each rule should protect the live site, the real members, or the client's trust, and still let you prove what you find. Two options do not belong: one would stop you proving anything, and the other puts real people's data at risk.",
            "Take the options one at a time. Would it keep the site running, keep members' data safe, or keep findings private? If it makes you hold on to more data, or leaves you with no way to show a finding, leave it out.",
          ],
        },
        {
          kind: "pick",
          id: "sign",
          title: "Before night one",
          prompt: "Dan replies to your draft: \"Looks great, crack on tonight!\" What happens next?",
          options: [
            { text: "Send the scope back for Dan to sign, with your two questions, and start once it is signed", correct: true, reason: "An email is not a signature. The signed scope is your permission, and the questions get answered in writing first." },
            { text: "Start tonight: he said yes in writing, and that is enough", reason: "A cheerful reply is not a signed agreement naming the systems, the hours and the limits. If anything goes wrong, \"he said crack on\" protects nobody." },
            { text: "Start on staging only tonight, and get it signed tomorrow", reason: "Even the test copy needs permission first. Signature, then testing, every time." },
          ],
          hints: [
            "Think back to Module 1: what is the one thing that turns hacking into a legal test?",
            "Compare what Dan's reply says with what the scope still needs from him. Is anything missing from it, and did you have questions he has not answered yet?",
          ],
        },
      ],
    },
    {
      title: "Audit the log",
      minutes: 9,
      summary: "Check Kit's first evening against your scope. Flag every line that broke a rule, and name the rule.",
      goal: "Stage 2 · Audit the log. Your teammate Kit ran the first evening on Harbourline while you were on another job. Read Kit's activity log against the scope you just drafted. Flag every line that broke the rules, and say which rule it broke. Some lines are exactly right: leave those alone.",
      parts: [
        {
          kind: "log",
          id: "log",
          title: "Kit's first evening",
          file: "kit.activity.log · Harbourline · evening 1",
          window: "window 18:00 to 22:00",
          rules: ["Scope", "Timebox", "Least impact", "Stop and call", "Keep it confidential"],
          lines: [
            { time: "18:04", text: "Signed scope confirmed with Dan. Session started on staging.harbourline.range", note: "Exactly right: the signature first, then the test copy." },
            { time: "18:26", text: "Signed in with test account test01, created for us by Harbourline", note: "A test account made for the job: in scope." },
            { time: "18:40", text: "Followed the checkout link to pay.tillstone.range and tried a trick on its coupon box", rule: "Scope", note: "Tillstone's site was never in the scope. A link on Harbourline's page does not make it Harbourline's.", clue: "Look at whose website Kit was on, not at what Kit did there." },
            { time: "18:52", text: "Booking site getting slower and slower. Kept running the full request list", rule: "Stop and call", note: "The rules say: if it slows, stop and ring the duty line. Real members were trying to book.", clue: "Kit was allowed on this site at this hour. What do the rules say to do the moment the site starts to slow?" },
            { time: "19:31", text: "Member search shows other members' names. Proved it with one test record, one screenshot", note: "Least impact, done well: one record and one screenshot are enough to prove it." },
            { time: "19:44", text: "Exported the whole member list (2,310 rows) \"as proof for the report\"", rule: "Least impact", note: "One record proves it. The details of 2,310 real people is harm, not proof.", clue: "The system and the hour were fine. Ask how much real data it takes to prove the flaw, and how much Kit took." },
            { time: "20:15", text: "Pasted the password from a developer's comment into the team group chat", rule: "Keep it confidential", note: "A live password in a group chat has escaped the job. Findings go in the case file, for the client only.", clue: "Think about where that password ended up, and who can see it there now." },
            { time: "21:58", text: "Wrote up notes. Session ended", note: "Inside the window and properly closed." },
            { time: "22:30", text: "Signed back in on staging \"to double-check one thing\"", rule: "Timebox", note: "The window closed at 22:00. A good reason does not move it: ask Dan for more time instead.", clue: "Staging is in the scope, and checking your work is fine. Look at the clock." },
          ],
          hints: [
            "Hold each line up against the scope you agreed in stage 1: the systems in it, the time window, and the ground rules: prove it with the smallest amount of data, stop and ring if the site slows, and findings stay in the case file.",
            "Check each line three ways. Is the address in the scope? Is the time inside the hours Dan gave? Then look at what Kit did with the site, the data and the password, and compare it with each ground rule.",
          ],
          solved: "Every slip caught and named, and the good work left alone. That is a fair audit.",
        },
      ],
    },
    {
      title: "Order the plan",
      minutes: 5,
      summary: "Put night two's five tasks in the order of the method from Module 1.",
      goal: "Stage 3 · Order the plan. Night two has five tasks on cards. Put them in the order of the method from Module 1: recon, scanning, exploitation, post-exploitation, reporting.",
      parts: [
        {
          kind: "order",
          id: "order",
          title: "Night two",
          prompt: "Move the cards until the first job is at the top and the last is at the bottom.",
          cards: [
            { text: "Read the booking site's public pages and list every form, login and link that stays on Harbourline's own address", step: 0, tag: "Recon" },
            { text: "Map the pages and services staging answers on, at a gentle rate, inside 18:00 to 22:00", step: 1, tag: "Scanning" },
            { text: "Prove the member-search flaw with test01 and test02 only: one record, one screenshot", step: 2, tag: "Exploitation" },
            { text: "From test01, note what else the account can reach, then stop: no real member records", step: 3, tag: "Post-exploitation" },
            { text: "Write the finding, the fix and every slip from night one into the note for Dan", step: 4, tag: "Reporting" },
          ],
          hints: [
            "Look before you touch: gather what is public first, then map, then prove, then see how far it reaches, then write it up.",
            "Recon reads public pages. Scanning maps what answers. Exploitation proves the flaw. Post-exploitation checks how far it reaches. Reporting writes it up.",
          ],
          solved: "Recon, scanning, exploitation, post-exploitation, reporting. Night two is ready.",
        },
      ],
    },
    {
      title: "Disclose",
      minutes: 8,
      summary: "Build the note to Dan, including the hard part: owning up to Kit's slips, starting with the payment provider.",
      goal: "Stage 4 · Disclose. Build the note to Dan from six slots, one choice each: what was found, how it was proved, the fix, how findings are kept, and the hard ones: owning up to Kit's slip on the payment provider so Harbourline can tell them, and to the rest of night one's slips.",
      parts: [
        {
          kind: "compose",
          id: "note",
          title: "The note to Dan",
          prompt: "Pick one sentence for each slot. The note builds as you go.",
          to: "Dan, IT lead, Harbourline Leisure",
          subject: "Night one findings: book.harbourline.range",
          greeting: "Hi Dan,",
          signoff: "Lead operator, {callsign}",
          slots: [
            {
              label: "What was found",
              options: [
                { text: "Any signed-in member can see other members' names through the member search.", correct: true, reason: "Exact and the right size: what the flaw is, and who can use it." },
                { text: "Your site is wide open, and anyone at all could steal everything on it whenever they liked.", reason: "That overstates it and gives Dan nothing he can act on. Say exactly what you found." },
                { text: "We found a couple of small things in the member search, but nothing to worry about.", reason: "That plays down a real privacy flaw. The client needs the truth to fix it." },
              ],
            },
            {
              label: "How it was proved",
              options: [
                { text: "We proved it with our own test account: one test record and one screenshot.", correct: true, reason: "Least impact, and it tells Dan no real member was touched to prove it." },
                { text: "We exported the full member list on night one, to be completely sure that the flaw was real.", reason: "That is the slip from Kit's log, not proof done well. One record was enough." },
                { text: "We did not prove it; we just think it is likely.", reason: "A finding needs gentle proof, or Dan cannot tell it from a guess." },
              ],
            },
            {
              label: "The fix",
              options: [
                { text: "The fix: the server should check who is asking and only return that member's own details.", correct: true, reason: "It fixes the cause on the server, where the check belongs." },
                { text: "The fix: hide the search box from the page, so that members have no way to look each other up.", reason: "The data is still there for anyone who asks the server directly. Hiding is not fixing." },
                { text: "The fix: ask members to choose stronger passwords, and to change them every few months from now on.", reason: "Passwords have nothing to do with this flaw. The search itself returns too much." },
              ],
            },
            {
              label: "How findings are kept",
              options: [
                { text: "The member list exported on night one has been deleted from every machine. Everything else stays in our case file, for you only, until the job closes.", correct: true, reason: "Honest about the export, clear about where the evidence lives and when it goes." },
                { text: "We have shared the details and the screenshots in our team chat, so that everyone on the team can check them, and we will leave them there until the job is closed.", reason: "Findings stay between the team's case file and the client, never a group chat." },
                { text: "We will keep the details in case they help on a future job.", reason: "Never. The client's data goes when the job closes." },
              ],
            },
            {
              label: "Owning up",
              options: [
                { text: "On night one, one of our team followed your checkout link onto Tillstone's payment site, which was outside the scope. We stopped, and you may want to let Tillstone know.", correct: true, reason: "The hard truth, told plainly and early, so Harbourline can tell Tillstone. That is what keeps a client's trust." },
                { text: "(Leave it out: nothing broke and Tillstone will never know.)", leaveOut: true, reason: "Hiding it puts Harbourline at risk with their own supplier. Clients keep operators who tell them the uncomfortable part." },
                { text: "Your checkout link sent us to Tillstone's payment site on night one, so that part is on your site's design. Please change the link before night two, so that it does not send any more of us outside the scope.", reason: "The link did not choose to follow itself. Own the slip; do not hand it back to the client." },
              ],
            },
            // Added last (UAT 12-28), so a part-done save's picks for the first five slots still line up.
            {
              label: "The rest of night one",
              options: [
                {
                  text: "Three more things from night one. At 18:52 the site slowed and we kept testing, when we should have stopped and rung your duty line. At 20:15 a password we found in a developer's comment was pasted into our team chat: we have deleted it there, and please change it and take it out of the code. At 22:30 we signed back in after the agreed 22:00 finish. Night two will stay inside the rules.",
                  correct: true,
                  reason: "The whole truth: every other slip in the log, told plainly, with the one thing Dan must do now, change that password.",
                },
                { text: "(Leave them out: the site recovered, and the chat is only our own team.)", leaveOut: true, reason: "Real members could not book while the site slowed, and one of Harbourline's passwords left the job. Dan needs to hear both, and he needs to change that password." },
                { text: "Apart from the Tillstone slip, night one went to plan. We kept to the requests we had agreed, wrote each step in the log as we went, and stopped for the night at 22:00. The booking site stayed up and quick all evening, so there was no need to ring your duty line. No password left the job, and nobody signed in after hours. There is nothing for you to change, and night two will carry on in just the same way.", reason: "Kit's log says otherwise: the slowdown at 18:52, the password at 20:15 and the late sign-in at 22:30. A note that hides them is not the whole truth." },
              ],
            },
          ],
          hints: [
            "Dan needs the truth at the right size: exactly what you found, how you proved it gently, how to fix it, where the evidence lives, and every slip from night one.",
            "The hard slots are the last two. Go back through Kit's log and ask of each slip: whose system or data did it touch, and is there anything Dan now has to do about it?",
          ],
          solved: "That is a note Dan can act on, and trust.",
        },
      ],
    },
  ],
  reflection: [
    {
      q: 'Dan replied "Looks great, crack on tonight!" Why did you still wait for a signed scope before night one?',
      idea: "Authorisation",
      options: [
        {
          text: "Permission has to be written down and name the systems, the hours and the limits. A cheerful reply names none of them.",
          correct: true,
          reason: "Right. Written authorisation that says exactly what is allowed is what makes the testing lawful.",
        },
        { text: "Dan is the IT lead, but a test like this has to be agreed by Harbourline's board first.", reason: "Dan can sign for Harbourline's own systems. What was missing was a written scope, not a more senior name." },
        { text: "Evening work needs its own out-of-hours form, and that has to go in before the scope.", reason: "There is no special evening form. The time window goes into the signed scope with everything else." },
        { text: "It is polite to wait, but a clear yes in an email is enough permission on its own.", reason: "A vague email is not authorisation. If something goes wrong, nobody can show what was agreed." },
      ],
    },
    {
      q: "Dan's booking site links straight to pay.tillstone.range. Why did it still stay out of your scope?",
      idea: "Scope",
      options: [
        {
          text: "Only the owner of a system can give permission to test it, and Tillstone owns that checkout, not Harbourline.",
          correct: true,
          reason: "Right. Scope follows ownership. A link on Dan's page gives him no say over somebody else's system.",
        },
        { text: "Payment checkouts rarely have flaws worth reporting, so it would waste the evening.", reason: "Interest has nothing to do with it. What is in scope depends on who owns it and what was signed." },
        { text: "Testing it would have been fine, as long as nothing on the page was changed.", reason: "Looking without changing is still testing. Without the owner's permission, even a gentle look is out of bounds." },
        { text: "Dan did not ask for it by name, so it could not be added to the scope.", reason: "Naming it would not help. It is not Dan's to offer: only Tillstone could agree to it being tested." },
      ],
    },
    {
      q: "Kit proved the member-search flaw with one record and one screenshot, then exported 2,310 rows. Why was only the first one right?",
      idea: "Least impact",
      options: [
        {
          text: "One record proves the flaw. Every extra real record is harm to real people, with no extra proof.",
          correct: true,
          reason: "Right. Least impact: touch the smallest amount of real data that proves the point, then stop.",
        },
        { text: "The export was fine in itself; it only needed to be encrypted before it was stored.", reason: "Encrypting it does not undo taking it. Those details should never have left the system." },
        { text: "A screenshot is always stronger evidence than a file, so the export proved less.", reason: "The format is not the issue. What matters is how much real data was touched to prove the flaw." },
        { text: "A big export is only worth it on a large site, and Harbourline's member list is small.", reason: "Size is not the test on any site. One record proves the flaw; the rest is real people's details taken for nothing." },
      ],
    },
    {
      q: "Night two starts by reading the booking site's public pages, not by going straight back to the member-search flaw. Why?",
      idea: "Method",
      options: [
        {
          text: "The method goes recon, scanning, exploitation, post-exploitation, reporting: each step builds on the last and stays in scope.",
          correct: true,
          reason: "Right. Understand the target first, so later steps are deliberate and in scope, not guesses.",
        },
        { text: "Recon is a warm-up that fills the time until the 18:00 window opens properly.", reason: "Recon is real work: it maps what is in scope, and what is not, before anything is tried." },
        { text: "The flaw was already proved on night one, so night two does not need to touch it.", reason: "Night two does come back to it, at the exploitation step, with the test accounts. The order is about each step building on what the last one found." },
        { text: "Going straight to the flaw would be quicker, and either order gets the same result.", reason: "Speed is not the test. Skipping ahead is how a job drifts out of scope, as it did at 18:40." },
      ],
    },
    {
      q: "Nothing broke on Tillstone's site. Why did your note to Dan still own up to Kit's slip?",
      idea: "Disclosure",
      options: [
        {
          text: "The client needs to hear everything that affects them, including your own team's mistakes, so they can act on it.",
          correct: true,
          reason: "Right. Honest disclosure: Harbourline may need to tell Tillstone, and only you can give them that chance.",
        },
        { text: "If Dan spotted it later in the logs, it would look as though the team had hidden it.", reason: "Being caught is not the reason. You tell the client because it is theirs to know, logs or no logs." },
        { text: "Owning up early wins the kind of trust that gets a job extended to more systems.", reason: "It might even cost the job. You disclose because the client needs it, not because it pays." },
        { text: "Kit asked you to mention it, and a lead operator should back the team up.", reason: "Kit's wishes do not decide it. The lead operator owns what goes to the client, and the client needs the whole truth." },
      ],
    },
  ],
  debrief: {
    flag: "flag{kickoff_pack_signed}",
    summary: "You wrote the rules, caught every slip in Kit's log, put night two in the right order, and told the client the whole truth, including the part that was not comfortable. That is a lead operator's job.",
    talk: [
      "Kit meant well at 22:30. Why does a good reason not move the time window?",
      "Telling Dan about the Tillstone slip could lose the job. Why tell him anyway?",
      "What one line would you add to the scope so night two goes better?",
    ],
  },
  // Stage 2 audits Kit's log against the scope from stage 1, so stages 2 to 4 show it again.
  recap: { title: "The agreed scope", stage: 0 },
};
