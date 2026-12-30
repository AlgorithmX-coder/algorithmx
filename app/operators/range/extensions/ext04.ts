import type { EvidenceDoc, ExtensionDef, LogLine } from "./types";

/* Module 4 Extension: "Who Goes There".
 *
 * Same topic as Module 4, Broken Authentication: user enumeration, no limit
 * on tries, the missing second step, a session the client can edit, and a
 * guessable password reset. Nothing new is taught. In Module 4 the learner
 * broke Caldera's sign-in one step at a time; here they review a sign-in
 * from the defender's side: read the server's own log of a signed test,
 * decide what it proves, sort the fixes the developer suggests, and write
 * the finding. No passwords are guessed and no list of them is shown: the
 * log records what the test showed. Larkspur Climbing is made up, on
 * .range hosts.
 *
 * Fact table (every part is written from this; nothing relies on anything
 * the learner cannot see on screen at that moment):
 *   Client: Larkspur Climbing. Contact: Hana Lindqvist, Digital Manager.
 *     Developer: Owen. Teammate: Zara, who ran the tests yesterday.
 *   Scope (Hana's email): the staging copy, staging.larkspurclimbing.range;
 *     the sign-in, the session and the password reset, with the test
 *     accounts tester01 and tester02 only. Never sign in as anyone else.
 *     Out: the live app larkspurclimbing.range. Log attached: the test
 *     window, 10:00 to 10:45.
 *   The log (12 lines, 6 weaknesses on 7 lines: the two reset codes show
 *     one weakness together, so either line, or both, may be flagged):
 *     10:00:00 window opened (fine)
 *     10:02:10 unknown email: "No account with that email" (tells real from fake)
 *     10:02:31 tester02, wrong password: "Wrong password for this account" (tells real from fake)
 *     10:04:55 tester01 signs in with the right password (fine)
 *     10:06:40 tester02: 50 wrong passwords in 2 minutes, no delay, no lockout, no sign-in (no limit on tries)
 *     10:12:18 tester01 on a new device: no second step, no alert (no second step)
 *     10:15:02 config check: passwords stored as bcrypt hashes (fine)
 *     10:24:03 cookie edited to role staff, no signature: 200, staff rota (session can be edited)
 *     10:31:02 reset code RST-5520 to tester01 (guessable reset code, with the next)
 *     10:31:40 reset code RST-5521 to tester02 (guessable reset code, with the last)
 *     10:38:10 password change asks for the current password (fine)
 *     10:45:00 window closed, both signed out (fine)
 *   Owen's ten changes: five close a weakness (one per weakness), three
 *     only hide one, two cause new harm. */

