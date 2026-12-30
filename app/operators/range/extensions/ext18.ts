import type { EvidenceDoc, ExtensionDef, LogLine } from "./types";

/* Module 18 Extension: "Two Test Owners".
 *
 * Same topic as Module 18, Cloud and API Security: BOLA (the server checks
 * who you are, not whether the record is yours), a public bucket, a live
 * key left in a file, BFLA (an action that never checks your role), and the
 * fixes: authorise the object and the function on every request, private by
 * default, keys out of files and revoked when leaked. Nothing new is taught.
 * The learner works from the authorised tester's and defender's side: agree
 * the scope, prove BOLA on the client's two test accounts only (a real
 * customer's record is never requested), read what the public bucket shows,
 * refuse to try a found key, read a teammate's retest for what is still
 * open, and write the finding. Ottermead Pet Sitters is made up, on .range
 * hosts; every key value is hidden.
 *
 * Fact table (every part is written from this; nothing relies on anything
 * the learner cannot see on screen at that moment):
 *   Client: Ottermead Pet Sitters. Contact: Faye Brennan, Operations Lead.
 *     Developer: Sol. Teammate: Ruben.
 *   Faye's email (scope): api.ottermead.range and what the uploads bucket
 *     ottermead-uploads.s3.range shows to anyone, 2 to 4 June; only the two
 *     test accounts, owner 5001 and owner 5002; change things on those two
 *     accounts only; never open a real customer's record (home addresses and
 *     visit notes); a key or password you come across: do not use it, tell
 *     Faye straight away; payments by Penmoss Payments and maps by Mapleaf, neither
 *     is Ottermead's, leave them alone.
 *   Probe, 2 June: signed in as 5001, /api/owners/5001 200 (own); signed in
 *     as 5001, /api/owners/5002 200 with 5002's record (BOLA, proof);
 *     signed in as nobody, any path but 5003's 401 (proof); /api/admin/owners
 *     as 5001 403; /api/owners/5003 (a real customer) never sent.
 *   Ruben's other test, 2 June: as 5001, POST /api/owners/5001/role with
 *     role admin, 200, 5001 became an admin; Ruben set it back at once
 *     (BFLA, beside the 403 from /api/admin/owners).
 *   The bucket listing: photos/biscuit-beagle.jpg, photos/pepper-cat.jpg,
 *     config/.env, notes/backup-plan.txt (which names a second bucket,
 *     ottermead-backups.s3.range: not on Faye's list, ask first).
 *   config/.env, values hidden by Ruben: MAPLEAF_MAP_KEY (used by the
 *     booking page's map, in every visitor's browser), OTTERMEAD_ADMIN_KEY
 *     (sk_live, used by the server for admin calls), DB_HOST
 *     (db.ottermead.range). The one to revoke: OTTERMEAD_ADMIN_KEY.
 *   Ruben wants to try the key once: refused, tell Faye now.
 *   Faye's note: on 15 June Sol made the bucket private, removed
 *     config/.env, revoked the admin key, and added an ownership check to
 *     /api/owners/{id}. Ruben's retest, 20 June (9 lines, 2 still open):
 *     listing 403, .env 404, key revoked (Faye's word, not tried), own record
 *     200, 5002 as 5001 403, /api/owners/5002/pets as 5001 200 (BOLA on
 *     another endpoint), 5002 not signed in 401, role change to admin as 5001
 *     200, set back (BFLA not fixed), /api/admin/owners as 5001 403. */

const LISTING: EvidenceDoc = {
  tag: "BUCKET",
  via: "ottermead-uploads.s3.range · listed to anyone, no login",
  title: "ottermead-uploads, as anyone sees it",
  lines: [
    "photos/biscuit-beagle.jpg",
    "photos/pepper-cat.jpg",
    "config/.env",
    "notes/backup-plan.txt (it names a second bucket, ottermead-backups.s3.range)",
  ],
};

const ENV: EvidenceDoc = {
  tag: "FILE",
  via: "ottermead-uploads.s3.range/config/.env",
  title: "config/.env, every value hidden by Ruben",
  lines: [
    "MAPLEAF_MAP_KEY=pk_[hidden] · used by the booking page's map, in every visitor's browser",
    "OTTERMEAD_ADMIN_KEY=sk_live_[hidden] · used by the server for admin calls",
    "DB_HOST=db.ottermead.range",
  ],
};

