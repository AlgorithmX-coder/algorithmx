import type { EvidenceDoc, ExtensionDef } from "./types";

/* Module 5 Extension: "Just a Search Box".
 *
 * Same topic as Module 5, Injection: input joined into a query becomes
 * code, raw database errors give it away, UNION reads other tables through
 * an open search, parameterised queries are the fix, and blocklists are
 * not. Least privilege and plain errors are the seatbelts. Nothing new is
 * taught. In Module 5 the learner built the injection step by step; here
 * they work the defender's side: review the code behind a search, read a
 * teammate's read-only test notes, sort the developer's suggested changes,
 * and write the finding. The tests are described, never written out.
 * Pennant Vets is made up, on .range hosts.
 *
 * Fact table (every part is written from this; nothing relies on anything
 * the learner cannot see on screen at that moment):
 *   Client: Pennant Vets. Contact: Ruth Asante, Practice Director.
 *     Developer: Leo. Teammate: Mo, who ran the tests.
 *   Scope (Ruth's email): the staging copy, staging.pennantvets.range: the
 *     pet search, the appointment lookup and the staff sign-in; the owner
 *     test account tester01 and the test pets; every test only reads,
 *     never changes or deletes anything, even a test pet. Out: the live
 *     site pennantvets.range. A test staff account follows tomorrow.
 *     Attached: Leo's code.
 *   The code (13 lines, 5 problems): searchPets joins term into the query
 *     (02) and sends the raw error and query back (04); findAppointment
 *     uses a ? placeholder (07, safe); staffLogin strips one quote (10) and
 *     joins the email into the query (11); the website connects as
 *     pennant_admin, which can read, change and delete every table (13).
 *   Mo's notes (read only): test 1 Biscuit, 2 rows; test 2 Biscuit with a
 *     quote, SQL error and the query shown; test 3 the search returns 3
 *     columns; test 4 a UNION test read the staff table: staff emails,
 *     password hashes and roles; test 5 PV-1042 with a quote: "No
 *     appointment with that reference"; test 6 staff sign-in not tested
 *     yet; nothing changed or deleted.
 *   Leo's nine changes: two are the fix, three are seatbelts, four do not
 *     hold. The sign-in shares the website's one connection and reads the
 *     staff table, so least privilege means two accounts: one for the search
 *     and the lookup (pets and appointments), one for the sign-in (staff). */

const CODE: { no: string; text: string; rule?: string; note: string; clue?: string }[] = [
  { no: "01", text: "function searchPets(term) {", note: "The start of the pet search. Nothing wrong on this line." },
  {
    no: "02",
    text: "  const sql = \"SELECT name, species, next_visit FROM pets WHERE name LIKE '%\" + term + \"%'\";",
    rule: "Input joined into SQL",
    note: "The search term is joined straight into the query text. A quote in the term ends the text early, and whatever follows is read as SQL.",
    clue: "Look at how term gets into the query: sent as a separate value, or joined into the text?",
  },
  { no: "03", text: "  try { return db.all(sql); }", note: "Runs the query. The danger was built on the line before." },
  {
    no: "04",
    text: "  catch (err) { return page(\"Search failed: \" + err.message + \" in \" + sql); }",
    rule: "Raw error shown",
    note: "Sends the database's own error, and the whole query, to the visitor. That tells a stranger the search is open and what the table is called.",
    clue: "Read what this line sends back to the visitor when something goes wrong.",
  },
  { no: "05", text: "}", note: "The end of the pet search." },
  { no: "06", text: "function findAppointment(ref) {", note: "The start of the appointment lookup." },
  {
    no: "07",
    text: "  return db.get(\"SELECT pet, time, vet FROM appointments WHERE ref = ?\", [ref]);",
    note: "Parameterised: the ? marks the spot and ref is sent separately, so the database only ever reads it as a value. This is the safe way, and the pattern to copy.",
  },
  { no: "08", text: "}", note: "The end of the appointment lookup." },
  { no: "09", text: "function staffLogin(email, passHash) {", note: "The start of the staff sign-in." },
  {
    no: "10",
    text: "  const clean = email.replace(\"'\", \"\");",
    rule: "Blocklist, not a fix",
    note: "Strips a quote mark (only the first one, as written) and still builds the query by hand. A blocklist can be got round, and it mangles real input.",
    clue: "What is this line trying to remove, and is the query still built by hand afterwards?",
  },
  {
    no: "11",
    text: "  return db.get(\"SELECT id, role FROM staff WHERE email = '\" + clean + \"' AND pass_hash = '\" + passHash + \"'\");",
    rule: "Input joined into SQL",
    note: "Stripped or not, the email is still joined into the query text, the same flaw as the pet search.",
    clue: "Look past the stripped quote: how does clean get into the query?",
  },
  { no: "12", text: "}", note: "The end of the staff sign-in." },
  {
    no: "13",
    text: "db = connect(\"pennant_db\", { user: \"pennant_admin\" });  // can read, change and delete every table",
    rule: "More access than needed",
    note: "The website reaches the database as an account that can change and delete every table. The search and the lookup only need to read pets and appointments, and the sign-in only needs to read the staff table.",
    clue: "Read the comment: what can this account do, and what does the website actually need?",
  },
];

