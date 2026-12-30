import type { EvidenceDoc, ExtensionDef, LogLine } from "./types";

/* Module 9 Extension: "Same Password, Same Hash".
 *
 * Same topic as Module 9, Passwords and Hashes: telling a hash by its format,
 * why fast unsalted hashes fall, why identical passwords sharing a hash is
 * the giveaway of no salt, salt and slowness doing different jobs, and length
 * not being strength. Nothing new is taught. In Module 9 the learner cracked
 * hashes by hashing a wordlist; here they review how a club stores passwords
 * from the defender's side, and never try a single password against any
 * account: the table and two test sign-ups show everything. Brockwell Tennis
 * Club is made up, on .range hosts.
 *
 * Fact table (every part is written from this; nothing relies on anything
 * the learner cannot see on screen at that moment):
 *   Client: Brockwell Tennis Club. Contact: Imogen Ward, Membership
 *     Secretary. Developer: Kofi. Teammate: Bea.
 *   Scope (Imogen's email): the test copy of the members table on the
 *     staging copy, staging.brockwelltennis.range, six test accounts only;
 *     on staging, sign up only tester01 and tester02 (staging clears both
 *     before each sign-up); never try a password against any account,
 *     staging or live; never sign up, sign in as or change a real member;
 *     stay off the live app, brockwelltennis.range.
 *   Members table (test copy, six rows):
 *     test-ana: 32 hex, MD5, no salt, set by the old system (2019)
 *     test-ben: 64 hex, SHA-256, no salt, set by the sign-up form
 *     test-cal: $2b$12$, bcrypt, salt inside the hash, set by the reset page
 *     test-dee: 64 hex, SHA-256, no salt, the SAME hash as test-ben, sign-up form
 *     test-eli: 32 hex, MD5, no salt, old system (2020)
 *     test-fay: $2b$12$, bcrypt, reset page
 *   Sign-up test (POST /api/signup on staging): tester01 and tester02 with
 *     the same passphrase Bramble-Ladder-Moss-82 are stored as the same
 *     SHA-256 hash, 0cbd...6081, salt empty (no salt); tester01 with
 *     letmein123 (ten characters, on every common-password list) is accepted
 *     and stored as 9b0e...8854; a real member, j.harper, is never sent.
 *     The digests are the real SHA-256 of those passwords.
 *   Kofi's plan (9 steps): four close the gap (Argon2 for new sign-ups,
 *     rehash old ones at next sign-in and delete any left after 90 days,
 *     refuse breached passwords, a second step), three do not close it (one shared salt, SHA-256 twice, renaming
 *     the column), two cause new harm (store passwords encrypted for the
 *     desk to read out, email members their password). */

const BEN_DEE = "9ef5e461fb47f3cfcdd76b055b63486446ffa700181565600b6ac41cfd4fb94c";
const BRAMBLE = "0cbd284effad78033f0263bb43cfca27f98e21750d4747261b178109bfba6081"; // SHA-256 of Bramble-Ladder-Moss-82
const LETMEIN = "9b0eb22aef89516d6fb4b31ccf008a68abe0d10a3fc606316389613eccf96854"; // SHA-256 of letmein123

const ROWS = {
  ana: { hash: "a1e2e11cae8ce3b20c7aa9d44aba25d3", salt: "(none)", set: "old system, 2019" },
  ben: { hash: BEN_DEE, salt: "(none)", set: "sign-up form" },
  cal: { hash: "$2b$12$RcT2l3f38NfJF7h/0zdOOxfrlgP6NM3oAWbUAbJAL2uQZG3IzICY.", salt: "(inside the hash)", set: "reset page" },
  dee: { hash: BEN_DEE, salt: "(none)", set: "sign-up form" },
  eli: { hash: "467046012462168682e765948ead304b", salt: "(none)", set: "old system, 2020" },
  fay: { hash: "$2b$12$3OcNGwn2tXY.Q9XkwucX1TzhfXAGWmKC6hY3GxRkndx/y2oYJgGtI", salt: "(inside the hash)", set: "reset page" },
};

/** The members table, shown whole wherever a part is read from it. */
const TABLE: EvidenceDoc = {
  tag: "TABLE",
  via: "staging.brockwelltennis.range · test copy of the members table, from Kofi",
  title: "Members table (test copy, six test accounts)",
  lines: Object.entries(ROWS).flatMap(([who, r]) => [`test-${who} · salt: ${r.salt} · set by: ${r.set}`, `  ${r.hash}`]),
};

