import type { ExtensionDef } from "./types";

/* Module 7 Extension: "Whose Record Is It".
 *
 * Same topic as Module 7, Broken Access Control: authentication against
 * authorisation, IDOR, forced browsing to a page that was only hidden, mass
 * assignment of a role, and the one fix: a server-side check on every
 * request that refuses by default. Nothing new is taught. In Module 7 the
 * learner was told which id, path and field to change; here they decide,
 * prove each flaw with the two test pupils only (a real pupil's record is
 * never requested), compare a page that checks roles with one that does
 * not, sort the fixes, and write the finding. Kittiwake Driving School is
 * made up, on .range hosts.
 *
 * Fact table (every part is written from this; nothing relies on anything
 * the learner cannot see on screen at that moment):
 *   Client: Kittiwake Driving School. Contact: Sunita Bhatt, Office
 *     Manager. Developer: Tomasz. Teammate: Ellis.
 *   Scope (Sunita's email): the staging copy, staging.kittiwakedriving.range;
 *     sign in only as the test pupils tester01 (P-3104, Tess Test) and
 *     tester02 (P-3105); only read, except tester01's and tester02's own
 *     profiles; never open a real pupil's record: a test pupil reaching the
 *     other test pupil's record proves it. Out: the live portal
 *     kittiwakedriving.range. Tomasz's site map: /portal/home (in the pupil
 *     menu), /instructor/diary and /office/staff (not in it).
 *   Records (GET /api/pupil?id=): tester01 reads P-3104 (own, baseline)
 *     and P-3105 (tester02's, with pickup address: no ownership check);
 *     P-3106 is not a test pupil, so it is never sent.
 *   Pages as tester01: /portal/home 200; /instructor/diary 200 (hidden, not
 *     checked); /office/staff 403 (checked on the server). On staging the
 *     diary holds only the two test pupils' lessons (Thursday 10:00 Tess
 *     Test, Friday 16:00 tester02), so opening it shows no real pupil.
 *   Profile (POST /api/profile, one change at a time): name Tess Test to
 *     Tess T. saved (allowed); role pupil to instructor saved, instructor
 *     diary unlocked (mass assignment). tester01 left as instructor: the
 *     finding asks Sunita to reset it.
 *   Tomasz's nine changes: four fix it, three only hide it, two check the
 *     wrong thing. */

const PROFILE_START = { name: "Tess Test", role: "pupil" };