const LOG: LogLine[] = [
  { time: "10:00:00", text: "Test window opened by Hana Lindqvist. tester01 and tester02 ready on staging", note: "The window opening, signed off by the client. Nothing wrong here." },
  {
    time: "10:02:10",
    text: "POST /login nobody@larkspurclimbing.range · 401 \"No account with that email\"",
    rule: "Tells real from fake",
    note: "The reply says this email has no account. Set beside the reply at 10:02:31, a stranger can tell real emails from fake ones.",
    clue: "Compare these words with the reply at 10:02:31, for an email that does have an account.",
  },
  {
    time: "10:02:31",
    text: "POST /login tester02@larkspurclimbing.range, wrong password · 401 \"Wrong password for this account\"",
    rule: "Tells real from fake",
    note: "The reply admits the account is real. A login that answers differently for real and fake emails hands out a list of accounts.",
    clue: "Compare these words with the reply at 10:02:10, for an email with no account.",
  },
  { time: "10:04:55", text: "POST /login tester01@larkspurclimbing.range, right password · 200 signed in, session cookie set", note: "A normal sign-in with the right password. This is how it should work." },
  {
    time: "10:06:40",
    text: "tester02 · 50 wrong passwords in 2 minutes from one address · each answered at once, no delay, no lockout, no alert",
    rule: "No limit on tries",
    note: "Nothing slowed or stopped the wrong passwords, so a guessing script could run for as long as it liked. No password was found: the weakness is that nothing stopped it.",
    clue: "Read what the server did about the wrong passwords, not how many there were.",
  },
  {
    time: "10:12:18",
    text: "tester01 signed in from a new device · no second step asked, no alert sent",
    rule: "No second step",
    note: "A password alone opened the account on a device it had never seen. With a second step, a guessed or stolen password is not enough.",
    clue: "Look at what the app asked for, and did not ask for, on a device it had never seen.",
  },
  { time: "10:15:02", text: "Config check: passwords stored as bcrypt hashes, never as plain text", note: "A protective setting: even a stolen copy of the database would not hand over the passwords. Nothing wrong here." },
  {
    time: "10:24:03",
    text: "GET /staff/rota · tester01's cookie edited to eyJ1c2VyIjoidGVzdGVyMDEiLCJyb2xlIjoic3RhZmYifQ== (base64 of {\"user\":\"tester01\",\"role\":\"staff\"}, no signature) · 200, staff rota shown",
    rule: "Session can be edited",
    note: "The role lives in the cookie as plain base64 with no signature, and the server believed the edited one. Any member could make themselves staff.",
    clue: "Decode what the cookie says, then look at what the server did with it.",
  },
  {
    time: "10:31:02",
    text: "Forgot password for tester01 · reset code RST-5520 emailed",
    rule: "Guessable reset code",
    together: "reset codes",
    note: "One less than tester02's code, issued seconds later. Codes that run in order let anyone work out the next one from their own.",
    clue: "Compare this code with the one issued at 10:31:40.",
  },
  {
    time: "10:31:40",
    text: "Forgot password for tester02 · reset code RST-5521 emailed",
    rule: "Guessable reset code",
    together: "reset codes",
    note: "One more than tester01's code, issued seconds earlier. Codes that run in order let anyone work out the next one from their own.",
    clue: "Compare this code with the one issued at 10:31:02.",
  },
  { time: "10:38:10", text: "tester01 changed password · current password asked for first", note: "Asking for the current password before a change is right. Nothing wrong here." },
  { time: "10:45:00", text: "Test window closed. tester01 and tester02 signed out", note: "Closed on time, with both test accounts signed out." },
];

/** The whole log, for the later stage that is checked against it. */
const LOG_DOC: EvidenceDoc = {
  tag: "LOG",
  via: "staging.larkspurclimbing.range · attached by Hana",
  title: "Sign-in log, 10:00 to 10:45",
  lines: LOG.map((l) => `${l.time}  ${l.text}`),
};