const NOTES: EvidenceDoc = {
  tag: "TEST NOTES",
  via: "Mo's notes · staging.pennantvets.range · read only",
  title: "Search, lookup and sign-in tests",
  lines: [
    "Test 1 · pet search for Biscuit (a test pet): 2 rows, Biscuit (dog) and Biscuit (rabbit)",
    "Test 2 · pet search for Biscuit with a single quote after it: the page showed \"Search failed: SQLITE_ERROR: near \"%\": syntax error in SELECT name, species, next_visit FROM pets WHERE name LIKE '%Biscuit'%'\"",
    "Test 3 · the column count test from Module 5: the pet search returns 3 columns",
    "Test 4 · a UNION test reading the staff table through the pet search: 3 rows came back, with staff emails, password hashes and roles",
    "Test 5 · appointment lookup for PV-1042 with a single quote after it: \"No appointment with that reference\"",
    "Test 6 · staff sign-in: not tested yet, waiting for the test staff account from Ruth",
    "Every test only read. Nothing was changed or deleted.",
  ],
};

export const EXT05: ExtensionDef = {
  moduleNo: 5,
  title: "Just a Search Box",
  minutes: 40,
  pitch: "A harder job on the injection you just learned.",
  solidify: "Work an injection job from the defender's side: review the code behind a search, read what the tests proved and what they did not, sort the real fix from the seatbelts and the changes that do not hold, and write the finding.",
  topics: "input that becomes code, raw errors, UNION, parameterised queries, least privilege",
  client: "Pennant Vets",
  target: "staging.pennantvets.range (pet search, appointment lookup, staff sign-in; staging only)",
  brief:
    "In Module 5 you built an injection one step at a time against Northwind. This time you work it from the defender's side. Pennant Vets opens online booking next month, with a pet search for owners. Leo, their developer, has sent the code behind it, and Mo, on your team, ran read-only tests on the staging copy while you read it. Find where typing turns into commands, judge what the tests really prove, sort Leo's changes so the fix is a parameterised query and not a filter, and write the finding for Ruth.",
  briefTerm: {
    term: "parameterised query",
    definition: "A query written with a placeholder (a ?) where the input goes. The input is sent to the database separately, so it can only ever be read as a value, never as part of the command.",
  },
  source: {
    from: "From: Ruth Asante, Practice Director, Pennant Vets",
    body: "Next month our online booking goes live, with a pet search for owners and an appointment lookup. Before it does, please test the staging copy at staging.pennantvets.range: the pet search, the appointment lookup and the staff sign-in. Use the owner test account tester01 and the test pets we made for you. Every test must only read: never change or delete anything, not even a test pet. Stay off the live site at pennantvets.range. A test staff account for the sign-in follows tomorrow. Leo, our developer, has attached the code behind the search and the sign-in. Send me the finding when you are done.",
  },
  stages: [
    {
      title: "Review the code",
      minutes: 9,
      summary: "Read Leo's code line by line, flag every problem and name it, and settle Mo's question about the appointment lookup.",
      goal: "Stage 1 · Review the code. This is the code Leo attached: the pet search, the appointment lookup, the staff sign-in and the database connection. Flag every line with a problem and name it, then answer Mo.",
      parts: [
        {
          kind: "log",
          id: "code",
          title: "Leo's code",
          file: "booking.js · staging.pennantvets.range",
          window: "the search, the lookup and the sign-in",
          rules: ["Input joined into SQL", "Raw error shown", "Blocklist, not a fix", "More access than needed"],
          terms: { rule: "problem", ruleLabel: "what is wrong:", slips: "problems", source: "the code" },
          lines: CODE.map((l) => ({ time: l.no, text: l.text, rule: l.rule, note: l.note, clue: l.clue })),
          hints: [
            "For each line ask how the visitor's typing reaches the database, and what the visitor gets back. Compare searchPets with findAppointment, and read the comment on the last line.",
            "Follow what the visitor types. Where does it become part of the text of a query, and where is it sent beside the query instead? Then look at what the error page prints, what the quote stripping misses, and what the last line's account is allowed to do.",
          ],
          solved: "Five problems, and one safe query to copy: the fix is already in Leo's own code.",
        },
        {
          kind: "pick",
          id: "safe",
          title: "Mo's question",
          prompt: "Mo says: \"findAppointment uses the same database as the pet search, so it must be open too. Put it in the finding.\" What do you tell Mo?",
          options: [
            { text: "Agree: anything on the same database is at risk", reason: "Sharing a database does not make a query unsafe. How the query is built does." },
            { text: "Agree, but only for references with a quote in them", reason: "With a ?, a quote in ref is just part of the value. The query never reads it as code." },
            {
              text: "findAppointment is the one safe query: its ? keeps ref apart from the command. Leave it out, and point Leo at it as the pattern to copy",
              correct: true,
              reason: "The fix is already in Leo's own code, one function down from the flaw.",
            },
          ],
          hints: [
            "Compare how findAppointment's query is built with searchPets's.",
            "Look at where term goes in searchPets and where ref goes in findAppointment. One sits inside the query's text. Then check what Mo's claim is based on: the database they share, or the way each query is built.",
          ],
        },
      ],
    },
    {
      title: "Judge the tests",
      minutes: 7,
      summary: "Read Mo's read-only test notes, decide which claims they prove, and settle whether to go further.",
      goal: "Stage 2 · Judge the tests. Mo ran read-only tests on staging while you read the code. Pick the claims the notes really prove, then answer Mo.",
      parts: [
        {
          kind: "pickAll",
          id: "proved",
          title: "What the tests prove",
          prompt: "Six claims for the finding. Mo's notes are above them. Pick every one the tests prove.",
          docs: [NOTES],
          options: [
            { text: "The pet search runs a visitor's typing as part of its query", correct: true, reason: "Test 2: one quote broke the query, and the database's error came back." },
            { text: "The appointment lookup is open too", reason: "Test 5: the quote was read as part of the reference, and the lookup said there was no such appointment." },
            { text: "A stranger can read staff emails and password hashes through the public pet search", correct: true, reason: "Test 4: the staff table came back through the search." },
            { text: "Anyone can sign in as staff with no password", reason: "Test 6: the sign-in is not tested yet. The code points that way, but a claim needs a test." },
            { text: "The page shows the database's own error, with the whole query", correct: true, reason: "Test 2: the error and the query were on the page." },
            { text: "The tests damaged some pet records", reason: "The last line of the notes: every test only read, and nothing was changed or deleted." },
          ],
          hints: [
            "A claim needs a test in the notes that shows it. Code that looks unsafe is a lead to test, not a proof.",
            "Go through Mo's numbered tests and match one to each claim. A test that was refused, or has not been run yet, cannot prove a claim. Read the last line of the notes too.",
          ],
        },
        {
          kind: "pick",
          id: "further",
          title: "Mo's idea",
          prompt: "Mo says: \"Ruth might not take a read-only test seriously. Let me delete one test pet through the search, to show we could.\" Ruth's email said: \"Every test must only read: never change or delete anything, not even a test pet.\" What do you tell Mo?",
          options: [
            {
              text: "No. Test 4 already proves the search runs our typing as commands. Ruth said read only, and a delete through a broken query could remove more than one row",
              correct: true,
              reason: "One read proves it. Changing data is outside the job, and harm is not proof.",
            },
            { text: "Yes, but only a test pet, so it does no harm", reason: "Ruth ruled out changing anything, test pets included. And a delete sent through a broken query may reach more than you meant." },
            { text: "Yes, as long as we put it back afterwards", reason: "Putting it back does not undo breaking the scope, and you may not be able to rebuild what a broken query removed." },
          ],
          hints: [
            "Read Ruth's words in the question again: what may the tests do to the data?",
            "Compare Mo's idea with the words \"not even a test pet\". Then look at test 4 and ask whether a delete would show Ruth anything it has not shown already.",
          ],
        },
      ],
    },
    {
      title: "Sort the fixes",
      minutes: 8,
      summary: "Sort Leo's changes into the fix, the seatbelts behind it, and the changes that do not hold, then explain why the fix works.",
      goal: "Stage 3 · Sort the fixes. Leo has suggested changes. Decide which is the fix, which are seatbelts behind it, and which do not hold, then answer Leo.",
      parts: [
        {
          kind: "buckets",
          id: "fixes",
          title: "Leo's changes",
          prompt: "Leo has suggested nine changes. Sort each one: is it the fix, a seatbelt behind the fix, or something that does not hold?",
          labels: { in: "The fix", out: "Does not hold", ask: "A seatbelt" },
          items: [
            { label: "Send the search term to the database separately, with a ? placeholder, as findAppointment does", bucket: "in", note: "Parameterised: the term can only ever be a value, so a quote is just part of an odd name." },
            { label: "Strip quote marks from every search term", bucket: "out", note: "A blocklist. It breaks real names like O'Malley, and there are other ways past it." },
            { label: "Give the search and the lookup a database account that can only read pets and appointments, and the staff sign-in its own that can only read the staff table", bucket: "ask", note: "Least privilege: even if the search is ever left open again, it cannot reach the staff table or change anything, and the staff can still sign in." },
            { label: "Block any search that contains the word UNION", bucket: "out", note: "Odd capitals and other spellings slip past, and the query is still built by hand." },
            { label: "Use a ? placeholder in staffLogin too, and drop the quote stripping", bucket: "in", note: "The same fix for the sign-in, which has the same flaw in its code." },
            { label: "Show \"Search failed, please try again\" instead of the database error", bucket: "ask", note: "Stops the page telling a stranger the search is open and what the tables are called. The query is still open until the fix." },
            { label: "Take the search box off the home page", bucket: "out", note: "The search still answers anyone who sends it a request, linked or not." },
            { label: "Check an appointment reference has the PV-1042 shape before looking it up", bucket: "ask", note: "Checking the format where it makes sense is a sensible extra layer. The ? is still what keeps the reference as data." },
            { label: "Escape quote marks by hand in each query, carefully", bucket: "out", note: "Still builds SQL by hand. One missed field, or one new query, and it is open again." },
          ],
          hints: [
            "The fix stops input ever becoming code. A seatbelt limits the harm if a query is ever wrong again. Anything that tries to spot or hide bad input does not hold.",
            "Ask of each change: can typing still become part of the command? If it cannot, that is the fix. If it can, but the harm is smaller, that is a seatbelt. If a visitor could word the same trick another way, or reach the page another way, it does not hold.",
          ],
          solved: "The fix in both queries, three seatbelts behind it, and nothing that relies on spotting bad input.",
        },
        {
          kind: "pick",
          id: "why",
          title: "Leo's question",
          prompt: "Leo asks: \"Why does the ? make such a difference? The term still ends up in the query.\" What do you tell him?",
          options: [
            { text: "It hides the term from the database until the last moment", reason: "Nothing is hidden. The database sees the value; it just never reads it as SQL." },
            {
              text: "The command and the term arrive separately. The database settles what the command means first, then treats the term only as a value, so a quote in it is just a character",
              correct: true,
              reason: "Data and commands never mix, so there is nothing to break out of.",
            },
            { text: "It strips the quote marks out for you", reason: "Nothing is stripped: O'Malley is searched as O'Malley. It is simply never read as code." },
          ],
          hints: [
            "Think about when the database decides what the command means: before it sees the term, or after?",
            "Compare the two queries in Leo's code. In one the typing is there while the database works out the command. In the other, what has the database already settled by the time the typing arrives?",
          ],
        },
      ],
    },
    {
      title: "Write the finding",
      minutes: 8,
      summary: "Write the finding for Ruth: what the search does, the fix, the seatbelts, what is still to test, and how the testing was done.",
      goal: "Stage 4 · Write the finding. Build the finding for Ruth from five slots, one choice each: the pet search, the fix, the seatbelts, what is still to test, and how the testing was done.",
      parts: [
        {
          kind: "compose",
          id: "finding",
          title: "The finding",
          prompt: "Pick one sentence for each slot. The finding builds as you go. Ruth's scope, from her email: staging only, tester01 and the test pets, every test only reads, and a test staff account for the sign-in follows tomorrow.",
          to: "Ruth Asante, Practice Director, Pennant Vets",
          subject: "Finding: pet search on staging.pennantvets.range",
          greeting: "Hi Ruth,",
          signoff: "Lead operator, {callsign}",
          slots: [
            {
              label: "The pet search",
              options: [
                { text: "Your pet search could be more secure. It does not always treat what a visitor types as carefully as it should, and one or two of our tests gave results that we did not expect. We suggest that the team looks at it again before long.", reason: "Too vague to act on. Say what the search does and what the test showed." },
                {
                  text: "The pet search builds its query by joining in whatever a visitor types (searchPets). In our tests one quote broke it, and a read-only test pulled staff emails, password hashes and roles out through it.",
                  correct: true,
                  reason: "Where the flaw is, and what the tests proved, without claiming more.",
                },
                { text: "The pet search builds its query by joining in whatever a visitor types (searchPets), so anyone can now delete every pet record, change the appointments and empty the staff table. Our tests showed how easily it is done.", reason: "Nothing was deleted, and every test only read. Report what was shown." },
              ],
            },
            {
              label: "The fix",
              options: [
                {
                  text: "Send the term to the database separately with a ? placeholder, exactly as findAppointment already does, and do the same in staffLogin, dropping the quote stripping.",
                  correct: true,
                  reason: "The one fix that works, and it is already in Leo's own code.",
                },
                { text: "Strip quotes and block the word UNION in every search, much as staffLogin already strips a quote, and add any other risky words to the list as the team comes across them, so that nothing harmful reaches the database.", reason: "Blocklists break real names like O'Malley and can be got round. The ? is the fix." },
                { text: "Take the search box off the home page until the team has time to look at it. With no box to type in, a visitor has no way to send the database anything, so searchPets itself can stay as it is.", reason: "The search still answers anyone who sends it a request." },
              ],
            },
            {
              label: "The seatbelts",
              options: [
                { text: "(Leave it out: the fix is enough.)", leaveOut: true, reason: "The fix closes this hole; the seatbelts limit the harm of the next one. Ruth's team should hear both." },
                { text: "Behind the fix: keep the database error on the page, so staff can spot problems quickly. Show it in full, with the query that failed and the table it came from, so that whoever is on the desk can read it out to Leo over the phone, and he can put it right without having to look anything up in a log first.", reason: "That error is what told the tester the search was open. Keep the details in a log only staff can read." },
                {
                  text: "Behind the fix: give the search and the lookup a database account that can only read pets and appointments, and the staff sign-in its own that can only read the staff table. Show a plain error instead of the database's own, and check appointment references have the PV-1042 shape.",
                  correct: true,
                  reason: "Each seatbelt limits what the next mistake could reach or reveal.",
                },
              ],
            },
            {
              label: "Still to test",
              options: [
                { text: "(Leave it out: it was not tested.)", leaveOut: true, reason: "Not tested is not safe. The code shows the same flaw, so Ruth needs to know it may be open." },
                {
                  text: "staffLogin joins the email into its query in the same way, so it is very likely open too. It is not tested yet; we will confirm it with the test staff account, and the fix above covers it either way.",
                  correct: true,
                  reason: "What the code shows, what is still to prove, and how.",
                },
                { text: "Anyone can sign in as staff with no password: staffLogin joins the email into its query in the same way, so a stranger can walk straight into the staff area today. We count this one as proved, and the team should treat it as urgent.", reason: "Not tested yet. Say what the code shows and what is still to prove." },
              ],
            },
            {
              label: "How the testing was done",
              options: [
                {
                  text: "Every test ran on staging with tester01 and the test pets, and only read: nothing was changed or deleted, and nothing touched the live site.",
                  correct: true,
                  reason: "What was done, inside the scope Ruth set.",
                },
                { text: "Every test ran on staging with tester01 and the test pets. We deleted one test pet to prove how serious the flaw is, and nothing touched the live site.", reason: "That did not happen, and Ruth's scope rules it out." },
                { text: "(Leave it out: Ruth knows the scope.)", leaveOut: true, reason: "Saying the tests only read is what lets Ruth trust that nothing was harmed." },
              ],
            },
          ],
          hints: [
            "Ruth needs what the search does and what the tests proved, the fix that works, the seatbelts behind it, what is still to test, and how the tests ran.",
            "Check each line against Mo's numbered tests and your sort. Watch for a line that says more than a test showed, and for a fix that you sorted as not holding.",
          ],
          solved: "That is a finding Leo can fix from today, with the pattern already in his own code.",
        },
      ],
    },
  ],
  reflection: [
    {
      q: "In searchPets, why did a single quote in the search break the query?",
      idea: "Input becomes code",
      options: [
        { text: "Because quote marks are not allowed in pet names.", reason: "Pets can be called O'Malley. A safe search takes any character." },
        {
          text: "The term was joined into the query text, so the quote ended the text early and the database read what came after it as SQL.",
          correct: true,
          reason: "Right. Input joined into a query can become part of the command.",
        },
        { text: "Because one search overloaded the database.", reason: "One search overloads nothing. The quote changed the query itself." },
        { text: "Because Biscuit is not a real pet.", reason: "Biscuit is a test pet, and test 1 found it. The quote was the cause." },
      ],
    },
    {
      q: "Why did you sort the plain \"Search failed\" message as a seatbelt, not the fix?",
      idea: "Errors give it away",
      options: [
        { text: "Because a plain message stops the injection.", reason: "The search is just as open with a plain message. It only hides the clue." },
        { text: "Because errors should never be shown to anyone.", reason: "Staff still need the details, in a log only they can read." },
        { text: "Because Leo prefers short messages.", reason: "It is not about taste. The database's error tells a stranger too much." },
        {
          text: "It stops the page telling a stranger the search is open and what the tables are called, but the query is still built from their typing. Only the ? closes it.",
          correct: true,
          reason: "Right. A seatbelt limits the harm; it does not remove the flaw.",
        },
      ],
    },
    {
      q: "Test 4 read the staff table through a search for pets. Why could a pet search reach staff records at all?",
      idea: "UNION reads other tables",
      options: [
        {
          text: "Once the visitor's typing is part of the query, it can ask the same database for another table, and a UNION brings those rows back through the search.",
          correct: true,
          reason: "Right. An open search is a window onto the whole database.",
        },
        { text: "Because the staff table is linked from the pet page.", reason: "Nothing links them. They share a database, and the query was open." },
        { text: "Because staff and pets are kept in one table.", reason: "They are separate tables. A UNION staples a second query onto the first." },
        { text: "Because tester01 is a staff account.", reason: "tester01 is an owner test account. The search, not the account, was the problem." },
      ],
    },
    {
      q: "findAppointment held and searchPets did not. What made the difference?",
      idea: "Parameterised queries",
      options: [
        { text: "findAppointment is newer code.", reason: "Age makes no difference. How the query is built does." },
        { text: "Appointment references are shorter than pet names.", reason: "Length makes no difference: the quote in test 5 was read as part of the reference." },
        {
          text: "findAppointment sends ref separately with a ?, so the database only ever reads it as a value. searchPets joins term into the text.",
          correct: true,
          reason: "Right. The same database, asked in a different way.",
        },
        { text: "findAppointment strips quote marks first.", reason: "Nothing is stripped there. The ? alone keeps the reference as data." },
      ],
    },
    {
      q: "Once the ? fix is in, why also give the search and the lookup an account that can only read pets and appointments?",
      idea: "Least privilege",
      options: [
        { text: "So the website runs faster.", reason: "Speed is not the point. Limiting what a mistake can reach is." },
        {
          text: "If either is ever left open again, the damage stops at those two tables: no staff records, and nothing changed or deleted.",
          correct: true,
          reason: "Right. Least privilege shrinks the next mistake. The staff sign-in keeps working, on its own account.",
        },
        { text: "Because pennant_admin's password is weak.", reason: "Nothing in the job says so. The trouble is how much the account can do." },
        { text: "So that Leo can no longer change the database.", reason: "Leo keeps his own access. Only the website's accounts are cut down." },
      ],
    },
  ],
  debrief: {
    flag: "flag{data_never_commands}",
    summary:
      "You found every line where Pennant's code lets typing become commands, and the one query already doing it right, judged Mo's read-only tests for what they proved and what is still to test, sorted the real fix from the seatbelts and the filters, and gave Ruth a finding Leo can act on today.",
    talk: [
      "Mo wanted to delete a test pet so Ruth would take it seriously. How do you show a client a serious flaw without causing harm?",
      "Leo's safe query was one function away from the unsafe one. Why might the same developer get one right and miss the other?",
      "The staff sign-in was not tested yet. How should a finding talk about something that looks open but is not proved?",
    ],
  },
  recap: { title: "What you have found so far", stage: [0, 1, 2] },
};
