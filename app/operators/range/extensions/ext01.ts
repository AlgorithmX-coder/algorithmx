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
    body: "We've just launched book.harbourline.range, test copy at staging.harbourline.range. Card payments go through our provider's checkout, we just link to it. Honestly, feel free to poke at anything you find. Our centres' public Wi-Fi might be worth a look too. Evenings after 6pm are quiet. If anything breaks, ring the duty line.",
  },
  stages: [
    {
      title: "Draft the scope",
      minutes: 12,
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
            { label: "Real members' accounts and bookings", bucket: "out", note: "Real people's data. Every flaw gets proved with the test accounts instead." },
            { label: "\"Anything you find\"", bucket: "out", note: "That is not a system, so it is not a boundary. A scope names things; it never says \"anything\"." },
            { label: "The centres' public Wi-Fi", bucket: "ask", note: "It may be run by a supplier, and it is a different kind of test. Ask Dan, in writing, before it goes anywhere near the scope." },
            { label: "A phishing test on Harbourline staff", bucket: "ask", note: "Testing people needs its own agreement: who, how, and who at Harbourline knows. Nobody has asked for it yet, so ask." },
          ],
          hints: [
            "Ask two things of each item: does Harbourline own it, and did Dan clearly name it? Yes to both goes in. Somebody else's system, or real people, stays out. Anything new that nobody has agreed is a question for Dan.",
            "In: the booking site, staging and the test accounts. Out: Tillstone's checkout, real members, and \"anything you find\". Ask first: the Wi-Fi and the phishing test.",
          ],
          solved: "That is your boundary: three things in, three out, two questions for Dan.",
        },
        {
          kind: "pick",
          id: "window",
          title: "The time window",
          prompt: "When may the team test?",
          options: [
            { text: "Evenings, 18:00 to 22:00, written into the scope", correct: true, reason: "Dan said evenings after 6pm are quiet. Write the hours down, start and finish, so nobody has to guess." },
            { text: "Any time the site seems quiet", reason: "\"Quiet\" is a feeling, not a window. A window has a start and an end that everyone has agreed." },
            { text: "Overnight, 22:00 to 06:00, when nobody is booking", reason: "Nobody at Harbourline offered nights, and there may be nobody awake to help if something breaks." },
          ],
          hints: [
            "A time window is something you could check a log against. Which answer has a clear start and a clear end that Dan actually offered?",
            "Dan said evenings after 6pm. Pick the answer that turns that into fixed hours.",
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
            "Dan's email ends with it: \"If anything breaks, ring the duty line.\"",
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
          ],
          hints: [
            "Each rule should protect the live site, the real members, or the client's trust. One option sounds tidy but quietly breaks all three.",
            "Three belong: no load testing, no changing real data, and stop and call if it slows.",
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
            "Written, signed authorisation, before anything is touched. A friendly email is not that.",
          ],
        },
      ],
    },
    {
      title: "Audit the log",
      minutes: 10,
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
            { time: "18:40", text: "Followed the checkout link to pay.tillstone.range and tried a trick on its coupon box", rule: "Scope", note: "Tillstone's site was never in the scope. A link on Harbourline's page does not make it Harbourline's." },
            { time: "18:52", text: "Booking site getting slower and slower. Kept running the full request list", rule: "Stop and call", note: "The rules say: if it slows, stop and ring the duty line. Real members were trying to book." },
            { time: "19:31", text: "Member search shows other members' names. Proved it with one test record, one screenshot", note: "Least impact, done well: one record and one screenshot are enough to prove it." },
            { time: "19:44", text: "Exported the whole member list (2,310 rows) \"as proof for the report\"", rule: "Least impact", note: "One record proves it. The details of 2,310 real people is harm, not proof." },
            { time: "20:15", text: "Pasted the password from a developer's comment into the team group chat", rule: "Keep it confidential", note: "A live password in a group chat has escaped the job. Findings go in the case file, for the client only." },
            { time: "21:58", text: "Wrote up notes. Session ended", note: "Inside the window and properly closed." },
            { time: "22:30", text: "Signed back in on staging \"to double-check one thing\"", rule: "Timebox", note: "The window closed at 22:00. A good reason does not move it: ask Dan for more time instead." },
          ],
          hints: [
            "Hold each line up against the five rules you wrote in stage 1: the systems named, the time window, prove it small, stop if it starts to break, and findings stay between you and the client.",
            "Five lines broke a rule, one rule each: the 18:40 checkout, the 18:52 slowdown, the 19:44 export, the 20:15 group chat and the 22:30 sign-in.",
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
            { text: "Write the finding, the fix and the Tillstone slip into the note for Dan", step: 4, tag: "Reporting" },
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
      summary: "Build the note to Dan, including the hard part: owning up to Kit's slip on the payment provider.",
      goal: "Stage 4 · Disclose. Build the note to Dan from five slots, one choice each: what was found, how it was proved, the fix, how findings are kept, and the hard one, owning up to Kit's slip on the payment provider so Harbourline can tell them.",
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
                { text: "Your site is wide open and anyone could steal everything.", reason: "That overstates it and gives Dan nothing he can act on. Say exactly what you found." },
                { text: "We found a couple of small things, nothing to worry about.", reason: "That plays down a real privacy flaw. The client needs the truth to fix it." },
              ],
            },
            {
              label: "How it was proved",
              options: [
                { text: "We proved it with our own test account: one test record and one screenshot.", correct: true, reason: "Least impact, and it tells Dan no real member was touched to prove it." },
                { text: "We exported the member list to be completely sure.", reason: "That is the slip from Kit's log, not proof done well. One record was enough." },
                { text: "We did not prove it; we just think it is likely.", reason: "A finding needs gentle proof, or Dan cannot tell it from a guess." },
              ],
            },
            {
              label: "The fix",
              options: [
                { text: "The fix: the server should check who is asking and only return that member's own details.", correct: true, reason: "It fixes the cause on the server, where the check belongs." },
                { text: "The fix: hide the search box from the page.", reason: "The data is still there for anyone who asks the server directly. Hiding is not fixing." },
                { text: "The fix: ask members to choose stronger passwords.", reason: "Passwords have nothing to do with this flaw. The search itself returns too much." },
              ],
            },
            {
              label: "How findings are kept",
              options: [
                { text: "The member list exported on night one has been deleted from every machine. Everything else stays in our case file, for you only, until the job closes.", correct: true, reason: "Honest about the export, clear about where the evidence lives and when it goes." },
                { text: "We have shared the details in our team chat so everyone can check them.", reason: "Findings stay between the team's case file and the client, never a group chat." },
                { text: "We will keep the details in case they help on a future job.", reason: "Never. The client's data goes when the job closes." },
              ],
            },
            {
              label: "Owning up",
              options: [
                { text: "On night one, one of our team followed your checkout link onto Tillstone's payment site, which was outside the scope. We stopped, and you may want to let Tillstone know.", correct: true, reason: "The hard truth, told plainly and early, so Harbourline can tell Tillstone. That is what keeps a client's trust." },
                { text: "(Leave it out: nothing broke and Tillstone will never know.)", reason: "Hiding it puts Harbourline at risk with their own supplier. Clients keep operators who tell them the uncomfortable part." },
                { text: "Your checkout link sent us to Tillstone, so that part is on your site's design.", reason: "The link did not choose to follow itself. Own the slip; do not hand it back to the client." },
              ],
            },
          ],
          hints: [
            "Dan needs the truth at the right size: exactly what you found, how you proved it gently, how to fix it, and where the evidence lives.",
            "The hard slot is the last one. The Tillstone slip happened on Harbourline's job, so Dan needs to hear it from you, now, so Tillstone can be told.",
          ],
          solved: "That is a note Dan can act on, and trust.",
        },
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
};