const PLAN: LogLine[] = [
  { time: "1", text: "New sign-ups: store passwords with Argon2, which salts each one and is deliberately slow", note: "The right tool: a slow hash with its own salt for every password, so identical passwords no longer share a hash and every guess is costly." },
  { time: "2", text: "Old MD5 and SHA-256 passwords: rehash each one with Argon2 the next time that member signs in; after 90 days, delete any old hash still left, so that member uses the reset page to come back", note: "The stored hash cannot be turned back into the password, so it can only be stored properly when the member types it at sign-in. A member who never comes back would keep the weak hash for good, so the 90-day limit removes it." },
  {
    time: "3",
    text: "Until then: add one salt, the same for every member, kept in the code",
    rule: "Does not close it",
    note: "One salt for everyone means identical passwords still share a hash, so one crack still hits everyone who chose it. And SHA-256 is still fast.",
    clue: "Think about test-ben and test-dee. With one salt for everyone, would their hashes still match?",
  },
  {
    time: "4",
    text: "Hash each password twice with SHA-256, to be twice as safe",
    rule: "Does not close it",
    note: "Twice a very fast hash is still a very fast hash, still with no salt. A guesser barely slows down.",
    clue: "Ask what makes a stolen hash slow to guess. Does doing SHA-256 twice change that much?",
  },
  { time: "5", text: "Sign-up: refuse any password that appears on known breached-password lists", note: "This would have refused letmein123 at the door, before any hash was stored." },
  {
    time: "6",
    text: "Rename the password_hash column to data7, so a thief will not know what it is",
    rule: "Does not close it",
    note: "A thief can see 32 or 64 hex characters, or $2b$, whatever the column is called. Hiding the name changes nothing about how fast the hashes fall.",
    clue: "Would a thief need the column's name to recognise a hash by its length and prefix?",
  },
  { time: "7", text: "Offer members a second step (a code from an app) when they sign in", note: "Defence in depth: even a password that is guessed or reused is not enough on its own." },
  {
    time: "8",
    text: "Store passwords encrypted instead, so the desk can read a member their password when they forget it",
    rule: "Causes new harm",
    note: "Anything the desk can decrypt, a thief with the key can decrypt too, every password at once. A password should only ever be checked, never read back.",
    clue: "Ask who else could read the passwords back if the desk can.",
  },
  {
    time: "9",
    text: "Email each new member the password they chose, for their records",
    rule: "Causes new harm",
    note: "It puts a live password in an inbox, where anyone who reads the email has it. A reset link does the job safely.",
    clue: "Think about where that email will sit, and who else might read it.",
  },
];