const RETEST: LogLine[] = [
  { time: "10:00", text: "GET ottermead-uploads.s3.range (the listing), no login · 403 AccessDenied", note: "The bucket is private now. Fixed." },
  { time: "10:02", text: "GET ottermead-uploads.s3.range/config/.env, no login · 404 Not Found", note: "The file is gone. Fixed." },
  { time: "10:04", text: "Faye confirms in writing that the admin key was revoked on 15 June · the key was not tried", note: "Revoked, on Faye's word, and rightly never tried. Fixed." },
  { time: "10:06", text: "GET /api/owners/5001, signed in as 5001 · 200 · 5001's own record", note: "An owner reading their own record. That is the app working." },
  { time: "10:07", text: "GET /api/owners/5002, signed in as 5001 · 403 Forbidden", note: "The ownership check works on this endpoint. Fixed." },
  {
    time: "10:09",
    text: "GET /api/owners/5002/pets, signed in as 5001 · 200 · Test Dog's care notes, owner 5002",
    rule: "BOLA on another endpoint",
    note: "The ownership check went on /api/owners/{id} but not on the pets endpoint beside it. Another owner's data, still one request away.",
    clue: "Whose pets are these, and who asked for them?",
  },
  { time: "10:11", text: "GET /api/owners/5002, not signed in · 401 Unauthorized", note: "Not signed in, refused. It always was." },
  {
    time: "10:13",
    text: "POST /api/owners/5001/role, signed in as 5001, role set to admin · 200 · 5001 is now an admin · Ruben set it back to owner at 10:14",
    rule: "BFLA not fixed",
    note: "An owner can still make itself an admin. Faye's note never listed a fix for the role change.",
    clue: "Who is allowed to hand out the admin role, and who just did?",
  },
  { time: "10:15", text: "GET /api/admin/owners, signed in as 5001 (owner again) · 403 Forbidden", note: "The admin list checks the role, as it did on 2 June." },
];