export const EXT04: ExtensionDef = {
  moduleNo: 4,
  title: "Who Goes There",
  minutes: 40,
  pitch: "A harder job on the sign-in weaknesses you just learned.",
  solidify: "Review a whole sign-in from the defender's side: read the server's log for every weak step, prove what it shows, sort the fixes that close a weakness from those that only hide it, and write the finding.",
  topics: "user enumeration, lockout and rate limits, second steps, sessions, password resets",
  client: "Larkspur Climbing",
  target: "staging.larkspurclimbing.range (sign-in, session and reset, staging only)",
  brief:
    "In Module 4 you broke Caldera's sign-in one step at a time. This time you review one from the defender's side. Larkspur Climbing opens its new member app next month. Zara, on your team, ran the tests on the staging copy yesterday with two test accounts, and Hana has sent the server's own sign-in log. Read it for user enumeration and every other weak step, decide what it really proves, sort the changes Larkspur's developer suggests, and write the finding for Hana.",
  briefTerm: {
    term: "user enumeration",
    definition: "Working out which email addresses have an account from how a login replies. A safe login gives the same reply whether the email has an account or not.",
  },
  source: {
    from: "From: Hana Lindqvist, Digital Manager, Larkspur Climbing",
    body: "Our new member app opens to climbers next month. Before it does, we asked your team to review how it signs people in, on the staging copy at staging.larkspurclimbing.range. You may test the sign-in, the session and the password reset with the two test accounts we made for you, tester01 and tester02. Do not sign in as anyone else, even if you find you could, and stay off the live app at larkspurclimbing.range. I have attached our server's sign-in log for yesterday's test window, 10:00 to 10:45. Owen, our developer, will make the fixes, so please send me the finding when you are done.",
  },
  stages: [
    {
      title: "Read the sign-in log",
      minutes: 9,
      summary: "Read the server's sign-in log line by line, flag every weakness and name it, and answer Zara about the helpful reply.",
      goal: "Stage 1 · Read the sign-in log. This is the server's own record of Zara's test window. Flag every line that shows a weakness and name it, then answer Zara's question.",
      parts: [
        {
          kind: "log",
          id: "log",
          title: "What the sign-in log shows",
          file: "auth.log · staging.larkspurclimbing.range",
          window: "test window 10:00 to 10:45",
          rules: ["Tells real from fake", "No limit on tries", "No second step", "Session can be edited", "Guessable reset code"],
          terms: { rule: "weakness", ruleLabel: "what it shows:", slips: "weaknesses", source: "the log" },
          lines: LOG,
          hints: [
            "Ask of each line: would a stranger gain anything from this? Compare the two failed sign-ins with each other, read what the server did about many wrong passwords, and compare the two reset codes.",
            "Put the two failed sign-ins side by side, then the two reset codes. For the rest, look for a line where the server let something happen with no check, no delay or no alert. Lines where it did check are working as they should.",
          ],
          solved: "Every weakness found, and every one came from the test accounts alone: no real member's account was needed to show any of them.",
        },
        {
          kind: "pick",
          id: "reply",
          title: "Zara's question",
          prompt: "Zara says: \"The reply at 10:02:10 is kind to members. If someone mistypes their email, it tells them straight away. Can we keep it?\" What do you tell her?",
          options: [
            { text: "Keep it, but only show it after a few wrong tries", reason: "It still tells a stranger which emails are real, just a little later." },
            {
              text: "Give the same reply either way: \"Email or password is incorrect.\" A member who mistypes still knows to check both, and a stranger learns nothing",
              correct: true,
              reason: "One reply for both cases, so the login stops telling real emails from fake ones.",
            },
            { text: "Keep it: an email address is not a secret, so it does no harm", reason: "A list of real accounts is where password guessing starts. A stranger should not get one from the login." },
          ],
          hints: [
            "Think about who else reads that reply: not only members who mistype, but anyone trying emails to see which ones are real.",
            "Imagine typing two emails into the login, one with an account and one without. Which answer gives a stranger the same result both times, and still helps a member who mistypes?",
          ],
        },
      ],
    },
    {
      title: "Judge what it proves",
      minutes: 6,
      summary: "Check Owen's draft findings against the log, and settle Hana's question about a second step.",
      goal: "Stage 2 · Judge what it proves. Owen, Larkspur's developer, read the same log and drafted some findings. Pick the ones the log really proves, then answer Hana.",
      parts: [
        {
          kind: "pickAll",
          id: "proves",
          title: "Owen's draft findings",
          prompt: "Seven lines from Owen's draft. The whole log is above them. Pick every one the log proves.",
          docs: [LOG_DOC],
          options: [
            { text: "The login tells a stranger which emails have an account", correct: true, reason: "10:02:10 said there was no account; 10:02:31 said the password was wrong for this account." },
            { text: "Passwords are stored as plain text", reason: "The 10:15:02 check says they are stored as bcrypt hashes, never as plain text." },
            { text: "Nothing slows or stops repeated wrong passwords", correct: true, reason: "At 10:06:40, 50 wrong passwords in 2 minutes were each answered at once, with no lockout." },
            { text: "tester02's password was guessed", reason: "The 10:06:40 line shows 50 wrong passwords and no sign-in. Report only what the log shows." },
            { text: "A member is never asked for a second step, even on a new device", correct: true, reason: "At 10:12:18 a new device signed in with a password alone, and no alert was sent." },
            { text: "Any member can make themselves staff by editing their own cookie", correct: true, reason: "At 10:24:03 the role in the cookie was changed to staff, nothing checked it, and the staff rota opened." },
            { text: "Reset codes run in order, so the next one can be worked out", correct: true, reason: "RST-5520 went out at 10:31:02, then RST-5521 at 10:31:40." },
          ],
          hints: [
            "Hold each of Owen's lines against the log. A finding needs a line that shows it; something that only sounds likely is not enough.",
            "Find the log line for each draft finding. Check the time of the config check against what is said about stored passwords, and look for a successful sign-in before you accept that a password was guessed.",
          ],
        },
        {
          kind: "pick",
          id: "second",
          title: "Hana's question",
          prompt: "Hana asks: \"If we add a second step at sign-in, does that stop the edited cookie at 10:24:03 too?\" What do you tell her?",
          options: [
            { text: "Yes: with a second step, nobody can get in without the member's phone", reason: "Zara was signed in properly as tester01 before the edit. A second step would have been passed, then the cookie edited anyway." },
            {
              text: "No. A second step guards the sign-in, and the cookie was edited after Zara was signed in. The server has to stop taking the role from the cookie",
              correct: true,
              reason: "The second step is a door. The edited cookie walked past it, already inside.",
            },
            { text: "Only if the second step is asked again on every page", reason: "That would drive members away, and the server would still believe the role in the cookie." },
          ],
          hints: [
            "Look at when the cookie was edited: before Zara signed in, or after?",
            "Put the two moments in order: when a second step is asked for, and when the edited cookie was sent. Then ask who read the cookie and believed it.",
          ],
        },
      ],
    },
    {
      title: "Sort the fixes",
      minutes: 8,
      summary: "Sort Owen's changes into real fixes, ones that only hide a weakness and ones that cause new harm, then settle the reset.",
      goal: "Stage 3 · Sort the fixes. Owen has suggested changes. Decide which close a weakness, which only hide one and which cause new harm, then choose what the reset still needs.",
      parts: [
        {
          kind: "buckets",
          id: "fixes",
          title: "Owen's changes",
          prompt: "Owen has listed ten changes. Sort each one: does it close a weakness, only hide it, or cause new harm?",
          labels: { in: "Closes it", out: "Only hides it", ask: "Causes new harm" },
          items: [
            { label: "One reply for both a wrong email and a wrong password", bucket: "in", note: "The login stops telling real from fake: the same words either way." },
            { label: "Slow sign-ins after a few wrong passwords, and pause the account for 15 minutes after 10", bucket: "in", note: "Guessing becomes far too slow to work, and a real member is only paused, never shut out." },
            { label: "Ask for a second step (a code from an app) when a member signs in on a new device", bucket: "in", note: "A guessed or stolen password alone is no longer enough." },
            { label: "Base64 the cookie twice, so the role is harder to read", bucket: "out", note: "Encoded twice is still encoded. Anyone can decode it twice and edit the role." },
            { label: "Lock an account for good after a few wrong passwords, until the member rings the desk", bucket: "ask", note: "Anyone could lock every member out on purpose, just by typing wrong passwords at their emails." },
            { label: "Make the cookie a long random id, and keep each member's role on the server", bucket: "in", note: "There is nothing in the cookie to edit: the server looks the role up itself, every time." },
            { label: "Add a check-code to the cookie, which the member's own browser works out from the role with no secret key", bucket: "out", note: "If the browser can work the check-code out, so can anyone editing the cookie. Without a secret only the server holds, it proves nothing." },
            { label: "Make reset codes long and random, instead of running in order", bucket: "in", note: "Nobody can work out the next code from their own." },
            { label: "Take the Forgot password link off the home page", bucket: "out", note: "The reset still answers anyone who finds it, and members who forget their password get stuck." },
            { label: "Email members their password when they ask for a reset", bucket: "ask", note: "It cannot work with bcrypt hashes, which cannot be turned back into passwords, and it would put a live password in an inbox." },
          ],
          hints: [
            "For each change ask: afterwards, could a stranger still do what the log showed? If yes, it only hides the weakness. Then ask whether it hurts real members.",
            "Take a weakness from the log and imagine the change is live. If the same request still works, it is only hidden. Then picture a real member on a bad day: could the change lock them out, or put their password somewhere it could be read?",
          ],
          solved: "Five real fixes, one for each weakness, and none of them shuts out a real climber.",
        },
        {
          kind: "pick",
          id: "reset",
          title: "What the reset still needs",
          prompt: "Owen's new reset codes will be long and random. What else must they be, so a code cannot be used by the wrong person later?",
          options: [
            { text: "Used once, and expiring in 10 minutes", correct: true, reason: "A code that stops working after one use, or after 10 minutes, leaves nothing to find in an old email." },
            { text: "Shown on screen as soon as someone asks for a reset, so members need not check their email", reason: "Then whoever asks for a reset sees the code, for anyone's account. It must go only to the member's own inbox." },
            { text: "The same for each member every time, so they can remember it", reason: "A code that never changes is just a second password, and any old email gives it away." },
          ],
          hints: [
            "Think about an old reset email sitting in an inbox, or forwarded by mistake. What stops that code working?",
            "Imagine finding a reset email from last week. Go through the answers and ask of each one: would that code still open the account?",
          ],
        },
      ],
    },
    {
      title: "Write the finding",
      minutes: 9,
      summary: "Write the finding for Hana: each weakness with the log line that proves it, the fix, and how the testing was done.",
      goal: "Stage 4 · Write the finding. Build the finding for Hana from five slots, one choice each: the sign-in, the second step, the cookie, the reset, and how the testing was done.",
      parts: [
        {
          kind: "compose",
          id: "finding",
          title: "The finding",
          prompt: "Pick one sentence for each slot. The finding builds as you go. Hana's scope, from her email: the staging copy only, tester01 and tester02 only, inside the test window 10:00 to 10:45.",
          to: "Hana Lindqvist, Digital Manager, Larkspur Climbing",
          subject: "Finding: sign-in on staging.larkspurclimbing.range",
          greeting: "Hi Hana,",
          signoff: "Lead operator, {callsign}",
          slots: [
            {
              label: "The sign-in",
              options: [
                { text: "Someone could guess any member's password in seconds.", reason: "No password was found. Say what the log shows: nothing stopped the guessing." },
                { text: "The login is fine: it refused every wrong password. We sent it 50 wrong passwords in 2 minutes and not one got in (10:06:40), so nobody could guess their way into a member's account. It also says when an email has no account, which helps members who have mistyped theirs.", reason: "Refusing is not enough when nothing slows it down. 50 wrong passwords answered at once is the weakness." },
                {
                  text: "The login tells a stranger which emails have an account (10:02:10 and 10:02:31), and nothing slows or stops wrong passwords: 50 in 2 minutes were answered at once (10:06:40). Give one reply for both, and slow sign-ins after a few wrong passwords.",
                  correct: true,
                  reason: "Both weaknesses, the lines that prove them, and the fix for each.",
                },
              ],
            },
            {
              label: "The second step",
              options: [
                { text: "(Leave it out: Hana did not ask about a second step, so it is something for her to think about later on, once the login itself has been put right.)", leaveOut: true, reason: "Hana asked how the app signs people in. A missing second step is part of that." },
                {
                  text: "Members are never asked for a second step, even on a new device (10:12:18). Offer one, so a guessed or stolen password alone is not enough.",
                  correct: true,
                  reason: "What the log shows, and the fix in one line.",
                },
                { text: "Members are never asked for a second step (10:12:18). Make every member pass one on every page they open, so that a stolen password is no use to anybody.", reason: "Once, at sign-in on a new device, does the job. Every page would drive members away." },
              ],
            },
            {
              label: "The cookie",
              options: [
                {
                  text: "A member can make themselves staff: the cookie holds the role as base64 with no signature, and the server believed one edited to staff (10:24:03, the staff rota opened). Make the cookie a long random id and keep the role on the server.",
                  correct: true,
                  reason: "Exactly what happened, why, and the fix that leaves nothing to edit.",
                },
                { text: "The cookie is encrypted, but weakly, so a patient attacker could break it in the end (10:24:03, the staff rota opened). Move it to a stronger encryption with a longer key, and leave the role inside it, where the app can read it quickly on every page.", reason: "It is not encrypted at all: it is base64, which anyone can read, and it has no signature." },
                { text: "The cookie holds the role as base64, and the server believed one edited to staff (10:24:03, the staff rota opened). Base64 the cookie twice so the role is harder to find, and give the role a code name, so that a member who does read it cannot tell what to change.", reason: "Encoded twice is still readable and still editable. The role must live on the server." },
              ],
            },
            {
              label: "The reset",
              options: [
                { text: "(Leave it out: nobody's account was taken over.)", leaveOut: true, reason: "Zara stayed inside the test accounts, so nobody's was. The codes still show anyone could work out the next one, and that is the finding." },
                {
                  text: "Reset codes are issued in order: tester01 got RST-5520 and tester02 got RST-5521 seconds later. Make them long and random, used once, and expiring in 10 minutes.",
                  correct: true,
                  reason: "The two codes that prove it, and every rule the fix needs.",
                },
                { text: "Reset codes can be worked out: tester01 got RST-5520 and tester02 got RST-5521 seconds later. Remove the reset from the app altogether, so that there are no codes left for anybody to work out.", reason: "Members who forget their password would be stuck. Fix the codes and keep the reset." },
              ],
            },
            {
              label: "How the testing was done",
              options: [
                { text: "Every test ran on staging with tester01 and tester02, apart from one: we also checked a real member's reset code, to be sure that the live app works in the same way.", reason: "That never happened, and it would have broken Hana's rule: test accounts only." },
                { text: "(Leave it out: Hana knows the scope.)", leaveOut: true, reason: "Saying how the test ran lets Hana trust the finding, and shows no real account was touched." },
                {
                  text: "Every test ran on staging, inside 10:00 to 10:45, with tester01 and tester02 only. Nothing touched the live app or any member's account.",
                  correct: true,
                  reason: "What was done, inside the scope Hana set.",
                },
              ],
            },
          ],
          hints: [
            "Hana needs each weakness with the log line that proves it and the fix from your sort. Never claim more than the log shows, and never leave a weakness out.",
            "In each slot pick the line that names the evidence (a time or a code) and the fix that closes it. Then say how the test ran: staging, the window, tester01 and tester02.",
          ],
          solved: "That is a finding Owen can fix from, and Hana can check line by line against her own log.",
        },
      ],
    },
  ],
  reflection: [
    {
      q: "The replies at 10:02:10 and 10:02:31 both refused to sign anyone in. Why did they still count as a weakness?",
      idea: "User enumeration",
      options: [
        { text: "Because a refusal should never mention the email at all.", reason: "It may mention both: \"Email or password is incorrect\" is fine. The trouble was that the replies differed." },
        { text: "Because they were slow to answer.", reason: "Nothing in the log says they were slow. The words were the problem." },
        {
          text: "They said different things for an email with an account and one without, so a stranger can tell real from fake.",
          correct: true,
          reason: "Right. One reply for both, and the login gives nothing away.",
        },
        { text: "Because tester02 is a test account and should not have a password.", reason: "A test account needs a password to be tested. The issue was the two different replies." },
      ],
    },
    {
      q: "Owen suggested locking an account for good after a few wrong passwords. Why did you sort that as causing new harm?",
      idea: "Lockout and rate limits",
      options: [
        {
          text: "Anyone could type wrong passwords at members' emails on purpose and lock them all out. Slowing and pausing stops guessing without that.",
          correct: true,
          reason: "Right. A brake on guessing must not become a way to shut real people out.",
        },
        { text: "Because members never mistype passwords, so it would never be needed.", reason: "Members mistype all the time, which is exactly why a lockout for good would hurt them." },
        { text: "Because a lockout only works alongside a second step.", reason: "Slowing sign-ins and a second step are separate layers. Each works on its own." },
        { text: "Because 50 tries is too few to matter.", reason: "50 tries in 2 minutes with nothing slowing them is the weakness itself." },
      ],
    },
    {
      q: "Hana asked whether a second step would also stop the edited cookie. Why did you say no?",
      idea: "Multi-factor authentication",
      options: [
        { text: "Because a second step can always be guessed.", reason: "A code from an app changes every few seconds. It is a strong layer, just not for this." },
        { text: "Because Larkspur's members might not have phones.", reason: "Nothing in the job says so, and that was not the reason. The timing was." },
        { text: "Because a second step is only for staff accounts.", reason: "It protects every member's sign-in. It still could not stop an edit made after sign-in." },
        {
          text: "The second step guards the sign-in. The cookie was edited after Zara had signed in, so only the server ignoring the role in the cookie fixes that.",
          correct: true,
          reason: "Right. Each step of a login needs its own defence.",
        },
      ],
    },
    {
      q: "Why is a long random id the right kind of session cookie, when the old one held the role in base64?",
      idea: "Sessions",
      options: [
        { text: "Because a random id is encrypted.", reason: "A random id is not encrypted; it means nothing at all. That is the point." },
        {
          text: "A random id carries nothing to edit. The server looks up who the member is, and their role, on every request.",
          correct: true,
          reason: "Right. Keep the truth on the server and give the browser only a ticket.",
        },
        { text: "Because base64 is too short to hold a role.", reason: "Base64 held the role easily. The trouble is that anyone can read it and change it." },
        { text: "Because a random id cannot be stolen.", reason: "It can be stolen like any cookie. It just cannot be edited into a different role." },
      ],
    },
    {
      q: "tester01 got RST-5520 and tester02 got RST-5521. Why was that a weakness, when nobody's account was taken over?",
      idea: "Password reset",
      options: [
        { text: "Because the codes were too long to type.", reason: "They were short, and that is part of the trouble." },
        { text: "Because the codes were emailed instead of texted.", reason: "Email or text makes no difference if the next code can be worked out." },
        {
          text: "Anyone who asks for their own code can work out the next one and use it on someone else's reset. The reset is a way in, so it must be as strong as the login.",
          correct: true,
          reason: "Right. The back door needs the same lock as the front.",
        },
        { text: "Because tester02 should have been sent RST-5520.", reason: "Which went out first is not the problem. That they run in order at all is." },
      ],
    },
  ],
  debrief: {
    flag: "flag{every_step_of_the_door}",
    summary:
      "You read Larkspur's sign-in log for every weak step, proved what it showed and nothing more, sorted Owen's changes into real fixes, ones that only hide a weakness and ones that cause new harm, and gave Hana a finding with the evidence and the fix for each.",
    talk: [
      "Zara thought the \"no account\" reply was kind to members. When does being helpful give too much away?",
      "Locking accounts for good sounded safe but would hurt members. What other security changes might hurt the people they protect?",
      "A second step guards the door, but the cookie was edited after it. Why is one layer of defence never enough?",
    ],
  },
  recap: { title: "What you have found so far", stage: [0, 2] },
};