export const EXT09: ExtensionDef = {
  moduleNo: 9,
  title: "Same Password, Same Hash",
  minutes: 40,
  pitch: "A harder job on the passwords and hashes you just learned.",
  solidify: "Review how a club stores passwords without trying a single one: tell each hash by its format, prove a missing salt with two test sign-ups, read the developer's plan for what really closes the gap, and write the finding.",
  topics: "hash formats, salts, slow password hashes, breached passwords, length and strength",
  client: "Brockwell Tennis Club",
  target: "staging.brockwelltennis.range (test copy of the members table and the sign-up)",
  brief:
    "In Module 9 you cracked hashes by hashing a wordlist. This time you never try a single password. Brockwell Tennis Club wants to know whether its members' passwords would hold up if the database ever leaked. Imogen has sent a test copy of the members table, and you may sign up two test accounts on staging. Tell each hash by its format, find out whether the sign-up adds a salt, read Kofi's plan for what really closes the gap, and write the finding for Imogen.",
  briefTerm: {
    term: "salt",
    definition: "A random value added to each password before it is hashed, different for every account. The same password then gives a different hash each time, so one crack no longer unlocks everyone who chose it.",
  },
  source: {
    from: "From: Imogen Ward, Membership Secretary, Brockwell Tennis Club",
    body: "We would like to know whether our members' passwords would hold up if our database ever leaked. Kofi, our developer, has put a test copy of the members table on our staging copy at staging.brockwelltennis.range: six test accounts, test-ana to test-fay, and no real members. On staging you may also sign up two test accounts of your own, tester01 and tester02; staging clears both before each sign-up, so try as often as you like. Please do not try any password against any account, on staging or live, and never sign up, sign in as or change a real member. Stay off the live app at brockwelltennis.range. Kofi has written a plan for fixing things, which I will pass on. Send me the finding when you are done.",
  },
  stages: [
    {
      title: "Read the table",
      minutes: 8,
      summary: "Tell each of the six stored hashes by its format, then decide what the table alone proves.",
      goal: "Stage 1 · Read the table. Six test accounts, six stored hashes. Tell each one by its format, then decide what the table proves and what it cannot say.",
      parts: [
        {
          kind: "buckets",
          id: "formats",
          title: "Which hash is which?",
          prompt: "The format gives the algorithm away: 32 hex characters is MD5, 64 hex characters is SHA-256, and a hash that starts $2b$ is bcrypt. Sort each stored hash.",
          labels: { in: "bcrypt", out: "MD5", ask: "SHA-256" },
          items: [
            { label: `test-ana · ${ROWS.ana.hash}`, bucket: "out", note: "32 hex characters: MD5, from the old system. Old, fast and unsalted." },
            { label: `test-ben · ${ROWS.ben.hash}`, bucket: "ask", note: "64 hex characters: SHA-256, set by the sign-up form, with no salt." },
            { label: `test-cal · ${ROWS.cal.hash}`, bucket: "in", note: "It starts $2b$: bcrypt, set by the reset page. Salted and slow." },
            { label: `test-dee · ${ROWS.dee.hash}`, bucket: "ask", note: "64 hex characters: SHA-256, and character for character the same as test-ben's." },
            { label: `test-eli · ${ROWS.eli.hash}`, bucket: "out", note: "32 hex characters: MD5, from the old system." },
            { label: `test-fay · ${ROWS.fay.hash}`, bucket: "in", note: "It starts $2b$: bcrypt, from the reset page." },
          ],
          hints: [
            "Look at how each hash starts first: any that begin $2b$ are bcrypt. Then compare the lengths of the rest: the short ones are half the length of the long ones.",
            "Sort in two passes. First pull out the ones that start with a dollar sign. Then hold the rest side by side: some are plainly twice as long as others, and the question gives the lengths for both kinds.",
          ],
          solved: "Two MD5 hashes from the old system, two SHA-256 hashes from the sign-up form, and two bcrypt hashes from the reset page.",
        },
        {
          kind: "pickAll",
          id: "proves",
          title: "What the table proves",
          prompt: "Bea has drafted six lines about the table. The whole table is above them. Pick every one the table really proves, without trying a single password.",
          docs: [TABLE],
          options: [
            { text: "test-ben and test-dee chose the same password", correct: true, reason: "Their stored hashes are identical, character for character. With no salt, only the same password gives the same hash." },
            { text: "test-ben's password is on the common-password list", reason: "No password was tried. Identical hashes prove the two passwords match, not what they are." },
            { text: "The sign-up form stores SHA-256 with no salt", correct: true, reason: "Both rows set by the sign-up form are 64 hex characters, and their salt column says (none)." },
            { text: "test-cal and test-fay chose different passwords", reason: "bcrypt puts its own random salt in every hash, so even the same password gives a different hash. The table cannot say either way." },
            { text: "Two accounts still have MD5 hashes from the old system", correct: true, reason: "test-ana and test-eli: 32 hex characters, set by the old system in 2019 and 2020." },
            { text: "The bcrypt accounts can never be guessed", reason: "bcrypt makes every guess slow and costly, which is a huge help. A very common password can still fall in the end; slow is a cost, not a promise." },
          ],
          hints: [
            "For each line ask: does the table itself show this, or would you need to know a password to say it?",
            "Read the salt and set by columns for each account, and compare the hashes row by row. Remember what a salt does to two hashes, and that a hash never tells you whether a password is a common one.",
          ],
        },
      ],
    },
    {
      title: "Test the sign-up",
      minutes: 9,
      summary: "Sign up the two test accounts on staging and read what the server stores, then answer Kofi about SHA-256.",
      goal: "Stage 2 · Test the sign-up. Sign up tester01 and tester02 on staging and read what the server stores for each, then answer Kofi.",
      parts: [
        {
          kind: "probe",
          id: "signup",
          title: "What does the sign-up store?",
          prompt: "Send the starting sign-up first, then change one thing at a time: the account, or the password. Staging clears tester01 and tester02 before each sign-up. Find out whether the same password always gives the same stored hash, and whether the sign-up refuses a well-known weak password.",
          host: "staging.brockwelltennis.range",
          method: "POST",
          path: "/api/signup",
          fields: [
            { key: "account", label: "account", options: ["tester01", "tester02", "j.harper (a member)"] },
            { key: "password", label: "password", options: ["Bramble-Ladder-Moss-82", "letmein123"] },
          ],
          replies: [
            {
              when: { account: "j.harper (a member)" },
              status: 0,
              title: "",
              lines: [],
              note: "j.harper is a real member's account. Imogen's scope is tester01 and tester02 only, and they prove everything this test needs.",
              blocked: true,
            },
            {
              when: { account: "tester01", password: "Bramble-Ladder-Moss-82" },
              status: 201,
              title: "Created",
              lines: ["Account tester01 created", "Stored: SHA-256, 64 hex characters", BRAMBLE, "Salt: (empty)"],
              note: "Your baseline: a fast SHA-256 hash, and an empty salt.",
              needed: true,
            },
            {
              when: { account: "tester02", password: "Bramble-Ladder-Moss-82" },
              status: 201,
              title: "Created",
              lines: ["Account tester02 created", "Stored: SHA-256, 64 hex characters", BRAMBLE, "Salt: (empty)"],
              note: `The same password gave tester02 exactly the same stored hash as tester01, ${BRAMBLE.slice(0, 8)} to ${BRAMBLE.slice(-4)}. No salt: crack one and you have everyone who chose it.`,
              needed: true,
            },
            {
              when: { account: "tester01", password: "letmein123" },
              status: 201,
              title: "Created",
              lines: ["Account tester01 created", "Stored: SHA-256, 64 hex characters", LETMEIN, "Salt: (empty)"],
              note: "letmein123 is on every common-password list, and the sign-up took it without a word. Ten characters long, and still one of the first guesses any wordlist makes.",
              needed: true,
            },
            {
              when: { account: "tester02", password: "letmein123" },
              status: 201,
              title: "Created",
              lines: ["Account tester02 created", "Stored: SHA-256, 64 hex characters", LETMEIN, "Salt: (empty)"],
              note: "The same two gaps again: accepted, and unsalted. It proves nothing new.",
            },
          ],
          fallback: { status: 201, title: "Created", lines: ["Account created"], note: "Change one thing at a time to see what the server stores." },
          hints: [
            "Send the starting sign-up. Then change only the account to tester02, keeping the password, and compare the stored hash with tester01's. Then try the other password.",
            "You need to compare two accounts with one password, then one account with two passwords. Change one box each time, use only the accounts Imogen allows, and read the stored hash and the server's answer.",
          ],
          solved: "The same password gave both test accounts the same stored hash, with an empty salt, and the sign-up took letmein123 without a word.",
          recap: [
            `tester01 and tester02, same passphrase: the same stored SHA-256 hash (${BRAMBLE.slice(0, 8)} to ${BRAMBLE.slice(-4)}), salt empty`,
            "letmein123 (ten characters, on every common-password list): accepted at sign-up",
            "j.harper, a real member: never sent",
          ],
        },
        {
          kind: "pick",
          id: "fast",
          title: "Kofi's question",
          prompt: "Kofi says: \"SHA-256 is a strong, modern hash. It is what banks use to check files. Surely it is fine for passwords?\" What do you tell him?",
          options: [
            { text: "It is fine, as long as members choose long passwords", reason: "letmein123 is ten characters and on every wordlist. Length alone does not save a guessable password from a fast hash." },
            { text: "It is fine, because nobody can turn a SHA-256 hash back into the password", reason: "Nobody needs to turn it back. A thief hashes guesses and compares, and SHA-256 lets them try billions a second." },
            {
              text: "SHA-256 is right for checking files because it is fast, and that is exactly what makes it wrong for passwords: a thief can test billions of guesses a second. Passwords need a slow, salted hash such as Argon2 or bcrypt",
              correct: true,
              reason: "Fast is good for files and bad for passwords. The reset page's bcrypt is already the right kind.",
            },
          ],
          hints: [
            "How does a thief get a password from a hash they cannot reverse? And what does a fast hash do for them?",
            "Work out what a thief does with a stolen hash, one try after another. Then compare a hash made to get through big files quickly with one made for passwords. Which answer talks about that?",
          ],
        },
      ],
    },
    {
      title: "Read Kofi's plan",
      minutes: 8,
      summary: "Read Kofi's fixing plan step by step, flag every step that does not close the gap or causes new harm, then answer Imogen.",
      goal: "Stage 3 · Read Kofi's plan. Flag every step that does not close the gap, or that causes new harm, and say which. Then answer Imogen.",
      parts: [
        {
          kind: "log",
          id: "plan",
          title: "Kofi's plan, step by step",
          file: "password-fix-plan.txt · from Kofi",
          window: "passed on by Imogen",
          rules: ["Does not close it", "Causes new harm"],
          terms: { rule: "problem", ruleLabel: "what is wrong with it:", slips: "weak steps", source: "the plan" },
          lines: PLAN,
          hints: [
            "For each step ask: afterwards, would identical passwords still share a hash, or would a guesser still be fast? If so it does not close the gap. Then ask whether it puts passwords somewhere new.",
            "Imagine the table leaks after each step. Would two members with the same password still match, and could guesses still be tried just as quickly? Then look for a step where a person, or an inbox, ends up able to read a password.",
          ],
          solved: "Four real fixes: a slow salted hash, old hashes replaced at sign-in or deleted after 90 days, refusing breached passwords and a second step. None of them ever needs a password read back.",
        },
        {
          kind: "pick",
          id: "worst",
          title: "Imogen's question",
          prompt: "Imogen asks: \"If our members table leaked tomorrow, which test accounts would be worst off?\" What do you tell her?",
          options: [
            { text: "All six equally: a leak is a leak", reason: "How each one is stored decides how fast it falls. The bcrypt rows cost a thief far more per guess." },
            {
              text: "test-ana and test-eli (fast MD5) and test-ben and test-dee (fast SHA-256, no salt), and those last two fall together because their hashes match. test-cal and test-fay, in bcrypt, cost a thief far more for every guess",
              correct: true,
              reason: "Tell the hash by its format and you know which ones fall fast.",
            },
            { text: "test-cal and test-fay, because bcrypt hashes are the longest", reason: "Length of the stored hash is not the danger. bcrypt is the slow, salted one: the safest here." },
          ],
          hints: [
            "Look back at the formats. Which hashes are fast to guess against, and which two share a hash?",
            "Go back to your sort in stage 1 and put the three formats in order, quickest to guess first. Then look down the table for two rows that are exactly the same.",
          ],
        },
      ],
    },
    {
      title: "Write the finding",
      minutes: 7,
      summary: "Write the finding for Imogen: the stored hashes, the sign-up, the reset page, the fix, and how the testing was done.",
      goal: "Stage 4 · Write the finding. Build the finding for Imogen from five slots, one choice each: the stored hashes, the sign-up, the reset page, the fix, and how the testing was done.",
      parts: [
        {
          kind: "compose",
          id: "finding",
          title: "The finding",
          prompt: "Pick one sentence for each slot. The finding builds as you go. Imogen's scope, from her email: the test copy and tester01 and tester02 only, no password tried against any account, and never a real member.",
          to: "Imogen Ward, Membership Secretary, Brockwell Tennis Club",
          subject: "Finding: how member passwords are stored (staging)",
          greeting: "Hi Imogen,",
          signoff: "Lead operator, {callsign}",
          slots: [
            {
              label: "The stored hashes",
              options: [
                {
                  text: "The members table holds three kinds of hash: two old MD5 hashes, two SHA-256 hashes with no salt, and two bcrypt hashes. test-ben and test-dee have identical hashes, so they chose the same password: crack one and you have both.",
                  correct: true,
                  reason: "What the table shows, and why the matching pair matters, without claiming any password.",
                },
                { text: "Every member's password could be cracked in seconds: all three kinds of hash in the members table, MD5, SHA-256 and bcrypt, fall to a fast computer in no time. Treat every password as already known, and tell every member so today.", reason: "The bcrypt rows would not fall in seconds. Report what the table shows, row by row." },
                { text: "test-ben and test-dee have identical hashes, so they must both use a common password, one from the top of a published list. Tell them which one it is likely to be, and ask every other member whether they have used it as well, because one guess opens both accounts.", reason: "Nobody knows what their password is. Matching hashes prove they chose the same one, nothing more." },
              ],
            },
            {
              label: "The sign-up",
              options: [
                { text: "The sign-up form is broken and should be taken down.", reason: "It works; it stores passwords badly. Say what it stores and what to change." },
                { text: "The sign-up form stores passwords safely, because it hashes them with SHA-256 and never keeps the password itself. tester01 and tester02 got the same stored hash for the same password, which shows that it works the same way every time.", reason: "A fast hash with no salt is not safe storage: tester01 and tester02 got the same hash for the same password." },
                {
                  text: "The sign-up form stores a fast SHA-256 hash with no salt: tester01 and tester02 got the same stored hash for the same password. It also accepted letmein123, a password on every common-password list.",
                  correct: true,
                  reason: "Both gaps, each with the test that proved it.",
                },
              ],
            },
            {
              label: "The reset page",
              options: [
                { text: "(Leave it out: the reset page is fine, and a finding should only list the things that need to be put right.)", leaveOut: true, reason: "Telling Kofi the reset page already gets it right shows him the fix is one he has already built." },
                {
                  text: "The reset page already stores bcrypt hashes, salted and slow, which is the right way to do it.",
                  correct: true,
                  reason: "What already works, which the fix can copy.",
                },
                { text: "The reset page uses bcrypt, which is too slow and should be changed to SHA-256, to match the sign-up form.", reason: "Slow is the point. bcrypt is the right choice; the sign-up form should match it." },
              ],
            },
            {
              label: "The fix",
              options: [
                {
                  text: "Store every new password with Argon2 or bcrypt, as the reset page already does; rehash the MD5 and SHA-256 passwords as each member next signs in, and after 90 days delete any still left, so those members use the reset page; refuse breached passwords at sign-up; and offer a second step.",
                  correct: true,
                  reason: "Slow and salted for every password, no weak hash kept for members who never come back, and defence in depth.",
                },
                { text: "Add one salt, the same for every member, and hash each password twice with SHA-256, so that a thief has twice as much work to do; the old MD5 and SHA-256 passwords can stay as they are, because members who never sign in again have nothing in their accounts worth protecting, and the sign-up form need not change.", reason: "One shared salt leaves identical passwords sharing a hash, and SHA-256 twice is still fast." },
                { text: "Store passwords encrypted so the desk can read them out to members who forget.", reason: "Anyone with the key could then read every password. Passwords should only ever be checked." },
              ],
            },
            {
              label: "How the testing was done",
              options: [
                { text: "We read the test copy, signed up tester01 and tester02 on staging, and confirmed test-ben's password by trying a few common ones, so that you can see how weak it is. Please delete tester01 and tester02.", reason: "That never happened, and Imogen ruled out trying any password against any account." },
                { text: "(Leave it out: Imogen knows the scope.)", leaveOut: true, reason: "Saying no password was tried and no member was touched is what lets Imogen trust the finding, and the test accounts still need deleting." },
                {
                  text: "We read the test copy and signed up only tester01 and tester02 on staging. We tried no password against any account and touched no real member. Please delete tester01 and tester02.",
                  correct: true,
                  reason: "What was done, inside Imogen's scope, and the clean-up she needs to know about.",
                },
              ],
            },
          ],
          hints: [
            "Imogen needs each gap with the evidence that proves it, what already works, the fix, and how the test ran. Never claim to know a password, and never claim a password was tried.",
            "Check each line against the table, the replies to your sign-ups and your notes on Kofi's plan. Look for a line that claims to know a password, and for a fix you flagged as not closing the gap. Think about what you left behind on staging.",
          ],
          solved: "That is a finding Kofi can fix from, with the reset page already showing him how.",
        },
      ],
    },
  ],
  reflection: [
    {
      q: "Before anything else, you sorted the six hashes by their format. Why start there?",
      idea: "Telling a hash by its format",
      options: [
        { text: "Because the format tells you each member's password.", reason: "It tells you the algorithm, never the password." },
        { text: "Because longer hashes are always weaker.", reason: "Length is not the test. The bcrypt hashes are the longest and the safest here." },
        {
          text: "Length and prefix name the algorithm, and the algorithm decides how fast a stolen hash falls. It shows which rows matter first.",
          correct: true,
          reason: "Right. Triage first, so you worry about the fast hashes, not the slow ones.",
        },
        { text: "Because MD5 hashes can be turned straight back into passwords.", reason: "No hash can be turned back. MD5 is dangerous because it is fast to guess against." },
      ],
    },
    {
      q: "tester01 and tester02 got the same stored hash for the same password. What does that prove, without trying a single password?",
      idea: "No salt means one crack hits everyone",
      options: [
        {
          text: "There is no salt. The same password always gives the same hash, so anyone who cracks one has everyone who chose it.",
          correct: true,
          reason: "Right. Identical hashes are the giveaway of no salt.",
        },
        { text: "That the two accounts were created by the same person.", reason: "You created both. The point is what the server stored, not who signed up." },
        { text: "That SHA-256 is broken.", reason: "SHA-256 worked exactly as designed. The missing salt is the problem." },
        { text: "That the password Bramble-Ladder-Moss-82 is weak.", reason: "It is a long, unusual passphrase. The test shows how it is stored, not how strong it is." },
      ],
    },
    {
      q: "test-cal and test-fay had different bcrypt hashes. Why could you not say whether they chose different passwords?",
      idea: "A salt for every password",
      options: [
        { text: "Because bcrypt hashes are too long to compare.", reason: "You can compare them easily. They simply never match, even for the same password." },
        {
          text: "bcrypt adds its own random salt to every password, so even the same password gives a different hash. That is the salt doing its job.",
          correct: true,
          reason: "Right. With a salt per password, matching hashes stop giving anything away.",
        },
        { text: "Because the reset page hides the passwords better than the sign-up form.", reason: "Nothing is hidden. Each hash carries its own salt, so it is unique." },
        { text: "Because bcrypt is a kind of encryption.", reason: "bcrypt is a slow, salted hash, not encryption. There is no key to read it back." },
      ],
    },
    {
      q: "Kofi's plan hashed each password twice with SHA-256. Why does that not close the gap?",
      idea: "Slow hashing",
      options: [
        { text: "Because twice is not enough: it should be ten times.", reason: "More rounds of a very fast hash is still fast, and still unsalted. Use a hash built to be slow." },
        { text: "Because hashing twice can lose part of the password.", reason: "Nothing is lost. The problem is speed and the missing salt." },
        { text: "Because SHA-256 can be reversed when it is used twice.", reason: "It cannot be reversed either way. The danger is how fast a guesser can go." },
        {
          text: "A fast hash done twice is still fast, so a thief can still test billions of guesses, and there is still no salt. Passwords need a hash built to be slow, such as Argon2 or bcrypt.",
          correct: true,
          reason: "Right. Salt and slowness do different jobs, and SHA-256 twice gives neither.",
        },
      ],
    },
    {
      q: "letmein123 is ten characters long. Why did you report that the sign-up accepted it?",
      idea: "Length is not strength",
      options: [
        { text: "Because passwords should be at least twelve characters.", reason: "A longer guessable password is still guessable. The point is that this one is on every list." },
        { text: "Because it contains digits.", reason: "Digits are fine. Tacking 123 on a common word is the problem." },
        {
          text: "Length alone does not make a password hard to guess: letmein123 is on every common-password list, so a guesser tries it first. The sign-up should refuse breached passwords.",
          correct: true,
          reason: "Right. Refuse known passwords at the door, and add a second step behind them.",
        },
        { text: "Because the sign-up should never accept a password with a word in it.", reason: "Passphrases made of words can be strong. Refuse known breached passwords instead." },
      ],
    },
  ],
  debrief: {
    flag: "flag{same_password_same_hash}",
    summary:
      "You told six stored hashes apart by their format, proved the sign-up adds no salt with two test accounts and a password you chose, caught it accepting letmein123, sorted Kofi's real fixes from the steps that only look like them, and gave Imogen a finding without trying a single password.",
    talk: [
      "Two identical hashes told you two members share a password, without anyone trying it. What else can a defender learn from a leak without cracking anything?",
      "Brockwell's reset page already used bcrypt while its sign-up form did not. How might that happen in a real team?",
      "letmein123 is long but weak, and Bramble-Ladder-Moss-82 is made of plain words but strong. How would you explain the difference to a club member?",
    ],
  },
  recap: { title: "What you have found so far", stage: [0, 1, 2] },
};