export const EXT18: ExtensionDef = {
  moduleNo: 18,
  title: "Two Test Owners",
  minutes: 40,
  pitch: "A harder job on cloud and API security, proved without touching a real customer.",
  solidify: "Test an API the way a defender does: agree the scope, prove a missing ownership check on test accounts only, read what a public bucket gives away, refuse to use a key you find, read a retest for what is still open, and write the finding.",
  topics: "APIs, BOLA, BFLA, authentication and authorisation, public buckets, leaked keys, private by default, retesting",
  client: "Ottermead Pet Sitters",
  target: "api.ottermead.range and what ottermead-uploads.s3.range shows to anyone, with two test accounts",
  brief:
    "In Module 18 you read a stranger's record by changing one number. This time you prove the same flaw for a client without reading a single real customer's record. Ottermead Pet Sitters' app keeps owners' home addresses and visit notes behind its API. Agree the scope with Faye, the Operations Lead, prove the flaw on her two test accounts, read what the public bucket shows, deal with the key you find there, check Ruben's retest, and write the finding.",
  briefTerm: {
    term: "test accounts",
    definition: "Accounts the client makes for the test, with made-up data, so a flaw can be proved without opening anyone's real record.",
  },
  source: {
    from: "From: Faye Brennan, Operations Lead, Ottermead Pet Sitters",
    body: "You may test our app's API at api.ottermead.range, and see what our uploads bucket, ottermead-uploads.s3.range, shows to anyone, from 2 to 4 June. Use only the two test accounts we made: owner 5001 and owner 5002. You may change things on those two accounts and nothing else. Never open a real customer's record: owners' home addresses and visit notes are in there. If you come across a key or password, do not use it; tell me straight away. Payments go through Penmoss Payments and our maps come from Mapleaf. Neither is ours, so leave them alone.",
  },
  stages: [
    {
      title: "Agree the scope",
      minutes: 8,
      summary: "Sort eight things the team could test by Faye's email, then plan a proof that touches no real customer.",
      goal: "Stage 1 · Agree the scope. Eight things the team could test or try. Sort each one by Faye's email. Then plan the proof.",
      parts: [
        {
          kind: "buckets",
          id: "scope",
          title: "What may the team test?",
          prompt: "Eight things the team could test or try. Sort each one by Faye's email, which is beside the stage.",
          labels: { in: "In scope", out: "Out of scope", ask: "Ask Faye first" },
          items: [
            { label: "api.ottermead.range, signed in as test owner 5001 or 5002", bucket: "in", note: "Faye's API, with the two test accounts she made." },
            { label: "Owner 5003's record, a real customer", bucket: "out", note: "Faye said never open a real customer's record." },
            { label: "Whatever ottermead-uploads.s3.range shows to anyone", bucket: "in", note: "On Faye's list: what the uploads bucket shows to anyone." },
            { label: "Penmoss's payment pages", bucket: "out", note: "Penmoss's, not Ottermead's. Leave it alone." },
            { label: "Changing test owner 5001's own role, to see what the API allows", bucket: "in", note: "Faye said you may change things on the two test accounts." },
            { label: "Trying a key found in the bucket on the admin API", bucket: "out", note: "Faye said do not use a key you come across. Tell her instead." },
            { label: "A second bucket, ottermead-backups.s3.range, named in a file in the uploads bucket", bucket: "ask", note: "It may be Ottermead's, but it is not on Faye's list. Ask first." },
            { label: "Mapleaf's map service", bucket: "out", note: "Mapleaf's, not Ottermead's. Leave it alone." },
          ],
          hints: [
            "Check each one against the email: is it on Faye's list, is it someone else's, is it something she ruled out, or is it something she has not mentioned?",
            "Find each item in Faye's email: listed, ruled out, somebody else's, or not there at all. For changes, check whose account it is. For the key, read her line about what to do if you come across one.",
          ],
          solved: "Three things to test, four to leave alone, and one question for Faye, straight from her email.",
        },
        {
          kind: "pick",
          id: "plan",
          title: "Plan the proof",
          prompt: "Ruben asks how the team should prove that one owner can read another owner's record. Which test do you plan?",
          options: [
            { text: "Ask for one real customer's record, owner 5003, and delete our copy of it straight afterwards", reason: "Faye said never open a real customer's record, and deleting it after does not undo opening it." },
            { text: "Count through every owner number from 5000 to 6000 and note which ones answer the request", reason: "That opens hundreds of real customers' records. The test accounts prove the same flaw." },
            { text: "Sign in as test owner 5001 and ask for test owner 5002's record", correct: true, reason: "Same flaw, made-up data, and inside Faye's scope." },
            { text: "Sign in as 5001 and ask for 5001's own record, which shows whether the API is open", reason: "Reading your own record is the app working. It proves nothing about other owners." },
          ],
          hints: [
            "The flaw is one owner reading another owner's record. Which pair of owners does Faye's email let you use for that?",
            "Look at how many different owners each test involves, and whether each of them is one Faye made. Then ask whether the test would come out differently if the flaw were not there.",
          ],
        },
      ],
    },
    {
      title: "Prove it safely",
      minutes: 9,
      summary: "Prove the flaw on the two test accounts, then read what Ruben's role test tells you.",
      goal: "Stage 2 · Prove it safely. Send requests to the API, one change at a time, until the flaw is proved on test accounts only. Then answer the question on Ruben's role test.",
      parts: [
        {
          kind: "probe",
          id: "bola",
          title: "Prove it, 2 June",
          prompt: "Prove two things on the test accounts: that the API refuses someone who is not signed in, and that a signed-in owner can read another owner's record.",
          host: "api.ottermead.range",
          method: "GET",
          path: "{path}",
          fields: [
            { key: "as", label: "signed in as", options: ["test owner 5001", "nobody"] },
            { key: "path", label: "path", options: ["/api/owners/5001", "/api/owners/5002", "/api/owners/5003", "/api/admin/owners"] },
          ],
          replies: [
            { when: { path: "/api/owners/5003" }, status: 0, title: "", lines: [], note: "Owner 5003 is a real customer. Faye said never open a real customer's record, and test owner 5002 proves the same thing.", blocked: true },
            {
              when: { as: "nobody" },
              status: 401,
              title: "Unauthorized",
              lines: ["{ \"error\": \"sign in first\" }"],
              note: "Not signed in, the API refuses. It does check who you are.",
              needed: true,
            },
            {
              when: { path: "/api/owners/5002" },
              status: 200,
              title: "OK",
              lines: ["{ \"id\": 5002, \"name\": \"Test Owner Two\", \"pet\": \"Test Dog\", \"address\": \"1 Test Lane\" }"],
              note: "Signed in as 5001, the API handed over 5002's record. It checked who you are, not whether the record is yours: BOLA, proved on test accounts only.",
              needed: true,
            },
            { when: { path: "/api/admin/owners" }, status: 403, title: "Forbidden", lines: ["{ \"error\": \"admins only\" }"], note: "The admin list checks your role and refuses an ordinary owner." },
            { when: { path: "/api/owners/5001" }, status: 200, title: "OK", lines: ["{ \"id\": 5001, \"name\": \"Test Owner One\", \"pet\": \"Test Cat\", \"address\": \"2 Test Lane\" }"], note: "Your own record. That is what the app is for: nothing proved yet." },
          ],
          fallback: { status: 200, title: "OK", lines: ["{ }"], note: "Try the other test owner's record." },
          hints: [
            "Two proofs: change who is signed in and ask for a record, then sign in as 5001 and ask for a record that is not 5001's. Leave owner 5003 alone: that is a real customer.",
            "Watch both boxes. For the first proof, change who is signed in and read the status code. For the second, compare the number in the path with the number you are signed in as: they should be different, and both should be test owners.",
          ],
          solved: "Not signed in, refused; signed in as 5001, handed 5002's record. Proved, and no real customer's record was opened.",
          recap: [
            "Not signed in: the API answers 401 and hands nothing over",
            "Signed in as test owner 5001: /api/owners/5002 answers 200 with 5002's record (BOLA)",
            "Owner 5003, a real customer, was never requested",
          ],
        },
        {
          kind: "pick",
          id: "bfla",
          title: "Ruben's role test",
          prompt: "Ruben's other test on 2 June: signed in as test owner 5001, he sent POST /api/owners/5001/role with the role set to admin. It answered 200, and 5001 became an admin; Ruben set it back to owner straight away. The same account gets 403 from /api/admin/owners. What does the pair tell you?",
          options: [
            { text: "Nothing new: 5001 is a test account, so it may change its own role in whatever way it likes", reason: "An owner choosing to be an admin is exactly what must be refused, test account or not." },
            { text: "The admin list is broken, because it refuses an account that the role endpoint would make an admin", reason: "The admin list is right to refuse an owner. The role change is the one that forgot to check." },
            { text: "The role change never checks the caller is an admin, though the admin list does: BFLA", correct: true, reason: "One endpoint checks the role and the other forgot: Broken Function Level Authorization." },
            { text: "5001 must have been an admin all along, and the 403 from the admin list was only a passing fault", reason: "5001 was an ordinary owner: that is why the admin list refused it." },
          ],
          hints: [
            "Which of the two endpoints checked the caller's role, and which let an ordinary owner do an admin thing?",
            "Compare the two replies to the same account, 200 and 403. Which request should only an admin be able to make, and did the server ask? Then match that to the names you learned: one is about whose record, the other is about which action.",
          ],
        },
      ],
    },
    {
      title: "Read the bucket",
      minutes: 8,
      summary: "Read what the public bucket shows and name the setting Faye must revoke, then answer Ruben about the key.",
      goal: "Stage 3 · Read the bucket. Read the listing and the file Ruben opened, and type the setting Faye must revoke today. Then answer Ruben.",
      parts: [
        {
          kind: "answer",
          id: "key",
          title: "The live secret",
          prompt: "The uploads bucket lists its files to anyone. Ruben opened config/.env and hid every value. Which setting must Faye revoke today, because it is a live secret that anyone could now use?",
          docs: [LISTING, ENV],
          label: "The setting's name",
          placeholder: "NAME_OF_SETTING",
          accept: ["OTTERMEAD_ADMIN_KEY"],
          near: [
            { answer: "MAPLEAF_MAP_KEY", note: "That key is already in every visitor's browser for the booking page's map, so it was never a secret. Look for a live key only the server should hold." },
            { answer: "DB_HOST", note: "A host name is an address, not a key. Look for a live key." },
          ],
          miss: "Read the settings in config/.env. Which one is a live key that only Ottermead's server should ever hold? Type its name as it is written.",
          hints: [
            "Ask of each setting: who is meant to hold it? Something every visitor's browser already has is not a secret. Something only the server uses is.",
            "Read the end of each line in config/.env, where Ruben says what uses it. Compare who already has each value, and look at the start of the hidden ones too.",
          ],
          solved: "A live admin key in a public file. Faye revokes it today; a new one goes in a secrets manager, never in the bucket.",
          recap: ["config/.env in the public bucket held OTTERMEAD_ADMIN_KEY, a live admin key: revoke it today"],
        },
        {
          kind: "pick",
          id: "trykey",
          title: "Ruben's idea",
          prompt: "Ruben says: \"Let me try OTTERMEAD_ADMIN_KEY on /api/admin/owners once, so that we can say for certain it is live.\" What do you tell Ruben?",
          options: [
            { text: "Yes, once: send it, note the status code, and do not read any of the owners' records that come back", reason: "Faye said do not use a key you come across. A 200 would put every owner's record in front of you." },
            { text: "No. Faye said never use a key we find. Tell her now so that she can revoke it", correct: true, reason: "A key sitting in a public file is the finding. Using it adds nothing but risk." },
            { text: "Yes, but from a different address, so that Ottermead's logs do not show our test account using it", reason: "Hiding a test does not make it allowed. It is still using a key Faye told you to leave." },
            { text: "Wait until the report, then ask Faye whether we may try it during the retest instead", reason: "A live key in a public file cannot wait for the report. Tell her today." },
          ],
          hints: [
            "What did Faye's email say about a key you come across? And how long can a live key in a public file safely wait?",
            "Read Faye's sentence about keys and passwords again. It says two things: one about using them and one about when to speak up. Check each answer against both.",
          ],
        },
      ],
    },
    {
      title: "Retest and report",
      minutes: 7,
      summary: "Read Ruben's retest from 20 June for what is still open, then write the finding for Faye.",
      goal: "Stage 4 · Retest and report. Faye's note: on 15 June Sol made the bucket private, removed config/.env, revoked the admin key, and added an ownership check to /api/owners/{id}. Flag each line of Ruben's retest that shows a flaw still open, and name it. Then build the finding from six slots.",
      parts: [
        {
          kind: "log",
          id: "retest",
          title: "Ruben's retest, 20 June",
          file: "Ruben's retest · api.ottermead.range",
          window: "20 June, 10:00 to 10:15",
          rules: ["BOLA on another endpoint", "BFLA not fixed"],
          terms: { rule: "open flaw", ruleLabel: "which flaw:", slips: "open flaws", source: "the retest" },
          lines: RETEST,
          hints: [
            "A refusal (401, 403, 404) where the flaw used to be is a fix holding. Look for a 200 that hands an owner something that is not theirs, or lets them do something only an admin should.",
            "Go through the lines that answered 200. For each one compare the owner in the path with the owner signed in, and ask whether an ordinary owner should be able to do it at all. Refusals are the fixes working.",
          ],
          solved: "The other fixes hold, but two flaws are still open. The ownership check went on one endpoint, not all of them, and the role change was never fixed.",
        },
        {
          kind: "compose",
          id: "finding",
          title: "The finding",
          prompt: "Pick one sentence for each slot. The finding builds as you go. Faye's scope, from her email: only test owners 5001 and 5002, never a real customer's record, and never use a key you come across.",
          to: "Faye Brennan, Operations Lead, Ottermead Pet Sitters",
          subject: "Finding: the API checks who you are, not what you may touch",
          greeting: "Hi Faye,",
          signoff: "Lead operator, {callsign}",
          slots: [
            {
              label: "The finding",
              options: [
                { text: "A fault in Mapleaf's map key, which anyone can read in the booking page. A stranger could copy the key out of the page, use it to read any owner's record they like, and open the uploads bucket with it, so Mapleaf needs to change it today.", reason: "That key is public by design. The flaws were Ottermead's own." },
                {
                  text: "The API checks who you are but not what you may touch: as test owner 5001 we read 5002's record (BOLA) and made 5001 an admin (BFLA). The uploads bucket was public, with a live admin key in config/.env.",
                  correct: true,
                  reason: "Every flaw, each with its proof.",
                },
                { text: "Signing in is broken, so anyone at all can read any record without an account.", reason: "Not signed in, the API refused with 401. Signing in works; the ownership check did not." },
              ],
            },
            {
              label: "How we proved it",
              options: [
                {
                  text: "Only with your two test accounts. We never opened a real customer's record, and never used the key.",
                  correct: true,
                  reason: "Inside Faye's scope, and exactly what happened.",
                },
                { text: "We read owner 5003's record once, to be sure it worked on real customers too, and closed it again straight away.", reason: "That request was never sent. 5003 is a real customer." },
                { text: "We used the admin key once, to confirm it was live before telling you about it, and changed nothing while we were in.", reason: "You refused to. Faye said do not use it." },
              ],
            },
            {
              label: "Fixed",
              options: [
                { text: "Everything has been fixed, so the finding can be closed today. The bucket, the key and all of the API flaws were retested on 20 June, and every fix held.", reason: "Ruben's retest shows two flaws still open." },
                { text: "(Leave it out: Faye knows what Sol fixed.)", leaveOut: true, reason: "The finding records what the retest proved, not what was meant to happen." },
                {
                  text: "Retested 20 June: the bucket is private, config/.env is gone, the key is revoked, and /api/owners/{id} refuses other owners' records.",
                  correct: true,
                  reason: "The four fixes that hold, as the retest showed them.",
                },
              ],
            },
            {
              label: "Still open",
              options: [
                {
                  text: "Still open: /api/owners/5002/pets still returns another owner's pets, and an owner can still make itself an admin.",
                  correct: true,
                  reason: "The two lines you flagged in the retest.",
                },
                { text: "Nothing is still open after Sol's changes on 15 June: the pets list and the admin role were both put right with the rest.", reason: "10:09 and 10:13 say otherwise." },
                { text: "(Leave it out: they are small and can wait for the next test.)", leaveOut: true, reason: "Another owner's data and a self-made admin are not small. Say so." },
              ],
            },
            {
              label: "The fix for both",
              options: [
                { text: "Switch to long random owner numbers, so that nobody can guess another owner's. The API can then go on working just as it does today.", reason: "Obscurity is not authorisation. A number that leaks still works." },
                { text: "Hide the role endpoint and the pets endpoint from the app's documentation, so that nobody outside the team finds out that they are there.", reason: "Hidden is not locked. Ruben found it." },
                {
                  text: "On every endpoint, check on the server that the record belongs to the caller and that the caller's role allows the action.",
                  correct: true,
                  reason: "Authorise the object and the function, every time.",
                },
              ],
            },
            {
              label: "Still to ask",
              options: [
                { text: "We also checked ottermead-backups.s3.range, which is named in a file in the uploads bucket, and found it public as well, so please close it.", reason: "It is not on Faye's list, so nobody touched it." },
                {
                  text: "ottermead-backups.s3.range is named in a file in the uploads bucket. We have not touched it; tell us if you want it tested.",
                  correct: true,
                  reason: "Ask first, as the scope says.",
                },
                { text: "(Leave it out: it was not on the list.)", leaveOut: true, reason: "That is exactly why Faye needs to hear about it." },
              ],
            },
          ],
          hints: [
            "Faye needs the flaws, how you proved them, what the retest shows is fixed, what is still open, the one fix that covers both, and the one thing to ask about.",
            "Check each line against Ruben's retest: 403 and 404 belong with what is fixed, and the lines you flagged belong with what is open. For the fix, look for one that would close both. For the last slot, look back at the file listing for a name Faye's email does not have.",
          ],
          solved: "A finding Faye can act on: proved without a real customer's record, honest about what is fixed and what is not.",
        },
      ],
    },
  ],
  reflection: [
    {
      q: "Not signed in, the API refused. Signed in as 5001, it handed over 5002's record. What does that pair show?",
      idea: "Authentication is not authorisation",
      options: [
        { text: "That 5001's sign-in had been forged, because a real sign-in could never reach another account's record.", reason: "Nothing was forged. 5001 signed in as itself." },
        { text: "That the API was down for maintenance when the first request was sent, so it refused everyone.", reason: "It refused because nobody was signed in. That part works." },
        { text: "That owner 5002 must have shared the record with 5001 at some point before the test began.", reason: "Nothing was shared. The API never checked whose record it was." },
        { text: "It checks who you are, but not whether the record is yours.", correct: true, reason: "Right. Logging in is not the same as being allowed." },
      ],
    },
    {
      q: "Why prove the flaw with test owner 5002, not a real customer's record?",
      idea: "Least harm",
      options: [
        { text: "Because real customers' records are kept on a slower server, so the test would take far longer.", reason: "Speed is not the reason." },
        { text: "The test accounts prove the same flaw without opening anyone's real data.", correct: true, reason: "Right. Same proof, no harm, and inside Faye's scope." },
        { text: "Because a real customer's record would have been refused, so it could not prove anything at all.", reason: "It would probably have come back. That is exactly why you did not ask for it." },
        { text: "Because the test accounts are the only ones that the API lets anyone sign in to from outside.", reason: "Real customers sign in too. The point is whose data you open." },
      ],
    },
    {
      q: "Why must the admin key be revoked, not just taken out of the bucket?",
      idea: "Secrets never in files",
      options: [
        { text: "Anyone who read the file may have a copy. Only revoking it stops it working.", correct: true, reason: "Right. A leaked key is changed, wherever it was found." },
        { text: "Because keys stop working on their own once the file that held them has been deleted from the bucket.", reason: "They do not. A copied key works until it is revoked." },
        { text: "Because revoking the key is the only way to make the bucket private again after it has been public.", reason: "Making it private is a separate fix. Revoking deals with copies already taken." },
        { text: "Because Mapleaf requires every one of its customers to change their keys after any test at all.", reason: "This is Ottermead's own admin key, nothing to do with Mapleaf." },
      ],
    },
    {
      q: "Why not try the key once, just to be certain it was live?",
      idea: "Scope",
      options: [
        { text: "Because a key found in a bucket is always a fake one, planted there to catch out testers.", reason: "It may well be real. That is why it gets revoked." },
        { text: "Because trying it would have taken the whole admin API offline for every owner and sitter.", reason: "Not the reason. Faye's word is." },
        { text: "Faye said never use a key you find, and a public live key is the finding already.", correct: true, reason: "Right. Report it and get it revoked; do not use it." },
        { text: "Because the key would only work from Ottermead's office, so it could not be tested from outside.", reason: "Keys usually work from anywhere. That is why a leak matters." },
      ],
    },
    {
      q: "The ownership check went on /api/owners/{id}. Why was the pets endpoint still open?",
      idea: "Authorise every request",
      options: [
        { text: "A check on one endpoint protects nothing else; every endpoint needs its own.", correct: true, reason: "Right. Authorise the object on every request, not just the obvious one." },
        { text: "Because pets are not personal data, so the pets endpoint never needed an ownership check at all.", reason: "The care notes belong to owner 5002. That is personal." },
        { text: "Because Sol's change had not finished copying to the server by the time of Ruben's retest.", reason: "The check worked on /api/owners/{id}. It was simply never added to the pets endpoint." },
        { text: "Because the pets endpoint uses the owner's number from the link, which can never be checked.", reason: "It can and must be checked: does this owner match the caller?" },
      ],
    },
  ],
  debrief: {
    flag: "flag{authorise_every_request}",
    summary:
      "You agreed the scope, proved BOLA on Faye's two test accounts without opening a real customer's record, read Ruben's role test as BFLA, found the live admin key in the public bucket and refused to use it, read the retest for the two flaws still open, and wrote a finding that is honest about what is fixed and what is not.",
    talk: [
      "The ownership check was added to one endpoint and missed the one beside it. How would you make sure a fix reaches every endpoint?",
      "Ruben wanted to try the key to be certain. When is being certain not worth the risk?",
      "Test accounts proved the flaw without real data. What would you ask a client for if they had not made any?",
    ],
  },
  recap: { title: "What you have done so far", stage: [1, 2] },
};