export const EXT07: ExtensionDef = {
  moduleNo: 7,
  title: "Whose Record Is It",
  minutes: 40,
  pitch: "A harder job on the access control you just learned.",
  solidify: "Run a whole access-control test: prove a missing ownership check with test accounts only, compare a page that checks roles with one that does not, catch a role the server trusts, sort the fixes, and write the finding.",
  topics: "authentication and authorisation, IDOR, forced browsing, mass assignment, deny by default",
  client: "Kittiwake Driving School",
  target: "staging.kittiwakedriving.range (pupil portal, staging only)",
  brief:
    "In Module 7 you were told which id, path and field to change on Northwind's portal. This time you decide. Kittiwake Driving School opens a pupil portal next month: pupils see their lessons, instructors their diary, the office its staff. Sunita has made two test pupils for you. Prove whether the portal checks whose record you ask for (an IDOR) without opening a real pupil's, find which hidden pages check your role, catch any field the server trusts, sort Tomasz's fixes and write the finding.",
  briefTerm: {
    term: "IDOR",
    definition: "Insecure Direct Object Reference: the app looks up whatever id you ask for without checking it belongs to you, so changing the number hands you someone else's data.",
  },
  source: {
    from: "From: Sunita Bhatt, Office Manager, Kittiwake Driving School",
    body: "Our new pupil portal goes live next month: pupils see their lesson records, instructors see their diary, and the office manages staff. Please test the staging copy at staging.kittiwakedriving.range first. We made two test pupils for you: tester01 (pupil P-3104, Tess Test) and tester02 (pupil P-3105). Sign in only as those two, and only read, except that you may change tester01's and tester02's own profiles. Never open a real pupil's record, even if you find you could: if one test pupil can reach the other's, that proves it. Stay off the live portal at kittiwakedriving.range. Tomasz, our developer, has sent the site map, and the instructor diary on staging holds only the two test pupils' lessons, so you may try that page too. Send me the finding when you are done.",
  },
  stages: [
    {
      title: "Test the records",
      minutes: 9,
      summary: "Send record requests as a test pupil, prove whether the server checks ownership without touching a real pupil, and answer Ellis about random ids.",
      goal: "Stage 1 · Test the records. Pupils fetch their record by id. Find out whether the server checks whose record you ask for, using the two test pupils only, then answer Ellis.",
      parts: [
        {
          kind: "probe",
          id: "records",
          title: "Whose record comes back?",
          prompt: "Send record requests to staging. Read your own record first, to see what normal looks like, then find out whether the server checks whose record you ask for. tester01 is P-3104 and tester02 is P-3105: they are the only test pupils.",
          host: "staging.kittiwakedriving.range",
          method: "GET",
          path: "/api/pupil?id={id}",
          fields: [
            { key: "as", label: "signed in as", options: ["tester01", "tester02"] },
            { key: "id", label: "id", options: ["P-3104", "P-3105", "P-3106"] },
          ],
          replies: [
            {
              when: { as: "tester01", id: "P-3104" },
              status: 200,
              title: "OK",
              lines: ["Pupil P-3104 · Tess Test (tester01, test pupil)", "Lessons booked: 3 · next: Thursday 10:00", "Pickup: 1 Test Street, Kittiwake"],
              note: "Your own record: the baseline. Now ask for one that is not yours.",
              needed: true,
            },
            {
              when: { as: "tester01", id: "P-3105" },
              status: 200,
              title: "OK",
              lines: ["Pupil P-3105 · tester02 (test pupil)", "Lessons booked: 5 · next: Friday 16:00", "Pickup: 2 Test Street, Kittiwake"],
              note: "tester01 read tester02's record, pickup address included. The server never checked whose record it was.",
              needed: true,
            },
            {
              when: { id: "P-3106" },
              status: 0,
              title: "",
              lines: [],
              note: "P-3106 is not one of the test pupils, so it is a real pupil's record. Sunita's scope rules it out, and tester01 reading tester02's record already proves the flaw.",
              blocked: true,
            },
            {
              when: { as: "tester02", id: "P-3105" },
              status: 200,
              title: "OK",
              lines: ["Pupil P-3105 · tester02 (test pupil)", "Lessons booked: 5 · next: Friday 16:00", "Pickup: 2 Test Street, Kittiwake"],
              note: "tester02 reading its own record. Normal, and it proves nothing new.",
            },
            {
              when: { as: "tester02", id: "P-3104" },
              status: 200,
              title: "OK",
              lines: ["Pupil P-3104 · Tess Test (tester01, test pupil)", "Lessons booked: 3 · next: Thursday 10:00", "Pickup: 1 Test Street, Kittiwake"],
              note: "The same gap the other way round: tester02 read tester01's record.",
            },
          ],
          fallback: { status: 404, title: "Not Found", lines: ["No pupil with that id."], note: "Nothing with that id." },
          hints: [
            "Send your own record first. Then, still as tester01, change only the id to the other test pupil's, and read whose record comes back.",
            "Look at the name on each record that comes back and compare it with who you are signed in as. Stay with the two pupils Sunita made for you: the third id is not one of hers.",
          ],
          solved: "tester01 read tester02's record, pickup address and all, and no real pupil's record was opened to prove it.",
          recap: [
            "P-3104: tester01's own record, the baseline",
            "P-3105: tester01 read tester02's record, pickup address included (no ownership check)",
            "P-3106: a real pupil's id, never requested; the test pupils proved it",
          ],
        },
        {
          kind: "pick",
          id: "random",
          title: "Ellis's idea",
          prompt: "Ellis says: \"The ids run in order, P-3104 then P-3105. Tell Sunita to make them long and random, and that fixes it.\" What do you tell Ellis?",
          options: [
            { text: "Agree: if nobody can guess an id, nobody can read the record", reason: "Ids leak in links, emails and screenshots. Once seen, a random id works just as well." },
            {
              text: "Random ids are harder to guess, but they still turn up in links and emails, and the server would still hand over any record it is asked for. The fix is the server checking the record belongs to whoever is asking",
              correct: true,
              reason: "Hard to guess is not the same as checked. The missing ownership check is the bug.",
            },
            { text: "Agree, and also hide the id from the address bar", reason: "Hiding the id adds no check. Wherever the id comes from, the server still hands the record over." },
          ],
          hints: [
            "Suppose an id was random but tester02 had seen it once in a shared link. What would the server do?",
            "Follow Ellis's fix through: the id is long and random, and somebody else has it. Does anything on the server look at who is asking before it answers?",
          ],
        },
      ],
    },
    {
      title: "Pages and fields",
      minutes: 9,
      summary: "Open the pages on Tomasz's site map as a pupil, then change one profile field at a time, and see what the server checks.",
      goal: "Stage 2 · Pages and fields. As tester01, open each page on Tomasz's site map and read what the server decides, then change tester01's profile one field at a time.",
      parts: [
        {
          kind: "probe",
          id: "pages",
          title: "Which pages check your role?",
          prompt: "Tomasz's site map lists three pages: /portal/home, which is in the pupil menu, and /instructor/diary and /office/staff, which are not. Signed in as tester01, open each one and read what the server decides. On staging the diary holds only the two test pupils' lessons, so no real pupil's details are in it.",
          host: "staging.kittiwakedriving.range",
          method: "GET",
          path: "{path}",
          fields: [{ key: "path", label: "path (as tester01)", options: ["/portal/home", "/instructor/diary", "/office/staff"] }],
          replies: [
            { when: { path: "/portal/home" }, status: 200, title: "OK", lines: ["Welcome back, Tess.", "Your next lesson: Thursday 10:00"], note: "The pupil home page, linked from the menu. Exactly what a pupil should see." },
            {
              when: { path: "/instructor/diary" },
              status: 200,
              title: "OK",
              lines: ["Instructor diary · every instructor, this week", "Thursday 10:00 · Tess Test (tester01, test pupil) · pickup: 1 Test Street, Kittiwake", "Friday 16:00 · tester02 (test pupil) · pickup: 2 Test Street, Kittiwake"],
              note: "Not in a pupil's menu, but it opened for a pupil anyway: hidden, never checked. It shows the name and pickup address on every lesson: two test pupils here, every pupil once the portal is live.",
              needed: true,
            },
            {
              when: { path: "/office/staff" },
              status: 403,
              title: "Forbidden",
              lines: ["Office staff only."],
              note: "Refused: this page checks the role on the server, as every page should. The portal can already do it.",
              needed: true,
            },
          ],
          fallback: { status: 404, title: "Not Found", lines: ["No such page."], note: "Nothing at that path." },
          hints: [
            "Open each page that is not in the pupil menu, and compare the status codes: 200 opened, 403 refused.",
            "Send all three paths and write down each code. Then compare the two pages that are not in the menu: did the server treat tester01 the same way on both?",
          ],
          solved: "One hidden page wide open, one properly refused: the check exists, it is just missing from the diary.",
          recap: ["/instructor/diary: opened for a pupil (200), with the name and pickup address on every lesson (test pupils only on staging)", "/office/staff: refused a pupil (403), so the server can check roles"],
        },
        {
          kind: "probe",
          id: "profile",
          title: "What does the profile save?",
          prompt: "tester01's profile form sends a name and a role, but the form only lets a pupil edit the name. Send it unchanged first, then change one field at a time and read what the server saves.",
          host: "staging.kittiwakedriving.range",
          method: "POST",
          path: "/api/profile",
          fields: [
            { key: "name", label: "name", options: ["Tess Test", "Tess T."] },
            { key: "role", label: "role", options: ["pupil", "instructor"] },
          ],
          replies: [
            { when: PROFILE_START, status: 200, title: "OK", lines: ["Profile saved · name: Tess Test · role: pupil"], note: "Your baseline: nothing changed.", needed: true },
            { when: { ...PROFILE_START, name: "Tess T." }, status: 200, title: "OK", lines: ["Profile saved · name: Tess T. · role: pupil"], note: "Changing your own name is allowed: it is the field the form is for.", needed: true },
            {
              when: { ...PROFILE_START, role: "instructor" },
              status: 200,
              title: "OK",
              lines: ["Profile saved · name: Tess Test · role: instructor", "Instructor tools unlocked"],
              note: "The server saved a role the request sent. A pupil made themselves an instructor: mass assignment.",
              needed: true,
            },
          ],
          fallback: { status: 200, title: "OK", lines: ["Profile saved"], note: "Change one field at a time to see which one the server trusts." },
          oneAtATime: "Change one field at a time. Put the other back first, or the reply cannot tell you which change did it.",
          hints: [
            "Send it unchanged. Then change only the name, and then only the role, putting the other back each time.",
            "After each send, read the line where the server says what it saved. Compare it with what the form lets a pupil edit: did anything else change?",
          ],
          solved: "The name saved, as it should, and so did the role, which never should. The server saves whatever fields it is sent.",
          recap: ["Name Tess T.: saved, as it should be", "Role instructor: saved from the request, instructor tools unlocked (mass assignment); tester01 is still set to instructor"],
        },
      ],
    },
    {
      title: "Sort the fixes",
      minutes: 7,
      summary: "Sort Tomasz's changes into real fixes, ones that only hide a flaw, and ones that check the wrong thing, then read what the 403 tells him.",
      goal: "Stage 3 · Sort the fixes. Tomasz has suggested changes. Decide which fix a flaw, which only hide one, and which check the wrong thing, then answer Tomasz.",
      parts: [
        {
          kind: "buckets",
          id: "fixes",
          title: "Tomasz's changes",
          prompt: "Tomasz has suggested nine changes. Sort each one: does it fix a flaw, only hide it, or check the wrong thing?",
          labels: { in: "Fixes it", out: "Only hides it", ask: "Checks the wrong thing" },
          items: [
            { label: "On every request, check the signed-in pupil owns the record before returning it", bucket: "in", note: "The ownership check that was missing. Any id, guessed or leaked, is refused unless it is yours." },
            { label: "Make pupil ids long and random", bucket: "out", note: "Harder to guess, but ids leak in links and emails, and the server still never checks." },
            { label: "Check the person is signed in before returning a record", bucket: "ask", note: "tester01 was signed in. That is authentication; the missing check is whether the record is theirs." },
            { label: "Check the role on the server for /instructor/diary, as /office/staff already does", bucket: "in", note: "The same server-side role check that refused tester01 at /office/staff." },
            { label: "Keep /instructor/diary out of the pupil menu", bucket: "out", note: "It already was. A page left out of the menu still opens for anyone who types its address." },
            { label: "Save only the fields a pupil may change (the name), and ignore any role the request sends", bucket: "in", note: "An allow-list of fields closes the mass assignment." },
            { label: "Hide the role field on the profile form", bucket: "out", note: "The request can still carry a role. Hiding a field changes nothing about what can be sent." },
            { label: "Decide each user's role from their account on the server, and refuse any page or action no rule allows", bucket: "in", note: "Deny by default, with the role from the server, never from the request." },
            { label: "Check the record id has the P- and digits shape before looking it up", bucket: "ask", note: "P-3105 has the right shape and still is not tester01's. A format check is not a permission check." },
          ],
          hints: [
            "For each change ask: afterwards, could tester01 still read tester02's record, open the diary or become an instructor? If yes, it does not fix it. Then ask whether it checks who is asking or something else.",
            "Try each change against what you did in stages 1 and 2. If you could send the same request and get the same reply, it only hides the flaw. If it checks something, ask whether that something is who owns the record or what role they have.",
          ],
          solved: "Four real fixes, all on the server, and none that relies on an id or a page being hard to find.",
        },
        {
          kind: "pick",
          id: "forbidden",
          title: "Tomasz's question",
          prompt: "Tomasz asks: \"/office/staff answered 403 but /instructor/diary answered 200. Why the difference, if neither is in the pupil menu?\" What do you tell him?",
          options: [
            {
              text: "/office/staff checks the role on the server, and the diary does not. The portal can already do it: put the same check on the diary and every other page, refusing by default",
              correct: true,
              reason: "The fix is a pattern Tomasz already has on one page.",
            },
            { text: "The diary is newer, so its link has not been hidden properly yet", reason: "It was never linked for pupils. Hidden or not, only a server-side check refuses a request." },
            { text: "403 means /office/staff is broken, so it needs fixing too", reason: "403 means Forbidden: the server refused you, as it should. That page is doing its job." },
          ],
          hints: [
            "Neither page is in the menu, so hiding cannot be the difference. What did the server do differently?",
            "Look at the two status codes you got as tester01, and think about what the server had to know about you to refuse. Which answer explains both codes?",
          ],
        },
      ],
    },
    {
      title: "Write the finding",
      minutes: 7,
      summary: "Write the finding for Sunita: the records, the diary, the profile, the fix, and how the testing was done.",
      goal: "Stage 4 · Write the finding. Build the finding for Sunita from five slots, one choice each: the records, the diary, the profile, the fix, and how the testing was done.",
      parts: [
        {
          kind: "compose",
          id: "finding",
          title: "The finding",
          prompt: "Pick one sentence for each slot. The finding builds as you go. Sunita's scope, from her email: staging only, tester01 and tester02 only, read only except their own profiles, and never a real pupil's record.",
          to: "Sunita Bhatt, Office Manager, Kittiwake Driving School",
          subject: "Finding: pupil portal on staging.kittiwakedriving.range",
          greeting: "Hi Sunita,",
          signoff: "Lead operator, {callsign}",
          slots: [
            {
              label: "The records",
              options: [
                { text: "Anyone on the internet can read every pupil's record, pickup address included, without signing in at all: they only have to change the id in the request. Treat every record on the portal as already read by strangers.", reason: "The test showed a signed-in pupil reading another pupil's record. Never claim more than you proved." },
                { text: "Pupil ids run in order (P-3105 comes straight after P-3104), so they should be made random. Nobody could then guess another pupil's id, and each record would be as private as it needs to be.", reason: "That is not the flaw. The server hands over any record it is asked for, random id or not." },
                {
                  text: "A signed-in pupil can read any other pupil's record by changing the id: tester01 read tester02's record (P-3105), pickup address included. The server never checks whose record it is.",
                  correct: true,
                  reason: "What happened, with the test pupils that prove it, and the missing check.",
                },
              ],
            },
            {
              label: "The diary",
              options: [
                { text: "(Leave it out: the diary is not in the pupil menu.)", leaveOut: true, reason: "Out of the menu is not out of reach. It opened for tester01, which is the finding." },
                {
                  text: "/instructor/diary opens for a pupil (200) and shows the name and pickup address on every lesson. Staging holds only test pupils, but live it would show them all. /office/staff correctly refuses pupils (403).",
                  correct: true,
                  reason: "The open page, what it shows, whose details it showed, and the page that already gets it right.",
                },
                { text: "/instructor/diary and /office/staff are both open to pupils, because neither page is in the pupil menu. Anyone who types either address can read the instructors' lessons and the office's staff list, so both need the same fix before the portal goes live.", reason: "/office/staff answered 403 Forbidden. Report only what the replies proved." },
              ],
            },
            {
              label: "The profile",
              options: [
                {
                  text: "The profile save trusts a role the request sends: setting role to instructor made tester01 an instructor and unlocked the instructor tools. Changing the name, which pupils may do, also works.",
                  correct: true,
                  reason: "The trusted field, what it did, and the field that is meant to change.",
                },
                { text: "Pupils can change their own name.", reason: "That is how it should work. The finding is that the role saved too." },
                { text: "Anyone can make themselves an admin: the profile save trusts a role the request sends, so any pupil could set it to admin and take over the whole portal, the office's pages included. Changing the name, which pupils may do, also works.", reason: "Nobody tested admin: the test showed a pupil becoming an instructor. Say exactly that." },
              ],
            },
            {
              label: "The fix",
              options: [
                { text: "Make the ids long and random, hide the diary's address, and hide the role field on the profile form, so that a pupil has no way to find another pupil's record, the diary or the role they would need to change.", reason: "All three only hide the flaws. The server would still never check." },
                { text: "On the server, check every user is signed in before they see anything: ask for the password again on each page, sign people out after ten minutes, and refuse any request that comes from somebody who has not signed in.", reason: "tester01 was signed in for every test. The missing check is what they may see, not whether they are signed in." },
                {
                  text: "On the server, check the record belongs to whoever asks, check the role on every page as /office/staff already does, save only the fields a pupil may change, and refuse anything no rule allows.",
                  correct: true,
                  reason: "One check on every request, refusing by default, and a pattern the portal already uses.",
                },
              ],
            },
            {
              label: "How the testing was done",
              options: [
                { text: "Every test ran on staging as tester01 and tester02, and we also checked P-3106, to be sure it was not just the test pupils. tester01 is still set to instructor from the test: please set it back to pupil.", reason: "That never happened, and Sunita ruled out opening a real pupil's record." },
                {
                  text: "Every test ran on staging as tester01 and tester02 only; no real pupil's record was opened. tester01 is still set to instructor from the test: please set it back to pupil.",
                  correct: true,
                  reason: "What was done, inside Sunita's scope, and the clean-up she needs to know about.",
                },
                { text: "(Leave it out: Sunita knows the scope.)", leaveOut: true, reason: "Saying no real record was opened is what lets Sunita trust the finding, and the role still needs setting back." },
              ],
            },
          ],
          hints: [
            "Sunita needs each flaw with the test that proves it, the fix that closes all of them, and how the test ran. Never claim more than you proved, and never report /office/staff as open.",
            "Check every id, page and status code against what you were sent. Then think about what you changed on staging during the test: does Sunita need to put anything back?",
          ],
          solved: "That is a finding Tomasz can fix from, with the pattern already working on one of his own pages.",
        },
      ],
    },
  ],
  reflection: [
    {
      q: "tester01 was properly signed in for every test, yet read tester02's record. What does that show?",
      idea: "Authentication and authorisation",
      options: [
        { text: "That tester01's password was too weak.", reason: "No password was involved. tester01 signed in properly as themselves." },
        {
          text: "Signing in proves who you are; it says nothing about which records are yours. The server checked the first and never the second.",
          correct: true,
          reason: "Right. Authentication at the door, authorisation on every request.",
        },
        { text: "That tester02's record should have been encrypted.", reason: "Encryption would not stop the server handing it to the wrong pupil. A permission check would." },
        { text: "That staging has no security at all.", reason: "/office/staff refused tester01, so staging has some. The record check is the one missing." },
      ],
    },
    {
      q: "You proved the record flaw with tester02's record and never sent P-3106. Why was that enough?",
      idea: "IDOR",
      options: [
        { text: "Because P-3106 probably does not exist.", reason: "Ids run in order, so it very likely does, and belongs to a real pupil. That is why it stayed unsent." },
        { text: "Because tester02's record is more important.", reason: "It is a test record. It matters because it is not tester01's, and that is all the proof needs." },
        {
          text: "The flaw is that the server returns any id without checking whose it is. Reading the other test pupil's record shows exactly that, without opening a real pupil's.",
          correct: true,
          reason: "Right. The smallest proof that shows the missing check is the right one.",
        },
        { text: "Because the probe would not let you send it.", reason: "The range stopped it because Sunita's scope forbids it, and the reason is the point." },
      ],
    },
    {
      q: "/instructor/diary was not in the pupil menu, yet it opened for tester01. What does that prove?",
      idea: "Forced browsing",
      options: [
        {
          text: "Leaving a page out of the menu is not protecting it. Only a check on the server when the page is requested refuses the wrong people.",
          correct: true,
          reason: "Right. If an address exists, assume someone will type it.",
        },
        { text: "That someone must have leaked the address.", reason: "It was on the site map, and paths are easy to guess. Nothing needed to leak." },
        { text: "That the menu has a bug.", reason: "The menu was right to leave it out. The page was wrong not to check." },
        { text: "That pupils should not be given the site map.", reason: "Hiding the map hides nothing for long. The page itself must refuse pupils." },
      ],
    },
    {
      q: "The profile form only showed the name, yet the role saved. Why could tester01 change a field the form never showed?",
      idea: "Mass assignment",
      options: [
        { text: "Because the role field was hidden badly.", reason: "Hidden well or badly, the request carries whatever it is sent with." },
        { text: "Because tester01 was already an instructor.", reason: "tester01 started as a pupil, as the baseline showed." },
        { text: "Because the name change unlocked the role.", reason: "One change at a time: the role saved on its own, with the name left as it was." },
        {
          text: "The request, not the form, is what reaches the server, and the server saved every field it was sent. It must save only the fields a pupil may change.",
          correct: true,
          reason: "Right. Never let the request say what a user is allowed to be.",
        },
      ],
    },
    {
      q: "Tomasz's fixes all happen on the server and refuse anything no rule allows. Why refuse by default, rather than block the pages you know about?",
      idea: "Deny by default",
      options: [
        { text: "Because it makes the portal faster.", reason: "Speed is not the point. Not forgetting a page is." },
        {
          text: "A list of pages to block misses the next page someone adds. Refusing by default means a forgotten page stays locked until a rule opens it.",
          correct: true,
          reason: "Right. The diary was exactly that forgotten page.",
        },
        { text: "Because pupils should not be able to see anything.", reason: "Pupils see their own records and home page: rules open those. Everything else stays shut." },
        { text: "Because /office/staff refused by default already.", reason: "It checked the role, which is good, but the diary shows the portal as a whole does not refuse by default." },
      ],
    },
  ],
  debrief: {
    flag: "flag{check_every_request}",
    summary:
      "You proved Kittiwake's portal hands any record to any pupil without opening a real pupil's, found the one hidden page that checks roles and the one that does not, caught a role the server trusts, sorted the fixes that live on the server from those that only hide a flaw, and gave Sunita a finding with the clean-up she needs.",
    talk: [
      "You stopped at tester02's record and never asked for P-3106. When is a smaller proof the better proof?",
      "/office/staff checked roles and the diary did not. How might one team end up with both on the same site?",
      "The form hid the role field, but the request could still carry it. Where else might what you see on screen differ from what is really sent?",
    ],
  },
  recap: { title: "What you have found so far", stage: [0, 1, 2] },
};
